import type { FormResult } from '../server/submit.ts'
import { validate, type Field, type Values } from '../lib/validate.ts'

// Sends forms without leaving the page. Without this script they still work: the browser
// posts to /form-result/, which answers with a page.

type Shown = Pick<FormResult, 'state' | 'title' | 'text' | 'fallback' | 'errors'>

const WAIT = 20_000

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-form]')) {
  const fields: Field[] = JSON.parse(form.dataset.fields!)
  const status = form.querySelector<HTMLElement>('[data-status]')!
  const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!
  const label = button.textContent
  let sending = false

  form.noValidate = true

  const showErrors = (errors: Values) => {
    let first: HTMLElement | undefined
    for (const field of fields) {
      const input = form.elements.namedItem(field.name) as HTMLElement
      const error = errors[field.name] ?? ''
      form.querySelector(`[data-error="${field.name}"]`)!.textContent = error
      if (error) input.setAttribute('aria-invalid', 'true')
      else input.removeAttribute('aria-invalid')
      if (error) first ??= input
    }
    first?.focus()
  }

  const show = (result: Shown) => {
    const title = document.createElement('strong')
    title.textContent = result.title
    const text = document.createElement('p')
    text.textContent = result.text
    status.replaceChildren(title, text)
    status.dataset.state = result.state
    if (result.fallback)
      status.append(
        form.querySelector<HTMLTemplateElement>('[data-fallback]')!.content.cloneNode(true),
      )
    showErrors(result.errors)
    if (result.state === 'sent' || result.state === 'demo') form.reset()
    if (result.state !== 'invalid') status.focus()
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (sending) return
    const data = new FormData(form)
    const { errors } = validate(fields, Object.fromEntries(data) as Values)
    if (Object.keys(errors).length) {
      status.replaceChildren()
      return showErrors(errors)
    }

    sending = true
    showErrors({})
    status.replaceChildren()
    button.setAttribute('aria-disabled', 'true')
    button.textContent = 'Sending…'
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(WAIT),
      })
      show((await response.json()) as FormResult)
    } catch {
      // Offline, timed out, or an answer that is not ours. It may or may not have arrived.
      show({
        state: 'error',
        title: 'We could not confirm that this was sent',
        text: 'What you wrote is still here, so you can try again.',
        fallback: true,
        errors: {},
      })
    } finally {
      sending = false
      button.removeAttribute('aria-disabled')
      button.textContent = label
    }
  })
}
