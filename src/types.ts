export type TaskStatus = 'pending' | 'done'

export type TaskCategory = 'personal' | 'trabajo' | 'urgente' | 'estudio' | 'otro'

export interface Task {
  id: number
  title: string
  description: string
  status: TaskStatus
  category: TaskCategory | null
  /** El backend puede devolver "" o null cuando no hay análisis. */
  ai_reasoning: string | null
  /** null = la tarea no ha sido analizada por IA */
  analyzed_at: string | null
  /** Subtareas anidadas que devuelve GET /tasks/:id/, ordenadas por position. */
  subtasks: TaskSubtask[]
  created_at: string
  updated_at: string
}

/** Subtarea tal como viene anidada dentro de una tarea (sin el campo task). */
export type TaskSubtask = Omit<Subtask, 'task'>

/** Campos que el front envía al crear/editar (owner lo asigna el backend). */
export interface TaskInput {
  title: string
  description: string
  status: TaskStatus
  category: TaskCategory | null
}

export interface TaskFilters {
  status?: TaskStatus
  category?: TaskCategory
}

export interface Subtask {
  id: number
  task: number
  title: string
  done: boolean
  position: number
  suggested_by_ai: boolean
}

export interface SubtaskInput {
  title?: string
  done?: boolean
  position?: number
}

export type AgentRunStatus = 'success' | 'error'

export interface AgentRun {
  id: number
  task: number
  model: string
  input: unknown
  output: unknown | null
  status: AgentRunStatus
  error: string
  latency_ms: number | null
  created_at: string
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pendiente',
  done: 'Hecha',
}

export const CATEGORY_LABELS: Record<TaskCategory, string> = {
  personal: 'Personal',
  trabajo: 'Trabajo',
  urgente: 'Urgente',
  estudio: 'Estudio',
  otro: 'Otro',
}

export const TASK_STATUSES = Object.keys(STATUS_LABELS) as TaskStatus[]
export const TASK_CATEGORIES = Object.keys(CATEGORY_LABELS) as TaskCategory[]

export const TITLE_MAX_LENGTH = 200
