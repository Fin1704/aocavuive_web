import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
	title: 'Bài viết và tin tức',
	description: 'Tin tức, hướng dẫn và bài viết từ cộng đồng Ao Cá Vui Vẻ.',
}

export default function BlogsLayout({ children }: { children: ReactNode }) {
	return children
}
