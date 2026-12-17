import {
	collection,
	doc,
	getCountFromServer,
	query,
	serverTimestamp,
	setDoc,
	Timestamp,
	where,
} from 'firebase/firestore'

import { db } from '@/config/firebase'

const ANALYTICS_COLLECTION = 'analytics_users'
const DAILY_COLLECTION = 'analytics_days'
export const DAILY_HISTORY_LENGTH = 14
const LOCAL_MARKER_PREFIX = 'aocavuive:analytics:last-active:'
const CACHE_TTL_MS = 5 * 60 * 1000
const VIETNAM_TIME_ZONE = 'Asia/Ho_Chi_Minh'
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export interface AnalyticsMetrics {
	dau: number
	wau: number
	mau: number
}

export interface AnalyticsMetricsResult {
	metrics: AnalyticsMetrics
	cached: boolean
	fetchedAt: number
}

interface AnalyticsWindow {
	todayStart: Date
	todayEnd: Date
	weekStart: Date
	monthStart: Date
}

const activeWrites = new Map<string, Promise<void>>()
const completedUsers = new Map<string, string>()
const dailyWrites = new Map<string, Promise<void>>()
const completedDays = new Map<string, string>()
let historyCache: { date: string; time: number; days: DailyActivity[] } | undefined
let historyRequest: { date: string; promise: Promise<DailyActivity[]> } | undefined
let metricsCache: Omit<AnalyticsMetricsResult, 'cached'> | null = null
let metricsRequest: Promise<AnalyticsMetrics> | null = null

function vietnamDateParts(date: Date): { year: number; month: number; day: number } {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: VIETNAM_TIME_ZONE,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).formatToParts(date)
	const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
	return {
		year: Number(values.year),
		month: Number(values.month),
		day: Number(values.day),
	}
}

