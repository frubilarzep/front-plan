/**
 * Backend simulado en memoria. Solo se carga con VITE_USE_MOCK=true.
 * Implementa las mismas rutas que endpoints.ts como un adapter de axios.
 * Los datos se guardan en localStorage para sobrevivir recargas.
 */
import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type { AgentRun, Subtask, Task, TaskCategory } from '../types'
import { TASK_CATEGORIES, TASK_STATUSES, TITLE_MAX_LENGTH } from '../types'

/** En la "base" la tarea no guarda sus subtareas; se anidan al responder. */
type StoredTask = Omit<Task, 'subtasks'>

interface Db {
  tasks: StoredTask[]
  subtasks: Subtask[]
  agentRuns: AgentRun[]
  nextId: number
}

const DB_KEY = 'mock-db'
const MOCK_TOKEN = 'mock-token'

function seed(): Db {
  const now = Date.now()
  const iso = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString()
  return {
    nextId: 100,
    tasks: [
      {
        id: 1,
        title: 'Preparar presentación trimestral',
        description: 'Resumen de métricas y próximos pasos para el equipo.',
        status: 'pending',
        category: 'trabajo',
        ai_reasoning: 'Menciona métricas y equipo: corresponde a una tarea laboral.',
        analyzed_at: iso(60),
        created_at: iso(300),
        updated_at: iso(60),
      },
      {
        id: 2,
        title: 'Estudiar para el examen de estadística',
        description: '',
        status: 'pending',
        category: null,
        ai_reasoning: null,
        analyzed_at: null,
        created_at: iso(200),
        updated_at: iso(200),
      },
      {
        id: 3,
        title: 'Comprar regalo de cumpleaños',
        description: 'Antes del viernes.',
        status: 'done',
        category: 'personal',
        ai_reasoning: '',
        analyzed_at: null,
        created_at: iso(100),
        updated_at: iso(30),
      },
    ],
    subtasks: [
      { id: 10, task: 1, title: 'Reunir métricas del trimestre', done: true, position: 0, suggested_by_ai: true },
      { id: 11, task: 1, title: 'Armar diapositivas', done: false, position: 1, suggested_by_ai: true },
      { id: 12, task: 1, title: 'Ensayar con el equipo', done: false, position: 2, suggested_by_ai: false },
    ],
    agentRuns: [
      {
        id: 20,
        task: 1,
        model: 'llama-3.3-70b-versatile',
        input: { title: 'Preparar presentación trimestral', description: 'Resumen de métricas y próximos pasos para el equipo.' },
        output: {
          category: 'trabajo',
          reasoning: 'Menciona métricas y equipo: corresponde a una tarea laboral.',
          subtasks: ['Reunir métricas del trimestre', 'Armar diapositivas'],
        },
        status: 'success',
        error: '',
        latency_ms: 1840,
        created_at: iso(60),
      },
    ],
  }
}

function loadDb(): Db {
  const raw = localStorage.getItem(DB_KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as Db
    } catch {
      // datos corruptos: se regeneran
    }
  }
  return seed()
}

const db = loadDb()
const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db))
const nextId = () => db.nextId++
const nowIso = () => new Date().toISOString()
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

class HttpError {
  status: number
  data: unknown
  constructor(status: number, data: unknown) {
    this.status = status
    this.data = data
  }
}

const notFound = () => new HttpError(404, { detail: 'No encontrado.' })

function parseBody(config: InternalAxiosRequestConfig): Record<string, unknown> {
  if (!config.data) return {}
  return typeof config.data === 'string' ? JSON.parse(config.data) : config.data
}

function findTask(id: number): StoredTask {
  const task = db.tasks.find((t) => t.id === id)
  if (!task) throw notFound()
  return task
}

/** Igual que el TaskSerializer del backend: incluye las subtareas ordenadas. */
function withSubtasks(task: StoredTask): Task {
  const subtasks = db.subtasks
    .filter((s) => s.task === task.id)
    .sort((a, b) => a.position - b.position || a.id - b.id)
    .map(({ task: _task, ...rest }) => rest)
  return { ...task, subtasks }
}

