import { Link, Outlet } from 'react-router-dom'
import { USE_MOCK } from '../api/client'
import { useAuth } from '../hooks/useAuth'
import styles from '../styles/Layout.module.css'

export function Layout() {
  const { logout } = useAuth()
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          Plan
        </Link>
        {USE_MOCK && <span className={styles.mock}>Modo mock</span>}
        <button type="button" className="btn btn-ghost" onClick={logout}>
          Cerrar sesión
        </button>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
