import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Grid2X2, Search,
  SlidersHorizontal, Sparkles, X
} from 'lucide-react'
import { api } from '../utils'
import ProductCard from '../components/ProductCard'
import CategoryIcon from '../components/CategoryIcon'

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState(searchParams.get('q') || '')

  const category = searchParams.get('category') || ''
  const q = searchParams.get('q') || ''
  const sort = searchParams.get('sort') || 'recommend'
  const merchant = searchParams.get('merchant') || ''
  const page = Number(searchParams.get('page') || 1)

  useEffect(() => {
    api('/categories').then((data) => setCategories(data.items))
  }, [])

  useEffect(() => {
    setKeyword(q)
    setLoading(true)
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (q) params.set('q', q)
    if (sort) params.set('sort', sort)
    if (merchant) params.set('merchant', merchant)
    params.set('page', String(page))
    params.set('pageSize', '16')
    let active = true
    api(`/products?${params}`)
      .then((data) => {
        if (!active) return
        setProducts(data.items)
        setTotal(data.total)
        setTotalPages(data.totalPages)
      })
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [category, q, sort, merchant, page])

  const currentCategory = useMemo(() => categories.find((item) => item.slug === category), [categories, category])

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }

  function submitSearch(event) {
    event.preventDefault()
    updateParam('q', keyword.trim())
  }

  function clearFilters() {
    setSearchParams({})
    setKeyword('')
  }

  return (
    <div className="products-page">
      <div className="container breadcrumb">
        <Link to="/">首页</Link><ChevronRight size={14} /><span>{currentCategory?.name || (q ? `搜索“${q}”` : '全部商品')}</span>
      </div>

      <section className="catalog-hero container" style={{ '--catalog-accent': currentCategory?.color || '#fff0eb' }}>
        <div className="catalog-hero-copy">
          <span className="section-eyebrow">TUNAN CHANGGOU SELECTED STORE</span>
          <h1>{currentCategory ? currentCategory.name : q ? `找到与“${q}”相关的好物` : '认真挑选，值得拥有'}</h1>
          <p>{currentCategory?.description || '从日常灵感出发，挑选兼具好设计、好品质与好体验的生活好物。'}</p>
          <div className="catalog-stats"><span><strong>{total}</strong> 件精选好物</span><span><strong>4.9</strong> 平均评分</span><span><strong>24h</strong> 快速发货</span></div>
        </div>
        <div className="catalog-hero-art">
          <span className="catalog-orbit orbit-one" />
          <span className="catalog-orbit orbit-two" />
          {currentCategory ? <span className="catalog-art-icon"><CategoryIcon name={currentCategory.icon} size={72} /></span> : <Sparkles size={78} />}
          <b>{currentCategory?.name || 'TUNAN CHANGGOU'}</b>
        </div>
      </section>

      <div className="container catalog-layout">
        <aside className="filter-sidebar">
          <div className="filter-heading"><span><SlidersHorizontal size={18} /> 商品分类</span></div>
          <button type="button" className={!category ? 'active' : ''} onClick={() => updateParam('category', '')}>
            <span>全部商品</span><em>{categories.reduce((sum, item) => sum + item.productCount, 0)}</em>
          </button>
          {categories.map((item) => (
            <button type="button" key={item.id} className={category === item.slug ? 'active' : ''} onClick={() => updateParam('category', item.slug)}>
              <span><i style={{ background: item.color }}><CategoryIcon name={item.icon} size={15} /></i>{item.name}</span><em>{item.productCount}</em>
            </button>
          ))}
          <div className="filter-tip">
            <Sparkles size={19} />
            <strong>不知道怎么选？</strong>
            <p>看看买家的真实评价，跟着大家选更安心。</p>
            <Link to="/products?sort=rating">查看高分好物 <ArrowRight size={14} /></Link>
          </div>
        </aside>

        <div className="catalog-main">
          <div className="catalog-toolbar">
            <div className="catalog-search">
              <Search size={18} />
              <form onSubmit={submitSearch}><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="在当前分类中搜索" /><button type="submit">搜索</button></form>
            </div>
            <div className="sort-tabs">
              <button type="button" className={sort === 'recommend' ? 'active' : ''} onClick={() => updateParam('sort', 'recommend')}>综合</button>
              <button type="button" className={sort === 'sales' ? 'active' : ''} onClick={() => updateParam('sort', 'sales')}>销量</button>
              <button type="button" className={sort === 'newest' ? 'active' : ''} onClick={() => updateParam('sort', 'newest')}>新品</button>
              <button type="button" className={sort === 'priceAsc' ? 'active' : ''} onClick={() => updateParam('sort', 'priceAsc')}>价格 <ChevronDown size={13} /></button>
              <button type="button" className={sort === 'rating' ? 'active' : ''} onClick={() => updateParam('sort', 'rating')}>评分</button>
            </div>
            <span className="result-count">共 <b>{total}</b> 件</span>
          </div>

          {(category || q || merchant) && (
            <div className="active-filters">
              <span>已选条件</span>
              {category && <button type="button" onClick={() => updateParam('category', '')}>{currentCategory?.name || category} <X size={13} /></button>}
              {q && <button type="button" onClick={() => updateParam('q', '')}>“{q}” <X size={13} /></button>}
              {merchant && <button type="button" onClick={() => updateParam('merchant', '')}>兔南畅购自营 <X size={13} /></button>}
              <button type="button" className="clear-filter" onClick={clearFilters}>清空筛选</button>
            </div>
          )}

          {loading ? (
            <div className="product-grid product-grid-four">
              {Array.from({ length: 8 }).map((_, index) => <div className="product-skeleton" key={index}><span /><b /><i /><em /></div>)}
            </div>
          ) : products.length ? (
            <div className="product-grid product-grid-four">
              {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : (
            <div className="catalog-empty">
              <span><Search size={38} /></span>
              <h3>没有找到相关商品</h3>
              <p>试试更换关键词，或者看看其他分类。</p>
              <button type="button" className="button button-primary" onClick={clearFilters}>查看全部商品</button>
            </div>
          )}

          {totalPages > 1 && (
            <div className="pagination">
              <button type="button" disabled={page <= 1} onClick={() => updateParam('page', String(page - 1))}><ChevronLeft size={16} /></button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((value) => (
                <button type="button" key={value} className={value === page ? 'active' : ''} onClick={() => updateParam('page', String(value))}>{value}</button>
              ))}
              <button type="button" disabled={page >= totalPages} onClick={() => updateParam('page', String(page + 1))}><ChevronRight size={16} /></button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
