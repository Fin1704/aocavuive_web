export function blogDate(value: unknown): Date | null {
	let date: Date
	if (value instanceof Date) date = value
	else if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') date = value.toDate()
	else if (value && typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') date = new Date(value.seconds * 1000)
	else if (typeof value === 'string' || typeof value === 'number') date = new Date(value)
	else return null
	return Number.isFinite(date.getTime()) ? date : null
}

export function relativeBlogDate(value: unknown): string {
	const date = blogDate(value)
	if (!date) return 'Chưa có ngày đăng'
	const seconds = (date.getTime() - Date.now()) / 1000
	const formatter = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })
	for (const [unit, size] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]] as const) {
		if (Math.abs(seconds) >= size) return formatter.format(Math.trunc(seconds / size), unit)
	}
	return 'Vừa xong'
}
