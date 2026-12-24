import { firebaseConfig } from './config.js';

const TAGS = [
  ['vegetarian', 'Vegetarian'],
  ['vegan', 'Vegan'],
  ['gluten-free', 'Gluten-free'],
  ['dairy-free', 'Dairy-free'],
  ['nuts', 'Contains nuts'],
];
const TAG_LABEL = Object.fromEntries(TAGS);
const FOOD_COLORS = 5;
const HOST_KEY_STORE = 'potluck-host-key';
const NAME_STORE = 'potluck-my-name';
const DEFAULT_CATEGORIES = [
  ['Mains', 4], ['Sides', 4], ['Desserts', 3], ['Drinks', 2], ['Plates, cups and ice', 2],
];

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

let state = { loading: true, event: null, dishes: {}, isHost: false, uid: null };
let store;
let editingDishId = null;

/* ---------- Derived data ---------- */

function categories() {
  return Object.entries(state.event?.categories || {})
    .map(([id, c]) => ({ id, name: c.name, want: Number(c.want) || 0, order: c.order || 0 }))
    .sort((a, b) => a.order - b.order);
}

function dishesByCategory() {
  const cats = categories();
  const known = new Set(cats.map((c) => c.id));
  const groups = new Map(cats.map((c) => [c.id, []]));
  const orphans = [];
  Object.entries(state.dishes || {})
    .map(([id, d]) => ({ id, ...d }))
    .sort((a, b) => (a.ts || 0) - (b.ts || 0))
    .forEach((d) => (known.has(d.cat) ? groups.get(d.cat) : orphans).push(d));
  const list = cats.map((c) => ({ ...c, dishes: groups.get(c.id) }));
  if (orphans.length) list.push({ id: '', name: 'Other', want: 0, dishes: orphans });
  return list;
}

function whenText(ev) {
  if (!ev.date) return '';
  const [y, m, d] = ev.date.split('-').map(Number);
  let text = new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'long', month: 'long', day: 'numeric',
  });
  if (ev.time) {
    const [h, min] = ev.time.split(':').map(Number);
    text += ' at ' + new Date(y, m - 1, d, h, min).toLocaleTimeString(undefined, {
      hour: 'numeric', minute: '2-digit',
    });
  }
  return text;
}

