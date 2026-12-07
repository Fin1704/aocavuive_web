const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')
const ts = require('typescript')

const source = readFileSync(require.resolve('../src/services/webAnalytics.ts'), 'utf8')
const { outputText } = ts.transpileModule(source, {
	compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})

function loadTracker({ browser = true, supported = true, referrer = '' } = {}) {
	const events = []
	const defaults = []
	const configs = []
	const modules = []
	const app = {}
	const sdk = {
		isSupported: async () => supported,
		initializeAnalytics: (_app, { config }) => { configs.push(config); return {} },
		setDefaultEventParameters: params => defaults.push({ ...params }),
		logEvent: (_analytics, name, params) => events.push({ name, params: { ...params } }),
	}
	const window = { location: {} }
	const context = {
		URL,
		...(browser ? { window, document: { referrer } } : {}),
		exports: {},
		require(name) {
			modules.push(name)
			if (name === 'firebase/analytics') return sdk
			if (name === '@/config/firebase') return { app }
			throw new Error(`Unexpected module ${name}`)
		},
	}
	runInNewContext(outputText, context)
	return {
		events, defaults, configs, modules,
		prepareEvent: context.exports.prepareWebEvent,
		visit(path) {
			const url = new URL(path, 'https://game.example')
			window.location = url
			return context.exports.trackWebPageView(url.pathname)
		},
	}
}

test('tracks each supported page once per navigation and strips private URL data', async () => {
	const tracker = loadTracker({ referrer: 'https://old.example/private?email=test@example.com' })
	const campaign = 'utm_source=old_game&utm_medium=referral&utm_campaign=prelaunch&utm_content=launcher_banner'
	await tracker.visit(`/?${campaign}&utm_term=test%40example.com&token=private#email`)
	await tracker.visit(`/?${campaign}`)
	await tracker.visit('/blogs/test-post?email=private')
	await tracker.visit('/admin/users?token=private')
	await tracker.visit('/blogs/new')
	await tracker.visit('/blogs/test-post')
	await tracker.visit('/blogs/hồ-cá')
	await tracker.visit('/blogs/test%40example.com')

	assert.deepEqual(tracker.events, [
		{ name: 'page_view', params: { page_location: `https://game.example/?${campaign}`, page_referrer: 'https://old.example' } },
		{ name: 'page_view', params: { page_location: 'https://game.example/blogs/test-post', page_referrer: `https://game.example/?${campaign}` } },
		{ name: 'page_view', params: { page_location: 'https://game.example/blogs/test-post', page_referrer: 'https://game.example/' } },
		{ name: 'page_view', params: { page_location: 'https://game.example/blogs/h%E1%BB%93-c%C3%A1', page_referrer: 'https://game.example/blogs/test-post' } },
	])
	assert.equal(tracker.configs.length, 1)
	assert.equal(tracker.configs[0].send_page_view, false)
	assert.ok(tracker.defaults.some(params => params.page_location === 'https://game.example/' && params.page_referrer === ''))
})

test('form events use the originating page and fixed parameters even when navigation happens before success', async () => {
	const tracker = loadTracker()
	await tracker.visit('/?utm_source=old_game&email=private')
	await tracker.prepareEvent('launch_updates_start')()
	const trackLead = tracker.prepareEvent('generate_lead')
	await tracker.visit('/register?token=private')
	const trackSignUp = tracker.prepareEvent('sign_up')
	await tracker.visit('/login')
	await trackLead()
	await trackSignUp()
	await tracker.prepareEvent('sign_up')()

	assert.deepEqual(tracker.events.filter(({ name }) => name !== 'page_view'), [
		{ name: 'launch_updates_start', params: { page_location: 'https://game.example/?utm_source=old_game', page_referrer: '' } },
		{ name: 'generate_lead', params: { page_location: 'https://game.example/?utm_source=old_game', page_referrer: '', lead_type: 'launch_updates' } },
		{ name: 'sign_up', params: { page_location: 'https://game.example/register', page_referrer: 'https://game.example/?utm_source=old_game', method: 'email' } },
	])
})

test('server calls, unsupported browsers and excluded entry routes never initialize Firebase Analytics', async () => {
	for (const [options, page, modules] of [
		[{ browser: false }, '/', []],
		[{ supported: false }, '/', ['firebase/analytics']],
		[{}, '/admin', []],
	]) {
		const tracker = loadTracker(options)
		await tracker.visit(page)
		await tracker.prepareEvent('generate_lead')()
		assert.deepEqual(tracker.events, [])
		assert.deepEqual(tracker.configs, [])
		assert.deepEqual(tracker.modules, modules)
	}
})
