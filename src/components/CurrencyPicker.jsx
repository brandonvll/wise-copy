import { useState, useRef, useEffect } from 'react'
import Icon from './Icon.jsx'

// Mapa completo de código de divisa → { nombre en español, bandera ISO }
const CURRENCY_META = {
  AED: { name: 'Dírham de los Emiratos Árabes Unidos', flag: 'ae' },
  ARS: { name: 'Peso argentino', flag: 'ar' },
  AUD: { name: 'Dólar australiano', flag: 'au' },
  BDT: { name: 'Taka bangladesí', flag: 'bd' },
  BGN: { name: 'Lev búlgaro', flag: 'bg' },
  BRL: { name: 'Real brasileño', flag: 'br' },
  BWP: { name: 'Pula botsuano', flag: 'bw' },
  CAD: { name: 'Dólar canadiense', flag: 'ca' },
  CHF: { name: 'Franco suizo', flag: 'ch' },
  CLP: { name: 'Peso chileno', flag: 'cl' },
  CNY: { name: 'Yuan chino', flag: 'cn' },
  COP: { name: 'Peso colombiano', flag: 'co' },
  CRC: { name: 'Colón costarricense', flag: 'cr' },
  CZK: { name: 'Corona checa', flag: 'cz' },
  DKK: { name: 'Corona danesa', flag: 'dk' },
  EGP: { name: 'Libra egipcia', flag: 'eg' },
  EUR: { name: 'Euro', flag: 'eu' },
  FJD: { name: 'Dólar fiyiano', flag: 'fj' },
  GBP: { name: 'Libra esterlina', flag: 'gb' },
  GEL: { name: 'Lari georgiano', flag: 'ge' },
  GHS: { name: 'Cedi ghanés', flag: 'gh' },
  GIP: { name: 'Libra gibraltareña', flag: 'gi' },
  HKD: { name: 'Dólar de Hong Kong', flag: 'hk' },
  HUF: { name: 'Forinto húngaro', flag: 'hu' },
  IDR: { name: 'Rupia indonesia', flag: 'id' },
  ILS: { name: 'Shekel israelí', flag: 'il' },
  INR: { name: 'Rupia india', flag: 'in' },
  JPY: { name: 'Yen japonés', flag: 'jp' },
  KES: { name: 'Chelín keniata', flag: 'ke' },
  KRW: { name: 'Won surcoreano', flag: 'kr' },
  LKR: { name: 'Rupia de Sri Lanka', flag: 'lk' },
  MAD: { name: 'Dírham marroquí', flag: 'ma' },
  MXN: { name: 'Peso mexicano', flag: 'mx' },
  MYR: { name: 'Ringgit malayo', flag: 'my' },
  NGN: { name: 'Naira nigeriana', flag: 'ng' },
  NOK: { name: 'Corona noruega', flag: 'no' },
  NPR: { name: 'Rupia nepalí', flag: 'np' },
  NZD: { name: 'Dólar neozelandés', flag: 'nz' },
  PEN: { name: 'Sol peruano', flag: 'pe' },
  PHP: { name: 'Peso filipino', flag: 'ph' },
  PKR: { name: 'Rupia pakistaní', flag: 'pk' },
  PLN: { name: 'Zloty polaco', flag: 'pl' },
  QAR: { name: 'Riyal catarí', flag: 'qa' },
  RON: { name: 'Leu rumano', flag: 'ro' },
  SAR: { name: 'Riyal saudí', flag: 'sa' },
  SEK: { name: 'Corona sueca', flag: 'se' },
  SGD: { name: 'Dólar de Singapur', flag: 'sg' },
  THB: { name: 'Baht tailandés', flag: 'th' },
  TRY: { name: 'Lira turca', flag: 'tr' },
  TWD: { name: 'Dólar taiwanés', flag: 'tw' },
  UAH: { name: 'Grivna ucraniana', flag: 'ua' },
  UGX: { name: 'Chelín ugandés', flag: 'ug' },
  USD: { name: 'Dólar estadounidense', flag: 'us' },
  UYU: { name: 'Peso uruguayo', flag: 'uy' },
  VND: { name: 'Dong vietnamita', flag: 'vn' },
  ZAR: { name: 'Rand sudafricano', flag: 'za' },
  ZMW: { name: 'Kwacha zambiano', flag: 'zm' },
  PAB: { name: 'Balboa panameño', flag: 'pa' },
  TZS: { name: 'Chelín tanzano', flag: 'tz' },
  ISK: { name: 'Corona islandesa', flag: 'is' },
  JMD: { name: 'Dólar jamaiquino', flag: 'jm' },
  JOD: { name: 'Dinar jordano', flag: 'jo' },
  KWD: { name: 'Dinar kuwaití', flag: 'kw' },
  RUB: { name: 'Rublo ruso', flag: 'ru' },
}

