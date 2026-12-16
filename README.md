# forge-dashboard

Admin dashboard for forge-backend. React 19, TypeScript, Vite and Tailwind.

## Run it

```sh
npm install
npm run dev
```

Then open http://localhost:5173. The API has to be running, with its migrations applied.

Two optional settings go in `.env.local`. [.env.example](.env.example) shows the defaults:

| Variable | What it is |
| --- | --- |
| `VITE_API_URL` | Where forge-backend runs |
| `VITE_TENANT_SLUG` | The tenant this dashboard signs in to |

If the dashboard doesn't run on port 5173, set `FRONTEND_URL` in the backend to match. The
backend uses it for CORS and for the links in verification emails.

## Pages

| Path | Who | What |
| --- | --- | --- |
| `/` | Admins | Signups, users by status, signed-in devices |
| `/users`, `/users/:id` | Admins | Find, edit, suspend and delete users, and sign out their devices |
| `/settings` | Admins | Tenant name, API key, example requests |
| `/account` | Everyone | Your profile, password and the devices you're signed in on |
| `/verify-email` | Signed out | Finish signing up, with the emailed link and your password |
| `/forgot-password`, `/reset-password` | Signed out | Choose a new password through an emailed link |

`Ctrl K` or `⌘K` opens search from any page. `/` jumps to the search box on the Users page.

## Where things are

- `src/api`: one file per part of the API. `axios.ts` adds the token and refreshes it when it expires.
- `src/components/ui`: the basic controls. Build new screens from these.
- `src/index.css`: every colour, for light and dark. Tailwind class names such as `bg-panel` and `text-ink-2` point here.
- `src/pages`: one file per page.

## Checks

```sh
npm run lint
npm run build
```
