import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import fs from 'node:fs'
import path from 'node:path'
import { db } from './db.js'
import { attachUser, publicUser, requireAdmin, requireAuth, signToken } from './auth.js'

const app = express()

app.use(cors())
app.use(express.json({ limit: '1mb' }))
app.use(attachUser)

const productColumns = `
  p.id, p.merchant_id AS merchantId, p.type_id AS typeId, p.name, p.subtitle,
  p.description, p.price, p.original_price AS originalPrice, p.stock, p.sales,
  p.rating, p.image, p.images, p.tag, p.featured, p.active, p.specs,
  p.created_at AS createdAt, m.name AS merchantName, m.short_name AS merchantShortName,
  m.rating AS merchantRating, m.color AS merchantColor, t.name AS typeName,
  t.slug AS typeSlug, t.icon AS typeIcon
`

function parseJson(value, fallback = []) {
  try {
    return JSON.parse(value || '')
  } catch {
    return fallback
  }
}

function mapProduct(row) {
  if (!row) return null
  return {
    ...row,
    price: Number(row.price),
    originalPrice: Number(row.originalPrice),
    stock: Number(row.stock),
    sales: Number(row.sales),
    rating: Number(row.rating),
    merchantRating: Number(row.merchantRating || 5),
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    images: parseJson(row.images, [row.image]),
    specs: parseJson(row.specs)
  }
}

function productQuery(where = '', order = 'p.featured DESC, p.sales DESC', limit = '', params = []) {
  return db.prepare(`
    SELECT ${productColumns}
    FROM products p
    JOIN merchants m ON m.id = p.merchant_id
    JOIN types t ON t.id = p.type_id
    ${where}
    ORDER BY ${order}
    ${limit}
  `).all(...params).map(mapProduct)
}

function getProduct(id, includeInactive = false) {
  const row = db.prepare(`
    SELECT ${productColumns}
    FROM products p
    JOIN merchants m ON m.id = p.merchant_id
    JOIN types t ON t.id = p.type_id
    WHERE p.id = ? ${includeInactive ? '' : 'AND p.active = 1'}
  `).get(id)
  return mapProduct(row)
}

function getCart(userId) {
  const items = db.prepare(`
    SELECT c.id, c.quantity, c.created_at AS createdAt,
      p.id AS productId, p.name, p.subtitle, p.price, p.original_price AS originalPrice,
      p.stock, p.image, p.tag, m.name AS merchantName
    FROM cart c
    JOIN products p ON p.id = c.product_id
    JOIN merchants m ON m.id = p.merchant_id
    WHERE c.user_id = ? AND p.active = 1
    ORDER BY c.created_at DESC
  `).all(userId).map((item) => ({
    ...item,
    quantity: Number(item.quantity),
    price: Number(item.price),
    originalPrice: Number(item.originalPrice),
    stock: Number(item.stock),
    lineTotal: Number(item.price) * Number(item.quantity)
  }))
  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0)
  }
}

function getOrder(orderId, userId) {
  const row = db.prepare(`
    SELECT id, user_id AS userId, order_no AS orderNo, status,
      subtotal, shipping_fee AS shippingFee, discount, total,
      address_name AS addressName, address_phone AS addressPhone,
      address_text AS addressText, remark, created_at AS createdAt,
      paid_at AS paidAt, shipped_at AS shippedAt, completed_at AS completedAt
    FROM orders
    WHERE id = ? ${userId ? 'AND user_id = ?' : ''}
  `).get(...(userId ? [orderId, userId] : [orderId]))
  if (!row) return null
  const items = db.prepare(`
    SELECT id, product_id AS productId, product_name AS productName,
      product_image AS productImage, price, quantity
    FROM order_items WHERE order_id = ? ORDER BY id
  `).all(orderId).map((item) => ({
    ...item,
    price: Number(item.price),
    quantity: Number(item.quantity)
  }))
  return {
    ...row,
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shippingFee),
    discount: Number(row.discount),
    total: Number(row.total),
    items
  }
}

function listOrders(userId) {
  const rows = db.prepare(`
    SELECT id, order_no AS orderNo, status, subtotal, shipping_fee AS shippingFee,
      discount, total, address_name AS addressName, address_phone AS addressPhone,
      address_text AS addressText, created_at AS createdAt, paid_at AS paidAt
    FROM orders ${userId ? 'WHERE user_id = ?' : ''}
    ORDER BY id DESC LIMIT 100
  `).all(...(userId ? [userId] : []))
  return rows.map((row) => getOrder(row.id, userId))
}

function requireFields(body, fields) {
  const missing = fields.filter((field) => body[field] === undefined || body[field] === null || body[field] === '')
  return missing.length ? `请填写${missing.join('、')}` : null
}

