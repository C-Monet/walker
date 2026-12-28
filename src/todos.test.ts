import { describe, expect, it, vi } from 'vitest'
import {
  MAX_TITLE_LENGTH,
  STORAGE_KEY,
  createId,
  filterTodos,
  loadTodos,
  saveTodos,
  todosReducer,
  type Todo,
} from './todos.ts'

const a: Todo = { id: 'a', title: 'Alpha', completed: false }
const b: Todo = { id: 'b', title: 'Beta', completed: true }

describe('todosReducer', () => {
  it('adds a trimmed todo at the top', () => {
    expect(todosReducer([b], { type: 'add', id: 'a', title: '  Alpha  ' })).toEqual([a, b])
  })

  it('ignores blank titles', () => {
    const todos = [a]
    expect(todosReducer(todos, { type: 'add', id: 'c', title: '   ' })).toBe(todos)
    expect(todosReducer(todos, { type: 'edit', id: 'a', title: '' })).toBe(todos)
  })

  it('limits title length', () => {
    const [todo] = todosReducer([], { type: 'add', id: 'x', title: 'x'.repeat(500) })
    expect(todo.title).toHaveLength(MAX_TITLE_LENGTH)
  })

  it('edits, toggles, deletes, and clears completed todos', () => {
    expect(todosReducer([a, b], { type: 'edit', id: 'a', title: ' Gamma ' })[0].title).toBe('Gamma')
    expect(todosReducer([a, b], { type: 'toggle', id: 'a' })[0].completed).toBe(true)
    expect(todosReducer([a, b], { type: 'delete', id: 'a' })).toEqual([b])
    expect(todosReducer([a, b], { type: 'clearCompleted' })).toEqual([a])
  })
})

describe('filterTodos', () => {
  it('filters by status', () => {
    expect(filterTodos([a, b], 'all')).toEqual([a, b])
    expect(filterTodos([a, b], 'active')).toEqual([a])
    expect(filterTodos([a, b], 'completed')).toEqual([b])
  })
})

describe('storage', () => {
  it('round-trips todos', () => {
    expect(saveTodos([a, b])).toBe(true)
    expect(loadTodos()).toEqual([a, b])
  })

  it('recovers from missing, malformed, or invalid data', () => {
    expect(loadTodos()).toEqual([])
    localStorage.setItem(STORAGE_KEY, '{nope')
    expect(loadTodos()).toEqual([])
    localStorage.setItem(STORAGE_KEY, '{"id":1}')
    expect(loadTodos()).toEqual([])
    localStorage.setItem(STORAGE_KEY, JSON.stringify([a, a, null, { id: 'c' }, b]))
    expect(loadTodos()).toEqual([a, b])
  })

  it('reports failed writes', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(saveTodos([a])).toBe(false)
    spy.mockRestore()
  })
})

describe('createId', () => {
  it('creates unique ids', () => {
    expect(createId()).not.toBe(createId())
  })
})
