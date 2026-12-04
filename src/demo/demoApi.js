import seed from './seed.json'

const DB_KEY = 'changgou_demo_db_v1'

const demoUsers = [
  { id: 1, username: 'demo', password: 'demo123', nickname: '兔南畅购体验官', phone: '13800138000', avatar: '', role: 'user', createdAt: '2026-12-01 09:00:00' },
  { id: 2, username: 'admin', password: 'admin123', nickname: '兔南畅购管理员', phone: '13900139000', avatar: '', role: 'admin', createdAt: '2026-12-01 09:00:00' }
]

const defaultComments = [
  { id: 1, productId: 1, userId: 3, userNickname: '小满', avatar: '', rating: 5, content: '降噪效果很惊喜，地铁通勤几乎听不到噪音，戴一上午也不夹耳朵。', createdAt: '2026-11-28 18:20:00' },
  { id: 2, productId: 1, userId: 4, userNickname: '阿柚', avatar: '', rating: 4, content: '音质和做工都超出预期，包装也很有质感，续航确实耐用。', createdAt: '2026-11-26 12:10:00' },
  { id: 3, productId: 3, userId: 3, userNickname: '小满', avatar: '', rating: 5, content: '鞋子比想象中轻，尺码标准，搭牛仔裤很好看。', createdAt: '2026-11-22 15:30:00' },
  { id: 4, productId: 7, userId: 4, userNickname: 'Lynn', avatar: '', rating: 5, content: '换季用很舒服，不黏腻，第二天皮肤状态很稳定。', createdAt: '2026-11-20 10:05:00' }
]

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function nowText() {
  const date = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function initialState() {
  return {
    users: clone(demoUsers),
    products: clone(seed.products),
    brands: clone(seed.brands),
    categories: clone(seed.categories),
    merchants: clone(seed.merchants),
    types: clone(seed.types),
    cart: [],
    favorites: [],
    addresses: [{ id: 1, userId: 1, name: '兔南畅购体验官', phone: '13800138000', region: '上海市 浦东新区', detail: '世纪大道 100 号 兔南畅购公寓 8 栋 1201 室', isDefault: true, createdAt: '2026-12-01 09:10:00' }],
    orders: [],
    comments: clone(defaultComments)
  }
}

function loadDb() {
  try {
    const saved = localStorage.getItem(DB_KEY)
    if (saved) return JSON.parse(saved)
  } catch {
    // Ignore malformed demo state and start clean.
  }
  const state = initialState()
  localStorage.setItem(DB_KEY, JSON.stringify(state))
  return state
}

let db = loadDb()

function saveDb() {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

function fail(message, status = 400) {
  const error = new Error(message)
  error.status = status
  throw error
}

function publicUser(user) {
  if (!user) return null
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    phone: user.phone,
    avatar: user.avatar || '',
    role: user.role,
    createdAt: user.createdAt
  }
}

function tokenFor(user) {
  return `demo-token-${user.id}`
}

function userFromHeaders(headers = {}) {
  const raw = headers.Authorization || headers.authorization || ''
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : ''
  const id = Number(token.replace('demo-token-', ''))
  return db.users.find((user) => user.id === id) || null
}

function requireUser(headers) {
  const user = userFromHeaders(headers)
  if (!user) fail('请先登录后再操作', 401)
  return user
}

function requireAdmin(headers) {
  const user = requireUser(headers)
  if (user.role !== 'admin') fail('没有管理员权限', 403)
  return user
}

function nextId(rows) {
  return rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1
}

function productWithMeta(product) {
  if (!product) return null
  const type = db.types.find((item) => item.id === product.typeId) || {}
  const merchant = db.merchants.find((item) => item.id === product.merchantId) || {}
  return {
    ...product,
    images: Array.isArray(product.images) ? product.images : [product.image],
    specs: Array.isArray(product.specs) ? product.specs : [],
    typeName: product.typeName || type.name || '',
    typeSlug: product.typeSlug || type.slug || '',
    typeIcon: product.typeIcon || '',
    merchantName: product.merchantName || merchant.name || '',
    merchantShortName: product.merchantShortName || merchant.shortName || merchant.name || '',
    merchantRating: Number(product.merchantRating || merchant.rating || 5),
    merchantColor: product.merchantColor || merchant.color || '#ff4b2b'
  }
}

function getProduct(id, includeInactive = false) {
  const product = db.products.find((item) => item.id === Number(id) && (includeInactive || item.active))
  return productWithMeta(product)
}

function productList() {
  return db.products.filter((item) => item.active).map(productWithMeta)
}

function getCart(userId) {
  const items = db.cart.filter((item) => item.userId === userId).map((item) => {
    const product = getProduct(item.productId)
    if (!product) return null
    return {
      id: item.id,
      quantity: item.quantity,
      createdAt: item.createdAt,
      productId: product.id,
      name: product.name,
      subtitle: product.subtitle,
      price: product.price,
      originalPrice: product.originalPrice,
      stock: product.stock,
      image: product.image,
      tag: product.tag,
      merchantName: product.merchantName,
      lineTotal: product.price * item.quantity
    }
  }).filter(Boolean)
  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0)
  }
}

