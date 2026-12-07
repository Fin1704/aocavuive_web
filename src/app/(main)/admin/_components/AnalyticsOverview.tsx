'use client'

import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'

import {
	AnalyticsMetricsResult,
	getAnalyticsMetrics,
	getCachedAnalyticsMetrics,
	getStickiness,
} from '@/services/analyticsService'
import { getCachedTotalBlogViews, getTotalBlogViews } from '@/services/blogViewService'
import { Skeleton } from '@/components/ui/skeleton'

const compactCountFormatter = new Intl.NumberFormat('en', {
	notation: 'compact',
	maximumFractionDigits: 1,
})
const fullCountFormatter = new Intl.NumberFormat('vi-VN')

export default function AnalyticsOverview() {
	const [result, setResult] = useState<AnalyticsMetricsResult | null>(null)
	const [blogViews, setBlogViews] = useState<number | null>(null)
	const [isLoading, setIsLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const loadMetrics = async (forceRefresh: boolean) => {
		setIsLoading(true)
		setError(null)
		try {
			const [metricsResponse, viewsResponse] = await Promise.allSettled([
				getAnalyticsMetrics(forceRefresh),
				getTotalBlogViews(forceRefresh),
			])
			if (metricsResponse.status === 'fulfilled') setResult(metricsResponse.value)
			if (viewsResponse.status === 'fulfilled') setBlogViews(viewsResponse.value)
			if (metricsResponse.status === 'rejected' || viewsResponse.status === 'rejected') {
				setError('Một số số liệu chưa tải được. Vui lòng thử lại.')
			}
		} catch {
			setError('Không thể tải số liệu phân tích. Vui lòng thử lại.')
		} finally {
			setIsLoading(false)
		}
	}

	useEffect(() => {
		let active = true
		setResult(getCachedAnalyticsMetrics())
		setBlogViews(getCachedTotalBlogViews())
		setIsLoading(true)
		Promise.allSettled([getAnalyticsMetrics(false), getTotalBlogViews(false)])
			.then(([metricsResponse, viewsResponse]) => {
				if (!active) return
				if (metricsResponse.status === 'fulfilled') setResult(metricsResponse.value)
				if (viewsResponse.status === 'fulfilled') setBlogViews(viewsResponse.value)
				if (metricsResponse.status === 'rejected' || viewsResponse.status === 'rejected') {
					setError('Một số số liệu chưa tải được. Vui lòng thử lại.')
				}
			})
			.finally(() => { if (active) setIsLoading(false) })
		return () => { active = false }
		// Initial load only; refreshes are user-triggered.
	}, [])

	const metrics = result?.metrics
	const isEmpty = !!metrics && metrics.dau === 0 && metrics.wau === 0 && metrics.mau === 0
	const updatedAt = result ? new Date(result.fetchedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : null

	return (
		<section aria-labelledby='analytics-overview-title' className='space-y-5'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div>
					<h2 id='analytics-overview-title' className='text-lg font-semibold text-white'>Tài khoản hoạt động trên web</h2>
					<p className='mt-2 text-sm text-ocean-muted'>Tài khoản đã đăng nhập và mở web, tính theo ngày lịch Việt Nam.</p>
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

			<div className='grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-3 lg:grid-cols-5 lg:gap-0'>
				<MetricCard label='Hoạt động hôm nay' abbreviation='DAU' value={metrics ? compactCountFormatter.format(metrics.dau) : '—'} fullValue={metrics ? fullCountFormatter.format(metrics.dau) : undefined} loading={isLoading && !metrics} />
				<MetricCard label='7 ngày gần nhất' abbreviation='WAU' value={metrics ? compactCountFormatter.format(metrics.wau) : '—'} fullValue={metrics ? fullCountFormatter.format(metrics.wau) : undefined} loading={isLoading && !metrics} />
				<MetricCard label='30 ngày gần nhất' abbreviation='MAU' value={metrics ? compactCountFormatter.format(metrics.mau) : '—'} fullValue={metrics ? fullCountFormatter.format(metrics.mau) : undefined} loading={isLoading && !metrics} />
				<MetricCard label='DAU / MAU' abbreviation='Stickiness' value={metrics ? `${getStickiness(metrics).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '—'} detail={metrics ? `${fullCountFormatter.format(metrics.dau)}/${fullCountFormatter.format(metrics.mau)} tài khoản` : undefined} loading={isLoading && !metrics} />
				<MetricCard label='Lượt xem blog tích lũy' abbreviation='Views' value={blogViews === null ? '—' : compactCountFormatter.format(blogViews)} fullValue={blogViews === null ? undefined : fullCountFormatter.format(blogViews)} loading={isLoading && blogViews === null} />
			</div>

			<p aria-live='polite' className='border-t border-white/8 pt-3 text-xs text-ocean-muted/65'>
				{isLoading && !result ? 'Đang tải số liệu…' : result?.cached ? 'Đã lưu' : ''}
				{updatedAt && ` Cập nhật: ${updatedAt}.`}
			</p>
		</section>
	)
}

function MetricCard({
	label,
	abbreviation,
	value,
	fullValue,
	detail,
	loading = false,
}: {
	label: string
	abbreviation: string
	value: string
	fullValue?: string
	detail?: string
	loading?: boolean
}) {
	return (
		<div className='min-w-0 py-1 lg:border-r lg:border-white/10 lg:px-5 lg:last:border-r-0 lg:first:pl-0 lg:last:pr-0'>
			<p className='truncate text-xs text-ocean-muted' title={label}>{label}</p>
			<div className='mt-2 flex min-w-0 items-baseline gap-2'>
				{loading ? <Skeleton className='h-8 w-20 rounded-md sm:h-9' /> : <p className='truncate text-2xl font-semibold leading-tight tabular-nums text-white sm:text-3xl' title={fullValue ? `${fullValue} ${label}` : value}>{value}</p>}
				<p className='shrink-0 text-[10px] uppercase tracking-wider text-ocean-muted/60'>{abbreviation}</p>
			</div>
			{detail && <p className='mt-1 text-xs text-ocean-muted'>{detail}</p>}
		</div>
	)
}
