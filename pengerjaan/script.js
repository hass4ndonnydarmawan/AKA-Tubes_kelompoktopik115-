// =========================================================
// 1. IMPLEMENTASI ALGORITMA NAIVE STRING MATCHING
// =========================================================

/**
 * Versi Iteratif (dua loop bersarang).
 * Mengembalikan objek identik: { jumlah, indeks, perbandingan }.
 */
function naiveIteratif(teks, pola) {
  const n = teks.length;
  const m = pola.length;
  const indeks = [];
  let perbandingan = 0;

  if (m === 0 || m > n) {
    return { jumlah: 0, indeks: [], perbandingan: 0 };
  }

  for (let i = 0; i <= n - m; i++) {
    let j = 0;
    while (j < m) {
      perbandingan++;
      if (teks[i + j] === pola[j]) {
        j++;
      } else {
        break; // Mismatch, langsung geser posisi i
      }
    }
    if (j === m) {
      indeks.push(i);
    }
  }

  return { jumlah: indeks.length, indeks, perbandingan };
}

/**
 * Fungsi rekursif pembantu untuk mencocokkan karakter pola mulai indeks j.
 */
function cocok(teks, pola, i, j, penghitung) {
  if (j === pola.length) {
    return true;
  }
  penghitung.perbandingan++;
  if (teks[i + j] !== pola[j]) {
    return false;
  }
  return cocok(teks, pola, i, j + 1, penghitung);
}

/**
 * Fungsi rekursif pembantu untuk menggeser posisi awal i pada teks.
 */
function cari(teks, pola, i, indeks, penghitung) {
  if (i > teks.length - pola.length) {
    return;
  }
  if (cocok(teks, pola, i, 0, penghitung)) {
    indeks.push(i);
  }
  cari(teks, pola, i + 1, indeks, penghitung);
}

/**
 * Versi Rekursif murni (cari + cocok).
 * Mengembalikan struktur objek identik dengan naiveIteratif.
 */
function naiveRekursif(teks, pola) {
  const n = teks.length;
  const m = pola.length;

  if (m === 0 || m > n) {
    return { jumlah: 0, indeks: [], perbandingan: 0 };
  }

  const indeks = [];
  const penghitung = { perbandingan: 0 };
  cari(teks, pola, 0, indeks, penghitung);

  return {
    jumlah: indeks.length,
    indeks,
    perbandingan: penghitung.perbandingan
  };
}

// =========================================================
// 2. KONSTANTA, STATE & REFERENSI DOM
// =========================================================

const BATAS_AMAN_REKURSIF = 5000;
const DERET_EKSPERIMEN_A = [100, 500, 1000, 2000, 3000, 4000, 5000, 10000, 50000, 100000];
const DERET_EKSPERIMEN_B_M = [2, 4, 8, 16, 32, 64, 128];
const N_TETAP_EKSPERIMEN_B = 5000;

const appState = {
  dataset: typeof DATA_WISATA !== 'undefined' && Array.isArray(DATA_WISATA) ? DATA_WISATA : [],
  combinedText: '',
  chartTab: 'time', // 'time' | 'comparisons'
  lastFacilityPattern: 'parkir', // Menyimpan kata fasilitas terakhir untuk Best/Average Case
  isRunning: false,
  records: []
};

