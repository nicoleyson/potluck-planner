# Potluck Planner

A one-page sign-up sheet for a potluck. Guests open a link, say what they're
bringing, and everyone sees the list fill in. It runs on GitHub Pages and a
free Firebase database, with no build step.

## What's here

| File | What it does |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page |
| `config.js` | Where your Firebase settings go |
| `store-firebase.js` | Shared list, stored in Firebase |
| `store-local.js` | Preview mode, stored in one browser only |
| `database.rules.json` | Who may change what in the database |

Until `config.js` is filled in, the page runs in preview mode: it works, but
the list lives only in your own browser.

## Turn on sharing (about five minutes, free)

1. Go to <https://console.firebase.google.com>, sign in with a Google account,
   and create a project. You can switch Google Analytics off.
2. **Build → Realtime Database → Create database.** Pick any location and
   start in locked mode. Open the **Rules** tab, replace everything with the
   contents of `database.rules.json`, and press **Publish**.
3. **Build → Authentication → Get started → Sign-in method → Anonymous →
   Enable.** This gives each device an id so guests can edit their own dish.
   Nobody has to make an account.
4. **Authentication → Settings → Authorized domains → Add domain**, and add
   `YOUR-GITHUB-USERNAME.github.io`.
5. **Project settings (the gear) → Your apps → Web (`</>`)**. Register an app
   (no hosting needed) and copy the `firebaseConfig` it shows you.
6. Paste it into `config.js` in place of `null`, keeping `export const`. Check
   that it includes a `databaseURL` line; if not, copy the URL from the top of
   the Realtime Database page.
7. Commit and push. Open the site and fill in the setup form straight away:
   the first person to do so becomes the host.

The config values are meant to be public. The database rules are what stop
guests from editing each other's dishes or the event details.

## Hosting a potluck

- After setup, the page shows two links. Send the **guest link** to the group.
  Keep the **host link** for yourself: it's the only way to edit the event
  from another device.
- As host you can change the details, the categories and how many of each are
  needed, and edit or remove any dish.
- To start over for a new potluck, delete the `potluck` entry in the Realtime
  Database page of the Firebase console, then reload the site.

## Things to know

- Anyone with the guest link can read the list and add a dish, so keep to
  first names and leave out anything you wouldn't post in the group chat.
- A guest can edit their dish only from the browser they added it in.
- Firebase's free plan allows 100 people connected at once and 1 GB of
  storage, far more than a potluck needs.

## Run it on your computer

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

Then open <http://localhost:8766>.
