/* app.js - logika frontend Mirip Simontana (Vercel + GAS REST API) */

const NAMA_PERUSAHAAN = (KONFIGURASI_APP && KONFIGURASI_APP.NAMA_PERUSAHAAN) || 'PT TRANSTRA PERMADA';

/* =====================================================================
   UTILITAS
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
let toastTimer;
function toast(msg, ms = 3500) {
  const t = $('#toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.display = 'none', ms);
}
function salin(txt, pesan) {
  const fb = () => { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); toast(pesan || 'Koordinat tersalin.'); } catch (e) { toast('Gagal menyalin.'); } a.remove(); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(() => toast(pesan || 'Koordinat tersalin.'), fb); else fb();
}

const I = d => '<svg viewBox="0 0 24 24" fill="currentColor">' + d + '</svg>';
const IKON = {
  pohon: I('<circle cx="12" cy="9" r="6.5"/><rect x="11" y="14" width="2" height="8"/>'),
  devegetasi: I('<path d="M12 2 7 9h3l-4 6h5v6h2v-6h5l-4-6h3z"/>'),
  deforestasi: I('<path d="M9 3 5 9h2.5L4 14h4v5h2v-5h4l-3.5-5H11z"/><path d="M16 15h4v6h-4z"/>'),
  reforestasi: I('<path d="M12 3 9 8h2l-3 5h8l-3-5h2z"/><path d="M5 10l-3 5h2l-2 3h8l-2-3h2z"/><path d="M19 10l-3 5h2l-2 3h8l-2-3h2z"/>'),
  karhutla: I('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3-1-5 1-9z"/>'),
  gambut: I('<path d="M2 20h20v-2H2zM3 17l3-6 3 6zM9 17l3-9 3 9zM15 17l3-6 3 6z"/>'),
  batas: I('<path d="M3 7h18v13H3z"/><path d="M9 4h6v3H9z"/><circle cx="9" cy="12.5" r="2" fill="#fff"/><path d="M13 11h5v1.5h-5zM13 14h4v1.5h-4z" fill="#fff"/>'),
  layers: I('<path d="M12 3 2 8l10 5 10-5z"/><path d="M2 12l10 5 10-5-2-1-8 4-8-4zM2 16l10 5 10-5-2-1-8 4-8-4z"/>'),
  landsat: I('<path d="M6 3l3 3-3 3-3-3zM15 12l3-3 3 3-3 3z"/><path d="M8 10l6 6-2 2-6-6z"/><path d="M4 18a5 5 0 0 0 5 2" fill="none" stroke="currentColor" stroke-width="2"/>'),
  info: I('<circle cx="12" cy="12" r="10"/><path d="M11 10h2v7h-2zM11 7h2v2h-2z" fill="#fff"/>')
};

/* =====================================================================
   LAYER ARCGIS (export per tile, EPSG:3857)
   ===================================================================== */
const IKON_DATA = {};   // diisi dari ikon-data.txt (opsional; bila kosong dipakai ikon bawaan)
const IKON_PETA = { 'penutupan lahan':'pohon','devegetasi':'devegetasi','deforestasi':'deforestasi','reforestasi':'reforestasi','karhutla':'karhutla','gambut':'gambut','batas administrasi':'batas','layer lainnya':'layers','landsat':'landsat','panduan':'info' };
const siapIkon = fetch('./ikon-data.txt').then(r => r.ok ? r.text() : '').then(t => {
  t.split('\n').forEach(b => {
    const m = b.match(/^\s*([^:]+?):\s*(data:image\/\S+)/i), k = m && IKON_PETA[m[1].trim().toLowerCase()];
    if (k) IKON_DATA[k] = m[2].trim().replace('image/png+xml', 'image/png');
  });
}).catch(() => {});
const ikonHTML = k => IKON_DATA[k] ? '<img class="ic" alt="" src="' + IKON_DATA[k] + '">' : IKON[k];

const ArcGISExport = L.GridLayer.extend({
  initialize: function (url, paramsFn, options) {
    this._url = url; this._paramsFn = paramsFn;
    L.GridLayer.prototype.initialize.call(this, options);
  },
  createTile: function (c, done) {
    const R = 6378137, size = 2 * Math.PI * R / Math.pow(2, c.z);
    const x0 = -Math.PI * R + c.x * size, y1 = Math.PI * R - c.y * size;
    const q = Object.assign({
      bbox: [x0, y1 - size, x0 + size, y1].join(','), bboxSR: 3857, imageSR: 3857,
      size: '256,256', dpi: 96, format: 'png32', transparent: true, f: 'image'
    }, this._paramsFn() || {});
    const img = document.createElement('img');
    img.alt = ''; img.onload = () => done(null, img); img.onerror = () => done(null, img);
    img.src = this._url + '?' + Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&');
    return img;
  }
});

/* =====================================================================
   STATE & SIDEBAR
   ===================================================================== */
const S = {};
KONFIGURASI_LAYER.forEach(m => {
  S[m.id] = { aktif: !!m.aktif, buka: !!m.aktif, tahun: (m.tahun || [])[0], prov: 'Semua Provinsi', opas: m.opasitas ?? 0.8, item: {}, kelas: {}, layers: {} };
  (m.item || []).forEach(i => S[m.id].item[i.id] = !!i.aktif);
  (m.kelas || []).forEach(k => S[m.id].kelas[k.id] = !!k.aktif);
});

function stateOf(m) {
  const s = S[m.id];
  return { tahun: s.tahun, provinsi: s.prov, kelas: Object.keys(s.kelas).filter(k => s.kelas[k]) };
}

