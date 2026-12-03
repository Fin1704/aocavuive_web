'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { FaAt, FaCamera, FaChevronRight, FaKey, FaLock, FaShield, FaUser } from 'react-icons/fa6'

import UserAvatar from '@/components/shared/UserAvatar'
import CurrencyBalances from '@/components/shared/CurrencyBalances'

import { style } from '@/constants/style'
import { useAuth, AUTH_USER_KEY, AUTH_UPDATED_EVENT } from '@/hooks/useAuth'
import { setOwnUsername } from '@/services/authService'

type Tab = 'account' | 'security'

export default function SettingsPage() {
	const router = useRouter()
	const { user, mounted, isLoggedIn } = useAuth()
	const fileInputRef = useRef<HTMLInputElement>(null)

	const [tab, setTab] = useState<Tab>('account')
	const [twoFactor, setTwoFactor] = useState(false)

	// Username state
	const [usernameInput, setUsernameInput] = useState('')
	const [savingUsername, setSavingUsername] = useState(false)

	useEffect(() => {
		if (mounted && !isLoggedIn) router.replace('/login')
	}, [mounted, isLoggedIn, router])

	if (!mounted || !isLoggedIn) return null

	const joinDate = user!.created_at
		? new Date(user!.created_at).toLocaleDateString('vi-VN', {
				day: '2-digit',
				month: '2-digit',
				year: 'numeric',
		  })
		: '—'

	const hasUsername = !!user!.username

	const handleSetUsername = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!usernameInput.trim()) return
		setSavingUsername(true)
		try {
			const updated = await setOwnUsername(usernameInput.trim())
			// Đồng bộ hồ sơ cho các component đang hiển thị.
			localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updated))
			toast.success('Đặt username thành công!')
			setUsernameInput('')
			window.dispatchEvent(new Event(AUTH_UPDATED_EVENT))
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Lỗi đặt username')
		} finally {
			setSavingUsername(false)
		}
	}

	const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
		{ id: 'account', label: 'Tài khoản', icon: <FaUser size={13} /> },
		{ id: 'security', label: 'Bảo mật', icon: <FaShield size={13} /> },
	]

	return (
		<div className='mx-auto max-w-[1440px] space-y-8'>
			{/* Header */}
			<div className='rounded-2xl bg-cover bg-[center_35%] px-5 py-5 sm:px-7 sm:py-6' style={{ backgroundImage: "linear-gradient(90deg, color-mix(in srgb, var(--ocean-deep) 91%, transparent), color-mix(in srgb, var(--ocean-deep) 53%, transparent)), url('/ocean-intro/reef-landscape-clear.webp')" }}>
				<h1 className='text-2xl font-bold text-white'>Cài đặt</h1>
				<p className='mt-0.5 text-sm text-ocean-muted'>Quản lý tài khoản và bảo mật của bạn</p>
			</div>

			<div className='grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10'>
			<aside className='min-w-0 space-y-6' aria-label='Hồ sơ của bạn'>
			{/* Avatar card */}
			<div className='flex flex-wrap items-center gap-5 rounded-2xl bg-gradient-to-br from-ocean-raised to-ocean-deep p-6'>
				<div className='relative shrink-0'>
					<UserAvatar src={user!.avatar_url} name={user!.username ?? user!.email} size={80} className='text-2xl ring-2 ring-white/10' />
					<button
						onClick={() => fileInputRef.current?.click()}
						aria-label='Đổi ảnh đại diện'
						className='absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border border-white/15 bg-panel shadow-lg transition-colors hover:bg-white/10'>
						<FaCamera size={12} className='text-gray-300' />
					</button>
					<input
						ref={fileInputRef}
						type='file'
						accept='image/*'
						className='hidden'
						onChange={() => toast.info('Coming soon!')}
					/>
				</div>
				<div className='min-w-0 flex-1 basis-36'>
					{user!.username ? (
						<p className='break-all font-bold text-white text-lg'>@{user!.username}</p>
					) : (
						<p className='text-sm italic text-ocean-muted'>Chưa có username</p>
					)}
					<p className='mt-0.5 break-all text-sm text-ocean-muted'>{user!.email}</p>
					<p className='mt-0.5 text-xs text-ocean-muted/70'>Tham gia {joinDate}</p>
					{user!.roles && user!.roles.length > 0 && (
						<div className='flex flex-wrap gap-1.5 mt-2'>
							{user!.roles.map((r) => (
								<span
									key={r.id}
									className='rounded-full border border-white/10 bg-white/8 px-2 py-0.5 text-xs font-medium text-ocean-text'>
									{r.name}
								</span>
							))}
						</div>
					)}
				</div>
			</div>

			<section className='space-y-4 rounded-2xl bg-ocean-panel p-6' aria-label='Thông tin tiền tệ'>
				<h2 className='font-semibold'>Số dư của bạn</h2>
				<CurrencyBalances account={user!.account} className='text-sm text-white' />
			</section>

			</aside>
			<section className='min-w-0 space-y-6' aria-label='Cài đặt tài khoản'>
			{/* Tabs */}
			<div className='flex gap-6 border-b border-white/10'>
				{TABS.map((t) => (
					<button
						key={t.id}
						onClick={() => setTab(t.id)}
						aria-pressed={tab === t.id}
						className={`flex items-center justify-center gap-2 min-h-12 px-2 border-b-2 text-sm font-medium transition-colors ${
							tab === t.id
								? 'border-cyan-300 text-cyan-100'
								: 'border-transparent text-gray-400 hover:text-white'
						}`}>
						{t.icon}
						{t.label}
					</button>
				))}
			</div>

			{/* Tab: Tài khoản */}
			{tab === 'account' && (
				<div className='space-y-3'>
					{/* Info rows */}
					<div className='overflow-hidden rounded-2xl bg-ocean-panel'>
						<InfoRow label='Email' value={user!.email} />
						<InfoRow label='Ngày tham gia' value={joinDate} />
						<InfoRow label='User ID' value={user!.id} mono />
					</div>

					{/* Username section */}
					<div className='space-y-4 rounded-2xl bg-ocean-panel p-6'>
						<div className='flex flex-wrap items-center gap-3'>
							<div className='w-8 h-8 rounded-lg bg-white/8 flex items-center justify-center shrink-0'>
								<FaAt size={13} className='text-orange-400' />
							</div>
							<div>
								<p className='text-sm font-semibold text-white'>Username</p>
								<p className='text-xs text-gray-500'>
									{hasUsername
										? 'Đã đặt — không thể thay đổi'
										: 'Chỉ được đặt 1 lần duy nhất'}
								</p>
							</div>
							{hasUsername && (
								<div className='ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/8'>
									<FaLock size={10} className='text-gray-500' />
									<span className='break-all text-xs text-gray-400 font-mono'>@{user!.username}</span>
								</div>
							)}
						</div>

						{!hasUsername && (
							<form onSubmit={handleSetUsername} className='space-y-3'>
								<div className='relative'>
									<span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm select-none'>
										@
									</span>
									<input
										type='text'
										value={usernameInput}
										onChange={(e) => setUsernameInput(e.target.value)}
										placeholder='ten_nguoi_dung'
										minLength={3}
										maxLength={50}
										pattern='^[a-zA-Z0-9_]+$'
										className='h-10 w-full rounded-lg border border-white/10 bg-dark pl-7 pr-3 text-sm text-white placeholder:text-gray-600 focus:border-white/30 focus:outline-none'
									/>
								</div>
								<p className='text-xs text-gray-600'>
									3–50 ký tự · Chữ cái, số và dấu gạch dưới (_)
								</p>
								<button
									type='submit'
									disabled={savingUsername || !usernameInput.trim()}
									className='w-full h-10 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-50'
									style={{ backgroundImage: style.backgroundImage }}>
									{savingUsername ? 'Đang lưu...' : 'Xác nhận đặt username'}
								</button>
							</form>
						)}
					</div>
				</div>
			)}

			{/* Tab: Bảo mật */}
			{tab === 'security' && (
				<div className='overflow-hidden rounded-2xl bg-ocean-panel'>
					<button
						onClick={() => toast.info('Coming soon!')}
						className='w-full flex items-center justify-between px-5 py-4 hover:bg-white/5 transition-colors border-b border-white/5 group'>
						<div className='flex items-center gap-3'>
							<div className='w-8 h-8 rounded-lg bg-white/8 flex items-center justify-center'>
								<FaKey size={13} className='text-gray-400' />
							</div>
							<div className='text-left'>
								<p className='text-sm font-medium text-white'>Đổi mật khẩu</p>
								<p className='text-xs text-gray-500'>Cập nhật mật khẩu đăng nhập</p>
							</div>
						</div>
						<FaChevronRight size={12} className='text-gray-600 group-hover:text-gray-400 transition-colors' />
					</button>

					<div className='flex items-center justify-between px-5 py-4'>
						<div className='flex items-center gap-3'>
							<div className='w-8 h-8 rounded-lg bg-white/8 flex items-center justify-center'>
								<FaShield size={13} className='text-gray-400' />
							</div>
							<div>
								<p className='text-sm font-medium text-white'>Xác thực hai yếu tố</p>
								<p className='text-xs text-gray-500'>Bảo vệ tài khoản thêm một lớp</p>
							</div>
						</div>
						<button
							onClick={() => { setTwoFactor((v) => !v); toast.info('Coming soon!') }}
							className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${twoFactor ? '' : 'bg-white/15'}`}
							style={twoFactor ? { backgroundImage: style.backgroundImage } : {}}>
							<span
								className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${twoFactor ? 'left-6' : 'left-1'}`}
							/>
						</button>
					</div>
				</div>
			)}
			</section>
			</div>
		</div>
	)
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
	return (
		<div className='flex flex-col gap-2 px-6 py-5 border-b border-white/5 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6'>
			<span className='shrink-0 text-sm text-gray-400'>{label}</span>
			<span className={`min-w-0 break-all text-sm text-white sm:max-w-[70%] sm:text-right ${mono ? 'font-mono text-xs text-gray-300' : ''}`}>
				{value}
			</span>
		</div>
	)
}
