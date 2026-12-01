import { useState, type FormEvent } from 'react'
import { parseApiError, type FieldErrors } from '../api/errors'
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  TASK_CATEGORIES,
  TASK_STATUSES,
  TITLE_MAX_LENGTH,
  type TaskCategory,
  type TaskInput,
  type TaskStatus,
} from '../types'
import styles from '../styles/TaskForm.module.css'
import { FieldError } from './FieldError'
import { ErrorMessage } from './StateViews'

interface Props {
  initial?: TaskInput
  submitLabel: string
  onSubmit: (values: TaskInput) => Promise<void>
  onCancel: () => void
}

const EMPTY: TaskInput = { title: '', description: '', status: 'pending', category: null }

function validate(values: TaskInput): FieldErrors {
  const errors: FieldErrors = {}
  const title = values.title.trim()
  if (!title) errors.title = ['El título es obligatorio.']
  else if (title.length > TITLE_MAX_LENGTH) errors.title = [`El título no puede superar ${TITLE_MAX_LENGTH} caracteres.`]
  return errors
}

export function TaskForm({ initial = EMPTY, submitLabel, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<TaskInput>(initial)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function update<K extends keyof TaskInput>(key: K, value: TaskInput[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    // Limpia el error del campo apenas el usuario lo corrige.
    if (fieldErrors[key]) setFieldErrors(({ [key]: _removed, ...rest }) => rest)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const errors = validate(values)
    setFieldErrors(errors)
    setFormError(null)
    if (Object.keys(errors).length) return

    setSubmitting(true)
    try {
      await onSubmit({ ...values, title: values.title.trim(), description: values.description.trim() })
    } catch (err) {
      const apiError = parseApiError(err)
      setFieldErrors(apiError.fieldErrors)
      // Errores de campos que el formulario no muestra van al mensaje general.
      const unknown = Object.entries(apiError.fieldErrors)
        .filter(([key]) => !(key in EMPTY))
        .map(([key, msgs]) => `${key}: ${msgs.join(' ')}`)
      setFormError([apiError.message, ...unknown].join(' '))
      setSubmitting(false)
    }
  }

  const titleLength = values.title.length
  const tooLong = titleLength > TITLE_MAX_LENGTH

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="task-title">Título *</label>
        <input
          id="task-title"
          value={values.title}
          onChange={(e) => update('title', e.target.value)}
          aria-invalid={Boolean(fieldErrors.title) || tooLong}
          aria-describedby="title-counter title-error"
          autoFocus
        />
        <span id="title-counter" className={`${styles.counter} ${tooLong ? styles.counterOver : ''}`}>
          {titleLength}/{TITLE_MAX_LENGTH}
        </span>
        <FieldError id="title-error" messages={fieldErrors.title} />
      </div>

      <div className="field">
        <label htmlFor="task-description">Descripción</label>
        <textarea
          id="task-description"
          value={values.description}
          onChange={(e) => update('description', e.target.value)}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby="description-error"
        />
        <FieldError id="description-error" messages={fieldErrors.description} />
      </div>

      <div className={styles.row}>
        <div className="field">
          <label htmlFor="task-status">Estado</label>
          <select
            id="task-status"
            value={values.status}
            onChange={(e) => update('status', e.target.value as TaskStatus)}
            aria-invalid={Boolean(fieldErrors.status)}
            aria-describedby="status-error"
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <FieldError id="status-error" messages={fieldErrors.status} />
        </div>

        <div className="field">
          <label htmlFor="task-category">Categoría</label>
          <select
            id="task-category"
            value={values.category ?? ''}
            onChange={(e) => update('category', (e.target.value || null) as TaskCategory | null)}
            aria-invalid={Boolean(fieldErrors.category)}
            aria-describedby="category-error"
          >
            <option value="">Sin categoría</option>
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
          <FieldError id="category-error" messages={fieldErrors.category} />
        </div>
      </div>

      {formError && <ErrorMessage message={formError} />}

      <div className={styles.actions}>
        <button type="button" className="btn" onClick={onCancel} disabled={submitting}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
