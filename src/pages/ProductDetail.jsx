import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, BadgeCheck, ChevronRight, CircleCheck, Heart, Minus, PackageCheck,
  Plus, RotateCcw, ShieldCheck, ShoppingBag, ShoppingCart, Star, Store, Truck
} from 'lucide-react'
import { api, assetUrl, formatDate, money } from '../utils'
import { useShop } from '../context/ShopContext'
import { Stars } from '../components/ProductCard'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, favoriteIds, toggleFavorite, addToCart, notify } = useShop()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [tab, setTab] = useState('detail')
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [submitting, setSubmitting] = useState(false)

  function loadProduct() {
    setLoading(true)
    api(`/products/${id}`).then(setData).catch((error) => notify(error.message, 'warning')).finally(() => setLoading(false))
  }

  useEffect(() => {
    setQuantity(1)
    setTab('detail')
    loadProduct()
  }, [id])

  if (loading) {
    return <div className="container detail-loading"><span /><div><i /><b /><em /><strong /></div></div>
  }
  if (!data) return <div className="container empty-state"><h3>商品不存在</h3><Link to="/products" className="button button-primary">返回商品列表</Link></div>

  const { product, reviews, related } = data
  const favorite = favoriteIds.includes(product.id)
  const discount = product.originalPrice > product.price ? Math.round((1 - product.price / product.originalPrice) * 100) : 0

  async function handleAddCart() {
    await addToCart(product.id, quantity)
  }

  async function buyNow() {
    const added = await addToCart(product.id, quantity, true)
    if (added) navigate('/cart')
  }

  async function submitReview(event) {
    event.preventDefault()
    if (!user) {
      notify('请先登录后再评价', 'warning')
      return navigate('/login')
    }
    setSubmitting(true)
    try {
      await api(`/products/${product.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: reviewText, rating: reviewRating })
      })
      notify('评价发布成功，感谢你的分享')
      setReviewText('')
      setReviewOpen(false)
      loadProduct()
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="detail-page">
      <div className="container breadcrumb">
        <Link to="/">首页</Link><ChevronRight size={14} />
        <Link to={`/products?category=${product.typeSlug}`}>{product.typeName}</Link><ChevronRight size={14} />
        <span>{product.name}</span>
      </div>

      <section className="container product-main-card">
        <div className="detail-gallery">
          <div className="detail-main-image">
            <img src={assetUrl(product.image)} alt={product.name} />
            <span className={`detail-discount ${discount ? '' : 'hidden'}`}>-{discount}%</span>
            <button type="button" className={`detail-favorite ${favorite ? 'active' : ''}`} onClick={() => toggleFavorite(product.id)}>
              <Heart size={20} fill={favorite ? 'currentColor' : 'none'} /> {favorite ? '已收藏' : '收藏'}
            </button>
          </div>
          <div className="gallery-benefits">
            <span><ShieldCheck /> 正品保障</span>
            <span><Truck /> 极速发货</span>
            <span><RotateCcw /> 7天退换</span>
          </div>
        </div>

        <div className="detail-info">
          <div className="detail-tags"><span className="detail-tag">{product.tag || '兔南畅购精选'}</span><span>{product.typeName}</span><span>官方自营</span></div>
          <h1>{product.name}</h1>
          <p className="detail-subtitle">{product.subtitle}</p>
          <div className="detail-rating-row"><Stars rating={product.rating} /><strong>{product.rating}</strong><span>{reviews.length} 条评价</span><i /> <span>{product.sales} 人已付款</span></div>
          <div className="detail-price-box">
            <div><small>兔南畅购价</small><strong><span>¥</span>{money(product.price)}</strong>{discount > 0 && <del>¥{money(product.originalPrice)}</del>}<em>已省 ¥{money(product.originalPrice - product.price)}</em></div>
            <p><span>新人券</span> 首单立减 20 元 <b>满 99 元包邮</b></p>
          </div>
          <div className="detail-delivery">
            <span>配送至</span><strong>上海市 浦东新区</strong><em>现货，预计明天送达</em>
            <span>服务</span><strong>兔南畅购自营发货 · 正品保障 · 7 天无理由退换</strong>
          </div>
          <div className="detail-quantity-row"><span>数量</span><div className="quantity-control"><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={15} /></button><b>{quantity}</b><button type="button" onClick={() => setQuantity((value) => Math.min(product.stock, value + 1))}><Plus size={15} /></button></div><small>库存 {product.stock} 件</small></div>
          <div className="detail-actions">
            <button type="button" className="button button-outline-cart" onClick={handleAddCart}><ShoppingCart size={19} /> 加入购物车</button>
            <button type="button" className="button button-primary" onClick={buyNow}><ShoppingBag size={19} /> 立即购买</button>
          </div>
          <div className="detail-promise">
            <span><BadgeCheck /> 100% 正品</span><span><PackageCheck /> 24h 出库</span><span><CircleCheck /> 破损包赔</span>
          </div>
        </div>
      </section>

      <section className="container detail-content-layout">
        <div className="detail-content-main">
          <div className="detail-tabs">
            <button type="button" className={tab === 'detail' ? 'active' : ''} onClick={() => setTab('detail')}>商品详情</button>
            <button type="button" className={tab === 'specs' ? 'active' : ''} onClick={() => setTab('specs')}>规格参数</button>
            <button type="button" className={tab === 'reviews' ? 'active' : ''} onClick={() => setTab('reviews')}>用户评价 <span>{reviews.length}</span></button>
            <button type="button" className={tab === 'service' ? 'active' : ''} onClick={() => setTab('service')}>售后保障</button>
          </div>

          {tab === 'detail' && (
            <div className="product-story">
              <div className="story-heading"><span>PRODUCT STORY</span><h2>把好设计，放进日常</h2><p>{product.description}</p></div>
              <div className="story-hero-image"><img src={assetUrl(product.image)} alt={product.name} /><div><span>{product.tag}</span><h3>{product.name}</h3><p>{product.subtitle}</p><strong>¥{money(product.price)}</strong></div></div>
              <div className="story-points">
                {product.specs.map((spec, index) => (
                  <div key={spec}><b>0{index + 1}</b><h4>{spec}</h4><p>从使用体验出发，在细节中坚持更高标准。</p></div>
                ))}
              </div>
            </div>
          )}

          {tab === 'specs' && (
            <div className="spec-table">
              <h3>商品规格</h3>
              <div><span>商品名称</span><p>{product.name}</p></div>
              <div><span>商品分类</span><p>{product.typeName}</p></div>
              <div><span>所属店铺</span><p>{product.merchantName}</p></div>
              {product.specs.map((spec) => <div key={spec}><span>核心参数</span><p>{spec}</p></div>)}
              <div><span>发货说明</span><p>付款后 24 小时内发出，偏远地区物流时效可能顺延。</p></div>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="reviews-panel">
              <div className="reviews-summary">
                <div><strong>{product.rating}</strong><Stars rating={product.rating} size={17} /><span>{reviews.length} 条真实评价</span></div>
                <div className="review-bars">
                  {[5, 4, 3, 2, 1].map((star) => <span key={star}><em>{star} 星</em><i><b style={{ width: star === 5 ? '82%' : star === 4 ? '14%' : '2%' }} /></i><small>{star === 5 ? '82%' : star === 4 ? '14%' : '2%'}</small></span>)}
                </div>
                <button type="button" className="button button-outline" onClick={() => setReviewOpen((open) => !open)}>写评价</button>
              </div>
              {reviewOpen && (
                <form className="review-form" onSubmit={submitReview}>
                  <div className="review-form-head"><h4>分享你的使用感受</h4><div>{[1, 2, 3, 4, 5].map((star) => <button type="button" key={star} onClick={() => setReviewRating(star)}><Star size={23} fill={star <= reviewRating ? 'currentColor' : 'none'} /></button>)}</div></div>
                  <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="商品好用吗？写下你的真实体验，帮助更多人做选择..." maxLength={300} />
                  <div><span>{reviewText.length}/300</span><button type="submit" className="button button-primary" disabled={submitting}>{submitting ? '发布中...' : '发布评价'}</button></div>
                </form>
              )}
              <div className="review-list">
                {reviews.length ? reviews.map((review) => (
                  <article key={review.id} className="review-item">
                    <span className="review-avatar">{review.userNickname?.slice(0, 1) || '畅'}</span>
                    <div><header><strong>{review.userNickname}</strong><Stars rating={review.rating} size={13} /><time>{formatDate(review.createdAt)}</time></header><p>{review.content}</p><span className="review-verified"><BadgeCheck size={13} /> 已购用户</span></div>
                  </article>
                )) : <p className="no-reviews">还没有评价，购买后来说说你的体验吧。</p>}
              </div>
            </div>
          )}

          {tab === 'service' && (
            <div className="service-panel">
              <div><ShieldCheck /><h3>正品保障</h3><p>兔南畅购商城所售商品均由品牌官方或授权渠道供货，支持专柜验货。</p></div>
              <div><RotateCcw /><h3>7 天无理由退换</h3><p>商品签收后 7 天内，在不影响二次销售的情况下可申请退换货。</p></div>
              <div><Truck /><h3>快速配送</h3><p>现货商品付款后 24 小时内出库，主要城市预计 1-3 天送达。</p></div>
              <div><PackageCheck /><h3>破损包赔</h3><p>运输途中出现破损，请在签收后 48 小时内联系客服处理。</p></div>
            </div>
          )}
        </div>

        <aside className="merchant-card">
          <div className="merchant-head"><span style={{ background: product.merchant.color }}>{product.merchant.shortName.slice(0, 1)}</span><div><h3>{product.merchant.name}</h3><p><BadgeCheck size={13} /> 官方认证店铺</p></div></div>
          <div className="merchant-stats"><span><strong>{product.merchant.rating}</strong><small>店铺评分</small></span><span><strong>{(product.merchant.followers / 10000).toFixed(1)}万</strong><small>粉丝关注</small></span><span><strong>98%</strong><small>好评率</small></span></div>
          <Link to={`/products?merchant=${product.merchant.id}`} className="button button-outline"><Store size={16} /> 进入店铺</Link>
          <div className="merchant-note"><span>店铺服务</span><p><BadgeCheck /> 正品保证</p><p><Truck /> 48 小时发货</p><p><RotateCcw /> 极速退款</p></div>
        </aside>
      </section>

      <section className="container section-block related-products">
        <div className="section-heading simple-heading"><div><span className="section-eyebrow">YOU MAY ALSO LIKE</span><h2>相似好物</h2></div><Link to={`/products?category=${product.typeSlug}`}>更多{product.typeName} <ChevronRight size={16} /></Link></div>
        <div className="product-grid product-grid-four">
          {related.map((item) => <article className="mini-product" key={item.id}><Link to={`/product/${item.id}`}><img src={assetUrl(item.image)} alt={item.name} /><h3>{item.name}</h3><p>{item.subtitle}</p><strong>¥{money(item.price)}</strong></Link></article>)}
        </div>
      </section>
    </div>
  )
}
