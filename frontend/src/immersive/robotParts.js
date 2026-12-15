// Shared pieces for the 3D Barbel Robot: role palettes and canvas textures (chest screen, tablet, hologram).
import { CanvasTexture, SRGBColorSpace } from 'three';

export const PALETTES = {
  GUEST: { eye: '#47faff', accent: '#63efff', tip: '#87fbb3', ring: '#78dce4', label: 'Barbel Robot' },
  USER: { eye: '#7dffc8', accent: '#4ff0b4', tip: '#c4ffe2', ring: '#8ff5d0', label: 'Müşteri Barbel' },
  TECHNICIAN: { eye: '#c4a8ff', accent: '#b79bff', tip: '#fbbf24', ring: '#ffb84d', label: 'Teknisyen Barbel' },
  ADMIN: { eye: '#ffd27a', accent: '#f5b544', tip: '#ffe3a3', ring: '#d99a2b', label: 'Yönetici Barbel' },
};
export const GOLD = '#f5b544', ANTHRACITE = '#2b3038';
export const ROLES = Object.keys(PALETTES);
export const AMBER = '#fbbf24';

let logo = null;
function withLogo(draw) {
  if (!logo) { logo = new Image(); logo.src = '/images/logo-mark.png'; }
  if (logo.complete && logo.naturalWidth) draw(logo);
  else logo.addEventListener('load', () => draw(logo), { once: true });
}

// Paint a canvas texture now, and again once the logo image has loaded.
export function paintedTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const draw = image => { ctx.clearRect(0, 0, width, height); paint(ctx, width, height, image); map.needsUpdate = true; };
  draw(null);
  withLogo(draw);
  return map;
}

function panel(ctx, w, h, fill, stroke) {
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(3, 3, w - 6, h - 6, 22); ctx.fill(); ctx.stroke();
}

// Chest screen, one design per role.
export function chestTexture(role) {
  return paintedTexture(256, 150, (ctx, w, h, image) => {
    if (role === 'ADMIN') {
      panel(ctx, w, h, '#1b1e24', GOLD);
      if (image) ctx.drawImage(image, 14, 20, 62, 62);
      shield(ctx, 212, 52, 30, GOLD);
      ctx.fillStyle = GOLD; ctx.font = '800 28px system-ui'; ctx.fillText('YÖNETİM', 84, 62);
      ctx.fillStyle = '#ffe3a3'; ctx.font = '600 17px system-ui'; ctx.fillText('Yönetici asistanı', 84, 90);
      ctx.fillStyle = '#f5b54455'; ctx.fillRect(20, 116, 216, 8); ctx.fillStyle = GOLD; ctx.fillRect(20, 116, 216, 3);
    } else if (role === 'TECHNICIAN') {
      panel(ctx, w, h, '#140c26', '#b79bff');
      if (image) ctx.drawImage(image, 14, 14, 52, 52);
      ctx.fillStyle = AMBER; ctx.font = '800 30px system-ui'; ctx.fillText('TANI', 76, 50);
      [.55, .8, .4, .95, .7, .6].forEach((v, i) => { ctx.fillStyle = i % 2 ? '#b79bff' : AMBER; ctx.fillRect(20 + i * 22, 132 - v * 54, 14, v * 54); });
      ctx.strokeStyle = '#b79bff'; ctx.lineWidth = 4; ctx.beginPath();
      [[158, 104], [176, 104], [186, 78], [198, 126], [210, 92], [236, 92]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    } else if (role === 'USER') {
      panel(ctx, w, h, '#062019', '#4ff0b4');
      if (image) ctx.drawImage(image, 16, 22, 70, 70);
      ctx.fillStyle = '#4ff0b4'; ctx.font = '800 32px system-ui'; ctx.fillText('DESTEK', 98, 66);
      ctx.fillStyle = '#c4ffe2'; ctx.font = '600 19px system-ui'; ctx.fillText('Müşteri asistanı', 98, 96);
      ctx.fillStyle = '#4ff0b455'; ctx.fillRect(20, 116, 216, 10); ctx.fillStyle = '#4ff0b4'; ctx.fillRect(20, 116, 150, 10);
    } else {
      panel(ctx, w, h, '#061121', '#36d9f5');
      if (image) ctx.drawImage(image, 14, 17, 116, 116);
      ctx.fillStyle = '#63efff'; ctx.font = '800 30px system-ui'; ctx.fillText('BARBEL', 132, 86);
    }
  });
}

function shield(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - size); ctx.lineTo(x + size * .8, y - size * .65); ctx.lineTo(x + size * .8, y);
  ctx.quadraticCurveTo(x + size * .7, y + size * .8, x, y + size); ctx.quadraticCurveTo(x - size * .7, y + size * .8, x - size * .8, y);
  ctx.lineTo(x - size * .8, y - size * .65); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1b1e24'; ctx.lineWidth = size * .14; ctx.beginPath();
  ctx.moveTo(x - size * .35, y); ctx.lineTo(x - size * .05, y + size * .3); ctx.lineTo(x + size * .4, y - size * .3); ctx.stroke();
}

