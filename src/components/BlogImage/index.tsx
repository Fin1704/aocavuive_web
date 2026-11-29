'use client'

import { useState } from 'react'

export default function BlogImage({ src, alt, className = '', eager = false }: {
	src?: string; alt: string; className?: string; eager?: boolean
}) {
	const [failed, setFailed] = useState<string | null>(null)
	const url = src?.trim() || ''
	return <img src={url && failed !== url ? url : '/ocean-intro/reef-landscape-clear.webp'} alt={alt}
		className={className} loading={eager ? 'eager' : 'lazy'} decoding='async'
		onError={() => { if (failed !== url) setFailed(url) }} />
}
