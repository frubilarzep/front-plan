import type { AgentRun } from '../types'
import { client } from './client'
import { endpoints } from './endpoints'
import { unwrapList } from './utils'

export const agentRunsApi = {
  async list(taskId: number): Promise<AgentRun[]> {
    const { data } = await client.get<AgentRun[] | { results: AgentRun[] }>(endpoints.taskAgentRuns(taskId))
    return unwrapList(data)
  },
}