function panelHTML(m) {
  const s = S[m.id]; let h = '';
  if (m.tahun) {
    h += '<div class="f">Tahun</div><select data-a="tahun" data-m="' + m.id + '">' + m.tahun.map(t => '<option>' + t + '</option>').join('') + '</select>';
    if (m.id === 'penutupan') {
      const n = m.tahun.length;
      h += '<input type="range" class="yr" data-a="yr" data-m="' + m.id + '" min="' + (n > 1 ? 0 : -1) + '" max="' + (n - 1) + '" step="1" value="' + (n - 1) + '">';
    }
  }
  if (m.provinsi) {
    h += '<div class="f">Provinsi</div><select data-a="prov" data-m="' + m.id + '">' + m.provinsi.map(p => '<option>' + p + '</option>').join('') + '</select>';
    h += '<div class="btns"><button class="bt" data-a="all" data-m="' + m.id + '">Pilih semua</button><button class="bt" data-a="none" data-m="' + m.id + '">Kosongkan</button></div>';
  }
  if (m.kelas) {
    let g = '';
    m.kelas.forEach(k => {
      if (k.grup !== g) { g = k.grup; h += '<div class="gh">' + g + '</div>'; }
      h += '<label class="ck"><input type="checkbox" data-a="kelas" data-m="' + m.id + '" data-i="' + k.id + '"' + (s.kelas[k.id] ? ' checked' : '') + '><span class="sw" style="' + swStyle(k) + '"></span>' + esc(k.label) + '</label>';
    });
  } else {
    (m.item || []).forEach(i => {
      if (!i.sembunyi) h += '<label class="ck"><input type="checkbox" data-a="item" data-m="' + m.id + '" data-i="' + i.id + '"' + (s.item[i.id] ? ' checked' : '') + '>' + esc(i.label) + '</label>';
    });
  }
  h += '<div class="f">Opasitas</div><input type="range" min="0" max="1" step="0.01" value="' + s.opas + '" data-a="opas" data-m="' + m.id + '">';
  return h;
}

function swStyle(k) {
  const bg = k.pola
    ? 'repeating-linear-gradient(0deg,' + k.pola + ' 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,' + k.pola + ' 0 1px,transparent 1px 3px),' + k.warna
    : k.warna;
  return 'background:' + bg;
}

function renderSidebar() {
  let h = '<div class="sb-title"><span>Peta</span><span class="sbload" id="sbLoad"></span></div>';
  KONFIGURASI_LAYER.forEach(m => {
    h += '<div class="menu' + (S[m.id].aktif ? ' on' : '') + (S[m.id].buka ? ' open' : '') + '" id="mn-' + m.id + '"><div class="row" data-tg="' + m.id + '">' + ikonHTML(m.ikon) +
         '<span class="lbl">' + m.judul + '</span><span class="tg"></span></div><div class="panel">' + panelHTML(m) + '</div></div>';
  });
  h += '<div class="menu"><div class="row dis">' + ikonHTML('landsat') + '<span class="lbl">Landsat</span><span class="pill">segera</span></div></div>';
  const sub = '<div class="gh">Pengelolaan Kata Sandi</div><a class="sub" data-sub="ganti">Ganti Kata Sandi</a>' +
    (SESI.peran === 'Administrator' ? '<a class="sub" data-sub="kelola">Kelola Pengguna &amp; Reset Sandi</a>' : '') +
    (KONFIGURASI_APP.PANDUAN_URL ? '<a class="sub" data-sub="buku">Buku Panduan</a>' : '') +
    '<div class="gh">Akun</div><a class="sub" data-sub="keluar">Keluar</a>';
  h += '<div class="menu" id="mn-panduan"><div class="row" id="panduan">' + ikonHTML('info') + '<span class="lbl">Panduan</span><span class="arr">&rarr;</span></div><div class="panel subs">' + sub + '</div></div>';
  $('#sidebar').innerHTML = h;
}

/* =====================================================================
   LAYER: sinkronisasi dengan peta
   ===================================================================== */
let map, baseLayer, hasil;
const memuat = new Set(); let t0 = 0, timer = null;

function uiLoading() {
  const n = memuat.size, chip = $('#chip'), bar = $('#bar'), sb = $('#sbLoad');
  if (n) {
    if (!timer) { t0 = Date.now(); timer = setInterval(uiLoading, 500); }
    const dtk = Math.round((Date.now() - t0) / 1000);
    chip.innerHTML = '<i class="spin"></i>Memuat ' + n + ' layer… <span>' + dtk + ' dtk</span>'; chip.classList.add('show');
    sb.innerHTML = '<i class="spin"></i>memuat ' + n + ' layer…'; sb.classList.add('show');
    if (!bar.classList.contains('on')) bar.classList.add('on');
  } else {
    clearInterval(timer); timer = null;
    chip.classList.remove('show'); sb.classList.remove('show'); bar.classList.remove('on');
  }
}

function sync(id) {
  const m = KONFIGURASI_LAYER.find(x => x.id === id), s = S[id];
  const st = m.kelas ? s.kelas : s.item;
  (m.kelas || m.item || []).forEach((i, idx) => {
    const on = s.aktif && st[i.id]; let ly = s.layers[i.id];
    if (on) {
      if (!i.url) { toast('URL layer "' + (i.label || m.judul) + '" belum diisi di KONFIGURASI_LAYER.'); return; }
      if (!ly) {
        const p = i.params;
        ly = new ArcGISExport(i.url, () => (typeof p === 'function' ? p(stateOf(m)) : p), { opacity: s.opas, noWrap: true, keepBuffer: 4, zIndex: 10 + idx });
        ly.on('loading', () => { memuat.add(ly); uiLoading(); });
        ly.on('load', () => { memuat.delete(ly); uiLoading(); });
        s.layers[i.id] = ly; ly.addTo(map);
      } else ly.setOpacity(s.opas);
    } else if (ly) {
      map.removeLayer(ly); memuat.delete(ly); delete s.layers[i.id]; uiLoading();
    }
  });
  renderLegend();
}

function refresh(id) { Object.values(S[id].layers).forEach(l => l.redraw()); renderLegend(); }

function renderLegend() {
  const m = KONFIGURASI_LAYER[0], s = S.penutupan, lg = $('#legend');
  if (!s.aktif) { lg.style.display = 'none'; return; }
  lg.innerHTML = '<h4>Penutupan Lahan ' + s.tahun + '</h4>' +
    m.kelas.filter(k => s.kelas[k.id]).map(k => '<div><span class="sw" style="' + swStyle(k) + '"></span>' + esc(k.label) + '</div>').join('');
  lg.style.display = 'block';
}

