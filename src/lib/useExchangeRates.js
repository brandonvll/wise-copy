import { useState, useEffect } from 'react'

// Fallback estáticas por si la API falla
const FALLBACK_RATES = {
  USD: 1, EUR: 0.872, GBP: 0.746, COP: 4050, MXN: 17.1, BRL: 5.05,
  ARS: 905, CLP: 945, AUD: 1.49, CAD: 1.36, JPY: 156, INR: 83.4,
  PHP: 61.02, BDT: 110, BWP: 13.6, BGN: 1.71, CNY: 7.24, KRW: 1340,
  CRC: 510, DKK: 6.5, AED: 3.67, EGP: 31, GEL: 2.65, GHS: 14.5,
  GIP: 0.746, HKD: 7.82, HUF: 355, IDR: 15700, ILS: 3.6, ISK: 137,
  JMD: 155, JOD: 0.71, KES: 155, KWD: 0.31, LKR: 310, MAD: 9.8,
  MYR: 4.7, NGN: 1550, NOK: 10.4, NZD: 1.61, PEN: 3.72, PKR: 280,
  PLN: 3.92, QAR: 3.64, RON: 4.36, RUB: 91, SAR: 3.75, SEK: 10.2,
  SGD: 1.33, THB: 35.2, TRY: 32, TWD: 31.8, UAH: 37.5, UGX: 3780,
  UYU: 38.5, VND: 25000, ZAR: 17.8, CZK: 22.1, CHF: 0.86, FJD: 2.23,
  GBP: 0.746, BWP: 13.6,
}

const CACHE_KEY = 'wise_exchange_rates'
const CACHE_DURATION = 60 * 60 * 1000 // 1 hora

function getCachedRates() {
  try {
    const cached = sessionStorage.getItem(CACHE_KEY)
    if (!cached) return null
    const { rates, timestamp } = JSON.parse(cached)
    if (Date.now() - timestamp < CACHE_DURATION) return rates
  } catch { /* ignore */ }
  return null
}

function setCachedRates(rates) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ rates, timestamp: Date.now() }))
  } catch { /* ignore */ }
}

/**
 * Hook que retorna tasas de cambio en vivo (relativas a 1 USD).
 * Cachea en sessionStorage por 1 hora.
 * @returns {{ rates: Record<string,number>, loading: boolean }}
 */
export function useExchangeRates() {
  const [rates, setRates] = useState(() => getCachedRates() || FALLBACK_RATES)
  const [loading, setLoading] = useState(!getCachedRates())

  useEffect(() => {
    const cached = getCachedRates()
    if (cached) {
      setRates(cached)
      setLoading(false)
      return
    }

    let active = true
    fetch('https://open.er-api.com/v6/latest/USD')
      .then((r) => r.json())
      .then((data) => {
        if (!active || data.result !== 'success') return
        const live = { ...FALLBACK_RATES, ...data.rates }
        setCachedRates(live)
        setRates(live)
      })
      .catch(() => {
        // silently keep fallback
      })
      .finally(() => active && setLoading(false))

    return () => { active = false }
  }, [])

  return { rates, loading }
}

/**
 * Obtiene la tasa (sync) del cache, útil fuera de React.
 */
export function getRatesSync() {
  return getCachedRates() || FALLBACK_RATES
}

export { FALLBACK_RATES }
