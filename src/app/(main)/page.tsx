'use client'

import {
	collection,
	doc,
	getCountFromServer,
	getDocs,
	query,
	setDoc,
	where,
} from 'firebase/firestore'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { zodResolver } from '@hookform/resolvers/zod'

import DailyCheckIn from '@/components/DailyCheckIn'

import Banner from '@/components/Hero/Banner'
import Discover from '@/components/Discover'
import Leaderboards from '@/components/Leaderboards'
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { db } from '@/config/firebase'
import { style } from '@/constants/style'
import { useAuth } from '@/hooks/useAuth'
import { prepareWebEvent } from '@/services/webAnalytics'

const emailSchema = z.object({ email: z.string().email('Email không hợp lệ') })
type EmailForm = z.infer<typeof emailSchema>

const SubscribeCard = () => {
	const [isLoading, setIsLoading] = useState(false)
	const [count, setCount] = useState(0)
	const started = useRef(false)
	const pending = useRef(false)

	useEffect(() => {
		;(async () => {
			const snapshot = await getCountFromServer(collection(db, 'subscribers'))
			setCount(snapshot.data().count)
		})()
	}, [])

	const form = useForm<EmailForm>({
		resolver: zodResolver(emailSchema),
		defaultValues: { email: '' },
	})

	const trackFormStart = () => {
		if (started.current) return
		started.current = true
		void prepareWebEvent('launch_updates_start')()
	}

	const onSubmit = async (data: EmailForm) => {
		if (pending.current) return
		pending.current = true
		const trackSuccess = prepareWebEvent('generate_lead')
		try {
			setIsLoading(true)
			const usersRef = collection(db, 'subscribers')
			const q = query(usersRef, where('email', '==', data.email))
			const snapshot = await getDocs(q)
			if (!snapshot.empty) {
				toast.error('Email này đã được đăng ký trước!')
				return
			}
			const id = uuidv4()
			await setDoc(doc(usersRef, id), {
				id,
				email: data.email,
				createdAt: Date.now(),
				updatedAt: Date.now(),
			})
			void trackSuccess()
			toast.success('Đăng ký thành công!')
			setCount((c) => c + 1)
			form.reset()
		} catch {
			toast.error('Đã có lỗi xảy ra, vui lòng thử lại!')
		} finally {
			pending.current = false
			setIsLoading(false)
		}
	}

	return (
		<div className='rounded-2xl bg-semidark p-5 space-y-3'>
			<div className='space-y-1'>
				<h3 className='text-lg font-bold text-white'>Nhận tin tức mới nhất!</h3>
				<p className='text-gray-400 text-xs leading-relaxed'>
					Nhập email của bạn để không bỏ lỡ bất kỳ sự kiện hay quà tặng nào.
				</p>
				<p className='text-xs text-gray-500'>
					<span className='font-bold text-white'>{count + 47}</span> người đã theo dõi.
				</p>
			</div>
			<Form {...form}>
				<form onFocus={trackFormStart} onSubmitCapture={trackFormStart} onSubmit={form.handleSubmit(onSubmit)} className='space-y-2'>
					<FormField
						control={form.control}
						name='email'
						render={({ field }) => (
							<FormItem>
								<FormControl>
									<Input
										type='email'
										placeholder='Nhập email...'
										className='bg-darker border-white/10 text-white placeholder:text-gray-600 h-10'
										{...field}
									/>
								</FormControl>
								<FormMessage className='text-red-400 text-xs' />
							</FormItem>
						)}
					/>
					<button
						type='submit'
						disabled={isLoading}
						className='w-full h-10 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-60'
						style={{ backgroundImage: style.backgroundImage }}>
						{isLoading ? 'Đang gửi...' : 'Theo dõi'}
					</button>
				</form>
			</Form>
		</div>
	)
}

const JoinCard = () => (
	<div className='rounded-2xl bg-semidark p-6 space-y-4 text-center'>
		<div className='space-y-1'>
			<h2 className='text-2xl font-bold text-white'>Tham gia ngay!</h2>
			<p className='text-gray-400 text-sm'>Gia nhập cuộc phiêu lưu dưới nước!</p>
		</div>
		<div className='flex gap-3'>
			<Link
				href='/register'
				className='flex-1 py-2.5 rounded-lg text-center font-semibold text-white text-sm transition-opacity hover:opacity-90'
				style={{ backgroundImage: style.backgroundImage }}>
				Đăng ký
			</Link>
			<Link
				href='/login'
				className='flex-1 py-2.5 rounded-lg text-center font-semibold text-white text-sm bg-dark border border-white/15 hover:bg-white/5 transition-colors'>
				Đăng nhập
			</Link>
		</div>
	</div>
)

export default function Home() {
	const { user, isLoggedIn, mounted } = useAuth()

	return (
		<div className='grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6'>
			{/* Left column */}
			<div className='flex flex-col gap-8 sm:gap-10 min-w-0'>
				<h1 className='text-2xl font-semibold text-white'>Trung tâm sự kiện</h1>

				<div className='grid min-w-0 gap-4 xl:grid-cols-[1.15fr_0.85fr]'>
					<div className={`min-w-0 ${mounted && isLoggedIn ? '' : 'xl:col-span-2'}`}><Banner /></div>
					{mounted && isLoggedIn && <div className='min-w-0'><DailyCheckIn key={user!.id} userId={user!.id} /></div>}
				</div>

				<Discover />
			</div>

			{/* Right column */}
			<aside aria-label='Bảng xếp hạng và nhận tin' className='space-y-6 lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100dvh-112px)] lg:overflow-y-auto no-scrollbar'>
				{mounted && !isLoggedIn && <JoinCard />}
				<Leaderboards />
				<SubscribeCard />
			</aside>
		</div>
	)
}
