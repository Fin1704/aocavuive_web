'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackWebPageView } from '@/services/webAnalytics'

export default function WebAnalytics() {
	const pathname = usePathname()
	useEffect(() => {
		if (pathname) void trackWebPageView(pathname)
	}, [pathname])
	return null
}
