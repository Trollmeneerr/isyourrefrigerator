/* The map runs on the game server, so it can only load while that is online. */
'use strict';
const map = document.getElementById('map');

function showMap(status) {
  const frame = map.querySelector('iframe');
  if (status === 'online' && !frame) {
    const iframe = document.createElement('iframe');
    iframe.src = '/minecraft/map/';
    iframe.title = 'Live world map';
    iframe.loading = 'lazy';
    iframe.allowFullscreen = true;
    map.append(iframe);
  } else if (status === 'offline') {
    frame?.remove();
  }
}
showMap(map.dataset.status);
document.addEventListener('serverstatus', event => showMap(event.detail.status));
