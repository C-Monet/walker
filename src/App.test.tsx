import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import { loadTodos, saveTodos } from './todos.ts'

function setup() {
  const user = userEvent.setup()
  const view = render(<App />)
  const add = async (title: string) => {
    await user.type(screen.getByLabelText('New todo'), title)
    await user.click(screen.getByRole('button', { name: 'Add' }))
  }
  const filter = (name: string) =>
    user.click(within(screen.getByRole('group', { name: 'Filter todos' })).getByRole('button', { name: new RegExp(`^${name}`) }))
  return { user, view, add, filter }
}

describe('App', () => {
  it('shows an empty state and disables Add for blank input', async () => {
    const { user } = setup()
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
    await user.type(screen.getByLabelText('New todo'), '   ')
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled()
  })

  it('adds todos with the button and Enter', async () => {
    const { user, add } = setup()
    await add('Buy milk')
    await user.type(screen.getByLabelText('New todo'), 'Walk dog{Enter}')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByLabelText('New todo')).toHaveValue('')
    expect(screen.getByText('2 items left')).toBeInTheDocument()
  })

  it('edits a todo and can cancel an edit', async () => {
    const { user, add } = setup()
    await add('Buy milk')

    await user.click(screen.getByRole('button', { name: 'Edit Buy milk' }))
    await user.type(screen.getByLabelText('Edit title for Buy milk'), 'Nope{Escape}')
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit Buy milk' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit Buy milk' }))
    const input = screen.getByLabelText('Edit title for Buy milk')
    await user.clear(input)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    await user.type(input, 'Buy oat milk')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('checkbox', { name: 'Buy oat milk' })).toBeInTheDocument()
  })

  it('completes and deletes todos', async () => {
    const { user, add } = setup()
    await add('Read')
    const checkbox = screen.getByRole('checkbox', { name: 'Read' })
    await user.click(checkbox)
    expect(checkbox).toBeChecked()
    expect(screen.getByText('0 items left')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete Read' }))
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
  })

  it('filters todos and shows filter-specific empty states', async () => {
    const { user, add, filter } = setup()
    await add('One')
    await add('Two')

    await filter('Completed')
    expect(screen.getByText('Nothing completed yet')).toBeInTheDocument()

    await filter('All')
    await user.click(screen.getByRole('checkbox', { name: 'One' }))
    await filter('Active')
    expect(screen.queryByRole('checkbox', { name: 'One' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Two' }))
    expect(screen.getByText('All caught up')).toBeInTheDocument()

    await filter('Completed')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    await add('Three')
    expect(screen.getByRole('checkbox', { name: 'Three' })).toBeInTheDocument()
  })

  it('clears completed todos', async () => {
    const { user, add } = setup()
    const clear = screen.getByRole('button', { name: 'Clear completed' })
    expect(clear).toBeDisabled()
    await add('Done')
    await add('Pending')
    await user.click(screen.getByRole('checkbox', { name: 'Done' }))
    await user.click(clear)
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('checkbox', { name: 'Pending' })).toBeInTheDocument()
  })

  it('persists todos across reloads', async () => {
    saveTodos([{ id: '1', title: 'Saved', completed: true }])
    const { view, add } = setup()
    expect(screen.getByRole('checkbox', { name: 'Saved' })).toBeChecked()
    await add('Fresh')
    expect(loadTodos().map((todo) => todo.title)).toEqual(['Fresh', 'Saved'])
    view.unmount()
    render(<App />)
    expect(screen.getByRole('checkbox', { name: 'Fresh' })).toBeInTheDocument()
  })

  it('warns when todos cannot be saved', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    const { add } = setup()
    await add('Unsaved')
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved')
    spy.mockRestore()
  })
})