function mapBrand(row) {
  if (!row) return null
  return {
    ...row,
    id: Number(row.id),
    seq: Number(row.seq || 0),
    active: Boolean(row.active)
  }
}

function listBrandRows({ keyword = '', letter = '', includeInactive = false } = {}) {
  const conditions = []
  const params = []
  if (!includeInactive) conditions.push('active = 1')
  if (keyword) {
    const like = `%${String(keyword).trim()}%`
    conditions.push('(name LIKE ? OR image LIKE ? OR letter LIKE ?)')
    params.push(like, like, like)
  }
  if (letter) {
    conditions.push('letter = ?')
    params.push(String(letter).toUpperCase())
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  return db.prepare(`
    SELECT id, name, image, letter, seq, active, created_at AS createdAt
    FROM brands ${where}
    ORDER BY seq ASC, id ASC
  `).all(...params).map(mapBrand)
}

function getBrand(id, includeInactive = false) {
  const row = db.prepare(`
    SELECT id, name, image, letter, seq, active, created_at AS createdAt
    FROM brands WHERE id = ? ${includeInactive ? '' : 'AND active = 1'}
  `).get(Number(id))
  return mapBrand(row)
}

function legacyResult(flag, code, message, data) {
  return { flag, code, message, data }
}

function legacyPage(items, page = 1, size = 10) {
  const total = items.length
  const safePage = Math.max(1, Number(page) || 1)
  const safeSize = Math.max(1, Number(size) || 10)
  return {
    total,
    pageNum: safePage,
    pageSize: safeSize,
    pages: Math.ceil(total / safeSize),
    list: items.slice((safePage - 1) * safeSize, safePage * safeSize)
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'tunan-changgou-mall', time: new Date().toISOString() })
})

app.get('/api/categories', (_req, res) => {
  const items = db.prepare(`
    SELECT t.id, t.name, t.slug, t.description, t.icon, t.color,
      COUNT(p.id) AS productCount
    FROM types t
    LEFT JOIN products p ON p.type_id = t.id AND p.active = 1
    GROUP BY t.id
    ORDER BY t.id
  `).all().map((row) => ({ ...row, productCount: Number(row.productCount) }))
  res.json({ items })
})

app.get('/api/brands', (req, res) => {
  const items = listBrandRows({
    keyword: String(req.query.keyword || req.query.q || '').trim(),
    letter: String(req.query.letter || '').trim()
  })
  res.json({ items })
})

app.get('/api/brands/:id', (req, res) => {
  const brand = getBrand(req.params.id)
  if (!brand) return res.status(404).json({ message: '品牌不存在' })
  res.json({ brand })
})

app.post('/api/brands/search', (req, res) => {
  const body = req.body || {}
  const items = listBrandRows({
    keyword: String(body.keyword || body.name || '').trim(),
    letter: String(body.letter || '').trim()
  })
  res.json({ items })
})

// Compatibility endpoints aligned with the course's Spring Boot API contract.
app.get('/api/brand', (req, res) => {
  const items = listBrandRows({
    keyword: String(req.query.keyword || req.query.name || '').trim(),
    letter: String(req.query.letter || '').trim()
  })
  res.json(legacyResult(true, 20000, '查询成功', items))
})

app.get('/api/brand/search', (req, res) => {
  const items = listBrandRows({
    keyword: String(req.query.keyword || req.query.name || '').trim(),
    letter: String(req.query.letter || '').trim()
  })
  res.json(legacyResult(true, 20000, '查询成功', items))
})

app.post('/api/brand/search', (req, res) => {
  const body = req.body || {}
  const items = listBrandRows({
    keyword: String(body.keyword || body.name || '').trim(),
    letter: String(body.letter || '').trim()
  })
  res.json(legacyResult(true, 20000, '查询成功', items))
})

app.post('/api/brand/search/:page/:size', (req, res) => {
  const body = req.body || {}
  const items = listBrandRows({
    keyword: String(body.keyword || body.name || '').trim(),
    letter: String(body.letter || '').trim()
  })
  res.json(legacyResult(true, 20000, '查询成功', legacyPage(items, req.params.page, req.params.size)))
})

app.get('/api/brand/search/:page/:size', (req, res) => {
  const items = listBrandRows()
  res.json(legacyResult(true, 20000, '查询成功', legacyPage(items, req.params.page, req.params.size)))
})

app.get('/api/brand/:id', (req, res) => {
  const brand = getBrand(req.params.id)
  if (!brand) return res.status(404).json(legacyResult(false, 20006, '品牌不存在', null))
  res.json(legacyResult(true, 20000, '查询成功', brand))
})

