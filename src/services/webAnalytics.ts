import type { Analytics } from 'firebase/analytics'

type FirebaseAnalytics = typeof import('firebase/analytics')

const trackedPages = new Set(['/', '/blogs', '/dashboard', '/login', '/marketplace', '/register', '/settings'])
const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id']
const webEvents = {
	launch_updates_start: { path: '/', params: {} },
	generate_lead: { path: '/', params: { lead_type: 'launch_updates' } },
	sign_up: { path: '/register', params: { method: 'email' } },
} as const

interface PageContext {
	page_location: string
	page_referrer: string
}

let sdkRequest: Promise<{ sdk: FirebaseAnalytics; analytics: Analytics } | null> | undefined
let previousPath: string | undefined
let previousPageLocation: string | undefined
let pageContext: PageContext | undefined

function trackedPath(pathname: string): string | null {
	const path = pathname.replace(/\/$/, '') || '/'
	if (trackedPages.has(path)) return path
	const slug = /^\/blogs\/([^/]+)$/.exec(path)?.[1]
	if (slug) {
		try {
			const decoded = decodeURIComponent(slug)
			if (decoded.toLowerCase() !== 'new' && /^[\p{L}\p{M}\p{N}_-]+$/u.test(decoded)) {
				return `/blogs/${encodeURIComponent(decoded)}`
			}
		} catch {
			return null
		}
	}
	return null
}

function pageLocation(path: string, url: URL): string {
	const location = new URL(path, url.origin)
	for (const key of campaignKeys) {
		const value = url.searchParams.get(key)
		if (value && /^[a-z0-9_-]{1,100}$/i.test(value)) location.searchParams.set(key, value)
	}
	return location.href
}

function referrerLocation(referrer: string, origin: string): string {
	if (!referrer) return ''
	try {
		const url = new URL(referrer)
		if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
		if (url.origin === origin) return new URL(trackedPath(url.pathname) ?? '/', origin).href
		return url.origin
	} catch {
		return ''
	}
}

function loadAnalytics(context: PageContext) {
	sdkRequest ??= (async () => {
		const sdk = await import('firebase/analytics')
		if (!(await sdk.isSupported())) return null
		const { app } = await import('@/config/firebase')
		sdk.setDefaultEventParameters({ ...context, page_title: '' })
		const analytics = sdk.initializeAnalytics(app, {
			config: {
				send_page_view: false,
				allow_google_signals: false,
				allow_ad_personalization_signals: false,
			},
		})
		return { sdk, analytics }
	})().catch(() => null)
	return sdkRequest
}

export async function trackWebPageView(pathname: string): Promise<void> {
	if (typeof window === 'undefined') return
	if (pathname === previousPath) return
	previousPath = pathname

	const url = new URL(window.location.href)
	const path = trackedPath(pathname)
	if (!path) {
		pageContext = undefined
		const safeLocation = new URL('/', url.origin).href
		previousPageLocation = safeLocation
		try {
			const client = await sdkRequest
			client?.sdk.setDefaultEventParameters({ page_location: safeLocation, page_referrer: '', page_title: '' })
		} catch {
			// Analytics is best-effort and must never interfere with navigation.
		}
		return
	}

	const context = {
		page_location: pageLocation(path, url),
		page_referrer: previousPageLocation ?? referrerLocation(document.referrer, url.origin),
	}
	pageContext = context
	previousPageLocation = context.page_location
	try {
		const client = await loadAnalytics(context)
		if (!client) return
		client.sdk.setDefaultEventParameters({ ...context, page_title: '' })
		client.sdk.logEvent(client.analytics, 'page_view', context)
	} catch {
		// Analytics is best-effort and must never interfere with navigation.
	}
}

export function prepareWebEvent(name: keyof typeof webEvents) {
	const { path, params } = webEvents[name]
	if (typeof window !== 'undefined' && trackedPath(window.location.pathname) === path) {
		void trackWebPageView(window.location.pathname)
	}
	const context = previousPath && trackedPath(previousPath) === path ? pageContext : undefined
	return async () => {
		if (!context) return
		try {
			const client = await loadAnalytics(context)
			if (client) client.sdk.logEvent<string>(client.analytics, name, { ...context, ...params })
		} catch {
			// Analytics is best-effort and must never interfere with forms.
		}
	}
}
