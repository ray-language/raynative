// RayNative's page: asks the program through window.ray.request and paints what it answers;
// the system bars' and menus' events arrive through window.onNative (ui.eval_js).
'use strict';

const $ = (id) => document.getElementById(id);
let boot = null;
let view = null;

function log(text) {
  const li = document.createElement('li');
  const t = new Date().toLocaleTimeString('es', { hour12: false });
  li.textContent = `${t} ${text}`;
  const ol = $('log');
  ol.prepend(li);
  while (ol.children.length > 30) ol.lastChild.remove();
}

async function api(op, args) {
  if (!window.ray || !window.ray.request) throw new Error('Abre esta página dentro de la app RayNative');
  const r = await window.ray.request(Object.assign({ op }, args || {}));
  const data = typeof r === 'string' ? JSON.parse(r) : r;
  if (!data.ok) throw new Error(data.error);
  if (data.view) paint(data.view);
  return data;
}

async function run(op, args, label) {
  try {
    const r = await api(op, args);
    log(`${label || op}: ok${r.answer ? ' → ' + r.answer : ''}`);
    return r;
  } catch (e) {
    log(`${label || op}: ${e.message}`);
    return null;
  }
}

function paint(v) {
  view = v;
  for (const s of document.querySelectorAll('.view')) s.hidden = s.dataset.view !== v.section;
  $('own-title').textContent = v.detail ? 'Detalle' : v.title;
  $('own-back').hidden = !v.detail;
  $('own-search').hidden = v.section !== 'bars' || v.detail;
  $('detail').hidden = !v.detail;
  $('bars-list-card').hidden = v.detail;
  const ul = $('colors');
  ul.replaceChildren(...v.colors.map((c) => { const li = document.createElement('li'); li.textContent = c; return li; }));
  if (!v.colors.length) ul.innerHTML = '<li class="muted">Ningún color coincide</li>';
  $('btn-hide-tabs').textContent = v.tabs_hidden ? 'Mostrar la barra de pestañas' : 'Ocultar la barra de pestañas';
  for (const b of document.querySelectorAll('#own-tabs button')) {
    b.classList.toggle('on', b.dataset.tab === v.section);
    b.textContent = b.dataset.tab === 'alerts' && v.badge ? `Avisos (${v.badge})` : b.textContent.replace(/ \(\d+\)$/, '');
  }
}

// ---- events from the program (system bars, menus, appearance) ----
window.onNative = (ev) => {
  switch (ev.kind) {
    case 'view': paint(ev); break;
    case 'log': log(ev.text); break;
    case 'menu':
      $('menu-choice').textContent = ev.tag;
      $('menu-fav').textContent = ev.fav ? 'sí' : 'no';
      break;
    case 'appearance': setTheme(ev.mode); break;
    case 'transparency': $('transparency').textContent = ev.reduce ? 'sí' : 'no'; log(`reducir transparencia: ${ev.reduce}`); break;
  }
};

function setTheme(mode) {
  if (mode === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = mode;
  for (const b of document.querySelectorAll('#appearance button')) b.classList.toggle('on', b.dataset.mode === mode);
}

function anchor(el) {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.bottom) };
}

function wire() {
  $('btn-detail').onclick = () => run('detail', {}, 'detalle');
  $('btn-badge').onclick = () => run('badge', { n: (view?.badge || 0) + 1 }, 'badge');
  $('btn-hide-tabs').onclick = () => run('hide_tabs', {}, 'barra de pestañas');
  $('own-back').onclick = () => window.onNative({ kind: 'log', text: 'atrás (barra propia)' }) || api('select', { section: 'bars' });
  $('own-search').oninput = (e) => api('search', { q: e.target.value });

  for (const b of document.querySelectorAll('[data-op]')) {
    b.onclick = async () => {
      const r = await run(b.dataset.op, { style: b.dataset.style }, b.textContent);
      $('dialog-answer').textContent = r ? (r.answer || 'ok') : 'error';
    };
  }

  $('btn-menu').onclick = () => run('menu', anchor($('btn-menu')), 'menú');
  $('btn-menu-2').onclick = () => run('menu', anchor($('btn-menu-2')), 'menú');

  for (const k of ['light', 'medium', 'heavy', 'soft', 'rigid', 'selection', 'success', 'warning', 'error']) {
    const b = document.createElement('button');
    b.textContent = k;
    b.onclick = () => run('haptic', { kind: k }, `háptico ${k}`);
    $('haptics').append(b);
  }
  $('btn-share').onclick = () => run('share', { text: $('share-text').value }, 'compartir');
  $('btn-copy').onclick = () => run('clip_write', { text: $('share-text').value }, 'copiar');
  $('btn-paste').onclick = async () => {
    const r = await run('clip_read', {}, 'leer portapapeles');
    if (r) $('clip').textContent = r.text || '(vacío)';
  };
  $('btn-pick').onclick = async () => {
    const r = await run('pick', {}, 'elegir archivos');
    if (!r) return;
    $('picked').replaceChildren(...r.files.map((f) => { const li = document.createElement('li'); li.textContent = `${f.name} · ${f.size} B`; return li; }));
    if (!r.files.length) $('picked').innerHTML = '<li class="muted">Cancelado</li>';
  };
  $('btn-url').onclick = () => run('open_url', { url: 'https://github.com/ray-language' }, 'abrir enlace');
  for (const b of document.querySelectorAll('#appearance button')) {
    b.onclick = async () => { if (await run('appearance', { mode: b.dataset.mode }, `apariencia ${b.dataset.mode}`)) setTheme(b.dataset.mode); };
  }

  $('btn-perm').onclick = () => run('notify_permission', {}, 'permiso').then((r) => r && log(`permiso: ${r.permission}`));
  $('btn-now').onclick = () => run('notify_now', {}, 'notificar ahora');
  $('btn-later').onclick = () => run('notify_later', {}, 'notificar en 10 s');
  $('btn-key-set').onclick = () => run('key_set', { secret: $('secret').value }, 'llavero: guardar').then((r) => r && ($('key').textContent = 'guardado'));
  $('btn-key-get').onclick = () => run('key_get', {}, 'llavero: leer').then((r) => r && ($('key').textContent = r.found ? r.secret : '(nada)'));
  $('btn-key-del').onclick = () => run('key_delete', {}, 'llavero: borrar').then((r) => r && ($('key').textContent = r.existed ? 'borrado' : '(no había)'));

  for (const b of document.querySelectorAll('#own-tabs button')) b.onclick = () => api('select', { section: b.dataset.tab });
}

window.addEventListener('error', (e) => { try { api('log', { message: String(e.message) }); } catch (_) {} });

(async () => {
  wire();
  try {
    boot = await api('boot');
  } catch (e) {
    log(e.message);
    return;
  }
  $('platform').textContent = `${boot.platform} · ${boot.version}`;
  $('transparency').textContent = boot.reduce_transparency ? 'sí' : 'no';
  const own = !boot.native_tabs || !boot.native_nav;
  $('own-nav').hidden = boot.native_nav;
  $('own-tabs').hidden = boot.native_tabs;
  document.body.classList.toggle('own-bars', !boot.native_tabs);
  log(`barras del sistema: pestañas ${boot.native_tabs ? 'sí' : 'no'}, navegación ${boot.native_nav ? 'sí' : 'no'}${own && boot.bar_error ? ' — ' + boot.bar_error : ''}`);
})();
