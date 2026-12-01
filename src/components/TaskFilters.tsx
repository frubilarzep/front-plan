import { CATEGORY_LABELS, STATUS_LABELS, TASK_CATEGORIES, TASK_STATUSES, type TaskFilters as Filters } from '../types'
import styles from '../styles/TaskList.module.css'

interface Props {
  value: Filters
  onChange: (filters: Filters) => void
}

export function TaskFilters({ value, onChange }: Props) {
  const hasFilters = Boolean(value.status || value.category)
  return (
    <div className={styles.filters}>
      <label className="field">
        <span>Estado</span>
        <select
          value={value.status ?? ''}
          onChange={(e) => onChange({ ...value, status: (e.target.value || undefined) as Filters['status'] })}
        >
          <option value="">Todos</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Categoría</span>
        <select
          value={value.category ?? ''}
          onChange={(e) => onChange({ ...value, category: (e.target.value || undefined) as Filters['category'] })}
        >
          <option value="">Todas</option>
          {TASK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>
      {hasFilters && (
        <button type="button" className="btn btn-ghost btn-small" onClick={() => onChange({})}>
          Limpiar filtros
        </button>
      )}
    </div>
  )
}
