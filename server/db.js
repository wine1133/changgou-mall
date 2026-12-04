import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'

const rootDir = process.cwd()
const configuredPath = process.env.DB_PATH?.trim()
const defaultDir = process.env.VERCEL ? '/tmp' : path.join(rootDir, 'data')
const dbPath = configuredPath || path.join(defaultDir, 'changgou-mall.db')

fs.mkdirSync(path.dirname(dbPath), { recursive: true })

export const db = new DatabaseSync(dbPath)
db.exec('PRAGMA foreign_keys = ON;')
if (!process.env.VERCEL) db.exec('PRAGMA journal_mode = WAL;')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    nickname TEXT NOT NULL,
    phone TEXT DEFAULT '',
    avatar TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS merchants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    description TEXT DEFAULT '',
    rating REAL NOT NULL DEFAULT 5,
    followers INTEGER NOT NULL DEFAULT 0,
    color TEXT NOT NULL DEFAULT '#ff4b2b'
  );

  CREATE TABLE IF NOT EXISTS types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    icon TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#ff4b2b'
  );

  CREATE TABLE IF NOT EXISTS brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    image TEXT NOT NULL DEFAULT '',
    letter TEXT NOT NULL,
    seq INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merchant_id INTEGER NOT NULL,
    type_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    description TEXT DEFAULT '',
    price INTEGER NOT NULL,
    original_price INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    sales INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 5,
    image TEXT NOT NULL,
    images TEXT NOT NULL DEFAULT '[]',
    tag TEXT DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    specs TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (merchant_id) REFERENCES merchants(id),
    FOREIGN KEY (type_id) REFERENCES types(id)
  );

  CREATE TABLE IF NOT EXISTS cart (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS addresses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    region TEXT NOT NULL,
    detail TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    order_no TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    subtotal INTEGER NOT NULL,
    shipping_fee INTEGER NOT NULL DEFAULT 0,
    discount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    address_name TEXT NOT NULL,
    address_phone TEXT NOT NULL,
    address_text TEXT NOT NULL,
    remark TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at TEXT,
    shipped_at TEXT,
    completed_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    product_image TEXT NOT NULL,
    price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    order_id INTEGER,
    content TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_products_type ON products(type_id);
  CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured);
  CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_cart_user ON cart(user_id);
  CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
