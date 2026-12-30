import { getCollection } from 'astro:content'
import type { Forms } from './lib/forms.ts'
import { byOrder } from './lib/services.ts'

// Every form on the site. Add one here, then `<Form id="..." />` on a page.
// Validation, the server and the page all follow from this list.
export const forms = {
  // Short on purpose: most people fill this in on a phone.
  quote: async () => ({
    submit: 'Request a quote',
    success: {
      title: 'Request sent',
      text: 'Thank you. We will call the number you gave.',
    },
    fields: [
      {
        name: 'name',
        label: 'Name',
        type: 'text',
        required: true,
        autocomplete: 'name',
        half: true,
      },
      {
        name: 'phone',
        label: 'Phone',
        type: 'tel',
        required: true,
        autocomplete: 'tel',
        half: true,
      },
      {
        name: 'service',
        label: 'What needs doing?',
        type: 'select',
        required: true,
        options: [
          ...(await getCollection('services')).sort(byOrder).map((s) => s.data.title),
          'Something else, or not sure',
        ],
      },
      {
        name: 'postcode',
        label: 'ZIP code',
        type: 'text',
        required: true,
        autocomplete: 'postal-code',
        inputmode: 'numeric',
        maxLength: 12,
      },
      { name: 'details', label: 'Details', type: 'textarea' },
    ],
  }),
  contact: {
    submit: 'Send message',
    success: {
      title: 'Message sent',
      text: 'Thank you. We will reply to the email you gave.',
    },
    fields: [
      {
        name: 'name',
        label: 'Name',
        type: 'text',
        required: true,
        autocomplete: 'name',
      },
      {
        name: 'email',
        label: 'Email',
        type: 'email',
        required: true,
        autocomplete: 'email',
      },
      { name: 'message', label: 'Message', type: 'textarea', required: true },
    ],
  },
} satisfies Forms
