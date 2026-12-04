import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown, Heart, Home, LayoutDashboard, Menu, Package, Search,
  ShoppingCart, UserRound, X, Sparkles, ShieldCheck, Headphones
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useShop } from '../context/ShopContext'

export function Logo({ light = false }) {
  return (
    <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="兔南畅购商城首页">
      <span className="brand-mark">
        <span className="brand-bag-handle" />
        <span className="brand-letter">T</span>
        <span className="brand-dot" />
      </span>
      <span className="brand-text">
        <strong>兔南畅购</strong>
        <small>TUNAN CHANGGOU MALL</small>
      </span>
    </Link>
  )
}

export default function Layout({ children }) {
  const { user, cart, logout } = useShop()
  const navigate = useNavigate()
  const location = useLocation()
  const [keyword, setKeyword] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  function submitSearch(event) {
    event.preventDefault()
    const value = keyword.trim()
    navigate(value ? `/products?q=${encodeURIComponent(value)}` : '/products')
  }

  return (
    <div className="site-shell">
      <div className="utility-bar">
        <div className="container utility-inner">
          <span className="utility-welcome">品质好物，理想生活</span>
          <div className="utility-links">
            <span>你好，{user ? user.nickname : '欢迎来到兔南畅购'}</span>
            {user ? (
              <>
                <Link to="/profile">个人中心</Link>
                <button type="button" className="text-button" onClick={() => { logout(); navigate('/') }}>退出</button>
              </>
            ) : (
              <>
                <Link to="/login">请登录</Link>
                <Link to="/register">免费注册</Link>
              </>
            )}
            <span className="utility-divider" />
            <Link to="/orders">我的订单</Link>
            <Link to="/favorites">我的收藏</Link>
            {user?.role === 'admin' && <Link to="/admin">管理后台</Link>}
            <span className="utility-divider" />
            <span>客服热线 400-820-8820</span>
          </div>
        </div>
      </div>

      <header className="main-header">
        <div className="container header-main">
          <button className="mobile-menu-button" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="打开菜单">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Logo />
          <form className="search-box" onSubmit={submitSearch}>
            <Search size={20} />
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索商品、品牌或店铺" aria-label="搜索商品" />
            <button type="submit">搜索</button>
          </form>
          <div className="header-actions">
            <Link to={user ? '/favorites' : '/login'} className="header-action">
              <Heart size={22} />
              <span>收藏</span>
            </Link>
            <Link to={user ? '/cart' : '/login'} className="cart-action">
              <ShoppingCart size={23} />
              <span>购物车</span>
              {cart.count > 0 && <b>{cart.count > 99 ? '99+' : cart.count}</b>}
            </Link>
            <Link to={user ? '/profile' : '/login'} className="header-action">
              <UserRound size={22} />
              <span>{user ? '我的' : '登录'}</span>
            </Link>
          </div>
        </div>
        <div className="header-hotwords container">
          <span>热搜：</span>
          {['降噪耳机', '新品手机', '秋冬穿搭', '智能手表', '居家好物'].map((word) => (
            <button key={word} type="button" onClick={() => navigate(`/products?q=${encodeURIComponent(word)}`)}>{word}</button>
          ))}
          <span className="header-promo"><Sparkles size={14} /> 新人首单立减 20 元</span>
        </div>
      </header>

      <nav className={`nav-bar ${menuOpen ? 'nav-open' : ''}`}>
        <div className="container nav-inner">
          <Link to="/products" className="all-categories"><Menu size={18} /> 全部商品分类 <ChevronDown size={15} /></Link>
          <NavLink to="/" end>首页</NavLink>
          <NavLink to="/products?category=digital">手机数码</NavLink>
          <NavLink to="/products?category=fashion">服饰鞋包</NavLink>
          <NavLink to="/products?category=beauty">美妆个护</NavLink>
          <NavLink to="/products?category=home">家居家装</NavLink>
          <NavLink to="/products?merchant=1">兔南畅购自营</NavLink>
          <NavLink to="/products?sort=newest">今日上新</NavLink>
        </div>
      </nav>

      <main className="site-main">{children}</main>

      <footer className="site-footer">
        <div className="container service-row">
          <div><ShieldCheck /><span><strong>正品保障</strong><small>品牌官方授权</small></span></div>
          <div><Package /><span><strong>极速发货</strong><small>24 小时内出库</small></span></div>
          <div><Headphones /><span><strong>无忧售后</strong><small>7 天无理由退换</small></span></div>
          <div><Sparkles /><span><strong>会员专享</strong><small>积分兑换好礼</small></span></div>
        </div>
        <div className="container footer-grid">
          <div className="footer-brand">
            <Logo light />
            <p>认真挑选每一件好物，让理想生活变得简单而具体。</p>
            <span>客服热线 400-820-8820</span>
          </div>
          <div><h4>购物指南</h4><Link to="/products">购物流程</Link><Link to="/profile">会员介绍</Link><Link to="/orders">订单查询</Link><span>常见问题</span></div>
          <div><h4>配送方式</h4><span>上门自提</span><span>配送服务</span><span>运费说明</span><span>海外配送</span></div>
          <div><h4>售后服务</h4><span>退换货政策</span><span>退款说明</span><span>价格保护</span><span>投诉建议</span></div>
          <div><h4>关于兔南畅购</h4><span>关于我们</span><span>加入我们</span><span>联系客服</span><span>隐私政策</span></div>
        </div>
        <div className="footer-bottom">
          <div className="container"><span>© 2026 兔南畅购商城 TUNAN CHANGGOU MALL</span><span>全栈电商演示项目 · 商品图片来自 Unsplash</span></div>
        </div>
      </footer>

      <nav className="mobile-bottom-nav">
        <NavLink to="/" end><Home /><span>首页</span></NavLink>
        <NavLink to="/products"><Search /><span>分类</span></NavLink>
        <NavLink to={user ? '/cart' : '/login'} className="mobile-cart-link"><ShoppingCart /><span>购物车</span>{cart.count > 0 && <b>{cart.count}</b>}</NavLink>
        <NavLink to="/orders"><Package /><span>订单</span></NavLink>
        <NavLink to={user ? '/profile' : '/login'}>{user?.role === 'admin' ? <LayoutDashboard /> : <UserRound />}<span>{user?.role === 'admin' ? '后台' : '我的'}</span></NavLink>
      </nav>
    </div>
  )
}
