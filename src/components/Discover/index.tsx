'use client'

import { collection, getDocs } from 'firebase/firestore'
import { useEffect, useState } from 'react'

import { db } from '@/config/firebase'
import { IBlog } from '@/interfaces/blog'
import { getBlogViewCounts } from '@/services/blogViewService'
import type { BlogViewCounts } from '@/services/blogViewService'
import BlogSkeleton from '@/components/Blog/BlogSkeleton'

import Blog from '../Blog'

const Discover = () => {
	const [blogs, setBlogs] = useState<(IBlog & { viewCount: number })[]>([])
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		let active = true
		;(async () => {
			const [snapshot, viewCounts] = await Promise.all([
				getDocs(collection(db, 'blogs')),
				getBlogViewCounts().catch((): BlogViewCounts => ({})),
			])
			const data = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })) as IBlog[]
			if (!active) return
			setBlogs(data.map(blog => ({ ...blog, viewCount: viewCounts[blog.id] ?? 0 })))
			setLoading(false)
		})()
			.catch(() => { if (active) setLoading(false) })
		return () => { active = false }
	}, [])

	return (
		<div id='discover' className='scroll-mt-6 space-y-4'>
			<div className='text-2xl font-semibold'>Khám phá</div>

			<div className='grid gap-4 md:grid-cols-2'>
				{loading && Array.from({ length: 4 }, (_, index) => <BlogSkeleton key={index} />)}
				{blogs.map((blog) => (
					<Blog
						key={blog.id}
						{...blog}
					/>
				))}
			</div>
		</div>
	)
}

export default Discover