app.post('/api/brand', requireAdmin, (req, res) => {
  const body = req.body || {}
  const missing = requireFields(body, ['name', 'letter'])
  if (missing) return res.status(400).json(legacyResult(false, 20001, missing, null))
  const duplicate = db.prepare('SELECT id FROM brands WHERE name = ?').get(String(body.name).trim())
  if (duplicate) return res.status(409).json(legacyResult(false, 20005, '品牌名称已存在', null))
  const result = db.prepare('INSERT INTO brands (name, image, letter, seq, active) VALUES (?, ?, ?, ?, ?)')
    .run(String(body.name).trim(), String(body.image || '').trim(), String(body.letter).trim().toUpperCase().slice(0, 1), Number(body.seq || 100), body.active === false ? 0 : 1)
  res.status(201).json(legacyResult(true, 20000, '添加成功', getBrand(Number(result.lastInsertRowid), true)))
})

app.put('/api/brand/:id', requireAdmin, (req, res) => {
  const current = getBrand(req.params.id, true)
  if (!current) return res.status(404).json(legacyResult(false, 20006, '品牌不存在', null))
  const body = req.body || {}
  db.prepare('UPDATE brands SET name = ?, image = ?, letter = ?, seq = ?, active = ? WHERE id = ?')
    .run(String(body.name ?? current.name).trim(), String(body.image ?? current.image).trim(), String(body.letter ?? current.letter).trim().toUpperCase().slice(0, 1), Number(body.seq ?? current.seq), body.active === false ? 0 : 1, current.id)
  res.json(legacyResult(true, 20000, '修改成功', getBrand(current.id, true)))
})

app.delete('/api/brand/:id', requireAdmin, (req, res) => {
  const result = db.prepare('DELETE FROM brands WHERE id = ?').run(Number(req.params.id))
  if (!result.changes) return res.status(404).json(legacyResult(false, 20006, '品牌不存在', null))
  res.json(legacyResult(true, 20000, '删除成功', null))
})

app.get('/api/products', (req, res) => {
  const { category, q = '', sort = 'recommend', featured, merchant } = req.query
  const conditions = ['p.active = 1']
  const params = []
  if (category) {
    conditions.push('t.slug = ?')
    params.push(category)
  }
  if (q.trim()) {
    conditions.push('(p.name LIKE ? OR p.subtitle LIKE ? OR p.tag LIKE ? OR m.name LIKE ?)')
    const keyword = `%${q.trim()}%`
    params.push(keyword, keyword, keyword, keyword)
  }
  if (featured === '1' || featured === 'true') conditions.push('p.featured = 1')
  if (merchant) {
    conditions.push('p.merchant_id = ?')
    params.push(Number(merchant))
  }
  const orderMap = {
    recommend: 'p.featured DESC, p.sales DESC',
    sales: 'p.sales DESC',
    newest: 'p.id DESC',
    priceAsc: 'p.price ASC',
    priceDesc: 'p.price DESC',
    rating: 'p.rating DESC, p.sales DESC'
  }
  const order = orderMap[sort] || orderMap.recommend
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(60, Math.max(1, Number(req.query.pageSize) || 20))
  const where = `WHERE ${conditions.join(' AND ')}`
  const total = Number(db.prepare(`
    SELECT COUNT(*) AS count FROM products p
    JOIN merchants m ON m.id = p.merchant_id
    JOIN types t ON t.id = p.type_id
    ${where}
  `).get(...params).count)
  const items = productQuery(where, order, 'LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  res.json({ items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) })
})

app.get('/api/products/:id', (req, res) => {
  const product = getProduct(Number(req.params.id))
  if (!product) return res.status(404).json({ message: '商品不存在或已下架' })
  const reviews = db.prepare(`
    SELECT c.id, c.content, c.rating, c.created_at AS createdAt,
      u.nickname AS userNickname, u.avatar
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.product_id = ? ORDER BY c.id DESC LIMIT 30
  `).all(product.id).map((review) => ({ ...review, rating: Number(review.rating) }))
  const related = productQuery(
    'WHERE p.active = 1 AND p.type_id = ? AND p.id != ?',
    'p.featured DESC, p.sales DESC',
    'LIMIT 4',
    [product.typeId, product.id]
  )
  const merchant = db.prepare(`
    SELECT id, name, short_name AS shortName, description, rating, followers, color
    FROM merchants WHERE id = ?
  `).get(product.merchantId)
  res.json({
    product: {
      ...product,
      merchant: { ...merchant, rating: Number(merchant.rating), followers: Number(merchant.followers) }
    },
    reviews,
    related
  })
})

app.post('/api/auth/register', (req, res) => {
  const { username, password, nickname, phone = '' } = req.body
  const message = requireFields({ username, password, nickname }, ['username', 'password', 'nickname'])
  if (message) return res.status(400).json({ message })
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return res.status(400).json({ message: '用户名需为 3-20 位字母、数字或下划线' })
  if (String(password).length < 6) return res.status(400).json({ message: '密码至少需要 6 位' })
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
  if (existing) return res.status(409).json({ message: '该用户名已被注册' })
  const hash = bcrypt.hashSync(String(password), 10)
  const result = db.prepare('INSERT INTO users (username, password_hash, nickname, phone, role) VALUES (?, ?, ?, ?, ?)')
    .run(username, hash, String(nickname).trim(), String(phone).trim(), 'user')
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid))
  res.status(201).json({ token: signToken(user), user: publicUser(user) })
})