const dom = {
  alertBox: document.getElementById('alertBox'),
  datasetBadge: document.getElementById('datasetBadge'),
  experimentSelect: document.getElementById('experimentSelect'),
  scenarioSelect: document.getElementById('scenarioSelect'),
  patternInput: document.getElementById('patternInput'),
  patternHint: document.getElementById('patternHint'),
  inputSizeInput: document.getElementById('inputSizeInput'),
  loopKInput: document.getElementById('loopKInput'),
  btnRunIter: document.getElementById('btnRunIter'),
  btnRunRec: document.getElementById('btnRunRec'),
  btnRunBoth: document.getElementById('btnRunBoth'),
  btnRunAll: document.getElementById('btnRunAll'),
  btnReset: document.getElementById('btnReset'),
  btnSelfTest: document.getElementById('btnSelfTest'),
  selfTestStatus: document.getElementById('selfTestStatus'),
  highlightContainer: document.getElementById('highlightContainer'),
  highlightMeta: document.getElementById('highlightMeta'),
  tourismResults: document.getElementById('tourismResults'),
  tourismCountBadge: document.getElementById('tourismCountBadge'),
  progressWrap: document.getElementById('progressWrap'),
  progressText: document.getElementById('progressText'),
  progressPercent: document.getElementById('progressPercent'),
  progressBar: document.getElementById('progressBar'),
  tabTime: document.getElementById('tabTime'),
  tabComparisons: document.getElementById('tabComparisons'),
  logScaleToggle: document.getElementById('logScaleToggle'),
  zoom5000Label: document.getElementById('zoom5000Label'),
  zoom5000Toggle: document.getElementById('zoom5000Toggle'),
  log2XLabel: document.getElementById('log2XLabel'),
  log2XToggle: document.getElementById('log2XToggle'),
  saveChartPngBtn: document.getElementById('saveChartPngBtn'),
  tableHeaderSize: document.getElementById('tableHeaderSize'),
  resultTableBody: document.getElementById('resultTableBody'),
  copyCsvBtn: document.getElementById('copyCsvBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  presetBtns: document.querySelectorAll('.preset-btn')
};

let chartInstance = null;

// Plugin latar belakang gelap solid agar ekspor PNG cocok untuk poster
const backgroundDarkPlugin = {
  id: 'customCanvasBackgroundColor',
  beforeDraw(chart) {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
};

// =========================================================
// 3. UTILITAS TAMPILAN & PEMBANGUN INPUT
// =========================================================

function tampilkanAlert(pesan, tipe = 'info') {
  dom.alertBox.textContent = pesan;
  dom.alertBox.className = `alert-box ${tipe}`;
}

function sembunyikanAlert() {
  dom.alertBox.className = 'alert-box hidden';
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatWaktuRun(dateObj) {
  const pad = (v) => String(v).padStart(2, '0');
  return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} ${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}:${pad(dateObj.getSeconds())}`;
}

function bangunTeksGabungan() {
  if (!appState.dataset.length) {
    appState.combinedText = '';
    dom.datasetBadge.textContent = 'data.js kosong / tidak terbaca';
    return;
  }
  appState.combinedText = appState.dataset
    .map((item) => item.description || '')
    .filter(Boolean)
    .join(' ');
  dom.datasetBadge.textContent = `${appState.dataset.length} destinasi siap`;
}

function ambilTeksDataset(panjangN) {
  if (!appState.combinedText) {
    return null;
  }
  let teks = appState.combinedText;
  while (teks.length < panjangN) {
    teks += ' ' + appState.combinedText;
  }
  return teks.slice(0, panjangN);
}

/**
 * Mengatur ulang kotak pola secara otomatis saat skenario atau eksperimen diganti.
 * Worst Case selalu mengunci pola sintetis; Best/Average Case memulihkan kata fasilitas terakhir.
 */
function perbaruiStatusPolaUI() {
  const skenario = dom.scenarioSelect.value;
  const eksperimen = dom.experimentSelect.value;

  // Tampilkan toggle grafik sesuai mode eksperimen aktif
  if (eksperimen === 'A') {
    dom.zoom5000Label.classList.remove('hidden');
    dom.log2XLabel.classList.add('hidden');
    dom.inputSizeInput.readOnly = false;
  } else {
    dom.zoom5000Label.classList.add('hidden');
    dom.log2XLabel.classList.remove('hidden');
    dom.inputSizeInput.value = N_TETAP_EKSPERIMEN_B;
    dom.inputSizeInput.readOnly = true;
  }

  if (skenario === 'worst') {
    dom.patternInput.value = eksperimen === 'A' ? 'aaaaab' : 'a^(m-1)b';
    dom.patternInput.readOnly = true;
    dom.presetBtns.forEach((b) => {
      b.disabled = true;
    });
    dom.patternHint.textContent =
      eksperimen === 'A'
        ? 'Terkunci otomatis untuk Worst Case: pola sintetis "aaaaab".'
        : 'Terkunci otomatis untuk Worst Case: pola sintetis a^(m-1)b untuk m = 2..128.';
  } else {
    dom.patternInput.readOnly = false;
    dom.patternInput.value = appState.lastFacilityPattern || 'parkir';
    dom.presetBtns.forEach((b) => {
      b.disabled = false;
    });
    if (eksperimen === 'B' && skenario === 'average') {
      dom.patternHint.textContent =
        'Eksperimen B (Average Case): pola dibuat dari kata fasilitas yang diulang hingga panjang m.';
    } else {
      dom.patternHint.textContent = 'Pilih cepat atau ketik kata kunci fasilitas.';
    }
  }
}

function bentukPolaDenganPanjang(polaDasar, targetM) {
  const bersih = polaDasar.trim().toLowerCase() || 'parkir';
  let hasil = '';
  while (hasil.length < targetM) {
    hasil += bersih;
  }
  return hasil.slice(0, targetM);
}

function siapkanDataUji(n, mOverride = null) {
  const skenario = dom.scenarioSelect.value;
  let pola =
    skenario === 'worst'
      ? 'aaaaab'
      : (dom.patternInput.value.trim().toLowerCase() || appState.lastFacilityPattern || 'parkir');

  if (mOverride !== null) {
    if (skenario === 'worst') {
      pola = 'a'.repeat(mOverride - 1) + 'b';
    } else if (skenario === 'best') {
      pola = 'p'.repeat(mOverride);
    } else {
      pola = bentukPolaDenganPanjang(appState.lastFacilityPattern || pola, mOverride);
    }
  } else if (skenario === 'worst') {
    pola = 'aaaaab';
  }

  if (skenario === 'best') {
    return { teks: 'z'.repeat(n), pola, labelSkenario: 'Best Case' };
  }
  if (skenario === 'worst') {
    return { teks: 'a'.repeat(n), pola, labelSkenario: 'Worst Case' };
  }

  const teksAsli = ambilTeksDataset(n);
  if (!teksAsli) {
    return { error: 'Dataset DATA_WISATA dari data.js kosong atau belum dimuat.' };
  }
  return { teks: teksAsli, pola, labelSkenario: 'Average Case' };
}

// =========================================================
// 4. PENGUKURAN WAKTU & BENCHMARK ASYNC
// =========================================================

/**
 * 5 kali warm-up, lalu K kali ulang.
 * Jika total waktu < 0.01 ms, gandakan batch pemanggilan agar pengukuran akurat.
 */
function ukurEksekusi(fn, teks, pola, kLoop) {
  for (let w = 0; w < 5; w++) {
    fn(teks, pola);
  }

  let batch = 1;
  let totalMs = 0;
  let hasilTerakhir = null;

  while (true) {
    const mulai = performance.now();
    for (let k = 0; k < kLoop * batch; k++) {
      hasilTerakhir = fn(teks, pola);
    }
    totalMs = performance.now() - mulai;

    if (totalMs >= 0.01 || batch >= 4096) {
      break;
    }
    batch *= 2;
  }

  return {
    rataRataMs: totalMs / (kLoop * batch),
    hasil: hasilTerakhir
  };
}

function validasiInputUmum() {
  const nRaw = dom.inputSizeInput.value.trim();
  const kRaw = dom.loopKInput.value.trim();
  const skenario = dom.scenarioSelect.value;
  const pola = dom.patternInput.value.trim().toLowerCase();

  if (!nRaw || isNaN(Number(nRaw))) {
    return { error: 'Input Size (n) harus berupa angka yang valid.' };
  }
  const n = parseInt(nRaw, 10);
  if (n < 10) {
    return { error: 'Input Size (n) minimal 10 karakter.' };
  }

  if (!kRaw || isNaN(Number(kRaw))) {
    return { error: 'Nilai K (Loop) harus berupa angka.' };
  }
  const kLoop = parseInt(kRaw, 10);
  if (kLoop < 1) {
    return { error: 'Nilai K (Loop) minimal 1.' };
  }

  if (!pola) {
    return { error: 'Kata kunci pola tidak boleh kosong.' };
  }
  if (skenario !== 'worst' && pola.length > n) {
    return { error: `Panjang pola (${pola.length}) melebihi Input Size (${n}).` };
  }

  return { n, kLoop, pola };
}

function aturStatusSibuk(sibuk) {
  appState.isRunning = sibuk;
  dom.btnRunIter.disabled = sibuk;
  dom.btnRunRec.disabled = sibuk;
  dom.btnRunBoth.disabled = sibuk;
  dom.btnRunAll.disabled = sibuk;
  dom.btnReset.disabled = sibuk;
}

function perbaruiProgress(selesai, total, teksLabel) {
  dom.progressWrap.classList.remove('hidden');
  const persen = Math.round((selesai / total) * 100);
  dom.progressText.textContent = teksLabel;
  dom.progressPercent.textContent = `${persen}%`;
  dom.progressBar.style.width = `${persen}%`;
}

async function jalankanSeri(modeAlgoritma, daftarTitik) {
  if (appState.isRunning) return;
  sembunyikanAlert();

  const valid = validasiInputUmum();
  if (valid.error) {
    tampilkanAlert(valid.error, 'error');
    return;
  }

  const eksperimen = dom.experimentSelect.value;
  const waktuRunLabel = formatWaktuRun(new Date());
  aturStatusSibuk(true);
  let detailTerakhir = null;

  try {
    for (let idx = 0; idx < daftarTitik.length; idx++) {
      const titik = daftarTitik[idx];
      const nUji = eksperimen === 'A' ? titik : N_TETAP_EKSPERIMEN_B;
      const mOverride = eksperimen === 'B' ? titik : null;

      perbaruiProgress(
        idx,
        daftarTitik.length,
        eksperimen === 'A' ? `Menguji n = ${nUji}...` : `Menguji m = ${titik} (n = ${nUji})...`
      );

      await new Promise((r) => setTimeout(r, 0));

      const dataUji = siapkanDataUji(nUji, mOverride);
      if (dataUji.error) {
        tampilkanAlert(dataUji.error, 'error');
        break;
      }

      let waktuIter = null;
      let waktuRec = null;
      let hasilIter = null;
      let hasilRec = null;
      let recStackLimit = false;

      if (modeAlgoritma === 'iter' || modeAlgoritma === 'both') {
        const ukurI = ukurEksekusi(naiveIteratif, dataUji.teks, dataUji.pola, valid.kLoop);
        waktuIter = ukurI.rataRataMs;
        hasilIter = ukurI.hasil;
      }

      if (modeAlgoritma === 'rec' || modeAlgoritma === 'both') {
        if (nUji > BATAS_AMAN_REKURSIF) {
          recStackLimit = true;
        } else {
          try {
            const ukurR = ukurEksekusi(naiveRekursif, dataUji.teks, dataUji.pola, valid.kLoop);
            waktuRec = ukurR.rataRataMs;
            hasilRec = ukurR.hasil;
          } catch (err) {
            if (err instanceof RangeError) {
              recStackLimit = true;
            } else {
              tampilkanAlert(`Error pada rekursif: ${err.message}`, 'error');
            }
          }
        }
      }

      let statusLabel = 'Selesai';
      if (recStackLimit && modeAlgoritma === 'rec') {
        statusLabel = 'N/A (batas stack)';
      } else if (recStackLimit && modeAlgoritma === 'both') {
        statusLabel = 'Rek: N/A (batas stack)';
      } else if (hasilIter && hasilRec) {
        const sama =
          hasilIter.jumlah === hasilRec.jumlah &&
          hasilIter.perbandingan === hasilRec.perbandingan &&
          JSON.stringify(hasilIter.indeks) === JSON.stringify(hasilRec.indeks);
        statusLabel = sama ? 'Identik' : 'Beda';
      }

      const ref = hasilIter || hasilRec;
      const rekaman = {
        eksperimen,
        axisValue: eksperimen === 'A' ? nUji : dataUji.pola.length,
        n: nUji,
        m: dataUji.pola.length,
        pola: dataUji.pola,
        skenario: dataUji.labelSkenario,
        kLoop: valid.kLoop,
        waktuRun: waktuRunLabel,
        iterMs: waktuIter,
        recMs: waktuRec,
        recStackLimit,
        compIter: hasilIter ? hasilIter.perbandingan : null,
        compRec: hasilRec ? hasilRec.perbandingan : null,
        jumlah: ref ? ref.jumlah : 0,
        status: statusLabel
      };

      const adaIdx = appState.records.findIndex(
        (r) => r.eksperimen === rekaman.eksperimen && r.axisValue === rekaman.axisValue
      );
      if (adaIdx !== -1) {
        appState.records[adaIdx] = rekaman;
      } else {
        appState.records.push(rekaman);
      }

      if (ref) {
        detailTerakhir = {
          teks: dataUji.teks,
          pola: dataUji.pola,
          indeks: ref.indeks,
          skenario: dataUji.labelSkenario
        };
      }
    }

    perbaruiProgress(daftarTitik.length, daftarTitik.length, 'Benchmark selesai.');
    appState.records.sort((a, b) => a.axisValue - b.axisValue);
    renderTabel();
    renderGrafik();

    if (detailTerakhir) {
      renderHighlightTeks(detailTerakhir.teks, detailTerakhir.pola, detailTerakhir.indeks);
      // Untuk Average Case, selalu gunakan kata fasilitas asli dari dataset
      const polaFasilitasAsli = appState.lastFacilityPattern || 'parkir';
      renderDaftarPariwisata(polaFasilitasAsli, detailTerakhir.skenario);
    }
  } finally {
    aturStatusSibuk(false);
    setTimeout(() => {
      dom.progressWrap.classList.add('hidden');
    }, 800);
  }
}

// =========================================================
// 5. RENDER HIGHLIGHT MAGENTA, PARIWISATA, TABEL & GRAFIK
// =========================================================

function renderHighlightTeks(teks, pola, daftarIndeks) {
  const maksTampil = 2500;
  const potongan = teks.slice(0, maksTampil);
  const indeksAktif = daftarIndeks.filter((idx) => idx + pola.length <= potongan.length);

  let html = '';
  let kursor = 0;

  for (const pos of indeksAktif) {
    if (pos < kursor) continue;
    html += escapeHtml(potongan.slice(kursor, pos));
    html += `<mark class="hl-match">${escapeHtml(potongan.slice(pos, pos + pola.length))}</mark>`;
    kursor = pos + pola.length;
  }
  html += escapeHtml(potongan.slice(kursor));
  if (teks.length > maksTampil) {
    html += `<span class="helper-text"> ... (ditampilkan ${maksTampil} dari ${teks.length} karakter)</span>`;
  }

  dom.highlightContainer.innerHTML = html || escapeHtml(potongan);
  const labelPola = pola.length > 20 ? `Pola sepanjang ${pola.length} karakter` : `Pola "${pola}"`;
  dom.highlightMeta.textContent = `${labelPola} · ${daftarIndeks.length} kemunculan`;
}

function renderDaftarPariwisata(pola, labelSkenario) {
  if (labelSkenario !== 'Average Case' || !appState.dataset.length) {
    dom.tourismCountBadge.textContent = 'Mode sintetis';
    dom.tourismResults.innerHTML =
      '<div class="empty-state">Daftar destinasi pariwisata hanya ditampilkan pada skenario Average Case (data asli).</div>';
    return;
  }

  const cocokDestinasi = [];
  for (const item of appState.dataset) {
    const hasil = naiveIteratif(item.description, pola);
    if (hasil.jumlah > 0) {
      cocokDestinasi.push({ ...item, jumlah: hasil.jumlah, indeks: hasil.indeks });
    }
  }

  dom.tourismCountBadge.textContent = `${cocokDestinasi.length} destinasi`;

  if (!cocokDestinasi.length) {
    dom.tourismResults.innerHTML = `<div class="empty-state">Tidak ditemukan destinasi yang memuat kata "${escapeHtml(pola)}".</div>`;
    return;
  }

  dom.tourismResults.innerHTML = cocokDestinasi
    .slice(0, 30)
    .map((d) => {
      const posAwal = d.indeks[0];
      const mulai = Math.max(0, posAwal - 45);
      const akhir = Math.min(d.description.length, posAwal + pola.length + 75);
      const cuplikan = d.description.slice(mulai, akhir);
      const sebelum = escapeHtml(cuplikan.slice(0, posAwal - mulai));
      const kata = escapeHtml(cuplikan.slice(posAwal - mulai, posAwal - mulai + pola.length));
      const sesudah = escapeHtml(cuplikan.slice(posAwal - mulai + pola.length));

      return `
        <div class="tourism-item">
          <div class="tourism-item-title">${escapeHtml(d.nama)} (${d.jumlah}x)</div>
          <div class="tourism-item-meta">${escapeHtml(d.kategori)} · ${escapeHtml(d.kota)}</div>
          <div class="tourism-item-desc">...${sebelum}<mark class="hl-match">${kata}</mark>${sesudah}...</div>
        </div>
      `;
    })
    .join('');
}

function renderTabel() {
  const eksperimen = dom.experimentSelect.value;
  dom.tableHeaderSize.textContent = eksperimen === 'A' ? 'Input Size (n)' : 'Panjang Pola (m)';

  const barisAktif = appState.records.filter((r) => r.eksperimen === eksperimen);
  if (!barisAktif.length) {
    dom.resultTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-cell">
          Belum ada data rekaman. Pilih skenario dan jalankan pengujian pada Panel Eksperimen.
        </td>
      </tr>`;
    return;
  }

  dom.resultTableBody.innerHTML = barisAktif
    .map((r) => {
      const iterStr = r.iterMs !== null ? r.iterMs.toFixed(4) : '-';
      const recStr = r.recStackLimit
        ? 'N/A (batas stack)'
        : r.recMs !== null
          ? r.recMs.toFixed(4)
          : '-';
      const compIStr = r.compIter !== null ? r.compIter : '-';
      const compRStr = r.recStackLimit ? 'N/A (batas stack)' : r.compRec !== null ? r.compRec : '-';

      let statusClass = 'status-ok';
      if (r.status.includes('N/A')) statusClass = 'status-warn';
      if (r.status === 'Beda') statusClass = 'status-err';

      return `
        <tr>
          <td><strong>${r.axisValue}</strong></td>
          <td class="text-mint">${iterStr}</td>
          <td class="text-yellow">${recStr}</td>
          <td>${compIStr}</td>
          <td>${compRStr}</td>
          <td>${r.jumlah}</td>
          <td class="${statusClass}">${r.status}</td>
        </tr>
      `;
    })
    .join('');
}

function renderGrafik() {
  const eksperimen = dom.experimentSelect.value;
  const pakaiLog = dom.logScaleToggle.checked;
  const zoom5000 = eksperimen === 'A' && dom.zoom5000Toggle.checked;
  const pakaiLog2X = eksperimen === 'B' && dom.log2XToggle.checked;
  const ctx = document.getElementById('benchmarkChart').getContext('2d');
  const isWaktu = appState.chartTab === 'time';

  const dataAktif = appState.records.filter((r) => {
    if (r.eksperimen !== eksperimen) return false;
    if (zoom5000 && r.axisValue > 5000) return false;
    return true;
  });

  const dataIter = [];
  const dataRec = [];

  for (const r of dataAktif) {
    const valIter = isWaktu ? r.iterMs : r.compIter;
    if (valIter !== null && (!pakaiLog || valIter > 0)) {
      dataIter.push({
        x: r.axisValue,
        y: Number(valIter.toFixed ? valIter.toFixed(5) : valIter)
      });
    }

    if (!r.recStackLimit) {
      const valRec = isWaktu ? r.recMs : r.compRec;
      if (valRec !== null && (!pakaiLog || valRec > 0)) {
        dataRec.push({
          x: r.axisValue,
          y: Number(valRec.toFixed ? valRec.toFixed(5) : valRec)
        });
      }
    }
  }

  if (chartInstance) {
    chartInstance.destroy();
  }

  let xScaleConfig;
  if (eksperimen === 'A') {
    xScaleConfig = {
      type: pakaiLog ? 'logarithmic' : 'linear',
      min: zoom5000 ? (pakaiLog ? 100 : 0) : undefined,
      max: zoom5000 ? 5000 : undefined,
      ticks: {
        color: '#94a3b8',
        callback: (val) => Number(val).toString()
      },
      grid: { color: 'rgba(148, 163, 184, 0.12)' },
      title: {
        display: true,
        color: '#cbd5e1',
        text: zoom5000 ? 'Input Size (n karakter, Zoom 0–5000)' : 'Input Size (n karakter)'
      }
    };
  } else if (pakaiLog2X) {
    xScaleConfig = {
      type: 'logarithmic',
      min: 2,
      max: 128,
      afterBuildTicks: (axis) => {
        axis.ticks = DERET_EKSPERIMEN_B_M.map((v) => ({ value: v }));
      },
      ticks: {
        color: '#94a3b8',
        callback: (val) => String(val)
      },
      grid: { color: 'rgba(148, 163, 184, 0.12)' },
      title: {
        display: true,
        color: '#cbd5e1',
        text: 'Panjang Pola m (skala log2, n = 5000)'
      }
    };
  } else {
    xScaleConfig = {
      type: 'linear',
      min: 2,
      max: 128,
      ticks: {
        color: '#94a3b8',
        callback: (val) => String(val)
      },
      grid: { color: 'rgba(148, 163, 184, 0.12)' },
      title: {
        display: true,
        color: '#cbd5e1',
        text: 'Panjang Pola m (skala linear, n = 5000)'
      }
    };
  }

  chartInstance = new Chart(ctx, {
    type: 'scatter',
    plugins: [backgroundDarkPlugin],
    data: {
      datasets: [
        {
          label: isWaktu ? 'Iteratif (ms)' : 'Perbandingan Iteratif',
          data: dataIter,
          showLine: true,
          borderColor: '#34d399',
          backgroundColor: 'rgba(52, 211, 153, 0.16)',
          borderWidth: 2.5,
          tension: 0.15,
          pointRadius: 4
        },
        {
          label: isWaktu ? 'Rekursif (ms)' : 'Perbandingan Rekursif',
          data: dataRec,
          showLine: true,
          borderColor: '#fbbf24',
          backgroundColor: 'rgba(251, 191, 36, 0.16)',
          borderWidth: 2.5,
          tension: 0.15,
          pointRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'nearest', intersect: false },
      plugins: {
        legend: { labels: { color: '#f8fafc' } },
        tooltip: {
          callbacks: {
            label: (ctxTip) => {
              const axisLabel = eksperimen === 'A' ? 'n' : 'm';
              return `${ctxTip.dataset.label} (${axisLabel}=${ctxTip.parsed.x}): ${ctxTip.parsed.y}`;
            }
          }
        }
      },
      scales: {
        x: xScaleConfig,
        y: {
          type: pakaiLog ? 'logarithmic' : 'linear',
          beginAtZero: !pakaiLog,
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(148, 163, 184, 0.12)' },
          title: {
            display: true,
            color: '#cbd5e1',
            text: isWaktu ? 'Average Execution Time (ms)' : 'Jumlah Perbandingan Karakter'
          }
        }
      }
    }
  });
}

// =========================================================
// 6. EKSPOR CSV & SELF-TEST (8 TEST CASE)
// =========================================================

function buatKontenCsv() {
  const eksperimen = dom.experimentSelect.value;
  const barisAktif = appState.records.filter((r) => r.eksperimen === eksperimen);
  if (!barisAktif.length) return null;

  const headerKolom = eksperimen === 'A' ? 'input_size_n' : 'panjang_pola_m';
  const header = `Eksperimen,Skenario,Pola,K,Waktu Run,${headerKolom},iterative_ms,recursive_ms,perbandingan_iter,perbandingan_rek,jumlah_kemunculan,status`;

  const isi = barisAktif.map((r) =>
    [
      r.eksperimen,
      r.skenario,
      r.pola,
      r.kLoop,
      r.waktuRun,
      r.axisValue,
      r.iterMs !== null ? r.iterMs.toFixed(5) : '',
      r.recStackLimit ? 'N/A (batas stack)' : r.recMs !== null ? r.recMs.toFixed(5) : '',
      r.compIter !== null ? r.compIter : '',
      r.recStackLimit ? 'N/A (batas stack)' : r.compRec !== null ? r.compRec : '',
      r.jumlah,
      r.status
    ].join(',')
  );

  return [header, ...isi].join('\n');
}

/**
 * 8 test case untuk memverifikasi keluaran naiveIteratif === naiveRekursif.
 */
function runSelfTest() {
  const kasusUji = [
    { nama: '1. Kecocokan tunggal di tengah', teks: 'wisata pantai indah dengan parkir luas', pola: 'parkir', harapJumlah: 1 },
    { nama: '2. Beberapa kecocokan', teks: 'area parkir motor dan area parkir mobil', pola: 'parkir', harapJumlah: 2 },
    { nama: '3. Pola tumpang tindih (overlapping)', teks: 'aaaa', pola: 'aa', harapJumlah: 3 },
    { nama: '4. Pola di awal dan akhir', teks: 'tiket masuk wisata termasuk tiket wahana', pola: 'tiket', harapJumlah: 2 },
    { nama: '5. Tidak ditemukan (Best Case)', teks: 'zzzzzzzzzz', pola: 'toilet', harapJumlah: 0 },
    { nama: '6. Worst Case mini', teks: 'aaaaaaaaab', pola: 'aaab', harapJumlah: 1 },
    { nama: '7. Pola lebih panjang dari teks', teks: 'abc', pola: 'abcdef', harapJumlah: 0 },
    { nama: '8. Pola kosong', teks: 'destinasi wisata', pola: '', harapJumlah: 0 }
  ];

  let lulus = 0;
  for (const tc of kasusUji) {
    const resIter = naiveIteratif(tc.teks, tc.pola);
    const resRec = naiveRekursif(tc.teks, tc.pola);

    const identik =
      resIter.jumlah === resRec.jumlah &&
      resIter.perbandingan === resRec.perbandingan &&
      JSON.stringify(resIter.indeks) === JSON.stringify(resRec.indeks) &&
      resIter.jumlah === tc.harapJumlah;

    if (identik) {
      lulus++;
    } else {
      console.error('Gagal Self-Test:', tc.nama, { resIter, resRec });
    }
  }

  const semuaLulus = lulus === kasusUji.length;
  dom.selfTestStatus.textContent = `${lulus}/${kasusUji.length} Lulus`;
  dom.selfTestStatus.style.color = semuaLulus ? '#34d399' : '#f87171';
  return semuaLulus;
}

// =========================================================
// 7. EVENT LISTENERS & INISIALISASI
// =========================================================

dom.experimentSelect.addEventListener('change', () => {
  perbaruiStatusPolaUI();
  renderTabel();
  renderGrafik();
});

dom.scenarioSelect.addEventListener('change', perbaruiStatusPolaUI);

dom.patternInput.addEventListener('input', () => {
  if (dom.scenarioSelect.value !== 'worst' && !dom.patternInput.readOnly) {
    const nilai = dom.patternInput.value.trim().toLowerCase();
    if (nilai) {
      appState.lastFacilityPattern = nilai;
    }
  }
});

dom.presetBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!dom.patternInput.readOnly) {
      dom.patternInput.value = btn.dataset.pattern;
      appState.lastFacilityPattern = btn.dataset.pattern;
    }
  });
});

