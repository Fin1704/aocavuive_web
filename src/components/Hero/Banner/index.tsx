'use client'

import { collection, getDocs } from 'firebase/firestore'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import BlogImage from '@/components/shared/BlogImage'
import { Skeleton } from '@/components/ui/skeleton'
import { db } from '@/config/firebase'
import { style } from '@/constants/style'
import { IBlog } from '@/interfaces/blog'

export default function Banner() {
	const [banners, setBanners] = useState<IBlog[]>([])
	const [loading, setLoading] = useState(true)
	const [activeIndex, setActiveIndex] = useState(0)
	const [paused, setPaused] = useState(false)
	const reducedMotion = useReducedMotion()

	useEffect(() => {
		let active = true
		getDocs(collection(db, 'blogs')).then(snapshot => {
			if (active) setBanners(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as IBlog))
		}).catch(() => {}).finally(() => { if (active) setLoading(false) })
		return () => { active = false }
	}, [])

	useEffect(() => {
		if (banners.length < 2 || paused || reducedMotion) return
		const timer = setInterval(() => {
			if (!document.hidden) setActiveIndex(index => (index + 1) % banners.length)
		}, 6500)
		return () => clearInterval(timer)
	}, [banners.length, paused, reducedMotion, activeIndex])

	if (loading) return <Skeleton className='h-full min-h-64 rounded-2xl sm:min-h-72' />
	if (!banners.length) return null
	const current = banners[activeIndex]

	return <section aria-label='Tin nổi bật' aria-roledescription='trình chiếu' className='relative isolate h-full min-h-64 overflow-hidden rounded-2xl bg-dark sm:min-h-72'
		onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
		onFocus={() => setPaused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}>
		{banners.map((banner, i) => <motion.div key={banner.id} className='absolute inset-0' initial={false}
			animate={{ opacity: i === activeIndex ? 1 : 0 }} transition={{ duration: reducedMotion ? 0 : .7, ease: 'easeInOut' }} aria-hidden='true'>
			<BlogImage src={banner.thumbnailURL} alt='' eager className='h-full w-full object-cover' />
		</motion.div>)}
		<div className='absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/10' />
		<div className='absolute inset-x-5 bottom-16 space-y-3 sm:inset-x-7 sm:bottom-20'>
			<h2 className='max-w-2xl text-xl font-bold leading-tight sm:text-3xl line-clamp-3'>{current.title}</h2>
			<p className='max-w-xl text-sm text-white/80 line-clamp-2'>{current.description}</p>
			<Link href={`/blogs/${current.slug}`} className='inline-flex rounded-lg px-4 py-2 text-sm font-semibold text-white' style={{ backgroundImage: style.backgroundImage }}>Xem ngay</Link>
		</div>
		{banners.length > 1 && <div className='absolute bottom-3 right-5 z-10 flex gap-2 sm:right-7'>
			<button type='button' aria-label='Banner trước' onClick={() => setActiveIndex(index => (index - 1 + banners.length) % banners.length)} className='grid size-10 place-items-center rounded-full border border-white/30 bg-black/40 text-white transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300'><ChevronLeft size={22} /></button>
			<button type='button' aria-label='Banner tiếp theo' onClick={() => setActiveIndex(index => (index + 1) % banners.length)} className='grid size-10 place-items-center rounded-full border border-white/30 bg-black/40 text-white transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300'><ChevronRight size={22} /></button>
		</div>}
		<div className='absolute inset-x-5 bottom-4 flex min-h-8 items-center gap-2 pr-24 sm:inset-x-7'>
			{banners.map((banner, i) => <button key={banner.id} type='button' aria-label={`Xem banner: ${banner.title}`} aria-pressed={i === activeIndex}
				onClick={() => setActiveIndex(i)} className={`h-2.5 rounded-full transition-[width,background-color] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300 ${i === activeIndex ? 'w-8 bg-orange-400' : 'w-2.5 bg-white/45 hover:bg-white/75'}`} />)}
		</div>
	</section>
}
