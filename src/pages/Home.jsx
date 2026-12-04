import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgePercent, ChevronRight, Clock3, Crown, Gift, Heart,
  PackageCheck, ShieldCheck, ShoppingBag, Sparkles, Star, Ticket, Truck, UserRound
} from 'lucide-react'
import { api, assetUrl, money } from '../utils'
import { useShop } from '../context/ShopContext'
import ProductCard from '../components/ProductCard'
import CategoryIcon from '../components/CategoryIcon'

function useCountdown() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  const left = Math.max(0, end - now)
  const hours = Math.floor(left / 3600000)
  const minutes = Math.floor((left % 3600000) / 60000)
  const seconds = Math.floor((left % 60000) / 1000)
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0'))
}

export default function Home() {
  const { user, favoriteIds } = useShop()
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [hot, setHot] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [slide, setSlide] = useState(0)
  const countdown = useCountdown()

  useEffect(() => {
    let active = true
    Promise.all([
      api('/categories'),
      api('/products?featured=1&pageSize=8'),
      api('/products?sort=sales&pageSize=8'),
      api('/recommendations'),
      api('/brands')
    ]).then(([categoryData, featuredData, hotData, recommendationData, brandData]) => {
      if (!active) return
      setCategories(categoryData.items)
      setFeatured(featuredData.items)
      setHot(hotData.items)
      setRecommendations(recommendationData.items)
      setBrands(brandData.items)
    }).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [user?.id])

  useEffect(() => {
    if (featured.length < 2) return
    const timer = setInterval(() => setSlide((current) => (current + 1) % Math.min(3, featured.length)), 5200)
    return () => clearInterval(timer)
  }, [featured.length])

  const slides = useMemo(() => featured.slice(0, 3), [featured])
  const currentSlide = slides[slide] || slides[0]

  return (
    <div className="home-page">
      <section className="hero-section container">
        <aside className="category-panel">
          <div className="category-panel-title"><span>全部商品分类</span><span>发现好物 <ChevronRight size={14} /></span></div>
          <div className="category-list">
            {categories.map((category) => (
              <Link key={category.id} to={`/products?category=${category.slug}`} className="category-item">
                <span className="category-icon" style={{ background: category.color }}><CategoryIcon name={category.icon} size={20} /></span>
                <span className="category-copy"><strong>{category.name}</strong><small>{category.description}</small></span>
                <ChevronRight size={14} className="category-arrow" />
              </Link>
            ))}
          </div>
          <Link to="/products" className="category-all-link">查看全部 20+ 精选商品 <ArrowRight size={15} /></Link>
        </aside>

        <div className="hero-carousel">
          {currentSlide ? (
            <Link to={`/product/${currentSlide.id}`} className="hero-slide">
              <img src={assetUrl(currentSlide.image)} alt={currentSlide.name} />
              <div className="hero-shade" />
              <div className="hero-copy">
                <span className="hero-kicker"><Sparkles size={14} /> {currentSlide.tag || '精选好物'} · 兔南畅购严选</span>
                <h1>{currentSlide.name}</h1>
                <p>{currentSlide.subtitle}</p>
                <div className="hero-price"><small>到手价</small><strong><span>¥</span>{money(currentSlide.price)}</strong><em>限时好价</em></div>
                <span className="hero-button">立即选购 <ArrowRight size={17} /></span>
              </div>
              <div className="hero-side-note">
                <span>TUNAN CHANGGOU SELECTED</span>
                <b>{String(slide + 1).padStart(2, '0')}</b>
                <small>/ {String(slides.length).padStart(2, '0')}</small>
              </div>
            </Link>
          ) : (
            <div className="hero-skeleton" />
          )}
          <div className="hero-dots">
            {slides.map((item, index) => (
              <button key={item.id} type="button" className={index === slide ? 'active' : ''} onClick={() => setSlide(index)} aria-label={`第 ${index + 1} 张`} />
            ))}
          </div>
        </div>

        <aside className="member-panel">
          <div className="member-welcome">
            <span className="member-avatar">{user ? user.nickname.slice(0, 1) : <UserRound size={25} />}</span>
            <div>
              <p>{user ? `晚上好，${user.nickname}` : 'Hi，欢迎来到兔南畅购'}</p>
              <span>{user ? '会员成长值 1,280 · 黄金会员' : '登录解锁专属会员权益'}</span>
            </div>
          </div>
          <div className="member-actions">
            {user ? (
              <>
                <Link to="/favorites"><span><Heart size={19} /></span><small>我的收藏</small><b>{favoriteIds.length}</b></Link>
                <Link to="/orders"><span><ShoppingBag size={19} /></span><small>我的订单</small><b>{user.role === 'admin' ? '后台' : '查看'}</b></Link>
                <Link to="/cart"><span><Ticket size={19} /></span><small>购物车</small><b>查看</b></Link>
                <Link to="/profile"><span><Crown size={19} /></span><small>会员中心</small><b>尊享</b></Link>
              </>
            ) : (
              <>
                <Link to="/login"><span><UserRound size={19} /></span><small>登录账号</small><b>GO</b></Link>
                <Link to="/register"><span><Gift size={19} /></span><small>新人礼包</small><b>¥20</b></Link>
                <Link to="/products"><span><ShoppingBag size={19} /></span><small>逛好物</small><b>GO</b></Link>
                <Link to="/products?sort=newest"><span><Sparkles size={19} /></span><small>今日上新</small><b>NEW</b></Link>
              </>
            )}
          </div>
          <div className="member-benefits">
            <div className="member-benefits-head"><span>兔南畅购会员</span><em><Crown size={13} /> 尊享 8 大权益</em></div>
            <div className="benefit-chips"><span>专享价</span><span>生日礼</span><span>积分兑好礼</span><span>极速退款</span></div>
          </div>
          <div className="member-notice">
            <span className="notice-dot" />
            <p><strong>兔南畅购公告</strong> 新人首单立减 20 元，满 99 元包邮</p>
          </div>
        </aside>
      </section>

      <section className="assurance-strip container">
        <div><span><ShieldCheck /></span><p><strong>100% 正品保障</strong><small>官方授权 · 假一赔十</small></p></div>
        <div><span><Truck /></span><p><strong>极速配送</strong><small>当日下单 · 24h 出库</small></p></div>
        <div><span><PackageCheck /></span><p><strong>无忧退换</strong><small>7 天无理由退换货</small></p></div>
        <div><span><BadgePercent /></span><p><strong>会员专享</strong><small>积分好礼 · 专属折扣</small></p></div>
      </section>

      <section className="section-block container">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">TUNAN CHANGGOU FLASH SALE</span>
            <h2>限时好价 <small><Clock3 size={15} /> 距结束</small></h2>
            <div className="countdown">{countdown.map((part, index) => <span key={index}>{part}{index < 2 && <i>:</i>}</span>)}</div>
          </div>
          <Link to="/products?sort=sales">查看全部 <ArrowRight size={16} /></Link>
        </div>
        <div className="deal-grid">
          {hot.slice(0, 4).map((product, index) => (
            <Link to={`/product/${product.id}`} className="deal-card" key={product.id}>
              <span className="deal-rank">0{index + 1}</span>
              <img src={assetUrl(product.image)} alt={product.name} />
              <div>
                <h3>{product.name}</h3>
                <p>{product.subtitle}</p>
                <div className="deal-price"><strong>¥{money(product.price)}</strong><del>¥{money(product.originalPrice)}</del></div>
                <span className="deal-progress"><i style={{ width: `${Math.min(92, 45 + index * 12)}%` }} /></span>
                <small>已抢 {Math.min(92, 45 + index * 12)}%</small>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="promo-grid container">
        <Link to="/products?category=digital" className="promo-card promo-blue">
          <span className="promo-label">数码焕新季</span>
          <h3>灵感科技<br />让生活更聪明</h3>
          <p>精选数码装备 · 至高省 800 元</p>
          <span className="promo-link">立即探索 <ArrowRight size={15} /></span>
          <img src={assetUrl('/images/products/laptop.jpg')} alt="数码焕新季" />
        </Link>
        <Link to="/products?category=beauty" className="promo-card promo-pink">
          <span className="promo-label">秋日焕颜计划</span>
          <h3>温柔护肤<br />从这一瓶开始</h3>
          <p>个护好物 · 满 199 减 30</p>
          <span className="promo-link">立即探索 <ArrowRight size={15} /></span>
          <img src={assetUrl('/images/products/skincare.jpg')} alt="秋日焕颜计划" />
        </Link>
        <Link to="/products?category=home" className="promo-card promo-green">
          <span className="promo-label">住进理想家</span>
          <h3>松弛有度<br />把日子过成诗</h3>
          <p>家居灵感 · 新客专享 9 折</p>
          <span className="promo-link">立即探索 <ArrowRight size={15} /></span>
          <img src={assetUrl('/images/products/chair.jpg')} alt="住进理想家" />
        </Link>
      </section>

      <section className="brand-wall container">
        <div className="brand-wall-head">
          <div><span className="section-eyebrow">BRAND PARTNERS</span><h2>品牌好友</h2><p>与认真做产品的品牌一起，把好东西带到日常。</p></div>
          <Link to="/products">浏览全部商品 <ArrowRight size={16} /></Link>
        </div>
        <div className="brand-wall-grid">
          {brands.map((brand) => (
            <Link to="/products" key={brand.id} className="brand-wall-card" aria-label={brand.name}>
              <img src={assetUrl(brand.image)} alt={brand.name} />
            </Link>
          ))}
        </div>
      </section>

      <section className="section-block container">
        <div className="section-heading simple-heading">
          <div><span className="section-eyebrow">CURATED FOR YOU</span><h2>为你精选</h2></div>
          <div className="section-tabs"><span className="active">猜你喜欢</span><span>品质好物</span><span>今日上新</span></div>
          <Link to="/products">查看更多 <ArrowRight size={16} /></Link>
        </div>
        <div className={`product-grid ${loading ? 'loading-grid' : ''}`}>
          {recommendations.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      <section className="brand-story container">
        <div className="brand-story-copy">
          <span className="section-eyebrow">OUR PROMISE</span>
          <h2>认真对待每一件<br />与你生活有关的小事</h2>
          <p>兔南畅购从全球好物中精挑细选，关注材质、设计与使用体验，也关注你收到包裹时的那一份期待。</p>
          <div className="brand-stats"><span><strong>20+</strong><small>严选单品</small></span><span><strong>4.9</strong><small>平均好评分</small></span><span><strong>98%</strong><small>用户愿意推荐</small></span></div>
          <Link to="/products" className="button button-dark">探索全部好物 <ArrowRight size={16} /></Link>
        </div>
        <div className="brand-story-images">
          <img src={assetUrl('/images/products/coffee.jpg')} alt="咖啡生活" />
          <img src={assetUrl('/images/products/perfume.jpg')} alt="香氛生活" />
          <img src={assetUrl('/images/products/watch.jpg')} alt="智能生活" />
          <span className="story-badge"><Star fill="currentColor" /> 4.9<br /><small>超过 10,000 条真实好评</small></span>
        </div>
      </section>
    </div>
  )
}