function validateTask(body: Record<string, unknown>, partial: boolean): Record<string, string[]> {
  const errors: Record<string, string[]> = {}
  if (!partial || 'title' in body) {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title) errors.title = ['Este campo no puede estar en blanco.']
    else if (title.length > TITLE_MAX_LENGTH)
      errors.title = [`Asegúrese de que este campo no tenga más de ${TITLE_MAX_LENGTH} caracteres.`]
  }
  if ('status' in body && !TASK_STATUSES.includes(body.status as Task['status'])) {
    errors.status = [`"${String(body.status)}" no es una elección válida.`]
  }
  if ('category' in body && body.category !== null && !TASK_CATEGORIES.includes(body.category as TaskCategory)) {
    errors.category = [`"${String(body.category)}" no es una elección válida.`]
  }
  return errors
}

const TASK_FIELDS = ['title', 'description', 'status', 'category'] as const

function pickTaskFields(body: Record<string, unknown>): Partial<Task> {
  const out: Record<string, unknown> = {}
  for (const key of TASK_FIELDS) if (key in body) out[key] = body[key]
  return out as Partial<Task>
}

/** Simula la respuesta del agente a partir de palabras clave. */
function fakeAgent(task: StoredTask): { category: TaskCategory; reasoning: string; subtasks: string[] } {
  const text = `${task.title} ${task.description}`.toLowerCase()
  const rules: [TaskCategory, string[]][] = [
    ['urgente', ['urgente', 'hoy', 'ya', 'inmediato']],
    ['estudio', ['estudiar', 'examen', 'curso', 'leer', 'prueba']],
    ['trabajo', ['reunión', 'presentación', 'cliente', 'informe', 'equipo']],
    ['personal', ['comprar', 'cumpleaños', 'casa', 'familia', 'médico']],
  ]
  const match = rules.find(([, words]) => words.some((w) => text.includes(w)))
  const category = match?.[0] ?? 'otro'
  return {
    category,
    reasoning: match
      ? `El texto contiene palabras asociadas a "${category}".`
      : 'No se detectaron señales claras; se clasifica como "otro".',
    subtasks: ['Definir el alcance', `Avanzar en: ${task.title.slice(0, 60)}`, 'Revisar y cerrar'],
  }
}

