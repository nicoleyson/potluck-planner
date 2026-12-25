// The rules of a potluck, with no page and no database in them, so they can be
// tested on their own (see tests/). app.js draws what these work out.

// "A", "A and B", "A, B and C".
export const listText = (items) => (items.length < 3
  ? items.join(' and ')
  : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

export const plural = (n, word, many = `${word}s`) => (n === 1 ? `1 ${word}` : `${n} ${many}`);

const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/* ---------- Who runs it ---------- */

// Whoever starts a potluck is its admin. They host it unless they pick someone
// who has joined, or type the name of a host who isn't on the site.
export function hostUid(meta) {
  if (!meta) return '';
  if (meta.hostName) return '';
  return meta.host || meta.uid || '';
}

export function hostName(meta, members = {}) {
  if (!meta) return '';
  if (meta.hostName) return meta.hostName;
  return members?.[hostUid(meta)]?.name || '';
}

export function roleOf(meta, uid) {
  if (!meta || !uid) return '';
  if (uid === hostUid(meta)) return 'Host';
  if (uid === meta.uid) return 'Admin';
  return meta.cohosts?.[uid] ? 'Co-host' : '';
}

// The admin, the host they picked and any co-hosts can all run the potluck.
export const canRun = (meta, uid) => Boolean(meta && uid && (meta.uid === uid || meta.cohosts?.[uid] === true));

/* ---------- Dishes ---------- */

export function categories(meta) {
  return Object.entries(meta?.categories || {})
    .map(([id, c]) => ({ id, name: c.name, want: Number(c.want) || 0, order: c.order || 0, ideas: c.ideas || '' }))
    .sort((a, b) => a.order - b.order);
}

// A dish nobody has yet: the host asked for it, or someone handed it back.
export const isRequest = (dish) => !dish.uid && !dish.name;

// A category for things nobody eats: games, music, plates and cups. Its name
// decides it, so a host's own "Games and music" counts too.
const NOT_FOOD = /entertain|game|activit|music|fun\b|suppl|plate|cup|utensil|paper|decor/i;
export const isFood = (cat) => !NOT_FOOD.test(cat?.name || '');

export function dishesByCategory(meta, dishes = {}) {
  const cats = categories(meta);
  const known = new Set(cats.map((c) => c.id));
  const groups = new Map(cats.map((c) => [c.id, []]));
  const orphans = [];
  Object.entries(dishes || {})
    .map(([id, d]) => ({ id, ...d }))
    .sort((a, b) => (a.ts || 0) - (b.ts || 0))
    .forEach((d) => (known.has(d.cat) ? groups.get(d.cat) : orphans).push(d));
  const list = cats.map((c) => ({ ...c, dishes: groups.get(c.id) }));
  if (orphans.length) list.push({ id: '', name: 'Other', want: 0, dishes: orphans });
  return list.map((g) => {
    const taken = g.dishes.filter((d) => !isRequest(d)).length;
    const requests = g.dishes.length - taken;
    return { ...g, taken, open: Math.max(0, g.want - g.dishes.length), requests };
  });
}

// The words on the form's button and in the note after saving. Only food is
// called a dish: a Steam Deck is just "it".
export function saveLabel({ editing = false, who = 'me', food = true } = {}) {
  if (editing) return 'Save changes';
  if (who === 'open') return 'Add to the list';
  if (who === 'me') return food ? 'Add my dish' : 'Add it';
  return food ? 'Assign dish' : 'Assign it';
}

export function savedText({ editing = false, who = 'me', food = true } = {}) {
  if (editing) return 'Changes saved';
  if (who === 'open') return 'Added to the list';
  if (who === 'me') return food ? 'Dish added' : 'Added';
  return food ? 'Dish assigned' : 'Assigned';
}

// How many dishes the potluck is after, and how many nobody has yet.
export function dishTotals(groups) {
  return {
    // In a section with no target that isn't food, only what a host asked for
    // counts: someone's Steam Deck isn't a dish.
    total: groups.reduce((n, g) => n + (g.want === 0 && !isFood(g) ? g.requests : Math.max(g.want, g.dishes.length)), 0),
    needed: groups.reduce((n, g) => n + g.open + g.requests, 0),
  };
}

export function summaryText(groups) {
  const { total, needed } = dishTotals(groups);
  if (total === 0) return '';
  if (needed === 0) return 'Every dish is covered. Extras are still welcome.';
  return needed === 1 ? `1 of ${total} dishes still needed.` : `${needed} of ${total} dishes still needed.`;
}

// What signed-in people (by id) are bringing, oldest first.
export const dishesOf = (dishes, uids) => Object.values(dishes || {})
  .filter((d) => d.uid && uids.includes(d.uid))
  .sort((a, b) => (a.ts || 0) - (b.ts || 0))
  .map((d) => d.dish);

// What a host put down for someone by name, because they aren't on the site.
export const dishesForName = (dishes, name) => Object.values(dishes || {})
  .filter((d) => !d.uid && d.name && sameName(d.name, name))
  .sort((a, b) => (a.ts || 0) - (b.ts || 0))
  .map((d) => d.dish);

/* ---------- Who's coming ---------- */

// Sorts everyone into the "Who's in" list. People count once they say they're
// coming. A family counts as its stated size, or the members coming if that's
// more. People a host added by name count as coming.
export function whoIsComing({ members = {}, groups = {}, guests = {} } = {}) {
  const people = Object.entries(members || {})
    .map(([uid, m]) => {
      const gid = m.group;
      const group = gid && groups?.[gid] ? { id: gid, ...groups[gid] } : null;
      return { uid, ...m, name: m.name || 'Guest', group };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const coming = people.filter((p) => p.rsvp === 'yes');
  const byGroup = new Map();
  coming.filter((p) => p.group).forEach((p) => {
    if (!byGroup.has(p.group.id)) byGroup.set(p.group.id, { ...p.group, people: [] });
    byGroup.get(p.group.id).people.push(p);
  });
  const families = [...byGroup.values()]
    .map((g) => ({
      ...g,
      count: Math.max(Number(g.size) || 1, g.people.length),
      // The family's dishes count whoever in it wrote them down.
      uids: people.filter((p) => p.group?.id === g.id).map((p) => p.uid),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const solo = coming.filter((p) => !p.group);
  const added = Object.entries(guests || {})
    .map(([id, g]) => ({ id, name: g.name || 'Guest', count: Math.max(1, Math.min(30, Number(g.size) || 1)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    people,
    families,
    solo,
    added,
    noReply: people.filter((p) => !p.rsvp),
    cantCome: people.filter((p) => p.rsvp === 'no'),
    headcount: solo.length
      + families.reduce((n, g) => n + g.count, 0)
      + added.reduce((n, g) => n + g.count, 0),
  };
}

export const headcountText = (n) => (n === 0 ? 'Nobody yet' : n === 1 ? '1 person' : `${n} people`);

/* ---------- Dates ---------- */

export function whenText(ev, locale) {
  if (!ev?.date) return '';
  const [y, m, d] = ev.date.split('-').map(Number);
  let text = new Date(y, m - 1, d).toLocaleDateString(locale, {
    weekday: 'long', month: 'long', day: 'numeric',
  });
  if (ev.time) {
    const [h, min] = ev.time.split(':').map(Number);
    text += ' at ' + new Date(y, m - 1, d, h, min).toLocaleTimeString(locale, {
      hour: 'numeric', minute: '2-digit',
    });
  }
  return text;
}

export function countdownText(ev, now = new Date()) {
  if (!ev?.date) return '';
  const [y, m, d] = ev.date.split('-').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((new Date(y, m - 1, d) - today) / 86400000);
  if (days < 0) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

// A potluck is over once its day has ended, by the clock of whoever is looking.
// One with no date never ends.
export function isOver(ev, now = new Date()) {
  if (!ev?.date) return false;
  const [y, m, d] = ev.date.split('-').map(Number);
  if (!y || !m || !d) return false;
  return now >= new Date(y, m - 1, d + 1);
}

// New people can't join a potluck that is over. Whoever is already on its
// list, and the admin who started it, can always open it.
export const canJoin = (meta, members, uid, now = new Date()) =>
  !isOver(meta, now) || meta?.uid === uid || Boolean(members?.[uid]);

/* ---------- Messages for the group chat ---------- */

// Every message is its lines, a gap, then how to sign up.
const message = (lines, link) => [...lines, '', "Tap the link to say you're coming and pick what to bring:", link].join('\n');

// The invitation a host pastes into the family chat.
export function inviteText({ meta, members = {}, link, locale }) {
  const when = whenText(meta, locale);
  const where = [when, meta.place].filter(Boolean).join(', ');
  const host = hostName(meta, members);
  return message([
    `You're invited to ${meta.name}!`,
    where,
    host ? `Hosted by ${host}` : '',
  ].filter(Boolean), link);
}

// What's still missing, by category, in words: "2 mains, 1 dessert".
export function stillNeeded(groups) {
  return groups
    .filter((g) => g.open + g.requests > 0)
    .map((g) => {
      const asked = g.dishes.filter(isRequest).map((d) => d.dish).filter(Boolean);
      const open = g.open ? `${g.open} more for ${g.name}` : '';
      return [open, ...asked].filter(Boolean).join(', ');
    })
    .filter(Boolean);
}

// The nudge a host sends when the list has gaps or people haven't replied.
export function reminderText({ meta, dishes = {}, members = {}, groups = {}, guests = {}, link, locale, now }) {
  const cats = dishesByCategory(meta, dishes);
  const needed = stillNeeded(cats);
  const { noReply } = whoIsComing({ members, groups, guests });
  const soon = countdownText(meta, now);
  const when = whenText(meta, locale);
  const first = soon === 'Today' ? `${meta.name} is today!`
    : soon === 'Tomorrow' ? `${meta.name} is tomorrow!`
    : when ? `${meta.name} is on ${when}.`
    : `A reminder about ${meta.name}.`;
  return message([
    first,
    needed.length ? `Still needed: ${needed.join('; ')}.` : 'Every dish is covered. Extras are still welcome.',
    noReply.length ? `Haven't heard from: ${listText(noReply.map((p) => p.name))}.` : '',
  ].filter(Boolean), link);
}

/* ---------- Small checks ---------- */

export const hostsKey = (email) => String(email || '').toLowerCase().replaceAll('.', ',');

// A name a host typed for someone who isn't on the site.
export const cleanName = (text, max = 40) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, max);

// How many of something a section is after. 0 means no limit.
export const cleanWant = (value, noLimit = false) =>
  (noLimit ? 0 : Math.max(0, Math.min(30, Math.round(Number(value)) || 0)));

export const cleanSize = (value) => Math.max(1, Math.min(30, Math.round(Number(value)) || 1));
