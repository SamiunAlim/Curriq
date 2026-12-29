import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

/** Numbers and dates in the current language, with Bangla numerals in Bangla. */
export function makeFmt(lang: string) {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB'
  const n = (v: number | null | undefined, digits = 1) => (v === null || v === undefined ? '–' : new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(v))
  const digits = (s: string) => (lang === 'bn' ? s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]) : s)
  return {
    n, digits,
    pct: (v: number | null | undefined, d = 0) => (v === null || v === undefined ? '–' : `${n(v, d)}%`),
    bdt: (v: number | null | undefined) => (v === null || v === undefined ? '–' : `৳${n(v, 0)}`),
    usd: (v: number) => (v >= 1e6 ? `US$${n(v / 1e6)}M` : `US$${n(v, 0)}`),
    date: (iso: string) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)),
    time: (iso: string) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso)),
  }
}
export function useFmt() { const { i18n } = useTranslation(); return useMemo(() => makeFmt(i18n.language), [i18n.language]) }
