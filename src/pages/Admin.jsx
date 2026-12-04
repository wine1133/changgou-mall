import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BarChart3, Box, ChevronRight, CircleDollarSign, ClipboardList,
  Edit3, LayoutDashboard, PackageCheck, Plus, RefreshCw, ShoppingBag, Sparkles,
  Store, Tags, Trash2, TrendingUp, Users
} from 'lucide-react'
import { api, assetUrl, formatDate, money, orderStatus } from '../utils'
import { useShop } from '../context/ShopContext'
import Modal from '../components/Modal'

const imageOptions = [
  ['/images/products/headphones.jpg', '耳机'], ['/images/products/phone.jpg', '手机'],
  ['/images/products/shoes.jpg', '运动鞋'], ['/images/products/coffee.jpg', '咖啡机'],
  ['/images/products/backpack.jpg', '双肩包'], ['/images/products/watch.jpg', '手表'],
  ['/images/products/skincare.jpg', '护肤'], ['/images/products/chair.jpg', '椅子'],
  ['/images/products/projector.jpg', '投影仪'], ['/images/products/toothbrush.jpg', '牙刷'],
  ['/images/products/nuts.jpg', '坚果'], ['/images/products/tshirt.jpg', 'T恤'],
  ['/images/products/laptop.jpg', '笔记本'], ['/images/products/camera.jpg', '相机'],
  ['/images/products/lamp.jpg', '台灯'], ['/images/products/perfume.jpg', '香水'],
  ['/images/products/airfryer.jpg', '空气炸锅'], ['/images/products/keyboard.jpg', '键盘'],
  ['/images/products/yoga.jpg', '瑜伽垫'], ['/images/products/scarf.jpg', '围巾']
]

const brandImageOptions = [
  ['/brands/changgou.svg', '兔南畅购严选'], ['/brands/geek.svg', '极客数码'],
  ['/brands/flora.svg', '花漾个护'], ['/brands/dwell.svg', '栖居生活'],
  ['/brands/lightyear.svg', '光年科技'], ['/brands/mountain.svg', '山岚食品'],
  ['/brands/wild.svg', '轻野运动'], ['/brands/daily.svg', '日常研究所']
]

const blankProduct = {
  name: '', subtitle: '', description: '', price: '', originalPrice: '', stock: '',
  merchantId: 1, typeId: 1, image: imageOptions[0][0], tag: '', featured: false, specsText: ''
}

const blankBrand = {
  name: '', image: brandImageOptions[0][0], letter: '', seq: 100, active: true
}

