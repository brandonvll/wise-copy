import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useViewer } from '../context/ViewAsContext.jsx'
import Icon from './Icon.jsx'

const PROTECTED_PREFIXES = [
  '/home',
  '/balances',
  '/cards',
  '/your-account',
  '/transactions',
  '/recipients',
  '/insights',
  '/payments',
  '/flows',
]

function isProtected(path) {
  if (!path) return false
  return PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(p + '/'))
}

// Muestra un modal de confirmación antes de salir de las páginas privadas (/home, etc.) hacia una página pública.
export default function SessionRouteWatcher() {
  const { session, signOut } = useAuth()
  const { viewAs } = useViewer()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const [pendingTarget, setPendingTarget] = useState(null)
  const prevPathRef = useRef(pathname)
  const isNavigatingAwayRef = useRef(false)

  // Escuchar clics en enlaces hacia páginas públicas desde rutas protegidas
  useEffect(() => {
    if (!session || viewAs) return

    const handleClick = (e) => {
      const anchor = e.target.closest('a')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#') || href.startsWith('javascript:')) return

      try {
        const targetUrl = new URL(href, window.location.origin)
        const targetPath = targetUrl.pathname

        // Si la ruta actual es protegida y el enlace va a una ruta pública externa al app privado
        if (isProtected(pathname) && !isProtected(targetPath) && !targetPath.startsWith('/admin')) {
          e.preventDefault()
          e.stopPropagation()
          setPendingTarget(targetPath)
        }
      } catch {
        // URL no parseable
      }
    }

    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [pathname, session, viewAs])

  // Escuchar navegación del navegador (botón atrás / adelante)
  useEffect(() => {
    const prevPath = prevPathRef.current
    prevPathRef.current = pathname

    if (!session || viewAs || isNavigatingAwayRef.current) return
    if (pathname.startsWith('/admin') || pathname.startsWith('/external-callback')) return

    // Si la ruta anterior era protegida y la actual es pública
    if (isProtected(prevPath) && !isProtected(pathname)) {
      window.history.pushState(null, '', prevPath)
      setPendingTarget(pathname)
    }
  }, [pathname, session, viewAs])

  const confirmExit = async () => {
    if (!pendingTarget) return
    isNavigatingAwayRef.current = true
    sessionStorage.setItem('sessionClosed', '1')
    await signOut()
    const target = pendingTarget
    setPendingTarget(null)
    navigate(target)
    setTimeout(() => {
      isNavigatingAwayRef.current = false
    }, 500)
  }

  const cancelExit = () => {
    setPendingTarget(null)
  }

  if (!pendingTarget) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-5 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <Icon name="warning" size={28} />
        </div>

        <h3 className="mb-2 text-center text-xl font-bold text-content-primary">
          ¿Estás seguro de que deseas salir?
        </h3>

        <p className="mb-6 text-center text-sm leading-relaxed text-content-secondary">
          Si sales del panel principal hacia una página pública, tu sesión se cerrará automáticamente por seguridad y tendrás que ingresar tus credenciales nuevamente.
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={confirmExit}
            className="w-full rounded-pill bg-red-600 py-3.5 font-semibold text-white transition-colors hover:bg-red-700 active:scale-[0.99]"
          >
            Sí, salir y cerrar sesión
          </button>
          <button
            onClick={cancelExit}
            className="w-full rounded-pill border border-black/15 py-3 font-semibold text-content-primary transition-colors hover:bg-bg-neutral"
          >
            Cancelar (Permanecer en mi cuenta)
          </button>
        </div>
      </div>
    </div>
  )
}