app.post('/api/auth/login', (req, res) => {
  const { account, password } = req.body
  if (!account || !password) return res.status(400).json({ message: '请输入用户名和密码' })
  const user = db.prepare('SELECT * FROM users WHERE username = ? OR phone = ?').get(String(account).trim(), String(account).trim())
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ message: '账号或密码不正确' })
  }
  res.json({ token: signToken(user), user: publicUser(user) })
})

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) })
})

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const nickname = String(req.body.nickname || req.user.nickname).trim()
  const phone = String(req.body.phone || '').trim()
  if (!nickname) return res.status(400).json({ message: '昵称不能为空' })
  db.prepare('UPDATE users SET nickname = ?, phone = ? WHERE id = ?').run(nickname, phone, req.user.id)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
  res.json({ user: publicUser(user) })
})

app.get('/api/cart', requireAuth, (req, res) => {
  res.json(getCart(req.user.id))
})

app.post('/api/cart', requireAuth, (req, res) => {
  const productId = Number(req.body.productId)
  const quantity = Math.max(1, Math.min(99, Number(req.body.quantity) || 1))
  const product = getProduct(productId)
  if (!product) return res.status(404).json({ message: '商品不存在' })
  if (product.stock < 1) return res.status(400).json({ message: '商品暂时缺货' })
  const existing = db.prepare('SELECT * FROM cart WHERE user_id = ? AND product_id = ?').get(req.user.id, productId)
  if (existing) {
    db.prepare('UPDATE cart SET quantity = ? WHERE id = ?').run(Math.min(product.stock, existing.quantity + quantity), existing.id)
  } else {
    db.prepare('INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)').run(req.user.id, productId, Math.min(product.stock, quantity))
  }
  res.status(201).json(getCart(req.user.id))
})

app.put('/api/cart/:id', requireAuth, (req, res) => {
  const item = db.prepare(`
    SELECT c.*, p.stock FROM cart c JOIN products p ON p.id = c.product_id
    WHERE c.id = ? AND c.user_id = ?
  `).get(Number(req.params.id), req.user.id)
  if (!item) return res.status(404).json({ message: '购物车商品不存在' })
  const quantity = Math.max(1, Math.min(Number(item.stock), Number(req.body.quantity) || 1))
  db.prepare('UPDATE cart SET quantity = ? WHERE id = ?').run(quantity, item.id)
  res.json(getCart(req.user.id))
})

app.delete('/api/cart/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM cart WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id)
  res.json(getCart(req.user.id))
})

app.get('/api/favorites', requireAuth, (req, res) => {
  const items = productQuery(
    'JOIN favorites f ON f.product_id = p.id WHERE f.user_id = ? AND p.active = 1',
    'f.id DESC',
    '',
    [req.user.id]
  )
  res.json({ items })
})

app.post('/api/favorites/:productId', requireAuth, (req, res) => {
  const productId = Number(req.params.productId)
  if (!getProduct(productId)) return res.status(404).json({ message: '商品不存在' })
  db.prepare('INSERT OR IGNORE INTO favorites (user_id, product_id) VALUES (?, ?)').run(req.user.id, productId)
  res.status(201).json({ favorited: true })
})

app.delete('/api/favorites/:productId', requireAuth, (req, res) => {
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND product_id = ?').run(req.user.id, Number(req.params.productId))
  res.json({ favorited: false })
})

app.get('/api/favorite-ids', requireAuth, (req, res) => {
  const ids = db.prepare('SELECT product_id AS productId FROM favorites WHERE user_id = ?').all(req.user.id).map((row) => row.productId)
  res.json({ ids })
})