dom.btnRunIter.addEventListener('click', () => {
  const titik =
    dom.experimentSelect.value === 'A'
      ? parseInt(dom.inputSizeInput.value, 10)
      : dom.scenarioSelect.value === 'worst'
        ? 6
        : Math.max(2, dom.patternInput.value.trim().length || 6);
  jalankanSeri('iter', [titik]);
});

dom.btnRunRec.addEventListener('click', () => {
  const titik =
    dom.experimentSelect.value === 'A'
      ? parseInt(dom.inputSizeInput.value, 10)
      : dom.scenarioSelect.value === 'worst'
        ? 6
        : Math.max(2, dom.patternInput.value.trim().length || 6);
  jalankanSeri('rec', [titik]);
});

dom.btnRunBoth.addEventListener('click', () => {
  const titik =
    dom.experimentSelect.value === 'A'
      ? parseInt(dom.inputSizeInput.value, 10)
      : dom.scenarioSelect.value === 'worst'
        ? 6
        : Math.max(2, dom.patternInput.value.trim().length || 6);
  jalankanSeri('both', [titik]);
});

dom.btnRunAll.addEventListener('click', () => {
  const deret = dom.experimentSelect.value === 'A' ? DERET_EKSPERIMEN_A : DERET_EKSPERIMEN_B_M;
  jalankanSeri('both', deret);
});

