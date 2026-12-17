const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const Module = require('node:module')
const ts = require('typescript')

require.extensions['.ts'] = (module, filename) => module._compile(
	ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
		compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
	}).outputText,
	filename,
)
require.extensions['.tsx'] = (module, filename) => module._compile(
	ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
		compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
	}).outputText,
	filename,
)

global.crypto = require('node:crypto').webcrypto
const storage = new Map()
global.localStorage = {
	getItem: key => storage.get(key) ?? null,
	setItem: (key, value) => storage.set(key, String(value)),
}

let writes = []
let failWrites = false
let countResolver = () => 0
let countConcurrency = { active: 0, max: 0 }
let countQueries = []
let authState = { user: null, mounted: true, isLoggedIn: false }
let currentPath = '/'
const firestore = {
	collection: (db, name, ...path) => ({ db, name, path }),
	doc: (db, collectionName, ...path) => ({ db, collectionName, id: path.at(-1), path }),
	serverTimestamp: () => 'SERVER_TIMESTAMP',
	setDoc: async (reference, data, options) => {
		writes.push({ reference, data, options })
		if (failWrites) throw new Error('offline')
	},
	Timestamp: { fromDate: date => date },
	where: (field, operator, value) => ({ field, operator, value }),
	query: (collection, ...constraints) => ({ collection, constraints }),
	getCountFromServer: async query => {
		countQueries.push(query)
		countConcurrency.active++
		countConcurrency.max = Math.max(countConcurrency.max, countConcurrency.active)
		try {
			await new Promise(resolve => setTimeout(resolve, 1))
			return { data: () => ({ count: countResolver(query) }) }
		} finally {
			countConcurrency.active--
		}
	},
}

const originalLoad = Module._load
Module._load = function(request, ...args) {
	if (request === 'firebase/firestore') return firestore
	if (request === '@/config/firebase') return { db: {} }
	if (request === '@/services/analyticsService') return loadAnalytics()
	if (request === '@/hooks/useAuth') return { useAuth: () => authState }
	if (request === '@/services/checkInService') return { accountRequest: async () => ({}) }
	if (request === 'next/navigation') return { usePathname: () => currentPath }
	return originalLoad.call(this, request, ...args)
}

const loadAnalytics = () => {
	const filename = require.resolve('../src/services/analyticsService.ts')
	delete require.cache[filename]
	return require(filename)
}

test('Vietnam dates and rolling windows use UTC+7 calendar boundaries', () => {
	const { getVietnamDateKey, getVietnamAnalyticsWindow } = loadAnalytics()
	const midnightVietnam = new Date('2026-12-02T17:00:00.000Z')
	assert.equal(getVietnamDateKey(midnightVietnam), '2026-12-03')
	const window = getVietnamAnalyticsWindow(midnightVietnam)
	assert.equal(window.todayStart.toISOString(), '2026-12-02T17:00:00.000Z')
	assert.equal(window.todayEnd.toISOString(), '2026-12-03T17:00:00.000Z')
	assert.equal(window.weekStart.toISOString(), '2026-11-26T17:00:00.000Z')
	assert.equal(window.monthStart.toISOString(), '2026-11-03T17:00:00.000Z')
})

test('activity writes are deduplicated by stable account ID and separate users get separate documents', async () => {
	storage.clear(); writes = []; failWrites = false
	const { trackAnalyticsActivity } = loadAnalytics()
	await Promise.all([
		trackAnalyticsActivity('account-alpha'),
		trackAnalyticsActivity('account-alpha'),
		trackAnalyticsActivity('account-alpha'),
	])
	await trackAnalyticsActivity('account-beta')
	await trackAnalyticsActivity(undefined)
	assert.equal(writes.length, 2)
	assert.notEqual(writes[0].reference.id, writes[1].reference.id)
	assert.match(writes[0].reference.id, /^[a-f0-9]{64}$/)
	assert.deepEqual(writes[0].data, { lastActiveAt: 'SERVER_TIMESTAMP' })
	assert.deepEqual(writes[0].options, { merge: true })
	assert.equal([...storage.keys()].some(key => key.includes('account-alpha')), false)
})

test('failed writes do not save a local marker and a later trigger retries', async () => {
	storage.clear(); writes = []; failWrites = true
	let { trackAnalyticsActivity, getVietnamDateKey } = loadAnalytics()
	const today = getVietnamDateKey(new Date())
	await trackAnalyticsActivity('account-retry')
	assert.equal(storage.size, 0)
	assert.equal(writes.length, 1)

	failWrites = false
	await trackAnalyticsActivity('account-retry')
	assert.equal(writes.length, 2)
	assert.equal(storage.size, 1)
	assert.equal([...storage.values()][0], today)
})

test('returning on a new Vietnam calendar day updates the same account document', async () => {
	const RealDate = global.Date
	let now = new RealDate('2026-12-02T17:00:00.000Z')
	class ControlledDate extends RealDate {
		constructor(...args) { super(...(args.length ? args : [now])) }
		static now() { return now.getTime() }
	}
	global.Date = ControlledDate
	try {
		storage.clear(); writes = []; failWrites = false
		const { trackAnalyticsActivity } = loadAnalytics()
		await trackAnalyticsActivity('account-next-day')
		now = new RealDate('2026-12-03T17:00:00.000Z')
		await trackAnalyticsActivity('account-next-day')
		assert.equal(writes.length, 2)
		assert.equal(writes[0].reference.id, writes[1].reference.id)
		assert.equal([...storage.values()][0], '2026-12-04')
	} finally {
		global.Date = RealDate
	}
})

