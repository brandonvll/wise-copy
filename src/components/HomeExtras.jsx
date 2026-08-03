import { useState, useEffect, useRef, useMemo } from 'react'
import Icon from './Icon.jsx'
import CurrencyPicker from './CurrencyPicker.jsx'
import { useExchangeRates } from '../lib/useExchangeRates.js'

const money = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Genera una curva orgánica de la tasa de cambio basada en la tasa actual y el par de divisas (from_to).
 */
function generateSeries(baseRate, from = 'USD', to = 'PHP', length = 28) {
  let seed = 0
  const pair = `${from}_${to}`
  for (let i = 0; i < pair.length; i++) {
    seed = (seed << 5) - seed + pair.charCodeAt(i)
    seed |= 0
  }

  const points = []
  const volatility = baseRate * 0.02 // Fluctación histórica típica ~2%

  for (let i = 0; i < length; i++) {
    const t = i / (length - 1)
    const wave = Math.sin(i * 0.7 + seed) * 0.45 +
                 Math.cos(i * 1.4 + seed * 2) * 0.35 +
                 Math.sin(i * 2.5 + seed * 3) * 0.2
    
    const trend = (t - 0.5) * 0.4 * (Math.abs(seed) % 2 === 0 ? 1 : -1)
    const val = Math.max(0.0001, baseRate + (wave + trend) * volatility)
    points.push(val)
  }
  // Asegura que el último punto coincida exactamente con la tasa actual
  points[points.length - 1] = baseRate
  return points
}

const yellowCards = [
  { key: 'connect', title: 'Connect your bank account for easy payment', icon: 'link' },
  { key: 'schedule', title: 'Schedule your transfer', icon: 'calendarCheck' },
  { key: 'autoconvert', title: 'Auto convert', icon: 'refresh' },
]

/** Animated SVG chart line with dynamic path & dot pinned to the exact end point */
function AnimatedChart({ series, width = 600, height = 200 }) {
  const pathRef = useRef(null)
  const [drawn, setDrawn] = useState(false)

  const min = Math.min(...series)
  const max = Math.max(...series)
  const range = max - min || 0.0001

  // Márgenes internos para que la línea y el punto no queden cortados
  const paddingRight = 16
  const paddingY = 16
  const drawWidth = width - paddingRight
  const drawHeight = height - paddingY * 2

  // Puntos SVG (x, y)
  const points = series.map((v, i) => {
    const x = (i / (series.length - 1)) * drawWidth
    const y = paddingY + (1 - (v - min) / range) * drawHeight
    return { x, y }
  })

  // String de comando path (M x,y L x,y ...)
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const fillD = `${pathD} L ${drawWidth.toFixed(1)},${height} L 0,${height} Z`

  // Coordenadas exactas del punto final (en el extremo derecho de la línea)
  const lastPoint = points[points.length - 1]

  // Animación de dibujado cada vez que cambie la serie
  useEffect(() => {
    setDrawn(false)
    const el = pathRef.current
    if (!el) return
    const len = el.getTotalLength()
    el.style.strokeDasharray = `${len}`
    el.style.strokeDashoffset = `${len}`
    el.getBoundingClientRect() // reflow
    el.style.transition = 'stroke-dashoffset 1.2s ease-out'
    el.style.strokeDashoffset = '0'

    const timer = setTimeout(() => setDrawn(true), 1250)
    return () => clearTimeout(timer)
  }, [series])

  // Etiquetas del eje Y
  const topLabel = max > 100 ? max.toFixed(2) : max > 1 ? max.toFixed(4) : max.toFixed(6)
  const midLabel = ((min + max) / 2) > 100 ? ((min + max) / 2).toFixed(2) : ((min + max) / 2).toFixed(4)
  const bottomLabel = min > 100 ? min.toFixed(2) : min > 1 ? min.toFixed(4) : min.toFixed(6)

  return (
    <div className="relative pr-12">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-44 w-full overflow-visible">
        <defs>
          <linearGradient id="chartFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9fe870" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#9fe870" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* Línea discontinua media */}
        <line
          x1="0" y1={height / 2} x2={drawWidth} y2={height / 2}
          stroke="rgba(0,0,0,0.12)" strokeDasharray="5 5"
          vectorEffect="non-scaling-stroke"
        />

        {/* Relleno sombreado degradado */}
        {drawn && (
          <path
            d={fillD}
            fill="url(#chartFillGrad)"
            className="animate-fadeIn"
          />
        )}

        {/* Línea principal oscura */}
        <path
          ref={pathRef}
          d={pathD}
          fill="none"
          stroke="#163300"
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Punto verde pulsante EXACTAMENTE al final de la línea */}
        {lastPoint && (
          <g transform={`translate(${lastPoint.x}, ${lastPoint.y})`}>
            <circle r="7" fill="#163300" opacity="0.3" className="animate-ping" />
            <circle r="4" fill="#163300" />
            <circle r="2" fill="#9fe870" />
          </g>
        )}
      </svg>

      {/* Etiquetas Y a la derecha */}
      <span className="absolute right-0 top-1 -translate-y-1/2 text-xs font-semibold text-content-secondary">{topLabel}</span>
      <span className="absolute right-0 top-1/2 -translate-y-1/2 text-xs font-semibold text-content-secondary">{midLabel}</span>
      <span className="absolute bottom-1 right-0 translate-y-1/2 text-xs font-semibold text-content-secondary">{bottomLabel}</span>
    </div>
  )
}

