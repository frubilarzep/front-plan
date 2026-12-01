/**
 * Todas las rutas de la API en un solo lugar.
 * Son relativas a VITE_API_URL (p. ej. http://localhost:8000/api).
 */
export const endpoints = {
  login: '/auth/token/',

  tasks: '/tasks/',
  task: (id: number) => `/tasks/${id}/`,
  analyzeTask: (id: number) => `/tasks/${id}/analyze/`,
  taskSubtasks: (taskId: number) => `/tasks/${taskId}/subtasks/`,
  taskAgentRuns: (taskId: number) => `/tasks/${taskId}/agent-runs/`,

  subtask: (id: number) => `/subtasks/${id}/`,
}
