import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MAX_TITLE_LENGTH, type Todo } from './todos.ts'

interface TodoItemProps {
  todo: Todo
  onToggle: (id: string) => void
  onEdit: (id: string, title: string) => void
  onDelete: (id: string) => void
}

export default function TodoItem({ todo, onToggle, onEdit, onDelete }: TodoItemProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(todo.title)
  const inputRef = useRef<HTMLInputElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    } else if (wasEditing.current) {
      editButtonRef.current?.focus()
    }
    wasEditing.current = editing
  }, [editing])

  function startEditing() {
    setDraft(todo.title)
    setEditing(true)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!draft.trim()) return
    onEdit(todo.id, draft)
    setEditing(false)
  }

  if (editing) {
    return (
      <li className="todo todo--editing">
        <form className="edit-form" onSubmit={save}>
          <input
            ref={inputRef}
            className="text-input"
            aria-label={`Edit title for ${todo.title}`}
            value={draft}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setEditing(false)
            }}
          />
          <div className="todo-actions">
            <button type="submit" className="button button--primary" disabled={!draft.trim()}>
              Save
            </button>
            <button type="button" className="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      </li>
    )
  }

  const checkboxId = `todo-${todo.id}`

  return (
    <li className={todo.completed ? 'todo todo--completed' : 'todo'}>
      <input
        id={checkboxId}
        type="checkbox"
        className="checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo.id)}
      />
      <label htmlFor={checkboxId} className="todo-title">
        {todo.title}
      </label>
      <div className="todo-actions">
        <button
          ref={editButtonRef}
          type="button"
          className="button"
          aria-label={`Edit ${todo.title}`}
          onClick={startEditing}
        >
          Edit
        </button>
        <button
          type="button"
          className="button button--danger"
          aria-label={`Delete ${todo.title}`}
          onClick={() => onDelete(todo.id)}
        >
          Delete
        </button>
      </div>
    </li>
  )
}
