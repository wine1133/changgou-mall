import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck, ChevronRight, CircleUserRound, Crown, Gift, Heart, LogOut,
  MapPin, Pencil, Plus, ShieldCheck, ShoppingBag, Sparkles, Trash2, Truck, WalletCards
} from 'lucide-react'
import { api, formatDate, money } from '../utils'
import { useShop } from '../context/ShopContext'
import Modal from '../components/Modal'

const navItems = [
  { key: 'overview', label: '个人概览', icon: CircleUserRound },
  { key: 'addresses', label: '收货地址', icon: MapPin },
  { key: 'security', label: '账号安全', icon: ShieldCheck }
]

const emptyAddress = { name: '', phone: '', region: '', detail: '', isDefault: false }

export default function Profile() {
  const { user, updateUser, logout, notify, favoriteIds } = useShop()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') || 'overview'
  const [addresses, setAddresses] = useState([])
  const [orders, setOrders] = useState([])
  const [profileForm, setProfileForm] = useState({ nickname: user?.nickname || '', phone: user?.phone || '' })
  const [addressModal, setAddressModal] = useState(false)
  const [editingAddress, setEditingAddress] = useState(null)
  const [addressForm, setAddressForm] = useState(emptyAddress)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api('/addresses'), api('/orders')]).then(([addressData, orderData]) => {
      setAddresses(addressData.items)
      setOrders(orderData.items)
    }).catch(() => {})
  }, [])

  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const data = await api('/auth/profile', { method: 'PUT', body: JSON.stringify(profileForm) })
      updateUser(data.user)
      notify('个人资料已更新')
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setSaving(false)
    }
  }

  function openAddress(item = null) {
    setEditingAddress(item)
    setAddressForm(item ? { name: item.name, phone: item.phone, region: item.region, detail: item.detail, isDefault: item.isDefault } : emptyAddress)
    setAddressModal(true)
  }

  async function saveAddress(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const data = editingAddress
        ? await api(`/addresses/${editingAddress.id}`, { method: 'PUT', body: JSON.stringify(addressForm) })
        : await api('/addresses', { method: 'POST', body: JSON.stringify(addressForm) })
      setAddresses(data.items)
      setAddressModal(false)
      notify(editingAddress ? '收货地址已更新' : '收货地址已添加')
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setSaving(false)
    }
  }

  async function deleteAddress(id) {
    try {
      const data = await api(`/addresses/${id}`, { method: 'DELETE' })
      setAddresses(data.items)
      notify('收货地址已删除')
    } catch (error) {
      notify(error.message, 'warning')
    }
  }

  const completedOrders = orders.filter((order) => order.status === 'completed').length
  const totalSpent = orders.filter((order) => order.status !== 'cancelled').reduce((sum, order) => sum + order.total, 0)
  const defaultAddress = addresses.find((item) => item.isDefault) || addresses[0]

  return (
    <div className="container profile-page">
      <div className="breadcrumb"><Link to="/">首页</Link><ChevronRight size={14} /><span>个人中心</span></div>
      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="profile-user-card">
            <span className="profile-avatar">{user.nickname.slice(0, 1)}</span>
            <h2>{user.nickname}</h2>
            <p><Crown size={13} /> 黄金会员 · 成长值 1,280</p>
            <span className="profile-level">TUNAN CHANGGOU MEMBER</span>
          </div>
          <nav>
            {navItems.map((item) => {
              const Icon = item.icon
              return <button type="button" key={item.key} className={tab === item.key ? 'active' : ''} onClick={() => setSearchParams({ tab: item.key })}><Icon size={18} />{item.label}<ChevronRight size={15} /></button>
            })}
            {user.role === 'admin' && <Link to="/admin"><WalletCards size={18} />管理后台<ChevronRight size={15} /></Link>}
            <button type="button" className="logout-nav" onClick={() => { logout(); navigate('/') }}><LogOut size={18} />退出登录</button>
          </nav>
          <div className="profile-member-ad"><Gift size={23} /><strong>本月会员礼</strong><p>50 元无门槛券待领取</p><button type="button">立即领取</button></div>
        </aside>

        <div className="profile-main">
          {tab === 'overview' && (
            <>
              <section className="profile-welcome">
                <div><span className="section-eyebrow">WELCOME BACK</span><h1>你好，{user.nickname}</h1><p>今天也要认真生活，遇见更多值得拥有的好物。</p></div>
                <div className="profile-quick-actions"><Link to="/orders"><ShoppingBag /><span>我的订单</span><small>{orders.length} 笔</small></Link><Link to="/favorites"><Heart /><span>我的收藏</span><small>{favoriteIds.length} 件</small></Link><Link to="/cart"><Sparkles /><span>购物车</span><small>去看看</small></Link></div>
              </section>
              <div className="profile-stat-grid">
                <div><span><WalletCards /></span><p>累计消费<strong>¥{money(totalSpent)}</strong></p></div>
                <div><span><ShoppingBag /></span><p>已完成订单<strong>{completedOrders}</strong></p></div>
                <div><span><Heart /></span><p>收藏好物<strong>{favoriteIds.length}</strong></p></div>
                <div><span><Crown /></span><p>可用积分<strong>1,280</strong></p></div>
              </div>
              <div className="profile-two-col">
                <section className="profile-card">
                  <div className="profile-card-head"><h2>个人资料</h2><span><BadgeCheck size={14} /> 已实名认证</span></div>
                  <form className="profile-form" onSubmit={saveProfile}>
                    <label><span>昵称</span><input value={profileForm.nickname} onChange={(event) => setProfileForm({ ...profileForm, nickname: event.target.value })} /></label>
                    <label><span>登录账号</span><input value={user.username} disabled /></label>
                    <label><span>手机号码</span><input value={profileForm.phone} onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })} placeholder="绑定手机号" /></label>
                    <label><span>注册时间</span><input value={formatDate(user.createdAt)} disabled /></label>
                    <button type="submit" className="button button-primary" disabled={saving}>{saving ? '保存中...' : '保存修改'}</button>
                  </form>
                </section>
                <section className="profile-card address-preview">
                  <div className="profile-card-head"><h2>默认收货地址</h2><button type="button" onClick={() => setSearchParams({ tab: 'addresses' })}>管理地址 <ChevronRight size={14} /></button></div>
                  {defaultAddress ? <div className="default-address"><span><MapPin size={21} /></span><strong>{defaultAddress.name} <em>{defaultAddress.phone}</em></strong><p>{defaultAddress.region} {defaultAddress.detail}</p><button type="button" onClick={() => openAddress(defaultAddress)}><Pencil size={14} /> 修改</button></div> : <div className="no-address"><p>暂未添加收货地址</p><button type="button" className="button button-small button-primary" onClick={() => openAddress()}>添加地址</button></div>}
                  <div className="profile-benefit-row"><span><Truck /> 满 99 包邮</span><span><ShieldCheck /> 正品保障</span><span><Gift /> 会员好礼</span></div>
                </section>
              </div>
            </>
          )}

          {tab === 'addresses' && (
            <section className="profile-section">
              <div className="profile-section-head"><div><span className="section-eyebrow">SHIPPING ADDRESS</span><h1>收货地址</h1><p>最多可保存 10 个常用收货地址</p></div><button type="button" className="button button-primary" onClick={() => openAddress()}><Plus size={17} /> 新增地址</button></div>
              <div className="address-card-grid">
                {addresses.map((item) => (
                  <article className={`address-card ${item.isDefault ? 'is-default' : ''}`} key={item.id}>
                    <div className="address-card-head"><span><MapPin size={18} /></span>{item.isDefault && <i>默认地址</i>}</div>
                    <h3>{item.name}<em>{item.phone}</em></h3>
                    <p>{item.region}</p>
                    <p>{item.detail}</p>
                    <div><button type="button" onClick={() => openAddress(item)}><Pencil size={14} /> 编辑</button><button type="button" onClick={() => deleteAddress(item.id)}><Trash2 size={14} /> 删除</button></div>
                  </article>
                ))}
                {addresses.length === 0 && <button type="button" className="add-address-card" onClick={() => openAddress()}><Plus size={26} /><span>添加你的第一个收货地址</span></button>}
              </div>
            </section>
          )}

          {tab === 'security' && (
            <section className="profile-section">
              <div className="profile-section-head"><div><span className="section-eyebrow">ACCOUNT SECURITY</span><h1>账号安全</h1><p>保护账户信息，享受安心购物体验</p></div></div>
              <div className="security-list">
                <div><span><ShieldCheck /></span><div><h3>登录密码</h3><p>密码已设置，建议定期更换</p></div><button type="button" className="button button-small button-ghost">修改密码</button></div>
                <div><span><BadgeCheck /></span><div><h3>实名认证</h3><p>已完成实名认证，账户安全等级较高</p></div><span className="verified-tag">已认证</span></div>
                <div><span><CircleUserRound /></span><div><h3>绑定手机</h3><p>{user.phone || '暂未绑定手机号'}</p></div><button type="button" className="button button-small button-ghost" onClick={() => setSearchParams({ tab: 'overview' })}>去绑定</button></div>
                <div><span><WalletCards /></span><div><h3>支付设置</h3><p>支持模拟支付，演示环境不产生真实扣款</p></div><span className="muted-tag">演示模式</span></div>
              </div>
            </section>
          )}
        </div>
      </div>

      <Modal open={addressModal} onClose={() => setAddressModal(false)} title={editingAddress ? '编辑收货地址' : '新增收货地址'} footer={<><button type="button" className="button button-ghost" onClick={() => setAddressModal(false)}>取消</button><button type="submit" form="address-form" className="button button-primary" disabled={saving}>{saving ? '保存中...' : '保存地址'}</button></>}>
        <form id="address-form" className="address-form" onSubmit={saveAddress}>
          <div className="form-row"><label><span>收货人</span><input value={addressForm.name} onChange={(event) => setAddressForm({ ...addressForm, name: event.target.value })} placeholder="请输入收货人姓名" required /></label><label><span>手机号码</span><input value={addressForm.phone} onChange={(event) => setAddressForm({ ...addressForm, phone: event.target.value })} placeholder="请输入手机号码" required /></label></div>
          <label><span>所在地区</span><input value={addressForm.region} onChange={(event) => setAddressForm({ ...addressForm, region: event.target.value })} placeholder="例如：上海市 浦东新区" required /></label>
          <label><span>详细地址</span><textarea value={addressForm.detail} onChange={(event) => setAddressForm({ ...addressForm, detail: event.target.value })} placeholder="街道、门牌号、小区、楼栋等" required /></label>
          <label className="checkbox-line"><input type="checkbox" checked={addressForm.isDefault} onChange={(event) => setAddressForm({ ...addressForm, isDefault: event.target.checked })} /><span>设为默认收货地址</span></label>
        </form>
      </Modal>
    </div>
  )
}
