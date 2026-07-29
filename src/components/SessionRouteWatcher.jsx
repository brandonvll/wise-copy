import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useViewer } from '../context/ViewAsContext.jsx'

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
  return PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(p + '/'))
}

// Cierra la sesión automáticamente cuando el usuario navega de una ruta privada (/home, etc.) a una página pública.
export default function SessionRouteWatcher() {
  const { session, signOut } = useAuth()
  const { viewAs } = useViewer()
  const { pathname } = useLocation()
  const prevPathRef = useRef(pathname)

  useEffect(() => {
    const prevPath = prevPathRef.current
    prevPathRef.current = pathname

    // No cerrar sesión si está en modo vista previa del admin o en rutas de admin/callback
    if (viewAs) return
    if (pathname.startsWith('/admin') || pathname.startsWith('/external-callback')) return

    // Si la ruta anterior era protegida y la actual es pública y existe sesión activa
    if (session && isProtected(prevPath) && !isProtected(pathname)) {
      sessionStorage.setItem('sessionClosed', '1')
      signOut()
    }
  }, [pathname, session, signOut, viewAs])

  return null
}
