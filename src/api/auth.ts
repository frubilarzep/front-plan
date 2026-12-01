import { client } from './client'
import { endpoints } from './endpoints'
import { tokenStorage } from './token'

export interface LoginCredentials {
  username: string
  password: string
}

/** Asume JWT estilo SimpleJWT: POST { username, password } → { access, refresh }. */
export async function login(credentials: LoginCredentials): Promise<void> {
  const { data } = await client.post<{ access: string; refresh?: string }>(endpoints.login, credentials)
  tokenStorage.set(data.access)
}

export function logout(): void {
  tokenStorage.clear()
}

export function isAuthenticated(): boolean {
  return tokenStorage.get() !== null
}
