import { CATEGORY_LABELS, STATUS_LABELS, type TaskCategory, type TaskStatus } from '../types'
import styles from '../styles/Badges.module.css'

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{STATUS_LABELS[status]}</span>
}

export function CategoryBadge({ category }: { category: TaskCategory | null }) {
  if (!category) return <span className={`${styles.badge} ${styles.none}`}>Sin categoría</span>
  return <span className={`${styles.badge} ${styles.category} ${styles[category]}`}>{CATEGORY_LABELS[category]}</span>
}

export function AiBadge({ label = 'Analizada por IA', title }: { label?: string; title?: string }) {
  return (
    <span className={`${styles.badge} ${styles.ai}`} title={title}>
      ✦ {label}
    </span>
  )
}
