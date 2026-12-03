'use client'

import { memo } from 'react'
import { IconChevronDown, IconSettings, IconLogout } from '@tabler/icons-react'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'

import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'
import UserAvatar from '@/components/shared/UserAvatar'
import CurrencyBalances from '@/components/shared/CurrencyBalances'

import { Button } from '@/components/ui/button'
import { style } from '@/constants/style'
import { useAuth } from '@/hooks/useAuth'

const Header = () => {
	const { user, isLoggedIn, logout, mounted } = useAuth()

	const displayName = user?.username ?? user?.email?.split('@')[0] ?? 'User'

	return (
		<div className='h-16 sticky top-0 left-0 w-full z-20 flex items-center justify-between border-b border-white/10 bg-dark px-3 sm:px-5'>
			<Link href='/'>
				<Image
					src='/logo.png'
					alt='Logo'
					width={50}
					height={50}
				/>
			</Link>

			<div className='flex items-center gap-2 sm:gap-3'>
				<Button
					onClick={() => toast.info('Coming soon!')}
					className='hidden md:inline-flex bg-semidark text-xs md:text-base text-white rounded-full'>
					<Image
						src='/quests-tasks-icon.png'
						alt='Quests Tasks Icon'
						width={40}
						height={40}
						className='w-8 h-8 sm:w-10 sm:h-10 object-contain'
					/>
				</Button>

				{!mounted ? null : isLoggedIn ? (
					<>
						<CurrencyBalances account={user?.account} className='text-xs text-white' />
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<button type='button' className='group flex items-center gap-2 rounded-xl p-1.5 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-primary data-[state=open]:bg-white/5' aria-label='Menu tài khoản'>
									<UserAvatar src={user?.avatar_url} name={displayName} className={user?.account?.vip ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-dark' : ''} />
									<span className='hidden sm:block text-sm font-semibold text-white max-w-32 truncate'>{displayName}</span>
									{user?.account?.vip && <span className='rounded-md bg-amber-400/15 px-2 py-1 text-xs font-bold text-amber-300'>VIP {user.account.vip.vip_level}</span>}
									<IconChevronDown size={14} className='text-gray-400 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none' />
								</button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align='end' className='w-52 border-white/10 bg-dark text-white'>
								<DropdownMenuItem asChild className='focus:bg-primary/10 focus:text-primary'>
									<Link href='/settings'><IconSettings /> Cài đặt</Link>
								</DropdownMenuItem>
								<DropdownMenuSeparator className='bg-white/10' />
								<DropdownMenuItem onSelect={logout} className='text-red-300 focus:bg-red-400/10 focus:text-red-300'><IconLogout /> Đăng xuất</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</>
				) : (
					<>
						<Link
							href='/login'
							className='px-2 sm:px-4 py-2 text-sm font-semibold text-white rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 transition-colors'>
							Đăng nhập
						</Link>

						<Link
							href='/register'
							className='px-2 sm:px-4 py-2 text-sm font-semibold text-white rounded-lg transition-opacity hover:opacity-90'
							style={{ backgroundImage: style.backgroundImage }}>
							Đăng ký
						</Link>
					</>
				)}
			</div>
		</div>
	)
}

export default memo(Header)
