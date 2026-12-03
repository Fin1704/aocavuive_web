import type { Metadata } from 'next'
import { IconBuildingStore } from '@tabler/icons-react'
import CurrencyIcon from '@/components/shared/CurrencyIcon'

export const metadata: Metadata = {
	title: 'Chợ trời',
	description: 'Khu vực mua bán vật phẩm bằng Sò trong Ao Cá Vui Vẻ.',
	robots: { index: false, follow: true },
}

export default function ChoTroiPage() {
	return (
		<section className='mx-auto max-w-3xl py-6 sm:py-12'>
			<h1 className='text-2xl font-bold sm:text-3xl'>Chợ trời</h1>
			<p className='mt-3 flex items-center gap-2 text-gray-300'>Mua bán vật phẩm bằng Sò <CurrencyIcon currency='so' /></p>
			<div className='mt-8 flex flex-col items-center rounded-2xl border border-white/10 bg-semidark px-6 py-14 text-center'>
				<IconBuildingStore size={56} stroke={1.25} className='mb-6 text-orange-300' aria-hidden='true' />
				<h2 className='text-xl font-semibold'>Chức năng đang được phát triển</h2>
				<p className='mt-3 max-w-md text-sm leading-6 text-gray-400'>Bạn sẽ có thể mua và bán các vật phẩm bằng Sò tại đây. Hãy quay lại khi Chợ trời mở cửa nhé!</p>
			</div>
		</section>
	)
}
