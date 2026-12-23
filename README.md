# Vue Sample Email Service

A small mock email inbox built with Vue 3. It runs fully in the browser with a few made-up messages, so there is no backend or account to set up. I built it to practise component structure, routing and shared state in a familiar kind of UI.

<!-- Screenshot placeholder: add docs/screenshot.png, then replace this comment with ![Inbox screenshot](docs/screenshot.png) -->

## What you can do

- Browse the Inbox and Archive
- Open an email in a side panel
- Archive or unarchive, one at a time or in bulk
- Mark emails as read or unread
- Select single emails or everything in the current list

## Run it

You need Node.js 18 or newer.

```sh
npm install
npm run dev
```

Vite prints the local address (usually http://localhost:5173).

Other commands:

```sh
npm test         # offline tests
npm run build    # production build into dist/
npm run preview  # serve the build locally
```

## Stack

- Vue 3 and Vue Router 4
- Vuex 4 for app state (Pinia is installed and registered, but no Pinia stores exist yet)
- Sass
- Vite 4
- Node's built-in test runner

## Known limits

- Mock data only. Nothing is sent or received.
- Nothing is saved, so a page reload resets the inbox.
- The Logout button does nothing.
- Buttons show `(a)`, `(r)` and `(Esc)` hints, but keyboard shortcuts are not wired up.
- The list is hidden while an email is open.
- Not designed for small screens.
