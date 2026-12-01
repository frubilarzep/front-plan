import type { Task, TaskFilters, TaskInput } from '../types'
import { client } from './client'
import { endpoints } from './endpoints'
import { unwrapList } from './utils'

/** El agente de IA puede tardar bastante más que una llamada normal. */
const AGENT_TIMEOUT_MS = 90_000

/** Límites del back (SubtaskBulkSerializer). */
export const SUBTASKS_MAX = 10

export const tasksApi = {
  async list(filters: TaskFilters = {}): Promise<Task[]> {
    // El back solo filtra por status; la categoría se filtra acá.
    const params: Record<string, string> = {}
    if (filters.status) params.status = filters.status
    const { data } = await client.get<Task[] | { results: Task[] }>(endpoints.tasks, { params })
    const tasks = unwrapList(data)
    return filters.category ? tasks.filter((t) => t.category === filters.category) : tasks
  },

  async get(id: number): Promise<Task> {
    const { data } = await client.get<Task>(endpoints.task(id))
    return data
  },

  async create(input: TaskInput): Promise<Task> {
    const { data } = await client.post<Task>(endpoints.tasks, input)
    return data
  },

  async update(id: number, input: Partial<TaskInput>): Promise<Task> {
    const { data } = await client.patch<Task>(endpoints.task(id), input)
    return data
  },

  async remove(id: number): Promise<void> {
    await client.delete(endpoints.task(id))
  },

  /**
   * Pide al agente de IA subtareas sugeridas. No las guarda: hay que confirmarlas
   * con saveSubtasks. Con el LLM real, el back además actualiza category,
   * ai_reasoning y analyzed_at de la tarea (recargarla para verlos).
   * Errores: 503 (agente no disponible) y 504 (timeout), con { detail }.
   */
  async suggestSubtasks(id: number): Promise<string[]> {
    const { data } = await client.post<{ suggestions: string[] }>(endpoints.suggestSubtasks(id), undefined, {
      timeout: AGENT_TIMEOUT_MS,
    })
    return data.suggestions
  },

  /** Reemplaza todas las subtareas de la tarea (1 a 10 títulos) y devuelve la tarea actualizada. */
  async saveSubtasks(id: number, titles: string[], suggestedByAi = false): Promise<Task> {
    const { data } = await client.post<Task>(endpoints.taskSubtasks(id), {
      titles,
      suggested_by_ai: suggestedByAi,
    })
    return data
  },
}
