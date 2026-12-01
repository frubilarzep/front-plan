import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { TaskFilters } from '../components/TaskFilters'
import { TaskList } from '../components/TaskList'
import { EmptyState, ErrorMessage, Loading } from '../components/StateViews'
import { useTasks } from '../hooks/useTasks'
import { TASK_CATEGORIES, TASK_STATUSES, type Task, type TaskCategory, type TaskFilters as Filters, type TaskStatus } from '../types'
import styles from '../styles/TaskList.module.css'

/** Lee los filtros desde la URL (?status=...&category=...), ignorando valores inválidos. */
function readFilters(params: URLSearchParams): Filters {
  const status = params.get('status') as TaskStatus | null
  const category = params.get('category') as TaskCategory | null
  return {
    status: status && TASK_STATUSES.includes(status) ? status : undefined,
    category: category && TASK_CATEGORIES.includes(category) ? category : undefined,
  }
}

export function TaskListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)
  const { tasks, loading, error, actionError, dismissActionError, reload, toggleStatus, removeTask } = useTasks(filters)

  const [toDelete, setToDelete] = useState<Task | null>(null)
  const [deleting, setDeleting] = useState(false)

  function handleFiltersChange(next: Filters) {
    const params = new URLSearchParams()
    if (next.status) params.set('status', next.status)
    if (next.category) params.set('category', next.category)
    setSearchParams(params)
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    await removeTask(toDelete)
    setDeleting(false)
    setToDelete(null)
  }

  const hasFilters = Boolean(filters.status || filters.category)

  return (
    <>
      <div className={styles.header}>
        <h1>Mis tareas</h1>
        <Link to="/tasks/new" className="btn btn-primary">
          + Nueva tarea
        </Link>
      </div>

      <TaskFilters value={filters} onChange={handleFiltersChange} />

      {actionError && <ErrorMessage message={actionError} onDismiss={dismissActionError} />}

      {loading && tasks.length === 0 ? (
        <Loading label="Cargando tareas…" />
      ) : error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : tasks.length === 0 ? (
        <EmptyState>
          {hasFilters ? (
            <>No hay tareas que coincidan con los filtros.</>
          ) : (
            <>
              Aún no tienes tareas. <Link to="/tasks/new">Crea la primera</Link>.
            </>
          )}
        </EmptyState>
      ) : (
        <>
          {loading && <Loading label="Actualizando…" />}
          <TaskList tasks={tasks} onToggle={toggleStatus} onDelete={setToDelete} />
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar tarea"
        message={`¿Seguro que quieres eliminar "${toDelete?.title ?? ''}"? También se eliminarán sus subtareas. Esta acción no se puede deshacer.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
