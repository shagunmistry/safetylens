import { ArrowUpRight, Info } from 'lucide-react'
import { LogoMark } from './Logo'

export function Footer() {
  return (
    <footer className="border-t border-brand-line bg-white">
      <div className="border-b border-brand-gold-line bg-brand-gold">
        <div className="mx-auto flex max-w-5xl items-start gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8a6413]" aria-hidden="true" />
          <p className="text-[13px] leading-6 text-[#5f4a16]">
            <span className="font-semibold text-[#44350e]">Disclaimer:</span> Data is sourced
            directly from the openFDA enforcement API and is provided for informational purposes
            only. It is not medical advice. Always follow official FDA or manufacturer guidance,
            and consult a qualified healthcare professional about your health.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-7 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <LogoMark className="h-8 w-8 rounded-md" iconClassName="h-4 w-4" />
            <p className="font-serif text-base font-semibold leading-tight text-brand-navy">
              SafetyLens
            </p>
          </div>

          <div className="flex flex-col gap-1 sm:items-end sm:gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-0 text-[13px] font-medium sm:gap-y-2">
              <a
                href="https://open.fda.gov/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 rounded-sm text-brand-blue underline decoration-brand-blue/30 underline-offset-4 transition-colors hover:text-brand-blue-dark hover:decoration-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:min-h-0"
              >
                openFDA
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 rounded-sm text-brand-blue underline decoration-brand-blue/30 underline-offset-4 transition-colors hover:text-brand-blue-dark hover:decoration-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:min-h-0"
              >
                FDA recalls
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <p className="text-xs text-brand-muted">
              SafetyLens is an independent tool and is not affiliated with the FDA.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
