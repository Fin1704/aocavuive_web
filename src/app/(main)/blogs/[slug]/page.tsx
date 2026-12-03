'use client'

import 'github-markdown-css'

import { collection, getDocs, query, where } from 'firebase/firestore'
import { relativeBlogDate } from '@/utils/blogDate'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import remarkGfm from 'remark-gfm'
import { toast } from 'sonner'
import Link from 'next/link'
import { ArrowLeft, CalendarDays, Clock3, Eye } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import BlogImage from '@/components/shared/BlogImage'
import { Skeleton } from '@/components/ui/skeleton'
import { db } from '@/config/firebase'
import { IBlog } from '@/interfaces/blog'
import calcMinRead from '@/utils/calcMinRead'
import { getBlogViewCount, trackBlogView } from '@/services/blogViewService'

const BlogDetail = () => {
	const { slug } = useParams()
	const router = useRouter()
	const [blog, setBlog] = useState<IBlog>()
	const [loading, setLoading] = useState(true)
	const [viewCount, setViewCount] = useState<number | null>(null)
	const [loadError, setLoadError] = useState(false)

	useEffect(() => {
		let active = true
		setLoading(true)
		setBlog(undefined)
		setViewCount(null)
		setLoadError(false)
		;(async () => {
			try {
				const blogsRef = collection(db, 'blogs')
				const q = query(blogsRef, where('slug', '==', slug))
				const snapshot = await getDocs(q)
				if (!active) return

				if (snapshot.empty) {
					router.push('/')
					toast('Blog does not exist!')
					return
				}

				const blogDocument = snapshot.docs[0]
				const blogData = { ...blogDocument.data(), id: blogDocument.id } as IBlog
				setBlog(blogData)
				setLoading(false)
				void (async () => {
					await trackBlogView(blogDocument.id)
					const count = await getBlogViewCount(blogDocument.id, true)
					if (active) setViewCount(count)
				})().catch(() => { if (active) setViewCount(0) })
			} catch {
				if (!active) return
				setLoading(false)
				setLoadError(true)
				toast.error('Không tải được bài viết. Vui lòng thử lại.')
			}
		})()
		return () => { active = false }
	}, [slug, router])

	if (loading) {
		return <article aria-label='Đang tải bài viết' className='mx-auto max-w-5xl space-y-7'>
			<Skeleton className='h-5 w-36' />
			<Skeleton className='aspect-[2.2/1] w-full rounded-2xl' />
			<div className='space-y-3'>
				<Skeleton className='h-9 w-3/4' />
				<Skeleton className='h-4 w-52' />
				<Skeleton className='h-4 w-full' />
			</div>
			<div className='space-y-3 pt-3'>
				<Skeleton className='h-4 w-full' />
				<Skeleton className='h-4 w-full' />
				<Skeleton className='h-4 w-5/6' />
				<Skeleton className='h-4 w-2/3' />
			</div>
		</article>
	}
	if (loadError) return <div role='alert' className='mx-auto max-w-5xl rounded-xl border border-rose-300/15 bg-rose-400/5 p-5 text-sm text-rose-100'>
		<p>Không tải được bài viết.</p>
		<Link href='/#discover' className='mt-3 inline-flex min-h-9 items-center gap-2 text-rose-200 underline underline-offset-4'>
			<ArrowLeft size={15} aria-hidden='true' /> Quay lại Khám phá
		</Link>
	</div>

	return (
		<div className='mx-auto max-w-5xl space-y-8'>
			<Link href='/#discover' className='inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium text-ocean-muted transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300'>
				<ArrowLeft size={16} aria-hidden='true' /> Quay lại Khám phá
			</Link>

			<article className='overflow-hidden rounded-2xl border border-white/8 bg-ocean-panel'>
				<BlogImage src={blog?.thumbnailURL} alt={blog?.title ?? ''} eager className='aspect-[2.2/1] w-full object-cover' />
				<div className='space-y-4 p-5 sm:p-7'>
					{blog?.tags?.length ? <div className='flex flex-wrap gap-2'>{blog.tags.map(tag => <Badge key={tag}>{tag}</Badge>)}</div> : null}
					<h1 className='text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl'>{blog?.title}</h1>
					{blog?.description && <p className='max-w-3xl text-base leading-7 text-ocean-muted'>{blog.description}</p>}
					<div className='flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/8 pt-4 text-sm text-ocean-muted'>
						<span className='inline-flex items-center gap-2'><CalendarDays size={15} aria-hidden='true' />{relativeBlogDate(blog?.createdAt)}</span>
						<span className='inline-flex items-center gap-2'><Clock3 size={15} aria-hidden='true' />{calcMinRead(blog?.content ?? '')}</span>
						<span className='inline-flex items-center gap-2'><Eye size={15} aria-hidden='true' />{viewCount === null ? <Skeleton className='h-4 w-12' /> : `${viewCount.toLocaleString('vi-VN')} lượt xem`}</span>
					</div>
				</div>
			</article>

			<div className='markdown-body mx-auto w-full max-w-4xl !border-b-transparent !bg-transparent !text-white'>
				<ReactMarkdown
					rehypePlugins={[rehypeRaw]}
					remarkPlugins={[remarkGfm]}>
					{blog?.content}
				</ReactMarkdown>
			</div>
		</div>
	)
}

export default BlogDetail