export function getVietnamDateKey(date: Date): string {
	const { year, month, day } = vietnamDateParts(date)
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function getVietnamAnalyticsWindow(date: Date): AnalyticsWindow {
	const { year, month, day } = vietnamDateParts(date)
	// Vietnam stays at UTC+7, so local midnight is 17:00 UTC on the prior date.
	const todayStartMs = Date.UTC(year, month - 1, day) - VIETNAM_OFFSET_MS
	return {
		todayStart: new Date(todayStartMs),
		todayEnd: new Date(todayStartMs + DAY_MS),
		weekStart: new Date(todayStartMs - 6 * DAY_MS),
		monthStart: new Date(todayStartMs - 29 * DAY_MS),
	}
}

async function getAnalyticsUserId(userId: string): Promise<string> {
	const input = new TextEncoder().encode(`aocavuive:analytics:v1:${userId}`)
	const digest = await globalThis.crypto.subtle.digest('SHA-256', input)
	return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

/** Records one authenticated account activity per Vietnam calendar day. */
export function trackAnalyticsActivity(userId: string | null | undefined): Promise<void> {
	const stableUserId = typeof userId === 'string' ? userId.trim() : ''
	if (!stableUserId) return Promise.resolve()

	const dateKey = getVietnamDateKey(new Date())
	if (completedUsers.get(stableUserId) === dateKey) return Promise.resolve()

	const pending = activeWrites.get(stableUserId)
	if (pending) return pending

	const task = writeAnalyticsActivity(stableUserId, dateKey).finally(() => {
		activeWrites.delete(stableUserId)
	})
	activeWrites.set(stableUserId, task)
	return task
}

function dayNumber(date: Date): string {
	return String(Math.floor((date.getTime() + VIETNAM_OFFSET_MS) / DAY_MS))
}

export function trackDailyActivity(userId: string): Promise<void> {
	const account = userId.trim()
	if (!account) return Promise.resolve()
	const day = dayNumber(new Date())
	const key = `${day}:${account}`
	if (completedDays.get(account) === day) return Promise.resolve()
	const pending = dailyWrites.get(key)
	if (pending) return pending
	const task = writeDailyActivity(account, day).finally(() => dailyWrites.delete(key))
	dailyWrites.set(key, task)
	return task
}

async function writeDailyActivity(account: string, day: string): Promise<void> {
	try {
		const id = await getAnalyticsUserId(account)
		const marker = `aocavuive:analytics:daily:${id}`
		try {
			if (localStorage.getItem(marker) === day) {
				completedDays.set(account, day)
				return
			}
		} catch { /* Use the in-memory guard when browser storage is unavailable. */ }
		await setDoc(doc(db, DAILY_COLLECTION, day, 'accounts', id), { activeAt: serverTimestamp() })
		completedDays.set(account, day)
		try { localStorage.setItem(marker, day) } catch { /* The server write succeeded. */ }
	} catch { /* Retry on a later activity signal. */ }
}

export interface DailyActivity {
	date: string
	count: number
}

export async function getDailyActivity(forceRefresh = false): Promise<DailyActivity[]> {
	const now = new Date()
	const date = getVietnamDateKey(now)
	if (!forceRefresh && historyCache?.date === date && now.getTime() - historyCache.time < CACHE_TTL_MS) {
		return historyCache.days
	}
	if (historyRequest?.date === date) return historyRequest.promise
	const today = getVietnamAnalyticsWindow(now).todayStart.getTime()
	const promise = Promise.all(Array.from({ length: DAILY_HISTORY_LENGTH }, async (_, index) => {
		const start = new Date(today - (DAILY_HISTORY_LENGTH - 1 - index) * DAY_MS)
		const accounts = collection(db, DAILY_COLLECTION, dayNumber(start), 'accounts')
		const snapshot = await getCountFromServer(accounts)
		return { date: getVietnamDateKey(start), count: snapshot.data().count }
	}))
	historyRequest = { date, promise }
	try {
		const days = await promise
		if (historyRequest?.promise === promise) historyCache = { date, time: Date.now(), days }
		return days
	} finally {
		if (historyRequest?.promise === promise) historyRequest = undefined
	}
}

async function writeAnalyticsActivity(userId: string, dateKey: string): Promise<void> {
	try {
		const analyticsUserId = await getAnalyticsUserId(userId)
		const markerKey = `${LOCAL_MARKER_PREFIX}${analyticsUserId}`
		try {
			if (localStorage.getItem(markerKey) === dateKey) {
				completedUsers.set(userId, dateKey)
				return
			}
		} catch {
			// Continue with the in-memory guard when browser storage is unavailable.
		}

		await setDoc(doc(db, ANALYTICS_COLLECTION, analyticsUserId), {
			lastActiveAt: serverTimestamp(),
		}, { merge: true })

		// Persist the marker only after Firestore confirms the server timestamp write.
		completedUsers.set(userId, dateKey)
		try {
			localStorage.setItem(markerKey, dateKey)
		} catch {
			// The write succeeded; the in-memory guard still prevents same-page repeats.
		}
	} catch {
		// Analytics is best-effort and must never interfere with app functionality.
	}
}

export function getCachedAnalyticsMetrics(): AnalyticsMetricsResult | null {
	if (!metricsCache) return null
	return { ...metricsCache, cached: true }
}

export async function getAnalyticsMetrics(forceRefresh = false): Promise<AnalyticsMetricsResult> {
	if (!forceRefresh && metricsCache && Date.now() - metricsCache.fetchedAt < CACHE_TTL_MS) {
		return { ...metricsCache, cached: true }
	}

	if (metricsRequest) {
		const metrics = await metricsRequest
		return { metrics, cached: false, fetchedAt: metricsCache?.fetchedAt ?? Date.now() }
	}

	const request = queryAnalyticsMetrics()
	metricsRequest = request
	try {
		const metrics = await request
		metricsCache = { metrics, fetchedAt: Date.now() }
		return { ...metricsCache, cached: false }
	} finally {
		if (metricsRequest === request) metricsRequest = null
	}
}

export function getStickiness(metrics: AnalyticsMetrics): number {
	return metrics.mau === 0 ? 0 : (metrics.dau / metrics.mau) * 100
}

async function queryAnalyticsMetrics(): Promise<AnalyticsMetrics> {
	const window = getVietnamAnalyticsWindow(new Date())
	const users = collection(db, ANALYTICS_COLLECTION)
	const countInWindow = (start: Date, end: Date) => getCountFromServer(query(
		users,
		where('lastActiveAt', '>=', Timestamp.fromDate(start)),
		where('lastActiveAt', '<', Timestamp.fromDate(end)),
	))

	const [daily, weekly, monthly] = await Promise.all([
		countInWindow(window.todayStart, window.todayEnd),
		countInWindow(window.weekStart, window.todayEnd),
		countInWindow(window.monthStart, window.todayEnd),
	])

	const dau = daily.data().count
	// Queries are independent server snapshots. Preserve the nested-window invariant
	// if a write or midnight boundary lands between those snapshots.
	const wau = Math.max(weekly.data().count, dau)
	const mau = Math.max(monthly.data().count, wau)
	return { dau, wau, mau }
}
