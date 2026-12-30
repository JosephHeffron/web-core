import { getCollection } from 'astro:content'
import type { Forms } from './lib/forms.ts'
import { byOrder } from './lib/lists.ts'

// Every form on the site. Add one here, then `<Form id="..." />` on a page.
// Validation, the server and the page all follow from this list.
export const forms = {
  // A request, not a sale. No money changes hands until you answer.
  order: async () => ({
    submit: 'Send order request',
    success: {
      title: 'Request sent',
      text: 'Thank you. We will write back to confirm it and to say how to pay.',
    },
    fields: [
      {
        name: 'product',
        label: 'What would you like?',
        type: 'select',
        required: true,
        options: byOrder(await getCollection('products', ({ data }) => !data.soldOut)).map(
          (p) => p.data.title,
        ),
      },
      {
        name: 'quantity',
        label: 'How many?',
        type: 'select',
        required: true,
        options: ['1', '2', '3', '4', '5', '6', 'More than 6'],
      },
      { name: 'name', label: 'Name', type: 'text', required: true, autocomplete: 'name' },
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
      {
        name: 'notes',
        label: 'Anything else?',
        type: 'textarea',
        hint: 'Where it is going, or when you need it.',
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
