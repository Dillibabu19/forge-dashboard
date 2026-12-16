# forge-dashboard

The web pages of forge-backend: the sign-in pages that apps send their users to, and the dashboard
where tenants are managed. React 19, TypeScript, Vite and Tailwind.

## Run it

```sh
npm install
npm run dev
```

Then open http://localhost:5173 and create an account. The API has to be running, with its
migrations applied.

`npm run dev` looks for the API at http://localhost:8000. To use another address, set `VITE_API_URL`
in `.env.local`. If the dashboard doesn't run on port 5173, set `FRONTEND_URL` in the backend to
match. The backend uses it for CORS, for sign-ins and for the links in emails.

## Pages

**For people who sign in to an app.** Each tenant has its own, with its name and logo.

| Path | What |
| --- | --- |
| `/auth/:tenant/login`, `/signup` | Sign in or sign up, then go back to the app |
| `/auth/:tenant/verify-email`, `/forgot-password`, `/reset-password` | The emailed links |
| `/auth/:tenant/signed-in`, `/signed-out` | For apps without a home page |
| `/auth/problem` | Explains a sign-in link that an app got wrong |

**For people who manage tenants**, with a Forge account. `/login`, `/signup` and the other sign-in
pages are theirs.

| Path | What |
| --- | --- |
| `/` | Opens your last tenant, or shows your invitations |
| `/new` | Create a tenant |
| `/t/:tenant` | Signups, users by status, signed-in devices. First steps while there are no users |
| `/t/:tenant/users`, `/users/:id` | Find, edit, suspend and delete users, and sign out their devices |
| `/t/:tenant/app` | Client ID and secret, redirect URLs, home page and sign-in address, and examples to connect the app |
| `/t/:tenant/team` | Invite people, change their role, remove them |
| `/t/:tenant/settings` | Name, logo, API key, delete the tenant |
| `/account` | Your password, and the devices you're signed in on |

`Ctrl K` or `⌘K` opens search on every page with a sidebar. It finds users, pages and tenants.

## Where things are

- `src/App.tsx`: every route.
- `src/api`: one file per part of the API. `axios.ts` adds the token and refreshes it when it expires.
- `src/components/ui`: the basic controls. Build new screens from these.
- `src/index.css`: every colour, for light and dark. Tailwind class names such as `bg-panel` and `text-ink-2` point here.
- `src/lib`: hooks, formatting, and `authSite.ts`, which knows whose sign-in pages are open.
- `src/pages`: one file per page.

## Checks

GitHub runs both on every push.

```sh
npm run lint
VITE_API_URL=http://localhost:8000 npm run build
```

In PowerShell, put `$env:VITE_API_URL="http://localhost:8000"; ` in front of `npm run build` instead.

## Deploy it

Build with `VITE_API_URL` set to the address of the API. The build stops without it. Then serve
the `dist` folder from any static host, with two settings:

- **Answer every unknown path with `index.html`**, or the links in emails end in a 404. In nginx,
  that is `try_files $uri /index.html;`. Most hosts call it a single-page app or rewrite rule.
- **Send the header `Content-Security-Policy: frame-ancestors 'none'`**, so no other site can show
  the sign-in page inside its own and collect clicks.

The dashboard and the API have to share a domain, such as `auth.example.com` and `api.example.com`.