async function route(method: string, path: string, config: InternalAxiosRequestConfig): Promise<[number, unknown]> {
  const body = parseBody(config)

  if (method === 'post' && path === '/auth/token/') {
    if (!body.username || !body.password) {
      throw new HttpError(401, { detail: 'No se encontró una cuenta activa con las credenciales dadas.' })
    }
    return [200, { access: MOCK_TOKEN, refresh: 'mock-refresh' }]
  }

  const auth = config.headers?.Authorization
  if (auth !== `Bearer ${MOCK_TOKEN}`) {
    throw new HttpError(401, { detail: 'Las credenciales de autenticación no se proveyeron.' })
  }

  let m: RegExpMatchArray | null

  if (path === '/tasks/') {
    if (method === 'get') {
      const params = (config.params ?? {}) as Record<string, string>
      const list = db.tasks
        .filter((t) => !params.status || t.status === params.status)
        .filter((t) => !params.category || t.category === params.category)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
      return [200, list.map(withSubtasks)]
    }
    if (method === 'post') {
      const errors = validateTask(body, false)
      if (Object.keys(errors).length) throw new HttpError(400, errors)
      const task: StoredTask = {
        id: nextId(),
        title: '',
        description: '',
        status: 'pending',
        category: null,
        ai_reasoning: '',
        analyzed_at: null,
        created_at: nowIso(),
        updated_at: nowIso(),
        ...pickTaskFields(body),
      }
      db.tasks.push(task)
      return [201, withSubtasks(task)]
    }
  }

  if ((m = path.match(/^\/tasks\/(\d+)\/$/))) {
    const task = findTask(Number(m[1]))
    if (method === 'get') return [200, withSubtasks(task)]
    if (method === 'patch') {
      const errors = validateTask(body, true)
      if (Object.keys(errors).length) throw new HttpError(400, errors)
      Object.assign(task, pickTaskFields(body), { updated_at: nowIso() })
      return [200, withSubtasks(task)]
    }
    if (method === 'delete') {
      db.tasks = db.tasks.filter((t) => t.id !== task.id)
      db.subtasks = db.subtasks.filter((s) => s.task !== task.id)
      db.agentRuns = db.agentRuns.filter((r) => r.task !== task.id)
      return [204, null]
    }
  }

  if ((m = path.match(/^\/tasks\/(\d+)\/subtasks\/$/))) {
    const task = findTask(Number(m[1]))
    const own = db.subtasks.filter((s) => s.task === task.id)
    if (method === 'get') return [200, own.sort((a, b) => a.position - b.position || a.id - b.id)]
    if (method === 'post') {
      const title = typeof body.title === 'string' ? body.title.trim() : ''
      if (!title) throw new HttpError(400, { title: ['Este campo no puede estar en blanco.'] })
      const subtask: Subtask = {
        id: nextId(),
        task: task.id,
        title,
        done: false,
        position: typeof body.position === 'number' ? body.position : Math.max(-1, ...own.map((s) => s.position)) + 1,
        suggested_by_ai: false,
      }
      db.subtasks.push(subtask)
      return [201, subtask]
    }
  }

  if ((m = path.match(/^\/subtasks\/(\d+)\/$/))) {
    const subtask = db.subtasks.find((s) => s.id === Number(m![1]))
    if (!subtask) throw notFound()
    if (method === 'patch') {
      if ('title' in body && !String(body.title ?? '').trim()) {
        throw new HttpError(400, { title: ['Este campo no puede estar en blanco.'] })
      }
      for (const key of ['title', 'done', 'position'] as const) {
        if (key in body) Object.assign(subtask, { [key]: body[key] })
      }
      return [200, subtask]
    }
    if (method === 'delete') {
      db.subtasks = db.subtasks.filter((s) => s.id !== subtask.id)
      return [204, null]
    }
  }

  if ((m = path.match(/^\/tasks\/(\d+)\/analyze\/$/)) && method === 'post') {
    const task = findTask(Number(m[1]))
    const latency = 1500 + Math.round(Math.random() * 1500)
    await sleep(latency)
    const input = { title: task.title, description: task.description }

    // Falla en ~1 de cada 5 llamadas para poder probar el manejo de errores.
    if (Math.random() < 0.2) {
      db.agentRuns.push({
        id: nextId(), task: task.id, model: 'llama-3.3-70b-versatile', input, output: null,
        status: 'error', error: 'Timeout al contactar al proveedor del modelo.', latency_ms: latency, created_at: nowIso(),
      })
      save()
      throw new HttpError(502, { detail: 'El agente de IA no respondió. Intenta de nuevo.' })
    }

    const output = fakeAgent(task)
    Object.assign(task, { category: output.category, ai_reasoning: output.reasoning, analyzed_at: nowIso(), updated_at: nowIso() })
    // Reemplaza las sugerencias anteriores de la IA y agrega las nuevas al final.
    db.subtasks = db.subtasks.filter((s) => !(s.task === task.id && s.suggested_by_ai && !s.done))
    const start = Math.max(-1, ...db.subtasks.filter((s) => s.task === task.id).map((s) => s.position)) + 1
    output.subtasks.forEach((title, i) => {
      db.subtasks.push({ id: nextId(), task: task.id, title, done: false, position: start + i, suggested_by_ai: true })
    })
    db.agentRuns.push({
      id: nextId(), task: task.id, model: 'llama-3.3-70b-versatile', input, output,
      status: 'success', error: '', latency_ms: latency, created_at: nowIso(),
    })
    return [200, withSubtasks(task)]
  }

  if ((m = path.match(/^\/tasks\/(\d+)\/agent-runs\/$/)) && method === 'get') {
    const task = findTask(Number(m[1]))
    return [200, db.agentRuns.filter((r) => r.task === task.id).sort((a, b) => b.created_at.localeCompare(a.created_at))]
  }

  throw notFound()
}

export async function mockAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  await sleep(250 + Math.random() * 300)
  const method = (config.method ?? 'get').toLowerCase()
  const path = (config.url ?? '').split('?')[0]

  const respond = (status: number, data: unknown): AxiosResponse => ({
    data: structuredClone(data),
    status,
    statusText: String(status),
    headers: new AxiosHeaders(),
    config,
  })

  try {
    const [status, data] = await route(method, path, config)
    if (method !== 'get') save()
    return respond(status, data)
  } catch (err) {
    if (!(err instanceof HttpError)) throw err
    const response = respond(err.status, err.data)
    throw new AxiosError(
      `Request failed with status code ${err.status}`,
      err.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      null,
      response,
    )
  }
}
