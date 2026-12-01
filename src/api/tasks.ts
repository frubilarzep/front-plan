import type { Task, TaskFilters, TaskInput } from '../types'
import { client } from './client'
import { endpoints } from './endpoints'
import { unwrapList } from './utils'

/** El análisis con IA puede tardar bastante más que una llamada normal. */
const ANALYZE_TIMEOUT_MS = 90_000

export const tasksApi = {
  async list(filters: TaskFilters = {}): Promise<Task[]> {
    const params: Record<string, string> = {}
    if (filters.status) params.status = filters.status
    if (filters.category) params.category = filters.category
    const { data } = await client.get<Task[] | { results: Task[] }>(endpoints.tasks, { params })
    return unwrapList(data)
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

  async analyze(id: number): Promise<void> {
    await client.post(endpoints.analyzeTask(id), undefined, { timeout: ANALYZE_TIMEOUT_MS })
  },
}
