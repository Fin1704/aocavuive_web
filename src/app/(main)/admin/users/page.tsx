'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { FaAt, FaLock } from 'react-icons/fa6'

import { style } from '@/constants/style'
import { useAuth } from '@/hooks/useAuth'
import { adminSetUsername } from '@/services/authService'
import UserDirectory from './UserDirectory'

export default function AdminUsersPage() {
	const router = useRouter()
	const { isLoggedIn, mounted, isAdmin } = useAuth()

	const [userId, setUserId] = useState('')
	const [newUsername, setNewUsername] = useState('')
	const [saving, setSaving] = useState(false)
	const [revision, setRevision] = useState(0)
	const [lastResult, setLastResult] = useState<{ userId: string; username: string } | null>(null)

	useEffect(() => {
		if (!mounted) return
		if (!isLoggedIn || !isAdmin) router.replace('/')
	}, [mounted, isLoggedIn, isAdmin, router])

	if (!mounted || !isLoggedIn || !isAdmin) return null

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!userId.trim() || !newUsername.trim()) return
		setSaving(true)
		try {
			const updated = await adminSetUsername(userId.trim(), newUsername.trim())
			toast.success(`Đã đặt username @${updated.username} cho ${updated.email}`)
			setLastResult({ userId: updated.id, username: updated.username! })
			setRevision(value => value + 1)
			setUserId('')
			setNewUsername('')
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Lỗi đặt username')
		} finally {
			setSaving(false)
		}
	}

	return (
		<div className='mx-auto w-full max-w-[1440px] space-y-6'>
			<nav aria-label='Breadcrumb' className='flex items-center gap-3 text-sm'>
				<Link href='/admin' className='inline-flex min-h-9 items-center gap-1.5 text-gray-400 transition-colors hover:text-white'>
					← Quản trị
				</Link>
				<span className='text-gray-600'>/</span>
				<span className='text-gray-300'>Người dùng</span>
			</nav>
			<header>
				<h1 className='text-2xl font-bold tracking-tight text-white sm:text-3xl'>Quản lý người dùng</h1>
				<p className='mt-2 text-sm text-ocean-muted'>Tìm tài khoản, xem hoạt động và cập nhật username.</p>
			</header>

			<UserDirectory revision={revision} onSelect={setUserId} />

			{/* Change username */}
			<section aria-labelledby='change-username-title' className='max-w-2xl rounded-2xl border border-white/8 bg-semidark p-5 sm:p-6 space-y-5'>
				<div className='flex items-center gap-3'>
					<div className='grid size-10 place-items-center rounded-xl bg-orange-400/10'>
						<FaAt size={16} className='text-orange-400' />
					</div>
					<div>
						<h2 id='change-username-title' className='font-semibold text-white'>Đổi username</h2>
						<p className='mt-0.5 text-xs text-ocean-muted'>Chọn một tài khoản trong danh sách để điền User ID.</p>
					</div>
				</div>

				<form onSubmit={handleSubmit} className='space-y-3'>
					<div className='space-y-1'>
						<label className='text-xs text-gray-400'>User ID</label>
						<input
							type='text'
							value={userId}
							onChange={(e) => setUserId(e.target.value)}
							placeholder='UUID của người dùng'
							className='w-full h-10 rounded-lg bg-dark border border-white/10 text-white px-3 text-sm font-mono placeholder:text-gray-600 placeholder:font-sans focus:outline-none focus:border-brand-teal/50 focus:ring-2 focus:ring-brand-teal/20'
						/>
					</div>
					<div className='space-y-1'>
						<label className='text-xs text-gray-400'>Username mới</label>
						<div className='relative'>
							<span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm select-none'>@</span>
							<input
								type='text'
								value={newUsername}
								onChange={(e) => setNewUsername(e.target.value)}
								placeholder='ten_nguoi_dung'
								minLength={3}
								maxLength={50}
								pattern='^[a-zA-Z0-9_]+$'
								className='w-full h-10 rounded-lg bg-dark border border-white/10 text-white pl-7 pr-3 text-sm placeholder:text-gray-600 focus:outline-none focus:border-brand-teal/50 focus:ring-2 focus:ring-brand-teal/20'
							/>
						</div>
					<p className='text-xs text-ocean-muted'>3–50 ký tự · Chữ cái, số và dấu gạch dưới (_)</p>
					</div>
					<button
						type='submit'
						disabled={saving || !userId.trim() || !newUsername.trim()}
						className='w-full h-11 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-50'
						style={{ backgroundImage: style.backgroundImage }}>
						{saving ? 'Đang lưu...' : 'Đặt username'}
					</button>
				</form>

				{lastResult && (
					<div className='flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/20'>
						<FaLock size={12} className='text-green-400 shrink-0' />
					<p className='text-xs text-green-400 break-words'>
							Thành công: <span className='font-mono font-semibold'>@{lastResult.username}</span>
							<span className='text-green-500/70 ml-1 font-mono break-all'>· {lastResult.userId}</span>
						</p>
					</div>
				)}
			</section>
		</div>
	)
}
