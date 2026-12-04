import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, saveToken } from '../utils'

const ShopContext = createContext(null)

export function ShopProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(Boolean(getToken()))
  const [cart, setCart] = useState({ items: [], count: 0, subtotal: 0 })
  const [favoriteIds, setFavoriteIds] = useState([])
  const [toast, setToast] = useState(null)

  function notify(message, type = 'success') {
    setToast({ message, type, id: Date.now() })
  }

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(timer)
  }, [toast])

  async function loadSession() {
    if (!getToken()) {
      setUser(null)
      setAuthLoading(false)
      return
    }
    try {
      const [{ user: currentUser }, cartData, favoriteData] = await Promise.all([
        api('/auth/me'),
        api('/cart'),
        api('/favorite-ids')
      ])
      setUser(currentUser)
      setCart(cartData)
      setFavoriteIds(favoriteData.ids)
    } catch {
      saveToken(null)
      setUser(null)
      setCart({ items: [], count: 0, subtotal: 0 })
      setFavoriteIds([])
    } finally {
      setAuthLoading(false)
    }
  }

  useEffect(() => {
    loadSession()
  }, [])

  async function login(account, password) {
    const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ account, password }) })
    saveToken(data.token)
    setUser(data.user)
    const [cartData, favoriteData] = await Promise.all([api('/cart'), api('/favorite-ids')])
    setCart(cartData)
    setFavoriteIds(favoriteData.ids)
    notify(`欢迎回来，${data.user.nickname}`)
    return data.user
  }

  async function register(payload) {
    const data = await api('/auth/register', { method: 'POST', body: JSON.stringify(payload) })
    saveToken(data.token)
    setUser(data.user)
    setCart({ items: [], count: 0, subtotal: 0 })
    setFavoriteIds([])
    notify('注册成功，开启你的兔南畅购之旅')
    return data.user
  }

  function logout() {
    saveToken(null)
    setUser(null)
    setCart({ items: [], count: 0, subtotal: 0 })
    setFavoriteIds([])
    notify('已安全退出')
  }

  async function refreshCart() {
    if (!getToken()) return
    const data = await api('/cart')
    setCart(data)
    return data
  }

  async function addToCart(productId, quantity = 1, silent = false) {
    if (!user) {
      notify('登录后即可加入购物车', 'warning')
      return false
    }
    const data = await api('/cart', { method: 'POST', body: JSON.stringify({ productId, quantity }) })
    setCart(data)
    if (!silent) notify('已加入购物车，可继续逛逛')
    return true
  }

  async function toggleFavorite(productId) {
    if (!user) {
      notify('登录后即可收藏好物', 'warning')
      return false
    }
    const isFavorite = favoriteIds.includes(productId)
    if (isFavorite) {
      await api(`/favorites/${productId}`, { method: 'DELETE' })
      setFavoriteIds((ids) => ids.filter((id) => id !== productId))
      notify('已取消收藏')
    } else {
      await api(`/favorites/${productId}`, { method: 'POST' })
      setFavoriteIds((ids) => [...ids, productId])
      notify('已收藏，可在个人中心查看')
    }
    return !isFavorite
  }

  function updateUser(nextUser) {
    setUser(nextUser)
  }

  const value = useMemo(() => ({
    user,
    authLoading,
    cart,
    setCart,
    favoriteIds,
    toast,
    notify,
    login,
    register,
    logout,
    refreshCart,
    addToCart,
    toggleFavorite,
    updateUser
  }), [user, authLoading, cart, favoriteIds, toast])

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export function useShop() {
  const context = useContext(ShopContext)
  if (!context) throw new Error('useShop must be used inside ShopProvider')
  return context
}
