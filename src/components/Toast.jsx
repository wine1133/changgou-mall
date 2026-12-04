import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useShop } from '../context/ShopContext'

export default function Toast() {
  const { toast } = useShop()
  if (!toast) return null
  const Icon = toast.type === 'warning' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2
  return (
    <div className={`toast toast-${toast.type}`} key={toast.id}>
      <Icon size={19} />
      <span>{toast.message}</span>
      <X size={15} />
    </div>
  )
}
