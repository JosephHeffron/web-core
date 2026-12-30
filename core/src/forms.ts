import type { Forms } from './lib/forms.ts'

// Every form on the site. Add one here, then `<Form id="..." />` on a page.
// Validation, the server and the page all follow from this list.
export const forms = {
  contact: {
    submit: 'Send message',
    success: { title: 'Message sent', text: 'Thank you. We will reply to the email you gave.' },
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, autocomplete: 'name' },
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
      { name: 'message', label: 'Message', type: 'textarea', required: true },
    ],
  },
} satisfies Forms
