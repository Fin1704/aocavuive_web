import { collection, doc, getDoc, getDocs, increment, setDoc } from 'firebase/firestore'

import { db } from '@/config/firebase'

const BLOG_VIEWS_COLLECTION = 'blog_views'
const BLOG_VIEW_SESSION_PREFIX = 'aocavuive:blog-view:v1:'
const CACHE_TTL_MS = 60 * 1000

export type BlogViewCounts = Record<string, number>

let cachedCounts: { counts: BlogViewCounts; fetchedAt: number } | null = null
let countsRequest: Promise<BlogViewCounts> | null = null
const trackedThisSession = new Set<string>()

export async function trackBlogView(blogId: string): Promise<void> {
	const id = blogId.trim()
	if (!id || trackedThisSession.has(id)) return

	const sessionKey = `${BLOG_VIEW_SESSION_PREFIX}${id}`
	try {
		if (sessionStorage.getItem(sessionKey)) {
			trackedThisSession.add(id)
			return
		}
		sessionStorage.setItem(sessionKey, '1')
	} catch {
		// The in-memory guard still prevents duplicate writes during this page session.
	}
	trackedThisSession.add(id)

	try {
		await setDoc(doc(db, BLOG_VIEWS_COLLECTION, id), { views: increment(1) }, { merge: true })
		if (cachedCounts && !countsRequest) {
			cachedCounts = {
				...cachedCounts,
				counts: { ...cachedCounts.counts, [id]: (cachedCounts.counts[id] ?? 0) + 1 },
			}
		}
	} catch {
		trackedThisSession.delete(id)
		try { sessionStorage.removeItem(sessionKey) } catch { /* Session storage is optional. */ }
	}
}

export function getCachedTotalBlogViews(): number | null {
	if (!cachedCounts) return null
	return Object.values(cachedCounts.counts).reduce((total, count) => total + count, 0)
}

export async function getBlogViewCounts(forceRefresh = false): Promise<BlogViewCounts> {
	if (!forceRefresh && cachedCounts && Date.now() - cachedCounts.fetchedAt < CACHE_TTL_MS) {
		return { ...cachedCounts.counts }
	}
	if (countsRequest) return { ...(await countsRequest) }

	const request = getDocs(collection(db, BLOG_VIEWS_COLLECTION)).then(snapshot => {
		const counts: BlogViewCounts = {}
		for (const viewDoc of snapshot.docs) {
			const value = viewDoc.data().views
			counts[viewDoc.id] = typeof value === 'number' && Number.isFinite(value) ? value : 0
		}
		cachedCounts = { counts, fetchedAt: Date.now() }
		return counts
	})
	countsRequest = request
	try {
		return { ...(await request) }
	} finally {
		if (countsRequest === request) countsRequest = null
	}
}

export async function getBlogViewCount(blogId: string, forceRefresh = false): Promise<number> {
	if (!forceRefresh && cachedCounts && Date.now() - cachedCounts.fetchedAt < CACHE_TTL_MS) {
		return cachedCounts.counts[blogId] ?? 0
	}
	const viewDocument = await getDoc(doc(db, BLOG_VIEWS_COLLECTION, blogId))
	const value = viewDocument.exists() ? viewDocument.data().views : 0
	const count = typeof value === 'number' && Number.isFinite(value) ? value : 0
	if (cachedCounts) {
		cachedCounts = {
			...cachedCounts,
			counts: { ...cachedCounts.counts, [blogId]: count },
		}
	}
	return count
}

export async function getTotalBlogViews(forceRefresh = false): Promise<number> {
	if (!forceRefresh && cachedCounts && Date.now() - cachedCounts.fetchedAt < CACHE_TTL_MS) {
		return getCachedTotalBlogViews() ?? 0
	}
	const counts = await getBlogViewCounts(forceRefresh)
	return Object.values(counts).reduce((total, count) => total + count, 0)
}