dom.btnReset.addEventListener('click', () => {
  appState.records = [];
  renderTabel();
  renderGrafik();
  dom.highlightContainer.textContent =
    'Jalankan pengujian untuk melihat teks uji beserta sorotan magenta pada setiap kemunculan pola.';
  dom.highlightMeta.textContent = 'Belum ada eksekusi';
  dom.tourismResults.innerHTML =
    '<div class="empty-state">Pilih skenario Average Case dan jalankan pengujian untuk melihat daftar destinasi wisata.</div>';
  dom.tourismCountBadge.textContent = '0 destinasi';
  tampilkanAlert('Grafik dan tabel telah direset.', 'info');
});

dom.tabTime.addEventListener('click', () => {
  appState.chartTab = 'time';
  dom.tabTime.classList.add('active');
  dom.tabComparisons.classList.remove('active');
  renderGrafik();
});

dom.tabComparisons.addEventListener('click', () => {
  appState.chartTab = 'comparisons';
  dom.tabComparisons.classList.add('active');
  dom.tabTime.classList.remove('active');
  renderGrafik();
});

dom.logScaleToggle.addEventListener('change', renderGrafik);
dom.zoom5000Toggle.addEventListener('change', renderGrafik);
dom.log2XToggle.addEventListener('change', renderGrafik);

