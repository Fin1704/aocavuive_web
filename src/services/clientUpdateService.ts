import { getApiUrl } from '@/config/api'

export type ClientPlatform = 'Windows' | 'Android' | 'iOS'
export interface ClientRelease {
  id: string; title: string; created_at: string; activated_at: string
  release_hash: string; base_version: string; engine: string; mode: 'code' | 'content'
  mandatory?: boolean; signed?: boolean; active_for_target?: boolean
  pack_count: number; file_count: number; bytes: number
}
export interface ClientUpdates {
  max_archive_bytes?: number
  chunk_bytes?: number
  platform: ClientPlatform; current: ClientRelease | null; active_targets?: Record<string, string>; history: ClientRelease[]; max_upload_bytes: number
}
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('access_token') || ''}` })
const endpoint = (platform: ClientPlatform) => getApiUrl(`/admin/client-updates/${platform}`)
export async function loadClientUpdates(platform: ClientPlatform, signal?: AbortSignal): Promise<ClientUpdates> {
  return decode(await fetch(endpoint(platform), { headers: headers(), cache: 'no-store', signal }))
}
async function decode(response: Response): Promise<ClientUpdates> {
  const json = await response.json().catch(() => null)
  if (!response.ok || json?.status !== 'success') throw new Error(json?.message || `Không thể xử lý cập nhật (HTTP ${response.status}).`)
  return json.data
}
export async function changeClientUpdate(platform: ClientPlatform, id: string, action: 'activate' | 'delete', currentId: string, signal?: AbortSignal): Promise<ClientUpdates> {
  return decode(await fetch(`${endpoint(platform)}/${id}${action === 'activate' ? '/activate' : ''}`, {
    method: action === 'activate' ? 'POST' : 'DELETE', headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ expected_current_id: currentId }), signal,
  }))
}
export async function uploadClientUpdate(platform: ClientPlatform, file: File, title: string, currentId: string, progress: (value: number) => void, signal: AbortSignal, chunkBytes?: number): Promise<ClientUpdates> {
  if (!chunkBytes || file.size <= chunkBytes) {
    return sendPart<ClientUpdates>(platform, file, title, currentId, progress, signal)
  }
  const id = crypto.randomUUID().replaceAll('-', '')
  for (let offset = 0; offset < file.size; offset += chunkBytes) {
    const end = Math.min(offset + chunkBytes, file.size)
    const result = await sendPart<ClientUpdates | { received: number }>(platform, file.slice(offset, end), title, currentId,
      percent => progress(Math.floor((offset * 100 + percent * (end - offset)) / file.size)), signal,
      { upload_id: id, offset: String(offset), total: String(file.size) })
    if (end === file.size && 'platform' in result) return result
    if (!('received' in result) || result.received !== end) throw new Error('Máy chủ chưa xác nhận đủ dữ liệu.')
  }
  throw new Error('Chưa nhận được xác nhận phát hành.')
}

function sendPart<T>(platform: ClientPlatform, file: Blob, title: string, currentId: string, progress: (value: number) => void, signal: AbortSignal, fields?: Record<string, string>): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const abort = () => xhr.abort()
    const cleanup = () => signal.removeEventListener('abort', abort)
    xhr.open('POST', `${endpoint(platform)}/upload`)
    xhr.setRequestHeader('Authorization', headers().Authorization)
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100)) }
    xhr.onerror = () => { cleanup(); reject(new Error('Mất kết nối khi tải lên. Hãy tải lại danh sách trước khi thử lại.')) }
    xhr.onabort = () => { cleanup(); reject(new DOMException('Aborted', 'AbortError')) }
    xhr.onload = () => {
      cleanup()
      let json
      try { json = JSON.parse(xhr.responseText) } catch { /* Hosting can return an HTML upload-limit error. */ }
      if (xhr.status >= 200 && xhr.status < 300 && json?.status === 'success') resolve(json.data)
      else reject(new Error(json?.message || `Không thể tải lên (HTTP ${xhr.status}). Kiểm tra giới hạn upload hosting.`))
    }
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) { cleanup(); reject(new DOMException('Aborted', 'AbortError')); return }
    const data = new FormData()
    data.append('file', file, 'upload.zip'); data.append('title', title); data.append('expected_current_id', currentId)
    for (const [key, value] of Object.entries(fields ?? {})) data.append(key, value)
    xhr.send(data)
  })
}
