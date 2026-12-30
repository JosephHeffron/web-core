// The one set of rules for every form: the browser uses it to help, the server to decide.

export interface Field {
  name: string
  label: string
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'date'
  required?: boolean
  hint?: string
  autocomplete?: string
  inputmode?: 'numeric' | 'text'
  /** Choices for a `select`. */
  options?: string[]
  maxLength?: number
  /** For a `date`: refuse days that have passed. */
  upcoming?: boolean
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
    if (field.type === 'select') return 'Choose one from the list.'
    return field.type === 'date' ? 'Choose a date.' : `Enter your ${name}.`
  }
  if (value.length > maxLengthOf(field)) return `Keep this under ${maxLengthOf(field)} characters.`
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return 'Enter an email address like name@example.com.'
  if (field.type === 'tel' && value.replace(/\D/g, '').length < 10)
    return 'Enter a phone number with its area code.'
  if (field.type === 'select' && !field.options?.includes(value)) return 'Choose one from the list.'
  if (field.type === 'date') {
    const day = Date.parse(`${value}T00:00:00Z`)
    // A day like February 31 parses, but comes back as another one.
    if (Number.isNaN(day) || new Date(day).toISOString().slice(0, 10) !== value)
      return 'Choose a date.'
    // One day of grace: it can still be yesterday where the visitor is.
    if (field.upcoming && day < Date.now() - 2 * 86_400_000) return 'Choose a date still to come.'
  }
  return null
}