function onCtl(e) {
  if (!hak().sidebar) return;
  const t = e.target, a = t.dataset.a, id = t.dataset.m; if (!a) return;
  const isRange = t.type === 'range'; if ((e.type === 'input') !== isRange) return;
  const m = KONFIGURASI_LAYER.find(x => x.id === id), s = S[id];
  if (a === 'opas') { s.opas = +t.value; Object.values(s.layers).forEach(l => l.setOpacity(s.opas)); }
  else if (a === 'tahun') { s.tahun = t.value; refresh(id); }
  else if (a === 'yr') { const asc = m.tahun.slice().sort((a, b) => a - b); if (asc[+t.value] !== undefined) { s.tahun = asc[+t.value]; $('select[data-a=tahun]', t.parentNode).value = s.tahun; refresh(id); } }
  else if (a === 'prov') { s.prov = t.value; refresh(id); }
  else if (a === 'item') { s.item[t.dataset.i] = t.checked; sync(id); }
  else if (a === 'kelas') { s.kelas[t.dataset.i] = t.checked; sync(id); }
}

function onClickSb(e) {
  if (!hak().sidebar && !e.target.closest('#mn-panduan')) return;
  const b = e.target.closest('button[data-a]');
  if (b) {
    const id = b.dataset.m, on = b.dataset.a === 'all';
    Object.keys(S[id].kelas).forEach(k => S[id].kelas[k] = on);
    document.querySelectorAll('#mn-' + id + ' input[data-a=kelas]').forEach(c => c.checked = on);
    sync(id); return;
  }
  const r = e.target.closest('[data-tg]');
  if (r) {
    const id = r.dataset.tg;
    if (e.target.closest('.tg')) {   // klik toggle: nyalakan / matikan layer
      S[id].aktif = !S[id].aktif; $('#mn-' + id).classList.toggle('on', S[id].aktif); sync(id);
    } else {                          // klik nama menu: tampilkan / sembunyikan dropdown (toggle menyala atau mati)
      S[id].buka = !S[id].buka; $('#mn-' + id).classList.toggle('open', S[id].buka);
    }
    return;
  }
  if (e.target.closest('#panduan')) { $('#mn-panduan').classList.toggle('open'); return; }
  const sb = e.target.closest('[data-sub]');
  if (sb) {
    const k = sb.dataset.sub;
    if (k === 'ganti') formGanti(false);
    else if (k === 'kelola' && SESI.peran === 'Administrator') formKelola();
    else if (k === 'keluar') keluar();
    else if (k === 'buku') window.open(KONFIGURASI_APP.PANDUAN_URL, '_blank');
  }
}

/* =====================================================================
   PETA
   ===================================================================== */
function initMap() {
  map = L.map('map', { zoomControl: false, center: [-2.8, 118], zoom: 5, minZoom: 3, maxZoom: 18 });
  const bm = $('#bm');
  Object.keys(BASEMAP).forEach((n, i) => {
    const b = document.createElement('button'); b.textContent = n; if (!i) b.className = 'on'; bm.appendChild(b);
    b.onclick = () => {
      bm.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on');
      if (baseLayer) map.removeLayer(baseLayer);
      baseLayer = L.tileLayer(BASEMAP[n].u, { attribution: BASEMAP[n].a, maxZoom: 18, subdomains: 'abc', zIndex: 1 }).addTo(map);
    };
  });
  bm.firstChild.onclick();
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Perbesar', zoomOutTitle: 'Perkecil' }).addTo(map);
  hasil = L.featureGroup().addTo(map);
  initTools();
  $('#collapse').onclick = () => {
    const off = document.body.classList.toggle('sb-off');
    $('#collapse').innerHTML = off ? '&#8250;' : '&#8249;'; setTimeout(() => map.invalidateSize(), 50);
  };
}

/* =====================================================================
   ALAT: ambil titik, gambar polygon, upload GeoJSON, unduh, simpan, hapus
   ===================================================================== */
const T = d => '<svg viewBox="0 0 24 24" fill="currentColor">' + d + '</svg>';
const PIN = L.divIcon({ className: 'pin', iconSize: [28, 36], iconAnchor: [14, 36], popupAnchor: [0, -32],
  html: '<svg viewBox="0 0 24 31" width="28" height="36"><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 31 12 31s12-10.5 12-19.3C24 5.2 18.6 0 12 0z" fill="#d93025" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4.5" fill="#fff"/></svg>' });
const ALAT = [
  ['titik', 'Ambil titik koordinat', T('<path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/>')],
  ['poligon', 'Gambar polygon', T('<path d="M12 3l8 6-3 11H7L4 9z" fill="none" stroke="currentColor" stroke-width="2"/>')],
  ['upload', 'Unggah GeoJSON', T('<path d="M12 3l5 5h-3.5v7h-3V8H7zM5 18h14v3H5z"/>')],
  ['unduh', 'Unduh GeoJSON', T('<path d="M12 16l-5-5h3.5V4h3v7H17zM5 18h14v3H5z"/>')],
  ['simpan', 'Simpan ke Drive', T('<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5 4 4 0 0 1 17 18zM12 8l-3 3h2v4h2v-4h2z"/>')],
  ['hapus', 'Hapus hasil', T('<path d="M6 7h12l-1 14H7zM9 3h6l1 2H8z"/>')]
];
let modeTitik = false, drawer = null;

function initTools() {
  L.drawLocal.draw.handlers.polygon.tooltip = { start: 'Klik untuk mulai menggambar polygon.', cont: 'Klik untuk melanjutkan polygon.', end: 'Klik titik pertama untuk menutup polygon.' };
  const dd = $('#ddm');
  dd.innerHTML = ALAT.map(([k, t, svg]) => '<a href="#" data-k="' + k + '">' + svg + '<span>' + t + '</span></a>').join('');
  dd.addEventListener('click', e => { e.preventDefault(); const a = e.target.closest('a'); if (a) { tutupInfo(); aksi(a.dataset.k, a); } });
  map.on('click', e => { if (modeTitik) tambahTitik(e.latlng); });
  map.on(L.Draw.Event.CREATED, e => { drawer = null; stopMode(); tambahLayer(e.layer); });
  $('#fileGeo').addEventListener('change', e => { const f = e.target.files[0]; if (f) bacaFile(f); e.target.value = ''; });
  const mw = $('#mapwrap');   // cadangan: seret file .geojson ke peta
  mw.addEventListener('dragover', e => e.preventDefault());
  mw.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f && hak().info) bacaFile(f); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') stopMode(); });
}

