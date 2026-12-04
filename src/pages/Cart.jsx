import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Check, ChevronRight, CircleCheck, MapPin, Minus, PackageCheck,
  Plus, ShieldCheck, Sparkles, Trash2, Truck
} from 'lucide-react'
import { api, assetUrl, money } from '../utils'
import { useShop } from '../context/ShopContext'
import EmptyState from '../components/EmptyState'

export default function Cart() {
  const { cart, setCart, refreshCart, notify } = useShop()
  const navigate = useNavigate()
  const [selected, setSelected] = useState(new Set())
  const [addresses, setAddresses] = useState([])
  const [addressId, setAddressId] = useState('')
  const [placing, setPlacing] = useState(false)
  const [remark, setRemark] = useState('')

  useEffect(() => {
    refreshCart()
    api('/addresses').then((data) => {
      setAddresses(data.items)
      setAddressId(String(data.items.find((item) => item.isDefault)?.id || data.items[0]?.id || ''))
    }).catch(() => {})
  }, [])

  useEffect(() => {
    setSelected((current) => {
      const validIds = new Set(cart.items.map((item) => item.id))
      const kept = new Set([...current].filter((id) => validIds.has(id)))
      if (!kept.size && cart.items.length) cart.items.forEach((item) => kept.add(item.id))
      return kept
    })
  }, [cart.items])

  const selectedItems = useMemo(() => cart.items.filter((item) => selected.has(item.id)), [cart.items, selected])
  const selectedCount = selectedItems.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const discount = subtotal >= 29900 ? 2000 : 0
  const shipping = subtotal >= 9900 ? 0 : 800
  const total = subtotal + shipping - discount
  const allSelected = cart.items.length > 0 && selectedItems.length === cart.items.length

  function toggleItem(id) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function changeQuantity(item, nextQuantity) {
    if (nextQuantity < 1 || nextQuantity > item.stock) return
    try {
      const data = await api(`/cart/${item.id}`, { method: 'PUT', body: JSON.stringify({ quantity: nextQuantity }) })
      setCart(data)
    } catch (error) {
      notify(error.message, 'warning')
    }
  }

  async function removeItem(id) {
    const data = await api(`/cart/${id}`, { method: 'DELETE' })
    setCart(data)
    notify('已从购物车移除')
  }

  async function checkout() {
    if (!selectedItems.length) return notify('请先选择商品', 'warning')
    if (!addressId) return notify('请先添加收货地址', 'warning')
    setPlacing(true)
    try {
      const data = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({ addressId: Number(addressId), cartItemIds: selectedItems.map((item) => item.id), remark })
      })
      await refreshCart()
      notify('订单创建成功，请完成支付')
      navigate(`/orders?created=${data.order.id}`)
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setPlacing(false)
    }
  }

  if (!cart.items.length) {
    return (
      <div className="container cart-page cart-empty-page">
        <div className="breadcrumb"><Link to="/">首页</Link><ChevronRight size={14} /><span>购物车</span></div>
        <EmptyState title="购物车还是空的" description="把心仪的好物装进来，离理想生活更近一步。" action="去挑选好物" to="/products" />
      </div>
    )
  }

  return (
    <div className="container cart-page">
      <div className="breadcrumb"><Link to="/">首页</Link><ChevronRight size={14} /><span>购物车</span></div>
      <div className="page-title-row">
        <div><span className="section-eyebrow">MY SHOPPING BAG</span><h1>购物车 <small>共 {cart.count} 件商品</small></h1></div>
        <span className="cart-safe"><ShieldCheck size={17} /> 安全结算 · 正品保障</span>
      </div>

      <div className="cart-layout">
        <div className="cart-main-card">
          <div className="cart-table-head">
            <label className="check-label"><input type="checkbox" checked={allSelected} onChange={(event) => setSelected(event.target.checked ? new Set(cart.items.map((item) => item.id)) : new Set())} /><span><Check size={12} /></span>全选</label>
            <span>商品信息</span><span>单价</span><span>数量</span><span>小计</span><span>操作</span>
          </div>
          <div className="cart-merchant">
            <div className="cart-merchant-head"><span className="merchant-mini-logo">畅</span><strong>兔南畅购精选</strong><span><Sparkles size={13} /> 满 99 元包邮</span><Link to="/products">进店逛逛 <ChevronRight size={13} /></Link></div>
            {cart.items.map((item) => {
              const checked = selected.has(item.id)
              return (
                <div className={`cart-row ${checked ? 'is-selected' : ''}`} key={item.id}>
                  <label className="check-label"><input type="checkbox" checked={checked} onChange={() => toggleItem(item.id)} /><span><Check size={12} /></span></label>
                  <div className="cart-product">
                    <Link to={`/product/${item.productId}`}><img src={assetUrl(item.image)} alt={item.name} /></Link>
                    <div><Link to={`/product/${item.productId}`}>{item.name}</Link><p>{item.subtitle}</p><span><i>{item.tag || '兔南畅购精选'}</i> 官方自营 · 7 天无理由</span></div>
                  </div>
                  <div className="cart-price"><strong>¥{money(item.price)}</strong><del>¥{money(item.originalPrice)}</del></div>
                  <div className="quantity-control cart-quantity"><button type="button" onClick={() => changeQuantity(item, item.quantity - 1)} disabled={item.quantity <= 1}><Minus size={14} /></button><b>{item.quantity}</b><button type="button" onClick={() => changeQuantity(item, item.quantity + 1)} disabled={item.quantity >= item.stock}><Plus size={14} /></button></div>
                  <div className="cart-line-total">¥{money(item.price * item.quantity)}</div>
                  <button type="button" className="remove-cart" onClick={() => removeItem(item.id)} aria-label="移除商品"><Trash2 size={17} /></button>
                </div>
              )
            })}
          </div>

          <div className="cart-benefits"><span><Truck /> 满 99 元包邮</span><span><PackageCheck /> 24 小时快速出库</span><span><CircleCheck /> 7 天无理由退换</span></div>
        </div>

        <aside className="checkout-card">
          <h2>订单结算</h2>
          <div className="checkout-address">
            <div className="checkout-address-head"><span><MapPin size={17} /> 收货地址</span><Link to="/profile?tab=addresses">管理地址 <ChevronRight size={13} /></Link></div>
            {addresses.length ? (
              <div className="address-options">
                {addresses.map((item) => (
                  <label key={item.id} className={String(item.id) === String(addressId) ? 'active' : ''}>
                    <input type="radio" name="address" checked={String(item.id) === String(addressId)} onChange={() => setAddressId(String(item.id))} />
                    <span><strong>{item.name}</strong><em>{item.phone}</em>{item.isDefault && <i>默认</i>}<p>{item.region} {item.detail}</p></span>
                  </label>
                ))}
              </div>
            ) : <div className="no-address"><p>还没有收货地址</p><Link to="/profile?tab=addresses" className="button button-small button-outline">添加地址</Link></div>}
          </div>
          <label className="remark-field"><span>订单备注</span><input value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="选填，给商家留言" /></label>
          <div className="checkout-lines">
            <p><span>商品金额（{selectedCount} 件）</span><strong>¥{money(subtotal)}</strong></p>
            <p><span>运费</span><strong>{shipping ? `¥${money(shipping)}` : '免运费'}</strong></p>
            <p><span>新人立减</span><strong className="discount">-¥{money(discount)}</strong></p>
          </div>
          <div className="checkout-total"><span>应付总额<small>含运费与优惠</small></span><strong><small>¥</small>{money(total)}</strong></div>
          <button type="button" className="button button-primary checkout-button" disabled={!selectedItems.length || placing} onClick={checkout}>{placing ? '正在提交订单...' : `结算 ${selectedCount} 件商品`} <ArrowRight size={18} /></button>
          <p className="checkout-note"><ShieldCheck size={14} /> 支持模拟支付，提交后可立即完成付款</p>
        </aside>
      </div>
    </div>
  )
}
