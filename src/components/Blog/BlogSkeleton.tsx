import { Skeleton } from '@/components/ui/skeleton'

export default function BlogSkeleton() {
	return (
		<div aria-hidden='true' className='flex h-full min-w-0 flex-col'>
			<Skeleton className='aspect-[2.1/1] w-full rounded-xl' />
			<div className='mt-3 flex flex-1 flex-col gap-2'>
				<Skeleton className='h-5 w-4/5' />
				<Skeleton className='h-4 w-full' />
				<Skeleton className='h-4 w-3/4' />
				<div className='mt-auto flex justify-between border-t border-white/8 pt-2.5'>
					<Skeleton className='h-3 w-20' />
					<Skeleton className='h-3 w-28' />
				</div>
			</div>
		</div>
	)
}
