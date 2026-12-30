# Putting this site live

Nothing here runs by itself. Each step is yours to take.

## Before the first launch

1. `npm run check:launch` lists everything still left from the starter. Fix it all.
2. `npm run e2e` passes.
3. `VERCEL=1 npm run build` builds the way Vercel will.

## On Vercel

1. Push the site to its own GitHub repository.
2. In Vercel, choose Add New, then Project, and import the repository. The settings are found
   from `vercel.json`; change nothing.
3. Under Settings, then Environment Variables, add `FORM_WEBHOOK_URL` and, if you use it,
   `FORM_WEBHOOK_SECRET`. Without the first, forms say they are not connected and show your phone
   and email. Deploy again after changing them.
4. Under Settings, then Domains, add the domain in `site.config.json`.

**Update:** push to the main branch.
**Go back:** in Deployments, open the last good one and choose Promote to Production.

The limit on form posts is kept in memory, so on Vercel it slows abuse down but does not stop it.
Turn on a rate limit rule for `/form-result/` in the project's Firewall if you get spam.

## After it is live

- Send yourself one message through each form and check that it arrived.
- Open the site on a phone.
- Paste the address into a chat to see the link preview.
