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
    const src = this._url + '?' + Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&');
    img.alt = ''; img.onload = () => done(null, img);
    img.onerror = () => {   // server peta kadang gagal sesaat: coba sekali lagi, lalu sembunyikan ikon gambar rusak
      if (!img._ulang) { img._ulang = 1; setTimeout(() => { img.src = src + '&_r=1'; }, 1200); return; }
      img.style.visibility = 'hidden'; done(null, img);
    };
    img.src = src;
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
    (SESI.peran === 'Administrator' ? '<a class="sub" data-sub="kelola">Kelola Pengguna &amp; Reset Sandi</a><div class="gh">Integrasi</div><a class="sub" data-sub="sesisim">Sesi Simontana</a>' : '') +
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
    else if (k === 'sesisim' && SESI.peran === 'Administrator') formSesiSim();
    else if (k === 'keluar') keluar();
    else if (k === 'buku') window.open(KONFIGURASI_APP.PANDUAN_URL, '_blank');
  }
}

/* =====================================================================
   PETA
   ===================================================================== */
function initMap() {
  map = L.map('map', { zoomControl: false, center: [-2.8, 118], zoom: 5, minZoom: 3, maxZoom: 18 });
  // Urutan lapisan: basemap (150) < poligon Analisis area (180) < layer tematik/penutupan lahan (200)
  map.createPane('basemap').style.zIndex = 150;
  map.createPane('analisis').style.zIndex = 180;
  const bm = $('#bm');
  Object.keys(BASEMAP).forEach((n, i) => {
    const b = document.createElement('button'); b.textContent = n; if (!i) b.className = 'on'; bm.appendChild(b);
    b.onclick = () => {
      bm.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on');
      if (baseLayer) map.removeLayer(baseLayer);
      baseLayer = L.tileLayer(BASEMAP[n].u, { attribution: BASEMAP[n].a, maxZoom: 18, subdomains: 'abc', zIndex: 1, pane: 'basemap' }).addTo(map);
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
  // nav = link bar atas (Beranda, Statistik, Unduh PDF) menyala agar mirip situs resmi; tujuan yang kosong tidak melakukan apa-apa
  Administrator: { sidebar: true,  nav: true,  info: true,  analisis: true  },   // semuanya
  Operator:      { sidebar: true,  nav: true,  info: true,  analisis: true  },   // sidebar kiri, menu Peta & Informasi (+6 fitur) dan Analisis area
  Review:        { sidebar: true,  nav: true,  info: false, analisis: false }    // sidebar kiri + melihat peta
};
let SESI = { token: '', nama: '', peran: '' };
const hak = () => HAK_AKSES[SESI.peran] || {};
const tutupInfo = () => $('#ddInfo').classList.remove('open');

function terapkanHak() {
  const h = hak(), b = document.body.classList;
  b.toggle('k-sidebar', !h.sidebar); b.toggle('k-nav', !h.nav); b.toggle('k-info', !h.info); b.toggle('k-analisis', !h.analisis);
}

/* ---------- Filter provinsi (Penutupan Lahan) ----------
   Ditambahkan ke layerDefs tiap kelas: UPPER(prov_nama) IN (...). Nama dicocokkan tanpa membedakan huruf besar-kecil.
   Bila ada provinsi yang hasilnya kosong padahal datanya ada, cek nama persis di data lewat:
   https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/pl_2002/MapServer/0/query?where=tahun%3D2025&outFields=prov_nama&returnDistinctValues=true&returnGeometry=false&f=pjson
   lalu tambahkan varian namanya di PROV_ALIAS. */
const PROV_ALIAS = {
  'Aceh': ['Aceh', 'Nanggroe Aceh Darussalam'],
  'DKI Jakarta': ['DKI Jakarta', 'Daerah Khusus Ibukota Jakarta', 'Daerah Khusus Ibu Kota Jakarta'],
  'DI Yogyakarta': ['DI Yogyakarta', 'Daerah Istimewa Yogyakarta', 'D.I. Yogyakarta', 'DIY'],
  'Kepulauan Bangka Belitung': ['Kepulauan Bangka Belitung', 'Bangka Belitung', 'Kep. Bangka Belitung'],
  'Kepulauan Riau': ['Kepulauan Riau', 'Kep. Riau'],
  'Nusa Tenggara Barat': ['Nusa Tenggara Barat', 'NTB'],
  'Nusa Tenggara Timur': ['Nusa Tenggara Timur', 'NTT']
};
const provSql = p => {
  if (!p || p === 'Semua Provinsi') return '';
  return ' and UPPER(prov_nama) in (' + (PROV_ALIAS[p] || [p]).map(x => "'" + x.toUpperCase().replace(/'/g, "''") + "'").join(', ') + ')';
};
KONFIGURASI_LAYER.forEach(m => {
  if (m.id !== 'penutupan') return;
  m.kelas.forEach(k => {
    const asli = k.params; if (typeof asli !== 'function') return;
    k.params = s => {
      const r = asli(s), pv = provSql(s.provinsi);
      if (pv && r && r.layerDefs) { const d = JSON.parse(r.layerDefs); Object.keys(d).forEach(i => { d[i] += pv; }); r.layerDefs = JSON.stringify(d); }
      return r;
    };
  });
});

/* ---------- Devegetasi dan Status Validasi: tahun 2019-2025 ----------
   Kolom year pada kedua layanan bertipe TEKS, sehingga nilainya harus diberi tanda petik: year = '2024'. */
KONFIGURASI_LAYER.forEach(m => {
  if (m.id !== 'devegetasi') return;
  m.tahun = [2025, 2024, 2023, 2022, 2021, 2020, 2019];
  (m.item || []).forEach(i => { i.params = s => ({ layers: 'show:0', layerDefs: JSON.stringify({ 0: "year = '" + s.tahun + "'" }) }); });
});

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
    if (window.I18N) window.I18N.set(b.dataset.l);   // terjemahkan seluruh tampilan (js/i18n.js)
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

function formSesiSim() {
  modal('<h3>Sesi Simontana</h3><p class="mm">API statistik situs asli memerlukan kunci akses (header api-key) atau sesi login. Tempel salinan permintaan dari browser yang sedang membuka Simontana. Data ini rahasia: hanya disimpan di server dan tidak pernah ditampilkan lagi.</p>' +
    '<ol class="mm"><li>Login di simontana.kehutanan.go.id, buka Peta, Analisis area, lalu unggah satu berkas contoh.</li><li>Tekan F12, tab <b>Network</b>, klik permintaan <b>get-statistik-rekalkulasi</b>.</li><li>Klik kanan, <b>Copy</b>, <b>Copy as cURL</b> (atau Copy request headers), lalu tempel di bawah.</li></ol>' +
    '<textarea id="ssTeks" rows="5" placeholder="Tempel di sini" autocomplete="off" spellcheck="false"></textarea>' +
    '<div class="mbtn wrap"><button id="ssSimpan">Simpan</button><button class="sek" id="ssUji">Uji sambungan</button><button class="sek" id="ssHapus">Hapus</button><button class="sek" id="ssTutup">Tutup</button></div>' +
    '<div id="mErr" class="merr"></div><div id="ssStatus" class="mm"></div>');
  const tampil = d => { $('#ssStatus').textContent = d.ada ? 'Tersimpan: ' + d.header.concat(d.cookie.length ? ['cookie (' + d.cookie.join(', ') + ')'] : []).join(' \u00b7 ') + (d.diperbarui ? ' \u00b7 diperbarui ' + fmtWaktu(d.diperbarui) : '') : 'Belum ada sesi tersimpan.'; };
  const panggil = (fn, args, ok) => { pesanM(''); api(fn, args, r => { if (!r || !r.success) return pesanM((r && r.message) || 'Gagal.'); ok(r.data); }); };
  $('#ssTutup').onclick = tutupModal;
  panggil('statusSesiSimontana', [SESI.token], tampil);
  $('#ssSimpan').onclick = () => { const t = $('#ssTeks').value.trim(); if (!t) return pesanM('Tempel salinan permintaan terlebih dahulu.'); panggil('aturSesiSimontana', [SESI.token, t], d => { $('#ssTeks').value = ''; tampil(d); toast('Sesi Simontana disimpan. Coba Uji sambungan.'); }); };
  $('#ssHapus').onclick = () => panggil('hapusSesiSimontana', [SESI.token], d => { tampil(d); toast('Sesi Simontana dihapus.'); });
  $('#ssUji').onclick = () => { $('#ssStatus').textContent = 'Menguji\u2026'; panggil('ujiSesiSimontana', [SESI.token], d => { $('#ssStatus').textContent = (d.ok ? 'Berhasil. ' : d.sesiHabis ? 'Gagal: sesi habis atau tidak sah. ' : 'Gagal. ') + 'HTTP ' + d.http + ' \u00b7 ' + d.ringkas; }); };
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
  renderSidebar(); initMap(); initAnalisis(); initRiwayat();
  const sb = $('#sidebar'); sb.addEventListener('click', onClickSb); sb.addEventListener('change', onCtl); sb.addEventListener('input', onCtl);
  KONFIGURASI_LAYER.forEach(m => { if (S[m.id].aktif) sync(m.id); }); renderLegend(); terapkanHak(); muatStatistik();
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

/* ---------- Analisis area (berkas dibaca di browser; hanya poligon yang dianalisis) ---------- */
const ANALISIS_MAKS_BYTE = 5 * 1024 * 1024, ANALISIS_MAKS_POLIGON = 1000, ANALISIS_MAKS_TITIK = 50;
let grpAnalisis = null, shpLib = null;
// Sumber data: batas kabupaten/kota dan statistik per kelas penutupan lahan (layanan ArcGIS). Dapat diganti lewat KONFIGURASI_APP.ANALISIS.
const ANALISIS_CFG = Object.assign({
  batas: 'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/Batas_Kabupaten/MapServer/0',
  statistik: null   // opsional: async (kab) => ({ seri: { <idKelas>: { <tahun>: <ha> } } })
}, (KONFIGURASI_APP && KONFIGURASI_APP.ANALISIS) || {});
const KELAS = KONFIGURASI_LAYER[0].kelas;
const WARNA_GRAFIK = { lt: '#f3bcd3', sw: '#cbbcf0' };   // kelas berlatar putih diberi warna agar terlihat di grafik
const warnaGraf = k => WARNA_GRAFIK[k.id] || k.warna;
const ANA = { id: 0, tab: 'rek', tahun: null, selRek: new Set(), selSer: new Set(), tb: {}, kab: null, data: null, err: '' };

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
const aPanel = buka => { $('#panelAnalisis').classList.toggle('show', buka); $('#btnAnalisis').classList.toggle('aktif', buka); };

/* ----- format angka sesuai contoh ----- */
const fmtJt = v => v >= 1e6 ? nf(v / 1e6, 2) + ' jt ha' : nf(v, 0) + ' ha';
const fmtPct = (v, d) => (v.toFixed(d).replace(/\.?0+$/, '') || '0') + '%';
const fmtTick = v => v === 0 ? '0 ha' : v >= 1e6 ? nf(v / 1e6, 2) + ' jt ha' : nf(v, 0) + ' ha';
function ticks(maks, bagi) {
  const kasar = (maks || 1) / bagi, mag = Math.pow(10, Math.floor(Math.log10(kasar))), f = kasar / mag;
  const langkah = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag, t = [];
  for (let v = 0; v < maks + langkah * 0.999; v += langkah) t.push(Math.round(v * 1e6) / 1e6);
  return t;
}

/* ----- ArcGIS REST: batas kabupaten/kota dan statistik ----- */
const _fcache = {};
let JEDA_ULANG = 2000;
const jeda = ms => new Promise(ok => setTimeout(ok, ms));
async function esriPost(url, params, coba = 0) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 90000);
  let r, teks;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.assign({ f: 'json' }, params)).toString(), signal: ctl.signal });
    teks = await r.text();
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('Server peta tidak merespons dalam 90 detik.');
    throw new Error('Tidak dapat menghubungi server peta (jaringan atau izin CORS).');
  } finally { clearTimeout(t); }
  let j = null; try { j = JSON.parse(teks); } catch (e) {}
  // Server sibuk: halaman HTML galat (502/503/504) atau galat JSON 5xx -> ulangi dengan jeda
  const sibuk = !j ? (r.status === 429 || r.status >= 500 || /^\s*<(!doctype|html)/i.test(teks)) : !!(j.error && [429, 500, 502, 503, 504].includes(Number(j.error.code)));
  if (sibuk && coba < 2) { await jeda(JEDA_ULANG * (coba + 1)); return esriPost(url, params, coba + 1); }
  if (!j) throw new Error('Server peta mengembalikan halaman galat (HTTP ' + r.status + '). Server mungkin sedang sibuk; coba lagi beberapa saat lagi.');
  if (j.error) throw new Error('Server peta: ' + (j.error.message || 'galat tak dikenal') + '.');
  return j;
}
const esriFields = async url => (_fcache[url] || (_fcache[url] = esriPost(url, {}).then(j => j.fields || [])));
const cari = (daftar, re) => daftar.find(n => re.test(n));
const RE_KODE = /^(kdpkab|kode_?kab\w*|kd_?kab\w*|kab_?kode|kab_?kd|kode_?kk|kdkab|id_?kab\w*|kode_?kota|kode_?bps|wadmkk_?kode)$/i;

