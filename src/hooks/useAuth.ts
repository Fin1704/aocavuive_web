'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { AuthUser, getMe, refreshTokens } from '@/services/authService'

export const AUTH_USER_KEY = 'auth_user'
export const AUTH_UPDATED_EVENT = 'aocavuive:auth-updated'

const clearStorage = () => {
	localStorage.removeItem('access_token')
	localStorage.removeItem('refresh_token')
	localStorage.removeItem(AUTH_USER_KEY)
}

export const useAuth = () => {
	const router = useRouter()
	const [user, setUser] = useState<AuthUser | null>(null)
	const [mounted, setMounted] = useState(false)

	useEffect(() => {
		const syncUser = () => {
			try {
				const raw = localStorage.getItem(AUTH_USER_KEY)
				setUser(localStorage.getItem('access_token') && raw ? JSON.parse(raw) : null)
			} catch { setUser(null) }
		}
		const onStorage = (event: StorageEvent) => {
			if (event.key === AUTH_USER_KEY || event.key === 'access_token' || event.key === null) syncUser()
		}
		window.addEventListener(AUTH_UPDATED_EVENT, syncUser)
		window.addEventListener('storage', onStorage)
		return () => {
			window.removeEventListener(AUTH_UPDATED_EVENT, syncUser)
			window.removeEventListener('storage', onStorage)
		}
	}, [])

	useEffect(() => {
		let active = true
		const refreshProfile = async () => {
			const token = localStorage.getItem('access_token')
			if (!token) return
			try {
				const fresh = await getMe(token)
				if (!active || localStorage.getItem('access_token') !== token) return
				setUser(current => current?.id === fresh.id ? fresh : current)
				localStorage.setItem(AUTH_USER_KEY, JSON.stringify(fresh))
			} catch { /* Keep the last confirmed profile when refresh is unavailable. */ }
		}
		const storage = (event: StorageEvent) => {
			if (event.key === 'aocavuive:checkin-updated') void refreshProfile()
		}
		window.addEventListener('aocavuive:checkin-updated', refreshProfile)
		window.addEventListener('storage', storage)
		return () => {
			active = false
			window.removeEventListener('aocavuive:checkin-updated', refreshProfile)
			window.removeEventListener('storage', storage)
		}
	}, [])

	useEffect(() => {
		const init = async () => {
			const accessToken = localStorage.getItem('access_token')
			const storedRefresh = localStorage.getItem('refresh_token')
			const storedRaw = localStorage.getItem(AUTH_USER_KEY)

			// Không có token → không đăng nhập
			if (!accessToken || !storedRaw) {
				clearStorage()
				setMounted(true)
				return
			}

			try {
				// Token còn hạn → lấy data mới nhất
				const fresh = await getMe(accessToken)
				localStorage.setItem(AUTH_USER_KEY, JSON.stringify(fresh))
				setUser(fresh)
			} catch (err) {
				const isUnauthorized = err instanceof Error && err.message === 'UNAUTHORIZED'

				if (isUnauthorized && storedRefresh) {
					// Token hết hạn → thử refresh
					try {
						const newTokens = await refreshTokens(storedRefresh)
						localStorage.setItem('access_token', newTokens.access_token)
						localStorage.setItem('refresh_token', newTokens.refresh_token)
						const fresh = await getMe(newTokens.access_token)
						localStorage.setItem(AUTH_USER_KEY, JSON.stringify(fresh))
						setUser(fresh)
					} catch {
						// Refresh thất bại → đăng xuất sạch
						clearStorage()
						setUser(null)
					}
				} else if (!isUnauthorized) {
					// Lỗi mạng / server → giữ cache tránh đăng xuất nhầm
					try {
						setUser(JSON.parse(storedRaw))
					} catch {
						clearStorage()
					}
				} else {
					// 401 nhưng không có refresh token
					clearStorage()
					setUser(null)
				}
			} finally {
				setMounted(true)
			}
		}

		init()
	}, [])

	const logout = () => {
		clearStorage()
		setUser(null)
		window.dispatchEvent(new Event(AUTH_UPDATED_EVENT))
		router.push('/')
	}

	const isAdmin = user?.roles?.some((r) => r.slug === 'admin') ?? false

	const canGrantAdmin = isAdmin || !!user?.roles?.some((r) => r.slug === 'system_admin')
	return { user, isLoggedIn: mounted && !!user, logout, mounted, isAdmin, canGrantAdmin }
}
