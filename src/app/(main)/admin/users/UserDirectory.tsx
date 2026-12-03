'use client'

import { useEffect, useState } from 'react'
import { Check, Eye, Flame, RefreshCw, Search } from 'lucide-react'
import CurrencyIcon from '@/components/shared/CurrencyIcon'
import { AdminUserDetail, AdminUserList, getAdminUser, listAdminUsers } from '@/services/adminUserService'
import { Skeleton } from '@/components/ui/skeleton'

const control = 'rounded-lg border border-white/10 bg-dark px-3 py-2 text-sm text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal/50 disabled:cursor-not-allowed disabled:opacity-40'
const display = (value: string | number | null | undefined) => value === null || value === undefined || value === '' ? '—' : String(value)
const onlineDate = (value: string | null) => value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false }) : 'Chưa ghi nhận'
const createdDate = (value: string | null) => {
	if (!value) return '—'
	const date = new Date(value)
	return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
}

function Fields({ entries }: { entries: [string, string | number | null | undefined][] }) {
	return <dl className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
		{entries.map(([label, value]) => <div key={label} className='min-w-0'>
			<dt className='flex items-center gap-1.5 text-xs text-gray-400'>{label === 'Vàng' ? <CurrencyIcon currency='gold' size={20} /> : label === 'Số dư Sò' ? <CurrencyIcon currency='so' size={20} /> : null}{label}</dt>
			<dd className='mt-1 text-sm text-white break-words whitespace-pre-wrap'>{display(value)}</dd>
		</div>)}
	</dl>
}

function UserDetails({ user }: { user: AdminUserDetail }) {
	const account = user.account
	const vip = account?.vip
	return <div className='space-y-6'>
		<Fields entries={[
			['User ID', user.id], ['Email', user.email], ['Username', user.username],
			['Xác minh email', user.is_verified ? 'Đã xác minh' : 'Chưa xác minh'],
			['URL avatar', user.avatar_url], ['Lần đổi username', user.username_changed_at],
			['IP đăng ký', user.register_ip], ['IP đăng nhập gần nhất', user.last_login_ip],
			['Ngày tạo user', user.created_at], ['Cập nhật user', user.updated_at],
			['Số dư Sò', user.shells?.toLocaleString('vi-VN')],
			['Combo điểm danh hiện tại', `${user.checkin_streak ?? 0} ngày`],
			['Combo cao nhất', `${user.checkin_best_streak ?? 0} ngày`],
			['Điểm danh gần nhất', user.last_checkin_date],
			['Online gần nhất (giờ Việt Nam)', onlineDate(user.last_online_at)],
		]} />
		<section className='space-y-3 border-t border-white/10 pt-4'>
			<h3 className='font-semibold'>Tài khoản · Vàng · EXP · VIP</h3>
			{account ? <Fields entries={[
				['Account ID', account.id], ['User ID của account', account.user_id],
				['Vàng', account.gold], ['EXP', account.experience],
				['Ngày tạo account', account.created_at], ['Cập nhật account', account.updated_at],
				['Cấp VIP', vip?.vip_level ?? 'Chưa có VIP'], ['EXP yêu cầu', vip?.exp_required],
				['VIP ID', vip?.id], ['Ngày tạo mốc VIP', vip?.created_at], ['Cập nhật mốc VIP', vip?.updated_at],
			]} /> : <p className='text-sm text-gray-400'>User chưa có dữ liệu tài khoản.</p>}
		</section>
		<section className='space-y-3 border-t border-white/10 pt-4'>
			<h3 className='font-semibold'>Vai trò và quyền</h3>
			{user.roles.length ? user.roles.map(role => <div key={role.id} className='rounded-lg border border-white/10 p-3'>
				<Fields entries={[
					['Tên vai trò', role.name], ['Slug', role.slug], ['Role ID', role.id], ['Mô tả', role.description],
					['Ngày tạo vai trò', role.created_at], ['Cập nhật vai trò', role.updated_at],
				]} />
			</div>) : <p className='text-sm text-gray-400'>Chưa được gán vai trò.</p>}
			{user.roles.some(role => role.slug === 'admin') && <p className='text-sm text-orange-300'>Admin có toàn bộ quyền quản trị.</p>}
			<p className='text-xs text-gray-400'>Các quyền được gán qua vai trò</p>
			<p className='text-sm break-words'>{user.permissions.length ? user.permissions.join(', ') : 'Chưa có quyền được gán.'}</p>
		</section>
	</div>
}

