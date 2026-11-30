'use strict';
/* =========================================================
   EKSPOR / IMPOR DATA
   - simpan semua data (karier liga, pengaturan tim, audio) ke file .json
   - pulihkan dari file di perangkat lain: web <-> aplikasi HP, HP <-> laptop
   ========================================================= */
const Backup = (() => {
  const KEYS = ['minififa.league', 'minififa.setup', 'minififa.audio'];
  const APP = 'minififa';

  function collect() {
    const data = {};
    for (const k of KEYS) { try { const v = localStorage.getItem(k); if (v != null) data[k] = v; } catch (e) { /* abaikan */ } }
    return { app: APP, v: 1, exported: new Date().toISOString(), data };
  }
  function summary(data) {
    try {
      const s = JSON.parse(data['minififa.league'] || 'null');
      if (!s) return 'Belum ada karier liga.';
      const mode = s.mode === 'cpu' ? 'Liga Komputer' : 'Main Sendiri';
      const team = s.user && s.clubs ? (s.clubs.find(c => c.id === s.user) || {}).name : null;
      return `${mode}${team ? ` · ${team}` : ''} · musim ${s.year}/${s.year + 1} · ${(s.history || []).length} musim selesai`;
    } catch (e) { return 'Data karier tidak terbaca.'; }
  }
  const fileName = () => `minifootball-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const makeFile = () => {
    const text = JSON.stringify(collect());
    return { text, blob: new Blob([text], { type: 'application/json' }) };
  };

  function download() {
    const { blob } = makeFile();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  // HP: bagikan file lewat menu bawaan (WhatsApp, Drive, Simpan ke File, dll.)
  const canShare = () => {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] })); } catch (e) { return false; }
  };
  async function share() {
    const { blob } = makeFile();
    const file = new File([blob], fileName(), { type: 'application/json' });
    try { await navigator.share({ files: [file], title: 'Data Mini Football' }); } catch (e) { /* dibatalkan */ }
  }

  function restore(obj) {
    if (!obj || obj.app !== APP || !obj.data || typeof obj.data !== 'object') throw new Error('Bukan file data Mini Football.');
    for (const k of Object.keys(obj.data)) if (!KEYS.includes(k)) delete obj.data[k];
    if (obj.data['minififa.league']) JSON.parse(obj.data['minififa.league']); // pastikan valid
    for (const k of KEYS) { if (obj.data[k] != null) localStorage.setItem(k, obj.data[k]); else localStorage.removeItem(k); }
  }

  function open(back) {
    const cur = collect();
    showModal(`
      <h2>💾 Ekspor / Impor Data</h2>
      <p>Simpan semua data (karier liga, riwayat juara, Hall of Fame, pengaturan) ke sebuah file, lalu buka di perangkat lain atau sebagai cadangan.</p>
      <div class="bk-box"><b>Data saat ini</b><small>${summary(cur.data)}</small></div>
      <div class="menu-list">
        <button class="menu-btn" id="bkDownload"><span>⬇️</span><b>Ekspor ke File</b><small>Unduh file .json</small></button>
        ${canShare() ? '<button class="menu-btn" id="bkShare"><span>📤</span><b>Bagikan File</b><small>Kirim ke WhatsApp, Drive, Simpan ke File, dll.</small></button>' : ''}
        <button class="menu-btn" id="bkImport"><span>⬆️</span><b>Impor dari File</b><small>Pulihkan data dari file .json (menimpa data sekarang)</small></button>
      </div>
      <input type="file" id="bkFile" accept=".json,application/json" hidden>
      <p class="muted bk-note" id="bkMsg">Tips: di iPhone, aplikasi di layar utama dan Safari punya data terpisah — ekspor dari satu, lalu impor di yang lain.</p>
      <div class="btns"><button class="btn ghost" id="bkBack">← Kembali</button></div>`);
    const msg = t => { document.getElementById('bkMsg').textContent = t; };
    document.getElementById('bkBack').onclick = back;
    document.getElementById('bkDownload').onclick = () => { download(); msg('✅ File diunduh. Cek folder Unduhan (Downloads).'); };
    const sh = document.getElementById('bkShare');
    if (sh) sh.onclick = () => share();
    const file = document.getElementById('bkFile');
    document.getElementById('bkImport').onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      try {
        const obj = JSON.parse(await f.text());
        if (!obj || obj.app !== APP || !obj.data) throw new Error('Bukan file data Mini Football.');
        if (!confirm(`Impor data ini?\n${summary(obj.data)}\n\nData yang ada sekarang akan ditimpa.`)) { file.value = ''; return; }
        restore(obj);
        msg('✅ Data berhasil diimpor. Memuat ulang…');
        setTimeout(() => location.reload(), 600);
      } catch (e) {
        msg(`❌ Gagal impor: ${e.message || 'file tidak valid'}`);
        file.value = '';
      }
    };
  }

  return { open, collect, restore, summary };
})();