function cincinEsri(items) {   // Esri: cincin luar searah jarum jam, lubang berlawanan
  const arah = r => { let s = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; s += r[i][0] * r[j][1] - r[j][0] * r[i][1]; } return s / 2; };
  const out = [];
  items.forEach(it => it.p.forEach((r, i) => { const a = arah(r); out.push(((i === 0) ? a > 0 : a < 0) ? r.slice().reverse() : r); }));
  return out.map(r => r.map(c => [c[0], c[1]]));
}

const kelompokkan = items => {   // poligon dikelompokkan (maks. ~12.000 titik per permintaan)
  const out = []; let cur = [], n = 0;
  items.forEach(it => { const v = it.p.reduce((s, r) => s + r.length, 0); if (cur.length && n + v > 12000) { out.push(cur); cur = []; n = 0; } cur.push(it); n += v; });
  if (cur.length) out.push(cur);
  return out;
};
async function paralel(list, n, fn) {
  const out = new Array(list.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k], k); } }));
  return out;
}
let _fb = null;
async function fieldBatas() {
  if (_fb) return _fb;
  const nm = (await esriFields(ANALISIS_CFG.batas)).map(f => f.name);
  const fKode = cari(nm, RE_KODE) || cari(nm, /^(kode|kd)$/i);
  const fProv = cari(nm, /^(provinsi|prov|nama_?prov\w*|nm_?prov\w*|wadmpr)$/i) || cari(nm.filter(n => !/kode|kd|id/i.test(n)), /prov/i);
  const fNama = cari(nm, /^(kabupaten|kab_?kota|kabkota|nama_?kab\w*|nm_?kab\w*|wadmkk|nama_?kabupaten)$/i) ||
    cari(nm.filter(n => n !== fKode && n !== fProv && !/kode|kd|id|prov|shape|objectid/i.test(n)), /kab|kota|nama/i);
  if (!fKode || !fNama) throw new Error('Field kabupaten/kota pada layer batas tidak dikenali. Field yang tersedia: ' + nm.join(', ') + '.');
  return (_fb = { fKode: fKode, fProv: fProv, fNama: fNama });
}

async function cariKabupaten(items) {
  const url = ANALISIS_CFG.batas, fb = await fieldBatas(), fKode = fb.fKode, fProv = fb.fProv, fNama = fb.fNama;
  const dilihat = {}, baris = []; let bb = null;
  const pakai = (x, y) => { bb = bb ? [Math.min(bb[0], x), Math.min(bb[1], y), Math.max(bb[2], x), Math.max(bb[3], y)] : [x, y, x, y]; };
  for (const g of kelompokkan(items)) {
    const j = await esriPost(url + '/query', {
      where: '1=1', geometry: JSON.stringify({ rings: cincinEsri(g), spatialReference: { wkid: 4326 } }), geometryType: 'esriGeometryPolygon',
      inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: '*', returnGeometry: 'true', outSR: '4326', maxAllowableOffset: '0.005', geometryPrecision: '4'
    });
    (j.features || []).forEach(ft => {
      const at = ft.attributes || {}, kode = at[fKode];
      if (kode == null) return;
      ((ft.geometry && ft.geometry.rings) || []).forEach(r => r.forEach(c => pakai(c[0], c[1])));
      if (dilihat[kode]) return; dilihat[kode] = 1;
      baris.push({ nama: at[fNama], provinsi: fProv ? at[fProv] : '-', kode: kode });
    });
  }
  if (bb && !(Math.abs(bb[0]) <= 180 && Math.abs(bb[2]) <= 180 && Math.abs(bb[1]) <= 90 && Math.abs(bb[3]) <= 90)) bb = null;
  return { baris: baris, kode: baris.map(b => b.kode), bbox: bb };
}