function addressRows(userId) {
  return db.prepare(`
    SELECT id, name, phone, region, detail, is_default AS isDefault, created_at AS createdAt
    FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC
  `).all(userId).map((row) => ({ ...row, isDefault: Boolean(row.isDefault) }))
}

app.get('/api/addresses', requireAuth, (req, res) => {
  res.json({ items: addressRows(req.user.id) })
})

app.post('/api/addresses', requireAuth, (req, res) => {
  const { name, phone, region, detail, isDefault = false } = req.body
  const message = requireFields({ name, phone, region, detail }, ['name', 'phone', 'region', 'detail'])
  if (message) return res.status(400).json({ message })
  const count = Number(db.prepare('SELECT COUNT(*) AS count FROM addresses WHERE user_id = ?').get(req.user.id).count)
  const makeDefault = Boolean(isDefault) || count === 0
  if (makeDefault) db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id)
  db.prepare('INSERT INTO addresses (user_id, name, phone, region, detail, is_default) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, String(name).trim(), String(phone).trim(), String(region).trim(), String(detail).trim(), makeDefault ? 1 : 0)
  res.status(201).json({ items: addressRows(req.user.id) })
})

app.put('/api/addresses/:id', requireAuth, (req, res) => {
  const address = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.user.id)
  if (!address) return res.status(404).json({ message: '地址不存在' })
  const next = {
    name: String(req.body.name ?? address.name).trim(),
    phone: String(req.body.phone ?? address.phone).trim(),
    region: String(req.body.region ?? address.region).trim(),
    detail: String(req.body.detail ?? address.detail).trim(),
    isDefault: Boolean(req.body.isDefault)
  }
  if (next.isDefault) db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id)
  db.prepare('UPDATE addresses SET name = ?, phone = ?, region = ?, detail = ?, is_default = ? WHERE id = ?')
    .run(next.name, next.phone, next.region, next.detail, next.isDefault ? 1 : 0, address.id)
  res.json({ items: addressRows(req.user.id) })
})

app.delete('/api/addresses/:id', requireAuth, (req, res) => {
  const address = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.user.id)
  if (!address) return res.status(404).json({ message: '地址不存在' })
  db.prepare('DELETE FROM addresses WHERE id = ?').run(address.id)
  if (address.is_default) {
    const first = db.prepare('SELECT id FROM addresses WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(req.user.id)
    if (first) db.prepare('UPDATE addresses SET is_default = 1 WHERE id = ?').run(first.id)
  }
  res.json({ items: addressRows(req.user.id) })
})

