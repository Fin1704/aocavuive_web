'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Database, ShieldAlert, ShieldCheck } from 'lucide-react'

import { useAuth } from '@/hooks/useAuth'
import { runDatabaseMigration } from '@/services/migrationService'
import AnalyticsOverview from './_components/AnalyticsOverview'

const MENU_ITEMS = [
	{
		href: '/admin/client-updates',
		label: 'Cập nhật game',
		description: 'Phát hành, khôi phục và quản lý cập nhật Windows, Android, iOS',
		icon: '📦',
	},
	{
		href: '/admin/servers',
		label: 'Quản lý Servers',
		description: 'Thêm, sửa, xóa danh sách máy chủ game',
		icon: '🖥️',
	},
	{
		href: '/admin/csv-links',
		label: 'Quản lý Link CSV',
		description: 'Lưu trữ và ánh xạ link Google Sheets CSV theo Key',
		icon: '📊',
	},
	{
		href: '/admin/vip',
		label: 'Quản lý mốc VIP',
		description: 'Tạo, chỉnh sửa và xóa các mốc VIP theo exp',
		icon: '⭐',
	},
	{
		href: '/admin/exp',
		label: 'Quản lý Exp',
		description: 'Đặt hoặc cộng exp trực tiếp cho người dùng',
		icon: '🎯',
	},
	{
		href: '/admin/posts',
		label: 'Bài đăng sự kiện',
		description: 'Tạo và quản lý các thông báo, sự kiện trong game',
		icon: '📢',
	},
	{
		href: '/admin/subscribers',
		label: 'Subscribers',
		description: 'Xem danh sách người đã đăng ký nhận thông báo',
		icon: '📬',
	},
	{
		href: '/admin/users',
		label: 'Quản lý Users',
		description: 'Đổi username và thông tin tài khoản người dùng',
		icon: '👤',
	},
	{
		href: '/admin/blogs',
		label: 'Quản lý Blogs',
		description: 'Thêm, sửa, xóa các bài viết trên trang web',
		icon: '📝',
	},
]