/* ----- deforestasi (periode terbaru) dan analisis titik ----- */
const tipHtml = (label, warna, ha) => esc('<div><b>' + esc(label) + '</b></div><div><i class="sw" style="background:' + warna + '"></i>' + nf(ha, 2) + ' ha</div>');
function deforLayer() { const it = KONFIGURASI_LAYER.find(m => m.id === 'deforestasi').item.slice(-1)[0]; return { url: it.url.replace(/\/export$/, '/0'), label: it.label }; }
async function cekDeforPoligon(items) {
  const L0 = deforLayer(), ids = {};
  for (const g of kelompokkan(items)) {
    const j = await esriPost(L0.url + '/query', { where: '1=1', geometry: JSON.stringify({ rings: cincinEsri(g), spatialReference: { wkid: 4326 } }), geometryType: 'esriGeometryPolygon', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', returnIdsOnly: 'true' });
    (j.objectIds || []).forEach(i => { ids[i] = 1; });
  }
  return { n: Object.keys(ids).length, label: L0.label };
}
async function cekDeforTitik(p) {
  const j = await esriPost(deforLayer().url + '/query', { where: '1=1', geometry: p.lng + ',' + p.lat, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', returnCountOnly: 'true' });
  return (j.count || 0) > 0;
}
async function cekKab(p) {
  const fb = await fieldBatas();
  const j = await esriPost(ANALISIS_CFG.batas + '/query', { where: '1=1', geometry: p.lng + ',' + p.lat, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: '*', returnGeometry: 'false' });
  const at = ((j.features || [])[0] || {}).attributes;
  return at ? { nama: at[fb.fNama], provinsi: fb.fProv ? at[fb.fProv] : '-', kode: at[fb.fKode] } : null;
}
async function kelasPadaTitik(pts, tahun) {   // kelas penutupan lahan pada tiap titik; layer tiap kelas diperiksa dengan filter spasial
  const kelas = KELAS.filter(k => k.url), layer = k => k.url.replace(/\/export$/, '/0'), kd = k => (k.url.match(/pl_(\d+)/) || [])[1];
  const q = async (k, geom, tipe) => (await esriPost(layer(k) + '/query', { where: 'tahun = ' + Number(tahun) + ' AND tutupan_id = ' + kd(k), geometry: geom, geometryType: tipe, inSR: '4326', spatialRel: 'esriSpatialRelIntersects', returnCountOnly: 'true' })).count || 0;
  let calon = kelas;
  if (pts.length > 1) {   // saring dulu kelas yang punya data di sekitar titik-titik tersebut
    const mp = JSON.stringify({ points: pts.map(p => [p.lng, p.lat]), spatialReference: { wkid: 4326 } });
    const ada = await paralel(kelas, 5, async k => (await q(k, mp, 'esriGeometryMultipoint')) > 0);
    calon = kelas.filter((k, i) => ada[i]);
  }
  return paralel(pts, 3, async p => {
    const flag = await paralel(calon, 6, k => q(k, p.lng + ',' + p.lat, 'esriGeometryPoint').then(n => n > 0));
    return calon[flag.findIndex(Boolean)] || null;
  });
}

/* ----- API statistik situs asli: get-statistik-rekalkulasi (tanpa menghitung jutaan poligon) ----- */
const SIM_API = 'https://simontana.kehutanan.go.id/admin/api/frontend/';
const ID_HUTAN = [24, 25, 27, 28, 26, 29, 7];   // id kelas hutan seperti pada permintaan situs asli
const nrmN = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIAS_KELAS = { semakbelukar: 'sb', semakbelukarrawa: 'sr', savana: 'sv', savanapadangrumput: 'sv', tanahterbuka: 'lt', lahanterbuka: 'lt', hutantanamanindustrihti: 'ht', hutantanamanindustri: 'ht', pertanianlahankeringbercampurdgnsemak: 'plc', pertanianlahankeringbercampursemak: 'plc', pertanianlahankeringcampur: 'plc' };
function cocokKelas(nama) {
  const n = nrmN(nama); if (!n) return null;
  return KELAS.find(k => k.id === ALIAS_KELAS[n]) || KELAS.find(k => nrmN(k.label) === n) || null;
}
const lsBaca = (k, ttl) => { try { const c = JSON.parse(localStorage.getItem(k)); return c && Date.now() - c.t < ttl ? c.v : null; } catch (e) { return null; } };
const lsTulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v })); } catch (e) {} };
const apiP = (fn, args) => new Promise(ok => api(fn, args, ok));
let viaProksi = (() => { try { return localStorage.getItem('sim_proksi') === '1'; } catch (e) { return false; } })();
const setProksi = () => { viaProksi = true; try { localStorage.setItem('sim_proksi', '1'); } catch (e) {} };

async function simDirect(jalur, params, metode) {   // gagal CORS = TypeError
  const q = new URLSearchParams(params).toString();
  const r = await fetch(SIM_API + jalur + (metode === 'GET' ? '?' + q : ''), metode === 'GET' ? {} : { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: q });
  return r.json();
}
const sesiHabisJ = j => !!j && j.status === false && /sesi|login/i.test(String(j.message || j.pesan || ''));
async function simParam(kel) {
  if (!viaProksi) { try { const j = await simDirect('param', { kel: kel, lang: 'id' }, 'GET'); if (!sesiHabisJ(j)) return j; setProksi(); } catch (e) { if (e && e.name === 'TypeError') setProksi(); } }
  const r = await apiP('paramSimontana', [SESI.token, kel]);
  if (!r || !r.success) throw Object.assign(new Error((r && r.message) || 'Parameter Simontana tidak dapat diambil.'), { sesi: /^SESI_SIMONTANA/.test((r && r.message) || ''), izin: /^IZIN_URLFETCH/.test((r && r.message) || ''), ditolak: /^SIMONTANA_DITOLAK/.test((r && r.message) || '') });
  return r.data;
}
async function daftarTahun() {
  const c = lsBaca('sim_tahun', 7 * 864e5); if (c) return c;
  let th = [];
  try { th = Array.from(new Set((JSON.stringify(await simParam('tahun')).match(/\b(?:19|20)\d{2}\b/g) || []).map(Number))).filter(t => t >= 1980 && t <= 2100).sort((x, y) => x - y); } catch (e) {}
  const dari = th.length >= 2;
  if (!dari) th = [1990, 1996, 2000, 2003, 2006, 2009].concat(Array.from({ length: 15 }, (_, i) => 2011 + i));   // cadangan bila daftar tahun tak terbaca
  if (dari) lsTulis('sim_tahun', th);
  return th;
}
async function idKelasApi() {
  const c = lsBaca('sim_idkelas', 30 * 864e5); if (c) return c;
  const ids = ID_HUTAN.slice(); let ok = false;
  try {
    const telusur = o => {
      if (Array.isArray(o)) o.forEach(telusur);
      else if (o && typeof o === 'object') {
        const id = Number(o.id), nama = [o.nama, o.name, o.tutupan, o.label, o.text, o.nama_tutupan].find(x => typeof x === 'string');
        if (o.id != null && o.id !== '' && isFinite(id) && nama && cocokKelas(nama) && !ids.includes(id)) ids.push(id);
        Object.keys(o).forEach(k => { if (o[k] && typeof o[k] === 'object') telusur(o[k]); });
      }
    };
    telusur(await simParam('tutupan')); ok = true;
  } catch (e) {}
  if (ok && ids.length > ID_HUTAN.length) lsTulis('sim_idkelas', ids);
  return ids;
}
async function rekalMentah(kota, tahunList, ids) {   // balasan mentah per tahun: dari cache perangkat, langsung ke Simontana, atau lewat proksi GAS
  const hasil = {}, idStr = ids.join(','), kunci = t => 'sim_rk2_' + kota + '_' + t + '_' + ids.join('.'), perlu = [];
  tahunList.forEach(t => { const c = lsBaca(kunci(t), 7 * 864e5); if (c && c.status !== false) hasil[t] = c; else perlu.push(t); });
  const dapat = {};
  if (perlu.length && !viaProksi) {
    const antre = perlu.slice();
    const kerja = async () => {
      while (antre.length) {
        const t = antre.shift(), j = await simDirect('get-statistik-rekalkulasi', { kelas_tutupan_lahan: idStr, tahun: t, kota_id: kota, revisi: 0, lang: 'id' }, 'POST');
        if (sesiHabisJ(j)) { antre.length = 0; setProksi(); Object.keys(dapat).forEach(k => { delete dapat[k]; }); return; }   // butuh sesi login: pakai proksi GAS
        dapat[t] = j;
      }
    };
    try { await Promise.all([kerja(), kerja(), kerja(), kerja()]); } catch (e) { if (e && e.name === 'TypeError') setProksi(); }
  }
  const sisa = perlu.filter(t => !dapat[t]);
  if (sisa.length) {
    const r = await apiP('statistikSimontana', [SESI.token, kota, sisa, idStr]);
    if (!r || !r.success) throw Object.assign(new Error((r && r.message) || 'Statistik Simontana tidak dapat diambil.'), { sesi: /^SESI_SIMONTANA/.test((r && r.message) || ''), izin: /^IZIN_URLFETCH/.test((r && r.message) || ''), ditolak: /^SIMONTANA_DITOLAK/.test((r && r.message) || '') });
    Object.assign(dapat, r.data);
  }
  perlu.forEach(t => { if (dapat[t]) { if (dapat[t].status !== false) lsTulis(kunci(t), dapat[t]); hasil[t] = dapat[t]; } });
  return hasil;
}
function parseRekal(j) {
  const kelas = {}; let prop = 0;
  const ringkas = !j ? 'tanpa balasan' : 'status=' + j.status + ', legend=' + (((j.info && j.info.legend) || []).length) + ', data=' + ((j.data || []).length) + (j.message ? ', pesan=' + String(j.message).slice(0, 60) : '');
  if (!j || j.status === false) return { prop: 0, kelas: kelas, ringkas: ringkas };
  ((j.info && j.info.legend) || []).forEach(l => { const k = cocokKelas(l.tutupan), v = Number(l.value); if (k && isFinite(v)) kelas[k.id] = (kelas[k.id] || 0) + v; });
  (j.data || []).forEach(d => { if (Number(d.luas_prop) > prop) prop = Number(d.luas_prop); });
  return { prop: prop, kelas: kelas, ringkas: ringkas };
}
async function dataTahun(kab, tahunList, ids) {   // gabungan seluruh kabupaten/kota yang beririsan
  const hasil = {}; tahunList.forEach(t => { hasil[t] = { prop: 0, kelas: {}, ringkas: '' }; });
  // id kelas hutan (terbukti pada situs asli) dipisah dari id lain, agar id yang bermasalah tidak merusak hasil hutan
  const lain = ids.filter(i => !ID_HUTAN.includes(i)), grup = lain.length ? [ID_HUTAN, lain] : [ID_HUTAN];
  for (const b of kab.baris) {
    const prop = {}; tahunList.forEach(t => { prop[t] = 0; });
    for (const g of grup) {
      let mentah; try { mentah = await rekalMentah(b.kode, tahunList, g); } catch (e) { if (g === ID_HUTAN) throw e; continue; }
      tahunList.forEach(t => { const p = parseRekal(mentah[t]); prop[t] = Math.max(prop[t], p.prop); hasil[t].ringkas = p.ringkas; Object.keys(p.kelas).forEach(id => { hasil[t].kelas[id] = (hasil[t].kelas[id] || 0) + p.kelas[id]; }); });
    }
    tahunList.forEach(t => { hasil[t].prop += prop[t]; });
  }
  return hasil;
}
async function dataApi(kab) {   // hanya tahun terbaru dimuat di awal agar hasil cepat tampil; tahun lain dimuat saat dibutuhkan
  const [tahun, ids] = await Promise.all([daftarTahun(), idKelasApi()]), terbaru = tahun[tahun.length - 1];
  const thn = await dataTahun(kab, [terbaru], ids);
  if (!thn[terbaru].prop && !Object.keys(thn[terbaru].kelas).length) throw new Error('API tidak mengembalikan data untuk tahun ' + terbaru + ' (' + thn[terbaru].ringkas + ')');
  return { sumber: 'api', tahun: tahun, thn: thn, ids: ids, kab: kab, lengkap: false };
}
async function dataArcGIS(kab) {   // cadangan bila API Simontana tak dapat dijangkau
  const nz = normalisasi(await ambilStatistik(kab)), thn = {};
  nz.tahun.forEach(t => { const kelas = {}; let jml = 0; KELAS.forEach(k => { const v = (nz.seri[k.id] || {})[t] || 0; if (v > 0) { kelas[k.id] = v; jml += v; } }); thn[t] = { prop: jml, kelas: kelas }; });
  return { sumber: 'arcgis', tahun: nz.tahun, thn: thn, lengkap: true, kab: kab };
}
async function pastikanTahun(list, onProg) {
  const d = ANA.data, perlu = list.filter(t => !d.thn[t]);
  if (!perlu.length || d.sumber !== 'api') return;
  for (let i = 0; i < perlu.length; i += 6) {
    Object.assign(d.thn, await dataTahun(d.kab, perlu.slice(i, i + 6), d.ids));
    if (onProg) onProg(Math.min(i + 6, perlu.length), perlu.length);
  }
}

