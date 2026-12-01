/**
 * Todas las rutas de la API en un solo lugar.
 * Son relativas a VITE_API_URL (p. ej. http://localhost:8000/api).
 * Contrato: back-plan (tasks/views.py), documentado en /api/docs/.
 */
export const endpoints = {
  login: '/auth/token/',

  tasks: '/tasks/',
  task: (id: number) => `/tasks/${id}/`,
  /** POST sin body → { suggestions: string[] }. No guarda las subtareas; con el LLM real también actualiza category/ai_reasoning/analyzed_at. */
  suggestSubtasks: (id: number) => `/tasks/${id}/suggest-subtasks/`,
  /** POST { titles, suggested_by_ai } → Task. Reemplaza todas las subtareas de la tarea. */
  taskSubtasks: (id: number) => `/tasks/${id}/subtasks/`,
}
