import { getCollection } from 'astro:content'
import type { Forms } from './lib/forms.ts'
import { items } from './lib/lists.ts'

// Every form on the site. Add one here, then `<Form id="..." />` on a page.
// Validation, the server and the page all follow from this list.
export const forms = {
  // Takes a name, not money. Say how to pay in the reply, or link `cta` to a ticket seller instead.
  register: async () => ({
    submit: 'Send my registration',
    success: {
      title: 'Registration sent',
      text: 'Thank you. We will write to you about payment. Your place is held once that arrives.',
    },
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, autocomplete: 'name' },
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
      {
        name: 'ticket',
        label: 'Ticket',
        type: 'select',
        required: true,
        options: items(await getCollection('tickets')).map((t) => `${t.name} (${t.price})`),
      },
      {
        name: 'needs',
        label: 'Anything we should plan for?',
        type: 'textarea',
        hint: 'Food you do not eat, or help you need on the day.',
      },
    ],
  }),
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