function stopMode() {
  modeTitik = false; $('#map').classList.remove('pick');
  if (drawer) { drawer.disable(); drawer = null; }
  document.querySelectorAll('#ddm a.on').forEach(a => a.classList.remove('on'));
}

function aksi(k, el) {
  if (!hak().info) { toast('Peran Anda tidak memiliki akses fitur ini.'); return; }
  if (k === 'titik') { const was = modeTitik; stopMode(); if (!was) { modeTitik = true; $('#map').classList.add('pick'); el.classList.add('on'); toast('Klik pada peta untuk mengambil koordinat. Tekan Esc untuk berhenti.'); } }
  else if (k === 'poligon') {
    const was = !!drawer; stopMode();
    if (!was) { drawer = new L.Draw.Polygon(map, { allowIntersection: false, shapeOptions: { color: '#1e4d36', weight: 2, fillColor: '#3f9d5d', fillOpacity: 0.25 } }); drawer.enable(); el.classList.add('on'); }
  }
  else if (k === 'upload') { stopMode(); $('#fileGeo').click(); }
  else if (k === 'unduh') unduh();
  else if (k === 'simpan') simpan();
  else if (k === 'hapus') { stopMode(); hasil.clearLayers(); toast('Hasil dihapus.'); }
}

function tambahTitik(ll) {
  tambahLayer(L.marker(ll, { icon: PIN }));
}
function tambahLayer(layer) {
  layer.bindPopup(popupHTML(layer.toGeoJSON()), { maxWidth: 300 });
  hasil.addLayer(layer);
  if (layer.getBounds) { /* polygon: popup di pusat */ layer.openPopup(layer.getBounds().getCenter()); } else layer.openPopup();
}

/* ---------- Perhitungan geometri ---------- */
const ll = c => L.latLng(c[1], c[0]);
const ringArea = r => L.GeometryUtil.geodesicArea(r.map(ll));
const ringLen = (r, tutup) => { let d = 0; for (let i = 1; i < r.length; i++) d += ll(r[i - 1]).distanceTo(ll(r[i])); if (tutup && r.length > 2) d += ll(r[r.length - 1]).distanceTo(ll(r[0])); return d; };
const polys = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const garis = g => g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
const nf = (n, d = 2) => n.toLocaleString('id-ID', { maximumFractionDigits: d });
const panjangTxt = m => m >= 1000 ? nf(m / 1000) + ' km' : nf(m, 1) + ' m';
const tr = (a, b) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>';

const simple = g => !g ? [] : g.type === 'GeometryCollection' ? (g.geometries || []).flatMap(simple) : [g];
const fmtC = c => c[1].toFixed(6) + ', ' + c[0].toFixed(6);

function popupHTML(f) {
  const g = f.geometry; if (!g) return 'Fitur tanpa geometri.';
  const pts = [], lines = [], pg = [], seen = {}; let dup = 0;
  simple(g).forEach(x => {
    if (x.type === 'Point') pts.push(x.coordinates);
    else if (x.type === 'MultiPoint') x.coordinates.forEach(c => pts.push(c));
    else if (/LineString/.test(x.type)) garis(x).forEach(l => lines.push(l));
    else if (/Polygon/.test(x.type)) polys(x).forEach(p => { const k = JSON.stringify(p); if (seen[k]) dup++; else { seen[k] = 1; pg.push(p); } });
  });
  let rows = '', grup = [], salin1 = '';
  if (pts.length === 1 && !lines.length && !pg.length) {
    const [x, y] = pts[0]; salin1 = y.toFixed(6) + ', ' + x.toFixed(6);
    rows += tr('Lintang', y.toFixed(6)) + tr('Bujur', x.toFixed(6));
  } else if (pts.length) { rows += tr('Jumlah titik', pts.length); grup.push({ j: 'Titik', t: pts }); }
  if (lines.length) {
    rows += tr('Panjang', panjangTxt(lines.reduce((a, r) => a + ringLen(r, false), 0)));
    lines.forEach((l, i) => grup.push({ j: lines.length > 1 ? 'Garis ' + (i + 1) : '', t: l }));
  }
  if (pg.length) {
    let luas = 0, kel = 0, n = 0;
    pg.forEach(p => { luas += ringArea(p[0]) - p.slice(1).reduce((a, h) => a + ringArea(h), 0); kel += ringLen(p[0], false); n += p[0].length - 1; });
    rows += tr(pg.length > 1 ? 'Luas (jumlah poligon)' : 'Luas', nf(luas / 10000) + ' ha<br>(' + nf(luas, 0) + ' m²)') + tr('Keliling', panjangTxt(kel));
    if (pg.length > 1) rows += tr('Jumlah poligon', pg.length);
    rows += tr('Jumlah titik', n);
    if (dup) rows += tr('Catatan', dup + ' poligon identik dihitung sekali');
    pg.forEach((p, i) => grup.push({ j: pg.length > 1 ? 'Poligon ' + (i + 1) : '', t: p[0].slice(0, -1) }));
  }
  if (!rows) rows = tr('Tipe', esc(g.type));
  let box = '', n = 0, salinTxt = salin1;
  grup.forEach(gr => {
    if (gr.j) box += '<b>' + gr.j + '</b><br>';
    gr.t.forEach((c, i) => { if (n++ < 300) box += (i + 1) + '. ' + fmtC(c) + '<br>'; });
    if (!salin1) salinTxt += (salinTxt ? '\n' : '') + (gr.j ? '# ' + gr.j + '\n' : '') + gr.t.map(fmtC).join('\n');
  });
  let h = '<div class="pp"><table>' + rows + '</table>';
  if (box) h += '<div class="box">' + box + (n > 300 ? '…' : '') + '</div>';
  const pr = f.properties && Object.keys(f.properties);
  if (pr && pr.length) h += '<table>' + pr.slice(0, 30).map(k => tr(esc(k), esc(typeof f.properties[k] === 'object' ? JSON.stringify(f.properties[k]) : f.properties[k]))).join('') + '</table>';
  if (salinTxt) h += '<button class="bt" data-t="' + esc(salinTxt) + '" onclick="salin(this.dataset.t)">Salin koordinat</button>';
  return h + '</div>';
}

