import { useState, useEffect, useLayoutEffect, useRef } from 'react'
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

// Muestra un modal de confirmación antes de cerrar sesión al salir de las páginas privadas.
//
// Estrategia:
// 1. useLayoutEffect detecta transiciones protected→public ANTES de que useEffect
//    en otros componentes (como Login.jsx) pueda llamar signOut().
//    Pone un flag 'exitPending' en sessionStorage para bloquear signOuts prematuros.
// 2. Para navegación directa por URL (full-page reload), detecta el flag 'wasOnProtected'.
// 3. El modal se muestra encima de la página pública. La sesión sigue activa hasta confirmar.
export default function SessionRouteWatcher() {
  const { session, signOut } = useAuth()
  const { viewAs } = useViewer()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const prevPathRef = useRef(pathname)
  const [pendingTarget, setPendingTarget] = useState(null)
  const [returnPath, setReturnPath] = useState(null)
  const [reloadPrompt, setReloadPrompt] = useState(false)
  const [confirming, setConfirming] = useState(false)

  // ─── Marcar cuando el usuario está en una ruta protegida ───
  // Esto permite detectar full-page navigations (ej: escribir la URL en el navegador).
  useEffect(() => {
    if (session && isProtected(pathname)) {
      sessionStorage.setItem('wasOnProtected', '1')
    }
  }, [pathname, session])

  // ─── Detectar full-page reload desde ruta protegida a pública ───
  // (ej: el usuario escribió https://www.uswiise.com/ mientras estaba en /home)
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
      sessionStorage.setItem('exitPending', '1')
      setReloadPrompt(true)
    } else if (!isProtected(pathname)) {
      sessionStorage.removeItem('wasOnProtected')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Detectar navegación SPA de ruta protegida a pública ───
  // useLayoutEffect se ejecuta ANTES que useEffect de otros componentes (Login.jsx),
  // así podemos poner el flag 'exitPending' antes de que Login.jsx intente cerrar sesión.
  useLayoutEffect(() => {
    const prevPath = prevPathRef.current
    prevPathRef.current = pathname

    if (!session || viewAs) return
    if (pathname.startsWith('/admin') || pathname.startsWith('/external-callback')) return

    if (isProtected(prevPath) && !isProtected(pathname)) {
      sessionStorage.setItem('exitPending', '1')
      setReturnPath(prevPath)
      setPendingTarget(pathname)
    }
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Confirmar salida ───
  const handleConfirm = async () => {
    setConfirming(true)
    sessionStorage.removeItem('exitPending')
    sessionStorage.removeItem('wasOnProtected')
    sessionStorage.setItem('sessionClosed', '1')
    await signOut()
    setPendingTarget(null)
    setReturnPath(null)
    setReloadPrompt(false)
    setConfirming(false)
  }

  // ─── Cancelar: volver a la ruta protegida ───
  const handleCancel = () => {
    sessionStorage.removeItem('exitPending')
    setPendingTarget(null)
    setReloadPrompt(false)
    const back = returnPath || '/home'
    setReturnPath(null)
    navigate(back, { replace: true })
  }

  const showModal = pendingTarget !== null || reloadPrompt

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
