import { Link, useNavigate, useParams } from 'react-router-dom'
import { tasksApi } from '../api/tasks'
import { ErrorMessage, Loading } from '../components/StateViews'
import { TaskForm } from '../components/TaskForm'
import { useTask } from '../hooks/useTask'
import type { TaskInput } from '../types'

/** Página de creación (/tasks/new) y edición (/tasks/:id/edit). */
export function TaskFormPage() {
  const params = useParams()
  const id = params.id ? Number(params.id) : null
  const isEdit = id !== null
  const navigate = useNavigate()
  const { task, loading, error, reload } = useTask(id)

  async function handleSubmit(values: TaskInput) {
    const saved = isEdit ? await tasksApi.update(id, values) : await tasksApi.create(values)
    navigate(`/tasks/${saved.id}`)
  }

  const cancel = () => navigate(isEdit ? `/tasks/${id}` : '/')

  return (
    <>
      <p>
        <Link to={isEdit ? `/tasks/${id}` : '/'}>← Volver</Link>
      </p>
      <h1>{isEdit ? 'Editar tarea' : 'Nueva tarea'}</h1>

      {isEdit && loading ? (
        <Loading label="Cargando tarea…" />
      ) : isEdit && error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : (
        <TaskForm
          // key: reinicia el formulario si cambia la tarea cargada
          key={task?.id ?? 'new'}
          initial={
            task && {
              title: task.title,
              description: task.description ?? '',
              status: task.status,
              category: task.category,
            }
          }
          submitLabel={isEdit ? 'Guardar cambios' : 'Crear tarea'}
          onSubmit={handleSubmit}
          onCancel={cancel}
        />
      )}
    </>
  )
}
