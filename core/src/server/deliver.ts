import type { Values } from '../lib/validate.ts'

export interface Submission {
  id: string
  form: string
  site: string
  submittedAt: string
  values: Values
}

export interface DeliveryEnv {
  FORM_DELIVERY?: string
  FORM_WEBHOOK_URL?: string
  FORM_WEBHOOK_SECRET?: string
}

/** Only `delivered` means that somebody has the message. */
export type Delivery = 'delivered' | 'demo' | 'unconfigured' | 'failed'

/**
 * Sends one form message. This is the only place that does: to use an email provider
 * or a database instead, replace the body and keep the promise in the return type.
 */
export async function deliver(
  submission: Submission,
  env: DeliveryEnv,
  send: typeof fetch = fetch,
): Promise<Delivery> {
  if (env.FORM_DELIVERY === 'demo') return 'demo'
  if (!env.FORM_WEBHOOK_URL) return 'unconfigured'
  try {
    const response = await send(env.FORM_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(env.FORM_WEBHOOK_SECRET && { authorization: `Bearer ${env.FORM_WEBHOOK_SECRET}` }),
      },
      body: JSON.stringify(submission),
      // A redirect would turn the POST into a GET and could still end in a 200.
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    })
    if (response.ok) return 'delivered'
    // Never log what the visitor wrote.
    console.error(`[form] ${submission.form} ${submission.id}: receiver said ${response.status}`)
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'unknown'
    console.error(`[form] ${submission.form} ${submission.id}: not delivered (${reason})`)
  }
  return 'failed'
}
