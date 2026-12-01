import type { Subtask, SubtaskInput } from '../types'
import { client } from './client'
import { endpoints } from './endpoints'
import { unwrapList } from './utils'

export const subtasksApi = {
  async list(taskId: number): Promise<Subtask[]> {
    const { data } = await client.get<Subtask[] | { results: Subtask[] }>(endpoints.taskSubtasks(taskId))
    return unwrapList(data)
  },

  async create(taskId: number, input: SubtaskInput): Promise<Subtask> {
    const { data } = await client.post<Subtask>(endpoints.taskSubtasks(taskId), input)
    return data
  },

  async update(id: number, input: SubtaskInput): Promise<Subtask> {
    const { data } = await client.patch<Subtask>(endpoints.subtask(id), input)
    return data
  },

  async remove(id: number): Promise<void> {
    await client.delete(endpoints.subtask(id))
  },
}
