// The potluck's rules live in logic.js, where they can be tested without a page.
import * as L from './logic.js';

// config.js holds this site's Firebase settings. It isn't in the repo: the deploy
// builds it from repo secrets (see README). Without it the page runs in demo mode.
async function loadConfig() {
  try {
    return (await import('./config.js')).firebaseConfig || null;
  } catch {
    return null;
  }
}

const TAGS = [
  ['vegetarian', 'Vegetarian'],
  ['vegan', 'Vegan'],
  ['gluten-free', 'Gluten-free'],
  ['dairy-free', 'Dairy-free'],
  ['nuts', 'Contains nuts'],
];
const TAG_LABEL = Object.fromEntries(TAGS);

// What a guest can say they need, and which dish tags make a dish right for it.
const NEEDS = [
  ['vegetarian', 'Vegetarian'],
  ['vegan', 'Vegan'],
  ['gluten-free', 'Gluten-free'],
  ['dairy-free', 'Dairy-free'],
  ['nut-allergy', 'Nut allergy'],
];
const COVERS = {
  vegetarian: ['vegetarian', 'vegan'],
  vegan: ['vegan'],
  'gluten-free': ['gluten-free'],
  'dairy-free': ['dairy-free', 'vegan'],
};

// Each theme is one set of flyer inks. "ink" is the main colour (the big block
// and the text), "pop" the second ink, "hi" the highlight for anything to act on.
const THEMES = {
  classic: { label: 'Classic', ink: '#2338c9', inkDeep: '#18278f', pop: '#ff4d7d', popDeep: '#c9184f', hi: '#ffd23f', paper: '#f1ebdf' },
  thanksgiving: { label: 'Thanksgiving', ink: '#6b2d1a', inkDeep: '#4a1d0f', pop: '#dc5a14', popDeep: '#a8410b', hi: '#f2c14e', paper: '#f5ead6' },
  christmas: { label: 'Christmas', ink: '#0c3b2e', inkDeep: '#07271e', pop: '#a8183a', popDeep: '#7a0f28', hi: '#f6c9d0', paper: '#f4ecdc' },
  newyear: { label: "New Year's", ink: '#191a3a', inkDeep: '#0d0e22', pop: '#d83a78', popDeep: '#ad2059', hi: '#f4c84a', paper: '#f0ede6' },
  spring: { label: 'Spring', ink: '#5f3a9c', inkDeep: '#432672', pop: '#e8528f', popDeep: '#bb2d69', hi: '#ffe066', paper: '#f4f1e6' },
  summer: { label: 'Summer cookout', ink: '#c9301d', inkDeep: '#9a2013', pop: '#12908f', popDeep: '#0c6b6a', hi: '#ffd23f', paper: '#f5efe0' },
  halloween: { label: 'Halloween', ink: '#3b1a66', inkDeep: '#26103f', pop: '#e85a0c', popDeep: '#b04106', hi: '#b7f03c', paper: '#efe9f5' },
};

// Ideas offered when someone picks a category. A category is matched by words in
// its name, so "Side dishes" still gets the sides list. Hosts can add their own.
const IDEAS = [
  [/main|entr/, ['Baked ziti', 'Pulled pork', 'Roast chicken', 'Veggie chili', 'Enchiladas', 'Stuffed peppers', 'Meatballs', 'Vegetable curry']],
  [/side/, ['Green salad', 'Mac and cheese', 'Roasted vegetables', 'Potato salad', 'Cornbread', 'Coleslaw', 'Rice pilaf', 'Garlic bread']],
  [/salad/, ['Green salad', 'Caesar salad', 'Pasta salad', 'Fruit salad', 'Bean salad', 'Slaw']],
  [/app|starter|snack|nibble/, ['Chips and salsa', 'Veggie tray', 'Cheese board', 'Hummus and pita', 'Deviled eggs', 'Spinach dip']],
  [/dessert|sweet|treat/, ['Brownies', 'Fruit salad', 'Cookies', 'Apple pie', 'Banana pudding', 'Lemon bars', 'Cupcakes']],
  [/drink|beverage/, ['Sparkling water', 'Lemonade', 'Iced tea', 'Juice', 'Soda', 'Coffee']],
  [/bread|roll/, ['Dinner rolls', 'Cornbread', 'Garlic bread', 'Focaccia', 'Biscuits']],
  [/suppl|plate|cup|ice|utensil|paper/, ['Plates', 'Cups', 'Napkins', 'Forks and spoons', 'Bag of ice', 'Serving spoons', 'Trash bags']],
  [/entertain|game|activit|music|fun\b/, ['Board games', 'Card games', 'Steam Deck', 'Nintendo Switch', 'Extra controllers', 'Karaoke', 'Bluetooth speaker', 'Jigsaw puzzle', 'A movie to watch']],
];
const SEASONAL = {
  thanksgiving: [[/main|entr/, ['Roast turkey', 'Glazed ham']], [/side/, ['Stuffing', 'Mashed potatoes', 'Green bean casserole', 'Cranberry sauce']], [/dessert|sweet/, ['Pumpkin pie', 'Pecan pie']], [/drink/, ['Apple cider']]],
  christmas: [[/main|entr/, ['Glazed ham', 'Roast beef']], [/side/, ['Scalloped potatoes', 'Roasted Brussels sprouts']], [/dessert|sweet/, ['Gingerbread cookies', 'Sugar cookies', 'Yule log']], [/drink/, ['Hot chocolate', 'Eggnog', 'Mulled cider']]],
  newyear: [[/main|entr/, ["Hoppin' John"]], [/side/, ['Collard greens']], [/app|starter|snack/, ['Shrimp cocktail']], [/drink/, ['Sparkling cider']]],
  spring: [[/main|entr/, ['Quiche', 'Baked ham']], [/side/, ['Asparagus', 'Deviled eggs']], [/dessert|sweet/, ['Carrot cake', 'Strawberry shortcake']]],
  summer: [[/main|entr/, ['Burgers', 'Grilled chicken', 'Veggie skewers']], [/side/, ['Corn on the cob', 'Watermelon', 'Baked beans']], [/dessert|sweet/, ['Ice pops', "S'mores"]], [/drink/, ['Lemonade', 'Iced tea']]],
  halloween: [[/main|entr/, ['Chili']], [/dessert|sweet/, ['Caramel apples', 'Pumpkin bread', 'Candy bowl']], [/drink/, ['Apple cider']]],
};

const LAST_STORE = 'potluck-last';
const DEFAULT_CATEGORIES = [
  ['Mains', 4], ['Sides', 4], ['Desserts', 3], ['Drinks', 2], ['Supplies', 2],
  // No target: nobody has to bring a game, so it never counts as "still needed".
  ['Entertainment', 0],
];
const CODE_WORDS = ['casserole', 'cobbler', 'cornbread', 'dumpling', 'lasagna', 'pierogi', 'gumbo', 'tamale', 'biscuit', 'chili'];
const CODE_RE = /([a-z]+-[a-z0-9]{10})$/;
const SAVE_FAILED = "That didn't save. Check your connection and try again.";

const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value == null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...kids.filter(Boolean));
  return node;
}

const shortId = () => Math.random().toString(36).slice(2, 10);

function newCode() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(11));
  const word = CODE_WORDS[bytes[10] % CODE_WORDS.length];
  return `${word}-${Array.from(bytes.slice(0, 10), (b) => letters[b % letters.length]).join('')}`;
}

// Accepts a bare code or a whole invite link.
const parseCode = (text) => (String(text || '').trim().toLowerCase().match(CODE_RE) || [])[1] || '';