export default function HomeExtras() {
  const { rates } = useExchangeRates()
  const currencies = useMemo(() => Object.keys(rates).sort(), [rates])

  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('PHP')
  const [amount, setAmount] = useState('1,000.00')
  const [showInterest, setShowInterest] = useState(true)
  const [cards, setCards] = useState(yellowCards.map((c) => c.key))

  const effectiveRate = useMemo(() => (rates[to] || 1) / (rates[from] || 1), [from, to, rates])
  const numAmount = Number(String(amount).replace(/[^0-9.]/g, '')) || 0
  const result = money(numAmount * effectiveRate)

  // Genera serie específica para el par de divisas actual (from -> to)
  const series = useMemo(() => generateSeries(effectiveRate, from, to), [effectiveRate, from, to])

  // Micro-fluctuación continua para simular mercado vivo
  const [liveSeries, setLiveSeries] = useState(series)
  useEffect(() => {
    setLiveSeries(series)
  }, [series])

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveSeries((prev) => {
        if (!prev || prev.length === 0) return prev
        const copy = [...prev]
        const last = copy[copy.length - 1]
        const jitter = last * (1 + (Math.random() - 0.5) * 0.0006)
        copy[copy.length - 1] = jitter
        return copy
      })
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  const swapCurrencies = () => {
    setFrom(to)
    setTo(from)
  }

  const fmtRateDisplay = (r) => (r > 100 ? r.toFixed(2) : r > 1 ? r.toFixed(4) : r.toFixed(6))

  return (
    <div className="mt-12 space-y-12">
      {/* Introducing Interest */}
      {showInterest && (
        <section>
          <h2 className="mb-4 text-2xl font-bold text-content-primary">Introducing Interest</h2>
          <div className="relative flex aspect-square w-full max-w-sm flex-col overflow-hidden rounded-card-lg bg-[#3a1f22] p-7 text-white">
            <div className="pointer-events-none absolute -bottom-10 -right-8 h-56 w-56 rounded-full bg-gradient-to-tr from-rose-100 via-amber-100 to-transparent opacity-90 blur-2xl" />
            <img src="/foreground.jpg" alt="" className="pointer-events-none absolute -bottom-4 right-0 w-3/5 object-contain mix-blend-multiply" />
            <button onClick={() => setShowInterest(false)} aria-label="Cerrar" className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-lg leading-none text-white">×</button>
            <h3 className="relative z-10 font-display text-3xl font-black uppercase leading-tight text-[#f4ebda]">Earn 3.14% APY on your USD</h3>
            <p className="mt-2 font-semibold">Start earning interest</p>
            <div className="relative z-10 mt-auto flex items-center gap-3">
              <button className="rounded-pill bg-white/85 px-5 py-2.5 font-semibold text-content-primary">Learn more</button>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bright-green text-forest"><Icon name="arrowRight" size={22} /></span>
            </div>
          </div>
        </section>
      )}

      {/* Transfer calculator */}
      <section>
        <h2 className="mb-4 text-2xl font-bold text-content-primary">Transfer calculator</h2>
        <div className="rounded-card-lg bg-bg-neutral p-6">
          <p className="mb-5 text-xl font-bold text-content-primary">1 {from} = {fmtRateDisplay(effectiveRate)} {to}</p>
          <div className="grid gap-6 md:grid-cols-2">
            {/* gráfico animado */}
            <div>
              <AnimatedChart series={liveSeries} width={600} height={200} />
              <div className="mt-3 flex justify-between text-xs text-content-tertiary pr-12">
                <span>{new Date(Date.now() - 30 * 86400000).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}</span>
                <span>Today</span>
              </div>
            </div>

            {/* conversor */}
            <div>
              <div className="relative rounded-2xl bg-white">
                <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-3.5">
                  <input value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full bg-transparent text-lg font-bold text-content-primary outline-none" />
                  <CurrencyPicker value={from} onChange={setFrom} currencies={currencies} />
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <span className="text-lg font-bold text-content-primary">{result}</span>
                  <CurrencyPicker value={to} onChange={setTo} currencies={currencies} />
                </div>
                <button
                  onClick={swapCurrencies}
                  aria-label="Intercambiar divisas"
                  className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-content-secondary ring-1 ring-black/10 transition-transform hover:scale-110 active:scale-95"
                >
                  ⇅
                </button>
              </div>
              <div className="mt-3 flex rounded-2xl bg-white">
                <div className="flex-1 border-r border-black/10 px-4 py-3 text-center">
                  <p className="text-sm text-content-secondary">Includes fees <Icon name="help" size={13} className="inline align-text-bottom text-content-tertiary" /></p>
                  <p className="font-semibold text-content-primary">0.00 {from}</p>
                </div>
                <div className="flex-1 px-4 py-3 text-center">
                  <p className="text-sm text-content-secondary">Should arrive</p>
                  <p className="font-semibold text-content-primary">In 5 hours</p>
                </div>
              </div>
              <button className="btn-primary mt-3 w-full py-3.5">Send</button>
            </div>
          </div>
        </div>
      </section>

      {/* Get exchange rate updates */}
      <button className="flex w-full items-center gap-4 rounded-card-lg py-2 text-left">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bg-neutral text-content-primary"><Icon name="bell" size={22} /></span>
        <span className="flex-1 font-bold text-content-primary">Get exchange rate updates</span>
        <Icon name="chevronRight" size={20} className="text-content-tertiary" />
      </button>

      {/* Do more with Wise */}
      {cards.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-bold text-content-primary">Do more with Wise</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {yellowCards.filter((c) => cards.includes(c.key)).map((c) => (
              <div key={c.key} className="relative aspect-square overflow-hidden rounded-card-lg bg-[#f6e000] p-4">
                <button onClick={() => setCards(cards.filter((k) => k !== c.key))} aria-label="Cerrar" className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/10 text-base leading-none text-content-primary">×</button>
                <h3 className="max-w-[90%] text-sm font-bold leading-tight text-content-primary sm:text-base">{c.title}</h3>
                <Icon name="link" size={40} className="absolute bottom-3 right-3 text-content-primary/25" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Your money, protected */}
      <div className="border-t border-black/5 pt-10 text-center">
        <p className="mb-1 flex items-center justify-center gap-2 font-bold text-content-primary"><Icon name="shield" size={20} className="text-forest" /> Your money, protected</p>
        <p className="mb-4 text-content-secondary">We promise to protect every penny with cutting-edge tech and any time customer support.</p>
        <button className="rounded-pill bg-bg-neutral px-6 py-2.5 font-semibold text-content-primary hover:bg-black/10">Learn more</button>
      </div>
    </div>
  )
}
