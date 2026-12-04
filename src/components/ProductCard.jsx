import { Heart, Plus, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { assetUrl, money } from '../utils'
import { useShop } from '../context/ShopContext'

export function Stars({ rating = 5, size = 14 }) {
  return (
    <span className="stars" aria-label={`${rating} 星`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} size={size} fill={value <= Math.round(rating) ? 'currentColor' : 'none'} />
      ))}
    </span>
  )
}

export default function ProductCard({ product, compact = false }) {
  const { favoriteIds, toggleFavorite, addToCart } = useShop()
  const favorite = favoriteIds.includes(product.id)

  return (
    <article className={`product-card ${compact ? 'product-card-compact' : ''}`}>
      <Link to={`/product/${product.id}`} className="product-media">
        <img src={assetUrl(product.image)} alt={product.name} loading="lazy" />
        {product.tag && <span className="product-tag">{product.tag}</span>}
        <span className="product-quick-view">查看详情</span>
      </Link>
      <button
        type="button"
        className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
        onClick={() => toggleFavorite(product.id)}
        aria-label={favorite ? '取消收藏' : '收藏商品'}
      >
        <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />
      </button>
      <div className="product-body">
        <Link to={`/product/${product.id}`} className="product-name">{product.name}</Link>
        <p className="product-subtitle">{product.subtitle}</p>
        <div className="product-meta">
          <span className="product-price"><small>¥</small>{money(product.price)}</span>
          <span className="product-sales">{product.sales > 999 ? `${(product.sales / 1000).toFixed(1)}k` : product.sales}人付款</span>
        </div>
        <div className="product-footer">
          <span className="product-rating"><Stars rating={product.rating} size={12} /> {product.rating}</span>
          <button type="button" className="quick-cart" onClick={() => addToCart(product.id)} aria-label="加入购物车"><Plus size={17} /></button>
        </div>
      </div>
    </article>
  )
}