export default function UserDirectory({ revision, onSelect }: { revision: number; onSelect: (id: string) => void }) {
	const [query, setQuery] = useState('')
	const [filters, setFilters] = useState({ q: '', verified: '', page: 1 })
	const [list, setList] = useState<AdminUserList | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [selectedId, setSelectedId] = useState<string | null>(null)
	const [detail, setDetail] = useState<AdminUserDetail | null>(null)
	const [detailError, setDetailError] = useState('')
	const [detailLoading, setDetailLoading] = useState(false)
	const [retry, setRetry] = useState(0)
	const [detailRetry, setDetailRetry] = useState(0)

	useEffect(() => {
		const controller = new AbortController()
		setLoading(true)
		setError('')
		setList(null)
		listAdminUsers(filters, controller.signal).then(data => {
			if (!controller.signal.aborted) setList(data)
		}).catch(err => {
			if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Không thể tải danh sách')
		}).finally(() => { if (!controller.signal.aborted) setLoading(false) })
		return () => controller.abort()
	}, [filters, revision, retry])

	useEffect(() => {
		if (!selectedId) return
		const controller = new AbortController()
		setDetail(null)
		setDetailError('')
		setDetailLoading(true)
		getAdminUser(selectedId, controller.signal).then(data => {
			if (!controller.signal.aborted) setDetail(data)
		}).catch(err => {
			if (!controller.signal.aborted) setDetailError(err instanceof Error ? err.message : 'Không thể tải chi tiết')
		}).finally(() => { if (!controller.signal.aborted) setDetailLoading(false) })
		return () => controller.abort()
	}, [selectedId, revision, retry, detailRetry])

	const selectUser = (id: string) => {
		setDetail(null)
		setDetailError('')
		setDetailLoading(true)
		setSelectedId(id)
		setDetailRetry(value => value + 1)
		onSelect(id)
	}

	return <div className='space-y-5'>
		<section aria-labelledby='users-list-title' aria-busy={loading} className='overflow-hidden rounded-2xl border border-white/8 bg-semidark'>
			<div className='space-y-4 border-b border-white/8 p-4 sm:p-5'>
				<div className='flex flex-wrap items-center justify-between gap-3'>
					<div>
						<h2 id='users-list-title' className='text-lg font-semibold text-white'>Danh sách người dùng</h2>
						<p className='mt-1 text-xs text-ocean-muted'>{loading ? 'Đang tải tài khoản' : list ? `${list.pagination.total.toLocaleString('vi-VN')} tài khoản · Trang ${list.pagination.page}/${Math.max(1, list.pagination.pages)}` : 'Tìm kiếm và xem thông tin tài khoản'}</p>
					</div>
					<button type='button' aria-label='Tải lại danh sách' title='Tải lại' className={`${control} grid size-10 place-items-center p-0`} onClick={() => setRetry(value => value + 1)} disabled={loading}>
						<RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden='true' />
					</button>
				</div>
				<form className='flex flex-wrap gap-2.5' onSubmit={event => { event.preventDefault(); setFilters(value => ({ ...value, q: query.trim(), page: 1 })) }}>
					<label className='relative min-w-[220px] flex-1'>
						<span className='sr-only'>Tìm user theo email, username hoặc ID</span>
						<Search size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ocean-muted' aria-hidden='true' />
						<input placeholder='Email, username hoặc User ID' maxLength={255} className={`${control} h-10 w-full pl-9`} value={query} onChange={event => setQuery(event.target.value)} />
					</label>
					<select aria-label='Trạng thái xác minh email' className={`${control} h-10 min-w-44`} value={filters.verified} onChange={event => setFilters(value => ({ ...value, verified: event.target.value, page: 1 }))}>
						<option value=''>Tất cả trạng thái</option><option value='1'>Đã xác minh</option><option value='0'>Chưa xác minh</option>
					</select>
					<button className='inline-flex h-10 items-center gap-2 rounded-lg border border-brand-teal/25 bg-brand-teal/10 px-4 text-sm font-medium text-brand-teal transition-colors hover:bg-brand-teal/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal/50' type='submit'><Search size={15} aria-hidden='true' /> Tìm kiếm</button>
				</form>
			</div>

			{error && <p role='alert' className='mx-4 mt-4 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300 sm:mx-5'>{error} <button className='ml-2 underline underline-offset-2' onClick={() => setRetry(value => value + 1)}>Thử lại</button></p>}
			{!loading && list?.users.length === 0 && <p className='px-5 py-12 text-center text-sm text-gray-400'>Không tìm thấy người dùng phù hợp.</p>}

			{(loading || list) && <div className='space-y-3 p-3 xl:hidden'>
				{loading ? Array.from({ length: 5 }, (_, index) => <div key={index} className='space-y-4 rounded-xl border border-white/8 bg-[#171b21]/70 p-4'>
					<div className='flex items-center justify-between gap-3'><div className='space-y-2'><Skeleton className='h-4 w-32' /><Skeleton className='h-3 w-40' /></div><Skeleton className='h-6 w-20 rounded-full' /></div>
					<div className='grid grid-cols-2 gap-3'><Skeleton className='h-8 w-20' /><Skeleton className='h-8 w-20' /><Skeleton className='h-8 w-28' /><Skeleton className='h-8 w-20' /></div>
					<Skeleton className='h-9 w-full rounded-lg' />
				</div>) : list?.users.map(user => <article key={user.id} className={`rounded-xl border p-4 ${selectedId === user.id ? 'border-brand-teal/25 bg-brand-teal/[0.06]' : 'border-white/8 bg-[#171b21]/70'}`}>
					<div className='flex items-start justify-between gap-3'>
						<div className='min-w-0'><h3 className='truncate font-medium text-white'>{user.username ? `@${user.username}` : 'Chưa đặt username'}</h3><p className='mt-1 truncate text-sm text-gray-400'>{user.email}</p></div>
						<span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] ${user.is_verified ? 'bg-emerald-400/10 text-emerald-300' : 'bg-amber-400/10 text-amber-200'}`}>{user.is_verified ? <Check size={12} aria-hidden='true' /> : null}{user.is_verified ? 'Đã xác minh' : 'Chưa xác minh'}</span>
					</div>
					<dl className='mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/8 pt-3'>
						<div><dt className='text-[11px] text-gray-500'>Sò</dt><dd className='mt-1 inline-flex items-center gap-1 text-sm font-semibold text-amber-200'><CurrencyIcon currency='so' size={17} />{user.shells?.toLocaleString('vi-VN') ?? '—'}</dd></div>
						<div><dt className='text-[11px] text-gray-500'>Combo</dt><dd className='mt-1 inline-flex items-center gap-1 text-sm text-orange-200'><Flame size={14} aria-hidden='true' />{user.checkin_streak ?? 0} ngày</dd></div>
						<div><dt className='text-[11px] text-gray-500'>Online gần nhất</dt><dd title={user.last_online_at ? onlineDate(user.last_online_at) : undefined} className='mt-1 truncate text-xs text-gray-300'>{user.last_online_at ? onlineDate(user.last_online_at) : 'Chưa ghi nhận'}</dd></div>
						<div><dt className='text-[11px] text-gray-500'>Ngày tạo</dt><dd title={user.created_at ?? undefined} className='mt-1 text-xs text-gray-300'>{createdDate(user.created_at)}</dd></div>
					</dl>
					<p title={user.id} className='mt-3 truncate font-mono text-[11px] text-gray-500'>{user.id}</p>
					<button type='button' className='mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-white/10 text-sm text-gray-200 transition-colors hover:border-brand-teal/30 hover:bg-brand-teal/10 hover:text-brand-teal' onClick={() => selectUser(user.id)}><Eye size={15} aria-hidden='true' /> Xem chi tiết</button>
				</article>)}
			</div>}

			{(loading || list) && <div className='hidden overflow-x-auto xl:block'>
				<table className='w-full min-w-[1120px] table-fixed text-left text-sm text-gray-300'>
					<colgroup><col className='w-[23%]' /><col className='w-[19%]' /><col className='w-[12%]' /><col className='w-[8%]' /><col className='w-[9%]' /><col className='w-[14%]' /><col className='w-[9%]' /><col className='w-[6%]' /></colgroup>
					<thead className='sticky top-0 bg-[#171b21] text-[11px] text-ocean-muted'>
						<tr>{['Người dùng', 'Email', 'Xác minh', 'Sò', 'Combo', 'Online gần nhất', 'Ngày tạo', ''].map((label, index) => <th key={`${label}-${index}`} scope='col' className='px-3 py-3.5 font-medium first:pl-5 last:pr-5'>{label}</th>)}</tr>
					</thead>
					<tbody className='divide-y divide-white/[0.055]'>
						{loading ? Array.from({ length: 7 }, (_, index) => <tr key={index}>
							<td className='px-5 py-4'><Skeleton className='h-4 w-28' /><Skeleton className='mt-2 h-3 w-40' /></td>
							<td className='px-3 py-4'><Skeleton className='h-4 w-36' /></td>
							<td className='px-3 py-4'><Skeleton className='h-5 w-20 rounded-full' /></td>
							<td className='px-3 py-4'><Skeleton className='h-4 w-10' /></td>
							<td className='px-3 py-4'><Skeleton className='h-4 w-14' /></td>
							<td className='px-3 py-4'><Skeleton className='h-4 w-24' /></td>
							<td className='px-3 py-4'><Skeleton className='h-4 w-16' /></td>
							<td className='px-5 py-4'><Skeleton className='h-9 w-12 rounded-lg' /></td>
						</tr>) : list?.users.map(user => <tr key={user.id} className={`transition-colors ${selectedId === user.id ? 'bg-brand-teal/[0.06]' : 'hover:bg-white/[0.025]'}`}>
							<td className='px-5 py-3.5'>
								<p className='truncate font-medium text-white'>{user.username ? `@${user.username}` : 'Chưa đặt username'}</p>
								<p title={user.id} className='mt-1 max-w-[190px] truncate font-mono text-[11px] text-gray-500'>{user.id}</p>
							</td>
							<td className='px-3 py-3.5'><span title={user.email} className='block max-w-[220px] truncate'>{user.email}</span></td>
							<td className='px-3 py-3.5'>
								<span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs ${user.is_verified ? 'bg-emerald-400/10 text-emerald-300' : 'bg-amber-400/10 text-amber-200'}`}>
									{user.is_verified ? <Check size={13} aria-hidden='true' /> : <span className='size-1.5 rounded-full bg-current' aria-hidden='true' />}
									{user.is_verified ? 'Đã xác minh' : 'Chưa xác minh'}
								</span>
							</td>
							<td className='px-3 py-3.5 font-semibold text-amber-200 whitespace-nowrap'><span className='inline-flex items-center gap-1'><CurrencyIcon currency='so' size={18} />{user.shells?.toLocaleString('vi-VN') ?? '—'}</span></td>
							<td className='px-3 py-3.5'><span className='inline-flex items-center gap-1.5 whitespace-nowrap text-orange-200'><Flame size={14} aria-hidden='true' />{user.checkin_streak ?? 0} ngày</span></td>
							<td title={user.last_online_at ? onlineDate(user.last_online_at) : undefined} className='px-3 py-3.5 whitespace-nowrap text-xs'>{user.last_online_at ? onlineDate(user.last_online_at) : <span className='text-gray-500'>Chưa ghi nhận</span>}</td>
							<td title={user.created_at ?? undefined} className='px-3 py-3.5 whitespace-nowrap text-xs'>{createdDate(user.created_at)}</td>
							<td className='px-5 py-3.5'><button aria-label={`Xem chi tiết ${user.email}`} title='Xem chi tiết' className='grid size-9 place-items-center rounded-lg border border-white/10 text-gray-300 transition-colors hover:border-brand-teal/30 hover:bg-brand-teal/10 hover:text-brand-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal/50' onClick={() => selectUser(user.id)}><Eye size={16} aria-hidden='true' /></button></td>
						</tr>)}
					</tbody>
				</table>
			</div>}

			{!loading && list && <div className='flex flex-wrap items-center justify-between gap-3 border-t border-white/8 px-4 py-3.5 text-sm text-ocean-muted sm:px-5'>
				<span>{list.pagination.total.toLocaleString('vi-VN')} người dùng · Trang {list.pagination.page}/{Math.max(1, list.pagination.pages)}</span>
				<div className='flex gap-2'>
					<button className={control} disabled={list.pagination.page <= 1} onClick={() => setFilters(value => ({ ...value, page: list.pagination.page - 1 }))}>Trước</button>
					<button className={control} disabled={list.pagination.page >= list.pagination.pages} onClick={() => setFilters(value => ({ ...value, page: list.pagination.page + 1 }))}>Sau</button>
				</div>
			</div>}
		</section>
		{selectedId && <section aria-label='Chi tiết người dùng' aria-busy={detailLoading} className='bg-semidark rounded-2xl p-4 sm:p-6 text-white space-y-4'>
			<div className='flex justify-between items-center gap-3'><h2 className='text-lg font-semibold'>Chi tiết người dùng</h2><button className={control} onClick={() => setSelectedId(null)}>Đóng</button></div>
			<p className='font-mono text-xs text-gray-400 break-all'>{selectedId}</p>
			{detailLoading && <div role='status' aria-label='Đang tải chi tiết người dùng' className='grid grid-cols-1 gap-4 sm:grid-cols-2'>{Array.from({ length: 8 }, (_, index) => <div key={index}><Skeleton className='h-3 w-24' /><Skeleton className='mt-2 h-4 w-40' /></div>)}</div>}
			{detailError && <p role='alert' className='text-red-300'>{detailError} <button className={control} onClick={() => setDetailRetry(value => value + 1)}>Thử lại</button></p>}
			{detail && <UserDetails user={detail} />}
		</section>}
	</div>
}