const aProgres = (n, m) => { const e = $('#aProg'); if (e) e.textContent = 'Menghitung statistik penutupan lahan\u2026 (' + n + '/' + m + ' kelas)'; };

async function ambilStatistik(kab) {
  const kelas = KELAS.filter(k => k.url), layer = k => k.url.replace(/\/export$/, '/0'), kd = k => (k.url.match(/pl_(\d+)/) || [])[1];
  const f = await esriFields(layer(kelas[0])), nm = f.map(x => x.name);
  // Layer penutupan lahan: kota_id, kota_nama, prov_nama, tahun, tutupan_id, luas
  const fTahun = cari(nm, /^(tahun|year|thn)$/i), fKode = cari(nm, /^kota_id$/i) || cari(nm, RE_KODE), fNama = cari(nm, /^kota_nama$/i), fProv = cari(nm, /^prov_nama$/i), fTut = cari(nm, /^tutupan_id$/i), fRev = cari(nm, /^rev$/i);
  const kandidat = f.filter(x => /luas|area|hektar|hectare/i.test(x.name) && !/shape/i.test(x.name));
  let luas = null;
  [/^(luas_?ha|luasha|luas_?hektar|hektar|hectares?)$/i, /^luas$/i, /^luas/i].some(re => (luas = kandidat.find(x => re.test(x.name))));
  const fLuas = luas && luas.name;
  if (!fTahun || !fLuas || !fKode) throw new Error('Statistik per kabupaten tidak ditemukan pada layer penutupan lahan. Field yang tersedia: ' + nm.join(', ') + '. Detail layer: ' + layer(kelas[0]) + '?f=pjson');
  const tipe = (f.find(x => x.name === fKode) || {}).type || '', q = v => /String/.test(tipe) ? "'" + String(v).replace(/'/g, "''") + "'" : Number(v);
  // Filter jangkauan (bbox) kabupaten memakai indeks spasial layer, sehingga query jauh lebih ringan
  const ruang = kab.bbox ? { geometry: kab.bbox.join(','), geometryType: 'esriGeometryEnvelope', inSR: '4326', spatialRel: 'esriSpatialRelEnvelopeIntersects' } : {};
  const probe = ['2002', '2012', '2007', '2010'].map(c => kelas.find(k => kd(k) === c)).filter(Boolean);
  const sq = s => String(s == null ? '' : s).toUpperCase().replace(/'/g, "''");
  const nrm = s => String(s || '').toUpperCase().replace(/^(KABUPATEN|KAB\.?|KOTA)\s+/, '').trim();

  // Petakan kabupaten/kota dari layer batas ke nilai kolom kode pada layer statistik (kode sama; bila tidak, cocokkan lewat nama)
  async function petakan(b) {
    for (const k of probe) {
      const j = await esriPost(layer(k) + '/query', Object.assign({ where: fKode + ' = ' + q(b.kode), returnCountOnly: 'true' }, ruang));
      if ((j.count || 0) > 0) return q(b.kode);
    }
    if (!fNama) throw new Error('Kode ' + b.kode + ' tidak ditemukan pada layer statistik, dan layer tidak memiliki nama kabupaten untuk pencocokan.');
    const cand = {};
    for (const k of probe) {
      const j = await esriPost(layer(k) + '/query', Object.assign({ where: 'UPPER(' + fNama + ") LIKE '%" + sq(nrm(b.nama)) + "%'", outFields: [fKode, fNama].concat(fProv ? [fProv] : []).join(','), returnDistinctValues: 'true', returnGeometry: 'false' }, ruang));
      (j.features || []).forEach(ft => { const at = ft.attributes || {}; cand[at[fKode]] = at; });
      if (Object.keys(cand).length) break;
    }
    let c = Object.keys(cand).map(id => cand[id]);
    if (fProv && b.provinsi) { const p = c.filter(at => nrm(at[fProv]) === nrm(b.provinsi)); if (p.length) c = p; }
    const tepat = c.filter(at => String(at[fNama]).toUpperCase() === String(b.nama).toUpperCase()), mirip = c.filter(at => nrm(at[fNama]) === nrm(b.nama));
    const pilih = tepat.length === 1 ? tepat : c.length === 1 ? c : mirip.length === 1 ? mirip : [];
    if (pilih.length !== 1) throw new Error('Kabupaten/kota ' + b.nama + ' tidak dapat dicocokkan dengan data statistik (' + c.length + ' kandidat).');
    return q(pilih[0][fKode]);
  }
  const nilai = []; for (const b of kab.baris) nilai.push(await petakan(b));

  const kunci = 'sim_an2_' + nilai.join('|');   // hasil disimpan 7 hari agar server peta tidak dibebani berulang
  try { const c = JSON.parse(localStorage.getItem(kunci)); if (c && c.seri && Date.now() - c.t < 6048e5) return { seri: c.seri }; } catch (e) {}

  const seri = {}, antre = kelas.slice(); let selesai = 0;
  const kerja = async () => {   // paling banyak 3 permintaan statistik sekaligus
    while (antre.length) {
      const k = antre.shift(), kode = kd(k);
      const j = await esriPost(layer(k) + '/query', Object.assign({
        where: fKode + ' IN (' + nilai.join(',') + ')' + (fTut && kode ? ' AND ' + fTut + ' = ' + kode : '') + (fRev ? ' AND ' + fRev + ' = 0' : ''),
        outStatistics: JSON.stringify([{ statisticType: 'sum', onStatisticField: fLuas, outStatisticFieldName: 'ha' }]),
        groupByFieldsForStatistics: fTahun, returnGeometry: 'false'
      }, ruang));
      seri[k.id] = {};
      (j.features || []).forEach(ft => { const at = ft.attributes || {}, ha = Number(at.ha); if (at[fTahun] != null && isFinite(ha)) seri[k.id][at[fTahun]] = (seri[k.id][at[fTahun]] || 0) + ha; });
      aProgres(++selesai, kelas.length);
    }
  };
  aProgres(0, kelas.length);
  await Promise.all([kerja(), kerja(), kerja()]);
  // satuan: ha. Bila nama/alias menyebut m2, atau total satu kabupaten tak masuk akal (> 50 juta), nilai dianggap m2 dan diubah ke ha.
  const m2 = /m2|m\u00b2|meter/i.test(fLuas + ' ' + (luas.alias || '')), tot = {};
  KELAS.forEach(k => Object.keys(seri[k.id] || {}).forEach(t => { tot[t] = (tot[t] || 0) + seri[k.id][t]; }));
  if (m2 || Math.max.apply(null, Object.keys(tot).map(t => tot[t]).concat([0])) > 5e7) KELAS.forEach(k => Object.keys(seri[k.id] || {}).forEach(t => { seri[k.id][t] /= 1e4; }));
  try { localStorage.setItem(kunci, JSON.stringify({ t: Date.now(), seri: seri })); } catch (e) {}
  return { seri: seri };
}

function normalisasi(d) {
  const th = {};
  KELAS.forEach(k => Object.keys(d.seri[k.id] || {}).forEach(t => { if (d.seri[k.id][t] > 0) th[t] = 1; }));
  const tahun = Object.keys(th).map(Number).sort((a, b) => a - b);
  if (!tahun.length) throw new Error('Tidak ada data penutupan lahan untuk kabupaten/kota tersebut.');
  return { tahun: tahun, seri: d.seri };
}

/* ----- grafik SVG ----- */
function grafikBatang(rows) {
  const W = 456, L = 150, R = 16, T = 8, B = 28, H = 28, n = rows.length, plotH = n * H;
  const tk = ticks(Math.max.apply(null, rows.map(r => r.ha)), 6), maks = tk[tk.length - 1], px = v => L + (W - L - R) * v / maks;
  let s = '<svg class="agraf" viewBox="0 0 ' + W + ' ' + (T + plotH + B) + '" width="' + W + '" height="' + (T + plotH + B) + '" role="img">';
  tk.forEach(v => { s += '<line x1="' + px(v) + '" x2="' + px(v) + '" y1="' + T + '" y2="' + (T + plotH) + '" stroke="#e3e8e5"/><text x="' + px(v) + '" y="' + (T + plotH + 14) + '" font-size="9" text-anchor="middle" fill="#5f6f66">' + fmtTick(v) + '</text>'; });
  rows.forEach((r, i) => {
    const y = T + i * H;
    s += '<text x="' + (L - 6) + '" y="' + (y + H / 2 + 3) + '" font-size="10" text-anchor="end" fill="#1d2a23">' + esc(r.label) + '</text>' +
         '<rect x="' + L + '" y="' + (y + 6) + '" width="' + Math.max(1, px(r.ha) - L) + '" height="' + (H - 12) + '" fill="' + r.warna + '" data-tip="' + tipHtml(r.label, r.warnaD, r.ha) + '"></rect>';
  });
  return s + '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (T + plotH) + '" stroke="#9aa59f"/></svg>';
}

function grafikSerial(tahun, kelas, seri) {
  const W = 456, H = 300, ML = 48, MT = 10, MB = 54, LX = 304, pw = LX - ML - 8, ph = H - MT - MB, n = tahun.length;
  const adaData = kelas.filter(k => tahun.some(t => (seri[k.id] || {})[t] > 0));
  const total = t => adaData.reduce((a, k) => a + ((seri[k.id] || {})[t] || 0), 0) / 1000;   // ribu hektar
  const tk = ticks(Math.max.apply(null, tahun.map(total).concat([1])), 5), maks = tk[tk.length - 1], py = v => MT + ph - ph * v / maks;
  let s = '<svg class="agraf" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img">';
  tk.forEach(v => { s += '<line x1="' + ML + '" x2="' + (ML + pw) + '" y1="' + py(v) + '" y2="' + py(v) + '" stroke="#e3e8e5"/><text x="' + (ML - 5) + '" y="' + (py(v) + 3) + '" font-size="9" text-anchor="end" fill="#5f6f66">' + nf(v, 0) + '</text>'; });
  s += '<text transform="translate(11 ' + (MT + ph / 2) + ') rotate(-90)" font-size="10" text-anchor="middle" fill="#1d2a23">Luas (ribu hektar)</text>';
  const bw = pw / n;
  tahun.forEach((t, i) => {
    let akum = 0; const x = ML + i * bw;
    adaData.forEach(k => {
      const v = ((seri[k.id] || {})[t] || 0) / 1000; if (!v) return;
      s += '<rect x="' + (x + bw * 0.1) + '" y="' + py(akum + v) + '" width="' + (bw * 0.8) + '" height="' + Math.max(0.5, py(akum) - py(akum + v)) + '" fill="' + warnaGraf(k) + '" data-tip="' + tipHtml(t + ' \u00b7 ' + k.label, warnaGraf(k), v * 1000) + '"></rect>'; akum += v;
    });
    const lx = x + bw / 2, ly = MT + ph + 8;
    s += '<text transform="translate(' + (lx + 3) + ' ' + ly + ') rotate(-45)" font-size="9" text-anchor="end" fill="#5f6f66">' + t + '</text>';
  });
  s += '<text x="' + (ML + pw / 2) + '" y="' + (H - 4) + '" font-size="10" text-anchor="middle" fill="#1d2a23">Tahun</text>';
  adaData.forEach((k, i) => { const y = MT + 8 + i * 15; s += '<rect x="' + LX + '" y="' + (y - 8) + '" width="10" height="10" fill="' + warnaGraf(k) + '" stroke="#0003" stroke-width=".5"/><text x="' + (LX + 15) + '" y="' + y + '" font-size="9" fill="#1d2a23">' + esc(k.label) + '</text>'; });
  return s + '</svg>';
}

/* ----- tampilan panel ----- */
const ringkasKelas = sel => 'Kelas penutupan lahan: ' + sel.size + ' dari ' + KELAS.length + ' kelas';
const selAktif = () => ANA.tab === 'rek' ? ANA.selRek : ANA.selSer;
const warnaDaftar = k => k.pola ? '#000000' : k.warna;
const swatch = k => '<span class="sw" style="background:' + warnaDaftar(k) + '"></span>';
const fmtSel = v => v >= 1e6 ? nf(v / 1e6, 2) + ' jt ha' : nf(v, 0) + ' ha';

function tabelKab() {
  if (!ANA.kab || !ANA.kab.length) return '';
  return '<div class="ah3">Kabupaten/kota yang beririsan (' + ANA.kab.length + ')</div><div class="atab"><table><tr><th>Kabupaten/Kota</th><th>Provinsi</th><th>Kode</th></tr>' +
    ANA.kab.map(r => '<tr><td>' + esc(r.nama) + '</td><td>' + esc(r.provinsi) + '</td><td>' + esc(r.kode) + '</td></tr>').join('') + '</table></div>';
}

function aDeforUI() {
  const el = $('#aDefor'); if (!el) return; const d = ANA.defor;
  el.innerHTML = !d ? '<div class="adef"><i class="spin"></i> Memeriksa deforestasi\u2026</div>' :
    '<div class="adef">' + esc(d.label) + ': ' + (d.n === null ? 'data tidak dapat diperiksa saat ini.' : d.n === 0 ? 'tidak ada area deforestasi yang beririsan dengan poligon Anda.' : d.n + ' area deforestasi beririsan dengan poligon Anda.') + '</div>';
}
function aKodeUI() {
  const el = $('#aKode'); if (!el) return;
  const jenis = ANA.mode === 'titik' ? 'titik' : 'poligon';
  if (ANA.kodeErr) { el.innerHTML = '<div class="anote aerr">' + esc(ANA.kodeErr) + '</div>'; return; }
  if (!ANA.kode) { el.innerHTML = '<div class="adef"><i class="spin"></i> Menyimpan hasil\u2026</div>'; return; }
  el.innerHTML = '<div class="akode"><div class="akl">Kode verifikasi hasil ' + jenis + '</div><div class="akr"><code>' + esc(ANA.kode) + '</code><button class="apil" data-salin="' + esc(ANA.kode) + '" type="button">Salin</button></div>' +
    '<p>Hasil ini tersimpan di <a href="#riwayat" data-aksi="riwayat">riwayat analisis</a> Anda. Siapa pun yang memegang kode ini dapat <a href="#riwayat" data-aksi="verif">membuka hasilnya</a> lewat kolom kode verifikasi di halaman Riwayat, termasuk nama Anda, nama berkas, dan lokasi yang dianalisis.</p></div>';
}
function aSisaUI() { const el = $('#aSisa'); if (el) el.textContent = ANA.sisa == null ? '' : 'Sisa jatah analisis Anda untuk satu jam ini: ' + ANA.sisa + '.'; }

function renderAnalisis() {
  $('#panelAnalisis').classList.add('lebar');
  let h = '<div class="afile"><div><div class="afn">' + esc(ANA.nama) + '</div><div class="afs">' + ANA.n + ' poligon \u00b7 ' + ANA.titikSudut + ' titik sudut</div></div><button class="apil" id="aHapus" type="button">Hapus</button></div>';
  h += '<div id="aDefor"></div><div id="aKode"></div>';
  if (!ANA.kab && !ANA.err) h += '<div class="aproses"><i class="spin"></i>Mencari kabupaten/kota yang beririsan\u2026</div>';
  h += tabelKab();
  if (ANA.catatan) h += '<div class="anote">' + esc(ANA.catatan) + '</div>';
  if (ANA.err) h += '<div class="anote aerr">' + esc(ANA.err) + '</div>';
  else if (ANA.kab && !ANA.data) h += '<div class="aproses"><i class="spin"></i><span id="aProg">Menghitung statistik penutupan lahan\u2026</span></div>';
  if (ANA.data) h += '<div class="anote">Grafik di bawah mencakup seluruh wilayah kabupaten/kota di atas, bukan hanya bagian yang terkena poligon Anda.</div>' +
    '<div class="atabs"><button type="button" data-tab="rek" class="' + (ANA.tab === 'rek' ? 'on' : '') + '">Rekalkulasi</button><button type="button" data-tab="ser" class="' + (ANA.tab === 'ser' ? 'on' : '') + '">Serial</button></div><div id="aIsi"></div>';
  aTampil(h); aDeforUI(); aKodeUI();
  if (ANA.data) aIsi();
}

function kartuTitik(r, i) {
  const k = r.kelas ? KELAS.find(x => x.id === r.kelas) : null;
  return '<div class="atitik"><div class="atk"><span class="ano">' + (i + 1) + '</span><span class="akoor2">' + r.lat.toFixed(5) + ', ' + r.lng.toFixed(5) + '</span></div>' +
    '<div class="atl">Titik Anda berada di <b>' + (r.kab ? esc(r.kab.nama) + ', ' + esc(r.kab.provinsi) : 'luar batas kabupaten/kota') + '</b>.</div>' +
    '<div class="atr"><span>Penutupan lahan ' + ANA.tahunTitik + '</span><span>' + (r.kelas === null ? 'Tidak dapat diperiksa.' : k ? '<i class="sw" style="background:' + warnaDaftar(k) + '"></i>' + esc(k.label) : 'Tidak ada data.') + '</span></div>' +
    '<div class="atr"><span>' + esc(ANA.deforLabel) + '</span><span>' + (r.defor === null ? 'Tidak dapat diperiksa.' : r.defor ? 'Berada di area deforestasi.' : 'Tidak berada di area deforestasi.') + '</span></div></div>';
}
function renderTitik() {
  $('#panelAnalisis').classList.add('lebar');
  let h = '<div class="afile"><div><div class="afn">' + esc(ANA.nama) + '</div><div class="afs">' + ANA.n + ' titik</div></div><button class="apil" id="aHapus" type="button">Hapus</button></div>';
  h += '<div class="ah3">Hasil titik (' + ANA.n + ')</div>';
  if (ANA.err) h += '<div class="anote aerr">' + esc(ANA.err) + '</div>';
  else h += ANA.titik ? ANA.titik.map(kartuTitik).join('') : '<div class="aproses"><i class="spin"></i>Memeriksa titik\u2026</div>';
  h += '<div id="aKode"></div><div id="aSisa" class="asisa"></div>';
  aTampil(h); if (ANA.titik) aKodeUI(); aSisaUI();
}

function aIsi() {
  const el = $('#aIsi'); if (!el) return;
  const sel = selAktif();
  let h = '';
  if (ANA.tab === 'rek') h += '<label class="alabel" for="aTahun">Tahun</label><select id="aTahun" class="asel">' + ANA.data.tahun.slice().reverse().map(t => '<option' + (String(t) === String(ANA.tahun) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
  const kolom = g => '<div><div class="akh">' + g + '</div>' + KELAS.filter(k => k.grup === g).map(k => '<label class="ck"><input type="checkbox" data-k="' + k.id + '"' + (sel.has(k.id) ? ' checked' : '') + '>' + swatch(k) + esc(k.label) + '</label>').join('') + '</div>';
  h += '<details class="adet"><summary id="aKelasSum">' + ringkasKelas(sel) + '</summary><div class="akelas"><div class="abtns akbtn"><button class="apil" data-pilih="all" type="button">Semua</button><button class="apil" data-pilih="hutan" type="button">Hutan</button><button class="apil" data-pilih="none" type="button">Kosongkan</button></div><div class="akcols">' + kolom('HUTAN') + kolom('LAINNYA') + '</div></div></details><div id="aHasil"></div>';
  el.innerHTML = h; aHasil();
}

function aMuat(el, teks) { el.innerHTML = '<div class="aproses"><i class="spin"></i><span id="aProg2">' + teks + '</span></div>'; }
const aGalat = e => { const x = $('#aHasil'); if (x) x.innerHTML = '<div class="anote aerr">' + esc(e.message || 'Gagal memuat data.') + '</div>'; };

function aHasil() {
  const el = $('#aHasil'); if (!el) return;
  const d = ANA.data, sel = selAktif(); let h = '';
  if (ANA.tab === 'rek') {
    const t0 = ANA.tahun, dt = d.thn[t0];
    if (!dt) { aMuat(el, 'Memuat data tahun ' + t0 + '\u2026'); pastikanTahun([t0]).then(() => { if (ANA.tab === 'rek' && ANA.tahun === t0) aHasil(); }).catch(aGalat); return; }
    const nilai = k => dt.kelas[k.id] || 0;
    const jumlah = KELAS.reduce((s, k) => s + nilai(k), 0), total = dt.prop > 0 ? dt.prop : jumlah;
    const terpilih = KELAS.filter(k => sel.has(k.id)).reduce((s, k) => s + nilai(k), 0);
    const rows = KELAS.filter(k => sel.has(k.id) && nilai(k) > 0).map(k => ({ label: k.label, warna: warnaGraf(k), warnaD: warnaDaftar(k), ha: nilai(k) })).sort((x, y) => y.ha - x.ha);
    h += '<div class="akpi"><div><span>Total luas wilayah</span><b>' + fmtJt(total) + '</b></div><div><span>Luas kelas terpilih</span><b>' + fmtJt(terpilih) + '</b></div><div><span>Porsi kelas terpilih</span><b>' + fmtPct(total ? terpilih / total * 100 : 0, 1) + '</b></div></div>';
    h += rows.length ? grafikBatang(rows) : '<div class="aproses">Tidak ada data untuk kelas dan tahun yang dipilih.</div>';
    h += '<details class="adet" data-tb="rek"' + (ANA.tb.rek ? ' open' : '') + '><summary>Lihat tabel</summary><div class="ubox"><table class="ut"><tr><th>Kelas</th><th class="kn">Luas</th><th class="kn">% wilayah</th></tr>' +
      rows.map(r => '<tr><td><span class="sw" style="background:' + r.warnaD + '"></span>' + esc(r.label) + '</td><td class="kn">' + nf(r.ha, 2) + ' ha</td><td class="kn">' + fmtPct(total ? r.ha / total * 100 : 0, 2) + '</td></tr>').join('') + '</table></div></details>';
  } else {
    if (!d.lengkap) {
      aMuat(el, 'Memuat data semua tahun\u2026');
      pastikanTahun(d.tahun, (n, m) => { const e = $('#aProg2'); if (e) e.textContent = 'Memuat data semua tahun\u2026 (' + n + '/' + m + ')'; })
        .then(() => { d.lengkap = true; if (ANA.tab === 'ser') aHasil(); }).catch(aGalat);
      return;
    }
    const seri = {}; KELAS.forEach(k => { seri[k.id] = {}; d.tahun.forEach(t => { const dt = d.thn[t]; if (dt && dt.kelas[k.id] > 0) seri[k.id][t] = dt.kelas[k.id]; }); });
    const tahun = d.tahun.filter(t => KELAS.some(k => seri[k.id][t] > 0));
    const kl = KELAS.filter(k => sel.has(k.id) && tahun.some(t => seri[k.id][t] > 0));
    h += kl.length ? grafikSerial(tahun, kl, seri) : '<div class="aproses">Pilih minimal satu kelas yang memiliki data.</div>';
    h += '<details class="adet" data-tb="ser"' + (ANA.tb.ser ? ' open' : '') + '><summary>Lihat tabel</summary><div class="ubox"><table class="ut"><tr><th>Kelas</th>' + tahun.map(t => '<th class="kn">' + t + '</th>').join('') + '</tr>' +
      kl.map(k => '<tr><td>' + swatch(k) + esc(k.label) + '</td>' + tahun.map(t => '<td class="kn">' + fmtSel(seri[k.id][t] || 0) + '</td>').join('') + '</tr>').join('') + '</table></div></details>';
  }
  el.innerHTML = h;
}

function aAwal() {
  $('#panelAnalisis').classList.remove('lebar');
  aTampil('<div class="adrop" id="aDrop" tabindex="0"><b>Pilih atau tarik berkas ke sini</b>' +
    '<p>Shapefile (.zip berisi .shp, .shx, .dbf, .prj) atau GeoJSON \u00b7 poligon atau titik \u00b7 maks. 5 MB \u00b7 maks. 1000 poligon dan 50 titik</p>' +
    '<small>Berkas tidak diunggah ke server; dibaca di browser Anda. Hanya koordinatnya yang dikirim untuk diperiksa. Hasil analisis disimpan di riwayat Anda dan diberi kode verifikasi.</small></div><div id="aErr" class="merr"></div>' +
    '<div class="akoor"><label for="aKoor">Atau ketik koordinat satu titik (lintang, bujur)</label><div class="akrow"><input id="aKoor" type="text" placeholder="-0.1270, 99.8580" autocomplete="off"><button id="aPeriksa" type="button">Periksa titik</button></div><div id="aKoorErr" class="akerr" style="display:none"></div></div>');
  const z = $('#aDrop');
  z.onclick = () => $('#fileAnalisis').click();
  z.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#fileAnalisis').click(); } };
  z.ondragover = e => { e.preventDefault(); z.classList.add('drag'); };
  z.ondragleave = () => z.classList.remove('drag');
  z.ondrop = e => { e.preventDefault(); e.stopPropagation(); z.classList.remove('drag'); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) analisisBerkas(f); };
}

function aHapusSemua() {
  ANA.id++; Object.assign(ANA, { mode: 'poligon', data: null, kab: null, err: '', kode: '', kodeErr: '', defor: null, titik: null, sisa: null });
  if (grpAnalisis) grpAnalisis.clearLayers(); aAwal();
}

function simpanHasil(jenis, sumber, ringkasan, hasil, id) {
  api('simpanAnalisis', [SESI.token, jenis, sumber, ringkasan, hasil], r => {
    if (id !== ANA.id) return;
    if (r && r.success) { ANA.kode = r.data.kode; ANA.sisa = r.data.sisa; } else ANA.kodeErr = 'Hasil tidak dapat disimpan: ' + ((r && r.message) || 'galat tak dikenal');
    aKodeUI(); aSisaUI();
  });
}

async function jalankanAnalisis(items) {
  const id = ++ANA.id;   // hasil lama dibatalkan bila berkas lain dimuat atau dihapus
  try {
    const kab = await cariKabupaten(items); if (id !== ANA.id) return;
    ANA.kab = kab.baris; renderAnalisis();
    (async () => {   // deforestasi + penyimpanan hasil berjalan paralel dengan statistik
      try { ANA.defor = await cekDeforPoligon(items); } catch (e) { ANA.defor = { n: null, label: deforLayer().label }; }
      if (id !== ANA.id) return; aDeforUI();
      simpanHasil('Poligon', ANA.nama, ANA.defor.n === null ? 'Deforestasi tidak dapat diperiksa' : ANA.defor.n + ' area deforestasi beririsan',
        { n: ANA.n, titikSudut: ANA.titikSudut, kab: kab.baris, defor: ANA.defor, bbox: kab.bbox }, id);
    })();
    if (!kab.baris.length) { ANA.err = 'Poligon tidak beririsan dengan batas kabupaten/kota mana pun.'; renderAnalisis(); return; }
    let data;
    try { data = await dataApi(kab); }
    catch (e1) {
      try { data = await dataArcGIS(kab); ANA.catatan = e1.ditolak ? 'Statistik dihitung dari layer peta karena server Simontana menolak akses dari Apps Script.' + (SESI.peran === 'Administrator' ? ' Cek Panduan \u2192 Sesi Simontana \u2192 Uji sambungan.' : '') : e1.izin ? (SESI.peran === 'Administrator' ? 'Statistik dihitung dari layer peta karena Apps Script belum diberi izin akses eksternal. Di editor Apps Script jalankan fungsi izinkanAkses, lalu Deploy \u2192 New version.' : 'Statistik dihitung dari layer peta karena API Simontana belum aktif.') : e1.sesi ? 'Statistik dihitung dari layer peta karena sesi API Simontana belum aktif.' + (SESI.peran === 'Administrator' ? ' Atur di menu Panduan \u2192 Sesi Simontana.' : '') : 'Statistik dihitung dari layer peta karena API Simontana tidak dapat dijangkau (' + e1.message + ').'; }
      catch (e2) { throw new Error('Statistik gagal. API Simontana: ' + e1.message + ' | Layer peta: ' + e2.message); }
    }
    if (id !== ANA.id) return;
    ANA.data = data; ANA.tahun = data.tahun[data.tahun.length - 1]; renderAnalisis();
  } catch (e) { if (id === ANA.id) { ANA.err = e.message || 'Analisis gagal.'; renderAnalisis(); } }
}

/* ----- analisis titik ----- */
function parseKoordinat(t) {
  const m = String(t || '').trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: lat, lng: lng } : null;
}
function periksaKoordinat() {
  const inp = $('#aKoor'), er = $('#aKoorErr'), p = parseKoordinat(inp.value);
  if (!p) { inp.classList.add('err'); er.style.display = 'block'; er.textContent = 'Koordinat tidak dikenali. Tulis lintang lalu bujur dalam derajat desimal, mis. -0.1270, 99.8580.'; return; }
  mulaiTitik([p], 'Koordinat yang diketik');
}
function mulaiTitik(pts, sumber) {
  if (!grpAnalisis) grpAnalisis = L.featureGroup().addTo(map);
  grpAnalisis.clearLayers();
  pts.forEach((p, i) => grpAnalisis.addLayer(L.circleMarker([p.lat, p.lng], { radius: 6, color: '#ffffff', weight: 1.5, fillColor: '#d9480f', fillOpacity: 1 })
    .bindTooltip(String(i + 1), { permanent: true, direction: 'top', offset: [0, -4], className: 'ano-tip' })));
  if (pts.length === 1) map.setView([pts[0].lat, pts[0].lng], 13); else map.fitBounds(grpAnalisis.getBounds(), { padding: [40, 40] });
  Object.assign(ANA, { mode: 'titik', nama: sumber, n: pts.length, titik: null, kab: null, data: null, err: '', catatan: '', kode: '', kodeErr: '', sisa: null, defor: null });
  renderTitik();
  jalankanTitik(pts, ++ANA.id);
}
async function jalankanTitik(pts, id) {
  try {
    let tahun = 2025; try { const th = await daftarTahun(); tahun = th[th.length - 1]; } catch (e) {}
    const [kab, kls, def] = await Promise.all([
      paralel(pts, 3, p => cekKab(p).catch(() => null)),
      kelasPadaTitik(pts, tahun).catch(() => null),
      paralel(pts, 3, p => cekDeforTitik(p).catch(() => null))
    ]);
    if (id !== ANA.id) return;
    ANA.tahunTitik = tahun; ANA.deforLabel = deforLayer().label;
    ANA.titik = pts.map((p, i) => ({ lat: p.lat, lng: p.lng, kab: kab[i], kelas: kls ? (kls[i] ? kls[i].id : '') : null, defor: def[i] }));
    renderTitik();
    const t0 = ANA.titik[0], k0 = t0.kelas ? KELAS.find(k => k.id === t0.kelas) : null;
    simpanHasil('Titik', ANA.nama, pts.length === 1 ? (t0.kab ? t0.kab.nama + ', ' + t0.kab.provinsi : 'di luar batas kabupaten/kota') + (k0 ? ' \u00b7 ' + k0.label : '') : pts.length + ' titik diperiksa',
      { tahun: tahun, defor: ANA.deforLabel, titik: ANA.titik.map(t => ({ lat: t.lat, lng: t.lng, kab: t.kab, kelas: t.kelas ? ((KELAS.find(k => k.id === t.kelas) || {}).label || '') : '', defor: t.defor })) }, id);
  } catch (e) { if (id === ANA.id) { ANA.err = e.message || 'Analisis titik gagal.'; renderTitik(); } }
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
    const items = [], pts = []; let abaikan = 0;
    fc.features.forEach(ft => {
      if (!ft || !ft.geometry) return;
      simple(ft.geometry).forEach(x => {
        if (/Polygon/.test(x.type)) polys(x).forEach(p => items.push({ p: p, props: ft.properties || {} }));
        else if (x.type === 'Point') pts.push({ lng: x.coordinates[0], lat: x.coordinates[1] });
        else if (x.type === 'MultiPoint') x.coordinates.forEach(c => pts.push({ lng: c[0], lat: c[1] }));
        else abaikan++;
      });
    });
    if (!items.length && !pts.length) throw new Error('Tidak ada poligon atau titik di dalam berkas.');
    if (!items.length) {   // berkas titik
      if (pts.length > ANALISIS_MAKS_TITIK) throw new Error('Berkas memuat ' + pts.length + ' titik; maksimal ' + ANALISIS_MAKS_TITIK + '.');
      if (!pts.every(p => isFinite(p.lat) && isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180)) throw new Error('Koordinat bukan WGS84 (derajat). Untuk Shapefile sertakan berkas .prj di dalam .zip.');
      mulaiTitik(pts, nama); return;
    }
    if (items.length > ANALISIS_MAKS_POLIGON) throw new Error('Berkas memuat ' + items.length + ' poligon; maksimal ' + ANALISIS_MAKS_POLIGON + '.');
    if (!items.slice(0, 50).every(it => koordValid(it.p))) throw new Error('Koordinat bukan WGS84 (derajat). Untuk Shapefile sertakan berkas .prj di dalam .zip.');
    if (!grpAnalisis) grpAnalisis = L.featureGroup().addTo(map);
    grpAnalisis.clearLayers();
    items.forEach(it => {
      const ly = L.polygon(it.p.map(r => r.map(c => [c[1], c[0]])), { pane: 'analisis', color: '#ff0000', weight: 2, fillColor: '#ff0000', fillOpacity: 0.25 });
      try { ly.bindPopup(popupHTML({ type: 'Feature', properties: it.props, geometry: { type: 'Polygon', coordinates: it.p } }), { maxWidth: 300, maxHeight: 280 }); } catch (e) { console.error('Popup gagal:', e); }
      grpAnalisis.addLayer(ly);
    });
    map.fitBounds(grpAnalisis.getBounds(), { padding: [30, 30] });
    Object.assign(ANA, { mode: 'poligon', nama: nama, n: items.length, titikSudut: items.reduce((s, it) => s + it.p.reduce((b, r) => b + r.length, 0), 0), abaikan: abaikan + pts.length,
      tab: 'rek', tahun: null, kab: null, data: null, err: '', catatan: '', kode: '', kodeErr: '', sisa: null, defor: null, titik: null, tb: {},
      selRek: new Set(KELAS.filter(k => k.grup === 'HUTAN').map(k => k.id)), selSer: new Set(KELAS.map(k => k.id)) });
    renderAnalisis();
    jalankanAnalisis(items);   // berjalan di latar belakang; tampilan diperbarui setelah data tiba
  } catch (e) { aAwal(); aErr(e.message || 'Gagal membaca berkas.'); }
}

/* ----- halaman Riwayat ----- */
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function fmtWaktu(iso) {
  const d = new Date(iso); if (isNaN(d)) return String(iso || '');
  const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).forEach(x => { p[x.type] = x.value; });
  return Number(p.day) + ' ' + BLN[Number(p.month) - 1] + ' ' + p.year + ', ' + p.hour + '.' + p.minute + ' WIB';
}
function tampilHalaman() {
  const rw = location.hash === '#riwayat', app = $('.app'), hal = $('#halRiwayat');
  if (app) app.style.display = rw ? 'none' : '';
  if (hal) hal.style.display = rw ? 'block' : 'none';
  $('#navPeta').classList.toggle('on', !rw);
  if (rw) muatRiwayat(); else if (typeof map !== 'undefined' && map) setTimeout(() => map.invalidateSize(), 60);
}
function bukaRiwayat(fokus) {
  aPanel(false);
  if (location.hash !== '#riwayat') location.hash = '#riwayat'; else tampilHalaman();
  if (fokus) setTimeout(() => { const e = $('#rwKode'); if (e && e.focus) e.focus(); }, 60);
}
function muatRiwayat() {
  const tb = $('#rwBody'); tb.innerHTML = '<tr><td colspan="5" class="rw-muat">Memuat\u2026</td></tr>';
  api('riwayatSaya', [SESI.token], r => {
    if (!r || !r.success) { tb.innerHTML = '<tr><td colspan="5" class="rw-muat">' + esc((r && r.message) || 'Riwayat tidak dapat dimuat.') + '</td></tr>'; return; }
    tb.innerHTML = r.data.length ? r.data.map(x => '<tr><td>' + esc(fmtWaktu(x.waktu)) + '</td><td>' + esc(x.sumber) + '</td><td>' + esc(x.jenis) + '</td><td>' + esc(x.ringkasan) + '</td><td><a href="#riwayat" class="rw-kode" data-kode="' + esc(x.kode) + '">' + esc(x.kode) + '</a></td></tr>').join('') :
      '<tr><td colspan="5" class="rw-muat">Belum ada analisis.</td></tr>';
  });
}
function bukaKode(kode) {
  const er = $('#rwErr'); er.textContent = '';
  api('bukaHasil', [SESI.token, kode], r => {
    if (!r || !r.success) { er.textContent = (r && r.message) || 'Kode tidak dapat dibuka.'; return; }
    const d = r.data, h = d.hasil || {}, br = (a, b) => '<tr><td>' + a + '</td><td>' + esc(b) + '</td></tr>';
    let isi = '<h3>Hasil verifikasi</h3><div class="ubox"><table class="ut">' + br('Kode', d.kode) + br('Pengguna', d.pengguna) + br('Waktu', fmtWaktu(d.waktu)) + br('Jenis', d.jenis) + br('Sumber', d.sumber) + br('Ringkasan', d.ringkasan) + '</table></div>';
    if (h.kab && h.kab.length) isi += '<h4>Kabupaten/kota yang beririsan</h4><div class="ubox"><table class="ut"><tr><th>Kabupaten/Kota</th><th>Provinsi</th><th>Kode</th></tr>' + h.kab.map(k => '<tr><td>' + esc(k.nama) + '</td><td>' + esc(k.provinsi) + '</td><td>' + esc(k.kode) + '</td></tr>').join('') + '</table></div>';
    if (h.titik && h.titik.length) isi += '<h4>Hasil titik</h4>' + h.titik.map((t, i) => '<div class="atitik"><div class="atk"><span class="ano">' + (i + 1) + '</span><span class="akoor2">' + Number(t.lat).toFixed(5) + ', ' + Number(t.lng).toFixed(5) + '</span></div>' +
      '<div class="atl"><b>' + esc(t.kab ? t.kab.nama + ', ' + t.kab.provinsi : 'Di luar batas kabupaten/kota') + '</b></div>' +
      '<div class="atr"><span>Penutupan lahan' + (h.tahun ? ' ' + esc(h.tahun) : '') + '</span><span>' + esc(t.kelas || '-') + '</span></div>' +
      '<div class="atr"><span>' + esc(h.defor || 'Deforestasi') + '</span><span>' + (t.defor === null ? 'Tidak dapat diperiksa.' : t.defor ? 'Berada di area deforestasi.' : 'Tidak berada di area deforestasi.') + '</span></div></div>').join('');
    modal(isi + '<div class="mbtn" style="margin-top:12px"><button id="vTutup" class="sek" type="button">Tutup</button></div>');
    $('#vTutup').onclick = tutupModal;
  });
}
let riwayatSiap = false;
function initRiwayat() {
  if (riwayatSiap) return; riwayatSiap = true;
  $('#navPeta').addEventListener('click', e => { e.preventDefault(); if (location.hash) location.hash = ''; else tampilHalaman(); });
  window.addEventListener('hashchange', tampilHalaman);
  $('#rwBody').addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-kode]'); if (a) { e.preventDefault(); bukaKode(a.dataset.kode); } });
  $('#rwCari').addEventListener('click', () => bukaKode($('#rwKode').value));
  $('#rwKode').addEventListener('keydown', e => { if (e.key === 'Enter') bukaKode($('#rwKode').value); });
  tampilHalaman();
}

