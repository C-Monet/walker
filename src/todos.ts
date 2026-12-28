export interface Todo {
  id: string
  title: string
  completed: boolean
}

export type Filter = 'all' | 'active' | 'completed'

export type TodoAction =
  | { type: 'add'; id: string; title: string }
  | { type: 'edit'; id: string; title: string }
  | { type: 'toggle'; id: string }
  | { type: 'delete'; id: string }
  | { type: 'clearCompleted' }

export const STORAGE_KEY = 'todo-list.todos'
export const MAX_TITLE_LENGTH = 200

function normalizeTitle(title: string): string {
  return title.trim().slice(0, MAX_TITLE_LENGTH)
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function todosReducer(todos: Todo[], action: TodoAction): Todo[] {
  switch (action.type) {
    case 'add': {
      const title = normalizeTitle(action.title)
      if (!title) return todos
      return [{ id: action.id, title, completed: false }, ...todos]
    }
    case 'edit': {
      const title = normalizeTitle(action.title)
      if (!title) return todos
      return todos.map((todo) => (todo.id === action.id ? { ...todo, title } : todo))
    }
    case 'toggle':
      return todos.map((todo) =>
        todo.id === action.id ? { ...todo, completed: !todo.completed } : todo,
      )
    case 'delete':
      return todos.filter((todo) => todo.id !== action.id)
    case 'clearCompleted':
      return todos.filter((todo) => !todo.completed)
  }
}

export function filterTodos(todos: Todo[], filter: Filter): Todo[] {
  if (filter === 'active') return todos.filter((todo) => !todo.completed)
  if (filter === 'completed') return todos.filter((todo) => todo.completed)
  return todos
}

function isTodo(value: unknown): value is Todo {
  if (typeof value !== 'object' || value === null) return false
  const todo = value as Record<string, unknown>
  return (
    typeof todo.id === 'string' &&
    todo.id.length > 0 &&
    typeof todo.title === 'string' &&
    todo.title.trim().length > 0 &&
    typeof todo.completed === 'boolean'
  )
}

export function loadTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const seen = new Set<string>()
    return parsed.filter(isTodo).flatMap((todo) => {
      if (seen.has(todo.id)) return []
      seen.add(todo.id)
      return [{ id: todo.id, title: normalizeTitle(todo.title), completed: todo.completed }]
    })
  } catch {
    return []
  }
}

export function saveTodos(todos: Todo[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
    return true
  } catch {
    return false
  }
}