app.post('/api/orders', requireAuth, (req, res) => {
  const { addressId, cartItemIds, directItems = [], remark = '' } = req.body
  const address = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(Number(addressId), req.user.id)
  if (!address) return res.status(400).json({ message: '请选择有效的收货地址' })

  const requested = []
  if (Array.isArray(cartItemIds) && cartItemIds.length) {
    const placeholders = cartItemIds.map(() => '?').join(',')
    const cartRows = db.prepare(`
      SELECT c.id AS cartId, c.product_id AS productId, c.quantity
      FROM cart c WHERE c.user_id = ? AND c.id IN (${placeholders})
    `).all(req.user.id, ...cartItemIds.map(Number))
    requested.push(...cartRows)
  }
  if (Array.isArray(directItems) && directItems.length) {
    requested.push(...directItems.map((item) => ({ productId: Number(item.productId), quantity: Math.max(1, Number(item.quantity) || 1), cartId: null })))
  }
  if (!requested.length) return res.status(400).json({ message: '请选择要购买的商品' })

  const merged = new Map()
  for (const item of requested) {
    const key = Number(item.productId)
    const current = merged.get(key)
    if (current) current.quantity += Number(item.quantity)
    else merged.set(key, { ...item, productId: key, quantity: Number(item.quantity) })
  }

  let subtotal = 0
  const lineItems = []
  for (const item of merged.values()) {
    const product = getProduct(item.productId)
    if (!product) return res.status(400).json({ message: '部分商品已下架' })
    if (product.stock < item.quantity) return res.status(400).json({ message: `${product.name} 库存不足` })
    subtotal += product.price * item.quantity
    lineItems.push({ ...item, product })
  }

  const discount = subtotal >= 29900 ? 2000 : 0
  const shippingFee = subtotal >= 9900 ? 0 : 800
  const total = subtotal + shippingFee - discount
  const orderNo = `CG${Date.now()}${Math.floor(100 + Math.random() * 900)}`
  let orderId

  db.exec('BEGIN IMMEDIATE')
  try {
    const result = db.prepare(`
      INSERT INTO orders
      (user_id, order_no, status, subtotal, shipping_fee, discount, total, address_name, address_phone, address_text, remark)
      VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.user.id, orderNo, subtotal, shippingFee, discount, total, address.name, address.phone, `${address.region} ${address.detail}`, String(remark).trim())
    orderId = Number(result.lastInsertRowid)
    const addItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, product_image, price, quantity)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    const updateStock = db.prepare('UPDATE products SET stock = stock - ?, sales = sales + ? WHERE id = ? AND stock >= ?')
    for (const item of lineItems) {
      const update = updateStock.run(item.quantity, item.quantity, item.product.id, item.quantity)
      if (!update.changes) throw new Error(`${item.product.name} 库存不足`)
      addItem.run(orderId, item.product.id, item.product.name, item.product.image, item.product.price, item.quantity)
    }
    const cartIds = lineItems.filter((item) => item.cartId).map((item) => item.cartId)
    if (cartIds.length) {
      const placeholders = cartIds.map(() => '?').join(',')
      db.prepare(`DELETE FROM cart WHERE user_id = ? AND id IN (${placeholders})`).run(req.user.id, ...cartIds)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    return res.status(400).json({ message: error.message || '订单创建失败' })
  }
  res.status(201).json({ order: getOrder(orderId, req.user.id) })
})

app.get('/api/orders', requireAuth, (req, res) => {
  res.json({ items: listOrders(req.user.id) })
})

app.patch('/api/orders/:id/pay', requireAuth, (req, res) => {
  const order = getOrder(Number(req.params.id), req.user.id)
  if (!order) return res.status(404).json({ message: '订单不存在' })
  if (order.status !== 'pending') return res.status(400).json({ message: '当前订单状态不可支付' })
  db.prepare("UPDATE orders SET status = 'paid', paid_at = datetime('now') WHERE id = ?").run(order.id)
  res.json({ order: getOrder(order.id, req.user.id) })
})

app.patch('/api/orders/:id/cancel', requireAuth, (req, res) => {
  const order = getOrder(Number(req.params.id), req.user.id)
  if (!order) return res.status(404).json({ message: '订单不存在' })
  if (!['pending', 'paid'].includes(order.status)) return res.status(400).json({ message: '当前订单状态不可取消' })
  db.exec('BEGIN IMMEDIATE')
  try {
    for (const item of order.items) {
      db.prepare('UPDATE products SET stock = stock + ?, sales = MAX(0, sales - ?) WHERE id = ?').run(item.quantity, item.quantity, item.productId)
    }
    db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(order.id)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    return res.status(400).json({ message: '取消失败，请稍后重试' })
  }
  res.json({ order: getOrder(order.id, req.user.id) })
})

app.patch('/api/orders/:id/complete', requireAuth, (req, res) => {
  const order = getOrder(Number(req.params.id), req.user.id)
  if (!order) return res.status(404).json({ message: '订单不存在' })
  if (order.status !== 'shipped') return res.status(400).json({ message: '只有已发货订单可以确认收货' })
  db.prepare("UPDATE orders SET status = 'completed', completed_at = datetime('now') WHERE id = ?").run(order.id)
  res.json({ order: getOrder(order.id, req.user.id) })
})

app.post('/api/products/:id/comments', requireAuth, (req, res) => {
  const productId = Number(req.params.id)
  const content = String(req.body.content || '').trim()
  const rating = Math.max(1, Math.min(5, Number(req.body.rating) || 5))
  if (!content) return res.status(400).json({ message: '请填写评价内容' })
  const product = getProduct(productId)
  if (!product) return res.status(404).json({ message: '商品不存在' })
  const purchased = db.prepare(`
    SELECT o.id FROM orders o JOIN order_items oi ON oi.order_id = o.id
    WHERE o.user_id = ? AND oi.product_id = ? AND o.status IN ('paid', 'shipped', 'completed')
    ORDER BY o.id DESC LIMIT 1
  `).get(req.user.id, productId)
  if (!purchased) return res.status(403).json({ message: '购买并付款后才可以评价该商品' })
  const duplicate = db.prepare('SELECT id FROM comments WHERE user_id = ? AND product_id = ?').get(req.user.id, productId)
  if (duplicate) return res.status(409).json({ message: '你已经评价过这件商品啦' })
  const result = db.prepare('INSERT INTO comments (product_id, user_id, order_id, content, rating) VALUES (?, ?, ?, ?, ?)')
    .run(productId, req.user.id, purchased.id, content, rating)
  const comment = db.prepare(`
    SELECT c.id, c.content, c.rating, c.created_at AS createdAt, u.nickname AS userNickname
    FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?
  `).get(Number(result.lastInsertRowid))
  res.status(201).json({ comment })
})

app.get('/api/recommendations', (req, res) => {
  if (!req.user) {
    return res.json({ items: productQuery('WHERE p.active = 1', 'p.sales DESC, p.rating DESC', 'LIMIT 8') })
  }
  const interactions = db.prepare(`
    SELECT p.type_id AS typeId, COUNT(*) AS score FROM (
      SELECT product_id FROM favorites WHERE user_id = ?
      UNION ALL SELECT product_id FROM cart WHERE user_id = ?
      UNION ALL SELECT oi.product_id FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.user_id = ? AND o.status != 'cancelled'
    ) x JOIN products p ON p.id = x.product_id GROUP BY p.type_id
  `).all(req.user.id, req.user.id, req.user.id)
  const interacted = db.prepare(`
    SELECT product_id AS id FROM favorites WHERE user_id = ?
    UNION SELECT product_id FROM cart WHERE user_id = ?
    UNION SELECT oi.product_id FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.user_id = ?
  `).all(req.user.id, req.user.id, req.user.id).map((row) => row.id)
  const typeIds = interactions.map((row) => row.typeId)
  const exclude = interacted.length ? `AND p.id NOT IN (${interacted.map(() => '?').join(',')})` : ''
  const typeClause = typeIds.length ? `AND p.type_id IN (${typeIds.map(() => '?').join(',')})` : ''
  const matchParams = [...typeIds, ...interacted]
  let items = productQuery(`WHERE p.active = 1 ${typeClause} ${exclude}`, 'p.sales DESC, p.rating DESC', 'LIMIT 8', matchParams)
  if (items.length < 8) {
    const existing = new Set(items.map((item) => item.id))
    const fallback = productQuery('WHERE p.active = 1', 'p.sales DESC, p.rating DESC', 'LIMIT 16')
      .filter((item) => !existing.has(item.id) && !interacted.includes(item.id))
    items = [...items, ...fallback].slice(0, 8)
  }
  res.json({ items })
})

app.get('/api/merchants/:id', (req, res) => {
  const merchant = db.prepare(`
    SELECT id, name, short_name AS shortName, description, rating, followers, color
    FROM merchants WHERE id = ?
  `).get(Number(req.params.id))
  if (!merchant) return res.status(404).json({ message: '店铺不存在' })
  const items = productQuery('WHERE p.merchant_id = ? AND p.active = 1', 'p.featured DESC, p.sales DESC', '', [merchant.id])
  res.json({ merchant: { ...merchant, rating: Number(merchant.rating) }, items })
})

app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const stats = {
    revenue: Number(db.prepare("SELECT COALESCE(SUM(total), 0) AS value FROM orders WHERE status IN ('paid','shipped','completed')").get().value),
    orders: Number(db.prepare('SELECT COUNT(*) AS value FROM orders').get().value),
    users: Number(db.prepare("SELECT COUNT(*) AS value FROM users WHERE role = 'user'").get().value),
    products: Number(db.prepare('SELECT COUNT(*) AS value FROM products WHERE active = 1').get().value),
    todayOrders: Number(db.prepare("SELECT COUNT(*) AS value FROM orders WHERE date(created_at) = date('now')").get().value)
  }
  const recentOrders = listOrders(null).slice(0, 6)
  const lowStock = productQuery('WHERE p.active = 1 AND p.stock < 80', 'p.stock ASC', 'LIMIT 5')
  res.json({ stats, recentOrders, lowStock })
})

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const items = productQuery('WHERE 1 = 1', 'p.id DESC', '')
  res.json({ items })
})

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const body = req.body
  const message = requireFields(body, ['name', 'price', 'stock', 'merchantId', 'typeId'])
  if (message) return res.status(400).json({ message })
  const image = String(body.image || '/images/products/headphones.jpg')
  const result = db.prepare(`
    INSERT INTO products
    (merchant_id, type_id, name, subtitle, description, price, original_price, stock, sales, rating, image, images, tag, featured, specs)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
  `).run(
    Number(body.merchantId), Number(body.typeId), String(body.name).trim(),
    String(body.subtitle || '').trim(), String(body.description || '').trim(),
    Number(body.price), Number(body.originalPrice || body.price), Number(body.stock),
    Number(body.rating || 5), image, JSON.stringify([image]), String(body.tag || '').trim(),
    body.featured ? 1 : 0, JSON.stringify(body.specs || [])
  )
  res.status(201).json({ product: getProduct(Number(result.lastInsertRowid), true) })
})

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const current = getProduct(Number(req.params.id), true)
  if (!current) return res.status(404).json({ message: '商品不存在' })
  const body = req.body
  const image = String(body.image || current.image)
  db.prepare(`
    UPDATE products SET merchant_id = ?, type_id = ?, name = ?, subtitle = ?, description = ?,
      price = ?, original_price = ?, stock = ?, rating = ?, image = ?, images = ?,
      tag = ?, featured = ?, active = ?, specs = ? WHERE id = ?
  `).run(
    Number(body.merchantId ?? current.merchantId), Number(body.typeId ?? current.typeId),
    String(body.name ?? current.name).trim(), String(body.subtitle ?? current.subtitle),
    String(body.description ?? current.description), Number(body.price ?? current.price),
    Number(body.originalPrice ?? current.originalPrice), Number(body.stock ?? current.stock),
    Number(body.rating ?? current.rating), image, JSON.stringify([image]),
    String(body.tag ?? current.tag), body.featured ? 1 : 0,
    body.active === false ? 0 : 1, JSON.stringify(body.specs ?? current.specs), current.id
  )
  res.json({ product: getProduct(current.id, true) })
})

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const result = db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(Number(req.params.id))
  if (!result.changes) return res.status(404).json({ message: '商品不存在' })
  res.json({ ok: true })
})

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  res.json({ items: listOrders(null) })
})

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const status = String(req.body.status)
  if (!['pending', 'paid', 'shipped', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: '无效的订单状态' })
  }
  const order = getOrder(Number(req.params.id), null)
  if (!order) return res.status(404).json({ message: '订单不存在' })
  if (order.status === 'cancelled' && status !== 'cancelled') return res.status(400).json({ message: '已取消订单不可恢复' })
  const timeField = status === 'paid' ? 'paid_at' : status === 'shipped' ? 'shipped_at' : status === 'completed' ? 'completed_at' : null
  if (timeField) db.prepare(`UPDATE orders SET status = ?, ${timeField} = COALESCE(${timeField}, datetime('now')) WHERE id = ?`).run(status, order.id)
  else db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, order.id)
  res.json({ order: getOrder(order.id, null) })
})

app.get('/api/admin/brands', requireAdmin, (_req, res) => {
  res.json({ items: listBrandRows({ includeInactive: true }) })
})

app.post('/api/admin/brands', requireAdmin, (req, res) => {
  const body = req.body || {}
  const missing = requireFields(body, ['name', 'letter'])
  if (missing) return res.status(400).json({ message: missing })
  const duplicate = db.prepare('SELECT id FROM brands WHERE name = ?').get(String(body.name).trim())
  if (duplicate) return res.status(409).json({ message: '品牌名称已存在' })
  const result = db.prepare('INSERT INTO brands (name, image, letter, seq, active) VALUES (?, ?, ?, ?, ?)')
    .run(String(body.name).trim(), String(body.image || '').trim(), String(body.letter).trim().toUpperCase().slice(0, 1), Number(body.seq || 100), body.active === false ? 0 : 1)
  res.status(201).json({ brand: getBrand(Number(result.lastInsertRowid), true) })
})

app.put('/api/admin/brands/:id', requireAdmin, (req, res) => {
  const current = getBrand(req.params.id, true)
  if (!current) return res.status(404).json({ message: '品牌不存在' })
  const body = req.body || {}
  const duplicate = db.prepare('SELECT id FROM brands WHERE name = ? AND id <> ?').get(String(body.name ?? current.name).trim(), current.id)
  if (duplicate) return res.status(409).json({ message: '品牌名称已存在' })
  db.prepare('UPDATE brands SET name = ?, image = ?, letter = ?, seq = ?, active = ? WHERE id = ?')
    .run(String(body.name ?? current.name).trim(), String(body.image ?? current.image).trim(), String(body.letter ?? current.letter).trim().toUpperCase().slice(0, 1), Number(body.seq ?? current.seq), body.active === false ? 0 : 1, current.id)
  res.json({ brand: getBrand(current.id, true) })
})

app.delete('/api/admin/brands/:id', requireAdmin, (req, res) => {
  const result = db.prepare('DELETE FROM brands WHERE id = ?').run(Number(req.params.id))
  if (!result.changes) return res.status(404).json({ message: '品牌不存在' })
  res.json({ ok: true })
})

app.get('/api/admin/options', requireAdmin, (_req, res) => {
  const merchants = db.prepare('SELECT id, name, short_name AS shortName FROM merchants ORDER BY id').all()
  const types = db.prepare('SELECT id, name, slug FROM types ORDER BY id').all()
  res.json({ merchants, types })
})

app.use('/api', (_req, res) => {
  res.status(404).json({ message: '接口不存在' })
})

const distDir = path.resolve(process.cwd(), 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')))
}

app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(500).json({ message: '服务器开小差了，请稍后再试' })
})

export default app


