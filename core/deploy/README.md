# Putting this site live

Nothing here runs by itself. Each step is yours to take.

## Before the first launch

1. `npm run check:launch` lists everything still left from the starter. Fix it all.
2. `npm run e2e` passes.
3. On the server, `.env` has `FORM_WEBHOOK_URL`. Without it the forms say they are not connected
   and show your phone and email.

## On your own server (Podman and Caddy)

In a clone of the site on the server:

```sh
cp .env.example .env            # then fill it in
podman-compose -f deploy/compose.yml up -d --build
curl -I http://127.0.0.1:4321/  # expect 200
npm run caddy                   # prints the block to add to your Caddyfile; needs no install
```

If you copied this site by hand, first set `name:` in `deploy/compose.yml`: two sites with the same
name replace each other. For a second site on the same server also choose another port: `SITE_PORT=4322` in front of the
compose command, and `npm run caddy -- 4322`.

Point the domain's DNS at the server before reloading Caddy, so that it can get a certificate.

Without containers, `dist/` is the whole site: copy it to any machine with Node 22 and run
`node dist/server/entry.mjs`. It needs no `npm install` there.

**Update:** `git pull`, then the same compose command.
**Go back:** `git checkout <the last good commit>`, then the same compose command.

## After it is live

- Send yourself one message through each form and check that it arrived.
- Open the site on a phone.
- Paste the address into a chat to see the link preview.

## Previewing at another address

Add the name to `extraHosts` in `site.config.json` and build again. Without that, forms on the
preview answer 403, because the site only trusts its own names.
