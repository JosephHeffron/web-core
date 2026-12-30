import { forms } from '../forms.ts'
import type { Field } from './validate.ts'

export interface FormDefinition {
  /** The button, e.g. "Send message". */
  submit: string
  /** Shown only once the message has really been delivered. */
  success: { title: string; text: string }
  fields: Field[]
}

/** Every form by name. Use a function when its choices come from content. */
export type Forms = Record<string, FormDefinition | (() => Promise<FormDefinition>)>

export type FormId = keyof typeof forms

export async function getForm(id: string): Promise<FormDefinition | null> {
  if (!Object.hasOwn(forms, id)) return null
  const form = (forms as Forms)[id]!
  return typeof form === 'function' ? form() : form
}
