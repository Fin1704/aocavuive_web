'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import CurrencyIcon from '@/components/shared/CurrencyIcon'
import { ReactNode } from 'react'

import Header from '../components/Header'
import Sidebar from '../components/Sidebar'
import OceanIntro from '@/components/OceanIntro'
import UserActivity from '@/components/shared/UserActivity'

const DefaultLayout = ({ children }: { children: ReactNode }) => {
	const pathname = usePathname()

	const content = (
		<>
			<UserActivity />
			<Header />

			<div className='flex h-[calc(100dvh-64px)] overflow-hidden'>
				<Sidebar />

				<div className='no-scrollbar relative min-w-0 min-h-0 overflow-x-hidden flex-1 overflow-y-auto'>
					<main tabIndex={-1} className='px-4 sm:px-6 pt-6 pb-16 text-white'>
						<nav aria-label='Điều hướng nhanh' className='mb-4 flex gap-2 md:hidden'>
						<Link href='/dashboard' className='flex-1 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-semidark px-4 py-3 text-sm font-semibold text-orange-300 md:hidden'>
							<CurrencyIcon currency='so' />
							Điểm danh nhận Sò
						</Link>
						<Link href='/marketplace' aria-current={pathname === '/marketplace' ? 'page' : undefined} className='flex min-h-11 items-center justify-center rounded-xl bg-semidark px-4 py-3 text-sm font-semibold text-orange-300 focus-visible:outline-2 focus-visible:outline-primary aria-[current=page]:bg-primary/15'>Chợ trời</Link>
						</nav>
						{children}
					</main>
				</div>
			</div>
		</>
	)
	return <>
		<div id='app-shell' className='h-dvh overflow-hidden bg-darker'>{content}</div>
		{pathname === '/' && <OceanIntro contentId='app-shell'>{null}</OceanIntro>}
	</>
}

export default DefaultLayout
