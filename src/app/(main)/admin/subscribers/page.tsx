'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { collection, getDocs } from 'firebase/firestore'
import moment from 'moment'
import 'moment/locale/vi'
import { ArrowLeft, Globe2, Mail, Monitor, RefreshCw, Search, Users } from 'lucide-react'

import { useAuth } from '@/hooks/useAuth'
import { db } from '@/config/firebase'
import { ISubscriber } from '@/interfaces/subscriber'
import { Skeleton } from '@/components/ui/skeleton'

function toDate(value: unknown): Date | null {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
	if (typeof value === 'number' || typeof value === 'string') {
		const date = new Date(value)
		return Number.isNaN(date.getTime()) ? null : date
	}
	if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
		const date = value.toDate()
		return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null
	}
	if (value && typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') {
		return new Date(value.seconds * 1000)
	}
	return null
}

export default function AdminSubscribersPage() {
	const router = useRouter()
	const { isLoggedIn, mounted, isAdmin } = useAuth()

	const [subscribers, setSubscribers] = useState<ISubscriber[]>([])
	const [loading, setLoading] = useState(true)
	const [loadError, setLoadError] = useState(false)
	const [search, setSearch] = useState('')
	const [reload, setReload] = useState(0)

	useEffect(() => {
		if (!mounted) return
		if (!isLoggedIn || !isAdmin) router.replace('/')
	}, [mounted, isLoggedIn, isAdmin, router])

	useEffect(() => {
		if (!mounted || !isAdmin) return
		let active = true
		setLoading(true)
		setLoadError(false)
		;(async () => {
			try {
				const snapshot = await getDocs(collection(db, 'subscribers'))
				const data = snapshot.docs.map((subscriber) => ({ ...subscriber.data(), id: subscriber.id })) as ISubscriber[]
				data.sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))
				if (active) setSubscribers(data)
			} catch {
				if (active) setLoadError(true)
			} finally {
				if (active) setLoading(false)
			}
		})()
		return () => { active = false }
	}, [mounted, isAdmin, reload])

	const filteredSubscribers = useMemo(() => {
		const term = search.trim().toLocaleLowerCase()
		if (!term) return subscribers
		return subscribers.filter(subscriber => [subscriber.email, subscriber.ipAddress, subscriber.language]
			.some(value => value?.toLocaleLowerCase().includes(term)))
	}, [search, subscribers])

	if (!mounted || !isLoggedIn || !isAdmin) return null

	return (
		<div className='mx-auto w-full max-w-[1440px] space-y-6'>
			<nav aria-label='Breadcrumb' className='flex items-center gap-3 text-sm'>
				<Link href='/admin' className='inline-flex min-h-9 items-center gap-1.5 text-gray-400 transition-colors hover:text-white'>
					<ArrowLeft size={15} aria-hidden='true' /> Quản trị
				</Link>
				<span className='text-gray-600'>/</span>
				<span className='text-gray-300'>Subscribers</span>
			</nav>

			<header className='flex flex-wrap items-end justify-between gap-4'>
				<div>
					<h1 className='text-2xl font-bold tracking-tight text-white sm:text-3xl'>Danh sách nhận tin</h1>
					<p className='mt-2 text-sm text-ocean-muted'>Email đã đăng ký nhận cập nhật từ Ao Cá Vui Vẻ.</p>
				</div>
				<div className='inline-flex items-center gap-3 rounded-xl border border-white/8 bg-semidark px-4 py-3'>
					<Users size={17} className='text-brand-teal' aria-hidden='true' />
					<strong className='text-lg tabular-nums text-white'>{loading ? '—' : subscribers.length}</strong>
					<span className='text-sm text-ocean-muted'>đăng ký</span>
				</div>
			</header>

			<section aria-labelledby='subscribers-list-title' aria-busy={loading} className='overflow-hidden rounded-2xl border border-white/8 bg-semidark'>
				<div className='flex flex-wrap items-center justify-between gap-4 border-b border-white/8 px-4 py-4 sm:px-6'>
					<div className='flex items-center gap-3'>
						<div className='grid size-9 place-items-center rounded-xl bg-brand-teal/10 text-brand-teal'><Mail size={17} aria-hidden='true' /></div>
						<div>
							<h2 id='subscribers-list-title' className='font-semibold text-white'>Subscribers</h2>
							<p className='mt-0.5 text-xs text-ocean-muted'>{loading ? 'Đang tải danh sách' : `${filteredSubscribers.length} trong ${subscribers.length} địa chỉ`}</p>
						</div>
					</div>
					<div className='flex w-full gap-2 sm:w-auto'>
						<label className='relative min-w-0 flex-1 sm:w-80'>
							<span className='sr-only'>Tìm subscriber</span>
							<Search size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ocean-muted' aria-hidden='true' />
							<input value={search} onChange={event => setSearch(event.target.value)} placeholder='Tìm email, IP hoặc ngôn ngữ' className='h-10 w-full rounded-lg border border-white/10 bg-dark pl-9 pr-3 text-sm text-white outline-none transition-colors placeholder:text-gray-500 focus:border-brand-teal/50 focus:ring-2 focus:ring-brand-teal/20' />
						</label>
						<button type='button' onClick={() => setReload(value => value + 1)} disabled={loading} aria-label='Tải lại danh sách' title='Tải lại' className='grid size-10 shrink-0 place-items-center rounded-lg border border-white/10 text-ocean-muted transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50'>
							<RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden='true' />
						</button>
					</div>
				</div>

				{!loading && loadError ? (
					<div role='alert' className='px-6 py-12 text-center'>
						<p className='text-sm text-red-200'>Không tải được danh sách subscribers.</p>
						<button type='button' onClick={() => setReload(value => value + 1)} className='mt-3 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-white/5'>Thử lại</button>
					</div>
				) : !loading && subscribers.length === 0 ? (
					<div className='px-6 py-16 text-center'>
						<Mail size={26} className='mx-auto text-gray-500' aria-hidden='true' />
						<p className='mt-3 font-medium text-white'>Chưa có subscriber nào</p>
						<p className='mt-1 text-sm text-ocean-muted'>Địa chỉ đăng ký sẽ xuất hiện ở đây.</p>
					</div>
				) : !loading && filteredSubscribers.length === 0 ? (
					<div className='px-6 py-12 text-center text-sm text-ocean-muted'>Không tìm thấy địa chỉ phù hợp.</div>
				) : (
					<div className='overflow-x-auto'>
						<table className='w-full min-w-[850px] table-fixed text-left text-sm text-white'>
							<colgroup><col className='w-[31%]' /><col className='w-[20%]' /><col className='w-[14%]' /><col className='w-[15%]' /><col className='w-[20%]' /></colgroup>
							<thead className='sticky top-0 bg-[#171b21] text-xs text-ocean-muted'>
								<tr>
									<th scope='col' className='px-5 py-3.5 font-medium'>Email</th>
									<th scope='col' className='px-4 py-3.5 font-medium'>IP đăng ký</th>
									<th scope='col' className='px-4 py-3.5 font-medium'>Ngôn ngữ</th>
									<th scope='col' className='px-4 py-3.5 font-medium'>Màn hình</th>
									<th scope='col' className='px-5 py-3.5 font-medium'>Thời gian</th>
								</tr>
							</thead>
							<tbody className='divide-y divide-white/[0.055]'>
								{loading ? Array.from({ length: 8 }, (_, index) => <tr key={index}>
									<td className='px-5 py-4'><Skeleton className='h-4 w-3/4' /></td>
									<td className='px-4 py-4'><Skeleton className='h-4 w-2/3' /></td>
									<td className='px-4 py-4'><Skeleton className='h-5 w-12 rounded-full' /></td>
									<td className='px-4 py-4'><Skeleton className='h-4 w-16' /></td>
									<td className='px-5 py-4'><Skeleton className='h-4 w-24' /></td>
								</tr>) : filteredSubscribers.map(subscriber => {
									const createdAt = toDate(subscriber.createdAt)
									return <tr key={subscriber.id} className='transition-colors hover:bg-white/[0.025]'>
										<td className='px-5 py-4 font-medium text-white'><span className='block truncate' title={subscriber.email}>{subscriber.email}</span></td>
										<td className='px-4 py-4 font-mono text-xs text-gray-400'>{subscriber.ipAddress ?? '—'}</td>
										<td className='px-4 py-4'><span className='inline-flex items-center gap-1.5 rounded-full bg-white/[0.045] px-2.5 py-1 text-xs text-gray-300'><Globe2 size={12} aria-hidden='true' />{subscriber.language ?? '—'}</span></td>
										<td className='px-4 py-4 text-gray-400'>{subscriber.screenWidth && subscriber.screenHeight ? <span className='inline-flex items-center gap-1.5'><Monitor size={14} aria-hidden='true' />{subscriber.screenWidth}×{subscriber.screenHeight}</span> : '—'}</td>
										<td className='px-5 py-4 text-gray-400' title={createdAt?.toLocaleString('vi-VN')}>{createdAt ? moment(createdAt).locale('vi').fromNow() : 'Chưa rõ'}</td>
									</tr>
								})}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</div>
	)
}
