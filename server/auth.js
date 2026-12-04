import jwt from 'jsonwebtoken'
import { db } from './db.js'

const JWT_SECRET = process.env.JWT_SECRET || 'changgou-mall-demo-secret-change-me'
const JWT_EXPIRES_IN = '7d'

export function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

export function publicUser(user) {
  if (!user) return null
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    phone: user.phone,
    avatar: user.avatar,
    role: user.role,
    createdAt: user.created_at
  }
}

export function attachUser(req, _res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET)
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id)
      if (user) req.user = user
    } catch {
      req.user = null
    }
  }
  next()
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ message: '请先登录后再操作' })
  next()
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: '请先登录' })
  if (req.user.role !== 'admin') return res.status(403).json({ message: '没有管理员权限' })
  next()
}