/* ---------- Upload GeoJSON ---------- */
function koordValid(c) {
  if (typeof c[0] === 'number') return Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90;
  return c.length ? koordValid(c[0]) : true;
}
const geomValid = g => g.type === 'GeometryCollection' ? (g.geometries || []).every(geomValid) : !g.coordinates || koordValid(g.coordinates);
function bacaFile(f) {
  if (f.size > 10 * 1024 * 1024) { toast('Ukuran file maksimal 10 MB.'); return; }
  const r = new FileReader();
  r.onerror = () => toast('Gagal membaca file.');
  r.onload = () => {
    try {
      let d = JSON.parse(String(r.result).replace(/^\uFEFF/, ''));
      if (d.type === 'Feature') d = { type: 'FeatureCollection', features: [d] };
      else if (d.type && d.type !== 'FeatureCollection') d = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: d }] };
      if (d.type !== 'FeatureCollection' || !Array.isArray(d.features)) throw new Error('Bukan GeoJSON yang valid.');
      const fs = d.features.filter(x => x && x.geometry && x.geometry.type);
      if (!fs.length) throw new Error('Tidak ada fitur bergeometri.');
      if (!fs.slice(0, 50).every(x => geomValid(x.geometry))) throw new Error('Koordinat bukan WGS84 (EPSG:4326, derajat).');
      const gj = L.geoJSON({ type: 'FeatureCollection', features: fs }, {
        style: () => ({ color: '#3388ff', weight: 3, fillColor: '#3388ff', fillOpacity: 0.2 }),
        pointToLayer: (ft, p) => L.marker(p, { icon: PIN }),
        onEachFeature: (ft, ly) => { try { ly.bindPopup(popupHTML(ft), { maxWidth: 300, maxHeight: 280 }); } catch (e) { console.error('Popup gagal:', e); } }
      });
      gj.eachLayer(l => hasil.addLayer(l));
      const bb = gj.getBounds();
      if (bb.getSouthWest().equals(bb.getNorthEast())) map.setView(bb.getCenter(), 12); else map.fitBounds(bb, { padding: [30, 30] });
      if (fs.length === 1 && fs[0].geometry.type === 'Point') gj.getLayers()[0].openPopup();
      toast('GeoJSON dimuat: ' + fs.length + ' fitur. Klik fitur untuk melihat koordinat.');
    } catch (err) { toast('Gagal memuat: ' + err.message); }
  };
  r.readAsText(f);
}

/* ---------- Unduh & Simpan ---------- */
function unduh() {
  const fc = hasil.toGeoJSON();
  if (!fc.features.length) { toast('Belum ada data untuk diunduh.'); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' }));
  a.download = 'hasil-' + stamp() + '.geojson'; document.body.appendChild(a); a.click(); a.remove();
  toast('GeoJSON diunduh.');
}
const stamp = () => new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
function simpan() {
  if (!hak().info) { toast('Peran Anda tidak boleh menyimpan.'); return; }
  const fc = hasil.toGeoJSON();
  if (!fc.features.length) { toast('Belum ada data untuk disimpan.'); return; }
  const nama = 'Spasial-' + stamp(); toast('Menyimpan ke Drive…', 8000);
  api('simpanSpasial', [SESI.token, nama, JSON.stringify(fc)], r => toast(r && r.success ? 'Tersimpan: ' + nama + '.geojson' : ((r && r.message) || 'Gagal menyimpan.')));
}

/* =====================================================================
   HEADER, PASANG APLIKASI, INISIALISASI
   ===================================================================== */
let tundaPasang = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); tundaPasang = e; });

/* ---------- Hak akses per peran (ubah di sini bila perlu) ---------- */
const HAK_AKSES = {
  Administrator: { sidebar: true,  nav: true,  info: true,  analisis: true  },   // semuanya
  Operator:      { sidebar: true,  nav: false, info: true,  analisis: true  },   // sidebar kiri, menu Peta & Informasi (+6 fitur)
  Review:        { sidebar: true,  nav: false, info: false, analisis: false }    // sidebar kiri + melihat peta
};
let SESI = { token: '', nama: '', peran: '' };
const hak = () => HAK_AKSES[SESI.peran] || {};
const tutupInfo = () => $('#ddInfo').classList.remove('open');

function terapkanHak() {
  const h = hak(), b = document.body.classList;
  b.toggle('k-sidebar', !h.sidebar); b.toggle('k-nav', !h.nav); b.toggle('k-info', !h.info); b.toggle('k-analisis', !h.analisis);
}

function initHeader() {
  if (KONFIGURASI_APP.LOGO_URL) ['#logo', '#logo2'].forEach(q => $(q).innerHTML = '<img src="' + esc(KONFIGURASI_APP.LOGO_URL) + '" alt="Simontana">');
  document.querySelectorAll('[data-nav]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); const u = KONFIGURASI_APP.NAV[a.dataset.nav]; if (u) window.open(u, '_blank');
  }));
  $('.brand').addEventListener('click', e => e.preventDefault());
  $('#btnInfo').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (hak().info) $('#ddInfo').classList.toggle('open'); });
  document.addEventListener('click', tutupInfo);
  $('#btnMasuk').addEventListener('click', e => e.preventDefault());
  $('#lang').addEventListener('click', e => {
    const b = e.target.closest('b'); if (!b) return;
    document.querySelectorAll('#lang b').forEach(x => x.classList.remove('on')); b.classList.add('on'); document.documentElement.lang = b.dataset.l;
  });
  $('#pasang').addEventListener('click', () => {
    if (tundaPasang) { tundaPasang.prompt(); tundaPasang = null; }
    else toast('Pasang lewat menu browser: ⋮ → "Instal aplikasi" atau "Buat pintasan".', 6000);
  });
}

