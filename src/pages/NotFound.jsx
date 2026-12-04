import { Link } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="container not-found">
      <span><Sparkles size={36} /></span>
      <strong>404</strong>
      <h1>不小心走进了兔南畅购的秘密基地</h1>
      <p>这个页面不存在，回到首页继续探索好物吧。</p>
      <Link to="/" className="button button-primary"><ArrowLeft size={17} /> 返回首页</Link>
    </div>
  )
}
