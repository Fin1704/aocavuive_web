'use client'

import { collection, getDocs } from 'firebase/firestore'
import { useEffect, useState } from 'react'

import Blog from '@/components/Blog'
import BlogSkeleton from '@/components/Blog/BlogSkeleton'
import { db } from '@/config/firebase'
import { IBlog } from '@/interfaces/blog'
import { getBlogViewCounts } from '@/services/blogViewService'
import type { BlogViewCounts } from '@/services/blogViewService'

const Blogs = () => {
	const [loading, setLoading] = useState(true)
	const [blogs, setBlogs] = useState<(IBlog & { viewCount: number })[]>([])

	useEffect(() => {
		let active = true
		;(async () => {
			const [snapshot, viewCounts] = await Promise.all([
				getDocs(collection(db, 'blogs')),
				getBlogViewCounts().catch((): BlogViewCounts => ({})),
			])
			const data = snapshot.docs
				.map((doc) => ({ ...doc.data(), id: doc.id }))
				.slice(0, 3) as IBlog[]

			if (!active) return
			setBlogs(data.map(blog => ({ ...blog, viewCount: viewCounts[blog.id] ?? 0 })))
			setLoading(false)
		})()
			.catch(() => { if (active) setLoading(false) })
		return () => { active = false }
	}, [])

	return (
		<div className='space-y-7'>
			<div className='text-3xl font-bold text-center'>Blogs</div>

			<div className='grid grid-cols-1 gap-x-5 gap-y-7 md:grid-cols-2 xl:grid-cols-3'>
				{loading && Array.from({ length: 3 }, (_, index) => <BlogSkeleton key={index} />)}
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

export default Blogs
