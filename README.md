# Vue Sample Email Service

A small mock email inbox built with Vue 3. It runs fully in the browser with a few made-up messages, so there is no backend or account to set up. I built it to practise component structure, routing and shared state in a familiar kind of UI.

![The inbox with one email selected](docs/inbox.png)

![An open email](docs/screenshot.png)

## What you can do

- Browse the Inbox and Archive
- Open an email in a side panel
- Archive or unarchive, one at a time or in bulk
- Mark emails as read or unread
- Select single emails or everything in the current list
- Use the keyboard: `a` archives or unarchives, `r` marks as read or unread, `Esc` closes the open email. In a list, `a` and `r` act on the selected emails.

## Run it

You need Node.js 22.12 or newer (20.19 and later 20.x versions also work).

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
- Vuex 4 for app state
- Sass
- Vite 8
- Node's built-in test runner

## Known limits

- Mock data only. Nothing is sent or received.
- Nothing is saved, so a page reload resets the inbox.
- The Logout button does nothing.
- The list is hidden while an email is open.
- Not designed for small screens.
