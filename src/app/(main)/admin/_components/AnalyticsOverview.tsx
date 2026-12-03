'use client'

import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'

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
		<section aria-labelledby='analytics-overview-title' className='space-y-4'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div>
					<h2 id='analytics-overview-title' className='text-lg font-semibold text-white'>Hoạt động người dùng</h2>
					<p className='mt-1 text-sm text-ocean-muted'>Số tài khoản hoạt động theo ngày lịch Việt Nam</p>
				</div>
				<button
					type='button'
					onClick={() => void loadMetrics(true)}
					disabled={isLoading}
					className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-ocean-text transition-colors hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-60'
				>
					<RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} aria-hidden='true' />
					{isLoading ? 'Đang cập nhật…' : 'Làm mới'}
				</button>
			</div>

			{error && <p role='alert' className='rounded-xl border border-rose-300/15 bg-rose-400/5 px-4 py-3 text-sm text-rose-200'>{error}</p>}

			{isEmpty && <p className='text-sm text-gray-400'>Chưa ghi nhận người dùng hoạt động trong các khoảng thời gian này.</p>}

			<div className='grid grid-cols-2 gap-x-5 gap-y-4 lg:grid-cols-4 lg:gap-0'>
				<MetricCard label='Hoạt động hôm nay' abbreviation='DAU' value={metrics ? numberFormatter.format(metrics.dau) : '—'} />
				<MetricCard label='7 ngày gần nhất' abbreviation='WAU' value={metrics ? numberFormatter.format(metrics.wau) : '—'} />
				<MetricCard label='30 ngày gần nhất' abbreviation='MAU' value={metrics ? numberFormatter.format(metrics.mau) : '—'} />
				<MetricCard label='DAU / MAU' abbreviation='Stickiness' value={metrics ? `${getStickiness(metrics).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '—'} />
			</div>

			<p aria-live='polite' className='border-t border-white/8 pt-3 text-xs text-ocean-muted/65'>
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
}: {
	label: string
	abbreviation: string
	value: string
}) {
	return (
		<div className='min-w-0 py-1 lg:border-r lg:border-white/10 lg:px-5 lg:last:border-r-0 lg:first:pl-0 lg:last:pr-0'>
			<p className='truncate text-xs text-ocean-muted' title={label}>{label}</p>
			<div className='mt-2 flex min-w-0 items-baseline gap-2'>
				<p className='truncate text-2xl font-semibold leading-tight tabular-nums text-white sm:text-3xl'>{value}</p>
				<p className='shrink-0 text-[10px] uppercase tracking-wider text-ocean-muted/60'>{abbreviation}</p>
			</div>
		</div>
	)
}
