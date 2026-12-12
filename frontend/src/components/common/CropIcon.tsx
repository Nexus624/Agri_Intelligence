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