dom.saveChartPngBtn.addEventListener('click', () => {
  if (!chartInstance) {
    tampilkanAlert('Grafik belum tersedia untuk disimpan.', 'warning');
    return;
  }
  const url = chartInstance.toBase64Image('image/png', 1);
  const link = document.createElement('a');
  link.href = url;
  link.download = `grafik_naive_eksperimen_${dom.experimentSelect.value}_${appState.chartTab}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  tampilkanAlert('Grafik PNG berlatar gelap berhasil disimpan.', 'success');
});

dom.copyCsvBtn.addEventListener('click', async () => {
  const csv = buatKontenCsv();
  if (!csv) {
    tampilkanAlert('Belum ada data di tabel untuk disalin.', 'warning');
    return;
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(csv);
    } else {
      const ta = document.createElement('textarea');
      ta.value = csv;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    tampilkanAlert('Data tabel berhasil disalin ke clipboard (CSV).', 'success');
  } catch {
    tampilkanAlert('Gagal menyalin otomatis ke clipboard.', 'error');
  }
});

dom.exportCsvBtn.addEventListener('click', () => {
  const csv = buatKontenCsv();
  if (!csv) {
    tampilkanAlert('Belum ada data di tabel untuk diekspor.', 'warning');
    return;
  }
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `benchmark_naive_eksperimen_${dom.experimentSelect.value}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
});

dom.btnSelfTest.addEventListener('click', () => {
  const lulus = runSelfTest();
  tampilkanAlert(
    lulus
      ? 'Self-Test: seluruh 8 kasus uji lulus (Iteratif === Rekursif).'
      : 'Self-Test: ada kasus yang gagal, silakan periksa console.',
    lulus ? 'success' : 'error'
  );
});

// Inisialisasi saat halaman dibuka
bangunTeksGabungan();
perbaruiStatusPolaUI();
renderTabel();
renderGrafik();
runSelfTest();