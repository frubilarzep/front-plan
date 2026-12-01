import { Link, useParams } from 'react-router-dom'
import { AiBadge, CategoryBadge, StatusBadge } from '../components/Badges'
import { EmptyState, ErrorMessage, Loading } from '../components/StateViews'
import { SubtaskSuggester } from '../components/SubtaskSuggester'
import { useTask } from '../hooks/useTask'
import styles from '../styles/TaskDetail.module.css'
import { formatDateTime } from '../utils/format'

/** Detalle de una tarea (/tasks/:id): datos, análisis de IA y subtareas. */
export function TaskDetailPage() {
  const params = useParams()
  const id = Number(params.id)
  const { task, loading, error, reload, setTask } = useTask(Number.isInteger(id) ? id : null)

  const back = (
    <p>
      <Link to="/">← Volver</Link>
    </p>
  )

  if (!Number.isInteger(id)) {
    return (
      <>
        {back}
        <ErrorMessage message="La tarea solicitada no existe." />
      </>
    )
  }
  if (loading) return <>{back}<Loading label="Cargando tarea…" /></>
  if (error || !task) return <>{back}<ErrorMessage message={error ?? 'No se pudo cargar la tarea.'} onRetry={reload} /></>

  const subtasks = [...(task.subtasks ?? [])].sort((a, b) => a.position - b.position || a.id - b.id)
  const doneCount = subtasks.filter((s) => s.done).length

  return (
    <>
      {back}
      <header className={styles.header}>
        <h1 className={task.status === 'done' ? styles.titleDone : undefined}>{task.title}</h1>
        <Link to={`/tasks/${task.id}/edit`} className="btn">
          Editar
        </Link>
      </header>

      <div className={styles.badges}>
        <StatusBadge status={task.status} />
        <CategoryBadge category={task.category} />
        {task.analyzed_at && <AiBadge title={`Analizada el ${formatDateTime(task.analyzed_at)}`} />}
      </div>

      <section className={styles.section}>
        <h2>Descripción</h2>
        {task.description?.trim() ? (
          <p className={styles.description}>{task.description}</p>
        ) : (
          <p className={styles.muted}>Sin descripción.</p>
        )}
      </section>

      <section className={styles.section}>
        <h2>Análisis de IA</h2>
        {task.analyzed_at ? (
          <div className={styles.reasoning}>
            <p>{task.ai_reasoning?.trim() || 'La IA no dejó un razonamiento.'}</p>
            <p className={styles.meta}>Analizada el {formatDateTime(task.analyzed_at)}</p>
          </div>
        ) : (
          <p className={styles.muted}>Esta tarea aún no ha sido analizada por la IA.</p>
        )}
      </section>

      <section className={styles.section}>
        <h2>
          Subtareas{' '}
          {subtasks.length > 0 && (
            <span className={styles.count}>
              {doneCount}/{subtasks.length}
            </span>
          )}
        </h2>
        <SubtaskSuggester task={task} onTaskChange={(updated) => setTask(() => updated)} />
        {subtasks.length === 0 ? (
          <EmptyState>Esta tarea no tiene subtareas. Pídele sugerencias a la IA.</EmptyState>
        ) : (
          <ol className={styles.subtasks}>
            {subtasks.map((subtask) => (
              <li key={subtask.id} className={subtask.done ? styles.subtaskDone : undefined}>
                <input type="checkbox" checked={subtask.done} readOnly disabled aria-label={subtask.done ? 'Hecha' : 'Pendiente'} />
                <span className={styles.subtaskTitle}>{subtask.title}</span>
                {subtask.suggested_by_ai && <AiBadge label="IA" title="Sugerida por la IA" />}
              </li>
            ))}
          </ol>
        )}
      </section>

      <dl className={styles.dates}>
        <div>
          <dt>Creada</dt>
          <dd>{formatDateTime(task.created_at)}</dd>
        </div>
        <div>
          <dt>Actualizada</dt>
          <dd>{formatDateTime(task.updated_at)}</dd>
        </div>
      </dl>
    </>
  )
}
