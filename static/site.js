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

document.getElementById('playRecording')?.addEventListener('click', event => {
  const video = document.getElementById('recording');
  event.currentTarget.hidden = true;
  video.controls = true;
  video.play();
});

document.getElementById('btn-view-freezers')?.addEventListener('click', event => {
  const open = document.getElementById('freezers').classList.toggle('show-all');
  event.currentTarget.setAttribute('aria-expanded', open);
  event.currentTarget.querySelector('span').textContent = open ? 'Show Fewer' : 'View All Freezers';
});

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
