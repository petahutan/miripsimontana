/* ==============================================================
   config.js - satu-satunya berkas yang perlu diedit di frontend
   ============================================================== */

// URL Web App Google Apps Script (berakhiran /exec). WAJIB diisi sebelum push ke GitHub.
const GAS_URL = 'https://script.google.com/macros/s/AKfycbwzfE63oTzfgNlS8SiMUGD0lY_59WrP5gIgkRSEwbr4txt537YJhnSdFylL-vzsa_ja/exec';

/* =====================================================================
   KONFIGURASI APLIKASI
   ===================================================================== */
const KONFIGURASI_APP = {
  LOGO_URL: 'https://simontana.kehutanan.go.id/assets/img/binomo.png',   // kosongkan untuk memakai logo SVG bawaan
  PANDUAN_URL: '',     // tautan menu "Panduan"
  NAV: {               // tautan menu header; kosong = tidak melakukan apa-apa
    beranda: 'https://simontana.kehutanan.go.id/',
    statistik: '', pdf: '', info: '', masuk: ''
  }
};

/* =====================================================================
   KONFIGURASI_LAYER  <-- SEMUA LAYER ADA DI SINI. Tinggal isi "url" yang masih kosong.
   - url    : alamat ArcGIS MapServer ... /MapServer/export   (tanpa tanda tanya & parameter)
   - params : fungsi (s) => ({...}) berisi parameter tambahan; s = {tahun, provinsi, kelas:[id aktif]}
   - tahun  : daftar tahun pada dropdown (yang pertama = bawaan)
   ===================================================================== */
const PROV = ['Semua Provinsi','Aceh','Sumatera Utara','Sumatera Barat','Riau','Kepulauan Riau','Jambi','Sumatera Selatan','Kepulauan Bangka Belitung','Bengkulu','Lampung','DKI Jakarta','Jawa Barat','Banten','Jawa Tengah','DI Yogyakarta','Jawa Timur','Bali','Nusa Tenggara Barat','Nusa Tenggara Timur','Kalimantan Barat','Kalimantan Tengah','Kalimantan Selatan','Kalimantan Timur','Kalimantan Utara','Sulawesi Utara','Gorontalo','Sulawesi Tengah','Sulawesi Barat','Sulawesi Selatan','Sulawesi Tenggara','Maluku','Maluku Utara','Papua','Papua Barat','Papua Barat Daya','Papua Selatan','Papua Tengah','Papua Pegunungan'];
// Penutupan Lahan: satu kelas = satu layanan MapServer (pl_<kode>), difilter tutupan_id = <kode> dan tahun = <dropdown Tahun>
const PL_BASE = 'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/';
const PLK = (svc, kode) => ({
  url: PL_BASE + svc + '/MapServer/export',
  params: s => ({ layers: 'show:0', layerDefs: JSON.stringify({ 0: 'tutupan_id = ' + kode + ' and tahun = ' + s.tahun }) })
});
const K = (id, grup, label, warna, aktif, pola, src) => Object.assign({ id, grup, label, warna, aktif, pola, url: '' }, src || {});

