// The one set of rules for every form: the browser uses it to help, the server to decide.

export interface Field {
  name: string
  label: string
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select'
  required?: boolean
  hint?: string
  autocomplete?: string
  inputmode?: 'numeric' | 'text'
  /** Choices for a `select`. */
  options?: string[]
  maxLength?: number
  /** Share a row with the next half-width field on wide screens. */
  half?: boolean
}

export type Values = Record<string, string>

export const maxLengthOf = (f: Field) => f.maxLength ?? (f.type === 'textarea' ? 3000 : 200)

/** Trims and checks each known field. Anything the form does not define is dropped. */
export function validate(fields: Field[], raw: Values): { values: Values; errors: Values } {
  const values: Values = {}
  const errors: Values = {}
  for (const field of fields) {
    const given = typeof raw[field.name] === 'string' ? raw[field.name]!.trim() : ''
    const value = field.type === 'textarea' ? given : given.replace(/\s+/g, ' ')
    values[field.name] = value
    const problem = check(field, value)
    if (problem) errors[field.name] = problem
  }
  return { values, errors }
}

function check(field: Field, value: string): string | null {
  const name = field.label.toLowerCase()
  if (!value) {
    if (!field.required) return null
    return field.type === 'select' ? 'Choose one from the list.' : `Enter your ${name}.`
  }
  if (value.length > maxLengthOf(field)) return `Keep this under ${maxLengthOf(field)} characters.`
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return 'Enter an email address like name@example.com.'
  if (field.type === 'tel' && value.replace(/\D/g, '').length < 10)
    return 'Enter a phone number with its area code.'
  if (field.type === 'select' && !field.options?.includes(value)) return 'Choose one from the list.'
  return null
}
