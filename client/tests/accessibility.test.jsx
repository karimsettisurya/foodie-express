import { test, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { Modal, ErrorBoundary, Results } from '../src/components/UI.jsx'
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
test('dialog supports cancellation and restores trigger focus', () => {
  // jsdom lacks the dialog top layer. Exercise native trapping in Playwright.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  const trigger = document.createElement('button')
  document.body.append(trigger)
  trigger.focus()
  const close = vi.fn()
  const { unmount } = render(
    <Modal title="Your cart" close={close}>
      Items
    </Modal>,
  )
  const dialog = screen.getByRole('dialog', { name: 'Your cart' })
  fireEvent(dialog, new Event('cancel', { cancelable: true }))
  expect(close).toHaveBeenCalled()
  unmount()
  expect(document.activeElement).toBe(trigger)
  trigger.remove()
})
test('render errors provide an accessible recovery link', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  function Failure() {
    throw new Error('test')
  }
  render(
    <ErrorBoundary>
      <Failure />
    </ErrorBoundary>,
  )
  expect(screen.getByRole('link').getAttribute('href')).toBe('/')
})
test('failed lists expose a retry control', () => {
  const reload = vi.fn()
  render(<Results query={{ error: 'Offline', reload }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(reload).toHaveBeenCalled()
})
