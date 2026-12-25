# Potluck Planner

A free sign-up sheet for potlucks. You send one link to the group chat, people
say whether they're coming and what they'll bring, and everyone sees the list
fill in.

**Live:** <https://nicoleyson.github.io/potluck-planner/>

It runs on GitHub Pages with a free Firebase database. There is no build step
and nothing to install.

| A guest signs up | A host runs it for people who won't | Seven themes |
| --- | --- | --- |
| ![A guest says they're coming and adds a dish](docs/guest.gif) | ![Jackie, the host, adds someone by name, puts a dish down for them and copies an invitation](docs/host.gif) | ![The same potluck in the Classic, Thanksgiving, Christmas, New Year's, Spring, Summer cookout and Halloween colours](docs/themes.gif) |

In the pictures, Nicole started the potluck, so she is its admin, and she picked
Jackie as the host.

## Contents

- [If you were sent a link](#if-you-were-sent-a-link)
- [If you're running the potluck](#if-youre-running-the-potluck)
- [Running it for people who won't use a website](#running-it-for-people-who-wont-use-a-website)
- [Who can do what](#who-can-do-what)
- [Privacy](#privacy)
- [Set up your own copy](#set-up-your-own-copy)
- [Working on the code](#working-on-the-code)

## If you were sent a link

1. **Open the link and sign in with Google.** Other guests see your name and
   photo, never your email.
2. **Answer "Are you coming?"** Opening the link doesn't count you in. Only
   people who say they're coming are in the head count.
3. **Tap "Bring a dish".** Pick the kind of dish and type what it is. The form
   suggests ideas nobody has taken yet.
4. **Or take something off the list.** Tap **I'll bring it** on anything marked
   *Needed*, or **That's me** on a dish the host put your name on.

The link stops taking new people once the potluck's day is over. If you joined
before then, you can still open it. A potluck with no date stays open.

Other things you can do:

- **Bringing a game?** New potlucks have an *Entertainment* section for things
  like a Steam Deck, board games or a speaker. It has no target, so it never
  shows as "still needed". On an older potluck, a host can add it under
  *Edit potluck details* → *Add a category*. Any section can be set to
  *No limit* there, so it has no number to reach.
- **Coming as a family?** Under "Who's in", tap *Coming as a family or group?*
  Give it a name and a head count, or join one a relative started. Anyone in
  the group can edit its dishes.
- **Dietary needs.** Tick what applies to you or anyone coming with you. The
  page shows each need as a count, with no names, and flags one that nothing
  on the list covers yet.
- **Add to calendar**, for Google Calendar or a file for Apple and Outlook.
- **Plans changed?** Tap *Change* next to your reply. If you can't come, your
  dishes come off the list and anything the host asked you for goes back to
  *Needed*.

## If you're running the potluck

1. **Start it.** Sign in and fill in **Host a new potluck**: a name, and the
   date, time and place if you know them.
2. **Set up the list.** Under **Edit potluck details**, choose the categories
   (mains, sides, desserts and so on), how many of each you want, and a colour
   theme for the occasion.
3. **Invite people.** Tap **Invite people**. It writes the invitation for you,
   with the date, place and link. Tap **Share** on a phone, or **Copy
   message**, and paste it into the group chat.
4. **Fill the gaps.**
   - **Request something:** each category has a *Request something* link. Type
     several things separated by commas ("Plates, cups, ice") and each becomes
     a *Needed* row anyone can claim.
   - **Assign a dish:** give a dish to a particular person.
5. **Chase people.** In **Invite people**, switch to **Reminder**. It lists
   what's still missing and who hasn't replied, ready to paste.

"Who's in" shows the head count and what each person is bringing. Hosts also
see who has nothing down yet, who hasn't replied and who can't come.

## Running it for people who won't use a website

Some relatives will never sign in. You can do it all for them.

- **A host who isn't on the site.** Under **Edit potluck details**, find
  *Who's hosting?*, choose *Someone who isn't on the site* and type their name.
  The flyer says "Hosted by Marianne", and Marianne never has to open it.
- **A guest who isn't on the site.** Under "Who's in", tap **Add someone who
  isn't on the site**. Type their name and how many people that is. They count
  in the head count straight away.
- **Their dish.** Tap **Put a dish down for them** under their name.
- **If they do sign in later,** they can tap **That's me** on their dish to
  take it over. Remove the by-name entry so they aren't counted twice.

## Who can do what

| | Guest | Co-host | Host | Admin |
| --- | :-: | :-: | :-: | :-: |
| Reply, bring dishes, join a family | ✓ | ✓ | ✓ | ✓ |
| Edit details, categories and colours | | ✓ | ✓ | ✓ |
| Request and assign dishes, edit anyone's dish | | ✓ | ✓ | ✓ |
| Add people by name, remove people | | ✓ | ✓ | ✓ |
| Send the invitation and reminder | | ✓ | ✓ | ✓ |
| Choose the host and co-hosts | | | | ✓ |

- The **admin** is whoever started the potluck. That never changes.
- The admin is also the **host** unless they pick someone else under *Who's
  hosting?*: a person who has joined, or just a name.
- **Co-hosts** are ticked by the admin from the people who have joined.
- Only people on the site's **hosts list** can start a potluck (see setup).
  Hosts and co-hosts picked inside a potluck don't need to be on it.

## Privacy

- Each potluck sits behind a secret code in its invite link
  (`.../potluck-planner/#casserole-k3x9q2mf7a`). The part after `#` is never
  sent to GitHub, and the database refuses to list potlucks, so codes can't be
  looked up. Treat the link like a password.
- Other guests see your name and Google photo, never your email.
- Whoever owns the Firebase project can see everyone who has signed in, under
  Authentication, then Users.

## Set up your own copy

About ten minutes, and free.

1. Go to <https://console.firebase.google.com>, sign in with a Google account,
   and create a project. You can switch Google Analytics off.
2. **Realtime Database, then Create database.** Pick any location and start in
   locked mode. Open the **Rules** tab, replace everything with the contents of
   `database.rules.json`, and press **Publish**.
3. **Authentication, Sign-in method, Google, Enable.** Leave the other
   providers off.
4. **Authentication, Settings, Authorized domains, Add domain**, and add
   `YOUR-GITHUB-USERNAME.github.io`.
5. **Add yourself to the hosts list.** In the database's **Data** tab, add a
   `hosts` key at the top level. Under it, add your Google email in lowercase
   with every `.` changed to `,`, set to `true`. For example
   `sam.rivera@example.com` becomes `sam,rivera@example,com: true`.
   If you sign in to the site before doing this, it shows you the exact key to
   add.
6. **Project settings (the gear), Your apps, Web (`</>`).** Register an app
   and copy the `firebaseConfig` it shows you.
7. In the GitHub repo, go to **Settings, Secrets and variables, Actions** and
   add four repository secrets from that config: `FIREBASE_API_KEY`,
   `FIREBASE_APP_ID`, `FIREBASE_PROJECT_ID` and `FIREBASE_DATABASE_URL`.
8. In **Settings, Pages**, set the source to **GitHub Actions**.
9. Push to `main`. Every push runs the tests, builds `config.js` from the
   secrets and publishes the site.

**When the rules change.** If you pull a newer version of this repo, paste
`database.rules.json` into the Rules tab and publish again. New features can
fail to save until you do.

**No keys in the repo.** `config.js` is gitignored, and the deploy builds it
from the secrets. These values aren't truly secret: the live site has to send
them to every visitor's browser so it can talk to Firebase. Keeping them out of
the repo keeps them out of code search and secret scanners. What protects the
data is the database rules.

## Working on the code

| File | What it does |
| --- | --- |
| `index.html`, `styles.css` | The page and how it looks |
| `app.js` | Draws the page and handles taps and forms |
| `logic.js` | The potluck's rules: head count, roles, what's still needed, the messages |
| `store-firebase.js` | Google sign-in and the shared database |
| `store-local.js` | Demo mode, saved in one browser only |
| `database.rules.json` | Who may read and change what in the database |
| `tests/` | Tests for `logic.js`, demo mode and the rules file |
| `config.example.js` | A template for your Firebase settings |
| `.github/workflows/pages.yml` | Tests, builds `config.js` and publishes |

**Run it on your computer:**

```bash
python3 -m http.server 8766 --bind 127.0.0.1
```

Then open <http://localhost:8766>. Without a `config.js` it runs in **demo
mode**: no sign-in, and everything is saved only in that browser. To use your
real database locally, copy `config.example.js` to `config.js` and fill it in.

**Run the tests** (needs Node 22 or newer, nothing to install):

```bash
node --test
```

The tests cover the rules in `logic.js`, the demo storage, and a set of checks
on `database.rules.json`. They don't open a browser or talk to Firebase, so
they can't prove the database rules behave as intended once published.
