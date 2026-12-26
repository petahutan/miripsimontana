/* i18n.js - Terjemahan ID/EN untuk halaman Peta (saklar ID|EN di bar atas).
   Cara kerja: teks pada layar diterjemahkan langsung di DOM (teks asli Indonesia disimpan, sehingga bisa dikembalikan).
   - KAMUS : teks utuh -> terjemahan Inggris.
   - ATURAN: pola untuk teks yang memuat angka atau nama (mis. "Hasil titik (3)").
   Teks yang tidak ada di KAMUS/ATURAN (nama berkas, nama kabupaten, nama provinsi, pesan galat dari server) dibiarkan apa adanya.
   Untuk menambah terjemahan: tambahkan baris di KAMUS; kuncinya harus sama persis dengan teks Indonesia di layar. */
(function () {
  'use strict';
  const KAMUS = {
    /* bar atas dan umum */
    'Beranda': 'Home', 'Peta': 'Map', 'Statistik': 'Statistics', 'Unduh PDF': 'Download PDF', 'Informasi': 'Information',
    'segera': 'soon', 'Masuk': 'Sign in', 'Keluar': 'Sign out', 'Tutup': 'Close', 'Simpan': 'Save', 'Batal': 'Cancel', 'Hapus': 'Remove', 'Salin': 'Copy',
    'Memuat…': 'Loading…', 'Memproses…': 'Processing…', 'Yakin?': 'Sure?', 'Gagal.': 'Failed.',
    'Sembunyikan panel': 'Hide panel', 'Pasang aplikasi': 'Install app', 'Perbesar': 'Zoom in', 'Perkecil': 'Zoom out',
    'SIMONTANA - Peta': 'SIMONTANA - Map',
    /* sidebar */
    'Tahun': 'Year', 'Provinsi': 'Province', 'Semua Provinsi': 'All Provinces', 'Pilih semua': 'Select all', 'Kosongkan': 'Clear',
    'HUTAN': 'FOREST', 'LAINNYA': 'OTHERS', 'Opasitas': 'Opacity',
    'Penutupan Lahan': 'Land Cover', 'Devegetasi': 'Devegetation', 'Status Validasi': 'Validation Status', 'Deforestasi': 'Deforestation',
    'Deforestasi/Reforestasi': 'Deforestation/Reforestation', 'Reforestasi': 'Reforestation', 'Karhutla': 'Forest and Land Fires', 'Gambut': 'Peatland',
    'Batas Administrasi': 'Administrative Boundaries', 'Layer Lainnya': 'Other Layers', 'Kawasan Hutan': 'Forest Area',
    'Hutan Lahan Kering Primer': 'Primary Dryland Forest', 'Hutan Lahan Kering Sekunder': 'Secondary Dryland Forest',
    'Hutan Mangrove Primer': 'Primary Mangrove Forest', 'Hutan Mangrove Sekunder': 'Secondary Mangrove Forest',
    'Hutan Rawa Primer': 'Primary Swamp Forest', 'Hutan Rawa Sekunder': 'Secondary Swamp Forest', 'Hutan Tanaman': 'Plantation Forest',
    'Semak Belukar': 'Shrubland', 'Perkebunan': 'Plantation', 'Permukiman': 'Settlement', 'Lahan Terbuka': 'Bare Land',
    'Savanna/ Padang rumput': 'Savanna / Grassland', 'Tubuh Air': 'Water Body', 'Semak Belukar Rawa': 'Swamp Shrubland',
    'Pertanian Lahan Kering': 'Dryland Agriculture', 'Pertanian Lahan Kering Campur': 'Mixed Dryland Agriculture',
    'Sawah': 'Paddy Field', 'Tambak': 'Aquaculture Pond', 'Pertambangan': 'Mining',
    'Topografi': 'Topographic', 'Citra Satelit': 'Satellite Imagery', 'Jalan': 'Streets', 'Abu-abu': 'Light Gray',
    /* menu Panduan dan akun */
    'Panduan': 'Guide', 'Pengelolaan Kata Sandi': 'Password Management', 'Ganti Kata Sandi': 'Change Password',
    'Kelola Pengguna & Reset Sandi': 'Manage Users & Reset Passwords', 'Integrasi': 'Integration', 'Sesi Simontana': 'Simontana Session',
    'Buku Panduan': 'User Manual', 'Akun': 'Account',
    /* alat Informasi */
    'Ambil titik koordinat': 'Get coordinates', 'Gambar polygon': 'Draw polygon', 'Unggah GeoJSON': 'Upload GeoJSON', 'Unduh GeoJSON': 'Download GeoJSON',
    'Simpan ke Drive': 'Save to Drive', 'Hapus hasil': 'Clear results',
    'Klik untuk mulai menggambar polygon.': 'Click to start drawing the polygon.', 'Klik untuk melanjutkan polygon.': 'Click to continue the polygon.',
    'Klik titik pertama untuk menutup polygon.': 'Click the first point to close the polygon.',
    'Klik pada peta untuk mengambil koordinat. Tekan Esc untuk berhenti.': 'Click the map to get coordinates. Press Esc to stop.',
    'Hasil dihapus.': 'Results cleared.', 'Koordinat tersalin.': 'Coordinates copied.', 'Gagal menyalin.': 'Copy failed.', 'Salin koordinat': 'Copy coordinates',
    'Peran Anda tidak memiliki akses fitur ini.': 'Your role does not have access to this feature.', 'Peran Anda tidak boleh menyimpan.': 'Your role is not allowed to save.',
    'Lintang': 'Latitude', 'Bujur': 'Longitude', 'Jumlah titik': 'Number of points', 'Titik': 'Point', 'Panjang': 'Length', 'Garis': 'Line',
    'Luas (jumlah poligon)': 'Area (sum of polygons)', 'Luas': 'Area', 'Keliling': 'Perimeter', 'Jumlah poligon': 'Number of polygons', 'Catatan': 'Note',
    'poligon identik dihitung sekali': 'identical polygons counted once', 'Poligon': 'Polygon', 'Tipe': 'Type',
    'Ukuran file maksimal 10 MB.': 'Maximum file size is 10 MB.', 'Gagal membaca file.': 'Failed to read the file.', 'Bukan GeoJSON yang valid.': 'Not valid GeoJSON.',
    'Tidak ada fitur bergeometri.': 'No features with geometry.', 'Fitur tanpa geometri.': 'Feature without geometry.',
    'Koordinat bukan WGS84 (EPSG:4326, derajat).': 'Coordinates are not WGS84 (EPSG:4326, degrees).',
    'Belum ada data untuk diunduh.': 'No data to download yet.', 'GeoJSON diunduh.': 'GeoJSON downloaded.', 'Belum ada data untuk disimpan.': 'No data to save yet.',
    'Menyimpan ke Drive…': 'Saving to Drive…', 'Gagal menyimpan.': 'Failed to save.',
    'Pasang lewat menu browser: ⋮ → "Instal aplikasi" atau "Buat pintasan".': 'Install via the browser menu: ⋮ → "Install app" or "Create shortcut".',
    'Aplikasi berhasil dipasang.': 'App installed successfully.',
    /* login, sandi, koneksi */
    'Nama pengguna': 'Username', 'Kata sandi': 'Password', 'Isi nama pengguna dan kata sandi.': 'Enter your username and password.', 'Gagal masuk.': 'Sign-in failed.',
    'Sesi berakhir.': 'Session expired.', 'Server lambat merespons. Coba lagi.': 'The server is slow to respond. Try again.',
    'Tidak dapat terhubung ke server. Periksa koneksi internet.': 'Cannot connect to the server. Check your internet connection.',
    'Kata sandi lama': 'Old password', 'Kata sandi baru': 'New password', 'Ulangi kata sandi baru': 'Repeat new password', 'Kata sandi sekali pakai': 'One-time password',
    'Lengkapi semua kolom.': 'Fill in all fields.', 'Pengulangan kata sandi baru tidak sama.': 'The repeated new password does not match.',
    'Kata sandi berhasil diperbarui.': 'Password updated successfully.',
    'Anda memakai kata sandi sekali pakai. Buat kata sandi baru untuk melanjutkan.': 'You are using a one-time password. Create a new password to continue.',
    /* footer */
    'Pengunjung': 'Visitors', 'Pengunjung Online': 'Visitors Online', 'Pengunjung Hari Ini': 'Visitors Today', 'Total Pengunjung': 'Total Visitors',
    /* Analisis area */
    'Analisis area': 'Area analysis', 'Riwayat': 'History',
    'Pilih atau tarik berkas ke sini': 'Choose or drag a file here',
    'Shapefile (.zip berisi .shp, .shx, .dbf, .prj) atau GeoJSON · poligon atau titik · maks. 5 MB · maks. 1000 poligon dan 50 titik':
      'Shapefile (.zip containing .shp, .shx, .dbf, .prj) or GeoJSON · polygons or points · max. 5 MB · max. 1000 polygons and 50 points',
    'Berkas tidak diunggah ke server; dibaca di browser Anda. Hanya koordinatnya yang dikirim untuk diperiksa. Hasil analisis disimpan di riwayat Anda dan diberi kode verifikasi.':
      'The file is not uploaded to the server; it is read in your browser. Only its coordinates are sent for checking. Analysis results are saved in your history and given a verification code.',
    'Atau ketik koordinat satu titik (lintang, bujur)': 'Or type the coordinates of a single point (latitude, longitude)', 'Periksa titik': 'Check point',
    'Koordinat tidak dikenali. Tulis lintang lalu bujur dalam derajat desimal, mis. -0.1270, 99.8580.': 'Coordinates not recognized. Write latitude then longitude in decimal degrees, e.g. -0.1270, 99.8580.',
    'Koordinat yang diketik': 'Typed coordinates',
    'Memeriksa deforestasi…': 'Checking deforestation…', 'Menyimpan hasil…': 'Saving result…', 'Mencari kabupaten/kota yang beririsan…': 'Finding intersecting districts/cities…',
    'Menghitung statistik penutupan lahan…': 'Calculating land cover statistics…', 'Memeriksa titik…': 'Checking points…',
    'Hasil ini tersimpan di': 'This result is saved in your', 'riwayat analisis': 'analysis history.',
    'Anda. Siapa pun yang memegang kode ini dapat': 'Anyone who holds this code can', 'membuka hasilnya': 'open the result',
    'lewat kolom kode verifikasi di halaman Riwayat, termasuk nama Anda, nama berkas, dan lokasi yang dianalisis.': 'through the verification code field on the History page, including your name, the file name, and the analyzed location.',
    'Kabupaten/Kota': 'District/City', 'Kode': 'Code',
    'Grafik di bawah mencakup seluruh wilayah kabupaten/kota di atas, bukan hanya bagian yang terkena poligon Anda.': 'The charts below cover the entire area of the districts/cities above, not only the part touched by your polygon.',
    'Statistik dihitung dari layer peta karena API Simontana belum aktif.': 'Statistics were calculated from the map layers because the Simontana API is not active yet.',
    'Statistik dihitung dari layer peta karena sesi API Simontana belum aktif.': 'Statistics were calculated from the map layers because the Simontana API session is not active.',
    'Atur di menu Panduan → Sesi Simontana.': 'Set it up in Guide → Simontana Session.',
    'Statistik dihitung dari layer peta karena server Simontana menolak akses dari Apps Script.': 'Statistics were calculated from the map layers because the Simontana server rejected access from Apps Script.',
    'Cek Panduan → Sesi Simontana → Uji sambungan.': 'Check Guide → Simontana Session → Test connection.',
    'Statistik dihitung dari layer peta karena Apps Script belum diberi izin akses eksternal.': 'Statistics were calculated from the map layers because Apps Script has not been granted external access permission.',
    'Di editor Apps Script jalankan fungsi izinkanAkses, lalu Deploy → New version.': 'In the Apps Script editor run the izinkanAkses function, then Deploy → New version.',
    'Rekalkulasi': 'Recalculation', 'Serial': 'Time series', 'Semua': 'All', 'Hutan': 'Forest',
    'Total luas wilayah': 'Total area', 'Luas kelas terpilih': 'Selected class area', 'Porsi kelas terpilih': 'Selected class share',
    'Lihat tabel': 'View table', 'Kelas': 'Class', '% wilayah': '% of area', 'Luas (ribu hektar)': 'Area (thousand hectares)',
    'Tidak ada data untuk kelas dan tahun yang dipilih.': 'No data for the selected classes and year.', 'Pilih minimal satu kelas yang memiliki data.': 'Select at least one class that has data.',
    'Gagal memuat data.': 'Failed to load data.', 'Tidak ada data penutupan lahan untuk kabupaten/kota tersebut.': 'No land cover data for that district/city.',
    'Poligon tidak beririsan dengan batas kabupaten/kota mana pun.': 'The polygon does not intersect any district/city boundary.',
    'Analisis gagal.': 'Analysis failed.', 'Analisis titik gagal.': 'Point analysis failed.',
    'Format tidak didukung. Gunakan .zip (Shapefile) atau .geojson.': 'Unsupported format. Use .zip (Shapefile) or .geojson.',
    'Bukan berkas Shapefile atau GeoJSON yang valid.': 'Not a valid Shapefile or GeoJSON file.', 'Tidak ada poligon atau titik di dalam berkas.': 'No polygons or points in the file.',
    'Koordinat bukan WGS84 (derajat). Untuk Shapefile sertakan berkas .prj di dalam .zip.': 'Coordinates are not WGS84 (degrees). For a Shapefile, include the .prj file inside the .zip.',
    'Gagal membaca berkas.': 'Failed to read the file.', 'Pustaka Shapefile gagal dimuat. Periksa koneksi internet.': 'The Shapefile library failed to load. Check your internet connection.',
    'Tidak dapat menghubungi server peta (jaringan atau izin CORS).': 'Cannot reach the map server (network or CORS permission).',
    'Server peta tidak merespons dalam 90 detik.': 'The map server did not respond within 90 seconds.',
    'luar batas kabupaten/kota': 'outside district/city boundaries', 'Di luar batas kabupaten/kota': 'Outside district/city boundaries',
    'Titik Anda berada di': 'Your point is in', 'Tidak dapat diperiksa.': 'Could not be checked.', 'Tidak ada data.': 'No data.',
    'Berada di area deforestasi.': 'Located in a deforestation area.', 'Tidak berada di area deforestasi.': 'Not in a deforestation area.',
    'Deforestasi tidak dapat diperiksa': 'Deforestation could not be checked',
    'Kode verifikasi tersalin.': 'Verification code copied.',
    /* halaman Riwayat */
    'Riwayat analisis': 'Analysis history',
    'Semua analisis titik dan poligon yang Anda jalankan di halaman Peta. Hanya Anda yang melihat daftar ini.': 'All point and polygon analyses you ran on the Map page. Only you can see this list.',
    'Verifikasi kode, mis. ABCD-2345-EFGH': 'Verify a code, e.g. ABCD-2345-EFGH', 'Buka hasil': 'Open result',
    'Waktu': 'Time', 'Sumber': 'Source', 'Jenis': 'Type', 'Ringkasan': 'Summary', 'Kode verifikasi': 'Verification code', 'Pengguna': 'User',
    'Belum ada analisis.': 'No analyses yet.', 'Riwayat tidak dapat dimuat.': 'History could not be loaded.', 'Kode tidak dapat dibuka.': 'Code could not be opened.',
    'Hasil verifikasi': 'Verification result', 'Kabupaten/kota yang beririsan': 'Intersecting districts/cities', 'Hasil titik': 'Point results',
    /* modal admin (ringkas) */
    'Kelola Pengguna': 'Manage Users', 'Buat pengguna': 'Create user', 'Daftar pengguna': 'User list', 'Peran': 'Role', 'Status': 'Status', 'Perangkat': 'Device',
    'Aktif': 'Active', 'Nonaktif': 'Inactive', 'Bebas': 'Free', 'Terikat': 'Bound', 'Belum terikat': 'Not bound', 'Reset': 'Reset', 'Lepas perangkat': 'Release device',
    'Nonaktifkan': 'Deactivate', 'Aktifkan': 'Activate', 'Uji sambungan': 'Test connection', 'Belum ada sesi tersimpan.': 'No session saved yet.'
  };

  const BLN = { Jan: 'Jan', Feb: 'Feb', Mar: 'Mar', Apr: 'Apr', Mei: 'May', Jun: 'Jun', Jul: 'Jul', Agu: 'Aug', Sep: 'Sep', Okt: 'Oct', Nov: 'Nov', Des: 'Dec' };
  const jam = (n, satu, banyak) => (Number(n) === 1 ? satu : banyak);
  const ATURAN = [
    [/^Memuat (\d+) layer…$/, m => 'Loading ' + m[1] + ' layer' + jam(m[1], '', 's') + '…'],
    [/^(\d+) dtk$/, m => m[1] + ' s'],
    [/^Deforestasi (\d{4}-\d{4})$/, m => 'Deforestation ' + m[1]],
    [/^Reforestasi (\d{4}-\d{4})$/, m => 'Reforestation ' + m[1]],
    [/^Karhutla (\d{4})$/, m => 'Forest and Land Fires ' + m[1]],
    [/^Kelas penutupan lahan: (\d+) dari (\d+) kelas$/, m => 'Land cover classes: ' + m[1] + ' of ' + m[2] + ' classes'],
    [/^(\d+) poligon · (\d+) titik sudut$/, m => m[1] + ' ' + jam(m[1], 'polygon', 'polygons') + ' · ' + m[2] + ' ' + jam(m[2], 'vertex', 'vertices')],
    [/^(\d+) titik$/, m => m[1] + ' ' + jam(m[1], 'point', 'points')],
    [/^Hasil titik \((\d+)\)$/, m => 'Point results (' + m[1] + ')'],
    [/^Kabupaten\/kota yang beririsan \((\d+)\)$/, m => 'Intersecting districts/cities (' + m[1] + ')'],
    [/^Kode verifikasi hasil (poligon|titik)$/, m => 'Verification code for the ' + (m[1] === 'poligon' ? 'polygon' : 'point') + ' result'],
    [/^Penutupan lahan (\d{4})$/, m => 'Land cover ' + m[1]],
    [/^(Penutupan Lahan|Devegetasi|Status Validasi) (\d{4})$/, m => KAMUS[m[1]] + ' ' + m[2]],   // judul legenda dan label layer bertahun
    [/^Deforestasi (\d{4}-\d{4}): tidak ada area deforestasi yang beririsan dengan poligon Anda\.$/, m => 'Deforestation ' + m[1] + ': no deforestation areas intersect your polygon.'],
    [/^Deforestasi (\d{4}-\d{4}): (\d+) area deforestasi beririsan dengan poligon Anda\.$/, m => 'Deforestation ' + m[1] + ': ' + m[2] + ' deforestation ' + jam(m[2], 'area intersects', 'areas intersect') + ' your polygon.'],
    [/^Deforestasi (\d{4}-\d{4}): data tidak dapat diperiksa saat ini\.$/, m => 'Deforestation ' + m[1] + ': data cannot be checked right now.'],
    [/^Deforestasi (\d{4}-\d{4})$/, m => 'Deforestation ' + m[1]],
    [/^Deforestasi (\d{4}-\d{4}) (Tidak berada di area deforestasi\.|Berada di area deforestasi\.)$/, m => 'Deforestation ' + m[1] + ' ' + (m[2][0] === 'T' ? 'Not in a deforestation area.' : 'Located in a deforestation area.')],
    [/^(\d+) area deforestasi beririsan$/, m => m[1] + ' deforestation ' + jam(m[1], 'area', 'areas') + ' intersecting'],
    [/^Sisa jatah analisis Anda untuk satu jam ini: (\d+)\.$/, m => 'Your remaining analyses for this hour: ' + m[1] + '.'],
    [/^Memuat data tahun (\d+)…$/, m => 'Loading data for ' + m[1] + '…'],
    [/^Memuat data semua tahun…(?: \((\d+)\/(\d+)\))?$/, m => 'Loading data for all years…' + (m[1] ? ' (' + m[1] + '/' + m[2] + ')' : '')],
    [/^Menghitung statistik penutupan lahan… \((\d+)\/(\d+) kelas\)$/, m => 'Calculating land cover statistics… (' + m[1] + '/' + m[2] + ' classes)'],
    [/^Membaca (.*)…$/, m => 'Reading ' + m[1] + '…'],
    [/^Ukuran berkas ([\d,]+) MB melebihi batas 5 MB\.$/, m => 'File size ' + m[1].replace(',', '.') + ' MB exceeds the 5 MB limit.'],
    [/^Berkas memuat (\d+) titik; maksimal (\d+)\.$/, m => 'The file contains ' + m[1] + ' points; maximum ' + m[2] + '.'],
    [/^Berkas memuat (\d+) poligon; maksimal (\d+)\.$/, m => 'The file contains ' + m[1] + ' polygons; maximum ' + m[2] + '.'],
    [/^GeoJSON dimuat: (\d+) fitur\. Klik fitur untuk melihat koordinat\.$/, m => 'GeoJSON loaded: ' + m[1] + ' feature' + jam(m[1], '', 's') + '. Click a feature to view its coordinates.'],
    [/^Gagal memuat: (.*)$/, m => 'Failed to load: ' + m[1]],
    [/^Tersimpan: (.*)$/, m => 'Saved: ' + m[1]],
    [/^Hasil tidak dapat disimpan: (.*)$/, m => 'Result could not be saved: ' + m[1]],
    [/^Statistik dihitung dari layer peta karena API Simontana tidak dapat dijangkau \((.*)\)\.$/, m => 'Statistics were calculated from the map layers because the Simontana API could not be reached (' + m[1] + ').'],
    [/^(\d{1,2}) (Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des) (\d{4}), (\d{2})\.(\d{2}) WIB$/, m => m[1] + ' ' + BLN[m[2]] + ' ' + m[3] + ', ' + m[4] + ':' + m[5] + ' WIB']
  ];
  const SATUAN = /( ha\b|\bjt\b|\bribu\b|m²|km²|%)/;
  const numEn = s => s.replace(/(^|[^\d.,])(\d{1,3}(?:\.\d{3})+(?!\d)(?:,\d+(?!\d))?|\d+,\d+(?!\d))/g, (m, a, b) => a + b.replace(/[.,]/g, c => (c === '.' ? ',' : '.')));   // tanpa lookbehind agar jalan di browser lama

  function satu(s) {   // terjemahan satu potong teks (tanpa spasi tepi); tanpa perubahan bila tidak dikenali
    if (Object.prototype.hasOwnProperty.call(KAMUS, s)) return KAMUS[s];
    for (let i = 0; i < ATURAN.length; i++) { const m = ATURAN[i][0].exec(s); if (m) return ATURAN[i][1](m); }
    return s;
  }
  function tr(s) {
    s = String(s == null ? '' : s);
    let r = satu(s); if (r !== s) return r;
    if (s.indexOf(' · ') > 0) { const p = s.split(' · '), t = p.map(satu); if (t.some((x, i) => x !== p[i])) return t.join(' · '); }   // mis. "Wonogiri, Jawa Tengah · Pertanian Lahan Kering"
    if (/\.\s/.test(s)) { const p = s.replace(/\.\s+/g, '.\u0001').split('\u0001'), t = p.map(satu); if (t.some((x, i) => x !== p[i])) return t.join(' '); }               // beberapa kalimat sekaligus
    if (/\d/.test(s) && SATUAN.test(s)) {   // angka bersatuan: 1.196.354,61 ha -> 1,196,354.61 ha; 2,36 jt ha -> 2.36 M ha
      const n = numEn(s).replace(/ jt ha\b/g, ' M ha').replace(/ jt\b/g, ' M');
      if (n !== s) return n;
    }
    return s;
  }

  /* ---------- penerjemah DOM ---------- */
  const ATRIBUT = ['title', 'placeholder', 'aria-label', 'alt'];
  const asli = new WeakMap();   // node teks -> { o: teks asli, t: teks yang sedang tampil }
  let bahasa = 'id', pengamat = null, sibuk = false;

  const dilewati = n => { for (let e = n.nodeType === 1 ? n : n.parentNode; e && e.nodeType === 1; e = e.parentNode) { const t = e.tagName; if (t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA' || e.getAttribute('translate') === 'no') return true; } return false; };
  const bungkus = o => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(o); return m[2] ? m[1] + tr(m[2]) + m[3] : o; };
  function selarasTeks(n) {
    if (dilewati(n)) return;
    const rec = asli.get(n), cur = n.nodeValue, o = rec && cur === rec.t ? rec.o : cur, t = bahasa === 'en' ? bungkus(o) : o;
    if (t !== cur) n.nodeValue = t;
    asli.set(n, { o: o, t: t });
  }
  function selarasAttr(e, a) {
    const v = e.getAttribute(a); if (v == null) return;
    const st = e.__i18n || (e.__i18n = {}), rec = st[a], o = rec && v === rec.t ? rec.o : v, t = bahasa === 'en' ? bungkus(o) : o;
    if (t !== v) e.setAttribute(a, t);
    st[a] = { o: o, t: t };
  }
  function telusur(node) {
    if (node.nodeType === 3) { selarasTeks(node); return; }
    if (node.nodeType !== 1 || dilewati(node)) return;
    for (let i = 0; i < ATRIBUT.length; i++) selarasAttr(node, ATRIBUT[i]);
    for (let c = node.firstChild; c; c = c.nextSibling) telusur(c);
  }
  function saatBerubah(daftar) {
    if (sibuk) return; sibuk = true;
    try {
      daftar.forEach(r => {
        if (r.type === 'characterData') selarasTeks(r.target);
        else if (r.type === 'attributes') selarasAttr(r.target, r.attributeName);
        else r.addedNodes.forEach(telusur);
      });
    } finally { sibuk = false; }
  }
  function terapkan() {
    if (typeof document === 'undefined' || !document.body) return;
    sibuk = true; try { telusur(document.body); document.title = bahasa === 'en' ? tr(asliJudul) : asliJudul; } finally { sibuk = false; }
    document.documentElement.lang = bahasa;
    const sak = document.querySelectorAll('#lang b'); Array.prototype.forEach.call(sak, b => { b.classList.toggle('on', b.dataset.l === bahasa); });
  }
  let asliJudul = '';
  function atur(b) {
    bahasa = b === 'en' ? 'en' : 'id';
    try { localStorage.setItem('sim_lang', bahasa); } catch (e) {}
    terapkan();
  }
  function mulai() {
    asliJudul = document.title;
    try { bahasa = localStorage.getItem('sim_lang') === 'en' ? 'en' : 'id'; } catch (e) {}
    if (typeof MutationObserver !== 'undefined') {
      pengamat = new MutationObserver(saatBerubah);
      pengamat.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUT });
    }
    terapkan();
  }
  const api = { tr: tr, set: atur, get: () => bahasa, apply: terapkan, KAMUS: KAMUS };
  if (typeof window !== 'undefined') window.I18N = api;
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai(); }
})();