const KONFIGURASI_LAYER = [
  { id:'penutupan', judul:'Penutupan Lahan', ikon:'pohon', aktif:true, opasitas:0.8,
    tahun: Array.from({ length: 36 }, (_, i) => 2025 - i),   // 2025 s.d. 1990 (ubah bila ada tahun yang tidak tersedia)
    provinsi:PROV,
    kelas:[
      K('lkp','HUTAN','Hutan Lahan Kering Primer','#60e66b',true,null,PLK('pl_2001',2001)),
      K('lks','HUTAN','Hutan Lahan Kering Sekunder','#76fa00',true,null,PLK('pl_2002',2002)),
      K('mp','HUTAN','Hutan Mangrove Primer','#8da40b',true,null,PLK('pl_2004',2004)),
      K('ms','HUTAN','Hutan Mangrove Sekunder','#c9ac08',true,null,PLK('pl_20041',20041)),
      K('rp','HUTAN','Hutan Rawa Primer','#84e089',true,'#3f9d2d',PLK('pl_2005',2005)),
      K('rs','HUTAN','Hutan Rawa Sekunder','#5fcd08',true,'#2f8f1d',PLK('pl_20051',20051)),
      K('ht','HUTAN','Hutan Tanaman','#cee492',true,null,PLK('pl_2006',2006)),
      K('sb','LAINNYA','Semak Belukar','#ecc1a1',false,null,PLK('pl_2007',2007)),
      K('pk','LAINNYA','Perkebunan','#e6d19a',false,null,PLK('pl_2010',2010)),
      K('pm','LAINNYA','Permukiman','#010101',false,null,PLK('pl_2012',2012)),
      K('lt','LAINNYA','Lahan Terbuka','#ffffff',false,null,PLK('pl_2014',2014)),
      K('sv','LAINNYA','Savanna/ Padang rumput','#d5fc0b',false,null,PLK('pl_3000',3000)),
      K('ta','LAINNYA','Tubuh Air','#cff9f5',false,null,PLK('pl_5001',5001)),
      K('sr','LAINNYA','Semak Belukar Rawa','#af8e7b',false,'#7a5b4a',PLK('pl_20071',20071)),
      K('plk','LAINNYA','Pertanian Lahan Kering','#f5fea3',false,null,PLK('pl_20091',20091)),
      K('plc','LAINNYA','Pertanian Lahan Kering Campur','#ebf500',false,null,PLK('pl_20092',20092)),
      K('sw','LAINNYA','Sawah','#fffcff',false,null,PLK('pl_20093',20093)),
      K('tb','LAINNYA','Tambak','#80f1f5',false,null,PLK('pl_20094',20094)),
      K('pt','LAINNYA','Pertambangan','#a40200',false,null,PLK('pl_20141',20141))
    ],
    // Filter Provinsi belum aktif (nama field provinsi pada layanan belum diketahui).
  },

  { id:'devegetasi', judul:'Devegetasi', ikon:'devegetasi', aktif:false, opasitas:0.8,
    tahun:[2025],   // tambahkan tahun lain jika ada, mis. [2025, 2024]
    item:[
      { id:'dv', label:'Devegetasi', aktif:true,
        url:'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/devegetasi/MapServer/export',
        params: s => ({ layers:'show:0', layerDefs: JSON.stringify({ 0: 'year = ' + s.tahun }) }) },
      { id:'val', label:'Status Validasi', aktif:false,
        url:'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/devegetasi_status/MapServer/export',
        params: s => ({ layers:'show:0', layerDefs: JSON.stringify({ 0: 'year = ' + s.tahun }) }) }
    ] },

  { id:'deforestasi', judul:'Deforestasi', ikon:'deforestasi', aktif:false, opasitas:0.8,
    item:[
      { id:'d2021', label:'Deforestasi 2020-2021', aktif:true,
        url:'https://geoportal.planologi.kehutanan.go.id/server/rest/services/Deforestasi/DEFORESTASI_2020_2021_AR_250K/MapServer/export' },
      // Alamat 2021-2022 memang tanpa folder "Deforestasi/" (sesuai tautan yang diberikan).
      { id:'d2122', label:'Deforestasi 2021-2022', aktif:true,
        url:'https://geoportal.planologi.kehutanan.go.id/server/rest/services/DEFORESTASI_2021_2022_AR_250K/MapServer/export' },
      { id:'d2223', label:'Deforestasi 2022-2023', aktif:true,
        url:'https://geoportal.planologi.kehutanan.go.id/server/rest/services/Deforestasi/DEFORESTASI_2022_2023_AR_250K/MapServer/export' },
      { id:'d2324', label:'Deforestasi 2023-2024', aktif:true,
        url:'https://geoportal.planologi.kehutanan.go.id/server/rest/services/Deforestasi/DEFORESTASI_2023_2024_AR_250K/MapServer/export' }
    ] },

  { id:'reforestasi', judul:'Reforestasi', ikon:'reforestasi', aktif:false, opasitas:0.8,
    item:[{ id:'rf', label:'Reforestasi 2024-2025', aktif:true, url:'https://geoportal.planologi.kehutanan.go.id/server/rest/services/Peta_Interaktif_2026/REFORESTASI_2024_2025_AR_50K/MapServer/export' }] },

  { id:'karhutla', judul:'Karhutla', ikon:'karhutla', aktif:false, opasitas:0.8,
    item:[
      { id:'k2000', label:'Karhutla 2000', aktif:true, url:'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/karhutla_2000/MapServer/export' },
      { id:'k2001', label:'Karhutla 2001', aktif:true, url:'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/karhutla_2001/MapServer/export' }
    ] },

  { id:'gambut', judul:'Gambut', ikon:'gambut', aktif:false, opasitas:0.8,
    item:[{ id:'gb', label:'Gambut', aktif:true, url:'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/pl_8300/MapServer/export' }] },

  { id:'batas', judul:'Batas Administrasi', ikon:'batas', aktif:false, opasitas:0.8,
    item:[{ id:'ba', label:'Batas Administrasi', aktif:true, sembunyi:true, url:'https://simontana.kehutanan.go.id/arcgis/rest/services/simontana/Batas_Kabupaten/MapServer/export' }] },

  { id:'lainnya', judul:'Layer Lainnya', ikon:'layers', aktif:false, opasitas:0.8,
    item:[{ id:'kh', label:'Kawasan Hutan', aktif:false, url:'https://geoportal.menlhk.go.id/server/rest/services/SIGAP_Interaktif/Kawasan_Hutan/MapServer/export' }] }
];

const BASEMAP = {
  'Topografi':     { u:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', a:'Tiles &copy; Esri' },
  'Citra Satelit': { u:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', a:'Tiles &copy; Esri' },
  'Jalan':         { u:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', a:'Tiles &copy; Esri' },
  'Abu-abu':       { u:'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', a:'Tiles &copy; Esri' },
  'OpenTopoMap':   { u:'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', a:'&copy; OpenTopoMap' }
};
