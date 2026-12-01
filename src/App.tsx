import { useEffect, useState } from 'react'
import { apiGet, type Health } from './api'
import './App.css'

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiGet<Health>('/health/')
      .then(setHealth)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <main style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Plan</h1>
      <h2>Estado del backend</h2>
      {error && <p style={{ color: 'crimson' }}>No se pudo conectar: {error}</p>}
      {!error && !health && <p>Consultando…</p>}
      {health && (
        <p>
          API: <strong>{health.status}</strong> · Base de datos:{' '}
          <strong>{health.database}</strong>
        </p>
      )}
    </main>
  )
}

export default App
