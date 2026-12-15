'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Search, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { adminByEmail, type AdminTarget } from '@/services/adminUserService'

export default function GrantAdminPage() {
	const router = useRouter()
	const { mounted, isLoggedIn, isAdmin, canGrantAdmin } = useAuth()
	const [email, setEmail] = useState('')
	const [target, setTarget] = useState<AdminTarget | null>(null)
	const [pending, setPending] = useState<'search' | 'grant' | null>(null)
	const [error, setError] = useState('')
	const [granted, setGranted] = useState(false)
	const busy = useRef(false)

	useEffect(() => {
		if (mounted && (!isLoggedIn || !canGrantAdmin)) router.replace('/')
	}, [mounted, isLoggedIn, canGrantAdmin, router])

	if (!mounted || !isLoggedIn || !canGrantAdmin) return null

	function reset() {
		setTarget(null)
		setGranted(false)
		setError('')
	}

	async function submit(account?: AdminTarget) {
		if (busy.current) return
		busy.current = true
		setPending(account ? 'grant' : 'search')
		setError('')
		try {
			const result = await adminByEmail(account?.email ?? email.trim(), account?.id)
			setTarget(result)
			setGranted(!!account)
		} catch (cause) {
			reset()
			setError(cause instanceof Error && !(cause instanceof TypeError)
				? cause.message : 'Không nhận được phản hồi. Hãy tra cứu lại để kiểm tra quyền hiện tại.')
		} finally {
			busy.current = false
			setPending(null)
		}
	}

	return (
		<div className='mx-auto w-full max-w-2xl space-y-6 px-4 py-8 text-white'>
			<Link href={isAdmin ? '/admin' : '/'} className='inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white'>
				<ArrowLeft size={16} /> {isAdmin ? 'Quản trị' : 'Trang chủ'}
			</Link>
			<header className='space-y-2'>
				<h1 className='flex items-center gap-3 text-2xl font-bold'><ShieldCheck className='text-brand-teal' />Cấp quyền admin</h1>
				<p className='text-sm text-gray-400'>Nhập email đăng ký để tìm và xác nhận tài khoản nhận quyền.</p>
			</header>
			<form onSubmit={event => { event.preventDefault(); void submit() }} className='space-y-3'>
				<label htmlFor='grant-email' className='text-sm font-medium'>Email tài khoản</label>
				<div className='flex flex-col gap-3 sm:flex-row'>
					<input id='grant-email' type='email' autoComplete='off' required maxLength={255}
						value={email} disabled={!!pending} placeholder='ten@example.com'
						onChange={event => { setEmail(event.target.value); reset() }}
						className='min-h-12 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-4 focus:border-brand-teal focus:outline-none' />
					<button disabled={!!pending || !email.trim()} className='flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 font-semibold text-black disabled:opacity-50'>
						<Search size={18} />{pending === 'search' ? 'Đang tìm…' : 'Tra cứu'}
					</button>
				</div>
			</form>
			{error && <p role='alert' className='text-red-300'>{error}</p>}
			<div aria-live='polite'>
				{target && (
					<section className='space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5'>
						<div className='space-y-1 break-words'>
							<h2 className='font-semibold'>{target.username || 'Chưa đặt tên'}</h2>
							<p>{target.email}</p>
							<p className='text-sm text-gray-400'>ID · {target.id}</p>
							<p className={target.is_verified ? 'text-sm text-teal-300' : 'text-sm text-orange-300'}>
								{target.is_verified ? 'Email đã xác minh' : 'Email chưa xác minh'}
							</p>
						</div>
						{target.is_self ? <p>Không thể tự cấp quyền cho tài khoản đang đăng nhập.</p>
							: target.is_admin ? <p className='text-teal-300'>{granted ? 'Đã cấp quyền admin.' : 'Tài khoản này đã có quyền admin.'}</p>
							: <>
								<p className='rounded-xl bg-orange-400/10 p-4 text-sm text-orange-200'>Tài khoản này sẽ có toàn quyền quản trị, bao gồm quyền cấp admin cho người khác.</p>
								<div className='flex flex-wrap justify-end gap-3'>
									<button disabled={!!pending} onClick={reset} className='min-h-12 rounded-xl border border-white/15 px-5'>Hủy</button>
									<button disabled={!!pending} onClick={() => void submit(target)} className='min-h-12 rounded-xl bg-orange-400 px-5 font-semibold text-black disabled:opacity-50'>
										{pending === 'grant' ? 'Đang cấp quyền…' : 'Xác nhận cấp admin'}
									</button>
								</div>
							</>}
					</section>
				)}
			</div>
		</div>
	)
}