function initAnalisis() {
  const p = $('#panelAnalisis'), body = $('#aBody'), tip = $('#atip');
  $('#btnAnalisis').addEventListener('click', e => {
    e.stopPropagation();
    if (!hak().analisis) { toast('Peran Anda tidak memiliki akses fitur ini.'); return; }
    aPanel(!p.classList.contains('show'));
  });
  $('#aTutup').addEventListener('click', () => aPanel(false));
  $('#aRiwayat').addEventListener('click', () => bukaRiwayat());
  $('#fileAnalisis').addEventListener('change', e => { const f = e.target.files[0]; if (f) analisisBerkas(f); e.target.value = ''; });
  ['dragover', 'drop'].forEach(ev => p.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); }));   // jangan diteruskan ke unggah GeoJSON umum
  document.addEventListener('keydown', e => { if (e.key === 'Escape') aPanel(false); });
  body.addEventListener('click', e => {
    const t = e.target, dekat = s => t.closest && t.closest(s), tab = dekat('[data-tab]'), pil = dekat('[data-pilih]'), sal = dekat('[data-salin]'), aks = dekat('[data-aksi]');
    if (dekat('#aHapus')) aHapusSemua();
    else if (dekat('#aPeriksa')) periksaKoordinat();
    else if (sal) salin(sal.dataset.salin, 'Kode verifikasi tersalin.');
    else if (aks) { e.preventDefault(); bukaRiwayat(aks.dataset.aksi === 'verif'); }
    else if (tab) { ANA.tab = tab.dataset.tab; document.querySelectorAll('.atabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === ANA.tab)); aIsi(); }
    else if (pil) {
      const sel = selAktif(), mode = pil.dataset.pilih; sel.clear(); KELAS.forEach(k => { if (mode === 'all' || (mode === 'hutan' && k.grup === 'HUTAN')) sel.add(k.id); });
      document.querySelectorAll('.akelas input[data-k]').forEach(i => { i.checked = sel.has(i.dataset.k); });
      $('#aKelasSum').textContent = ringkasKelas(sel); aHasil();
    }
  });
  body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'aKoor') { e.preventDefault(); periksaKoordinat(); } });
  body.addEventListener('change', e => {
    const c = e.target;
    if (c.id === 'aTahun') { ANA.tahun = Number(c.value); aHasil(); }
    else if (c.dataset && c.dataset.k) { const sel = selAktif(); c.checked ? sel.add(c.dataset.k) : sel.delete(c.dataset.k); $('#aKelasSum').textContent = ringkasKelas(sel); aHasil(); }
  });
  body.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.tb) ANA.tb[d.dataset.tb] = d.open; }, true);
  body.addEventListener('mousemove', e => {   // tooltip grafik
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.style.display = 'none'; return; }
    tip.innerHTML = t.dataset.tip; tip.style.display = 'block'; tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY - 12) + 'px';
  });
  body.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
  aAwal();
}

/* ---------- Pengunjung (footer) ---------- */
let denyutStat = null;
function tampilStat(s) {
  if (!s) return;
  [['#stOnline', s.online], ['#stHari', s.hariIni], ['#stTotal', s.total]].forEach(([q, v]) => { if (typeof v === 'number') $(q).textContent = String(v); });
}
function muatStatistik() {
  try { tampilStat(JSON.parse(localStorage.getItem('sim_stat'))); } catch (e) {}   // tampil instan dari angka terakhir
  const simpan = r => { if (r && r.success) { tampilStat(r.data); try { localStorage.setItem('sim_stat', JSON.stringify(r.data)); } catch (e) {} } };
  api('catatKunjungan', [SESI.token], simpan);
  if (!denyutStat) denyutStat = setInterval(() => { if (document.visibilityState !== 'hidden' && SESI.token) api('statistikKunjungan', [SESI.token], simpan); }, 120000);   // penanda "online"
}
