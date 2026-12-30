import type { Forms } from './lib/forms.ts'

// Every form on the site. Add one here, then `<Form id="..." />` on a page.
// Validation, the server and the page all follow from this list.
export const forms = {
  // A request, not a booking: the restaurant answers before the table is theirs.
  table: {
    submit: 'Send request',
    success: {
      title: 'Request sent',
      text: 'Thank you. The table is yours once we call or write back to confirm it.',
    },
    fields: [
      { name: 'date', label: 'Date', type: 'date', required: true, upcoming: true, half: true },
      {
        name: 'time',
        label: 'Time',
        type: 'select',
        required: true,
        half: true,
        options: ['5:00 pm', '6:00 pm', '7:00 pm', '8:00 pm', '9:00 pm'],
      },
      {
        name: 'people',
        label: 'How many people?',
        type: 'select',
        required: true,
        options: ['1', '2', '3', '4', '5', '6', 'More than 6'],
      },
      { name: 'name', label: 'Name', type: 'text', required: true, autocomplete: 'name' },
      { name: 'phone', label: 'Phone', type: 'tel', required: true, autocomplete: 'tel' },
      {
        name: 'notes',
        label: 'Anything we should know?',
        type: 'textarea',
        hint: 'Allergies, a high chair, a birthday.',
      },
    ],
  },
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
