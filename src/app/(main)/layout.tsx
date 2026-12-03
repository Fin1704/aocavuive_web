import type { ReactNode } from 'react'

import DefaultLayout from '@/layouts/Default'

export default function MainLayout({ children }: { children: ReactNode }) {
	return <DefaultLayout>{children}</DefaultLayout>
}