let db;
let account;
let code = '';
let state = { meta: undefined, dishes: {}, members: {}, groups: {}, guests: {} };
let editing = null; // the dish being edited, or null when adding
let rsvpStep = ''; // 'ask' while changing a reply, 'confirm' before dropping dishes
let rsvpShown = '';
// Whether this person may open the potluck: 'checking' until its details and
// its list of people have both loaded, then 'in' or 'closed'.
let entry = 'checking';

const isOwner = () => Boolean(state.meta && state.meta.uid === account.uid);
// The host and any co-hosts can run the potluck. Only the host picks co-hosts.
const isHost = () => isOwner() || Boolean(state.meta?.cohosts?.[account.uid]);
// Whoever starts a potluck is its admin. They host it unless they pick someone else.
const hostUid = () => L.hostUid(state.meta);
const roleOf = (uid) => L.roleOf(state.meta, uid);
// Signed-in guests go by their Google name, so nobody is asked to type one.
const myName = () => (account.name || account.email.split('@')[0] || 'Guest').slice(0, 40);

/* ---------- Views ---------- */

const FRONT_VIEWS = ['signin', 'gate', 'missing', 'closed'];

function show(view) {
  for (const id of ['loading', ...FRONT_VIEWS, 'potluck']) $(id).hidden = id !== view;
  // Signing in and the join-or-start page share one flyer.
  $('front').hidden = !FRONT_VIEWS.includes(view);
}

function applyTheme(id) {
  const theme = THEMES[id] || THEMES.classic;
  const root = document.documentElement.style;
  root.setProperty('--ink', theme.ink);
  root.setProperty('--ink-deep', theme.inkDeep);
  root.setProperty('--pop', theme.pop);
  root.setProperty('--pop-deep', theme.popDeep);
  root.setProperty('--hi', theme.hi);
  root.setProperty('--paper', theme.paper);
}

function renderAccount() {
  document.querySelectorAll('.account').forEach((node) => {
    node.replaceChildren();
    if (!account.signOut) return;
    node.append(
      `Signed in as ${account.name || account.email}. `,
      el('button', {
        class: 'link', type: 'button', text: 'Sign out',
        onclick: async () => { await account.signOut(); location.reload(); },
      }),
    );
  });
}

/* ---------- Derived data ---------- */


// A dish nobody has yet: the host asked for it, or someone handed it back.
const isRequest = L.isRequest;
const categories = () => L.categories(state.meta);
const dishesByCategory = () => L.dishesByCategory(state.meta, state.dishes);


// The family or group a person is coming with, if any.
function groupOf(uid) {
  const gid = state.members?.[uid]?.group;
  return gid && state.groups?.[gid] ? { id: gid, ...state.groups[gid] } : null;
}

// Someone coming with the same family or group as you.
function inMyGroup(uid) {
  const mine = groupOf(account.uid);
  return Boolean(mine) && uid !== account.uid && state.members?.[uid]?.group === mine.id;
}

// Your own dishes, any dish if you host, and dishes your family or group is bringing.
const canEditDish = (dish) => dish.uid === account.uid || isHost() || (Boolean(dish.uid) && inMyGroup(dish.uid));

const rsvpOf = (uid) => state.members?.[uid]?.rsvp || '';

const myDishes = () => Object.entries(state.dishes || {})
  .filter(([, d]) => d.uid === account.uid)
  .map(([id, d]) => ({ id, ...d }));

// "A", "A and B", "A, B and C".
const listText = L.listText;

// Every change to your own entry carries your name, so it is never left without one.
function saveMe(fields = {}) {
  const me = { name: myName(), ...fields };
  if (account.photo) me.photo = account.photo;
  return db.update(`potlucks/${code}/members/${account.uid}`, me);
}

const splitList = (text) => String(text || '').split(/[,\n]/).map((t) => t.trim()).filter(Boolean);

