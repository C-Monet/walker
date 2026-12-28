import { useRef, useState, type FormEvent } from 'react'
import TodoItem from './TodoItem.tsx'
import {
  MAX_TITLE_LENGTH,
  createId,
  filterTodos,
  loadTodos,
  saveTodos,
  todosReducer,
  type Filter,
  type TodoAction,
} from './todos.ts'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

const EMPTY_STATES: Record<Filter, { title: string; hint: string }> = {
  all: { title: 'No todos yet', hint: 'Add your first task above to get started.' },
  active: { title: 'All caught up', hint: 'You have no active todos left.' },
  completed: { title: 'Nothing completed yet', hint: 'Check off a todo and it will show up here.' },
}

export default function App() {
  const [todos, setTodos] = useState(loadTodos)
  const [filter, setFilter] = useState<Filter>('all')
  const [title, setTitle] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)
  const newTodoRef = useRef<HTMLInputElement>(null)

  function dispatch(action: TodoAction) {
    const next = todosReducer(todos, action)
    setTodos(next)
    setSaveFailed(!saveTodos(next))
  }

  const completedCount = todos.filter((todo) => todo.completed).length
  const activeCount = todos.length - completedCount
  const counts: Record<Filter, number> = {
    all: todos.length,
    active: activeCount,
    completed: completedCount,
  }
  const visible = filterTodos(todos, filter)
  const empty = EMPTY_STATES[todos.length === 0 ? 'all' : filter]

  function addTodo(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    dispatch({ type: 'add', id: createId(), title })
    setTitle('')
    if (filter === 'completed') setFilter('all')
    newTodoRef.current?.focus()
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Todo list</h1>
        <p>Plan your day and check things off.</p>
      </header>

      <section className="card" aria-label="Todos">
        <form className="add-form" onSubmit={addTodo}>
          <input
            ref={newTodoRef}
            className="text-input"
            aria-label="New todo"
            placeholder="What needs to be done?"
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
          />
          <button type="submit" className="button button--primary" disabled={!title.trim()}>
            Add
          </button>
        </form>

        {saveFailed && (
          <p className="warning" role="alert">
            Your changes could not be saved in this browser.
          </p>
        )}

        <div className="filters" role="group" aria-label="Filter todos">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className="filter"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}{' '}
              <span className="filter-count">{counts[value]}</span>
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="empty" role="status">
            <span className="empty-icon" aria-hidden="true">
              ✓
            </span>
            <h2>{empty.title}</h2>
            <p>{empty.hint}</p>
          </div>
        ) : (
          <ul className="todo-list" aria-label="Todo items">
            {visible.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={(id) => dispatch({ type: 'toggle', id })}
                onEdit={(id, nextTitle) => dispatch({ type: 'edit', id, title: nextTitle })}
                onDelete={(id) => dispatch({ type: 'delete', id })}
              />
            ))}
          </ul>
        )}

        <footer className="footer">
          <span aria-live="polite">
            {activeCount} {activeCount === 1 ? 'item' : 'items'} left
          </span>
          <button
            type="button"
            className="button"
            disabled={completedCount === 0}
            onClick={() => dispatch({ type: 'clearCompleted' })}
          >
            Clear completed
          </button>
        </footer>
      </section>
    </main>
  )
}
