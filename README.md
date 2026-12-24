# Potluck Planner

A free one-page sign-up sheet for potlucks. Send friends one link, everyone
signs in with Google, and the list fills in as people say what they're bringing.

**Live:** <https://nicoleyson.github.io/potluck-planner/>

It runs on GitHub Pages with a free Firebase database, and has no build step.

## What it does

**For guests**
- Sign in with Google, then open the invite link your host sent.
- Tap an open spot to say what you're bringing, with dietary tags if you like.
- Take anything marked **Needed**, or tap **That's me** on a dish the host put
  your name on.
- **Ideas:** the form suggests dishes for the category you picked, leaving out
  anything someone is already bringing. The colour theme adds seasonal ones.
- **Families and groups:** under "Who's in", start a group with a name and a
  head count, or join one a family member already started. Your dishes then
  show under the group's name, and anyone in the group can edit them or change
  the group's name and size.
- **Are you coming?** Opening the link doesn't count you in. You answer
  "I'm coming" or "Can't come", and only people who are coming are in the head
  count. Signing up for a dish counts as coming. If you later can't come, your
  own dishes come off the list and anything a host asked for goes back to
  "Needed".
- **Add to calendar:** for Google Calendar, or a calendar file for Apple and
  Outlook.
- **Dietary needs:** tick what applies to you or anyone coming with you. The
  page shows each need as a count, without names, next to what on the list
  covers it, and flags a need that nothing covers yet.
- Edit or remove your own dishes. If the host gave you one and you can't bring
  it, **I can't bring it** puts it back on the list for someone else.

**For hosts**
- **Host a new potluck:** each potluck gets its own secret invite link.
- **Assign a dish:** give a dish to someone who has joined, to someone who
  hasn't yet (by name), or to nobody yet so anyone can claim it.
- **Request something:** each category has a "Request something" link. List
  several things separated by commas and each becomes a **Needed** row that
  anyone can claim.
- **Your own ideas:** add suggestions for any category under "Edit potluck
  details". They're offered first when guests pick that category.
- **Head count:** "Who's in" totals everyone who said they're coming, counting
  each group at the size it gave. It lists what each person is bringing, and
  shows hosts who has nothing down yet, who hasn't replied and who can't come.
- **Remove someone:** takes a person off "Who's in". Their dishes stay for you
  to edit.
- **Co-hosts:** under "Edit potluck details", tick anyone who has opened the
  invite link. Co-hosts can do everything a host can except pick co-hosts.
  They don't need to be on the hosts list.
- **Admin and host:** whoever starts a potluck is its admin. Setting it up for
  someone else? Under "Edit potluck details", pick them under "Who's hosting?".
  They show as the host and get the host controls; you stay the admin and can
  change it any time. They don't need to be on the hosts list: that list only
  decides who can *start* a potluck.
- **Edit potluck details:** the name, date, place, a note to guests, the
  categories and how many of each are needed.
- **Colours:** pick a set to suit the occasion: Classic, Thanksgiving,
  Christmas, New Year's, Spring, Summer cookout or Halloween.
- Only people on your **hosts** list can start a potluck. Anyone with an invite
  link can join one.

## Privacy

- Each potluck sits behind a secret code in its invite link
  (`.../potluck-planner/#casserole-k3x9q2mf7a`). The part after `#` is never
  sent to GitHub, and the database refuses to list potlucks, so codes can't be
  looked up.
- Other guests see your name and Google photo, never your email.
- As the Firebase project owner, you can see everyone who has signed in under
  Authentication -> Users.

## What's here

| File | What it does |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page |
| `config.example.js` | A template for your Firebase settings |
| `config.js` | Your real settings. Gitignored, so it never reaches GitHub |
| `.github/workflows/pages.yml` | Builds `config.js` from repo secrets and publishes the site |
| `store-firebase.js` | Google sign-in and the shared list |
| `store-local.js` | Demo mode, saved in one browser only |
| `database.rules.json` | Who may read and change what |

Without a `config.js`, the page runs in **demo mode**: no sign-in, and
everything is saved only in your own browser. That's handy for trying it out.

## Set it up (about ten minutes, free)

1. Go to <https://console.firebase.google.com>, sign in with a Google account,
   and create a project. You can switch Google Analytics off.
2. **Realtime Database -> Create database.** Pick any location and start in
   locked mode. Open the **Rules** tab, replace everything with the contents of
   `database.rules.json`, and press **Publish**.
3. **Authentication -> Sign-in method -> Google -> Enable.** Leave the other
   providers off.
4. **Authentication -> Settings -> Authorized domains -> Add domain**, and add
   `YOUR-GITHUB-USERNAME.github.io`.
5. **Add yourself as a host.** In the database's **Data** tab, add a `hosts`
   key at the top level. Under it, add one entry per host: their Google email in
   lowercase with every `.` changed to `,`, set to `true` (a boolean, no
   quotes). For example `sam.rivera@example.com` becomes `sam,rivera@example,com: true`.
   Nobody can add themselves from the website.
6. **Project settings (the gear) -> Your apps -> Web (`</>`)**. Register an app
   and copy the `firebaseConfig` it shows you.
7. **To run it on your own computer,** copy `config.example.js` to `config.js`
   and fill in those values. Check that there is a `databaseURL`; if not, copy
   the URL from the top of the Realtime Database page.
8. **To publish it,** go to the GitHub repo's **Settings -> Secrets and
   variables -> Actions** and add four repository secrets from the same
   config: `FIREBASE_API_KEY`, `FIREBASE_APP_ID`, `FIREBASE_PROJECT_ID` and
   `FIREBASE_DATABASE_URL`.
9. In the repo's **Settings -> Pages**, set the source to **GitHub Actions**.
10. Push to `main`. Every push checks the scripts, builds `config.js` from the
    secrets and publishes the site.

**No keys in the repo:** `config.js` is gitignored, and the deploy builds it
from the secrets. These values aren't truly secret, though: the live site has to
send them to every visitor's browser so it can talk to Firebase. Keeping them
out of the repo keeps them out of code search and secret scanners. What protects
the data is the database rules, which stop guests from changing each other's
dishes or the potluck's details.

## Hosting a potluck

1. Open the site, sign in, and fill in **Host a new potluck**.
2. Copy the invite link and send it to your group chat. It works like a
   password, so only share it with guests.
3. Adjust the categories and colours under **Edit potluck details**.

## Run it on your computer

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

Then open <http://localhost:8766>.
