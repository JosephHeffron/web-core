import type { FormDefinition } from '../lib/forms.ts'
import { validate, type Values } from '../lib/validate.ts'
import { deliver, type DeliveryEnv } from './deliver.ts'
import { allow } from './rate-limit.ts'

/** A field people never see. Only a script fills it in. */
export const TRAP = 'leave_this_empty'

export interface FormResult {
  /** `sent` is the only state that may tell the visitor their message arrived. */
  state: 'sent' | 'demo' | 'invalid' | 'error'
  status: number
  title: string
  text: string
  /** True when the page should offer the phone number and email instead. */
  fallback: boolean
  errors: Values
}

const problem = (status: number, title: string, text: string): FormResult => ({
  state: 'error',
  status,
  title,
  text,
  fallback: true,
  errors: {},
})

export async function submit(input: {
  id: string
  form: FormDefinition | null
  raw: Values
  address: string
  site: string
  env: DeliveryEnv
  send?: typeof fetch
}): Promise<FormResult> {
  const { form, raw } = input
  if (!form) return problem(400, 'Not sent', 'This form no longer exists.')

  // Said plainly, not faked as a success: a browser extension can fill the trap for a real person.
  if (raw[TRAP]) return problem(400, 'Not sent', 'This looked like an automated message.')

  const { values, errors } = validate(form.fields, raw)
  if (Object.keys(errors).length)
    return {
      state: 'invalid',
      status: 422,
      title: 'Please check the form',
      text: 'Nothing was sent yet. Fix the marked fields and send it again.',
      fallback: false,
      errors,
    }

  if (!allow(input.address))
    return problem(429, 'Not sent', 'Too many messages from this connection. Try again later.')

  const outcome = await deliver(
    {
      id: crypto.randomUUID(),
      form: input.id,
      site: input.site,
      submittedAt: new Date().toISOString(),
      values,
    },
    input.env,
    input.send,
  )
  switch (outcome) {
    case 'delivered':
      return { state: 'sent', status: 200, ...form.success, fallback: false, errors: {} }
    case 'demo':
      return {
        state: 'demo',
        status: 200,
        title: 'Demo only: nothing was sent',
        text: 'The form works, but this copy of the site does not deliver messages.',
        fallback: false,
        errors: {},
      }
    case 'unconfigured':
      return problem(503, 'Not sent', 'This form is not connected yet.')
    case 'failed':
      return problem(502, 'Not sent', 'We could not pass on your message just now.')
  }
}
