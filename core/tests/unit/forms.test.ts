import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FormDefinition } from '../../src/lib/forms.ts'
import { validate } from '../../src/lib/validate.ts'
import { deliver, type DeliveryEnv } from '../../src/server/deliver.ts'
import { allow } from '../../src/server/rate-limit.ts'
import { submit, TRAP } from '../../src/server/submit.ts'

const form: FormDefinition = {
  submit: 'Send',
  success: { title: 'Message sent', text: 'Thank you.' },
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'phone', label: 'Phone', type: 'tel' },
    { name: 'topic', label: 'Topic', type: 'select', options: ['One', 'Two'] },
  ],
}
const raw = { name: 'Ada', email: 'ada@example.com', phone: '555 010 0100', topic: 'One' }
const hook = { FORM_WEBHOOK_URL: 'https://hook.test/', FORM_WEBHOOK_SECRET: 's3cret' }

let visitor = 0
const post = (env: DeliveryEnv, send?: typeof fetch, values: Record<string, string> = raw) =>
  submit({
    id: 'contact',
    form,
    raw: values,
    address: `visitor-${visitor++}`,
    site: 'Test',
    env,
    send,
  })
const answer = (status: number) => async () => new Response(null, { status })
const never: typeof fetch = async () => assert.fail('nothing should be sent')

test('validation trims, drops unknown fields, and explains each problem', () => {
  assert.deepEqual(validate(form.fields, { ...raw, name: '  Ada \n L ', admin: 'yes' }), {
    values: { ...raw, name: 'Ada L' },
    errors: {},
  })
  const { errors } = validate(form.fields, { email: 'no', phone: '12', topic: 'Three' })
  assert.deepEqual(Object.keys(errors), ['name', 'email', 'phone', 'topic'])
  assert.match(validate(form.fields, { name: 'x'.repeat(201) }).errors.name!, /under 200/)
})

test('success is claimed only after the receiver accepts', async () => {
  let sent: RequestInit | undefined
  const result = await post(hook, async (_url, init) => {
    sent = init
    return new Response(null, { status: 202 })
  })
  assert.equal(result.state, 'sent')
  assert.deepEqual(JSON.parse(sent!.body as string).values, raw)
  assert.equal((sent!.headers as Record<string, string>).authorization, 'Bearer s3cret')
})

test('anything short of acceptance says so and offers another way', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const broken = async () => {
    throw new TypeError('network')
  }
  const results = [
    await post(hook, answer(500)),
    await post(hook, answer(302)),
    await post(hook, broken),
    await post({}, never),
  ]
  for (const result of results) {
    assert.equal(result.state, 'error')
    assert.equal(result.fallback, true)
    assert.ok(result.status >= 500)
  }
  const logged = log.mock.calls.flatMap((c) => c.arguments).join(' ')
  assert.doesNotMatch(logged, /Ada|example\.com|0100/, 'logs hold nothing the visitor wrote')
})

test('a demo sends nothing and never says it did', async () => {
  const result = await post({ ...hook, FORM_DELIVERY: 'demo' }, never)
  assert.equal(result.state, 'demo')
  assert.match(result.title, /nothing was sent/)
})

test('invalid and automated posts are refused before delivery', async () => {
  assert.equal((await post(hook, never, { ...raw, name: '' })).status, 422)
  const trapped = await post(hook, never, { ...raw, [TRAP]: 'x' })
  assert.equal(trapped.state, 'error')
  assert.equal(trapped.fallback, true)
})

test('an unknown form is refused', async () => {
  const result = await submit({ id: 'x', form: null, raw, address: 'a', site: 'T', env: hook })
  assert.equal(result.status, 400)
})

test('five posts in ten minutes, then a wait', () => {
  for (let i = 0; i < 5; i++) assert.equal(allow('10.0.0.1', 1000), true)
  assert.equal(allow('10.0.0.1', 1000), false)
  assert.equal(allow('10.0.0.2', 1000), true)
  assert.equal(allow('10.0.0.1', 1000 + 10 * 60 * 1000), true)
})

test('deliver gives an https receiver the message, not a redirect', async () => {
  let mode: RequestRedirect | undefined
  await deliver(
    { id: '1', form: 'f', site: 's', submittedAt: '', values: {} },
    hook,
    async (_u, init) => {
      mode = init?.redirect
      return new Response()
    },
  )
  assert.equal(mode, 'manual')
})

test('a date must be a real day, and still to come when asked', () => {
  const date = { name: 'day', label: 'Date', type: 'date', required: true, upcoming: true } as const
  const problem = (day: string) => validate([date], { day }).errors.day
  assert.match(problem('')!, /Choose a date/)
  assert.match(problem('2027-02-30')!, /Choose a date/)
  assert.match(problem('tomorrow')!, /Choose a date/)
  assert.match(problem('2020-01-01')!, /still to come/)
  assert.equal(problem(new Date().toISOString().slice(0, 10)), undefined)
  assert.equal(
    validate([{ ...date, upcoming: false }], { day: '2020-01-01' }).errors.day,
    undefined,
  )
})
