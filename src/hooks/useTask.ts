import { useCallback } from 'react'
import { tasksApi } from '../api/tasks'
import { useQuery } from './useQuery'

export function useTask(id: number | null) {
  const fetcher = useCallback(() => tasksApi.get(id as number), [id])
  const { data, loading, error, reload, setData } = useQuery(id === null ? null : fetcher)
  return { task: data, loading, error, reload, setTask: setData }
}
