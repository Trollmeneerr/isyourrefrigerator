/* Shared by every page: copy buttons and live server status. */
'use strict';

const announcer = document.createElement('p');
announcer.setAttribute('role', 'status');
announcer.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
document.body.append(announcer);

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

/** Copies and confirms on the button itself. */
async function copyFrom(button) {
  const ok = await copyText(button.dataset.copy);
  announcer.textContent = ok ? 'Copied' : 'Could not copy';
  if (!ok) return;
  button.classList.add('copied');
  clearTimeout(button.copyTimer);
  button.copyTimer = setTimeout(() => button.classList.remove('copied'), 1800);
}

document.addEventListener('click', event => {
  const button = event.target.closest('.copy');
  if (button) copyFrom(button);
});

const recording = document.getElementById('recording');
if (recording) {
  const button = document.getElementById('playRecording');
  const play = () => recording.play().catch(() => {}); // refused in battery saving mode: the play symbol stays
  const showState = () => { button.setAttribute('aria-label', button.getAttribute('aria-label').replace(/^\w+/, recording.paused ? 'Play' : 'Pause')); };
  recording.addEventListener('play', showState);
  recording.addEventListener('pause', showState);
  button.addEventListener('click', () => { if (recording.paused) play(); else recording.pause(); });
  // Starts after the page itself has loaded, and not for visitors who asked for less motion
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (document.readyState === 'complete') play();
    else addEventListener('load', play, { once: true });
  }
}

for (const link of document.querySelectorAll('.dashboard-button')) if (link.href === location.origin + location.pathname) link.setAttribute('aria-current', 'page');

const moreButton = document.getElementById('btn-view-freezers');
if (moreButton) {
  const BATCH = 6; // long lists open in steps instead of all at once
  const all = [...document.querySelectorAll('#freezer-list > .server')];
  const extra = all.filter(card => card.classList.contains('more'));
  const closed = () => extra.filter(card => card.classList.contains('more'));
  const update = () => { moreButton.textContent = closed().length ? 'Show more freezers' : 'Show fewer freezers'; };
  moreButton.addEventListener('click', () => {
    const next = closed().slice(0, BATCH);
    if (next.length) {
      next.forEach(card => card.classList.remove('more'));
      const title = next[0].querySelector('h3');
      title.tabIndex = -1;
      title.focus({ preventScroll: true }); // keyboard users continue at the first new card
    } else {
      extra.forEach(card => card.classList.add('more'));
      document.getElementById('freezers').scrollIntoView();
    }
    update();
  });
}

const STATUS_TEXT = { online: 'Online', offline: 'Offline', unknown: 'Checking' };
const cards = [...document.querySelectorAll('[data-server]')];
const summary = document.getElementById('status');

async function refreshStatus() {
  if (document.hidden) return;
  const res = await fetch('/api/servers').catch(() => null);
  if (!res?.ok) return; // keep showing the last known status
  const { servers } = await res.json();
  const online = servers.filter(server => server.status === 'online').length;
  summary.textContent = `${online} of ${servers.length} freezers online`;
  summary.className = `status ${online === servers.length ? 'ok' : 'warn'}`;
  for (const server of servers) {
    for (const card of cards.filter(c => c.dataset.server === server.id)) {
      card.dataset.status = server.status;
      card.querySelector('.status').textContent = STATUS_TEXT[server.status];
      card.dispatchEvent(new CustomEvent('serverstatus', { bubbles: true, detail: server }));
    }
  }
}
// The page arrives with the current status, so the first refresh can wait.
setInterval(refreshStatus, 60_000);
document.addEventListener('visibilitychange', refreshStatus);
