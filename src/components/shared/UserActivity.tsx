'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

import { accountRequest } from '@/services/checkInService'
import { useAuth } from '@/hooks/useAuth'
import { trackAnalyticsActivity, trackDailyActivity } from '@/services/analyticsService'

export default function UserActivity() {
	const pathname = usePathname()
	const { user, mounted, isLoggedIn } = useAuth()

	useEffect(() => {
		let pending: AbortController | null = null
		const ping = async () => {
			if (document.hidden || pending) return
			try { if (!localStorage.getItem('access_token')) return } catch { return }
			const controller = new AbortController()
			pending = controller
			try { await accountRequest('/account/activity', 'POST', controller.signal) } catch { /* Retry on next visible heartbeat. */ }
			finally { if (pending === controller) pending = null }
		}
		const visibility = () => { if (document.hidden) { pending?.abort(); pending = null } else void ping() }
		void ping()
		const timer = setInterval(ping, 60_000)
		document.addEventListener('visibilitychange', visibility)
		return () => { clearInterval(timer); pending?.abort(); document.removeEventListener('visibilitychange', visibility) }
	}, [])

	useEffect(() => {
		if (!mounted || !isLoggedIn || !user?.id || !pathname) return

		const account = user.id
		const trackIfVisible = () => {
			if (document.visibilityState !== 'visible') return
			void trackAnalyticsActivity(account)
			void trackDailyActivity(account)
		}
		trackIfVisible()
		const timer = setInterval(trackIfVisible, 60_000)
		document.addEventListener('visibilitychange', trackIfVisible)
		return () => {
			clearInterval(timer)
			document.removeEventListener('visibilitychange', trackIfVisible)
		}
	}, [isLoggedIn, mounted, pathname, user?.id])

	return null
}
