/* Shared checklists behind a password, synced live between everyone on the page. */
'use strict';

const MODS = 'WorkshopItems=3388844542;3705029261;3171167894;3402491515;3631989559;2799152995;2618213077;2811383142;3110911330;3779315249;3435796523;2942793445;2642541073;3409946507;3799523320;3362376892;3610005735;3402493701;3797252119;3428369137;3753313963;3683878228;3670133839;2705406713;3677217949;2142622992;2812326159;2684285534;3800471544;3401134276;3409472393;3546314080;2987772693';
const API = '/zomboid/api';
const TOKEN_KEY = 'zomboid-token';
const VOLUMES = ['I', 'II', 'III', 'IV', 'V'];

const byId = id => document.getElementById(id);
const app = byId('app');
const input = byId('gateInput');
const button = byId('gateBtn');
const message = byId('gateMsg');

/* ---------- Page state ----------
   locked -> checking -> connecting -> live <-> reconnecting
   checking, connecting and reconnecting fall back to locked when the password or token is refused. */
const STATES = {
  locked: { sync: '' },
  checking: { sync: '' },
  connecting: { sync: 'Connecting' },
  live: { sync: 'Live' },
  reconnecting: { sync: 'Reconnecting' }
};
function setState(name) {
  app.dataset.state = name;
  byId('sync').textContent = STATES[name].sync;
  button.disabled = name === 'checking';
  for (const box of byId('lists').querySelectorAll('input[type="checkbox"]')) box.disabled = name !== 'live';
}
function lock(text = '') {
  store(null);
  message.textContent = text;
  setState('locked');
}

let token = null;
try {
  sessionStorage.removeItem('zb-session'); // older versions kept the password itself here
  token = sessionStorage.getItem(TOKEN_KEY);
} catch { /* storage blocked: ask for the password each time */ }
function store(value) {
  token = value;
  try {
    if (value) sessionStorage.setItem(TOKEN_KEY, value);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch { /* storage blocked */ }
}

/* ---------- Lists ---------- */

const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const element = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};
let ticks = {};
const lists = {};

function buildTick(list, name, label) {
  const row = element('label', 'tick');
  const box = element('input');
  box.type = 'checkbox';
  box.setAttribute('aria-label', name);
  box.addEventListener('change', () => save(list, slug(name), box.checked));
  row.append(box, element('span', '', label));
  lists[list].boxes.set(slug(name), box);
  return row;
}

function buildList(key, { title, groups, items = [] }) {
  const total = groups ? groups.reduce((sum, group) => sum + group.items.length, 0) : items.length;
  if (!total) return; // nothing to tick yet
  const section = element('section', 'list card');
  const head = element('div', 'list-head');
  const count = element('p', 'list-count');
  const search = element('input', 'list-search');
  search.type = 'search';
  search.placeholder = `Find in ${title.toLowerCase()}`;
  search.setAttribute('aria-label', search.placeholder);
  head.append(element('h3', '', title), count, search);
  const progress = element('div', 'progress');
  const fill = element('div');
  progress.append(fill);
  const body = element('div', 'list-items');
  lists[key] = { total, count, fill, boxes: new Map() };

  const rows = groups
    ? groups.map(group => {
        const row = element('div', 'skill inset');
        const volumes = element('div', 'volumes');
        volumes.append(...group.items.map((name, i) => buildTick(key, name, VOLUMES[i] || name)));
        row.append(element('h3', '', group.name), volumes);
        return { row, text: group.name.toLowerCase() };
      })
    : items.map(name => ({ row: buildTick(key, name, name), text: name.toLowerCase() }));
  body.append(...rows.map(({ row }) => row));

  search.addEventListener('input', () => {
    body.style.minHeight ||= `${body.offsetHeight}px`;
    const query = search.value.trim().toLowerCase();
    for (const { row, text } of rows) row.hidden = !text.includes(query);
  });
  section.append(head, progress, body);
  byId('lists').append(section);
}

function renderTicks() {
  for (const [key, { total, count, fill, boxes }] of Object.entries(lists)) {
    let done = 0;
    for (const [id, box] of boxes) {
      box.checked = ticks[key]?.[id] === true;
      if (box.checked) done++;
    }
    count.textContent = `${done} of ${total}`;
    fill.style.transform = `scaleX(${done / total})`;
  }
}

/* ---------- Server ---------- */

const post = (route, body) => fetch(`${API}/${route}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(body)
});

async function save(list, id, checked) {
  const set = on => { ticks[list] = { ...ticks[list], [id]: on }; renderTicks(); };
  set(checked);
  const res = await post('check', { list, id, checked }).catch(() => null);
  if (res?.ok) return;
  set(!checked);
  byId('sync').textContent = 'Not saved, try again';
}

async function unlock(password) {
  setState('checking');
  message.textContent = '';
  const res = await post('login', { password }).catch(() => null);
  if (res?.ok) {
    store((await res.json()).token);
    input.value = '';
    return connect('connecting');
  }
  lock({ 401: 'Wrong password.', 429: 'Too many attempts. Try again in 15 minutes.' }[res?.status] || 'Could not reach the server. Try again.');
  input.select();
}

function connect(state) {
  setState(state);
  const events = new EventSource(`${API}/events?token=${encodeURIComponent(token)}`);
  events.onmessage = event => {
    ticks = JSON.parse(event.data);
    renderTicks();
    if (app.dataset.state !== 'live') setState('live');
  };
  events.onerror = async () => {
    setState('reconnecting');
    if (events.readyState !== EventSource.CLOSED) return; // the browser retries by itself
    const res = await fetch(`${API}/session`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
    if (res?.status === 401) return lock('The password has changed.');
    setTimeout(connect, 5000, 'reconnecting');
  };
}

byId('copyMods').dataset.copy = MODS;
for (const [key, list] of Object.entries(window.ZOMBOID_LISTS)) buildList(key, list);
renderTicks();
byId('gateForm').addEventListener('submit', event => {
  event.preventDefault();
  unlock(input.value);
});
if (token) connect('connecting');
else setState('locked');
