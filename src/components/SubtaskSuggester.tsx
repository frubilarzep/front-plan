import { useId, useRef, useState } from 'react'
import { parseApiError } from '../api/errors'
import { SUBTASKS_MAX, tasksApi } from '../api/tasks'
import type { Task } from '../types'
import styles from '../styles/SubtaskSuggester.module.css'
import { ErrorMessage, Loading } from './StateViews'

/** Mismo límite que el back (SubtaskBulkSerializer: CharField(max_length=200)). */
const SUBTASK_TITLE_MAX = 200

interface Suggestion {
  key: number
  title: string
  selected: boolean
}

type Phase = 'idle' | 'suggesting' | 'review' | 'saving'

interface Props {
  task: Task
  /** Recibe la tarea actualizada (tras guardar, o la categoría/razonamiento que dejó la IA). */
  onTaskChange: (task: Task) => void
}

/**
 * Pide subtareas a la IA, deja revisarlas/editarlas y guarda las elegidas.
 * Flujo del back: POST suggest-subtasks (no guarda) → POST subtasks (reemplaza todas).
 */
export function SubtaskSuggester({ task, onTaskChange }: Props) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [error, setError] = useState<string | null>(null)
  const [savedCount, setSavedCount] = useState<number | null>(null)
  const headingId = useId()
  /** Sube con cada guardado: evita que un refresco viejo pise la tarea recién guardada. */
  const saveGeneration = useRef(0)

  const selected = suggestions.filter((s) => s.selected)
  const selectedTitles = selected.map((s) => s.title.trim())
  const hasEmptySelected = selectedTitles.some((t) => !t)
  const limitReached = selected.length >= SUBTASKS_MAX
  const existing = task.subtasks ?? []
  const existingDone = existing.filter((s) => s.done).length

  async function suggest() {
    setPhase('suggesting')
    setError(null)
    setSavedCount(null)
    try {
      const titles = await tasksApi.suggestSubtasks(task.id)
      if (titles.length === 0) {
        setError('La IA no propuso subtareas para esta tarea. Prueba agregando más detalle a la descripción.')
        setPhase('idle')
        return
      }
      setSuggestions(
        titles.map((title, i) => ({
          key: i,
          title: title.slice(0, SUBTASK_TITLE_MAX),
          selected: i < SUBTASKS_MAX,
        })),
      )
      setPhase('review')
      // El back también guarda categoría y razonamiento de la IA: refrescar la tarea.
      // Es secundario; si falla, la tarea se ve actualizada al recargar la página.
      const generation = saveGeneration.current
      tasksApi.get(task.id).then(
        (fresh) => {
          if (saveGeneration.current === generation) onTaskChange(fresh)
        },
        () => {},
      )
    } catch (err) {
      setError(parseApiError(err).message)
      setPhase('idle')
    }
  }

  async function save() {
    setPhase('saving')
    setError(null)
    try {
      saveGeneration.current += 1
      const updated = await tasksApi.saveSubtasks(task.id, selectedTitles, true)
      onTaskChange(updated)
      setSavedCount(updated.subtasks.length)
      setSuggestions([])
      setPhase('idle')
    } catch (err) {
      setError(`No se pudieron guardar las subtareas: ${parseApiError(err).message}`)
      setPhase('review')
    }
  }

  function discard() {
    setSuggestions([])
    setError(null)
    setPhase('idle')
  }

  const update = (key: number, patch: Partial<Suggestion>) =>
    setSuggestions((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)))

  const busy = phase === 'suggesting' || phase === 'saving'

  if (phase === 'idle' || phase === 'suggesting') {
    return (
      <div className={styles.trigger}>
        <button type="button" className="btn btn-small" onClick={suggest} disabled={busy}>
          ✦ Sugerir con IA
        </button>
        {phase === 'suggesting' && <Loading label="La IA está pensando… puede tardar unos segundos." />}
        {savedCount !== null && (
          <p className={styles.success} role="status">
            Se guardaron {savedCount} subtareas sugeridas por la IA.
          </p>
        )}
        {error && <ErrorMessage message={error} onRetry={suggest} onDismiss={() => setError(null)} />}
      </div>
    )
  }

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <header className={styles.panelHeader}>
        <h3 id={headingId}>✦ Sugerencias de la IA</h3>
        <span className={styles.counter}>
          {selected.length} de {suggestions.length} seleccionadas
          {suggestions.length > SUBTASKS_MAX && ` (máx. ${SUBTASKS_MAX})`}
        </span>
      </header>
      <p className={styles.hint}>Elige las que quieras guardar; puedes editar el texto antes.</p>

      <ul className={styles.list}>
        {suggestions.map((s, i) => {
          const disableCheck = busy || (!s.selected && limitReached)
          return (
            <li key={s.key} className={s.selected ? undefined : styles.unselected}>
              <input
                type="checkbox"
                checked={s.selected}
                disabled={disableCheck}
                onChange={(e) => update(s.key, { selected: e.target.checked })}
                aria-label={`Incluir sugerencia ${i + 1}`}
              />
              <input
                type="text"
                className={styles.titleInput}
                value={s.title}
                maxLength={SUBTASK_TITLE_MAX}
                disabled={busy}
                onChange={(e) => update(s.key, { title: e.target.value })}
                aria-label={`Texto de la sugerencia ${i + 1}`}
                aria-invalid={s.selected && !s.title.trim()}
              />
            </li>
          )
        })}
      </ul>

      {existing.length > 0 && (
        <p className={styles.warning} role="note">
          Guardar reemplaza las {existing.length} subtareas actuales
          {existingDone > 0 && `, incluidas ${existingDone} marcadas como hechas`}.
        </p>
      )}
      {hasEmptySelected && <p className={styles.warning}>Hay sugerencias seleccionadas sin texto.</p>}
      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      <div className={styles.actions}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={save}
          disabled={busy || selected.length === 0 || hasEmptySelected}
        >
          {phase === 'saving' ? 'Guardando…' : `Guardar ${selected.length}`}
        </button>
        <button type="button" className="btn" onClick={suggest} disabled={busy}>
          Volver a sugerir
        </button>
        <button type="button" className="btn btn-ghost" onClick={discard} disabled={busy}>
          Descartar
        </button>
      </div>
    </section>
  )
}
