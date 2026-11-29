import './globals.css'

import { Metadata } from 'next'
import localFont from 'next/font/local'
import { Toaster } from '@/components/ui/sonner'

import DefaultLayout from '@/layouts/Default'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'

const geist = localFont({
	src: './fonts/Geist-Variable.woff2',
	weight: '100 900',
	variable: '--font-geist-sans',
	display: 'swap',
})

export const metadata: Metadata = {
	title: 'Ao cá vui vẻ',
	description:
		'Trang chủ chính thức của ao cá vui vẻ, chơi là ghiền, thử ngay!!!',
}

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<html lang='vi'>
			<body className={`${geist.className} ${geist.variable} antialiased`} suppressHydrationWarning>
				<DefaultLayout>{children}</DefaultLayout>
				<Toaster />
				<Analytics />
				<SpeedInsights />
			</body>
		</html>
	)
}