/* ---------- Pengelolaan kata sandi (menu Panduan) ---------- */
/* ---------- API (fetch ke Google Apps Script) ---------- */
// Aturan CORS GAS: POST wajib text/plain (bukan application/json) agar tidak memicu preflight.
const BACA = /^(ping|cekSesi|adminDaftarUser)$/;
const _inflight = {}; let _epoch = 0;
async function apiRun(fn, args, sisa) {
  if (!GAS_URL || /XXXX/.test(GAS_URL)) return { success: false, net: true, message: 'GAS_URL belum diisi di js/config.js.' };
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
  try {
    const res = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: fn, args: args }), signal: ctl.signal });
    return await res.json();
  } catch (e) {
    if (sisa > 0 && BACA.test(fn)) return apiRun(fn, args, sisa - 1);   // hanya permintaan baca yang diulang
    return { success: false, net: true, message: e.name === 'AbortError' ? 'Server lambat merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.' };
  } finally { clearTimeout(t); }
}
function api(fn, args, cb) {
  let p;
  if (BACA.test(fn)) {   // permintaan baca kembar menumpang satu promise
    const k = _epoch + '|' + fn + '|' + JSON.stringify(args);
    p = _inflight[k] || (_inflight[k] = apiRun(fn, args, 1).finally(() => { delete _inflight[k]; }));
  } else { _epoch++; p = apiRun(fn, args, 0); }
  p.then(cb);
}
const modal = h => { $('#modalCard').innerHTML = h; $('#modal').classList.add('show'); };
const tutupModal = () => $('#modal').classList.remove('show');
const pesanM = (t, ok) => { const e = $('#mErr'); if (e) { e.textContent = t || ''; e.className = ok ? 'mok' : 'merr'; } };
const kotakSandi = (u, s) => '<div class="kotak"><div>Kata sandi sekali pakai untuk <b>' + esc(u) + '</b>:</div><code>' + esc(s) +
  '</code><button class="bt" data-t="' + esc(s) + '" onclick="salin(this.dataset.t,\'Kata sandi tersalin.\')">Salin</button>' +
  '<div class="mm">Tampil sekali ini saja. Pengguna wajib menggantinya saat masuk pertama.</div></div>';

function formGanti(wajib) {
  modal('<h3>Ganti Kata Sandi</h3>' + (wajib ? '<p class="mm">Anda memakai kata sandi sekali pakai. Buat kata sandi baru untuk melanjutkan.</p>' : '') +
    '<input id="pwLama" type="password" placeholder="' + (wajib ? 'Kata sandi sekali pakai' : 'Kata sandi lama') + '" autocomplete="current-password">' +
    '<input id="pwBaru" type="password" placeholder="Kata sandi baru (min. 8, huruf dan angka)" autocomplete="new-password">' +
    '<input id="pwBaru2" type="password" placeholder="Ulangi kata sandi baru" autocomplete="new-password">' +
    '<div class="mbtn"><button id="pwOk">Simpan</button>' + (wajib ? '' : '<button class="sek" id="pwBatal">Batal</button>') + '</div><div id="mErr" class="merr"></div>');
  if (!wajib) $('#pwBatal').onclick = tutupModal;
  $('#pwOk').onclick = () => {
    const l = $('#pwLama').value, b = $('#pwBaru').value;
    if (!l || !b) return pesanM('Lengkapi semua kolom.');
    if (b !== $('#pwBaru2').value) return pesanM('Pengulangan kata sandi baru tidak sama.');
    $('#pwOk').disabled = true;
    api('gantiPassword', [SESI.token, l, b], r => {
      $('#pwOk').disabled = false;
      if (!r || !r.success) return pesanM((r && r.message) || 'Gagal.');
      Object.assign(SESI, r.data); try { localStorage.setItem('sim_sesi', JSON.stringify(r.data)); } catch (e) {}
      tutupModal(); toast('Kata sandi berhasil diperbarui.');
    });
  };
}

function formKelola() {
  modal('<h3>Kelola Pengguna</h3><p class="mm">Buat pengguna baru. Kata sandi sekali pakai dibuat otomatis dan wajib diganti saat masuk pertama.</p>' +
    '<input id="kuUser" placeholder="Nama pengguna (huruf kecil/angka, min. 3)" autocomplete="off"><input id="kuNama" placeholder="Nama lengkap" autocomplete="off">' +
    '<select id="kuPeran"><option>Operator</option><option>Review</option></select>' +
    '<div class="mbtn"><button id="kuBuat">Buat pengguna</button><button class="sek" id="kuTutup">Tutup</button></div>' +
    '<div id="mErr" class="merr"></div><div id="kuHasil"></div><h4>Daftar pengguna</h4><div class="ubox"><table class="ut" id="kuTabel"></table></div>');
  $('#kuTutup').onclick = tutupModal;
  $('#kuBuat').onclick = () => {
    const u = $('#kuUser').value.trim();
    if (!u) return pesanM('Isi nama pengguna.');
    $('#kuBuat').disabled = true;
    api('adminBuatUser', [SESI.token, u, $('#kuNama').value.trim(), $('#kuPeran').value], r => {
      $('#kuBuat').disabled = false;
      if (!r || !r.success) return pesanM((r && r.message) || 'Gagal.');
      pesanM(''); $('#kuHasil').innerHTML = kotakSandi(r.data.username, r.data.sandi);
      $('#kuUser').value = ''; $('#kuNama').value = ''; muatUser();
    });
  };
  $('#kuTabel').onclick = e => {   // klik dua kali (Yakin?) untuk Reset / Nonaktifkan
    const b = e.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.y !== '1') { b.dataset.y = '1'; const t0 = b.textContent; b.textContent = 'Yakin?'; setTimeout(() => { b.dataset.y = ''; b.textContent = t0; }, 4000); return; }
    b.disabled = true; const u = b.dataset.u;
    if (b.dataset.a === 'reset') api('adminResetUser', [SESI.token, u], r => {
      if (r && r.success) { pesanM(''); $('#kuHasil').innerHTML = kotakSandi(u, r.data.sandi); muatUser(); } else pesanM((r && r.message) || 'Gagal.');
    });
    else if (b.dataset.a === 'lepas') api('adminLepasPerangkat', [SESI.token, u], r => {
      if (r && r.success) { pesanM('Perangkat dilepas. Pengguna mengikat perangkat baru saat masuk berikutnya.', true); muatUser(); } else pesanM((r && r.message) || 'Gagal.');
    });
    else api('adminAturStatus', [SESI.token, u, b.dataset.s === '1'], r => { if (r && r.success) { pesanM(''); muatUser(); } else pesanM((r && r.message) || 'Gagal.'); });
  };
  muatUser();
}