test('the same account ID maps to the same document in a fresh browser runtime', async () => {
	storage.clear(); writes = []; failWrites = false
	let { trackAnalyticsActivity } = loadAnalytics()
	await trackAnalyticsActivity('account-cross-device')
	const firstDocumentId = writes[0].reference.id

	storage.clear()
	trackAnalyticsActivity = loadAnalytics().trackAnalyticsActivity
	await trackAnalyticsActivity('account-cross-device')
	assert.equal(writes[1].reference.id, firstDocumentId)
})

test('daily history deduplicates the account on one day and retains both days across Vietnam midnight', async () => {
	const RealDate = global.Date
	let now = new RealDate('2026-12-03T16:59:59.000Z')
	global.Date = class extends RealDate {
		constructor(...args) { super(...(args.length ? args : [now])) }
		static now() { return now.getTime() }
	}
	try {
		storage.clear(); writes = []; failWrites = false
		const { trackDailyActivity, getDailyActivity } = loadAnalytics()
		await Promise.all([trackDailyActivity('history-account'), trackDailyActivity('history-account')])
		now = new RealDate('2026-12-03T17:00:00.000Z')
		await trackDailyActivity('history-account')
		assert.equal(writes.length, 2)
		assert.equal(writes[0].reference.id, writes[1].reference.id)
		const writtenDays = writes.map(write => write.reference.path[0])
		assert.equal(Number(writtenDays[1]) - Number(writtenDays[0]), 1)
		countResolver = query => Number(writtenDays.includes(query.path[0]))
		const days = await getDailyActivity()
		assert.equal(days.length, 14)
		assert.deepEqual(days.slice(-2), [
			{ date: '2026-12-03', count: 1 },
			{ date: '2026-12-04', count: 1 },
		])
	} finally {
		global.Date = RealDate
		countResolver = () => 0
	}
})

test('three aggregation queries run concurrently and preserve DAU ≤ WAU ≤ MAU', async () => {
	storage.clear(); countQueries = []; countConcurrency = { active: 0, max: 0 }
	const { getAnalyticsMetrics, getVietnamAnalyticsWindow } = loadAnalytics()
	const window = getVietnamAnalyticsWindow(new Date())
	const counts = new Map([
		[window.todayStart.getTime(), 3],
		[window.weekStart.getTime(), 8],
		[window.monthStart.getTime(), 20],
	])
	countResolver = query => counts.get(query.constraints[0].value.getTime())
	const { metrics } = await getAnalyticsMetrics(true)
	assert.equal(countConcurrency.max, 3)
	assert.equal(countQueries.length, 3)
	assert.ok(countQueries.every(query => query.constraints.length === 2 && query.constraints.every(filter => filter.field === 'lastActiveAt')))
	assert.deepEqual(metrics, { dau: 3, wau: 8, mau: 20 })
})

test('successful aggregate results are cached for repeated reads and force refresh bypasses the cache', async () => {
	countQueries = []
	countResolver = () => 7
	const { getAnalyticsMetrics } = loadAnalytics()
	const first = await getAnalyticsMetrics()
	const second = await getAnalyticsMetrics()
	assert.equal(first.cached, false)
	assert.equal(second.cached, true)
	assert.equal(countQueries.length, 3)
	await getAnalyticsMetrics(true)
	assert.equal(countQueries.length, 6)
})

test('zero MAU produces zero stickiness', async () => {
	const { getAnalyticsMetrics, getStickiness } = loadAnalytics()
	countResolver = () => 0
	const { metrics } = await getAnalyticsMetrics(true)
	assert.deepEqual(metrics, { dau: 0, wau: 0, mau: 0 })
	assert.equal(getStickiness(metrics), 0)
	assert.equal(Number.isFinite(getStickiness(metrics)), true)
})

test('the app entry point does not track an unauthenticated visitor', async () => {
	const { JSDOM } = require('jsdom')
	const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true })
	for (const key of ['window', 'document', 'HTMLElement', 'Event']) global[key] = dom.window[key]
	global.IS_REACT_ACT_ENVIRONMENT = true
	const React = require('react')
	const { act } = React
	const { createRoot } = require('react-dom/client')
	const UserActivity = require('../src/components/shared/UserActivity.tsx').default
	storage.clear(); writes = []; failWrites = false
	currentPath = '/dashboard'
	authState = { user: null, mounted: true, isLoggedIn: false }
	const root = createRoot(document.getElementById('root'))
	try {
		await act(async () => root.render(React.createElement(UserActivity)))
		await act(async () => new Promise(resolve => setTimeout(resolve, 15)))
		assert.equal(writes.length, 0)

		authState = { user: { id: 'authenticated-account' }, mounted: true, isLoggedIn: true }
		storage.set('access_token', 'test-token')
		await act(async () => root.render(React.createElement(UserActivity)))
		await act(async () => new Promise(resolve => setTimeout(resolve, 30)))
		assert.deepEqual(writes.map(write => write.reference.collectionName).sort(), ['analytics_days', 'analytics_users'])

		currentPath = '/settings'
		await act(async () => root.render(React.createElement(UserActivity)))
		await act(async () => new Promise(resolve => setTimeout(resolve, 15)))
		assert.equal(writes.length, 2)
	} finally {
		await act(async () => root.unmount())
		dom.window.close()
		delete global.window; delete global.document; delete global.HTMLElement; delete global.Event
		delete global.IS_REACT_ACT_ENVIRONMENT
	}
})