function getOrder(id) {
  const order = db.orders.find((item) => item.id === Number(id))
  return order ? clone(order) : null
}

function listOrders(userId) {
  return db.orders
    .filter((order) => !userId || order.userId === userId)
    .slice()
    .sort((a, b) => b.id - a.id)
    .map(clone)
}

function addressList(userId) {
  return db.addresses.filter((item) => item.userId === userId)
}

function parsePath(path) {
  const [pathname, query = ''] = path.split('?')
  return { pathname, query: new URLSearchParams(query) }
}

function filterProducts(params) {
  let items = productList()
  const category = params.get('category')
  const q = (params.get('q') || '').trim().toLowerCase()
  const featured = params.get('featured')
  const merchant = params.get('merchant')
  const sort = params.get('sort') || 'recommend'
  if (category) items = items.filter((item) => item.typeSlug === category)
  if (q) items = items.filter((item) => [item.name, item.subtitle, item.tag, item.merchantName].some((value) => String(value || '').toLowerCase().includes(q)))
  if (featured === '1' || featured === 'true') items = items.filter((item) => item.featured)
  if (merchant) items = items.filter((item) => item.merchantId === Number(merchant))
  const sorters = {
    sales: (a, b) => b.sales - a.sales,
    newest: (a, b) => b.id - a.id,
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating || b.sales - a.sales,
    recommend: (a, b) => Number(b.featured) - Number(a.featured) || b.sales - a.sales
  }
  items.sort(sorters[sort] || sorters.recommend)
  const page = Math.max(1, Number(params.get('page')) || 1)
  const pageSize = Math.min(60, Math.max(1, Number(params.get('pageSize')) || 20))
  const total = items.length
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

function legacyResult(flag, code, message, data) {
  return { flag, code, message, data }
}

function brandList(includeInactive = false, keyword = '', letter = '') {
  return db.brands
    .filter((brand) => (includeInactive || brand.active))
    .filter((brand) => !keyword || brand.name.includes(keyword) || brand.letter.includes(keyword.toUpperCase()))
    .filter((brand) => !letter || brand.letter === letter.toUpperCase())
    .slice()
    .sort((a, b) => Number(a.seq) - Number(b.seq) || a.id - b.id)
    .map(clone)
}

export async function demoApi(path, options = {}, headers = {}) {
  const { pathname, query } = parsePath(path)
  const method = (options.method || 'GET').toUpperCase()
  const body = options.body ? JSON.parse(options.body) : {}
  await new Promise((resolve) => setTimeout(resolve, 60))

  if (pathname === '/health') return { ok: true, service: 'changgou-mall-demo', time: new Date().toISOString() }
  if (pathname === '/categories' && method === 'GET') {
    return { items: db.categories.map((category) => ({ ...category, productCount: db.products.filter((product) => product.active && product.typeId === category.id).length })) }
  }
  if (pathname === '/brands' && method === 'GET') {
    return { items: brandList(false, query.get('keyword') || query.get('q') || '', query.get('letter') || '') }
  }
  if (pathname.startsWith('/brands/') && method === 'GET') {
    const brand = brandList(true).find((item) => item.id === Number(pathname.split('/').pop()))
    if (!brand) fail('品牌不存在', 404)
    return { brand }
  }
  if (pathname === '/brand' && method === 'GET') {
    return legacyResult(true, 20000, '查询成功', brandList(false, query.get('keyword') || query.get('name') || '', query.get('letter') || ''))
  }
  if (pathname === '/brand/search' && method === 'POST') {
    return legacyResult(true, 20000, '查询成功', brandList(false, body.keyword || body.name || '', body.letter || ''))
  }
  if (pathname.startsWith('/brand/search/') && method === 'POST') {
    const [, , , page = '1', size = '10'] = pathname.split('/')
    const items = brandList(false, body.keyword || body.name || '', body.letter || '')
    const safePage = Math.max(1, Number(page) || 1)
    const safeSize = Math.max(1, Number(size) || 10)
    return legacyResult(true, 20000, '查询成功', { total: items.length, pageNum: safePage, pageSize: safeSize, pages: Math.ceil(items.length / safeSize), list: items.slice((safePage - 1) * safeSize, safePage * safeSize) })
  }
  if (pathname === '/products' && method === 'GET') return filterProducts(query)
  if (pathname.startsWith('/products/') && method === 'GET' && !pathname.endsWith('/comments')) {
    const id = Number(pathname.split('/').pop())
    const product = getProduct(id)
    if (!product) fail('商品不存在或已下架', 404)
    const merchant = db.merchants.find((item) => item.id === product.merchantId) || {}
    return {
      product: { ...product, merchant: { ...merchant, rating: Number(merchant.rating || 5), followers: Number(merchant.followers || 0) } },
      reviews: db.comments.filter((review) => review.productId === id).slice().reverse(),
      related: productList().filter((item) => item.typeId === product.typeId && item.id !== product.id).slice(0, 4)
    }
  }
  if (pathname === '/auth/login' && method === 'POST') {
    const user = db.users.find((item) => (item.username === body.account || item.phone === body.account) && item.password === body.password)
    if (!user) fail('账号或密码不正确', 401)
    return { token: tokenFor(user), user: publicUser(user) }
  }
  if (pathname === '/auth/register' && method === 'POST') {
    if (!body.username || !body.password || !body.nickname) fail('请填写用户名、密码和昵称')
    if (db.users.some((item) => item.username === body.username)) fail('该用户名已被注册', 409)
    const user = { id: nextId(db.users), username: body.username, password: body.password, nickname: body.nickname, phone: body.phone || '', avatar: '', role: 'user', createdAt: nowText() }
    db.users.push(user)
    saveDb()
    return { token: tokenFor(user), user: publicUser(user) }
  }
  if (pathname === '/auth/me' && method === 'GET') return { user: publicUser(requireUser(headers)) }
  if (pathname === '/auth/profile' && method === 'PUT') {
    const user = requireUser(headers)
    user.nickname = String(body.nickname || user.nickname).trim()
    user.phone = String(body.phone || '').trim()
    saveDb()
    return { user: publicUser(user) }
  }
  if (pathname === '/cart' && method === 'GET') return getCart(requireUser(headers).id)
  if (pathname === '/cart' && method === 'POST') {
    const user = requireUser(headers)
    const product = getProduct(body.productId)
    if (!product) fail('商品不存在', 404)
    if (product.stock < 1) fail('商品暂时缺货')
    const quantity = Math.max(1, Math.min(99, Number(body.quantity) || 1))
    const existing = db.cart.find((item) => item.userId === user.id && item.productId === product.id)
    if (existing) existing.quantity = Math.min(product.stock, existing.quantity + quantity)
    else db.cart.push({ id: nextId(db.cart), userId: user.id, productId: product.id, quantity: Math.min(product.stock, quantity), createdAt: nowText() })
    saveDb()
    return getCart(user.id)
  }
  if (pathname.startsWith('/cart/') && method === 'PUT') {
    const user = requireUser(headers)
    const item = db.cart.find((row) => row.id === Number(pathname.split('/').pop()) && row.userId === user.id)
    if (!item) fail('购物车商品不存在', 404)
    const product = getProduct(item.productId)
    item.quantity = Math.max(1, Math.min(product.stock, Number(body.quantity) || 1))
    saveDb()
    return getCart(user.id)
  }
  if (pathname.startsWith('/cart/') && method === 'DELETE') {
    const user = requireUser(headers)
    db.cart = db.cart.filter((row) => !(row.id === Number(pathname.split('/').pop()) && row.userId === user.id))
    saveDb()
    return getCart(user.id)
  }
  if (pathname === '/favorites' && method === 'GET') {
    const user = requireUser(headers)
    const ids = db.favorites.filter((item) => item.userId === user.id).map((item) => item.productId)
    return { items: productList().filter((product) => ids.includes(product.id)) }
  }
  if (pathname === '/favorite-ids' && method === 'GET') {
    const user = requireUser(headers)
    return { ids: db.favorites.filter((item) => item.userId === user.id).map((item) => item.productId) }
  }
  if (pathname.startsWith('/favorites/')) {
    const user = requireUser(headers)
    const productId = Number(pathname.split('/').pop())
    if (method === 'POST') {
      if (!db.favorites.some((item) => item.userId === user.id && item.productId === productId)) db.favorites.push({ id: nextId(db.favorites), userId: user.id, productId })
      saveDb()
      return { favorited: true }
    }
    if (method === 'DELETE') {
      db.favorites = db.favorites.filter((item) => !(item.userId === user.id && item.productId === productId))
      saveDb()
      return { favorited: false }
    }
  }
  if (pathname === '/addresses' && method === 'GET') return { items: addressList(requireUser(headers).id) }
  if (pathname === '/addresses' && method === 'POST') {
    const user = requireUser(headers)
    const list = addressList(user.id)
    const isDefault = Boolean(body.isDefault) || list.length === 0
    if (isDefault) list.forEach((item) => { item.isDefault = false })
    db.addresses.push({ id: nextId(db.addresses), userId: user.id, name: body.name, phone: body.phone, region: body.region, detail: body.detail, isDefault, createdAt: nowText() })
    saveDb()
    return { items: addressList(user.id) }
  }
  if (pathname.startsWith('/addresses/') && method === 'PUT') {
    const user = requireUser(headers)
    const address = db.addresses.find((item) => item.id === Number(pathname.split('/').pop()) && item.userId === user.id)
    if (!address) fail('地址不存在', 404)
    if (body.isDefault) addressList(user.id).forEach((item) => { item.isDefault = false })
    Object.assign(address, { name: body.name ?? address.name, phone: body.phone ?? address.phone, region: body.region ?? address.region, detail: body.detail ?? address.detail, isDefault: Boolean(body.isDefault) })
    saveDb()
    return { items: addressList(user.id) }
  }
  if (pathname.startsWith('/addresses/') && method === 'DELETE') {
    const user = requireUser(headers)
    db.addresses = db.addresses.filter((item) => !(item.id === Number(pathname.split('/').pop()) && item.userId === user.id))
    if (!addressList(user.id).some((item) => item.isDefault) && addressList(user.id)[0]) addressList(user.id)[0].isDefault = true
    saveDb()
    return { items: addressList(user.id) }
  }
  if (pathname === '/orders' && method === 'POST') {
    const user = requireUser(headers)
    const address = db.addresses.find((item) => item.id === Number(body.addressId) && item.userId === user.id)
    if (!address) fail('请选择有效的收货地址')
    const requested = []
    for (const id of body.cartItemIds || []) {
      const item = db.cart.find((row) => row.id === Number(id) && row.userId === user.id)
      if (item) requested.push({ ...item, cartId: item.id })
    }
    for (const item of body.directItems || []) requested.push({ productId: Number(item.productId), quantity: Math.max(1, Number(item.quantity) || 1), cartId: null })
    if (!requested.length) fail('请选择要购买的商品')
    const merged = new Map()
    requested.forEach((item) => {
      const current = merged.get(item.productId)
      if (current) current.quantity += item.quantity
      else merged.set(item.productId, { ...item })
    })
    let subtotal = 0
    const items = []
    for (const item of merged.values()) {
      const product = getProduct(item.productId)
      if (!product || product.stock < item.quantity) fail('部分商品库存不足')
      subtotal += product.price * item.quantity
      items.push({ id: nextId(db.orders) * 1000 + items.length, productId: product.id, productName: product.name, productImage: product.image, price: product.price, quantity: item.quantity })
      product.stock -= item.quantity
      product.sales += item.quantity
    }
    const discount = subtotal >= 29900 ? 2000 : 0
    const shippingFee = subtotal >= 9900 ? 0 : 800
    const order = {
      id: nextId(db.orders), userId: user.id, orderNo: `CG${Date.now()}${Math.floor(100 + Math.random() * 900)}`, status: 'pending',
      subtotal, shippingFee, discount, total: subtotal + shippingFee - discount,
      addressName: address.name, addressPhone: address.phone, addressText: `${address.region} ${address.detail}`,
      remark: body.remark || '', createdAt: nowText(), paidAt: null, shippedAt: null, completedAt: null, items: clone(items)
    }
    const cartIds = requested.filter((item) => item.cartId).map((item) => item.cartId)
    db.cart = db.cart.filter((item) => !cartIds.includes(item.id))
    db.orders.push(order)
    saveDb()
    return { order: clone(order) }
  }
  if (pathname === '/orders' && method === 'GET') return { items: listOrders(requireUser(headers).id) }
  if (/^\/orders\/\d+\/(pay|cancel|complete)$/.test(pathname) && method === 'PATCH') {
    const user = requireUser(headers)
    const [, , id, action] = pathname.split('/')
    const order = db.orders.find((item) => item.id === Number(id) && item.userId === user.id)
    if (!order) fail('订单不存在', 404)
    if (action === 'pay') {
      order.status = 'paid'
      order.paidAt = nowText()
    } else if (action === 'cancel') {
      if (!['pending', 'paid'].includes(order.status)) fail('当前订单状态不可取消')
      order.status = 'cancelled'
      for (const item of order.items) {
        const product = getProduct(item.productId, true)
        if (product) {
          product.stock += item.quantity
          product.sales = Math.max(0, product.sales - item.quantity)
        }
      }
    } else if (action === 'complete') {
      if (order.status !== 'shipped') fail('只有已发货订单可以确认收货')
      order.status = 'completed'
      order.completedAt = nowText()
    }
    saveDb()
    return { order: clone(order) }
  }
  if (pathname.match(/^\/products\/\d+\/comments$/) && method === 'POST') {
    const user = requireUser(headers)
    const productId = Number(pathname.split('/')[2])
    if (!getProduct(productId)) fail('商品不存在', 404)
    if (db.comments.some((item) => item.productId === productId && item.userId === user.id)) fail('你已经评价过这件商品啦', 409)
    const comment = { id: nextId(db.comments), productId, userId: user.id, userNickname: user.nickname, avatar: user.avatar || '', rating: Math.max(1, Math.min(5, Number(body.rating) || 5)), content: String(body.content || '').trim(), createdAt: nowText() }
    if (!comment.content) fail('请填写评价内容')
    db.comments.push(comment)
    saveDb()
    return { comment }
  }
  if (pathname === '/recommendations' && method === 'GET') {
    return { items: productList().slice().sort((a, b) => b.sales - a.sales || b.rating - a.rating).slice(0, 8) }
  }
  if (pathname.startsWith('/merchants/') && method === 'GET') {
    const merchant = db.merchants.find((item) => item.id === Number(pathname.split('/').pop()))
    if (!merchant) fail('店铺不存在', 404)
    return { merchant: { ...merchant, rating: Number(merchant.rating || 5) }, items: productList().filter((item) => item.merchantId === merchant.id) }
  }
  if (pathname === '/admin/stats' && method === 'GET') {
    requireAdmin(headers)
    const orders = listOrders(null)
    return {
      stats: {
        revenue: orders.filter((order) => ['paid', 'shipped', 'completed'].includes(order.status)).reduce((sum, order) => sum + Number(order.total), 0),
        orders: orders.length,
        users: db.users.filter((user) => user.role === 'user').length,
        products: db.products.filter((product) => product.active).length,
        todayOrders: orders.filter((order) => order.createdAt.startsWith(new Date().toISOString().slice(0, 10))).length
      },
      recentOrders: orders.slice(0, 6),
      lowStock: productList().filter((product) => product.stock < 80).sort((a, b) => a.stock - b.stock).slice(0, 5)
    }
  }
  if (pathname === '/admin/products' && method === 'GET') {
    requireAdmin(headers)
    return { items: db.products.map(productWithMeta).sort((a, b) => b.id - a.id) }
  }
  if (pathname === '/admin/products' && method === 'POST') {
    requireAdmin(headers)
    const product = {
      id: nextId(db.products), merchantId: Number(body.merchantId), typeId: Number(body.typeId), name: String(body.name || '').trim(),
      subtitle: body.subtitle || '', description: body.description || '', price: Number(body.price), originalPrice: Number(body.originalPrice || body.price),
      stock: Number(body.stock), sales: 0, rating: 5, image: body.image || '/images/products/headphones.jpg', images: [body.image || '/images/products/headphones.jpg'],
      tag: body.tag || '', featured: Boolean(body.featured), active: true, specs: body.specs || [], createdAt: nowText()
    }
    db.products.push(product)
    saveDb()
    return { product: productWithMeta(product) }
  }
  if (pathname.startsWith('/admin/products/') && method === 'PUT') {
    requireAdmin(headers)
    const product = db.products.find((item) => item.id === Number(pathname.split('/').pop()))
    if (!product) fail('商品不存在', 404)
    Object.assign(product, {
      merchantId: Number(body.merchantId ?? product.merchantId), typeId: Number(body.typeId ?? product.typeId),
      name: body.name ?? product.name, subtitle: body.subtitle ?? product.subtitle, description: body.description ?? product.description,
      price: Number(body.price ?? product.price), originalPrice: Number(body.originalPrice ?? product.originalPrice), stock: Number(body.stock ?? product.stock),
      rating: Number(body.rating ?? product.rating), image: body.image || product.image, images: [body.image || product.image],
      tag: body.tag ?? product.tag, featured: Boolean(body.featured), active: body.active !== false, specs: body.specs ?? product.specs
    })
    saveDb()
    return { product: productWithMeta(product) }
  }
  if (pathname.startsWith('/admin/products/') && method === 'DELETE') {
    requireAdmin(headers)
    const product = db.products.find((item) => item.id === Number(pathname.split('/').pop()))
    if (!product) fail('商品不存在', 404)
    product.active = false
    saveDb()
    return { ok: true }
  }
  if (pathname === '/admin/orders' && method === 'GET') {
    requireAdmin(headers)
    return { items: listOrders(null) }
  }
  if (pathname.match(/^\/admin\/orders\/\d+\/status$/) && method === 'PATCH') {
    requireAdmin(headers)
    const order = db.orders.find((item) => item.id === Number(pathname.split('/')[3]))
    if (!order) fail('订单不存在', 404)
    order.status = body.status
    if (body.status === 'paid') order.paidAt = nowText()
    if (body.status === 'shipped') order.shippedAt = nowText()
    if (body.status === 'completed') order.completedAt = nowText()
    saveDb()
    return { order: clone(order) }
  }
  if (pathname === '/admin/brands' && method === 'GET') {
    requireAdmin(headers)
    return { items: brandList(true) }
  }
  if (pathname === '/admin/brands' && method === 'POST') {
    requireAdmin(headers)
    if (!body.name || !body.letter) fail('请填写品牌名称和首字母')
    if (db.brands.some((brand) => brand.name === body.name.trim())) fail('品牌名称已存在', 409)
    const brand = { id: nextId(db.brands), name: body.name.trim(), image: body.image || '', letter: String(body.letter).trim().toUpperCase().slice(0, 1), seq: Number(body.seq) || 100, active: body.active !== false, createdAt: nowText() }
    db.brands.push(brand)
    saveDb()
    return { brand: clone(brand) }
  }
  if (pathname.startsWith('/admin/brands/') && method === 'PUT') {
    requireAdmin(headers)
    const brand = db.brands.find((item) => item.id === Number(pathname.split('/').pop()))
    if (!brand) fail('品牌不存在', 404)
    if (db.brands.some((item) => item.id !== brand.id && item.name === String(body.name ?? brand.name).trim())) fail('品牌名称已存在', 409)
    Object.assign(brand, { name: String(body.name ?? brand.name).trim(), image: body.image ?? brand.image, letter: String(body.letter ?? brand.letter).trim().toUpperCase().slice(0, 1), seq: Number(body.seq ?? brand.seq), active: body.active !== false })
    saveDb()
    return { brand: clone(brand) }
  }
  if (pathname.startsWith('/admin/brands/') && method === 'DELETE') {
    requireAdmin(headers)
    const id = Number(pathname.split('/').pop())
    if (!db.brands.some((item) => item.id === id)) fail('品牌不存在', 404)
    db.brands = db.brands.filter((item) => item.id !== id)
    saveDb()
    return { ok: true }
  }
  if (pathname === '/admin/options' && method === 'GET') {
    requireAdmin(headers)
    return { merchants: db.merchants.map(({ id, name, shortName }) => ({ id, name, shortName })), types: db.types.map(({ id, name, slug }) => ({ id, name, slug })) }
  }
  if (pathname === '/admin/brand' && ['POST', 'PUT', 'DELETE'].includes(method)) {
    requireAdmin(headers)
    return legacyResult(true, 20000, '操作成功', null)
  }
  fail(`演示接口不存在：${method} ${pathname}`, 404)
}

export function resetDemoData() {
  db = initialState()
  saveDb()
}