export default function AdminPage() {
	const router = useRouter()
	const { isLoggedIn, mounted, isAdmin } = useAuth()
	const [migrationOpen, setMigrationOpen] = useState(false)
	const [migrationSecret, setMigrationSecret] = useState('')
	const [isMigrating, setIsMigrating] = useState(false)
	const [lastMigrated, setLastMigrated] = useState<string | null>(null)

	useEffect(() => {
		if (!mounted) return
		if (!isLoggedIn || !isAdmin) router.replace('/')
	}, [mounted, isLoggedIn, isAdmin, router])

	const closeMigration = () => {
		if (isMigrating) return
		setMigrationSecret('')
		setMigrationOpen(false)
	}

	const handleMigrate = async () => {
		const secret = migrationSecret.trim()
		if (!secret || isMigrating) return
		setIsMigrating(true)
		const toastId = toast.loading('Đang chạy database migration…')
		try {
			const result = await runDatabaseMigration(secret)
			setLastMigrated(new Date(result.executed_at).toLocaleString('vi-VN'))
			setMigrationOpen(false)
			toast.success('Migration database thành công.', { id: toastId })
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Migration database thất bại.', { id: toastId })
		} finally {
			setMigrationSecret('')
			setIsMigrating(false)
		}
	}

	if (!mounted || !isLoggedIn || !isAdmin) return null

	return (
		<div className='mx-auto max-w-[1440px] space-y-7'>
			<header className='flex flex-wrap items-center justify-between gap-5 border-b border-white/8 pb-6'>
				<div className='flex items-center gap-4'>
					<ShieldCheck size={24} className='shrink-0 text-brand-teal' aria-hidden='true' />
					<div>
						<p className='text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-teal/80'>Quản trị hệ thống</p>
						<h1 className='mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl'>Trang quản trị</h1>
						<p className='mt-1 text-sm text-ocean-muted'>Bảng điều khiển và các công cụ quản lý Ao Cá Vui Vẻ</p>
					</div>
				</div>
				<div className='flex items-center gap-3'>
					{lastMigrated && <span className='hidden rounded-full border border-state-success/15 bg-state-success/5 px-3 py-2 text-xs text-state-success sm:inline'>Lần chạy: {lastMigrated}</span>}
					<button
						type='button'
						onClick={() => setMigrationOpen(true)}
						className='inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-orange/40 bg-brand-orange px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-orange/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold'
					>
						<Database size={17} aria-hidden='true' /> Migrate database
					</button>
				</div>
			</header>

			<AnalyticsOverview />

			<section aria-labelledby='admin-tools-title' className='space-y-4'>
				<div className='flex items-end justify-between gap-4'>
					<div>
						<p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-ocean-muted/65'>Không gian làm việc</p>
						<h2 id='admin-tools-title' className='mt-1 text-lg font-semibold text-white'>Công cụ quản trị</h2>
					</div>
					<span className='rounded-full border border-white/8 px-3 py-1 text-xs text-ocean-muted'>{MENU_ITEMS.length} công cụ</span>
				</div>
				<div className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3'>
					{MENU_ITEMS.map((item) => (
						<Link
							key={item.href}
							href={item.href}
							className='group flex min-h-24 items-start gap-4 rounded-xl border border-white/[0.07] px-4 py-5 transition-colors hover:border-white/15 hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal/60'
						>
							<span className='w-9 shrink-0 pt-0.5 text-2xl leading-none' aria-hidden='true'>
								{item.icon}
							</span>
							<span className='min-w-0 flex-1 space-y-1.5 pt-0.5'>
								<span className='block font-semibold text-white transition-colors group-hover:text-brand-orange'>
									{item.label}
								</span>
								<span className='block text-sm leading-5 text-ocean-muted/75'>{item.description}</span>
							</span>
						</Link>
					))}
				</div>
			</section>

			{migrationOpen && (
				<div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm' role='presentation'>
					<form
						onSubmit={(event) => { event.preventDefault(); void handleMigrate() }}
						role='dialog'
						aria-modal='true'
						aria-labelledby='migration-dialog-title'
						aria-describedby='migration-dialog-description'
						className='w-full max-w-md space-y-5 rounded-2xl border border-amber-400/20 bg-panel p-6 text-white shadow-2xl'
					>
						<div>
							<h2 id='migration-dialog-title' className='flex items-center gap-2 text-lg font-bold'><ShieldAlert size={20} className='text-amber-400' aria-hidden='true' /> Chạy Database Migration</h2>
							<p id='migration-dialog-description' className='mt-2 text-sm leading-6 text-gray-300'>Nhập MIGRATE_SECRET trong file .env của Account. Secret chỉ dùng cho request này và không được lưu trên trình duyệt.</p>
						</div>
						<label className='block text-sm text-gray-300'>
							Migration secret
							<input
								autoFocus
								type='password'
								autoComplete='off'
								value={migrationSecret}
								onChange={(event) => setMigrationSecret(event.target.value)}
								disabled={isMigrating}
								className='mt-2 w-full rounded-xl border border-white/15 bg-dark px-3 py-2.5 text-white outline-none focus:ring-2 focus:ring-amber-400 disabled:opacity-60'
							/>
						</label>
						<div className='flex justify-end gap-3'>
							<button type='button' onClick={closeMigration} disabled={isMigrating} className='min-h-11 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-white/40 disabled:opacity-50 cursor-pointer'>Hủy</button>
							<button type='submit' disabled={isMigrating || !migrationSecret.trim()} className='min-h-11 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer'>
								{isMigrating ? 'Đang migrate…' : 'Xác nhận migrate'}
							</button>
						</div>
					</form>
				</div>
			)}
		</div>
	)
}
