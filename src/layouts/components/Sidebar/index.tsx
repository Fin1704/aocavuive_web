'use client'

import { memo } from 'react'
import Image from 'next/image'

import {
	IconSettings, IconSettingsFilled,
	IconBuildingStore,
	IconArticle, IconArticleFilled,
	IconShield, IconShieldFilled,
	IconStar, IconStarFilled,
	IconLayoutDashboard, IconLayoutDashboardFilled,
} from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

import ActiveLink from './ActiveLink'

const publicPages = [
	{
		href: '/',
		label: 'Trung tâm sự kiện',
		icon: <IconStar size={18} stroke={1.75} />,
		activeIcon: <IconStarFilled size={18} />,
	},
	{
		href: '/marketplace',
		label: 'Chợ trời',
		icon: <IconBuildingStore size={18} stroke={1.75} />,
		activeIcon: <IconBuildingStore size={18} stroke={2.5} />,
	},
]

const authPages = [
	{
		href: '/dashboard',
		label: 'Dashboard',
		icon: <IconLayoutDashboard size={18} stroke={1.75} />,
		activeIcon: <IconLayoutDashboardFilled size={18} />,
	},
	{
		href: '/settings',
		label: 'Cài đặt',
		icon: <IconSettings size={18} stroke={1.75} />,
		activeIcon: <IconSettingsFilled size={18} />,
	},
]

const adminSubPages = [
	{
		href: '/admin/grant-admin',
		label: 'Cấp quyền admin',
		icon: <IconShield size={18} stroke={1.75} />,
		activeIcon: <IconShieldFilled size={18} />,
	},
	{
		href: '/admin',
		label: 'Tổng quan',
		icon: <IconShield size={18} stroke={1.75} />,
		activeIcon: <IconShieldFilled size={18} />,
	},
	{
		href: '/admin/blogs',
		label: 'Blogs',
		icon: <IconArticle size={18} stroke={1.75} />,
		activeIcon: <IconArticleFilled size={18} />,
	},
]

const Sidebar = () => {
	const { isAdmin, canGrantAdmin, isLoggedIn, mounted } = useAuth()

	return (
		<div className='shrink-0 hidden md:flex flex-col justify-between py-4 px-2 w-52 h-full border-r border-white/10 bg-dark'>
			<div className='flex flex-col gap-1'>
				{mounted && canGrantAdmin && (
					<div className='flex flex-col gap-0.5'>
						<p className='text-[10px] text-gray-500 uppercase tracking-widest px-3 pt-1 pb-0.5'>
							Admin
						</p>
						{adminSubPages.filter(page => isAdmin || page.href === '/admin/grant-admin').map((page) => (
							<ActiveLink
								key={page.href}
								href={page.href}
								label={page.label}
								icon={page.icon}
								activeIcon={page.activeIcon}
								indent
							/>
						))}
					</div>
				)}
				{mounted && isLoggedIn && authPages.map((page) => (
					<ActiveLink
						key={page.href}
						{...page}
					/>
				))}
				{publicPages.map((page) => (
					<ActiveLink
						key={page.href}
						{...page}
					/>
				))}
			</div>

			<div className='px-1'>
				<Button
					className='w-full justify-start gap-3 bg-transparent hover:bg-white/5 text-gray-500 hover:text-white px-3'
					onClick={() =>
						window.open(
							'https://www.facebook.com/aocavuive.games',
							'_blank',
						)
					}>
					<Image src='/facebook.svg' alt='Facebook' width={32} height={32} className='size-8 shrink-0 object-contain' />
					<span className='text-sm'>Facebook</span>
				</Button>
			</div>
		</div>
	)
}

export default memo(Sidebar)
