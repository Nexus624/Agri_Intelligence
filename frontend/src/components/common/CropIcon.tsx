import type { CropId } from '@/config/catalog'
import { cn } from '@/lib/utils'

/** Small original crop icons (inline SVG, decorative — always paired with a text label). */
export function CropIcon({ crop, className }: { crop: CropId; className?: string }) {
  if (crop === 'tomato') {
    return (
      <svg viewBox="0 0 48 48" aria-hidden className={cn('size-10', className)}>
        <circle cx="24" cy="27" r="16" fill="#e2412f" />
        <ellipse cx="18" cy="21" rx="4" ry="3" fill="#ff9a86" />
        <path d="M24 13 L19 9 L22 14 L15 13 L21 16 L24 19 L27 16 L33 13 L26 14 L29 9 Z" fill="#2f8f3c" />
        <path d="M24 13 V7" stroke="#2c6e2c" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    )
  }
  if (crop === 'onion') {
    return (
      <svg viewBox="0 0 48 48" aria-hidden className={cn('size-10', className)}>
        <path d="M24 8 C30 16 40 22 38 32 C36 40 30 43 24 43 C18 43 12 40 10 32 C8 22 18 16 24 8 Z" fill="#a8475e" />
        <path d="M24 10 C27 18 31 26 30 34 C29 40 26 43 24 43" stroke="#d98aa0" strokeWidth="2" fill="none" />
        <path d="M24 10 C21 18 17 26 18 34 C19 40 22 43 24 43" stroke="#8a3149" strokeWidth="2" fill="none" />
        <path d="M24 8 C23 5 24 3 26 2" stroke="#4f8a3a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M20 43 L18 46 M24 43 V46 M28 43 L30 46" stroke="#c8b08a" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  const leafy: CropId[] = ['spinach', 'coriander_leaves', 'cabbage', 'cauliflower', 'green_chilli', 'capsicum', 'okra', 'beans', 'green_peas']
  if (leafy.includes(crop)) {
    return (
      <svg viewBox="0 0 48 48" aria-hidden className={cn('size-10', className)}>
        <path d="M24 6 C36 10 42 20 40 32 C38 40 31 44 24 44 C17 44 10 40 8 32 C6 20 12 10 24 6 Z" fill="#3f9e4d" />
        <path d="M24 10 V40 M24 18 L15 14 M24 24 L33 19 M24 31 L16 28" stroke="#237a34" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    )
  }

  const roots: CropId[] = ['potato', 'carrot', 'beetroot', 'radish', 'sweet_potato', 'drumstick', 'brinjal', 'ridge_gourd', 'cucumber', 'bitter_gourd']
  if (roots.includes(crop)) {
    return (
      <svg viewBox="0 0 48 48" aria-hidden className={cn('size-10', className)}>
        <path d="M24 44 C14 38 10 26 14 18 C18 10 30 10 34 18 C38 26 34 38 24 44 Z" fill="#d97706" />
        <path d="M24 14 C22 6 18 4 15 3 M24 14 C26 6 30 4 33 3" stroke="#2f8f3c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M20 22 L22 32 M28 22 L26 32" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn('size-10', className)}>
      <circle cx="24" cy="28" r="15" fill="#e0a521" />
      <circle cx="19" cy="22" r="3.5" fill="#f7d98a" opacity="0.8" />
      <path d="M24 13 C22 7 24 4 28 2" stroke="#3f9e4d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M24 13 C28 8 33 7 37 8 C34 12 30 14 25 14 Z" fill="#4a9e45" />
    </svg>
  )
}
