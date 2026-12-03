'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { ArrowLeft, Check, Crown, Pencil, Plus, Star, Trash2, X } from 'lucide-react'

import { style } from '@/constants/style'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import {
	VipTier,
	getVipTiers,
	createVipTier,
	updateVipTier,
	deleteVipTier,
} from '@/services/vipService'

const expFormatter = new Intl.NumberFormat('vi-VN')
const fieldClass = 'h-11 w-full rounded-lg border border-white/10 bg-dark px-3 text-sm text-white outline-none transition-colors placeholder:text-gray-500 focus:border-brand-teal/50 focus:ring-2 focus:ring-brand-teal/20'
const iconButtonClass = 'grid size-9 place-items-center rounded-lg border border-white/10 text-gray-300 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal/50 disabled:cursor-not-allowed disabled:opacity-40'

export default function AdminVipPage() {
	const router = useRouter()
	const { isLoggedIn, mounted, isAdmin } = useAuth()

	const [tiers, setTiers] = useState<VipTier[]>([])
	const [loading, setLoading] = useState(true)
	const [loadError, setLoadError] = useState(false)
	const [newVipLevel, setNewVipLevel] = useState('')
	const [newExpRequired, setNewExpRequired] = useState('')
	const [creating, setCreating] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [editExpValue, setEditExpValue] = useState('')
	const [updatingId, setUpdatingId] = useState<string | null>(null)
	const [deletingId, setDeletingId] = useState<string | null>(null)

	useEffect(() => {
		if (!mounted) return
		if (!isLoggedIn || !isAdmin) router.replace('/')
	}, [mounted, isLoggedIn, isAdmin, router])

	const fetchTiers = async () => {
		setLoading(true)
		setLoadError(false)
		try {
			const data = await getVipTiers()
			setTiers(data)
		} catch (err: unknown) {
			setLoadError(true)
			toast.error(err instanceof Error ? err.message : 'Không tải được danh sách mốc VIP.')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		if (!mounted || !isAdmin) return
		void fetchTiers()
	}, [mounted, isAdmin])

	const orderedTiers = useMemo(() => [...tiers].sort((a, b) => a.vip_level - b.vip_level), [tiers])

	const handleCreate = async (event: React.FormEvent) => {
		event.preventDefault()
		const level = Number(newVipLevel)
		const exp = Number(newExpRequired)
		if (!Number.isInteger(level) || level < 1 || !Number.isFinite(exp) || exp < 0) return
		setCreating(true)
		try {
			await createVipTier(level, exp)
			toast.success(`Đã thêm mốc VIP ${level}.`)
			setNewVipLevel('')
			setNewExpRequired('')
			await fetchTiers()
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Không thêm được mốc VIP.')
		} finally {
			setCreating(false)
		}
	}

	const handleUpdate = async (tier: VipTier) => {
		const exp = Number(editExpValue)
		if (!Number.isFinite(exp) || exp < 0) return
		setUpdatingId(tier.id)
		try {
			await updateVipTier(tier.id, exp)
			toast.success(`Đã cập nhật mốc VIP ${tier.vip_level}.`)
			setEditingId(null)
			setEditExpValue('')
			await fetchTiers()
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Không cập nhật được mốc VIP.')
		} finally {
			setUpdatingId(null)
		}
	}

	const handleDelete = async (tier: VipTier) => {
		if (!confirm(`Xóa mốc VIP ${tier.vip_level}?`)) return
		setDeletingId(tier.id)
		try {
			await deleteVipTier(tier.id)
			toast.success(`Đã xóa mốc VIP ${tier.vip_level}.`)
			await fetchTiers()
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Không xóa được mốc VIP.')
		} finally {
			setDeletingId(null)
		}
	}

	if (!mounted || !isLoggedIn || !isAdmin) return null

	return (
		<div className='mx-auto w-full max-w-[1440px] space-y-6'>
			<nav aria-label='Breadcrumb' className='flex items-center gap-3 text-sm'>
				<Link href='/admin' className='inline-flex min-h-9 items-center gap-1.5 text-gray-400 transition-colors hover:text-white'>
					<ArrowLeft size={15} aria-hidden='true' /> Quản trị
				</Link>
				<span className='text-gray-600'>/</span>
				<span className='text-gray-300'>Mốc VIP</span>
			</nav>

			<header className='flex flex-wrap items-end justify-between gap-4'>
				<div>
					<h1 className='text-2xl font-bold tracking-tight text-white sm:text-3xl'>Quản lý mốc VIP</h1>
					<p className='mt-2 text-sm text-ocean-muted'>Đặt lượng EXP tối thiểu cho từng cấp thành viên.</p>
				</div>
				<div className='inline-flex items-center gap-3 rounded-xl border border-white/8 bg-semidark px-4 py-3'>
					<Crown size={18} className='text-amber-300' aria-hidden='true' />
					<strong className='text-lg tabular-nums text-white'>{loading ? '—' : orderedTiers.length}</strong>
					<span className='text-sm text-ocean-muted'>mốc đang dùng</span>
				</div>
			</header>

			<div className='grid max-w-6xl gap-5 xl:grid-cols-[minmax(280px,0.78fr)_minmax(0,1.22fr)]'>
				<section aria-labelledby='add-vip-title' className='h-fit rounded-2xl border border-white/8 bg-semidark p-5 sm:p-6'>
					<div className='mb-5 flex items-center gap-3'>
						<div className='grid size-10 place-items-center rounded-xl bg-amber-300/10 text-amber-300'><Plus size={19} aria-hidden='true' /></div>
						<div>
							<h2 id='add-vip-title' className='font-semibold text-white'>Thêm mốc mới</h2>
							<p className='mt-0.5 text-xs text-ocean-muted'>Cấp và EXP cần đạt</p>
						</div>
					</div>
					<form onSubmit={handleCreate} className='space-y-4'>
						<label className='block space-y-1.5 text-xs text-gray-400'>
							<span>Cấp VIP</span>
							<div className='relative'>
								<Star size={15} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-amber-300/70' aria-hidden='true' />
								<input type='number' min={1} step={1} required value={newVipLevel} onChange={event => setNewVipLevel(event.target.value)} placeholder='Ví dụ: 7' className={`${fieldClass} pl-9`} />
							</div>
						</label>
						<label className='block space-y-1.5 text-xs text-gray-400'>
							<span>EXP tối thiểu</span>
							<input type='number' min={0} step={1} required value={newExpRequired} onChange={event => setNewExpRequired(event.target.value)} placeholder='Ví dụ: 5000' className={fieldClass} />
						</label>
						<p className='text-xs leading-5 text-gray-500'>Người chơi cần đạt mốc EXP này để lên cấp VIP tương ứng.</p>
						<button type='submit' disabled={creating || !newVipLevel || !newExpRequired} className='inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50' style={{ backgroundImage: style.backgroundImage }}>
							<Plus size={16} aria-hidden='true' />{creating ? 'Đang thêm mốc…' : 'Thêm mốc VIP'}
						</button>
					</form>
				</section>

				<section aria-labelledby='vip-tiers-title' className='min-w-0 rounded-2xl border border-white/8 bg-semidark p-4 sm:p-5'>
					<div className='mb-4 flex items-center justify-between gap-3'>
						<div>
							<h2 id='vip-tiers-title' className='font-semibold text-white'>Các mốc hiện tại</h2>
							<p className='mt-1 text-xs text-ocean-muted'>Sắp xếp theo cấp VIP</p>
						</div>
						<Star size={17} className='text-amber-300' aria-hidden='true' />
					</div>

					{loading ? <div className='grid gap-3 sm:grid-cols-2'>{Array.from({ length: 4 }, (_, index) => <div key={index} className='rounded-xl border border-white/8 p-4'><Skeleton className='h-10 w-10 rounded-xl' /><Skeleton className='mt-4 h-4 w-24' /><Skeleton className='mt-3 h-7 w-32' /></div>)}</div> : loadError ? (
						<div role='alert' className='rounded-xl border border-red-400/15 bg-red-400/5 px-5 py-10 text-center'>
							<p className='text-sm text-red-200'>Không tải được các mốc VIP.</p>
							<button type='button' onClick={() => void fetchTiers()} className='mt-3 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-white/5'>Thử lại</button>
						</div>
					) : orderedTiers.length === 0 ? (
						<div className='rounded-xl border border-dashed border-white/10 px-5 py-12 text-center'>
							<Star size={22} className='mx-auto text-gray-500' aria-hidden='true' />
							<p className='mt-3 text-sm font-medium text-white'>Chưa có mốc VIP</p>
							<p className='mt-1 text-xs text-ocean-muted'>Tạo mốc đầu tiên bằng biểu mẫu bên cạnh.</p>
						</div>
					) : (
						<ol className='grid gap-3 sm:grid-cols-2'>
							{orderedTiers.map(tier => {
								const isEditing = editingId === tier.id
								const isUpdating = updatingId === tier.id
								const isDeleting = deletingId === tier.id
								return <li key={tier.id} className={`min-w-0 rounded-xl border p-4 transition-colors ${isEditing ? 'border-brand-teal/25 bg-brand-teal/[0.035]' : 'border-white/8 bg-[#171b21]/70 hover:border-white/12'}`}>
									<div className='flex items-start justify-between gap-3'>
										<div className='flex min-w-0 items-center gap-3'>
											<div className='grid size-10 shrink-0 place-items-center rounded-xl border border-amber-300/15 bg-amber-300/10 text-amber-200'><Star size={17} fill='currentColor' aria-hidden='true' /></div>
											<div className='min-w-0'><h3 className='font-semibold text-white'>VIP {tier.vip_level}</h3><p className='mt-0.5 text-xs text-ocean-muted'>Cấp thành viên</p></div>
										</div>
										{!isEditing && <div className='flex shrink-0 gap-1.5'>
											<button type='button' aria-label={`Sửa mốc VIP ${tier.vip_level}`} title='Sửa' className={iconButtonClass} onClick={() => { setEditingId(tier.id); setEditExpValue(String(tier.exp_required)) }} disabled={!!updatingId || !!deletingId}><Pencil size={14} aria-hidden='true' /></button>
											<button type='button' aria-label={`Xóa mốc VIP ${tier.vip_level}`} title='Xóa' className={`${iconButtonClass} hover:border-red-400/20 hover:bg-red-400/10 hover:text-red-300`} onClick={() => void handleDelete(tier)} disabled={!!updatingId || !!deletingId}><Trash2 size={14} aria-hidden='true' /></button>
										</div>}
									</div>
									{isEditing ? <div className='mt-4 flex items-end gap-2'>
										<label className='min-w-0 flex-1 space-y-1.5 text-xs text-gray-400'><span>EXP tối thiểu</span><input autoFocus type='number' min={0} step={1} value={editExpValue} onChange={event => setEditExpValue(event.target.value)} className={`${fieldClass} h-10`} /></label>
										<button type='button' aria-label='Lưu thay đổi' title='Lưu' onClick={() => void handleUpdate(tier)} disabled={isUpdating || editExpValue === ''} className='grid size-10 shrink-0 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300 transition-colors hover:bg-emerald-400/20 disabled:opacity-40'><Check size={17} aria-hidden='true' /></button>
										<button type='button' aria-label='Hủy chỉnh sửa' title='Hủy' onClick={() => { setEditingId(null); setEditExpValue('') }} disabled={isUpdating} className='grid size-10 shrink-0 place-items-center rounded-lg border border-white/10 text-gray-300 transition-colors hover:bg-white/5 disabled:opacity-40'><X size={16} aria-hidden='true' /></button>
									</div> : <div className='mt-4 flex items-baseline gap-2 border-t border-white/8 pt-3'>
										<strong className='text-xl tabular-nums text-white'>{expFormatter.format(tier.exp_required)}</strong>
										<span className='text-xs text-ocean-muted'>EXP tối thiểu</span>
									</div>}
									{isDeleting && <p role='status' className='mt-2 text-xs text-ocean-muted'>Đang xóa mốc VIP {tier.vip_level}…</p>}
								</li>
							})}
						</ol>
					)}
				</section>
			</div>
		</div>
	)
}
