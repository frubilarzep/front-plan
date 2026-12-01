import type { Task } from '../types'
import styles from '../styles/TaskList.module.css'
import { TaskItem } from './TaskItem'

interface Props {
  tasks: Task[]
  onToggle: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskList({ tasks, onToggle, onDelete }: Props) {
  return (
    <ul className={styles.list}>
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} onToggle={onToggle} onDelete={onDelete} />
      ))}
    </ul>
  )
}
