import { ScanSearch } from 'lucide-react'
import { cn } from '../lib/cn'

interface LogoMarkProps {
  className?: string
  iconClassName?: string
}

export function LogoMark({ className, iconClassName }: LogoMarkProps) {
  return (
    <span
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-blue text-white',
        className,
      )}
      aria-hidden="true"
    >
      <ScanSearch className={cn('h-5 w-5', iconClassName)} strokeWidth={2.15} />
    </span>
  )
}
