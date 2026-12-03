import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
	title: 'Tổng quan tài khoản',
	robots: { index: false, follow: false },
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
	return children
}
