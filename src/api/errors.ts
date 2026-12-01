import axios from 'axios'

export type FieldErrors = Record<string, string[]>

export interface ApiError {
  /** Mensaje general para mostrar al usuario. */
  message: string
  /** Errores de validación por campo (respuesta 400 de DRF). */
  fieldErrors: FieldErrors
  status?: number
}

/** Convierte cualquier error (axios, red, JS) a un formato uniforme. */
export function parseApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return { message: error instanceof Error ? error.message : 'Error inesperado', fieldErrors: {} }
  }

  const status = error.response?.status
  const data: unknown = error.response?.data

  if (!error.response) {
    const message =
      error.code === 'ECONNABORTED'
        ? 'La solicitud tardó demasiado. Intenta de nuevo.'
        : 'No se pudo conectar con el servidor.'
    return { message, fieldErrors: {} }
  }

  const fieldErrors: FieldErrors = {}
  let message = defaultMessage(status)

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const [key, value] of Object.entries(data)) {
      const messages = Array.isArray(value) ? value.map(String) : [String(value)]
      if (key === 'detail' || key === 'non_field_errors' || key === 'error') {
        message = messages.join(' ')
      } else {
        fieldErrors[key] = messages
      }
    }
  } else if (Array.isArray(data)) {
    message = data.map(String).join(' ')
  }

  return { message, fieldErrors, status }
}

function defaultMessage(status?: number): string {
  switch (status) {
    case 400:
      return 'Revisa los datos ingresados.'
    case 401:
      return 'Tu sesión expiró. Inicia sesión de nuevo.'
    case 403:
      return 'No tienes permiso para esta acción.'
    case 404:
      return 'No se encontró el recurso.'
    default:
      return status && status >= 500 ? 'Error del servidor. Intenta más tarde.' : 'Ocurrió un error.'
  }
}