function muatUser() {
  api('adminDaftarUser', [SESI.token], r => {
    const t = $('#kuTabel'); if (!t) return;
    if (!r || !r.success) return pesanM((r && r.message) || 'Gagal memuat daftar.');
    t.innerHTML = '<tr><th>Pengguna</th><th>Peran</th><th>Status</th><th>Perangkat</th><th></th></tr>' + r.data.map(u =>
      '<tr><td>' + esc(u.username) + '</td><td>' + esc(u.peran) + '</td><td>' + (u.aktif ? 'Aktif' : 'Nonaktif') + (u.wajib ? ' · belum ganti sandi' : '') + '</td><td>' + (u.peran === 'Administrator' ? 'Bebas' : u.terikat ? 'Terikat' : 'Belum terikat') + '</td><td>' +
      (u.username === SESI.username ? '' : '<button class="bt" data-a="reset" data-u="' + esc(u.username) + '">Reset</button> ' + (u.terikat ? '<button class="bt" data-a="lepas" data-u="' + esc(u.username) + '">Lepas perangkat</button> ' : '') + '<button class="bt" data-a="status" data-u="' + esc(u.username) + '" data-s="' + (u.aktif ? 0 : 1) + '">' + (u.aktif ? 'Nonaktifkan' : 'Aktifkan') + '</button>') +
      '</td></tr>').join('');
  });
}

/* ---------- ID perangkat (untuk pengikatan Operator/Review) ---------- */
function idPerangkat() {
  let id = ''; try { id = localStorage.getItem('sim_dev') || ''; } catch (e) {}
  if (!/^[A-Za-z0-9-]{20,64}$/.test(id)) {
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    try { localStorage.setItem('sim_dev', id); } catch (e) {}
  }
  return id;
}

/* ---------- Login ---------- */
let sudahMulai = false;
function mulai(s) {
  SESI = s; document.body.classList.add('p-' + s.peran);
  $('#login').style.display = 'none'; $('#btnMasuk').textContent = NAMA_PERUSAHAAN;
  if (sudahMulai) return; sudahMulai = true;
  renderSidebar(); initMap(); initAnalisis();
  const sb = $('#sidebar'); sb.addEventListener('click', onClickSb); sb.addEventListener('change', onCtl); sb.addEventListener('input', onCtl);
  KONFIGURASI_LAYER.forEach(m => { if (S[m.id].aktif) sync(m.id); }); renderLegend(); terapkanHak();
  if (s.wajib) formGanti(true);   // kata sandi sekali pakai: wajib diganti
}
function keluar() { try { localStorage.removeItem('sim_sesi'); } catch (e) {} location.reload(); }

function tokenMasihBerlaku(t) {
  try {
    const b = String(t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(b + '='.repeat((4 - b.length % 4) % 4))).x > Date.now();
  } catch (e) { return false; }
}

function initLogin() {
  const err = t => { $('#lgErr').textContent = t; };
  api('ping', [], () => {});   // bangunkan server GAS selagi pengguna mengetik
  let s0 = null; try { s0 = JSON.parse(localStorage.getItem('sim_sesi')); } catch (e) {}
  if (s0 && s0.token && tokenMasihBerlaku(s0.token)) {   // buka instan, verifikasi di latar belakang
    mulai(s0);
    api('cekSesi', [s0.token, idPerangkat()], r => {
      if (r && r.success) Object.assign(SESI, r.data);
      else if (r && !r.net) { toast(r.message || 'Sesi berakhir.', 5000); setTimeout(keluar, 1200); }
    });
  }
  const kirim = () => {
    const u = $('#lgUser').value.trim(), p = $('#lgPass').value; err('');
    if (!u || !p) return err('Isi nama pengguna dan kata sandi.');
    $('#lgBtn').disabled = true; $('#lgBtn').textContent = 'Memproses…';
    api('login', [u, p, idPerangkat()], r => {
      $('#lgBtn').disabled = false; $('#lgBtn').textContent = 'Masuk';
      if (r && r.success) { $('#lgPass').value = ''; try { localStorage.setItem('sim_sesi', JSON.stringify(r.data)); } catch (e) {} mulai(r.data); }
      else err((r && r.message) || 'Gagal masuk.');
    });
  };
  $('#lgBtn').onclick = kirim;
  ['lgUser', 'lgPass'].forEach(id => $('#' + id).addEventListener('keydown', e => { if (e.key === 'Enter') kirim(); }));
}

document.addEventListener('DOMContentLoaded', () => { initHeader(); initLogin(); });

siapIkon.then(() => { if (sudahMulai) renderSidebar(); });   // ikon asli menggantikan ikon bawaan

/* ---------- PWA: service worker & pasang aplikasi ---------- */
window.addEventListener('appinstalled', () => { tundaPasang = null; $('#pasang').style.display = 'none'; toast('Aplikasi berhasil dipasang.'); });
document.addEventListener('DOMContentLoaded', () => { if (window.matchMedia('(display-mode: standalone)').matches) $('#pasang').style.display = 'none'; });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Service worker gagal:', e)));

/* ---------- Analisis area (Shapefile / GeoJSON dibaca di browser, tidak diunggah ke server) ---------- */
const ANALISIS_MAKS_BYTE = 5 * 1024 * 1024, ANALISIS_MAKS_POLIGON = 200;
let grpAnalisis = null, shpLib = null;

function muatShp() {   // pustaka shapefile dimuat saat dibutuhkan agar halaman awal tetap cepat
  if (window.shp) return Promise.resolve(window.shp);
  if (shpLib) return shpLib;
  const sumber = ['https://cdn.jsdelivr.net/npm/shpjs@4.0.4/dist/shp.min.js', 'https://unpkg.com/shpjs@4.0.4/dist/shp.min.js'];
  const muat = i => new Promise((ok, gagal) => {
    if (i >= sumber.length) return gagal(new Error('Pustaka Shapefile gagal dimuat. Periksa koneksi internet.'));
    const s = document.createElement('script'); s.src = sumber[i];
    s.onload = () => window.shp ? ok(window.shp) : muat(i + 1).then(ok, gagal);
    s.onerror = () => muat(i + 1).then(ok, gagal);
    document.head.appendChild(s);
  });
  return (shpLib = muat(0).catch(e => { shpLib = null; throw e; }));
}

