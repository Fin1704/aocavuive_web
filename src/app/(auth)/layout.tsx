import type { ReactNode } from 'react'
import type { Metadata } from 'next'

import AuthOcean from './_components/AuthOcean'

export const metadata: Metadata = {
	title: 'Đăng nhập hoặc đăng ký',
	robots: { index: false, follow: false },
}

export default function AuthLayout({ children }: { children: ReactNode }) {
	return (
		<div className='relative isolate min-h-screen w-full flex items-center justify-center px-4 py-10 sm:px-6'>
			<AuthOcean />
			{children}
		</div>
	)
}