// Administrator shield badge (front of the torso).
export function shieldTexture() {
  return paintedTexture(128, 128, ctx => shield(ctx, 64, 60, 52, GOLD));
}

// Administrator holographic panel: role and section names only; it shows no records.
export function adminHoloTexture() {
  return paintedTexture(256, 160, (ctx, w, h, image) => {
    ctx.fillStyle = '#1b1e24d0'; ctx.fillRect(4, 4, 248, 152);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(4, 4, 248, 152);
    if (image) ctx.drawImage(image, 14, 14, 34, 34);
    ctx.fillStyle = '#ffe3a3'; ctx.font = '700 21px system-ui'; ctx.fillText('Sistem paneli', 58, 39);
    ctx.font = '600 16px system-ui';
    ['Müşteriler', 'Teknisyenler', 'Servisler', 'İşlem geçmişi'].forEach((label, i) => {
      ctx.fillStyle = GOLD; ctx.fillRect(18, 62 + i * 23, 8, 8);
      ctx.fillStyle = '#f6ead2'; ctx.fillText(label, 34, 70 + i * 23);
    });
    shield(ctx, 206, 104, 30, '#f5b544aa');
  });
}

// Customer tablet: device and service summary from the signed-in customer's own records.
export function tabletTexture({ devices = 0, active = 0, last = null }) {
  return paintedTexture(256, 176, (ctx, w, h, image) => {
    panel(ctx, w, h, '#071c18', '#7dffc8');
    if (image) ctx.drawImage(image, 14, 12, 34, 34);
    ctx.fillStyle = '#c4ffe2'; ctx.font = '700 20px system-ui'; ctx.fillText('Servis durumu', 56, 37);
    ctx.font = '600 18px system-ui';
    ctx.fillStyle = '#9fe9cf'; ctx.fillText('Cihaz', 18, 78); ctx.fillText('Aktif talep', 18, 108);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right'; ctx.fillText(String(devices), 238, 78); ctx.fillText(String(active), 238, 108);
    ctx.textAlign = 'left'; ctx.fillStyle = '#4ff0b4'; ctx.fillRect(18, 124, 220, 2);
    ctx.fillStyle = '#ffffff'; ctx.font = '600 16px system-ui';
    ctx.fillText(last ? `Son: SR-${String(last.id).padStart(4, '0')} · ${last.status}` : 'Henüz talep yok', 18, 154);
  });
}

// Technician hologram shown at the diagnosis bench.
export function holoTexture() {
  return paintedTexture(256, 150, ctx => {
    ctx.fillStyle = '#140c26c4'; ctx.fillRect(4, 4, 248, 142);   // keeps the hologram readable in day mode too
    ctx.strokeStyle = '#c4a8ff'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 248, 142);
    ctx.fillStyle = '#c4a8ff'; ctx.font = '800 22px system-ui'; ctx.fillText('PARÇA TARAMASI', 18, 36);
    ['Anakart', 'Batarya', 'Soğutma'].forEach((name, i) => {
      ctx.fillStyle = '#e9ddff'; ctx.font = '600 16px system-ui'; ctx.fillText(name, 18, 70 + i * 28);
      ctx.fillStyle = '#b79bff44'; ctx.fillRect(112, 58 + i * 28, 124, 12);
      ctx.fillStyle = i === 1 ? AMBER : '#b79bff'; ctx.fillRect(112, 58 + i * 28, [104, 58, 86][i], 12);
    });
  });
}

// Small round badge on the customer form.
export function badgeTexture() {
  return paintedTexture(128, 128, ctx => {
    ctx.fillStyle = '#062019'; ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4ff0b4'; ctx.lineWidth = 8; ctx.stroke();
    ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(64, 70, 30, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#4ff0b4'; ctx.fillRect(28, 66, 14, 26); ctx.fillRect(86, 66, 14, 26);
  });
}
