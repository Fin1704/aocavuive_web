'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import remarkGfm from 'remark-gfm'
import { FaStar, FaBolt, FaTrophy, FaMedal, FaFish, FaCalendarDays } from 'react-icons/fa6'
import UserAvatar from '@/components/shared/UserAvatar'
import CurrencyIcon from '@/components/shared/CurrencyIcon'
import moment from 'moment'
import 'moment/locale/vi'
import './dashboard.css'

import DailyCheckIn from '@/components/DailyCheckIn'
import { style } from '@/constants/style'
import { useAuth } from '@/hooks/useAuth'
import { getVipTiers, getLeaderboard, VipTier, LeaderboardUser } from '@/services/vipService'
import { getPosts, Post } from '@/services/postService'

moment.locale('vi')

export default function DashboardPage() {
	const router = useRouter()
	const { user, mounted, isLoggedIn } = useAuth()

	const [tiers, setTiers] = useState<VipTier[]>([])
	const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([])
	const [posts, setPosts] = useState<Post[]>([])

	useEffect(() => {
		if (mounted && !isLoggedIn) router.replace('/login')
	}, [mounted, isLoggedIn, router])

	useEffect(() => {
		if (!mounted || !isLoggedIn) return
		Promise.all([
			getVipTiers().then(setTiers).catch(() => {}),
			getLeaderboard().then(setLeaderboard).catch(() => {}),
			getPosts(1, 4).then((d) => setPosts(d.posts)).catch(() => {}),
		])
	}, [mounted, isLoggedIn])

	if (!mounted || !isLoggedIn) return null

	const account = user!.account
	const exp = account?.experience ?? 0
	const gold = account?.gold ?? 0
	const currentVip = account?.vip?.vip_level ?? 0

	// Sort tiers ascending
	const sortedTiers = [...tiers].sort((a, b) => a.exp_required - b.exp_required)
	const nextTier = sortedTiers.find((t) => t.exp_required > exp)
	const prevTier = sortedTiers.filter((t) => t.exp_required <= exp).at(-1)

	const expProgress = nextTier
		? Math.min(
				100,
				Math.round(
					((exp - (prevTier?.exp_required ?? 0)) /
						(nextTier.exp_required - (prevTier?.exp_required ?? 0))) *
						100,
				),
		  )
		: tiers.length ? 100 : 0

	// Find rank of current user
	const myRank = leaderboard.findIndex((u) => u.user_id === user!.id) + 1
	const displayName = user!.username ?? user!.email.split('@')[0]

	return (
		<div className='ocean-dashboard mx-auto max-w-[1440px] space-y-8 sm:space-y-12'>
			<header className='ocean-dashboard-welcome flex flex-wrap items-center justify-between gap-5'>
				<div className='flex min-w-0 items-center gap-4'>
					<div className='shrink-0 overflow-hidden rounded-full ring-1 ring-white/15'><UserAvatar src={user!.avatar_url} name={displayName} size={48} /></div>
					<div className='min-w-0'>
						<p className='mb-1 text-sm text-cyan-100'>Chào mừng trở lại đại dương,</p>
						<h1 className='break-words text-2xl font-semibold tracking-tight sm:text-3xl'>{displayName}</h1>
					</div>
					{currentVip > 0 && <span className='inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300/20 px-3 py-1 text-xs font-medium text-amber-300'><FaStar size={12} /> VIP {currentVip}</span>}
				</div>
				<Link href='/settings' className='ocean-dashboard-settings inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-medium transition-colors'>Cài đặt tài khoản</Link>
			</header>

			<div className='grid items-stretch gap-8 xl:gap-10 xl:grid-cols-2'>
				<div className='ocean-dashboard-panel ocean-dashboard-checkin min-w-0 p-5 sm:p-6 [&_.daily-check-in]:bg-transparent [&_.daily-check-in]:p-0'>
					<DailyCheckIn key={user!.id} userId={user!.id} />
				</div>
				<section aria-label='Tài khoản và tiến trình VIP' className='ocean-dashboard-panel ocean-dashboard-account min-w-0 space-y-6 p-5 sm:p-6'>
					<div className='flex flex-wrap items-center justify-between gap-2'><h2 className='text-lg font-semibold'>Tài khoản của bạn</h2><span className='inline-flex items-center gap-1.5 text-sm text-amber-300'><FaStar size={13} />{currentVip ? `VIP ${currentVip}` : 'Chưa có VIP'}</span></div>
					{/* Stats row */}
					<div className='grid grid-cols-2 gap-5'>
						<StatCard
							icon={<CurrencyIcon currency='gold' size={28} />}
							label='Vàng'
							value={gold.toLocaleString('vi-VN')}
							bg='bg-yellow-400/8'
						/>
						<StatCard
							icon={<FaBolt size={18} className='text-blue-400' />}
							label='Kinh nghiệm'
							value={exp.toLocaleString('vi-VN')}
							bg='bg-blue-400/8'
						/>
					</div>

					{/* EXP Progress */}
					<div className='border-t border-white/10 pt-6 space-y-4'>
						<div className='flex items-center justify-between'>
							<div className='flex items-center gap-2'>
								<FaBolt size={14} className='text-blue-400' />
								<span className='text-base font-semibold text-white'>Tiến trình VIP</span>
							</div>
							{nextTier ? (
								<span className='text-xs text-gray-400'>
									Mục tiêu: <span className='text-white font-medium'>VIP {nextTier.vip_level}</span>
								</span>
							) : (
								<span className='text-xs text-gray-400'>{tiers.length ? 'Đã đạt cấp cao nhất' : 'Chưa có mốc VIP'}</span>
							)}
						</div>

						<div className='space-y-1.5'>
							<div role='progressbar' aria-label='Tiến trình VIP' aria-valuemin={0} aria-valuemax={100} aria-valuenow={expProgress} className='ocean-exp-track h-3 rounded-full overflow-hidden'>
								<div
									className='ocean-exp-fill h-full rounded-full transition-all duration-700 motion-reduce:transition-none'
									style={{ width: `${expProgress}%` }}
								/>
							</div>
							<div className='flex justify-between text-xs text-gray-400'>
								<span>{exp.toLocaleString('vi-VN')} EXP</span>
								{nextTier && <span>{nextTier.exp_required.toLocaleString('vi-VN')} EXP</span>}
							</div>
						</div>
					</div>

					{nextTier && <p className='text-sm leading-6 text-gray-400'>Còn <span className='font-medium text-white'>{(nextTier.exp_required - exp).toLocaleString('vi-VN')} EXP</span> để đạt VIP {nextTier.vip_level}.</p>}
				</section>
			</div>

			<div className='grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10'>
				{/* Latest events */}
				<div className='ocean-dashboard-panel ocean-dashboard-events min-w-0 space-y-5 p-5 sm:p-6'>
					<div className='flex items-center gap-2'>
						<FaCalendarDays size={14} className='text-orange-400' />
						<span className='text-base font-semibold text-white'>Sự kiện mới nhất</span>
					</div>

					{posts.length === 0 ? (
						<div className='flex flex-col items-center justify-center py-6 gap-2'>
							<FaFish size={28} className='text-gray-600' />
							<p className='text-gray-500 text-sm'>Chưa có sự kiện nào</p>
						</div>
					) : (
						<div className='space-y-1'>
							{posts.map((post) => (
								<div
									key={post.id}
									className='flex items-start gap-3 py-2.5 border-b border-white/5 last:border-0'>
									<div
										className='mt-0.5 w-1.5 h-1.5 rounded-full shrink-0'
										style={{ backgroundImage: style.backgroundImage }}
									/>
									<div className='min-w-0 flex-1'>
										<p className='text-base text-white font-medium break-words'>{post.title}</p>
										{post.content && (
											<div className='mt-1 line-clamp-2 text-sm leading-6 text-gray-400 [&_a]:text-orange-300 [&_p]:m-0'><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} disallowedElements={['script', 'iframe', 'style', 'img', 'video', 'audio']} unwrapDisallowed>{post.content}</ReactMarkdown></div>
										)}
									</div>
									<span className='text-xs text-gray-400 shrink-0 mt-1'>
										{moment(post.created_at).fromNow(true)}
									</span>
								</div>
							))}
						</div>
					)}
				</div>

				{/* Leaderboard snapshot */}
				<div className='ocean-dashboard-panel ocean-dashboard-ranking min-w-0 space-y-5 p-5 sm:p-6'>
					<div className='flex items-center justify-between'>
						<div className='flex items-center gap-2'>
							<FaTrophy size={14} className='text-yellow-400' />
							<span className='text-base font-semibold text-white'>Bảng xếp hạng Sò</span>
						</div>
						{myRank > 0 && (
							<span className='text-xs text-gray-400'>
								Hạng của bạn:{' '}
								<span className='text-white font-semibold'>#{myRank}</span>
							</span>
						)}
					</div>

					{leaderboard.length === 0 ? (
						<div className='flex flex-col items-center justify-center py-6 gap-2'>
							<FaTrophy size={28} className='text-gray-600' />
							<p className='text-gray-500 text-sm'>Chưa có dữ liệu</p>
						</div>
					) : (
						<div className='space-y-1'>
							{leaderboard.slice(0, 5).map((u, i) => {
								const isMe = u.user_id === user!.id
								return (
									<div
										key={u.user_id}
										className={`ocean-rank-row ocean-rank-${i + 1} flex items-center gap-3 py-3 px-3 rounded-xl transition-colors ${isMe ? 'ring-1 ring-cyan-300/40' : ''}`}>
										<RankBadge rank={i + 1} />
										<div className='w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden'>
											{u.avatar_url ? (
												<img src={u.avatar_url} alt='' className='w-full h-full object-cover' />
											) : (
												(u.username ?? u.email).charAt(0).toUpperCase()
											)}
										</div>
										<div className='flex-1 min-w-0'>
											<p className={`text-sm truncate ${isMe ? 'font-semibold text-white' : 'text-gray-300'}`}>
												{isMe ? (user!.username ?? 'Bạn') : (u.username ?? u.email.split('@')[0])}
											</p>
										</div>
										<div className='text-right shrink-0'>
											<p className='text-xs font-semibold text-white'>
												{u.shells.toLocaleString('vi-VN')}
											</p>
											<p className='flex items-center justify-end gap-1 text-[10px] text-gray-400'><CurrencyIcon currency='so' size={14} /> Sò</p>
										</div>
									</div>
								)
							})}
						</div>
					)}
				</div>
			</div>
		</div>
	)
}

function StatCard({
	icon,
	label,
	value,
	bg,
}: {
	icon: React.ReactNode
	label: string
	value: string
	bg: string
}) {
	return (
		<div className='ocean-dashboard-stat flex min-w-0 items-center gap-3 p-3 sm:p-4'>
			<div className={`w-9 h-9 rounded-xl flex items-center justify-center ${bg}`}>{icon}</div>
			<div>
				<p className='text-sm text-gray-400'>{label}</p>
				<p className='mt-1 text-2xl font-semibold text-white leading-tight tabular-nums'>{value}</p>
			</div>
		</div>
	)
}

function RankBadge({ rank }: { rank: number }) {
	if (rank === 1)
		return <FaMedal size={16} className='shrink-0 text-yellow-400' />
	if (rank === 2)
		return <FaMedal size={16} className='shrink-0 text-gray-300' />
	if (rank === 3)
		return <FaMedal size={16} className='shrink-0 text-orange-400' />
	return (
		<span className='w-4 text-center text-xs font-semibold text-gray-600 shrink-0'>
			{rank}
		</span>
	)
}
