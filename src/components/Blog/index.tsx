import { relativeBlogDate } from '@/utils/blogDate'
import BlogImage from '@/components/shared/BlogImage'
import Link from 'next/link'
import { FC } from 'react'

import { IBlog } from '@/interfaces/blog'
import calcMinRead from '@/utils/calcMinRead'

const Blog: FC<IBlog> = ({
	thumbnailURL,
	title,
	description,
	createdAt,
	content,
	slug,
}) => {
	return (
		<Link
			href={`/blogs/${slug}`}
			className='min-w-0 hover:text-orange-400 transition-colors'>
			<BlogImage src={thumbnailURL} alt={title} className='aspect-video w-full object-cover rounded-2xl' />

			<div className='mt-4 space-y-4'>
				<div className='font-semibold line-clamp-1 text-xl'>
					{title}
				</div>

				<div className='text-sm line-clamp-3'>{description}</div>

				<div className='flex items-center mt-auto justify-between'>
					<div className='text-sm text-gray-300'>
						{relativeBlogDate(createdAt)}
					</div>
					<div className='text-sm text-gray-300'>
						{calcMinRead(content)}
					</div>
				</div>
			</div>
		</Link>
	)
}

export default Blog
