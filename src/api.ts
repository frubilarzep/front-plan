const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`)
  if (!response.ok) {
    throw new Error(`Error ${response.status} en ${path}`)
  }
  return response.json() as Promise<T>
}

export type Health = { status: string; database: string }
