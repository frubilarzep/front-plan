import { useCallback, useState } from 'react'
import { parseApiError } from '../api/errors'
import { tasksApi } from '../api/tasks'
import type { Task, TaskFilters, TaskStatus } from '../types'
import { useQuery } from './useQuery'

const EMPTY: Task[] = []

export function useTasks(filters: TaskFilters) {
  const { status, category } = filters
  const fetcher = useCallback(() => tasksApi.list({ status, category }), [status, category])
  const { data, loading, error, reload, setData } = useQuery(fetcher)

  /** Error de una acción puntual (toggle/eliminar) que no reemplaza la lista. */
  const [actionError, setActionError] = useState<string | null>(null)

  const replaceTask = useCallback(
    (id: number, patch: (t: Task) => Task) => setData((list) => list.map((t) => (t.id === id ? patch(t) : t))),
    [setData],
  )

  /** Cambia el status de inmediato en la UI y revierte si el PATCH falla. */
  const toggleStatus = useCallback(
    async (task: Task) => {
      const previous: TaskStatus = task.status
      const next: TaskStatus = previous === 'done' ? 'pending' : 'done'
      setActionError(null)
      replaceTask(task.id, (t) => ({ ...t, status: next }))
      try {
        const updated = await tasksApi.update(task.id, { status: next })
        replaceTask(task.id, () => updated)
      } catch (err) {
        replaceTask(task.id, (t) => ({ ...t, status: previous }))
        setActionError(`No se pudo actualizar "${task.title}": ${parseApiError(err).message}`)
      }
    },
    [replaceTask],
  )

  const removeTask = useCallback(
    async (task: Task) => {
      setActionError(null)
      try {
        await tasksApi.remove(task.id)
        setData((list) => list.filter((t) => t.id !== task.id))
      } catch (err) {
        setActionError(`No se pudo eliminar "${task.title}": ${parseApiError(err).message}`)
      }
    },
    [setData],
  )

  const dismissActionError = useCallback(() => setActionError(null), [])

  return {
    tasks: data ?? EMPTY,
    loading,
    error,
    actionError,
    dismissActionError,
    reload,
    toggleStatus,
    removeTask,
  }
}
