'use client'

import { useEffect, useState } from 'react'
import { Activity, CalendarDays, RefreshCw, Users } from 'lucide-react'

import {
	AnalyticsMetricsResult,
	getAnalyticsMetrics,
	getCachedAnalyticsMetrics,
	getStickiness,
} from '@/services/analyticsService'

const numberFormatter = new Intl.NumberFormat('vi-VN')

export default function AnalyticsOverview() {
	const [result, setResult] = useState<AnalyticsMetricsResult | null>(null)
	const [isLoading, setIsLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const loadMetrics = async (forceRefresh: boolean) => {
		setIsLoading(true)
		setError(null)
		try {
			setResult(await getAnalyticsMetrics(forceRefresh))
		} catch {
			setError('Không thể tải số liệu phân tích. Vui lòng thử lại.')
		} finally {
			setIsLoading(false)
		}
	}

	useEffect(() => {
		let active = true
		setResult(getCachedAnalyticsMetrics())
		setIsLoading(true)
		getAnalyticsMetrics(false)
			.then(next => { if (active) setResult(next) })
			.catch(() => { if (active) setError('Không thể tải số liệu phân tích. Vui lòng thử lại.') })
			.finally(() => { if (active) setIsLoading(false) })
		return () => { active = false }
		// Initial load only; refreshes are user-triggered.
	}, [])

	const metrics = result?.metrics
	const isEmpty = !!metrics && metrics.dau === 0 && metrics.wau === 0 && metrics.mau === 0
	const updatedAt = result ? new Date(result.fetchedAt).toLocaleString('vi-VN') : null

	return (
		<section aria-labelledby='analytics-overview-title' className='space-y-5 rounded-2xl border border-white/10 bg-transparent p-5 sm:p-6'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div>
					<h2 id='analytics-overview-title' className='flex items-center gap-2 text-lg font-semibold'>
						<Activity size={18} className='text-cyan-300' aria-hidden='true' />
						Hoạt động người dùng
					</h2>
					<p className='mt-1 text-sm text-gray-400'>Số tài khoản hoạt động theo ngày lịch Việt Nam</p>
				</div>
				<button
					type='button'
					onClick={() => void loadMetrics(true)}
					disabled={isLoading}
					className='inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/5 px-3 text-sm text-cyan-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60'
				>
					<RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} aria-hidden='true' />
					{isLoading ? 'Đang cập nhật…' : 'Làm mới'}
				</button>
			</div>

			{error && <p role='alert' className='rounded-xl border border-rose-300/15 bg-rose-400/5 px-4 py-3 text-sm text-rose-200'>{error}</p>}

			{isEmpty && <p className='text-sm text-gray-400'>Chưa ghi nhận người dùng hoạt động trong các khoảng thời gian này.</p>}

			<div className='grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4'>
				<MetricCard label='Hoạt động hôm nay' abbreviation='DAU' value={metrics ? numberFormatter.format(metrics.dau) : '—'} icon={<Activity size={17} />} />
				<MetricCard label='7 ngày gần nhất' abbreviation='WAU' value={metrics ? numberFormatter.format(metrics.wau) : '—'} icon={<CalendarDays size={17} />} />
				<MetricCard label='30 ngày gần nhất' abbreviation='MAU' value={metrics ? numberFormatter.format(metrics.mau) : '—'} icon={<Users size={17} />} />
				<MetricCard label='DAU / MAU' abbreviation='Stickiness' value={metrics ? `${getStickiness(metrics).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '—'} icon={<Activity size={17} />} />
			</div>

			<p aria-live='polite' className='text-xs text-gray-500'>
				{isLoading && !result ? 'Đang tải số liệu…' : result?.cached ? 'Đang dùng số liệu đã lưu trong bộ nhớ.' : 'Số liệu được lưu trong bộ nhớ 5 phút.'}
				{updatedAt && ` Cập nhật: ${updatedAt}.`}
			</p>
		</section>
	)
}

function MetricCard({
	label,
	abbreviation,
	value,
	icon,
}: {
	label: string
	abbreviation: string
	value: string
	icon: React.ReactNode
}) {
	return (
		<div className='flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.012] p-3 sm:p-4'>
			<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-200'>{icon}</div>
			<div className='min-w-0'>
				<p className='truncate text-xs text-gray-400' title={label}>{label}</p>
				<p className='mt-1 text-xl font-semibold leading-tight tabular-nums text-white sm:text-2xl'>{value}</p>
				<p className='mt-0.5 text-[10px] uppercase tracking-wider text-gray-500'>{abbreviation}</p>
			</div>
		</div>
	)
}
