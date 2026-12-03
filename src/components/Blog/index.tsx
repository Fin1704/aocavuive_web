import { relativeBlogDate } from '@/utils/blogDate'
import BlogImage from '@/components/shared/BlogImage'
import Link from 'next/link'
import { FC } from 'react'
import { Clock3, Eye } from 'lucide-react'

import { IBlog } from '@/interfaces/blog'
import calcMinRead from '@/utils/calcMinRead'

const compactViewFormatter = new Intl.NumberFormat('en', {
	notation: 'compact',
	maximumFractionDigits: 1,
})

const Blog: FC<IBlog & { viewCount?: number }> = ({
	thumbnailURL,
	title,
	description,
	createdAt,
	content,
	slug,
	viewCount = 0,
}) => {
	return (
		<Link
			href={`/blogs/${slug}`}
			className='group flex h-full min-w-0 flex-col rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300'>
			<BlogImage src={thumbnailURL} alt={title} className='aspect-[2.1/1] w-full rounded-xl object-cover' />

			<div className='mt-3 flex flex-1 flex-col gap-2'>
				<div className='line-clamp-2 text-lg font-semibold leading-snug transition-colors group-hover:text-orange-300'>
					{title}
				</div>

				<div className='line-clamp-2 text-sm leading-5 text-white/75'>{description}</div>

				<div className='mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-white/8 pt-2.5 text-xs text-gray-300'>
					<div>
						{relativeBlogDate(createdAt)}
					</div>
					<div className='flex items-center gap-3'>
						<span className='inline-flex items-center gap-1' title={`${viewCount.toLocaleString('vi-VN')} lượt xem`}>
							<Eye size={13} aria-hidden='true' />
							{compactViewFormatter.format(viewCount)} lượt xem
						</span>
						<span className='inline-flex items-center gap-1'>
							<Clock3 size={13} aria-hidden='true' />
							{calcMinRead(content)}
						</span>
					</div>
				</div>
			</div>
		</Link>
	)
}

export default Blog