function countdownText(ev) {
  if (!ev.date) return '';
  const [y, m, d] = ev.date.split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((new Date(y, m - 1, d) - today) / 86400000);
  if (days < 0) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/* ---------- Rendering ---------- */

function render() {
  if (state.loading) return;
  const ev = state.event;
  $('loading').hidden = true;
  $('setup').hidden = Boolean(ev);
  $('potluck').hidden = !ev;
  if (!ev) return;

  document.title = ev.name;
  $('ev-name').textContent = ev.name;
  $('ev-when').textContent = whenText(ev);
  $('ev-place').textContent = ev.place || '';
  $('ev-note').textContent = ev.note || '';
  const countdown = countdownText(ev);
  $('ev-countdown').textContent = countdown;
  $('ev-countdown').hidden = !countdown;
  $('host-btn').hidden = !state.isHost;

  const groups = dishesByCategory();
  const wanted = groups.reduce((n, g) => n + g.want, 0);
  const open = groups.reduce((n, g) => n + Math.max(0, g.want - g.dishes.length), 0);
  $('ev-summary').textContent =
    wanted === 0 ? ''
    : open === 0 ? 'Every dish is covered. Extras are still welcome.'
    : open === 1 ? `1 of ${wanted} dishes still needed.`
    : `${open} of ${wanted} dishes still needed.`;

  $('cats').replaceChildren(...groups.map(renderCategory));
}

function renderCategory(group, index) {
  const taken = group.dishes.length;
  const open = Math.max(0, group.want - taken);
  const food = `food-${index % FOOD_COLORS}`;

  const countText =
    group.want === 0 ? `${taken} so far`
    : open === 0 ? 'All taken'
    : `${taken} of ${group.want} taken`;

  const plates = el('ul', { class: 'plates' },
    ...group.dishes.map((d) =>
      el('li', { class: `plate taken ${food}`, 'aria-hidden': 'true', title: d.name,
        text: (d.name || '?').trim().charAt(0).toUpperCase() })),
    ...Array.from({ length: open }, () =>
      el('li', {},
        el('button', {
          class: 'plate open', type: 'button', text: '+',
          'aria-label': `Bring something for ${group.name}`,
          onclick: () => openDishDialog({ cat: group.id }),
        }))),
  );

  const list = taken
    ? el('ul', { class: 'dishes' }, ...group.dishes.map(renderDish))
    : el('p', { class: 'empty', text: 'Nothing yet. Tap a plate to claim it.' });

  return el('section', { class: 'cat' },
    el('div', { class: 'cat-head' },
      el('h2', { text: group.name }),
      el('p', { class: `cat-count${group.want && !open ? ' full' : ''}`, text: countText })),
    (taken || open) ? plates : null,
    list,
  );
}

function renderDish(dish) {
  const mine = dish.uid === state.uid;
  const tags = (dish.tags || '').split(',').filter((t) => TAG_LABEL[t]);
  return el('li', { class: 'dish' },
    el('div', {},
      el('span', { class: 'dish-name', text: dish.dish }),
      el('span', { class: 'dish-who', text: mine ? `${dish.name} (you)` : dish.name }),
      tags.length
        ? el('ul', { class: 'tags' },
            ...tags.map((t) => el('li', { class: t === 'nuts' ? 'warn' : '', text: TAG_LABEL[t] })))
        : null),
    (mine || state.isHost)
      ? el('button', {
          class: 'btn small', type: 'button', text: 'Edit',
          'aria-label': `Edit ${dish.dish}`,
          onclick: () => openDishDialog({ dish }),
        })
      : null,
  );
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

const SAVE_FAILED = "That didn't save. Check your connection and try again.";

async function busy(form, work) {
  const buttons = [...form.querySelectorAll('button')];
  buttons.forEach((b) => { b.disabled = true; });
  try {
    await work();
    return true;
  } finally {
    buttons.forEach((b) => { b.disabled = false; });
  }
}

/* ---------- Add or edit a dish ---------- */

function openDishDialog({ cat, dish } = {}) {
  const form = $('dish-form');
  const groups = dishesByCategory().filter((g) => g.id);
  if (!groups.length) {
    toast('The host hasn\'t added any categories yet.');
    return;
  }
  editingDishId = dish?.id || null;
  const mine = !dish || dish.uid === state.uid;

  form.cat.replaceChildren(...groups.map((g) => {
    const open = Math.max(0, g.want - g.dishes.length);
    return el('option', { value: g.id, text: open ? `${g.name} (${open} open)` : g.name });
  }));

  const firstOpen = groups.find((g) => g.want > g.dishes.length) || groups[0];
  form.name.value = dish ? dish.name : (localStorage.getItem(NAME_STORE) || '');
  form.dish.value = dish ? dish.dish : '';
  form.cat.value = (dish && groups.some((g) => g.id === dish.cat) ? dish.cat : cat) || firstOpen.id;
  const chosen = new Set((dish?.tags || '').split(','));
  form.querySelectorAll('input[name="tag"]').forEach((box) => { box.checked = chosen.has(box.value); });

  $('dish-title').textContent = !dish ? 'What are you bringing?' : mine ? 'Edit your dish' : `Edit ${dish.name}'s dish`;
  $('dish-save').textContent = dish ? 'Save changes' : 'Add my dish';
  $('dish-remove').hidden = !dish;
  showError('dish-error', '');
  $('dish-dialog').showModal();
  (form.name.value && !dish ? form.dish : form.name).focus();
}

async function submitDish(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const data = {
    name: form.name.value.trim(),
    dish: form.dish.value.trim(),
    cat: form.cat.value,
    tags: [...form.querySelectorAll('input[name="tag"]:checked')].map((b) => b.value).join(','),
  };
  if (!data.name || !data.dish) {
    showError('dish-error', 'Add your name and the dish.');
    return;
  }
  try {
    await busy(form, () => (editingDishId ? store.updateDish(editingDishId, data) : store.addDish(data)));
  } catch {
    showError('dish-error', SAVE_FAILED);
    return;
  }
  const existing = editingDishId && state.dishes[editingDishId];
  if (!existing || existing.uid === state.uid) localStorage.setItem(NAME_STORE, data.name);
  $('dish-dialog').close();
  toast(editingDishId ? 'Changes saved' : 'Dish added');
}

async function removeDish() {
  if (!editingDishId) return;
  try {
    await busy($('dish-form'), () => store.removeDish(editingDishId));
  } catch {
    showError('dish-error', SAVE_FAILED);
    return;
  }
  $('dish-dialog').close();
  toast('Dish removed');
}

/* ---------- Host: event details ---------- */

function catRow(cat = { id: shortId(), name: '', want: 2 }) {
  const row = el('div', { class: 'cat-row', 'data-id': cat.id },
    el('input', { value: cat.name, maxlength: 40, placeholder: 'Salads', 'aria-label': 'Category name' }),
    el('input', { type: 'number', min: 0, max: 30, value: cat.want, inputmode: 'numeric', 'aria-label': 'How many are needed' }),
    el('button', { class: 'btn small danger', type: 'button', text: 'Remove', onclick: () => row.remove() }),
  );
  return row;
}

function pageUrl() {
  return location.origin + location.pathname;
}

function openHostDialog() {
  const form = $('host-form');
  const ev = state.event;
  form.name.value = ev.name || '';
  form.date.value = ev.date || '';
  form.time.value = ev.time || '';
  form.place.value = ev.place || '';
  form.note.value = ev.note || '';
  $('cat-rows').replaceChildren(...categories().map(catRow));

  const key = localStorage.getItem(HOST_KEY_STORE);
  $('links').hidden = false;
  $('guest-link').value = pageUrl();
  $('host-link-wrap').hidden = !key;
  $('host-link').value = key ? `${pageUrl()}#host=${key}` : '';
  showError('host-error', '');
  $('host-dialog').showModal();
}

async function submitHost(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const cats = {};
  [...$('cat-rows').children].forEach((row, order) => {
    const [nameInput, wantInput] = row.querySelectorAll('input');
    const name = nameInput.value.trim();
    if (!name) return;
    cats[row.dataset.id] = { name, want: Math.max(0, Math.min(30, Number(wantInput.value) || 0)), order };
  });
  const event = {
    name: form.name.value.trim(),
    date: form.date.value,
    time: form.time.value,
    place: form.place.value.trim(),
    note: form.note.value.trim(),
    categories: cats,
  };
  if (!event.name) {
    showError('host-error', 'Give the potluck a name.');
    return;
  }
  try {
    await busy(form, () => store.saveEvent(event));
  } catch {
    showError('host-error', SAVE_FAILED);
    return;
  }
  $('host-dialog').close();
  toast('Details saved');
}

async function copyLink(inputId, button) {
  const input = $(inputId);
  try {
    await navigator.clipboard.writeText(input.value);
    toast('Link copied');
  } catch {
    input.select();
    toast('Press and hold the link to copy it.');
  }
}

/* ---------- First-time setup ---------- */

async function submitSetup(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const name = form.name.value.trim();
  if (!name) return;
  showError('setup-error', '');
  const event = {
    name,
    date: form.date.value,
    time: form.time.value,
    place: form.place.value.trim(),
    note: '',
    categories: Object.fromEntries(
      DEFAULT_CATEGORIES.map(([catName, want], order) => [shortId(), { name: catName, want, order }])),
  };
  try {
    await busy(form, async () => {
      if (!state.isHost) {
        const key = await store.claimHost();
        localStorage.setItem(HOST_KEY_STORE, key);
        history.replaceState(null, '', `#host=${key}`);
      }
      await store.saveEvent(event);
    });
  } catch (err) {
    showError('setup-error', err.message === 'already-claimed'
      ? 'This potluck already has a host. Open your host link to finish setting it up.'
      : SAVE_FAILED);
    return;
  }
  state = { ...state, event, isHost: true };
  render();
  openHostDialog();
}

/* ---------- Start ---------- */

function wire() {
  $('tag-boxes').replaceChildren(...TAGS.map(([value, label]) =>
    el('label', {}, el('input', { type: 'checkbox', name: 'tag', value }), label)));

  $('bring-btn').addEventListener('click', () => openDishDialog());
  $('host-btn').addEventListener('click', openHostDialog);
  $('dish-form').addEventListener('submit', submitDish);
  $('dish-remove').addEventListener('click', removeDish);
  $('dish-cancel').addEventListener('click', () => $('dish-dialog').close());
  $('host-form').addEventListener('submit', submitHost);
  $('host-cancel').addEventListener('click', () => $('host-dialog').close());
  $('cat-add').addEventListener('click', () => {
    const row = catRow();
    $('cat-rows').append(row);
    row.querySelector('input').focus();
  });
  $('setup-form').addEventListener('submit', submitSetup);
  document.querySelectorAll('[data-copy]').forEach((button) =>
    button.addEventListener('click', () => copyLink(button.dataset.copy, button)));
}

async function start() {
  wire();
  const live = Boolean(firebaseConfig && firebaseConfig.databaseURL);
  $('banner').hidden = live;
  try {
    const { createStore } = await import(live ? './store-firebase.js' : './store-local.js');
    store = await createStore(firebaseConfig, (next) => {
      state = { ...state, ...next, loading: false };
      render();
    });
  } catch (err) {
    console.error(err);
    $('loading').textContent =
      "The potluck list couldn't load. Check your connection and reload the page.";
    return;
  }

  // A host link carries its key after the #, which browsers never send to a server.
  const key = new URLSearchParams(location.hash.slice(1)).get('host');
  if (key) {
    if (await store.becomeHost(key)) localStorage.setItem(HOST_KEY_STORE, key);
    else toast("That host link doesn't match this potluck.");
  }
}

start();