const keFC = d => d.type === 'FeatureCollection' ? d : d.type === 'Feature' ? { type: 'FeatureCollection', features: [d] } : { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: d }] };
const aTampil = h => { $('#aBody').innerHTML = h; };
const aErr = t => { const e = $('#aErr'); if (e) e.textContent = t || ''; };

function aAwal() {
  aTampil('<div class="adrop" id="aDrop" tabindex="0"><b>Pilih atau tarik berkas ke sini</b>' +
    '<p>Shapefile (.zip berisi .shp, .shx, .dbf, .prj) atau GeoJSON \u00b7 maks. 5 MB \u00b7 maks. 200 poligon</p>' +
    '<small>Berkas tidak diunggah ke server; dibaca di browser Anda. Hanya poligon yang dianalisis.</small></div><div id="aErr" class="merr"></div>');
  const z = $('#aDrop');
  z.onclick = () => $('#fileAnalisis').click();
  z.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#fileAnalisis').click(); } };
  z.ondragover = e => { e.preventDefault(); z.classList.add('drag'); };
  z.ondragleave = () => z.classList.remove('drag');
  z.ondrop = e => { e.preventDefault(); e.stopPropagation(); z.classList.remove('drag'); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) analisisBerkas(f); };
}

async function analisisBerkas(f) {
  aErr('');
  const nama = f.name || 'berkas', ext = (nama.split('.').pop() || '').toLowerCase();
  if (!['zip', 'geojson', 'json'].includes(ext)) return aErr('Format tidak didukung. Gunakan .zip (Shapefile) atau .geojson.');
  if (f.size > ANALISIS_MAKS_BYTE) return aErr('Ukuran berkas ' + (f.size / 1048576).toFixed(1).replace('.', ',') + ' MB melebihi batas 5 MB.');
  aTampil('<div class="aproses"><i class="spin"></i>Membaca ' + esc(nama) + '\u2026</div><div id="aErr" class="merr"></div>');
  try {
    let fc;
    if (ext === 'zip') {
      const g = await (await muatShp())(await f.arrayBuffer());
      fc = Array.isArray(g) ? { type: 'FeatureCollection', features: g.flatMap(x => x.features) } : g;
    } else fc = keFC(JSON.parse((await f.text()).replace(/^\uFEFF/, '')));
    if (!fc || !Array.isArray(fc.features)) throw new Error('Bukan berkas Shapefile atau GeoJSON yang valid.');
    const items = []; let abaikan = 0;
    fc.features.forEach(ft => {
      if (!ft || !ft.geometry) return;
      simple(ft.geometry).forEach(x => { if (/Polygon/.test(x.type)) polys(x).forEach(p => items.push({ p: p, props: ft.properties || {} })); else abaikan++; });
    });
    if (!items.length) throw new Error('Tidak ada poligon di dalam berkas. Hanya poligon yang dianalisis.');
    if (items.length > ANALISIS_MAKS_POLIGON) throw new Error('Berkas memuat ' + items.length + ' poligon; maksimal ' + ANALISIS_MAKS_POLIGON + '.');
    if (!items.slice(0, 50).every(it => koordValid(it.p))) throw new Error('Koordinat bukan WGS84 (derajat). Untuk Shapefile sertakan berkas .prj di dalam .zip.');
    if (!grpAnalisis) grpAnalisis = L.featureGroup().addTo(map);
    grpAnalisis.clearLayers();
    let total = 0, rows = '';
    items.forEach((it, i) => {
      const luas = ringArea(it.p[0]) - it.p.slice(1).reduce((a, h) => a + ringArea(h), 0); total += luas;
      rows += '<tr><td>' + (i + 1) + '</td><td>' + nf(luas / 10000) + '</td><td>' + panjangTxt(ringLen(it.p[0], false)) + '</td></tr>';
      const ly = L.polygon(it.p.map(r => r.map(c => [c[1], c[0]])), { color: '#3388ff', weight: 3, fillColor: '#3388ff', fillOpacity: 0.2 });
      try { ly.bindPopup(popupHTML({ type: 'Feature', properties: it.props, geometry: { type: 'Polygon', coordinates: it.p } }), { maxWidth: 300, maxHeight: 280 }); } catch (e) { console.error('Popup gagal:', e); }
      grpAnalisis.addLayer(ly);
    });
    map.fitBounds(grpAnalisis.getBounds(), { padding: [30, 30] });
    aTampil('<div class="anama">' + esc(nama) + '</div><div class="aring">' + items.length + ' poligon dianalisis' + (abaikan ? ' \u00b7 ' + abaikan + ' fitur bukan poligon diabaikan' : '') + '</div>' +
      '<div class="ubox"><table class="ut"><tr><th>No</th><th>Luas (ha)</th><th>Keliling</th></tr>' + rows +
      '<tr><td><b>Total</b></td><td><b>' + nf(total / 10000) + '</b></td><td></td></tr></table></div>' +
      '<div class="abtns"><button class="abtn" id="aLagi" type="button">Pilih berkas lain</button><button class="abtn" id="aHapus" type="button">Hapus dari peta</button></div>');
    $('#aLagi').onclick = aAwal;
    $('#aHapus').onclick = () => { grpAnalisis.clearLayers(); aAwal(); };
  } catch (e) { aAwal(); aErr(e.message || 'Gagal membaca berkas.'); }
}

function initAnalisis() {
  const p = $('#panelAnalisis');
  $('#btnAnalisis').addEventListener('click', e => {
    e.stopPropagation();
    if (!hak().analisis) { toast('Peran Anda tidak memiliki akses fitur ini.'); return; }
    p.classList.toggle('show');
  });
  $('#aTutup').addEventListener('click', () => p.classList.remove('show'));
  $('#fileAnalisis').addEventListener('change', e => { const f = e.target.files[0]; if (f) analisisBerkas(f); e.target.value = ''; });
  ['dragover', 'drop'].forEach(ev => p.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); }));   // jangan diteruskan ke unggah GeoJSON umum
  document.addEventListener('keydown', e => { if (e.key === 'Escape') p.classList.remove('show'); });
  aAwal();
}