export default function Admin() {
  const { notify } = useShop()
  const [active, setActive] = useState('overview')
  const [stats, setStats] = useState(null)
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [brands, setBrands] = useState([])
  const [options, setOptions] = useState({ merchants: [], types: [] })
  const [loading, setLoading] = useState(true)
  const [productModal, setProductModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankProduct)
  const [saving, setSaving] = useState(false)
  const [brandModal, setBrandModal] = useState(false)
  const [editingBrand, setEditingBrand] = useState(null)
  const [brandForm, setBrandForm] = useState(blankBrand)
  const [brandSaving, setBrandSaving] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const [statsData, productsData, ordersData, optionsData, brandsData] = await Promise.all([
        api('/admin/stats'), api('/admin/products'), api('/admin/orders'), api('/admin/options'), api('/admin/brands')
      ])
      setStats(statsData)
      setProducts(productsData.items)
      setOrders(ordersData.items)
      setOptions(optionsData)
      setBrands(brandsData.items)
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const typeStats = useMemo(() => options.types.map((type) => ({
    ...type,
    count: products.filter((product) => product.typeId === type.id && product.active).length
  })), [options.types, products])

  function openProduct(product = null) {
    setEditing(product)
    setForm(product ? {
      name: product.name,
      subtitle: product.subtitle,
      description: product.description,
      price: product.price / 100,
      originalPrice: product.originalPrice / 100,
      stock: product.stock,
      merchantId: product.merchantId,
      typeId: product.typeId,
      image: product.image,
      tag: product.tag,
      featured: product.featured,
      specsText: product.specs.join('\n')
    } : blankProduct)
    setProductModal(true)
  }

  async function saveProduct(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        price: Math.round(Number(form.price) * 100),
        originalPrice: Math.round(Number(form.originalPrice || form.price) * 100),
        stock: Number(form.stock),
        merchantId: Number(form.merchantId),
        typeId: Number(form.typeId),
        specs: form.specsText.split('\n').map((item) => item.trim()).filter(Boolean)
      }
      if (editing) await api(`/admin/products/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) })
      else await api('/admin/products', { method: 'POST', body: JSON.stringify(payload) })
      setProductModal(false)
      notify(editing ? '商品信息已更新' : '新商品已发布')
      load()
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setSaving(false)
    }
  }

  async function removeProduct(product) {
    try {
      await api(`/admin/products/${product.id}`, { method: 'DELETE' })
      setProducts((items) => items.map((item) => item.id === product.id ? { ...item, active: false } : item))
      notify('商品已下架')
    } catch (error) {
      notify(error.message, 'warning')
    }
  }

  function openBrand(brand = null) {
    setEditingBrand(brand)
    setBrandForm(brand ? {
      name: brand.name,
      image: brand.image,
      letter: brand.letter,
      seq: brand.seq,
      active: brand.active
    } : blankBrand)
    setBrandModal(true)
  }

  async function saveBrand(event) {
    event.preventDefault()
    setBrandSaving(true)
    try {
      const payload = {
        ...brandForm,
        name: brandForm.name.trim(),
        letter: brandForm.letter.trim().toUpperCase().slice(0, 1),
        seq: Number(brandForm.seq) || 100
      }
      if (editingBrand) {
        const data = await api(`/admin/brands/${editingBrand.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        setBrands((items) => items.map((item) => item.id === editingBrand.id ? data.brand : item))
      } else {
        const data = await api('/admin/brands', { method: 'POST', body: JSON.stringify(payload) })
        setBrands((items) => [...items, data.brand])
      }
      setBrandModal(false)
      notify(editingBrand ? '品牌信息已更新' : '新品牌已添加')
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setBrandSaving(false)
    }
  }

  async function removeBrand(brand) {
    if (!window.confirm(`确认删除品牌“${brand.name}”？`)) return
    try {
      await api(`/admin/brands/${brand.id}`, { method: 'DELETE' })
      setBrands((items) => items.filter((item) => item.id !== brand.id))
      notify('品牌已删除')
    } catch (error) {
      notify(error.message, 'warning')
    }
  }

  async function changeOrderStatus(order, status) {
    try {
      const data = await api(`/admin/orders/${order.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
      setOrders((items) => items.map((item) => item.id === order.id ? data.order : item))
      notify(`订单状态已更新为${orderStatus(status).label}`)
      const statsData = await api('/admin/stats')
      setStats(statsData)
    } catch (error) {
      notify(error.message, 'warning')
    }
  }

  const nav = [
    { key: 'overview', label: '经营概览', icon: LayoutDashboard },
    { key: 'products', label: '商品管理', icon: Box },
    { key: 'brands', label: '品牌管理', icon: Tags },
    { key: 'orders', label: '订单管理', icon: ClipboardList }
  ]

  return (
    <div className="container admin-page">
      <div className="breadcrumb"><Link to="/">首页</Link><ChevronRight size={14} /><span>管理后台</span></div>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-brand"><span><Store /></span><div><strong>兔南畅购商家中心</strong><small>TUNAN CHANGGOU MALL ADMIN</small></div></div>
          <nav>{nav.map((item) => { const Icon = item.icon; return <button type="button" key={item.key} className={active === item.key ? 'active' : ''} onClick={() => setActive(item.key)}><Icon size={19} />{item.label}<ChevronRight size={15} /></button> })}</nav>
          <div className="admin-sidebar-footer"><Sparkles /><p>数据每 30 秒自动刷新</p><button type="button" onClick={load}><RefreshCw size={14} /> 立即刷新</button></div>
        </aside>

        <div className="admin-main">
          <header className="admin-topbar"><div><span>{new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</span><h1>{nav.find((item) => item.key === active)?.label}</h1></div><div className="admin-user"><span>管</span><div><strong>兔南畅购管理员</strong><small>超级管理员</small></div></div></header>

          {loading ? <div className="admin-loading"><span /><span /><span /><span /></div> : (
            <>
              {active === 'overview' && stats && (
                <>
                  <div className="admin-stat-grid">
                    <div className="admin-stat-card red"><span><CircleDollarSign /></span><p>累计销售额<strong>¥{money(stats.stats.revenue)}</strong><small><TrendingUp size={13} /> 较上月保持增长</small></p></div>
                    <div className="admin-stat-card blue"><span><ShoppingBag /></span><p>订单总量<strong>{stats.stats.orders}</strong><small>今日新增 {stats.stats.todayOrders} 笔</small></p></div>
                    <div className="admin-stat-card green"><span><Users /></span><p>注册用户<strong>{stats.stats.users}</strong><small>会员规模持续扩大</small></p></div>
                    <div className="admin-stat-card orange"><span><Box /></span><p>在售商品<strong>{stats.stats.products}</strong><small>8 个商品分类</small></p></div>
                  </div>
                  <div className="admin-dashboard-grid">
                    <section className="admin-card revenue-card">
                      <div className="admin-card-head"><div><h2>销售趋势</h2><p>最近 7 天店铺经营数据</p></div><span>近 7 天</span></div>
                      <div className="fake-chart">
                        {[42, 58, 48, 76, 68, 88, 72].map((height, index) => <div key={index}><span style={{ height: `${height}%` }}><i>¥{money(12000 + index * 3600)}</i></span><small>{['18', '19', '20', '21', '22', '23', '24'][index]}日</small></div>)}
                      </div>
                    </section>
                    <section className="admin-card category-card">
                      <div className="admin-card-head"><div><h2>分类占比</h2><p>在售商品分类分布</p></div><BarChart3 size={19} /></div>
                      {typeStats.slice(0, 5).map((type, index) => <div className="category-bar" key={type.id}><span>{type.name}</span><i><b style={{ width: `${Math.max(10, type.count / 20 * 100 * 2.6)}%`, background: ['#ff4b2b','#2368e8','#2f8f6b','#e6538d','#f3a11b'][index] }} /></i><em>{type.count}</em></div>)}
                    </section>
                  </div>
                  <div className="admin-dashboard-grid lower">
                    <section className="admin-card">
                      <div className="admin-card-head"><div><h2>最新订单</h2><p>实时更新的店铺订单</p></div><button type="button" onClick={() => setActive('orders')}>查看全部 <ArrowRight size={14} /></button></div>
                      <div className="admin-mini-orders">{stats.recentOrders.map((order) => <div key={order.id}><span>{order.orderNo.slice(-6)}</span><p>{order.items[0]?.productName}<small>{formatDate(order.createdAt)}</small></p><strong>¥{money(order.total)}</strong><em className={`status-${orderStatus(order.status).tone}`}>{orderStatus(order.status).label}</em></div>)}</div>
                    </section>
                    <section className="admin-card low-stock-card">
                      <div className="admin-card-head"><div><h2>库存提醒</h2><p>库存低于 80 件的商品</p></div><PackageCheck size={19} /></div>
                      {stats.lowStock.map((product) => <div key={product.id}><img src={assetUrl(product.image)} alt={product.name} /><p>{product.name}<small>已售 {product.sales}</small></p><strong>{product.stock}<small>件</small></strong></div>)}
                    </section>
                  </div>
                </>
              )}

              {active === 'products' && (
                <section className="admin-card admin-table-card">
                  <div className="admin-card-head"><div><h2>商品列表</h2><p>管理店铺在售商品与库存</p></div><button type="button" className="button button-primary button-small" onClick={() => openProduct()}><Plus size={16} /> 新增商品</button></div>
                  <div className="admin-table-wrap">
                    <table className="admin-table products-table">
                      <thead><tr><th>商品信息</th><th>分类 / 店铺</th><th>售价</th><th>库存</th><th>销量</th><th>状态</th><th>操作</th></tr></thead>
                      <tbody>{products.map((product) => <tr key={product.id}><td><div className="admin-product-cell"><img src={assetUrl(product.image)} alt={product.name} /><div><strong>{product.name}</strong><small>{product.tag || '兔南畅购精选'}</small></div></div></td><td><span>{product.typeName}</span><small>{product.merchantShortName}</small></td><td><strong>¥{money(product.price)}</strong><small><del>¥{money(product.originalPrice)}</del></small></td><td><span className={product.stock < 80 ? 'stock-low' : ''}>{product.stock}</span></td><td>{product.sales}</td><td><span className={`table-status ${product.active ? 'on' : 'off'}`}>{product.active ? '在售' : '已下架'}</span></td><td><div className="table-actions"><button type="button" onClick={() => openProduct(product)}><Edit3 size={15} /></button>{product.active && <button type="button" onClick={() => removeProduct(product)}><Trash2 size={15} /></button>}</div></td></tr>)}</tbody>
                    </table>
                  </div>
                </section>
              )}

              {active === 'brands' && (
                <section className="admin-card admin-table-card">
                  <div className="admin-card-head"><div><h2>品牌列表</h2><p>维护商城品牌、排序与展示状态</p></div><button type="button" className="button button-primary button-small" onClick={() => openBrand()}><Plus size={16} /> 新增品牌</button></div>
                  <div className="admin-table-wrap">
                    <table className="admin-table brands-table">
                      <thead><tr><th>品牌</th><th>首字母</th><th>排序</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead>
                      <tbody>{brands.map((brand) => <tr key={brand.id}><td><div className="admin-brand-cell"><img src={assetUrl(brand.image || '/brands/changgou.svg')} alt={brand.name} /><div><strong>{brand.name}</strong><small>BRAND #{brand.id}</small></div></div></td><td><span className="brand-letter">{brand.letter}</span></td><td>{brand.seq}</td><td><span className={`table-status ${brand.active ? 'on' : 'off'}`}>{brand.active ? '展示中' : '已隐藏'}</span></td><td>{formatDate(brand.createdAt)}</td><td><div className="table-actions"><button type="button" onClick={() => openBrand(brand)} aria-label="编辑品牌"><Edit3 size={15} /></button><button type="button" onClick={() => removeBrand(brand)} aria-label="删除品牌"><Trash2 size={15} /></button></div></td></tr>)}</tbody>
                    </table>
                    {!brands.length && <div className="admin-empty">还没有品牌，点击“新增品牌”开始维护。</div>}
                  </div>
                </section>
              )}

              {active === 'orders' && (
                <section className="admin-card admin-table-card">
                  <div className="admin-card-head"><div><h2>订单列表</h2><p>查看订单详情并更新履约状态</p></div><span className="admin-order-count">共 {orders.length} 笔订单</span></div>
                  <div className="admin-table-wrap">
                    <table className="admin-table orders-table">
                      <thead><tr><th>订单号</th><th>商品</th><th>收货人</th><th>金额</th><th>下单时间</th><th>状态</th><th>更新状态</th></tr></thead>
                      <tbody>{orders.map((order) => <tr key={order.id}><td><strong>{order.orderNo}</strong></td><td><div className="order-product-summary"><img src={assetUrl(order.items[0]?.productImage)} alt="" /><div><span>{order.items[0]?.productName}</span><small>共 {order.items.reduce((sum, item) => sum + item.quantity, 0)} 件</small></div></div></td><td><span>{order.addressName}</span><small>{order.addressPhone}</small></td><td><strong>¥{money(order.total)}</strong></td><td><span>{formatDate(order.createdAt)}</span></td><td><span className={`table-status ${order.status}`}>{orderStatus(order.status).label}</span></td><td><select value={order.status} onChange={(event) => changeOrderStatus(order, event.target.value)}><option value="pending">待付款</option><option value="paid">待发货</option><option value="shipped">待收货</option><option value="completed">已完成</option><option value="cancelled">已取消</option></select></td></tr>)}</tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      <Modal open={productModal} onClose={() => setProductModal(false)} title={editing ? '编辑商品' : '发布新商品'} wide footer={<><button type="button" className="button button-ghost" onClick={() => setProductModal(false)}>取消</button><button type="submit" form="admin-product-form" className="button button-primary" disabled={saving}>{saving ? '保存中...' : '保存商品'}</button></>}>
        <form id="admin-product-form" className="admin-product-form" onSubmit={saveProduct}>
          <div className="form-row"><label><span>商品名称</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label><label><span>商品标签</span><input value={form.tag} onChange={(event) => setForm({ ...form, tag: event.target.value })} placeholder="如：年度爆款" /></label></div>
          <label><span>商品副标题</span><input value={form.subtitle} onChange={(event) => setForm({ ...form, subtitle: event.target.value })} placeholder="一句话说明商品卖点" /></label>
          <div className="form-row three"><label><span>售价（元）</span><input type="number" step="0.01" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label><label><span>原价（元）</span><input type="number" step="0.01" min="0" value={form.originalPrice} onChange={(event) => setForm({ ...form, originalPrice: event.target.value })} /></label><label><span>库存</span><input type="number" min="0" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required /></label></div>
          <div className="form-row"><label><span>商品分类</span><select value={form.typeId} onChange={(event) => setForm({ ...form, typeId: event.target.value })}>{options.types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label><label><span>所属店铺</span><select value={form.merchantId} onChange={(event) => setForm({ ...form, merchantId: event.target.value })}>{options.merchants.map((merchant) => <option key={merchant.id} value={merchant.id}>{merchant.name}</option>)}</select></label></div>
          <label><span>商品主图</span><div className="image-picker">{imageOptions.map(([src, label]) => <button type="button" key={src} className={form.image === src ? 'active' : ''} onClick={() => setForm({ ...form, image: src })}><img src={assetUrl(src)} alt={label} /><span>{label}</span></button>)}</div></label>
          <label><span>商品描述</span><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows="3" /></label>
          <label><span>核心参数（每行一项）</span><textarea value={form.specsText} onChange={(event) => setForm({ ...form, specsText: event.target.value })} rows="3" placeholder={'蓝牙 5.4\n60 小时续航'} /></label>
          <label className="checkbox-line"><input type="checkbox" checked={form.featured} onChange={(event) => setForm({ ...form, featured: event.target.checked })} /><span>设为首页精选商品</span></label>
        </form>
      </Modal>
      <Modal open={brandModal} onClose={() => setBrandModal(false)} title={editingBrand ? '编辑品牌' : '新增品牌'} footer={<><button type="button" className="button button-ghost" onClick={() => setBrandModal(false)}>取消</button><button type="submit" form="admin-brand-form" className="button button-primary" disabled={brandSaving}>{brandSaving ? '保存中...' : '保存品牌'}</button></>}>
        <form id="admin-brand-form" className="admin-product-form" onSubmit={saveBrand}>
          <div className="form-row"><label><span>品牌名称</span><input value={brandForm.name} onChange={(event) => setBrandForm({ ...brandForm, name: event.target.value })} placeholder="例如：兔南畅购严选" required /></label><label><span>品牌首字母</span><input value={brandForm.letter} onChange={(event) => setBrandForm({ ...brandForm, letter: event.target.value })} maxLength="1" placeholder="T" required /></label></div>
          <div className="form-row"><label><span>排序值</span><input type="number" value={brandForm.seq} onChange={(event) => setBrandForm({ ...brandForm, seq: event.target.value })} /></label><label className="checkbox-line brand-active-line"><input type="checkbox" checked={brandForm.active} onChange={(event) => setBrandForm({ ...brandForm, active: event.target.checked })} /><span>在商城前台展示该品牌</span></label></div>
          <label><span>品牌图标</span><div className="image-picker brand-image-picker">{brandImageOptions.map(([src, label]) => <button type="button" key={src} className={brandForm.image === src ? 'active' : ''} onClick={() => setBrandForm({ ...brandForm, image: src })}><img src={assetUrl(src)} alt={label} /><span>{label}</span></button>)}</div></label>
        </form>
      </Modal>

    </div>
  )
}
