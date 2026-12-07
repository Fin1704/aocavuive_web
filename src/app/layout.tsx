import './globals.css'

import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Toaster } from '@/components/ui/sonner'
import WebAnalytics from '@/components/shared/WebAnalytics'

import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'

const geist = localFont({
	src: '../assets/fonts/Geist-Variable.woff2',
	weight: '100 900',
	variable: '--font-geist-sans',
	display: 'swap',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
const socialImage = '/ocean-intro/reef-landscape-clear.webp'
const siteTitle = 'Ao Cá Vui Vẻ'
const siteDescription = 'Khám phá đại dương, tham gia sự kiện và quản lý tài khoản Ao Cá Vui Vẻ.'

export const metadata: Metadata = {
	title: { default: siteTitle, template: `%s | ${siteTitle}` },
	description: siteDescription,
	applicationName: siteTitle,
	keywords: ['Ao Cá Vui Vẻ', 'game câu cá', 'đại dương', 'sự kiện'],
	robots: { index: true, follow: true },
	twitter: {
		card: siteUrl ? 'summary_large_image' : 'summary',
		title: siteTitle,
		description: siteDescription,
		...(siteUrl ? { images: [socialImage] } : {}),
	},
	...(siteUrl ? {
		metadataBase: new URL(siteUrl),
		openGraph: {
			type: 'website',
			locale: 'vi_VN',
			siteName: siteTitle,
			title: siteTitle,
			description: siteDescription,
			images: [{ url: socialImage, width: 1200, height: 630, alt: siteTitle }],
		},
	} : {
		openGraph: { type: 'website', locale: 'vi_VN', siteName: siteTitle, title: siteTitle, description: siteDescription },
	}),
}

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<html lang='vi'>
			<body className={`${geist.className} ${geist.variable} antialiased`} suppressHydrationWarning>
				{children}
				<Toaster />
				<WebAnalytics />
				<Analytics />
				<SpeedInsights />
			</body>
		</html>
	)
}
