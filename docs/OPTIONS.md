# Options

A new site runs with none of these.

## Form delivery: a webhook

Set `FORM_WEBHOOK_URL` in the site's `.env`: any https address that takes a JSON POST and answers 2xx
only once it has the message. `FORM_WEBHOOK_SECRET` is sent as a bearer token. To use an email API or a
CRM directly, replace the body of `deliver()` in `src/server/deliver.ts`; nothing else changes.

A visitor sees "sent" only after that 2xx. When nothing is connected, or it fails, the visitor sees "Not
sent" with your phone and email. `npm run dev` is a labeled demo. The limit on repeated posts is kept in
memory, for each running server, so on Vercel it is only a rough brake.

Tested by `tests/unit/forms.test.ts` and `tests/e2e/forms.spec.ts` against a local receiver. Not tested
against any real service.

## Host: Vercel

`./new-site northline --preset services --host vercel` adds one package, `vercel.json` and its own
`deploy/README.md`, and leaves out the container files. Tested by making the Vercel build locally; no
live deployment has been made.

## Not included

The source repositories have accounts, databases, dashboards and a rate limiter on Redis. All are tied to
their own app, so none were extracted. There is no analytics or email provider either. Add one to a site
when that site needs it, and bring it back here only after it has proven itself.