`)

const productSeed = [
  { merchant: 2, type: 1, name: '云感 Pro 降噪头戴耳机', subtitle: '40dB 深度降噪 · 60 小时续航', price: 89900, original: 129900, stock: 186, sales: 2380, rating: 4.9, image: 'headphones', tag: '年度爆款', featured: 1, specs: ['蓝牙 5.4 稳定连接', '40mm 动圈单元', '自适应主动降噪', '快充 10 分钟听 5 小时'] },
  { merchant: 2, type: 1, name: '星曜轻薄智能手机', subtitle: '1 亿像素影像 · 120Hz 高刷屏', price: 399900, original: 459900, stock: 96, sales: 1652, rating: 4.8, image: 'phone', tag: '新品首发', featured: 1, specs: ['12GB + 256GB', '6.67 英寸 OLED 屏幕', '5000mAh 长续航', '支持 80W 闪充'] },
  { merchant: 1, type: 4, name: '复古厚底休闲运动鞋', subtitle: '轻量回弹 · 全天舒适不累脚', price: 39900, original: 59900, stock: 235, sales: 3215, rating: 4.8, image: 'shoes', tag: '限时直降', featured: 1, specs: ['头层牛皮拼接鞋面', '高弹缓震中底', '防滑耐磨橡胶底', '多色可选'] },
  { merchant: 1, type: 3, name: '意式半自动咖啡机', subtitle: '20Bar 萃取 · 在家喝到精品咖啡', price: 129900, original: 179900, stock: 64, sales: 896, rating: 4.9, image: 'coffee', tag: '生活美学', featured: 1, specs: ['20Bar 高压萃取', '蒸汽奶泡系统', '1.5L 可拆水箱', '不锈钢机身'] },
  { merchant: 4, type: 7, name: '城市通勤轻量双肩包', subtitle: '防泼水面料 · 15.6 英寸电脑仓', price: 29900, original: 49900, stock: 127, sales: 1286, rating: 4.7, image: 'backpack', tag: '通勤推荐', featured: 0, specs: ['防泼水尼龙面料', '独立电脑保护仓', '人体工学减压背板', '可套拉杆箱'] },
  { merchant: 2, type: 1, name: '极简轻盈智能手表', subtitle: '全天候健康监测 · 14 天续航', price: 79900, original: 109900, stock: 154, sales: 1875, rating: 4.8, image: 'watch', tag: '智能生活', featured: 1, specs: ['1.43 英寸 AMOLED', '心率与血氧监测', '100+ 运动模式', '5ATM 防水'] },
  { merchant: 3, type: 5, name: '植萃修护精华水', subtitle: '舒缓补水 · 敏感肌安心用', price: 21900, original: 32900, stock: 342, sales: 4621, rating: 4.9, image: 'skincare', tag: '口碑好物', featured: 1, specs: ['积雪草精粹', '透明质酸钠', '无酒精配方', '150ml'] },
  { merchant: 4, type: 8, name: '北欧原木休闲单椅', subtitle: '白蜡木框架 · 久坐依旧松弛', price: 89900, original: 129900, stock: 43, sales: 516, rating: 4.7, image: 'chair', tag: '设计师款', featured: 1, specs: ['北美白蜡木', '高回弹海绵', '亲肤棉麻面料', '整装发货'] },
  { merchant: 2, type: 2, name: '4K 超清智能投影仪', subtitle: '自动对焦 · 客厅秒变私人影院', price: 249900, original: 299900, stock: 72, sales: 742, rating: 4.8, image: 'projector', tag: '影音升级', featured: 1, specs: ['4K 物理分辨率', '2200 ANSI 流明', '自动梯形校正', '杜比音效'] },
  { merchant: 3, type: 5, name: '声波净澈电动牙刷', subtitle: '五档净齿 · 90 天超长续航', price: 19900, original: 29900, stock: 285, sales: 3068, rating: 4.7, image: 'toothbrush', tag: '个护精选', featured: 0, specs: ['每分钟 38000 次振动', '5 种清洁模式', 'IPX8 全身防水', '附赠 2 支刷头'] },
  { merchant: 1, type: 6, name: '每日坚果轻享礼盒', subtitle: '7 种坚果果干 · 独立锁鲜装', price: 8900, original: 12900, stock: 480, sales: 5260, rating: 4.8, image: 'nuts', tag: '囤货必备', featured: 0, specs: ['30 袋独立包装', '0 添加蔗糖', '充氮锁鲜', '每日一袋'] },
  { merchant: 1, type: 4, name: '纯棉宽松基础 T 恤', subtitle: '260g 重磅棉 · 挺括不透', price: 7900, original: 12900, stock: 390, sales: 6802, rating: 4.6, image: 'tshirt', tag: '百搭基础款', featured: 0, specs: ['100% 新疆长绒棉', '260g 重磅面料', '落肩宽松版型', '4 色可选'] },
  { merchant: 2, type: 2, name: '14 英寸高性能轻薄本', subtitle: '2.8K 高色域屏 · 全天续航', price: 499900, original: 599900, stock: 58, sales: 638, rating: 4.8, image: 'laptop', tag: '办公优选', featured: 0, specs: ['16GB + 1TB SSD', '2.8K 120Hz 屏幕', '1.32kg 轻至随行', '雷电 4 接口'] },
  { merchant: 2, type: 1, name: '微单旅行相机套装', subtitle: '2420 万像素 · 轻装记录远方', price: 459900, original: 529900, stock: 37, sales: 421, rating: 4.9, image: 'camera', tag: '旅行影像', featured: 0, specs: ['2420 万像素全画幅', '4K 60P 视频', '5 轴防抖', '含 28-70mm 镜头'] },
  { merchant: 4, type: 8, name: '氛围感蘑菇台灯', subtitle: '三档调光 · 温柔照亮每个夜晚', price: 15900, original: 23900, stock: 210, sales: 1723, rating: 4.7, image: 'lamp', tag: '氛围好物', featured: 0, specs: ['无级调光', 'Ra95 高显色', '触控开关', 'Type-C 供电'] },
  { merchant: 3, type: 5, name: '木质调淡香水 50ml', subtitle: '雪松与琥珀 · 清冷又有温度', price: 49900, original: 69900, stock: 88, sales: 932, rating: 4.8, image: 'perfume', tag: '气味收藏', featured: 0, specs: ['前调：佛手柑', '中调：雪松', '后调：琥珀', '留香约 8 小时'] },
  { merchant: 1, type: 3, name: '智能空气炸锅 5L', subtitle: '少油更酥脆 · 一键解锁百道菜', price: 29900, original: 39900, stock: 166, sales: 2117, rating: 4.7, image: 'airfryer', tag: '厨房神器', featured: 0, specs: ['5L 大容量', '360° 热风循环', '可视窗口', '8 大智能菜单'] },
  { merchant: 2, type: 2, name: '三模机械键盘', subtitle: 'Gasket 结构 · 办公游戏两相宜', price: 39900, original: 52900, stock: 194, sales: 1105, rating: 4.8, image: 'keyboard', tag: '桌面美学', featured: 0, specs: ['蓝牙 / 2.4G / 有线', 'Gasket 软弹结构', '全键热插拔', 'PBT 键帽'] },
  { merchant: 4, type: 7, name: '天然橡胶防滑瑜伽垫', subtitle: '加厚缓冲 · 陪你完成每一次伸展', price: 10900, original: 16900, stock: 320, sales: 2764, rating: 4.7, image: 'yoga', tag: '运动焕新', featured: 0, specs: ['5mm 舒适厚度', '天然橡胶底面', '双面防滑纹理', '附赠收纳绑带'] },
  { merchant: 4, type: 4, name: '轻暖羊毛混纺围巾', subtitle: '柔软亲肤 · 秋冬氛围感加分', price: 16900, original: 25900, stock: 146, sales: 1388, rating: 4.8, image: 'scarf', tag: '秋冬上新', featured: 0, specs: ['70% 羊毛混纺', '细腻亲肤不扎', '180 × 35cm', '礼盒包装'] }
]

const reviewSeed = [
  [1, '小满', 5, '降噪效果很惊喜，地铁通勤几乎听不到噪音，戴一上午也不夹耳朵。'],
  [1, '阿柚', 4, '音质和做工都超出预期，包装也很有质感，续航确实耐用。'],
  [2, 'Lynn', 5, '拍照色彩很自然，屏幕看着舒服，日常使用完全不卡。'],
  [3, '小满', 5, '鞋子比想象中轻，尺码标准，搭牛仔裤很好看。'],
  [4, '阿柚', 4, '出咖啡油脂很漂亮，周末在家做一杯很有仪式感。'],
  [7, 'Lynn', 5, '换季用很舒服，不黏腻，第二天皮肤状态很稳定。'],
  [9, '小满', 4, '自动校正很方便，晚上投白墙效果也很清晰。'],
  [12, '阿柚', 5, '面料厚实有型，洗过一次也没有变形。']
]

function seedDatabase() {
  const count = db.prepare('SELECT COUNT(*) AS count FROM products').get().count
  if (count > 0) return

  const hash = bcrypt.hashSync('demo123', 10)
  const adminHash = bcrypt.hashSync('admin123', 10)
  db.exec('BEGIN IMMEDIATE')
  try {
    const addUser = db.prepare('INSERT INTO users (username, password_hash, nickname, phone, avatar, role) VALUES (?, ?, ?, ?, ?, ?)')
    addUser.run('demo', hash, '兔南畅购体验官', '13800138000', '', 'user')
    addUser.run('admin', adminHash, '兔南畅购管理员', '13900139000', '', 'admin')
    addUser.run('xiaoman', hash, '小满', '', '', 'user')
    addUser.run('ayou', hash, '阿柚', '', '', 'user')
    addUser.run('lynn', hash, 'Lynn', '', '', 'user')

    const addMerchant = db.prepare('INSERT INTO merchants (name, short_name, description, rating, followers, color) VALUES (?, ?, ?, ?, ?, ?)')
    addMerchant.run('兔南畅购自营旗舰店', '兔南畅购自营', '官方严选，正品保障。从生活细节出发，为用户挑选兼具品质与设计感的好物。', 4.9, 2860000, '#ff4b2b')
    addMerchant.run('极客数码旗舰店', '极客数码', '专注前沿科技与智能生活，提供专业数码产品与贴心售后服务。', 4.9, 1830000, '#2368e8')
    addMerchant.run('花漾个护旗舰店', '花漾个护', '以温和配方呵护每一寸肌肤，让日常护理成为轻松愉悦的仪式。', 4.8, 960000, '#e6538d')
    addMerchant.run('栖居生活馆', '栖居生活', '发现家居、穿搭与运动中的松弛感，让理想生活触手可及。', 4.8, 1250000, '#2f8f6b')

    const addType = db.prepare('INSERT INTO types (name, slug, description, icon, color) VALUES (?, ?, ?, ?, ?)')
    const types = [
      ['手机数码', 'digital', '前沿科技，智享生活', 'Smartphone', '#eef4ff'],
      ['电脑办公', 'computer', '高效装备，灵感随行', 'Laptop', '#edf8f4'],
      ['家用电器', 'appliance', '聪明家电，轻松日常', 'CookingPot', '#fff3e8'],
      ['服饰鞋包', 'fashion', '自在穿搭，表达自我', 'Shirt', '#fff0f3'],
      ['美妆个护', 'beauty', '温柔呵护，焕发光采', 'Sparkles', '#fdf1fa'],
      ['食品生鲜', 'food', '新鲜滋味，认真生活', 'Apple', '#fff6e8'],
      ['运动户外', 'sports', '去野去动，拥抱活力', 'Dumbbell', '#eef8ff'],
      ['家居家装', 'home', '理想居所，从心布置', 'Armchair', '#f3f1ff']
    ]
    types.forEach((type) => addType.run(...type))

    const addBrand = db.prepare('INSERT INTO brands (name, image, letter, seq) VALUES (?, ?, ?, ?)')
    ;[
      ['兔南畅购严选', '/brands/changgou.svg', 'T', 10],
      ['极客数码', '/brands/geek.svg', 'G', 20],
      ['花漾个护', '/brands/flora.svg', 'H', 30],
      ['栖居生活', '/brands/dwell.svg', 'Q', 40],
      ['光年科技', '/brands/lightyear.svg', 'L', 50],
      ['山岚食品', '/brands/mountain.svg', 'S', 60],
      ['轻野运动', '/brands/wild.svg', 'Y', 70],
      ['日常研究所', '/brands/daily.svg', 'R', 80]
    ].forEach((brand) => addBrand.run(...brand))

    const addProduct = db.prepare(`
      INSERT INTO products
      (merchant_id, type_id, name, subtitle, description, price, original_price, stock, sales, rating, image, images, tag, featured, specs)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    productSeed.forEach((product) => {
      const image = `/images/products/${product.image}.jpg`
      const description = `${product.name}，为日常带来恰到好处的品质升级。${product.subtitle}。兔南畅购商城严选正品，支持 7 天无理由退换，并由品牌官方提供完整售后服务。`
      addProduct.run(product.merchant, product.type, product.name, product.subtitle, description, product.price, product.original, product.stock, product.sales, product.rating, image, JSON.stringify([image]), product.tag, product.featured, JSON.stringify(product.specs))
    })

    const addAddress = db.prepare('INSERT INTO addresses (user_id, name, phone, region, detail, is_default) VALUES (?, ?, ?, ?, ?, 1)')
    addAddress.run(1, '兔南畅购体验官', '13800138000', '上海市 浦东新区', '世纪大道 100 号 兔南畅购公寓 8 栋 1201 室')

    const addCart = db.prepare('INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)')
    addCart.run(1, 7, 1)
    addCart.run(1, 15, 2)

    const addFavorite = db.prepare('INSERT INTO favorites (user_id, product_id) VALUES (?, ?)')
    ;[1, 3, 6, 9].forEach((id) => addFavorite.run(1, id))

    const addOrder = db.prepare(`
      INSERT INTO orders
      (user_id, order_no, status, subtotal, shipping_fee, discount, total, address_name, address_phone, address_text, created_at, paid_at, shipped_at, completed_at)
      VALUES (?, ?, 'completed', ?, 0, 2000, ?, ?, ?, ?, datetime('now', '-12 days'), datetime('now', '-12 days'), datetime('now', '-10 days'), datetime('now', '-7 days'))
    `)
    const orderResult = addOrder.run(1, 'MX20240518000188', 89900, 87900, '兔南畅购体验官', '13800138000', '上海市 浦东新区 世纪大道 100 号 兔南畅购公寓 8 栋 1201 室')
    const orderId = Number(orderResult.lastInsertRowid)
    db.prepare('INSERT INTO order_items (order_id, product_id, product_name, product_image, price, quantity) VALUES (?, ?, ?, ?, ?, ?)')
      .run(orderId, 1, productSeed[0].name, '/images/products/headphones.jpg', 89900, 1)

    const addComment = db.prepare('INSERT INTO comments (product_id, user_id, order_id, content, rating, created_at) VALUES (?, ?, ?, ?, ?, datetime(\'now\', ?))')
    reviewSeed.forEach(([productId, nickname, rating, content], index) => {
      const user = db.prepare('SELECT id FROM users WHERE nickname = ?').get(nickname)
      addComment.run(productId, user.id, null, content, rating, `-${index + 2} days`)
    })
    addComment.run(1, 1, orderId, '用了一周才来评价，通勤和办公都很合适，兔南畅购自营发货也很快。', 5, '-6 days')

    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

seedDatabase()

export { dbPath }

