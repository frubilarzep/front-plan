import { Link } from 'react-router-dom'
import type { Task } from '../types'
import styles from '../styles/TaskList.module.css'
import { AiBadge, CategoryBadge, StatusBadge } from './Badges'

interface Props {
  task: Task
  onToggle: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskItem({ task, onToggle, onDelete }: Props) {
  const done = task.status === 'done'
  return (
    <li className={`${styles.item} ${done ? styles.itemDone : ''}`}>
      <input
        type="checkbox"
        className={styles.toggle}
        checked={done}
        onChange={() => onToggle(task)}
        aria-label={done ? `Marcar "${task.title}" como pendiente` : `Marcar "${task.title}" como hecha`}
      />
      <div className={styles.body}>
        <Link to={`/tasks/${task.id}`} className={styles.title}>
          {task.title}
        </Link>
        <div className={styles.badges}>
          <StatusBadge status={task.status} />
          <CategoryBadge category={task.category} />
          {task.analyzed_at && <AiBadge />}
        </div>
      </div>
      <div className={styles.actions}>
        <Link to={`/tasks/${task.id}/edit`} className="btn btn-small btn-ghost">
          Editar
        </Link>
        <button type="button" className="btn btn-small btn-ghost btn-danger" onClick={() => onDelete(task)}>
          Eliminar
        </button>
      </div>
    </li>
  )
}
