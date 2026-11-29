import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import Modal from '@/components/Modal'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { style } from '@/constants/style'
import useDisclosure from '@/hooks/useDisclosure'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'

const formSchema = z.object({
	email: z.string().email(),
	password: z.string().min(8).max(20),
})

const AuthModal = () => {
	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema),
		values: {
			email: '',
			password: '',
		},
		mode: 'onChange',
	})
	const [isDisabled, setIsDisabled] = useState(false)
	const { isOpen, onOpen, onOpenChange } = useDisclosure()

	const onSubmit = async (data: z.infer<typeof formSchema>) => {
		try {
			setIsDisabled(true)
		} catch (error) {
		} finally {
			setIsDisabled(false)
		}
	}

	return (
		<>
			<Button
				// onClick={onOpen}
				onClick={() => {
					toast.info("Chức năng đang được phát triển, vui lòng quay lại sau nhé!")
				}}
				style={{
					backgroundImage: style.backgroundImage,
				}}>
				Đăng nhập
			</Button>

			<Modal
				isOpen={isOpen}
				onOpenChange={onOpenChange}>
				<Form {...form}>
					<form
						className='space-y-7'
						onSubmit={form.handleSubmit(onSubmit)}>
						<div className='text-3xl text-center font-bold'>
							Welcome to Ao Ca Vui Vẻ
						</div>

						<FormField
							control={form.control}
							name='email'
							render={({ field }) => (
								<FormItem>
									<FormLabel>Email</FormLabel>
									<FormControl>
										<Input
											placeholder='shadcn'
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name='password'
							render={({ field }) => (
								<FormItem>
									<FormLabel>Password</FormLabel>
									<FormControl>
										<Input
											placeholder='shadcn'
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<div className='items-top flex space-x-2'>
							<Checkbox id='terms1' />
							<div className='grid gap-1.5 leading-none'>
								<label
									htmlFor='terms1'
									className='text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'>
									Accept terms and conditions
								</label>
								<p className='text-sm text-muted-foreground'>
									You agree to our Terms of Service and
									Privacy Policy.
								</p>
							</div>
						</div>

						<Button
							style={{
								backgroundImage: style.backgroundImage,
							}}
							className='w-full'
							disabled={isDisabled}
							type='submit'>
							Submit
						</Button>

					</form>
				</Form>
			</Modal>
		</>
	)
}

export default AuthModal
