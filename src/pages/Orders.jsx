import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2, ChevronRight, Clock3, CreditCard, MapPin, PackageCheck,
  RotateCcw, Sparkles, Truck
} from 'lucide-react'
import { api, assetUrl, formatDate, money, orderStatus } from '../utils'
import { useShop } from '../context/ShopContext'
import EmptyState from '../components/EmptyState'

const tabs = [
  { value: 'all', label: '全部订单' },
  { value: 'pending', label: '待付款' },
  { value: 'paid', label: '待发货' },
  { value: 'shipped', label: '待收货' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' }
]

export default function Orders() {
  const { notify, refreshCart } = useShop()
  const [searchParams, setSearchParams] = useSearchParams()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState('all')
  const [busyId, setBusyId] = useState(null)
  const created = searchParams.get('created')

  function loadOrders() {
    setLoading(true)
    api('/orders').then((data) => setOrders(data.items)).finally(() => setLoading(false))
  }

  useEffect(() => { loadOrders() }, [])

  const filtered = useMemo(() => active === 'all' ? orders : orders.filter((order) => order.status === active), [orders, active])

  async function action(order, type) {
    setBusyId(order.id)
    try {
      const data = await api(`/orders/${order.id}/${type}`, { method: 'PATCH' })
      setOrders((items) => items.map((item) => item.id === order.id ? data.order : item))
      const message = type === 'pay' ? '支付成功，商家正在准备你的包裹' : type === 'cancel' ? '订单已取消' : '已确认收货，感谢你的信任'
      notify(message)
      refreshCart()
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="container orders-page">
      <div className="breadcrumb"><Link to="/">首页</Link><ChevronRight size={14} /><span>我的订单</span></div>
      <div className="page-title-row">
        <div><span className="section-eyebrow">MY ORDERS</span><h1>我的订单</h1></div>
        <Link to="/products" className="button button-outline">继续逛逛 <ChevronRight size={15} /></Link>
      </div>

      {created && (
        <div className="order-created-banner">
          <span><CheckCircle2 /></span><div><strong>订单提交成功</strong><p>订单号 {orders.find((order) => String(order.id) === created)?.orderNo || created}，请在下方完成付款。</p></div>
          <button type="button" onClick={() => setSearchParams({})}>知道了</button>
        </div>
      )}

      <div className="order-tabs">
        {tabs.map((tab) => (
          <button type="button" key={tab.value} className={active === tab.value ? 'active' : ''} onClick={() => setActive(tab.value)}>
            {tab.label}<span>{tab.value === 'all' ? orders.length : orders.filter((order) => order.status === tab.value).length}</span>
          </button>
        ))}
      </div>

      {loading ? <div className="orders-loading"><span /><span /><span /></div> : filtered.length ? (
        <div className="order-list">
          {filtered.map((order) => {
            const status = orderStatus(order.status)
            const currentStep = { pending: 0, paid: 1, shipped: 2, completed: 3, cancelled: -1 }[order.status]
            return (
              <article className={`order-card ${String(order.id) === created ? 'is-new' : ''}`} key={order.id}>
                <header className="order-head">
                  <div><span>{formatDate(order.createdAt)}</span><em>订单号 {order.orderNo}</em></div>
                  <span className={`status-pill status-${status.tone}`}><i />{status.label}</span>
                </header>
                {order.status !== 'cancelled' && (
                  <div className="order-progress">
                    {[['提交订单', Clock3], ['付款成功', CreditCard], ['商品出库', PackageCheck], ['确认收货', CheckCircle2]].map(([label, Icon], index) => (
                      <div key={label} className={index <= currentStep ? 'done' : ''}><span><Icon size={16} /></span><p>{label}</p>{index < 3 && <i />}</div>
                    ))}
                  </div>
                )}
                <div className="order-body">
                  <div className="order-items">
                    {order.items.map((item) => (
                      <Link to={`/product/${item.productId}`} className="order-item" key={item.id}>
                        <img src={assetUrl(item.productImage)} alt={item.productName} />
                        <div><h3>{item.productName}</h3><p>兔南畅购自营 · 官方正品</p><span>¥{money(item.price)} × {item.quantity}</span></div>
                      </Link>
                    ))}
                  </div>
                  <div className="order-address"><span><MapPin size={15} /> 收货信息</span><strong>{order.addressName} {order.addressPhone}</strong><p>{order.addressText}</p></div>
                  <div className="order-total"><span>共 {order.items.reduce((sum, item) => sum + item.quantity, 0)} 件商品</span><strong>实付款 <em>¥{money(order.total)}</em></strong><small>含运费 ¥{money(order.shippingFee)} · 优惠 ¥{money(order.discount)}</small></div>
                </div>
                <footer className="order-actions">
                  <div>{order.status === 'completed' && <span className="order-note"><Sparkles size={14} /> 感谢你的选择，期待再次相遇</span>}</div>
                  <div>
                    <button type="button" className="button button-small button-ghost">联系客服</button>
                    {order.status === 'pending' && <>
                      <button type="button" className="button button-small button-ghost" disabled={busyId === order.id} onClick={() => action(order, 'cancel')}>取消订单</button>
                      <button type="button" className="button button-small button-primary" disabled={busyId === order.id} onClick={() => action(order, 'pay')}><CreditCard size={15} /> 立即付款</button>
                    </>}
                    {order.status === 'paid' && <button type="button" className="button button-small button-ghost" disabled={busyId === order.id} onClick={() => action(order, 'cancel')}>申请取消</button>}
                    {order.status === 'shipped' && <button type="button" className="button button-small button-primary" disabled={busyId === order.id} onClick={() => action(order, 'complete')}><Truck size={15} /> 确认收货</button>}
                    {order.status === 'completed' && <Link to={`/product/${order.items[0]?.productId}`} className="button button-small button-primary">去评价</Link>}
                  </div>
                </footer>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState title={active === 'all' ? '还没有订单' : '这个分类下没有订单'} description="挑一件喜欢的好物，开启你的兔南畅购生活。" action="去逛逛" to="/products" />
      )}
    </div>
  )
}
