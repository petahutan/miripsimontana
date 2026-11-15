# Mirip Simontana - Frontend (GitHub Pages)

Struktur (jangan diratakan, harus dipush lewat terminal Git):

    index.html
    manifest.json   sw.js   ikon-data.txt   .nojekyll
    css/style.css
    js/config.js    <- isi GAS_URL di sini
    js/app.js
    icons/icon-192.png  icon-512.png

Urutan kerja:
1. Backend: pasang Kode.gs (+ Migrasi.gs) di Apps Script, Deploy sebagai Web App
   (Execute as: Me, Who has access: Anyone), salin URL berakhiran /exec.
2. Buka js/config.js, ganti GAS_URL dengan URL tersebut.
3. Push ke GitHub dan aktifkan Pages (branch main, folder / (root)).
4. Memperbarui: git add . / git commit -m "..." / git push.
   Setiap mengubah berkas frontend, naikkan VERSI di sw.js (mis. v1 -> v2).

Mengubah kode Kode.gs: Deploy > Manage deployments > Edit > Version: New version (URL /exec tetap).
