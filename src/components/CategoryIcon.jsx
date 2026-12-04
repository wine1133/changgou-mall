import {
  Apple, Armchair, CookingPot, Dumbbell, Laptop, Shirt, Smartphone, Sparkles
} from 'lucide-react'

const iconMap = {
  Smartphone, Laptop, CookingPot, Shirt, Sparkles, Apple, Dumbbell, Armchair
}

export default function CategoryIcon({ name, size = 22 }) {
  const Icon = iconMap[name] || Sparkles
  return <Icon size={size} strokeWidth={1.8} />
}