const POPULAR = ['EUR', 'GBP', 'USD', 'COP', 'MXN', 'BRL']

/**
 * CurrencyPicker — dropdown elegante con búsqueda, divisas populares y todas las divisas.
 *
 * @param {{ value: string, onChange: (code: string) => void, currencies?: string[] }} props
 */
export default function CurrencyPicker({ value, onChange, currencies }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef(null)
  const searchRef = useRef(null)

  // Lista de divisas disponibles (filtrada si viene prop)
  const allCurrencies = (currencies || Object.keys(CURRENCY_META)).sort()

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  // Focus search on open
  useEffect(() => {
    if (open && searchRef.current) {
      searchRef.current.focus()
    }
  }, [open])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open])

  const meta = CURRENCY_META[value] || { name: value, flag: 'un' }

  // Filter
  const q = search.toLowerCase().trim()
  const matchCurrency = (code) => {
    const m = CURRENCY_META[code]
    if (!m) return code.toLowerCase().includes(q)
    return code.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
  }

  const popularFiltered = POPULAR.filter((c) => allCurrencies.includes(c) && matchCurrency(c))
  const allFiltered = allCurrencies.filter((c) => matchCurrency(c))

  const handleSelect = (code) => {
    onChange(code)
    setOpen(false)
    setSearch('')
  }

  const CurrencyRow = ({ code, selected }) => {
    const m = CURRENCY_META[code] || { name: code, flag: 'un' }
    return (
      <button
        onClick={() => handleSelect(code)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-bg-neutral"
      >
        <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full">
          <img
            src={`https://flagcdn.com/w80/${m.flag}.png`}
            alt=""
            className="h-full w-full object-cover"
          />
        </span>
        <span className="flex-1">
          <span className="font-bold text-content-primary">{code}</span>{' '}
          <span className="text-content-secondary">{m.name}</span>
        </span>
        {selected && (
          <Icon name="check" size={18} className="shrink-0 text-forest" stroke={2.5} />
        )}
      </button>
    )
  }

  return (
    <div className="relative" ref={containerRef}>
      {/* Trigger pill */}
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 rounded-full bg-bg-neutral py-2 pl-2 pr-3 transition-shadow hover:ring-2 hover:ring-forest/20"
        aria-label="Selecciona una divisa"
      >
        <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full">
          <img
            src={`https://flagcdn.com/w80/${meta.flag}.png`}
            alt=""
            className="h-full w-full object-cover"
          />
        </span>
        <span className="text-lg font-semibold text-content-primary">{value}</span>
        <Icon
          name="chevronDown"
          size={18}
          className={`text-content-primary transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <>
          {/* Backdrop for mobile */}
          <div className="fixed inset-0 z-40 bg-black/20 md:hidden" onClick={() => { setOpen(false); setSearch('') }} />

          <div
            className="absolute left-0 top-full z-50 mt-2 w-[340px] max-w-[90vw] overflow-hidden rounded-2xl bg-white shadow-2xl ring-2 ring-forest/15"
            style={{ maxHeight: '420px' }}
          >
            {/* Search */}
            <div className="border-b border-black/5 p-3">
              <div className="flex items-center gap-2 rounded-xl border-2 border-forest/20 px-3 py-2.5 focus-within:border-forest">
                <Icon name="search" size={20} className="shrink-0 text-content-tertiary" />
                <input
                  ref={searchRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Indica una divisa/país"
                  className="w-full bg-transparent text-sm text-content-primary outline-none placeholder:text-content-tertiary"
                />
              </div>
            </div>

            <div className="overflow-y-auto" style={{ maxHeight: '350px' }}>
              {/* Divisas populares */}
              {!q && popularFiltered.length > 0 && (
                <>
                  <p className="px-4 pb-1 pt-3 text-sm font-bold text-content-primary">Divisas populares</p>
                  <div className="border-b border-black/5 pb-1">
                    {popularFiltered.map((c) => (
                      <CurrencyRow key={c} code={c} selected={c === value} />
                    ))}
                  </div>
                </>
              )}

              {/* Todas las divisas */}
              <p className="px-4 pb-1 pt-3 text-sm font-bold text-content-primary">
                {q ? 'Resultados' : 'Todas las divisas'}
              </p>
              {allFiltered.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-content-tertiary">
                  No se encontraron divisas
                </p>
              ) : (
                allFiltered.map((c) => (
                  <CurrencyRow key={c} code={c} selected={c === value} />
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Exporta la metadata para que otros componentes puedan usarla.
 */
export { CURRENCY_META }
