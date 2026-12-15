import { getApiUrl } from '@/config/api'

export interface AdminUserSummary {
	id: string
	email: string
	username: string | null
	username_changed_at: string | null
	avatar_url: string | null
	is_verified: boolean
	register_ip: string | null
	last_login_ip: string | null
	last_online_at: string | null
	shells: number
	checkin_streak: number
	checkin_best_streak: number
	last_checkin_date: string | null
	created_at: string | null
	updated_at: string | null
}

interface Role {
	id: string
	name: string
	slug: string
	description: string | null
	created_at: string | null
	updated_at: string | null
}

export interface AdminUserDetail extends AdminUserSummary {
	roles: Role[]
	permissions: string[]
	account: {
		id: string
		user_id: string
		gold: number | string
		experience: number | string
		created_at: string | null
		updated_at: string | null
		vip: {
			id: string
			vip_level: number | string
			exp_required: number | string
			created_at: string | null
			updated_at: string | null
		} | null
	} | null
}

export interface AdminUserList {
	users: AdminUserSummary[]
	pagination: { total: number; page: number; per_page: number; pages: number }
}

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
	const token = localStorage.getItem('access_token')
	const response = await fetch(getApiUrl(path), {
		headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
		cache: 'no-store', signal,
	})
	const json = await response.json()
	if (!response.ok) throw new Error(json.message ?? 'Không thể tải thông tin người dùng')
	return json.data as T
}

export function listAdminUsers(params: { page: number; q: string; verified: string }, signal: AbortSignal) {
	const query = new URLSearchParams({ page: String(params.page), per_page: '20', q: params.q })
	if (params.verified !== '') query.set('verified', params.verified)
	return read<AdminUserList>(`/admin/users?${query}`, signal)
}

export function getAdminUser(id: string, signal: AbortSignal) {
	return read<AdminUserDetail>(`/admin/users/${encodeURIComponent(id)}`, signal)
}

export type AdminTarget = Pick<AdminUserSummary, 'id' | 'email' | 'username' | 'is_verified'> & {
	is_self: boolean
	is_admin: boolean
}

export async function adminByEmail(email: string, id?: string): Promise<AdminTarget> {
	const token = localStorage.getItem('access_token')
	if (!token) throw new Error('Phiên đăng nhập đã hết hạn.')
	const response = await fetch(getApiUrl(id ? '/admin/users/grant-admin' : '/admin/users/admin-preview'), {
		method: 'POST',
		headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ email, id }),
		cache: 'no-store',
	})
	const json = await response.json().catch(() => null)
	if (response.status === 409) throw new Error('Tài khoản đã thay đổi. Hãy tra cứu lại email.')
	if (response.status === 403) throw new Error('Bạn không có quyền thực hiện thao tác này.')
	if (json?.message_key === 'user.not_found') throw new Error('Không tìm thấy tài khoản có email này.')
	if (!response.ok || !json?.data?.id || (id && (json.data.id !== id || json.data.is_admin !== true))) {
		throw new Error(json?.message || 'Không thể xác nhận kết quả. Hãy tra cứu lại email.')
	}
	return json.data
}
