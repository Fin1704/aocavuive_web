'use client'

import {
	collection,
	addDoc,
	updateDoc,
	deleteDoc,
	getDocs,
	doc,
	serverTimestamp,
} from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { blogDate, relativeBlogDate } from '@/utils/blogDate'

import Link from 'next/link'
import AutoTextarea from '@/components/AutoTextarea'
import BlogImage from '@/components/shared/BlogImage'

import { db } from '@/config/firebase'
import { style } from '@/constants/style'
import { useAuth } from '@/hooks/useAuth'
import { IBlog } from '@/interfaces/blog'

const emptyForm = {
	slug: '',
	title: '',
	description: '',
	thumbnailURL: '',
	tags: '',
	content: '',
}

export default function AdminBlogsPage() {
	const router = useRouter()
	const { isLoggedIn, mounted, isAdmin } = useAuth()

	const [blogs, setBlogs] = useState<IBlog[]>([])
	const [loading, setLoading] = useState(true)
	const [form, setForm] = useState(emptyForm)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [showForm, setShowForm] = useState(false)
	const [saving, setSaving] = useState(false)

	useEffect(() => {
		if (!mounted) return
		if (!isLoggedIn || !isAdmin) router.replace('/')
	}, [mounted, isLoggedIn, isAdmin, router])

	useEffect(() => {
		if (!mounted || !isAdmin) return
		fetchBlogs()
	}, [mounted, isAdmin])

	const fetchBlogs = async () => {
		setLoading(true)
		try {
			const snapshot = await getDocs(collection(db, 'blogs'))
			const data = snapshot.docs.map((d) => ({
				id: d.id,
				...d.data(),
			})) as IBlog[]
			data.sort(
				(a, b) =>
					(blogDate(b.createdAt)?.getTime() ?? 0) - (blogDate(a.createdAt)?.getTime() ?? 0),
			)
			setBlogs(data)
		} catch {
			toast.error('Lỗi tải blogs')
		} finally {
			setLoading(false)
		}
	}

	const openCreate = () => {
		setEditingId(null)
		setForm(emptyForm)
		setShowForm(true)
	}

	const openEdit = (blog: IBlog) => {
		setEditingId(blog.id)
		setForm({
			slug: blog.slug,
			title: blog.title,
			description: blog.description,
			thumbnailURL: blog.thumbnailURL,
			tags: blog.tags?.join(', ') ?? '',
			content: blog.content,
		})
		setShowForm(true)
	}

	const handleSave = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!form.slug || !form.title) {
			toast.error('Slug và tiêu đề không được để trống')
			return
		}
		setSaving(true)
		try {
			const payload = {
				slug: form.slug.trim(),
				title: form.title.trim(),
				description: form.description.trim(),
				thumbnailURL: form.thumbnailURL.trim(),
				tags: form.tags
					.split(',')
					.map((t) => t.trim())
					.filter(Boolean),
				content: form.content.trim(),
				updatedAt: serverTimestamp(),
			}
			if (editingId) {
				await updateDoc(doc(db, 'blogs', editingId), payload)
				toast.success('Đã cập nhật bài viết!')
			} else {
				await addDoc(collection(db, 'blogs'), {
					...payload,
					createdAt: serverTimestamp(),
				})
				toast.success('Đã thêm bài viết mới!')
			}
			setShowForm(false)
			await fetchBlogs()
		} catch {
			toast.error('Lỗi lưu bài viết')
		} finally {
			setSaving(false)
		}
	}

	const handleDelete = async (id: string, title: string) => {
		if (!confirm(`Xóa bài "${title}"?`)) return
		try {
			await deleteDoc(doc(db, 'blogs', id))
			toast.success('Đã xóa bài viết!')
			await fetchBlogs()
		} catch {
			toast.error('Lỗi xóa bài viết')
		}
	}

	if (!mounted || !isLoggedIn || !isAdmin) return null

	return (
		<div className='space-y-8'>
			<div className='flex flex-wrap items-center justify-between gap-4'>
				<div className='flex flex-wrap items-center gap-3'>
					<Link
						href='/admin'
						className='text-gray-400 hover:text-white transition-colors text-sm'>
						← Quản trị
					</Link>
					<span className='text-gray-600'>/</span>
					<h1 className='text-2xl font-bold text-white'>Quản lý Blogs</h1>
				</div>
				<button
					onClick={openCreate}
					className='h-10 px-5 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90'
					style={{ backgroundImage: style.backgroundImage }}>
					+ Thêm bài viết
				</button>
			</div>

			{/* Form */}
			{showForm && (
				<div className='border-t border-white/10 pt-6 space-y-5'>
					<h2 className='text-lg font-bold text-white'>
						{editingId ? 'Sửa bài viết' : 'Thêm bài viết mới'}
					</h2>
					<form onSubmit={handleSave} className='space-y-4'>
						<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
							<div className='space-y-1'>
								<label className='text-xs text-gray-400'>Slug *</label>
								<input
									type='text'
									value={form.slug}
									onChange={(e) => setForm({ ...form, slug: e.target.value })}
									placeholder='bai-viet-cua-toi'
									className='w-full h-10 rounded-lg bg-transparent border border-white/10 text-white px-3 text-sm placeholder:text-gray-600 focus:outline-none focus:border-white/30'
								/>
							</div>
							<div className='space-y-1'>
								<label className='text-xs text-gray-400'>Tiêu đề *</label>
								<input
									type='text'
									value={form.title}
									onChange={(e) => setForm({ ...form, title: e.target.value })}
									placeholder='Tiêu đề bài viết'
									className='w-full h-10 rounded-lg bg-transparent border border-white/10 text-white px-3 text-sm placeholder:text-gray-600 focus:outline-none focus:border-white/30'
								/>
							</div>
							<div className='space-y-1'>
								<label className='text-xs text-gray-400'>Thumbnail URL</label>
								<input
									type='text'
									value={form.thumbnailURL}
									onChange={(e) => setForm({ ...form, thumbnailURL: e.target.value })}
									placeholder='https://...'
									className='w-full h-10 rounded-lg bg-transparent border border-white/10 text-white px-3 text-sm placeholder:text-gray-600 focus:outline-none focus:border-white/30'
								/>
							</div>
							<div className='space-y-1'>
								<label className='text-xs text-gray-400'>Tags (cách nhau bằng dấu phẩy)</label>
								<input
									type='text'
									value={form.tags}
									onChange={(e) => setForm({ ...form, tags: e.target.value })}
									placeholder='cá, game, sự kiện'
									className='w-full h-10 rounded-lg bg-transparent border border-white/10 text-white px-3 text-sm placeholder:text-gray-600 focus:outline-none focus:border-white/30'
								/>
							</div>
						</div>
						<div className='space-y-1'>
							<label htmlFor='blog-description' className='text-xs text-gray-400'>Mô tả</label>
							<AutoTextarea
								id='blog-description'
								value={form.description}
								onChange={(e) => setForm({ ...form, description: e.target.value })}
								placeholder='Mô tả ngắn...'
								rows={2}
								className='w-full rounded-lg bg-transparent border border-white/10 text-white px-3 py-2 text-sm placeholder:text-gray-600 focus:outline-none focus:border-white/30 resize-none'
							/>
						</div>
						<div className='space-y-1'>
							<label htmlFor='blog-content' className='text-xs text-gray-400'>Nội dung · Markdown / HTML</label>
							<AutoTextarea
								id='blog-content'
								markdown
								value={form.content}
								onChange={(e) => setForm({ ...form, content: e.target.value })}
								placeholder='Nội dung bài viết...'
								rows={8}
								className='w-full rounded-lg bg-transparent border border-white/10 text-white px-3 py-2 text-sm placeholder:text-gray-600 focus:outline-none focus:border-white/30 resize-none'
							/>
						</div>
						<div className='flex gap-3'>
							<button
								type='submit'
								disabled={saving}
								className='h-10 px-6 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-60'
								style={{ backgroundImage: style.backgroundImage }}>
								{saving ? 'Đang lưu...' : editingId ? 'Cập nhật' : 'Thêm mới'}
							</button>
							<button
								type='button'
								onClick={() => setShowForm(false)}
								className='h-10 px-6 rounded-lg text-white font-semibold text-sm bg-white/10 hover:bg-white/20 transition-colors'>
								Hủy
							</button>
						</div>
					</form>
				</div>
			)}

			{/* Table */}
			<div className='border-t border-white/10 pt-6 space-y-5'>
				<h2 className='text-lg font-bold text-white'>Danh sách ({blogs.length})</h2>
				{loading ? (
					<p className='text-gray-400 text-sm'>Đang tải...</p>
				) : blogs.length === 0 ? (
					<p className='text-gray-400 text-sm'>Chưa có bài viết nào.</p>
				) : (
					<div className='divide-y divide-white/10'>
						{blogs.map(blog => <article key={blog.id} className='flex flex-col gap-5 py-6 sm:flex-row sm:items-start'>
							<BlogImage src={blog.thumbnailURL} alt={blog.title} className='aspect-video w-full shrink-0 rounded-xl object-cover sm:w-44 xl:w-56' />
							<div className='min-w-0 flex-1 space-y-2'>
								<div className='flex flex-wrap items-center gap-2 text-xs text-gray-400'><span>{relativeBlogDate(blog.createdAt)}</span>{blog.tags?.map(tag => <span key={tag} className='rounded-md border border-white/10 px-2 py-1'>{tag}</span>)}</div>
								<Link href={`/blogs/${blog.slug}`} className='block text-lg font-semibold leading-snug hover:text-orange-300'>{blog.title}</Link>
								<p className='line-clamp-2 text-sm leading-6 text-gray-400'>{blog.description}</p>
								<p className='break-all text-xs text-gray-500'>/blogs/{blog.slug}</p>
							</div>
							<div className='flex shrink-0 gap-2'>
								<button type='button' onClick={() => openEdit(blog)} aria-label={`Sửa ${blog.title}`} className='min-h-10 rounded-lg border border-white/15 px-4 text-sm hover:bg-white/5'>Sửa</button>
								<button type='button' onClick={() => handleDelete(blog.id, blog.title)} aria-label={`Xóa ${blog.title}`} className='min-h-10 rounded-lg px-3 text-sm text-red-400 hover:bg-red-400/10'>Xóa</button>
							</div>
						</article>)}
					</div>
				)}
			</div>
		</div>
	)
}
