# Focus Timer

A small focus timer with a task list. Pick how long to focus and how long to rest, press Start, and the
page counts down, switches to a break by itself and keeps a tally of the focus sessions you finished today.

- **Timer**: Focus and Break modes, Start, Pause and Reset. Default 25 minutes of focus and 5 of rest.
- **Tasks**: add a task (up to 80 characters), tick it off, delete it.
- **Settings**: focus and break length, whole minutes from 1 to 60.
- **Finished today**: focus sessions completed on the current calendar day.
- **Saved in your browser**: tasks, settings and the daily count live in `localStorage`. If the browser blocks
  storage the app says so and keeps working until the page is closed.

There is no login and no account, so there are no seeded users and no seed password. The page makes no
network calls of its own. The API only serves `/api/health` and, when present, the built web files.

## Layout

```
apps/web/   React + Vite single page app (the product)
apps/api/   Express server: /api/health and static hosting of apps/web/dist
packages/   shared contract and generated clients from the starter
```

The timer rules (validation, countdown reducer, storage) are plain functions in `apps/web/src/lib/focus/`.
The page is `apps/web/src/pages/FocusPage.tsx`.

## Run it locally

Node.js 20 or newer.

```bash
npm install
npm run dev        # web on http://localhost:5173, API on :5000
```

## Check it

```bash
npm run typecheck
npm run test                                  # unit tests
npm run test:coverage --workspaces            # unit tests with the 90% coverage gate
npm run test:e2e --workspace @scaffold/web    # Playwright specs in apps/web/e2e
```

The coverage gate covers all source in `apps/web/src` and `apps/api/src`: 90% of lines, branches, functions
and statements, with only test files left out. It needs `@vitest/coverage-v8` version 2, which the CI workflow
adds on the fly. The end-to-end specs use Playwright's fake clock, so a 1-minute session finishes instantly.
Install a browser once with `npx playwright install chromium`.

## Host the static site

The app is a static site. Build it and upload the folder:

```bash
npm run build --workspace @scaffold/web
```

Everything in `apps/web/dist/` is the whole site: `index.html` plus hashed assets. Any static host can serve
it. Nothing needs to run on a server, because the data stays in each visitor's browser.

## Put it online in one page

1. Build: `npm install && npm run build --workspace @scaffold/web`.
2. Pick a static host (Netlify, Cloudflare Pages, GitHub Pages, S3 plus a CDN, or your own Nginx).
3. Publish the `apps/web/dist` folder. For a host that builds for you, use the build command above and
   `apps/web/dist` as the publish directory.
4. The app has one route, `/`, so no rewrite rule is needed. Serving over HTTPS is recommended.
5. Open the URL, add a task, start a session. Reload the page: the task and settings should still be there.

To serve it from your own server with Node instead, run `npm run build` and `npm run start`. The Express
process serves `apps/web/dist` and `/api/health` on `$PORT` (default 5000). A `Dockerfile` and `compose.yaml`
are included for container hosting.

No keys or passwords are needed to build or host this app. Do not commit a `.env` file.
