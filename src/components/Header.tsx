import { LogoMark } from './Logo'

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-t-[3px] border-brand-blue border-b border-b-brand-line bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex min-h-11 min-w-0 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          <LogoMark />
          <span className="block font-serif text-[20px] font-semibold leading-none tracking-[-0.01em] text-brand-navy sm:text-[22px]">
            SafetyLens
          </span>
        </a>
      </div>
    </header>
  )
}
