'use client'

import clsx from 'clsx'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FC, memo, ReactNode } from 'react'
import { IconLock } from '@tabler/icons-react'

interface ActiveLinkProps {
	href: string
	icon: ReactNode
	activeIcon: ReactNode
	label: string
	locked?: boolean
	indent?: boolean
}

const ActiveLink: FC<ActiveLinkProps> = ({ href, icon, activeIcon, label, locked, indent }) => {
	const pathname = usePathname()
	const isActive = pathname === href || (href !== '/' && href !== '/admin' && pathname.startsWith(`${href}/`))

	return (
		<Link
			href={href}
			aria-current={isActive ? 'page' : undefined}
			className={clsx(
				'flex items-center gap-3 py-2 rounded-lg text-sm transition-colors w-full',
				indent ? 'px-4' : 'px-3',
				isActive
					? 'bg-primary/15 text-primary'
					: 'text-gray-400 hover:text-white hover:bg-white/5',
			)}>
			<span className='shrink-0 text-base' aria-hidden='true'>{isActive ? activeIcon : icon}</span>
			<span className='flex-1 font-medium'>{label}</span>
			{locked && <IconLock size={14} className='shrink-0 text-gray-600' />}
		</Link>
	)
}

export default memo(ActiveLink)
