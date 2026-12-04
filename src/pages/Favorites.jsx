import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Heart } from 'lucide-react'
import { api } from '../utils'
import ProductCard from '../components/ProductCard'
import EmptyState from '../components/EmptyState'

export default function Favorites() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api('/favorites').then((data) => setItems(data.items)).finally(() => setLoading(false))
  }, [])

  return (
    <div className="container favorites-page">
      <div className="breadcrumb"><Link to="/">首页</Link><ChevronRight size={14} /><span>我的收藏</span></div>
      <div className="page-title-row">
        <div><span className="section-eyebrow">MY WISHLIST</span><h1><Heart size={26} /> 我的收藏 <small>{items.length} 件好物</small></h1></div>
        <Link to="/products" className="button button-outline">发现更多好物 <ChevronRight size={15} /></Link>
      </div>
      {loading ? <div className="favorites-loading"><span /><span /><span /><span /></div> : items.length ? (
        <div className="product-grid product-grid-four">{items.map((item) => <ProductCard key={item.id} product={item} />)}</div>
      ) : <EmptyState title="还没有收藏好物" description="遇见心动的商品时，点亮爱心就能在这里找到它。" action="去发现好物" to="/products" />}
    </div>
  )
}