// Ideas for a category: the host's own first, then seasonal, then the usual ones,
// minus anything someone is already bringing.
function ideasFor(cat) {
  if (!cat) return [];
  const name = cat.name.toLowerCase();
  const pick = (lists) => (lists || []).filter(([re]) => re.test(name)).flatMap(([, items]) => items);
  const taken = new Set(Object.values(state.dishes || {}).map((d) => (d.dish || '').toLowerCase()));
  const seen = new Set();
  return [...splitList(cat.ideas), ...pick(SEASONAL[state.meta?.theme]), ...pick(IDEAS)]
    .filter((idea) => {
      const key = idea.toLowerCase();
      if (taken.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
}



const whenText = (ev) => L.whenText(ev);
const countdownText = (ev) => L.countdownText(ev);

/* ---------- Rendering the potluck ---------- */

function render() {
  const ev = state.meta;
  if (ev === undefined) return;
  if (!ev) {
    show('missing');
    return;
  }
  if (entry === 'checking') return;
  if (entry === 'closed') {
    const when = whenText({ date: ev.date });
    $('closed-what').textContent = when
      ? `${ev.name} was on ${when}, so it's closed to new people.`
      : `${ev.name} has finished, so it's closed to new people.`;
    document.title = 'Potluck Planner';
    show('closed');
    return;
  }
  show('potluck');
  applyTheme(ev.theme);

  document.title = ev.name;
  $('ev-name').textContent = ev.name;
  // Size the headline to its longest word so any name fits the flyer.
  const longest = Math.max(6, ...ev.name.split(/\s+/).map((w) => w.length));
  $('ev-name').style.setProperty('--chars', longest);
  $('ev-name').classList.toggle('long', ev.name.length > 36);
  $('ev-when').textContent = whenText(ev);
  $('ev-place').textContent = ev.place || '';
  const hostedBy = L.hostName(ev, state.members);
  $('ev-host').textContent = hostedBy ? `Hosted by ${hostedBy}` : '';
  $('ev-note').textContent = ev.note || '';
  const countdown = countdownText(ev);
  $('ev-countdown').textContent = countdown;
  $('ev-countdown').hidden = !countdown;
  $('host-btn').hidden = !isHost();
  $('assign-btn').hidden = !isHost();
  $('invite-btn').hidden = !isHost();
  $('cal-row').hidden = !ev.date;
  renderRsvp();

  const groups = dishesByCategory();
  $('ev-summary').textContent = L.summaryText(groups);

  $('cats').replaceChildren(...groups.map(renderCategory));
  renderNeeds();
  renderPeople();
}

function renderCategory(group, index) {
  const rows = group.dishes.map(renderDish);
  if (group.open) {
    rows.push(el('li', { class: 'open-row' },
      el('button', {
        class: 'open', type: 'button',
        text: group.open === 1 ? '+ 1 spot open. Claim it.' : `+ ${group.open} spots open. Claim one.`,
        onclick: () => openDishDialog({ cat: group.id }),
      })));
  }
  if (!rows.length) rows.push(el('li', { class: 'empty', text: 'Nothing here yet.' }));
  if (isHost() && group.id) {
    rows.push(el('li', { class: 'host-row' },
      el('button', {
        class: 'link', type: 'button', text: `Request something for ${group.name}`,
        onclick: () => openDishDialog({ cat: group.id, request: true }),
      })));
  }

  return el('section', { class: `cat ink-${index % 2}` },
    el('h2', {},
      el('span', { text: group.name }),
      el('span', { class: 'count', 'aria-hidden': 'true', text: group.want ? `${group.taken}/${group.want}` : `${group.taken}` }),
      el('span', { class: 'sr', text: group.want ? `, ${group.taken} of ${group.want} taken` : `, ${group.taken} so far` })),
    el('ul', { class: 'dishes' }, ...rows),
  );
}

function renderDish(dish) {
  const mine = dish.uid === account.uid;
  const tags = (dish.tags || '').split(',').filter((t) => TAG_LABEL[t]);
  const tagSpans = tags.map((t) => el('span', { class: t === 'nuts' ? 'warn' : '', text: `, ${TAG_LABEL[t].toLowerCase()}` }));
  const editBtn = canEditDish(dish)
    ? el('button', {
        class: 'btn small', type: 'button', text: 'Edit',
        'aria-label': `Edit ${dish.dish}`,
        onclick: () => openDishDialog({ dish }),
      })
    : null;

  // Nobody has it yet: anyone can take it.
  if (isRequest(dish)) {
    return el('li', { class: 'dish request' },
      el('div', { class: 'dish-text' },
        el('span', { class: 'dish-name', text: dish.dish }),
        el('span', { class: 'dish-meta' }, el('span', { text: 'Needed' }), ...tagSpans)),
      el('div', { class: 'dish-actions' },
        el('button', { class: 'btn small solid', type: 'button', text: "I'll bring it", onclick: () => claimDish(dish) }),
        editBtn));
  }

  // Assigned by name to someone who hasn't signed in yet.
  const waiting = !dish.uid;
  const group = dish.uid ? groupOf(dish.uid) : null;
  const person = mine ? 'you' : dish.name;
  const who = waiting ? `For ${dish.name}`
    : group ? `${group.name} (${person})`
    : mine ? `${dish.name} (you)` : dish.name;
  const assigned = Boolean(dish.by) && dish.by !== dish.uid;

  return el('li', { class: 'dish' },
    el('div', { class: 'dish-text' },
      el('span', { class: 'dish-name', text: dish.dish }),
      el('span', { class: 'dish-meta' },
        el('span', { text: who }),
        ...tagSpans,
        assigned ? el('span', { class: 'assigned', text: "Host's request" }) : null)),
    (waiting || editBtn)
      ? el('div', { class: 'dish-actions' },
          waiting ? el('button', { class: 'btn small', type: 'button', text: "That's me", onclick: () => claimDish(dish) }) : null,
          editBtn)
      : null);
}

/* ---------- Dietary needs ---------- */

const plural = L.plural;

// Shows each need as a count (never a name) next to what on the list covers it.
function renderNeeds() {
  // People who can't come don't need feeding.
  const members = Object.values(state.members || {}).filter((m) => m.rsvp !== 'no');
  const dishes = Object.values(state.dishes || {}).filter((d) => !isRequest(d));
  const tagsOf = (d) => (d.tags || '').split(',');
  const mains = categories().filter((c) => /main|entr/i.test(c.name));
  const mainIds = new Set(mains.map((c) => c.id));

  const rows = NEEDS.map(([id, label]) => {
    const count = members.filter((m) => (m.needs || '').split(',').includes(id)).length;
    if (!count) return null;
    let status;
    let gap = false;
    if (id === 'nut-allergy') {
      const nutty = dishes.filter((d) => tagsOf(d).includes('nuts'));
      gap = nutty.length > 0;
      status = gap
        ? `Marked as containing nuts: ${nutty.map((d) => d.dish).join(', ')}.`
        : 'Nothing on the list is marked as containing nuts.';
    } else {
      const ok = dishes.filter((d) => tagsOf(d).some((t) => COVERS[id].includes(t)));
      const hasMain = ok.some((d) => mainIds.has(d.cat));
      if (!ok.length) {
        gap = true;
        status = `Nothing ${label.toLowerCase()} on the list yet.`;
      } else if (mainIds.size && !hasMain) {
        gap = true;
        status = `${plural(ok.length, 'dish', 'dishes')}, but no main yet.`;
      } else {
        status = `${plural(ok.length, 'dish', 'dishes')}${mainIds.size ? ', including a main' : ''}.`;
      }
    }
    const canAct = gap && id !== 'nut-allergy';
    const ask = { cat: mains[0]?.id, tags: [id] };
    return el('li', { class: gap ? 'need gap' : 'need' },
      el('div', { class: 'need-head' },
        el('strong', { text: label }),
        el('span', { class: 'count', 'aria-hidden': 'true', text: String(count) }),
        el('span', { class: 'sr', text: `, needed by ${plural(count, 'guest')}` })),
      el('p', { text: status }),
      canAct
        ? el('button', {
            class: 'link', type: 'button',
            text: isHost() ? `Request something ${label.toLowerCase()}` : `Bring something ${label.toLowerCase()}`,
            onclick: () => openDishDialog({ ...ask, request: isHost() }),
          })
        : null);
  }).filter(Boolean);

  const notes = [...new Set(members.map((m) => (m.needsNote || '').trim()).filter(Boolean))];
  if (notes.length) rows.push(el('li', { class: 'need' }, el('strong', { text: 'Also noted' }), el('p', { text: notes.join('; ') })));
  if (!rows.length) rows.push(el('li', { class: 'empty', text: 'Nobody has listed any yet.' }));
  $('needs-list').replaceChildren(...rows);

  const me = state.members?.[account.uid] || {};
  $('needs-btn').textContent = me.needs || me.needsNote ? 'Change my dietary needs' : 'Add my dietary needs';
}

function openNeedsDialog() {
  const form = $('needs-form');
  const me = state.members?.[account.uid] || {};
  const mine = new Set((me.needs || '').split(','));
  form.querySelectorAll('input[name="need"]').forEach((box) => { box.checked = mine.has(box.value); });
  form.note.value = me.needsNote || '';
  showError('needs-error', '');
  $('needs-dialog').showModal();
}

async function submitNeeds(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const needs = [...form.querySelectorAll('input[name="need"]:checked')].map((b) => b.value).join(',');
  try {
    await busy(form, () => saveMe({ needs, needsNote: form.note.value.trim() }));
  } catch (err) {
    console.error(err);
    showError('needs-error', SAVE_FAILED);
    return;
  }
  $('needs-dialog').close();
  toast('Dietary needs saved');
}

/* ---------- Are you coming? ---------- */

function renderRsvp(focus = false) {
  const answer = rsvpOf(account.uid);
  const mine = myDishes().map((d) => d.dish);
  const key = [answer, rsvpStep, ...mine].join('|');
  if (key === rsvpShown && !focus) return;
  rsvpShown = key;

  const box = $('rsvp');
  const button = (text, onclick, cls = 'btn small') => el('button', { class: cls, type: 'button', text, onclick });
  const step = (next) => () => { rsvpStep = next; renderRsvp(true); };
  if (rsvpStep === 'confirm') {
    box.replaceChildren(
      el('p', { text: `You're down for ${listText(mine)}. If you can't come, ${mine.length === 1 ? 'it comes' : 'they come'} off your name.` }),
      el('div', { class: 'rsvp-actions' },
        button("I can't come", () => setRsvp('no', true)),
        button('Keep my reply', step(''))));
  } else if (!answer || rsvpStep === 'ask') {
    box.replaceChildren(
      el('p', { text: 'Are you coming?' }),
      el('div', { class: 'rsvp-actions' },
        button("I'm coming", () => setRsvp('yes'), 'btn small yes'),
        button("Can't come", () => setRsvp('no'))));
  } else {
    box.replaceChildren(
      el('p', {},
        answer === 'yes' ? "You're coming. " : "You've said you can't come. ",
        button('Change', step('ask'), 'link')));
  }
  box.classList.toggle('asking', !answer || Boolean(rsvpStep));
  if (focus) box.querySelector('button')?.focus();
}

async function setRsvp(value, confirmed = false) {
  const mine = myDishes();
  // If the rest of your family is still coming, the family's dishes stay put.
  const familyComing = Object.entries(state.members || {}).some(([uid, m]) => inMyGroup(uid) && m.rsvp === 'yes');
  const dropping = value === 'no' && mine.length > 0 && !familyComing;
  if (dropping && !confirmed) {
    rsvpStep = 'confirm';
    renderRsvp(true);
    return;
  }
  try {
    if (dropping) {
      for (const dish of mine) {
        const path = `potlucks/${code}/dishes/${dish.id}`;
        // Something a host asked for goes back on the list; your own idea comes off.
        await (dish.by && dish.by !== account.uid ? db.update(path, { uid: '', name: '' }) : db.set(path, null));
      }
    }
    await saveMe({ rsvp: value });
  } catch (err) {
    console.error(err);
    toast(SAVE_FAILED);
    return;
  }
  rsvpStep = '';
  renderRsvp(true);
  toast(value === 'yes' ? "You're down as coming" : "You're down as not coming");
}

/* ---------- Who's in ---------- */


function renderPeople() {
  const who = L.whoIsComing(state);
  const host = isHost();
  const label = (p) => (p.uid === account.uid ? `${p.name} (you)` : p.name);
  const roleTag = (p) => (roleOf(p.uid) ? el('span', { class: 'role', text: roleOf(p.uid) }) : null);
  const avatar = (p) => (p.photo
    ? el('img', { src: p.photo, alt: '', width: 28, height: 28, referrerpolicy: 'no-referrer' })
    : el('span', { class: 'initial', 'aria-hidden': 'true', text: p.name.charAt(0).toUpperCase() }));
  // Guests see what people are bringing. Only hosts see who has nothing down yet.
  const bringing = (names) => {
    if (names.length) return el('span', { class: 'bringing', text: `Bringing ${listText(names)}` });
    return host ? el('span', { class: 'bringing none', text: 'Not bringing anything yet' }) : null;
  };

  $('people-count').textContent = L.headcountText(who.headcount);
  const rows = [
    ...who.families.map((g) =>
      el('li', {},
        el('span', { class: 'initial square', 'aria-hidden': 'true', text: String(g.count) }),
        el('span', { class: 'person-text' },
          el('strong', { text: g.name }),
          el('span', { class: 'sr', text: `, ${g.count} people` }),
          el('span', { class: 'group-who' },
            ...g.people.flatMap((p, i) => [
              el('span', { class: 'member' }, label(p), roleTag(p), i < g.people.length - 1 ? ',' : ''),
              ' ',
            ])),
          bringing(L.dishesOf(state.dishes, g.uids))))),
    ...who.solo.map((p) =>
      el('li', {},
        avatar(p),
        el('span', { class: 'person-text' },
          el('strong', { text: label(p) }), roleTag(p),
          bringing(L.dishesOf(state.dishes, [p.uid]))))),
    // People a host added by name, because they won't use the site themselves.
    ...who.added.map((g) =>
      el('li', {},
        el('span', {
          class: g.count > 1 ? 'initial square' : 'initial', 'aria-hidden': 'true',
          text: g.count > 1 ? String(g.count) : g.name.charAt(0).toUpperCase(),
        }),
        el('span', { class: 'person-text' },
          el('strong', { text: g.name }),
          g.count > 1 ? el('span', { class: 'sr', text: `, ${g.count} people` }) : null,
          bringing(L.dishesForName(state.dishes, g.name)),
          host ? el('button', {
            class: 'link', type: 'button', text: 'Put a dish down for them',
            'aria-label': `Put a dish down for ${g.name}`,
            onclick: () => openDishDialog({ assign: true, forName: g.name }),
          }) : null))),
  ];
  $('people').replaceChildren(...(rows.length
    ? rows
    : [el('li', { class: 'empty', text: "Nobody has said they're coming yet." })]));

  // Outside the list of people coming, say who the hosts are in words.
  const named = (p) => {
    const notes = [p.uid === account.uid ? 'you' : '', roleOf(p.uid).toLowerCase()].filter(Boolean);
    return notes.length ? `${p.name} (${notes.join(', ')})` : p.name;
  };
  const line = (title, list) => (list.length
    ? el('p', { class: 'rest' }, el('strong', { text: `${title}: ` }), list.map(named).join(', '))
    : null);
  $('people-rest').replaceChildren(...[
    line('No reply yet', who.noReply),
    line("Can't come", who.cantCome),
  ].filter(Boolean));

  $('group-btn').textContent = groupOf(account.uid) ? 'Change my group' : 'Coming as a family or group?';
  $('guest-btn').hidden = !host;
  $('people-manage').hidden = !(host && (who.people.some((p) => removable(p.uid)) || who.added.length));
  if ($('people-dialog').open) renderPeopleDialog();
}

// Hosts can take anyone off the list except themselves and the admin. Only the admin can remove the host.
const removable = (uid) => uid !== account.uid && uid !== state.meta.uid && (isOwner() || uid !== hostUid());

function renderPeopleDialog() {
  const status = { yes: 'Coming', no: "Can't come" };
  const rows = Object.entries(state.members || {})
    .filter(([uid]) => removable(uid))
    .map(([uid, m]) => ({ uid, name: m.name || 'Guest', rsvp: m.rsvp }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => el('li', {},
      el('span', { class: 'person-text' },
        el('strong', { text: p.name }),
        el('span', { class: 'bringing', text: status[p.rsvp] || 'No reply yet' })),
      el('button', {
        class: 'btn small danger', type: 'button', text: 'Remove',
        'aria-label': `Remove ${p.name}`,
        onclick: () => removePerson(p),
      })));
  const added = L.whoIsComing(state).added.map((g) => el('li', {},
    el('span', { class: 'person-text' },
      el('strong', { text: g.name }),
      el('span', { class: 'bringing', text: 'Added by a host' })),
    el('button', {
      class: 'btn small danger', type: 'button', text: 'Remove',
      'aria-label': `Remove ${g.name}`,
      onclick: () => removeGuest(g),
    })));
  rows.push(...added);
  $('people-list').replaceChildren(...(rows.length
    ? rows
    : [el('li', { class: 'empty', text: 'Nobody else is on the list.' })]));
}

/* ---------- People a host adds by name ---------- */

function openGuestDialog() {
  const form = $('guest-form');
  form.reset();
  showError('guest-error', '');
  $('guest-dialog').showModal();
  form.gname.focus();
}

async function submitGuest(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const name = L.cleanName(form.gname.value);
  if (!name) {
    showError('guest-error', 'Type their name.');
    return;
  }
  try {
    await busy(form, () => db.set(`potlucks/${code}/guests/${shortId()}`, {
      name, size: L.cleanSize(form.gsize.value), by: account.uid,
    }));
  } catch (err) {
    console.error(err);
    showError('guest-error', SAVE_FAILED);
    return;
  }
  $('guest-dialog').close();
  toast(`${name} is on the list`);
}

async function removeGuest(guest) {
  try {
    await db.set(`potlucks/${code}/guests/${guest.id}`, null);
  } catch (err) {
    console.error(err);
    toast(SAVE_FAILED);
    return;
  }
  toast(`${guest.name} is off the list`);
}

/* ---------- Messages for the group chat ---------- */

let shareKind = 'invite';

function shareMessage(kind) {
  const facts = { ...state, link: inviteLink() };
  return kind === 'remind' ? L.reminderText(facts) : L.inviteText(facts);
}

function setShareKind(kind) {
  shareKind = kind;
  $('share-invite').setAttribute('aria-pressed', String(kind === 'invite'));
  $('share-remind').setAttribute('aria-pressed', String(kind === 'remind'));
  $('share-text').value = shareMessage(kind);
}

function openShareDialog() {
  // Phones can hand the message straight to a chat app; elsewhere it's copied.
  const canShare = typeof navigator.share === 'function';
  $('share-send').hidden = !canShare;
  $('share-copy').classList.toggle('primary', !canShare);
  setShareKind('invite');
  $('share-dialog').showModal();
}

async function sendShare() {
  try {
    await navigator.share({ text: $('share-text').value });
  } catch (err) {
    // Closing the share sheet isn't a failure.
    if (err?.name !== 'AbortError') copyShare();
  }
}

async function copyShare() {
  const box = $('share-text');
  try {
    await navigator.clipboard.writeText(box.value);
    toast(shareKind === 'remind' ? 'Reminder copied' : 'Invitation copied');
  } catch {
    box.focus();
    box.select();
    toast('Press and hold the message to copy it.');
  }
}

async function removePerson(person) {
  try {
    await db.set(`potlucks/${code}/members/${person.uid}`, null);
    if (isOwner() && (state.meta.cohosts?.[person.uid] || state.meta.host === person.uid)) {
      await db.update(`potlucks/${code}/meta`, {
        cohosts: { ...state.meta.cohosts, [person.uid]: null },
        ...(state.meta.host === person.uid ? { host: null } : {}),
      });
    }
  } catch (err) {
    console.error(err);
    toast(SAVE_FAILED);
    return;
  }
  toast(`${person.name} is off the list`);
}

/* ---------- Families and groups ---------- */

function syncGroupFields() {
  const form = $('group-form');
  const choice = form.choice.value;
  const mine = groupOf(account.uid);
  $('group-fields').hidden = !(choice === 'new' || choice === 'stay');
  if (choice === 'stay' && mine) {
    form.gname.value = mine.name;
    form.size.value = mine.size;
  } else if (choice === 'new') {
    form.gname.value = '';
    form.size.value = 2;
  }
}

function openGroupDialog() {
  const form = $('group-form');
  const mine = groupOf(account.uid);
  const inUse = new Set(Object.values(state.members || {}).map((m) => m.group).filter(Boolean));
  const others = Object.entries(state.groups || {})
    .filter(([gid]) => inUse.has(gid) && gid !== mine?.id)
    .map(([gid, g]) => ({ id: gid, ...g }))
    .sort((a, b) => a.name.localeCompare(b.name));
  form.choice.replaceChildren(
    el('option', { value: 'solo', text: 'On my own' }),
    mine ? el('option', { value: 'stay', text: `With ${mine.name}` }) : null,
    ...others.map((g) => el('option', { value: `join:${g.id}`, text: `With ${g.name}` })),
    el('option', { value: 'new', text: 'With a new group' }),
  );
  form.choice.value = mine ? 'stay' : 'solo';
  showError('group-error', '');
  syncGroupFields();
  $('group-dialog').showModal();
}

async function submitGroup(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const base = `potlucks/${code}`;
  const choice = form.choice.value;
  const mine = groupOf(account.uid);
  const details = {
    name: form.gname.value.trim(),
    size: Math.max(1, Math.min(30, Number(form.size.value) || 1)),
  };
  if ((choice === 'new' || choice === 'stay') && !details.name) {
    showError('group-error', 'Give the group a name.');
    return;
  }
  try {
    await busy(form, async () => {
      let gid = '';
      if (choice === 'stay') {
        gid = mine.id;
        await db.set(`${base}/groups/${gid}`, { ...details, uid: mine.uid });
      } else if (choice === 'new') {
        gid = shortId();
        await db.set(`${base}/groups/${gid}`, { ...details, uid: account.uid });
      } else if (choice.startsWith('join:')) {
        gid = choice.slice(5);
      }
      // The last person out closes the group; otherwise it carries on without you.
      const lastOut = mine && gid !== mine.id
        && !Object.keys(state.members || {}).some((uid) => inMyGroup(uid));
      if (lastOut) await db.set(`${base}/groups/${mine.id}`, null);
      await saveMe(gid ? { group: gid, rsvp: 'yes' } : { group: '' });
    });
  } catch (err) {
    console.error(err);
    showError('group-error', SAVE_FAILED);
    return;
  }
  $('group-dialog').close();
  toast(choice === 'solo' ? "You're down as coming on your own" : 'Group saved');
}

/* ---------- Add to calendar ---------- */

// Times are left without a time zone, so a calendar reads them as local time.
function calendarTimes(ev) {
  const [y, m, d] = ev.date.split('-').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  const day = (t) => `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}`;
  if (!ev.time) {
    return { allDay: true, start: day(new Date(y, m - 1, d)), end: day(new Date(y, m - 1, d + 1)) };
  }
  const [h, min] = ev.time.split(':').map(Number);
  const stamp = (t) => `${day(t)}T${pad(t.getHours())}${pad(t.getMinutes())}00`;
  // There is no end time to go on, so the entry runs two hours.
  return { allDay: false, start: stamp(new Date(y, m - 1, d, h, min)), end: stamp(new Date(y, m - 1, d, h + 2, min)) };
}

function openCalendarDialog() {
  const ev = state.meta;
  const { start, end } = calendarTimes(ev);
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: ev.name, dates: `${start}/${end}`, details: `Sign-up list: ${inviteLink()}`,
  });
  if (ev.place) params.set('location', ev.place);
  $('cal-google').href = `https://calendar.google.com/calendar/render?${params}`;
  $('cal-what').textContent = [ev.name, whenText(ev)].filter(Boolean).join(', ');
  $('cal-dialog').showModal();
}

function calendarFile() {
  const ev = state.meta;
  const { allDay, start, end } = calendarTimes(ev);
  const esc = (text) => String(text).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Potluck Planner//EN', 'BEGIN:VEVENT',
    `UID:${code}@potluck-planner`,
    `DTSTAMP:${now}`,
    allDay ? `DTSTART;VALUE=DATE:${start}` : `DTSTART:${start}`,
    allDay ? `DTEND;VALUE=DATE:${end}` : `DTEND:${end}`,
    `SUMMARY:${esc(ev.name)}`,
    ev.place ? `LOCATION:${esc(ev.place)}` : '',
    `DESCRIPTION:${esc(`Sign-up list: ${inviteLink()}`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean)
    // Calendar files keep lines short; a longer one continues on the next, indented.
    .map((text) => text.match(/.{1,70}/gu).join('\r\n '))
    .join('\r\n') + '\r\n';
}

function downloadCalendarFile() {
  const url = URL.createObjectURL(new Blob([calendarFile()], { type: 'text/calendar' }));
  const link = el('a', { href: url, download: 'potluck.ics' });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $('cal-dialog').close();
  toast('Calendar file downloaded. Open it to add the potluck.');
}

/* ---------- Toast and errors ---------- */

let toastTimer;
function toast(message) {
  const node = $('toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 3200);
}

function showError(id, message) {
  $(id).textContent = message || '';
  $(id).hidden = !message;
}

async function busy(form, work) {
  const buttons = [...form.querySelectorAll('button')];
  buttons.forEach((b) => { b.disabled = true; });
  try {
    await work();
  } finally {
    buttons.forEach((b) => { b.disabled = false; });
  }
}

/* ---------- Add, assign or edit a dish ---------- */

// Who the dish is for, as the host's picker sees it.
function whoValue(dish) {
  if (!dish) return 'me';
  if (isRequest(dish)) return 'open';
  if (!dish.uid) return 'other';
  return dish.uid === account.uid ? 'me' : `uid:${dish.uid}`;
}

function syncWhoFields() {
  const form = $('dish-form');
  const who = isHost() ? form.who.value : 'me';
  $('name-wrap').hidden = who !== 'other';
  if (isHost() && !editing) {
    syncSaveLabel();
  }
  // Asking for several things at once only makes sense for new requests.
  $('dish-hint').hidden = !(who === 'open' && !editing);
  renderIdeas();
}

// Which button and note fit what the form is doing right now.
function dishWording() {
  const form = $('dish-form');
  const cat = categories().find((c) => c.id === form.cat.value);
  return { editing: Boolean(editing), who: isHost() ? form.who.value : 'me', food: L.isFood(cat) };
}

function syncSaveLabel() {
  $('dish-save').textContent = L.saveLabel(dishWording());
}

function renderIdeas() {
  const form = $('dish-form');
  const cat = categories().find((c) => c.id === form.cat.value);
  const ideas = ideasFor(cat);
  // Games and supplies aren't dishes: ask what it is, and skip the dietary boxes.
  const food = L.isFood(cat);
  $('dish-label').textContent = food ? 'The dish' : 'What is it?';
  form.dish.placeholder = food ? 'Roasted squash salad' : 'Steam Deck, Uno, a speaker';
  $('dish-tags').hidden = !food;
  if (!food) form.querySelectorAll('input[name="tag"]').forEach((box) => { box.checked = false; });
  syncSaveLabel();
  $('ideas').hidden = !ideas.length;
  $('idea-list').replaceChildren(...ideas.map((idea) =>
    el('button', {
      class: 'idea', type: 'button', text: idea,
      onclick: () => { form.dish.value = idea; form.dish.focus(); },
    })));
}

function openDishDialog({ cat, dish, assign, request, tags, forName } = {}) {
  const form = $('dish-form');
  const groups = dishesByCategory().filter((g) => g.id);
  if (!groups.length) {
    toast("The host hasn't added any categories yet.");
    return;
  }
  editing = dish || null;
  const host = isHost();
  const mine = !dish || dish.uid === account.uid;

  form.cat.replaceChildren(...groups.map((g) =>
    el('option', { value: g.id, text: g.open ? `${g.name} (${g.open} open)` : g.name })));

  $('who-wrap').hidden = !host;
  if (host) {
    const others = Object.entries(state.members || {})
      .filter(([uid]) => uid !== account.uid)
      .map(([uid, m]) => ({ uid, name: `${m.name || 'Guest'}${m.rsvp === 'no' ? " (can't come)" : ''}` }))
      .sort((a, b) => a.name.localeCompare(b.name));
    form.who.replaceChildren(
      el('option', { value: 'me', text: 'Me' }),
      ...others.map((m) => el('option', { value: `uid:${m.uid}`, text: m.name })),
      el('option', { value: 'other', text: "Someone who hasn't joined yet" }),
      el('option', { value: 'open', text: 'Nobody yet (anyone can claim it)' }),
    );
    const wanted = dish ? whoValue(dish) : forName ? 'other' : request ? 'open' : assign ? (others[0] ? `uid:${others[0].uid}` : 'other') : 'me';
    form.who.value = [...form.who.options].some((o) => o.value === wanted) ? wanted : 'other';
  }

  const firstOpen = groups.find((g) => g.open) || groups[0];
  form.name.value = dish && !dish.uid ? dish.name : (forName || '');
  form.dish.value = dish ? dish.dish : '';
  form.cat.value = (dish && groups.some((g) => g.id === dish.cat) ? dish.cat : cat) || firstOpen.id;
  const chosen = new Set(dish ? (dish.tags || '').split(',') : tags || []);
  form.querySelectorAll('input[name="tag"]').forEach((box) => { box.checked = chosen.has(box.value); });

  $('dish-title').textContent =
    !dish ? (request ? 'Request a dish' : assign ? 'Assign a dish' : 'What are you bringing?')
    : mine ? 'Edit your dish' : 'Edit dish';
  // A dish a host gave you (or your family) goes back on the list; one you added yourself is removed.
  const handBack = Boolean(dish) && Boolean(dish.uid) && Boolean(dish.by) && dish.by !== dish.uid && !host;
  $('dish-pass').hidden = !handBack;
  $('dish-remove').hidden = !dish || handBack;
  showError('dish-error', '');
  syncWhoFields();
  $('dish-dialog').showModal();
  ($('name-wrap').hidden || form.name.value ? form.dish : form.name).focus();
}

async function submitDish(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const host = isHost();
  const who = host ? form.who.value : 'me';
  const data = {
    dish: form.dish.value.trim(),
    cat: form.cat.value,
    tags: [...form.querySelectorAll('input[name="tag"]:checked')].map((b) => b.value).join(','),
  };
  const typedName = form.name.value.trim();

  // A dish someone in your family or group wrote down stays under their name.
  const shared = Boolean(editing) && !host && editing.uid !== account.uid;
  if (shared) {
    data.name = editing.name;
    data.uid = editing.uid;
  } else if (who === 'me') {
    data.name = myName();
    data.uid = account.uid;
  } else if (who === 'other') {
    data.name = typedName;
    data.uid = '';
  } else if (who === 'open') {
    data.name = '';
    data.uid = '';
  } else {
    data.uid = who.slice(4);
    data.name = state.members[data.uid]?.name || '';
  }
  // "by" records that the host gave this dish to someone else (or to nobody yet).
  // Editing a dish without changing whose it is leaves its name and "by" alone.
  const sameOwner = editing && editing.uid && editing.uid === data.uid;
  if (sameOwner && who !== 'me') data.name = editing.name;
  if (host && !sameOwner) data.by = data.uid === account.uid ? '' : account.uid;
  else if (!editing) data.by = '';

  if (!data.dish || (who !== 'open' && !data.name)) {
    showError('dish-error', who === 'other' ? 'Add their name and the dish.' : 'Add the dish.');
    return;
  }
  const several = who === 'open' && !editing;
  if (!several) data.dish = data.dish.slice(0, 80);
  // A new request can name several things, separated by commas.
  const names = several ? splitList(data.dish).slice(0, 12).map((n) => n.slice(0, 80)) : [data.dish];
  try {
    await busy(form, async () => {
      if (editing) return db.update(`potlucks/${code}/dishes/${editing.id}`, data);
      for (const dish of names) await db.add(`potlucks/${code}/dishes`, { ...data, dish, ts: db.stamp() });
    });
  } catch (err) {
    console.error(err);
    showError('dish-error', SAVE_FAILED);
    return;
  }
  // Bringing something means you're coming.
  if (!editing && who === 'me' && rsvpOf(account.uid) !== 'yes') saveMe({ rsvp: 'yes' }).catch(console.error);
  $('dish-dialog').close();
  toast(L.savedText({ ...dishWording(), who }));
}

async function changeDish(value, done) {
  if (!editing) return;
  try {
    await busy($('dish-form'), () => (value
      ? db.update(`potlucks/${code}/dishes/${editing.id}`, value)
      : db.set(`potlucks/${code}/dishes/${editing.id}`, null)));
  } catch (err) {
    console.error(err);
    showError('dish-error', SAVE_FAILED);
    return;
  }
  $('dish-dialog').close();
  toast(done);
}

async function claimDish(dish) {
  try {
    await db.update(`potlucks/${code}/dishes/${dish.id}`, { uid: account.uid, name: myName() });
    if (rsvpOf(account.uid) !== 'yes') await saveMe({ rsvp: 'yes' });
    toast(`${dish.dish} is yours`);
  } catch (err) {
    console.error(err);
    toast(SAVE_FAILED);
  }
}

/* ---------- Host: potluck details ---------- */

function catRow(cat = { id: shortId(), name: '', want: 2, ideas: '' }) {
  const row = el('div', { class: 'cat-row', 'data-id': cat.id },
    el('input', { class: 'cat-name', value: cat.name, maxlength: 40, placeholder: 'Salads', 'aria-label': 'Category name' }),
    el('input', { class: 'cat-want', type: 'number', min: 1, max: 30, value: cat.want, inputmode: 'numeric', 'aria-label': 'How many are needed' }),
    el('button', { class: 'btn small danger', type: 'button', text: 'Remove', onclick: () => row.remove() }),
    el('div', { class: 'checks cat-nolimit' },
      el('label', {}, el('input', { class: 'cat-open', type: 'checkbox' }), 'No limit: bring as many as you like')),
    el('input', { class: 'cat-ideas', value: cat.ideas || '', maxlength: 300, placeholder: 'Ideas to suggest, separated by commas (optional)', 'aria-label': `Ideas to suggest for ${cat.name || 'this category'}` }),
  );
  // "No limit" is a section with no number to reach: nothing in it ever shows
  // as open or still needed.
  const want = row.querySelector('.cat-want');
  const open = row.querySelector('.cat-open');
  const sync = () => {
    want.disabled = open.checked;
    if (open.checked) want.value = '';
    else if (!Number(want.value)) want.value = 2;
  };
  open.checked = !L.cleanWant(cat.want);
  open.addEventListener('change', sync);
  want.disabled = open.checked;
  if (open.checked) want.value = '';
  return row;
}

const inviteLink = () => `${location.origin}${location.pathname}#${code}`;

function openHostDialog() {
  const form = $('host-form');
  const ev = state.meta;
  form.name.value = ev.name || '';
  form.date.value = ev.date || '';
  form.time.value = ev.time || '';
  form.place.value = ev.place || '';
  form.note.value = ev.note || '';
  $('cat-rows').replaceChildren(...categories().map(catRow));
  const current = THEMES[ev.theme] ? ev.theme : 'classic';
  form.querySelectorAll('input[name="theme"]').forEach((radio) => { radio.checked = radio.value === current; });
  $('guest-link').value = inviteLink();
  // Co-hosts are picked from the people who have opened the invite link.
  const others = Object.entries(state.members || {})
    .filter(([uid]) => uid !== ev.uid)
    .map(([uid, m]) => ({ uid, name: m.name || 'Guest' }))
    .sort((a, b) => a.name.localeCompare(b.name));
  $('cohost-wrap').hidden = !isOwner();
  $('cohost-none').hidden = others.length > 0;
  // The admin picks the host from the people who have joined.
  form.owner.replaceChildren(
    el('option', { value: ev.uid, text: `Me (${myName()})` }),
    ...others.map((m) => el('option', { value: m.uid, text: m.name })),
    el('option', { value: BY_NAME, text: "Someone who isn't on the site" }));
  form.owner.value = ev.hostName ? BY_NAME : others.some((m) => m.uid === ev.host) ? ev.host : ev.uid;
  form.hostname.value = ev.hostName || '';
  $('cohost-boxes').replaceChildren(...others.map((m) =>
    el('label', {},
      el('input', { type: 'checkbox', name: 'cohost', value: m.uid, checked: Boolean(ev.cohosts?.[m.uid]) }),
      m.name)));
  syncOwnerNote();
  showError('host-error', '');
  $('host-dialog').showModal();
}


// The dropdown choice for a host who will never sign in: the admin types their name.
const BY_NAME = '__name';

function syncOwnerNote() {
  const form = $('host-form');
  const chosen = form.owner.selectedOptions[0];
  const typed = form.owner.value === BY_NAME;
  const other = Boolean(chosen) && !typed && form.owner.value !== state.meta.uid;
  $('hostname-wrap').hidden = !typed;
  $('owner-note').hidden = !(other || typed);
  if (other) {
    $('owner-note').textContent = `${chosen.textContent} is shown as the host and gets the host controls. You stay the admin, so you can change this any time.`;
  } else if (typed) {
    $('owner-note').textContent = "Guests see this name as the host. They never need to sign in: you run the potluck for them.";
  }
  // The host already has every co-host power, so their box is ticked and locked.
  form.querySelectorAll('input[name="cohost"]').forEach((box) => {
    const isPick = other && box.value === form.owner.value;
    if (isPick) box.checked = true;
    box.disabled = isPick;
  });
}

async function submitHost(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const cats = {};
  [...$('cat-rows').children].forEach((row, order) => {
    const name = row.querySelector('.cat-name').value.trim();
    if (!name) return;
    const want = L.cleanWant(row.querySelector('.cat-want').value, row.querySelector('.cat-open').checked);
    cats[row.dataset.id] = { name, want, order, ideas: row.querySelector('.cat-ideas').value.trim() };
  });
  // Only these fields are sent, so a co-host never touches who the host is.
  const meta = {
    name: form.name.value.trim(),
    date: form.date.value,
    time: form.time.value,
    place: form.place.value.trim(),
    note: form.note.value.trim(),
    theme: form.querySelector('input[name="theme"]:checked')?.value || 'classic',
    categories: cats,
  };
  let newHost = '';
  if (isOwner()) {
    meta.cohosts = Object.fromEntries(
      [...form.querySelectorAll('input[name="cohost"]:checked')].map((box) => [box.value, true]));
    // The host is stored beside the admin: either someone who has joined, who
    // gets the same powers as a co-host, or just a name for the flyer.
    const typed = form.owner.value === BY_NAME ? L.cleanName(form.hostname.value, 60) : '';
    if (form.owner.value === BY_NAME && !typed) {
      showError('host-error', "Type the host's name.");
      form.hostname.focus();
      return;
    }
    const pick = !typed && form.owner.value !== state.meta.uid ? form.owner.value : '';
    meta.host = pick || null;
    meta.hostName = typed || null;
    if (pick) meta.cohosts[pick] = true;
    if ((typed || pick) !== (state.meta.hostName || state.meta.host || '')) {
      newHost = typed || (pick ? form.owner.selectedOptions[0].textContent : 'You');
    }
  }
  if (!meta.name) {
    showError('host-error', 'Give the potluck a name.');
    return;
  }
  try {
    await busy(form, () => db.update(`potlucks/${code}/meta`, meta));
  } catch (err) {
    console.error(err);
    showError('host-error', SAVE_FAILED);
    return;
  }
  $('host-dialog').close();
  toast(newHost ? `${newHost} ${newHost === 'You' ? 'are' : 'is'} now the host` : 'Details saved');
}

async function copyInviteLink() {
  const input = $('guest-link');
  try {
    await navigator.clipboard.writeText(input.value);
    toast('Invite link copied');
  } catch {
    input.select();
    toast('Press and hold the link to copy it.');
  }
}

/* ---------- Join or host ---------- */

async function showGate() {
  show('gate');
  applyTheme('classic');
  document.title = 'Potluck Planner';
  const canHost = await account.canHost();
  $('new-form').hidden = !canHost;
  $('not-host').hidden = canHost;
  $('not-host-email').textContent = account.email || 'This account';
  $('not-host-key').textContent = L.hostsKey(account.email);
}

function submitJoin(e) {
  e.preventDefault();
  const found = parseCode($('join-code').value);
  if (!found) {
    showError('join-error', "That doesn't look like an invite link. Paste the whole link your host sent.");
    return;
  }
  location.hash = found;
}

async function submitNew(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const name = form.name.value.trim();
  if (!name) return;
  showError('new-error', '');
  const fresh = newCode();
  const meta = {
    name,
    date: form.date.value,
    time: form.time.value,
    place: form.place.value.trim(),
    note: '',
    theme: 'classic',
    categories: Object.fromEntries(
      DEFAULT_CATEGORIES.map(([catName, want], order) => [shortId(), { name: catName, want, order }])),
    uid: account.uid,
    createdAt: Date.now(),
  };
  try {
    await busy(form, () => db.set(`potlucks/${fresh}/meta`, meta));
  } catch (err) {
    console.error(err);
    showError('new-error', /permission/i.test(err.code || err.message)
      ? "This account isn't on this site's list of people who can start a potluck."
      : SAVE_FAILED);
    return;
  }
  sessionStorage.setItem('potluck-just-made', fresh);
  location.hash = fresh;
}

/* ---------- Opening a potluck ---------- */

function openPotluck() {
  localStorage.setItem(LAST_STORE, code);
  const base = `potlucks/${code}`;
  let membersLoaded = false;
  const gone = () => { state.meta = null; render(); };

  // Decided once, when the potluck's details and its list of people are both
  // here: after the potluck's day, only people already on the list get in.
  const enter = () => {
    if (entry !== 'checking' || !state.meta || !membersLoaded) return;
    if (!L.canJoin(state.meta, state.members, account.uid)) {
      entry = 'closed';
      return;
    }
    entry = 'in';
    // Opening the link puts your name on the list so a host can assign you things.
    // It doesn't say you're coming: that is your own answer. Whoever just made
    // the potluck is coming, though.
    const justMade = sessionStorage.getItem('potluck-just-made') === code;
    saveMe(justMade ? { rsvp: 'yes' } : {}).catch(console.error);
    if (justMade) {
      sessionStorage.removeItem('potluck-just-made');
      openHostDialog();
    }
  };

  db.watch(`${base}/meta`, (meta) => { state.meta = meta; enter(); render(); }, gone);
  db.watch(`${base}/dishes`, (dishes) => { state.dishes = dishes || {}; render(); }, console.error);
  db.watch(`${base}/members`, (members) => {
    state.members = members || {};
    membersLoaded = true;
    enter();
    render();
  }, console.error);
  db.watch(`${base}/groups`, (groups) => { state.groups = groups || {}; render(); }, console.error);
  db.watch(`${base}/guests`, (guests) => { state.guests = guests || {}; render(); }, console.error);
}

/* ---------- Start ---------- */

function wire() {
  $('tag-boxes').replaceChildren(...TAGS.map(([value, label]) =>
    el('label', {}, el('input', { type: 'checkbox', name: 'tag', value }), label)));

  $('theme-boxes').replaceChildren(...Object.entries(THEMES).map(([id, t]) =>
    el('label', { class: 'theme' },
      el('input', { type: 'radio', name: 'theme', value: id, onchange: () => applyTheme(id) }),
      el('span', { class: 'swatch', 'aria-hidden': 'true' },
        ...[t.ink, t.pop, t.hi].map((c) => el('i', { style: `background:${c}` }))),
      t.label)));

  $('bring-btn').addEventListener('click', () => openDishDialog());
  $('assign-btn').addEventListener('click', () => openDishDialog({ assign: true }));
  $('host-btn').addEventListener('click', openHostDialog);
  $('dish-form').addEventListener('submit', submitDish);
  $('dish-form').who.addEventListener('change', () => {
    const form = $('dish-form');
    form.name.value = '';
    syncWhoFields();
  });
  $('dish-form').cat.addEventListener('change', renderIdeas);
  $('need-boxes').replaceChildren(...NEEDS.map(([value, label]) =>
    el('label', {}, el('input', { type: 'checkbox', name: 'need', value }), label)));
  $('needs-btn').addEventListener('click', openNeedsDialog);
  $('needs-form').addEventListener('submit', submitNeeds);
  $('needs-cancel').addEventListener('click', () => $('needs-dialog').close());
  $('group-btn').addEventListener('click', openGroupDialog);
  $('group-form').addEventListener('submit', submitGroup);
  $('group-form').choice.addEventListener('change', syncGroupFields);
  $('people-manage').addEventListener('click', () => { renderPeopleDialog(); $('people-dialog').showModal(); });
  $('people-close').addEventListener('click', () => $('people-dialog').close());
  $('guest-btn').addEventListener('click', openGuestDialog);
  $('guest-form').addEventListener('submit', submitGuest);
  $('guest-cancel').addEventListener('click', () => $('guest-dialog').close());
  $('invite-btn').addEventListener('click', openShareDialog);
  $('share-invite').addEventListener('click', () => setShareKind('invite'));
  $('share-remind').addEventListener('click', () => setShareKind('remind'));
  $('share-send').addEventListener('click', sendShare);
  $('share-copy').addEventListener('click', copyShare);
  $('share-close').addEventListener('click', () => $('share-dialog').close());
  $('cal-btn').addEventListener('click', openCalendarDialog);
  $('cal-file').addEventListener('click', downloadCalendarFile);
  $('cal-google').addEventListener('click', () => $('cal-dialog').close());
  $('cal-close').addEventListener('click', () => $('cal-dialog').close());
  $('group-cancel').addEventListener('click', () => $('group-dialog').close());
  $('dish-remove').addEventListener('click', () => changeDish(null, 'Dish removed'));
  $('dish-pass').addEventListener('click', () => changeDish({ uid: '', name: '' }, 'Back on the list for someone else'));
  $('dish-cancel').addEventListener('click', () => $('dish-dialog').close());
  $('host-form').addEventListener('submit', submitHost);
  $('host-form').owner.addEventListener('change', syncOwnerNote);
  $('host-cancel').addEventListener('click', () => $('host-dialog').close());
  // Picking a colour set previews it; closing without saving puts the saved one back.
  $('host-dialog').addEventListener('close', () => applyTheme(state.meta?.theme));
  $('copy-link').addEventListener('click', copyInviteLink);
  $('cat-add').addEventListener('click', () => {
    const row = catRow();
    $('cat-rows').append(row);
    row.querySelector('input').focus();
  });
  $('join-form').addEventListener('submit', submitJoin);
  $('new-form').addEventListener('submit', submitNew);
  const toGate = () => {
    localStorage.removeItem(LAST_STORE);
    history.replaceState(null, '', location.pathname);
    location.reload();
  };
  $('leave').addEventListener('click', toGate);
  $('missing-back').addEventListener('click', toGate);
  $('closed-back').addEventListener('click', toGate);
  window.addEventListener('hashchange', () => location.reload());
}

async function start() {
  wire();
  const firebaseConfig = await loadConfig();
  const live = Boolean(firebaseConfig && firebaseConfig.databaseURL && firebaseConfig.apiKey);
  $('banner').hidden = live;

  let backend;
  try {
    const { connect } = await import(live ? './store-firebase.js' : './store-local.js');
    backend = await connect(firebaseConfig);
  } catch (err) {
    console.error(err);
    $('loading').textContent = "The potluck list couldn't load. Check your connection and reload the page.";
    return;
  }

  if (backend.signIn) {
    show('signin');
    $('google-signin').addEventListener('click', async () => {
      try {
        await backend.signIn();
        location.reload();
      } catch (err) {
        if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(err.code)) return;
        console.error(err);
        toast(err.code === 'auth/unauthorized-domain'
          ? "This website isn't approved for sign-in yet. The host needs to add it in Firebase."
          : err.code === 'auth/popup-blocked'
            ? 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.'
            : "Sign-in didn't work. Try again.");
      }
    });
    return;
  }

  ({ db, account } = backend);
  renderAccount();

  // The code after the # is the invite. Browsers never send that part to a server.
  code = parseCode(location.hash) || parseCode(localStorage.getItem(LAST_STORE));
  if (!code) {
    showGate();
    return;
  }
  if (location.hash.slice(1) !== code) history.replaceState(null, '', `#${code}`);
  openPotluck();
}

start();
