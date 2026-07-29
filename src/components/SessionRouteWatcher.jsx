import { useState, useEffect } from 'react'
import { useBlocker, useLocation, useNavigate } from 'react-router-dom'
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

// Muestra un modal de confirmación antes de salir de las páginas privadas (/home, etc.)
// hacia una página pública. Usa useBlocker de React Router para bloquear la navegación
// ANTES de que ocurra (el usuario se queda en la ruta protegida hasta confirmar).
// También detecta navegación directa por URL (full-page reload) desde una ruta protegida.
export default function SessionRouteWatcher() {
  const { session, signOut } = useAuth()
  const { viewAs } = useViewer()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [reloadPrompt, setReloadPrompt] = useState(false)

  // Marcar en sessionStorage cuando el usuario está en una ruta protegida.
  // Esto permite detectar si el usuario hizo un full-page reload/navegación directa
  // desde una ruta protegida hacia una pública.
  useEffect(() => {
    if (session && isProtected(pathname)) {
      sessionStorage.setItem('wasOnProtected', '1')
    }
  }, [pathname, session])

  // Al montar: detectar si el usuario hizo full-page navigation desde ruta protegida a pública
  // (ej: escribió https://www.uswiise.com/ en la barra de direcciones estando en /home)
  useEffect(() => {
    if (
      session &&
      !viewAs &&
      !isProtected(pathname) &&
      !pathname.startsWith('/login') &&
      !pathname.startsWith('/register') &&
      !pathname.startsWith('/admin') &&
      !pathname.startsWith('/external-callback') &&
      sessionStorage.getItem('wasOnProtected') === '1'
    ) {
      sessionStorage.removeItem('wasOnProtected')
      setReloadPrompt(true)
    } else if (!isProtected(pathname)) {
      sessionStorage.removeItem('wasOnProtected')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Bloquear navegación SPA de rutas protegidas a públicas usando la API oficial de React Router.
  // Esto intercepta la navegación ANTES de que ocurra: el usuario permanece en /home
  // y el modal se muestra encima de su página actual.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (!session || viewAs) return false
    const from = currentLocation.pathname
    const to = nextLocation.pathname
    if (to.startsWith('/admin') || to.startsWith('/external-callback')) return false
    return isProtected(from) && !isProtected(to)
  })

  const handleConfirm = async () => {
    setConfirming(true)
    sessionStorage.setItem('sessionClosed', '1')
    sessionStorage.removeItem('wasOnProtected')
    await signOut()
    if (blocker.state === 'blocked') {
      blocker.proceed()
    }
    if (reloadPrompt) {
      setReloadPrompt(false)
    }
    setConfirming(false)
  }

  const handleCancel = () => {
    if (blocker.state === 'blocked') {
      blocker.reset()
    }
    if (reloadPrompt) {
      setReloadPrompt(false)
      navigate('/home')
    }
  }

  const showModal = blocker.state === 'blocked' || reloadPrompt

  if (!showModal) return null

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
          Si sales del panel principal, tu sesión se cerrará automáticamente por seguridad y tendrás que ingresar tus credenciales nuevamente.
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={handleConfirm}
            disabled={confirming}
            className="w-full rounded-pill bg-red-600 py-3.5 font-semibold text-white transition-colors hover:bg-red-700 active:scale-[0.99] disabled:opacity-60"
          >
            {confirming ? 'Cerrando sesión…' : 'Sí, salir y cerrar sesión'}
          </button>
          <button
            onClick={handleCancel}
            disabled={confirming}
            className="w-full rounded-pill border border-black/15 py-3 font-semibold text-content-primary transition-colors hover:bg-bg-neutral"
          >
            Cancelar (Permanecer en mi cuenta)
          </button>
        </div>
      </div>
    </div>
  )
}
