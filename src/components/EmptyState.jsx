import { PackageOpen } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EmptyState({ title = '这里还空空的', description = '去逛逛，遇见喜欢的商品吧', action = '去逛逛', to = '/products' }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><PackageOpen size={34} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {to && <Link to={to} className="button button-primary">{action}</Link>}
    </div>
  )
}
