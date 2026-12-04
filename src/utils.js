import { demoApi } from './demo/demoApi'

const TOKEN_KEY = 'changgou_mall_token'
const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '')
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function saveToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export async function api(path, options = {}) {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (DEMO_MODE) return demoApi(path, options, headers)
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  let data = {}
  try {
    data = await response.json()
  } catch {
    data = { message: '服务器返回异常' }
  }
  if (!response.ok) {
    const error = new Error(data.message || '请求失败')
    error.status = response.status
    error.data = data
    throw error
  }
  return data
}

export function assetUrl(value) {
  if (!value) return ''
  if (/^(https?:|data:|blob:)/i.test(value)) return value
  const base = import.meta.env.BASE_URL || '/'
  if (value.startsWith('/')) return `${base.replace(/\/$/, '')}${value}`
  return value
}

export function money(value) {
  return (Number(value || 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: Number(value) % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })
}

export function formatDate(value) {
  if (!value) return ''
  return new Date(value.replace?.(' ', 'T') || value).toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  })
}

export function orderStatus(status) {
  return {
    pending: { label: '待付款', tone: 'orange' },
    paid: { label: '待发货', tone: 'red' },
    shipped: { label: '待收货', tone: 'blue' },
    completed: { label: '已完成', tone: 'green' },
    cancelled: { label: '已取消', tone: 'gray' }
  }[status] || { label: status, tone: 'gray' }
}
