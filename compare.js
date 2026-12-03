// compare.js: two tracked swings side by side, kept in sync by swing position (P1-P10).
// "Mine" (A) drives playback and scrubbing; the reference (B) follows via a time map built from
// the positions both swings have. Between matching positions B is stretched or squeezed to fit.

const $ = s => document.querySelector(s);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
const fmtTime = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

let ctx = null, Pose = null, wired = false;
let A = null, B = null;               // { analysis, club, view, name, id }
const urls = { A: null, B: null };
let common = [];
let fps = 30;
let overlayOn = true;
let vA, vB, cA, cB;

// ------------------------------------------------------------------ entry points
export async function openCompare(c) {
  ctx = c;
  Pose = c.Pose;
  fps = c.fps || 30;
  wire();

  A = { analysis: c.mine.analysis, club: c.mine.club || {}, view: c.mine.view, name: 'Mine', id: c.mine.id };
  B = null;
  setVideo('A', c.mine.blob);
  setVideo('B', null);
  $('#cmpLabelB').textContent = 'Reference';
  await populatePicker();
  refresh();
  c.show('compare');
  requestAnimationFrame(refresh); // the screen was hidden while the videos loaded, so lay out and draw once it's visible
}

export function closeCompare() {
  if (!wired) return;
  vA.pause();
  setVideo('A', null);
  setVideo('B', null);
  A = B = null;
}

// ------------------------------------------------------------------ setup
function wire() {
  if (wired) return;
  wired = true;
  vA = $('#cmpVideoA'); vB = $('#cmpVideoB');
  cA = $('#cmpPoseA'); cB = $('#cmpPoseB');

  vA.addEventListener('loadedmetadata', refresh);
  vB.addEventListener('loadedmetadata', refresh);
  vA.addEventListener('seeked', tick);
  vA.addEventListener('timeupdate', tick);
  vB.addEventListener('seeked', () => draw('B'));
  vA.addEventListener('play', () => { $('#cmpPlay').textContent = '❚❚'; });
  vA.addEventListener('pause', () => { $('#cmpPlay').textContent = '▶'; });
  vA.addEventListener('ended', () => { $('#cmpPlay').textContent = '▶'; });
  window.addEventListener('resize', drawBoth);

  // While playing, follow every decoded frame of A so B stays locked to it.
  if ('requestVideoFrameCallback' in vA) {
    const loop = () => { tick(); vA.requestVideoFrameCallback(loop); };
    vA.requestVideoFrameCallback(loop);
  }

  $('#cmpPlay').onclick = () => {
    if (!vA.getAttribute('src')) return;
    if (vA.paused) {
      if (vA.ended || vA.currentTime >= vA.duration - 0.05) vA.currentTime = 0;
      vA.playbackRate = Number($('#cmpSpeed').value);
      vA.play().catch(() => {});
    } else {
      vA.pause();
    }
  };
  $('#cmpSpeed').onchange = () => { vA.playbackRate = Number($('#cmpSpeed').value); };
  $('#cmpSeek').oninput = e => { vA.pause(); vA.currentTime = Number(e.target.value); };
  $('#cmpStepBack').onclick = () => step(-1);
  $('#cmpStepFwd').onclick = () => step(1);
  $('#cmpPicker').onchange = e => loadReference(e.target.value);
  $('#cmpOverlay').onchange = e => { overlayOn = e.target.checked; drawBoth(); };
}

function setVideo(which, blob) {
  const v = which === 'A' ? vA : vB;
  if (urls[which]) URL.revokeObjectURL(urls[which]);
  urls[which] = blob ? URL.createObjectURL(blob) : null;
  if (urls[which]) {
    v.src = urls[which];
  } else {
    v.removeAttribute('src');
  }
  v.load();
}

async function populatePicker() {
  const sel = $('#cmpPicker');
  let items = [];
  try {
    items = (await ctx.Store.listSwings()).filter(s => s.hasVideo && s.hasAnalysis && s.id !== A.id);
  } catch (e) { console.error(e); }
  sel.innerHTML =
    `<option value="">${items.length ? 'Choose a saved swing…' : 'No other tracked swings saved yet'}</option>` +
    items.map(s => `<option value="${esc(s.id)}">${esc(s.name)} · ${esc(s.view)}${s.tempo ? ` · ${s.tempo.toFixed(1)}:1` : ''}</option>`).join('');
  sel.value = '';
}

async function loadReference(id) {
  if (!id) {
    B = null;
    setVideo('B', null);
    $('#cmpLabelB').textContent = 'Reference';
    refresh();
    return;
  }
  try {
    const rec = await ctx.Store.getSwing(id);
    if (!rec || !rec.blob || !rec.analysis) {
      $('#cmpNotice').textContent = 'That swing has no stored video or tracking.';
      return;
    }
    Pose.migrateLegacy(rec.analysis, rec.club);
    B = { analysis: rec.analysis, club: rec.club || {}, view: rec.meta.view, name: rec.meta.name, id };
    $('#cmpLabelB').textContent = rec.meta.name;
    setVideo('B', rec.blob);
    refresh();
  } catch (e) {
    console.error(e);
    $('#cmpNotice').textContent = 'Could not load that swing: ' + e.message;
  }
}

// ------------------------------------------------------------------ sync + playback
function syncB() {
  if (!B || !vB.getAttribute('src')) return;
  const target = clamp(Pose.mapTime(common, 'a', 'b', vA.currentTime), 0, vB.duration || 0);
  if (Math.abs(vB.currentTime - target) > 0.5 / fps) vB.currentTime = target;
}

function tick() {
  if (!A) return;
  updateTimeUi();
  syncB();
  drawBoth();
}

function seekA(t) {
  vA.pause();
  vA.currentTime = clamp(t, 0, vA.duration || t);
}

function step(dir) {
  if (!vA.getAttribute('src')) return;
  vA.pause();
  const n = Math.floor(vA.currentTime * fps + 1e-3) + dir;
  vA.currentTime = clamp((n + 0.5) / fps, 0, vA.duration || 0);
}

function updateTimeUi() {
  $('#cmpSeek').max = vA.duration || 100;
  if (vA.duration) $('#cmpSeek').value = vA.currentTime;
  $('#cmpTime').textContent = `${fmtTime(vA.currentTime)} / ${fmtTime(vA.duration)}`;
}

// ------------------------------------------------------------------ drawing
function draw(which) {
  const S = which === 'A' ? A : B;
  const v = which === 'A' ? vA : vB;
  const c = which === 'A' ? cA : cB;
  if (!S || !v.getAttribute('src')) { Pose.clearPose(c); return; }
  if (!overlayOn) { Pose.clearPose(c); return; }
  Pose.drawPose(v, c, { analysis: S.analysis, club: S.club, view: S.view, fps });
}
function drawBoth() { draw('A'); draw('B'); }

// ------------------------------------------------------------------ UI
function refresh() {
  if (!A) return;
  common = B ? Pose.commonPositions(A.analysis.phases, B.analysis.phases) : [];
  renderPositions();
  renderNotice();
  renderTable();
  updateTimeUi();
  drawBoth();
  syncB();
}

function renderPositions() {
  const row = $('#cmpPositions');
  row.innerHTML = '';
  common.forEach(c => {
    const b = document.createElement('button');
    b.className = 'phaseButton';
    b.textContent = c.key;
    b.onclick = () => seekA(c.a);
    row.appendChild(b);
  });
}

function renderNotice() {
  const el = $('#cmpNotice');
  if (!B) { el.textContent = 'Pick a reference swing below. It has to be saved with tracking.'; return; }
  const msgs = [];
  if (common.length === 0) {
    msgs.push('These swings share no tracked positions, so they can only play side by side at the same speed. Run tracking on both and set positions.');
  } else if (common.length === 1) {
    msgs.push(`Only ${common[0].key} matches, so the swings start together but then run at their own speeds.`);
  } else {
    msgs.push(`Synced on ${common.map(c => c.key).join(', ')}. The reference is stretched to match your timing between them.`);
  }
  if (A.view !== B.view) {
    msgs.push(`Different camera views (${A.view || '?'} vs ${B.view || '?'}), so body measurements aren’t comparable.`);
  }
  el.textContent = msgs.join(' ');
}

function metricsFor(side) {
  const S = side === 'A' ? A : B;
  const v = side === 'A' ? vA : vB;
  if (!S) return null;
  const aspect = v.videoWidth ? v.videoWidth / v.videoHeight : S.analysis.aspect || 1;
  return Pose.computeMetrics({
    frames: S.analysis.frames || [], phases: S.analysis.phases || [],
    view: S.view, club: S.club, aspect,
  });
}

function renderTable() {
  const el = $('#cmpTable');
  const mA = metricsFor('A'), mB = metricsFor('B');
  const tempo = S => (S && S.analysis.tempo ? `${S.analysis.tempo.ratio.toFixed(1)}:1` : '–');

  const rows = new Map(); // label|unit -> { label, unit, signed, A:{}, B:{} }
  for (const [side, m] of [['A', mA], ['B', mB]]) {
    for (const r of (m && m.rows) || []) {
      const k = `${r.label}|${r.unit}`;
      if (!rows.has(k)) rows.set(k, { label: r.label, unit: r.unit, signed: r.signed, A: {}, B: {} });
      rows.get(k)[side] = r.values;
    }
  }
  if (!rows.size && !(A && A.analysis.tempo)) { el.innerHTML = ''; return; }

  const list = [...rows.values()];
  const cols = Pose.PHASE_ORDER.filter(k => list.some(r => r.A[k] != null || r.B[k] != null));
  const f = (v, signed) => {
    if (v == null) return '–';
    const n = Math.round(v);
    return (signed && n > 0 ? '+' : '') + n;
  };

  el.innerHTML =
    `<h3>Measurements</h3>` +
    `<p class="metricsNote">Tempo: <b>${tempo(A)}</b> mine${B ? ` • <b>${tempo(B)}</b> reference` : ''}. In each cell the top number is yours, the grey one below is the reference.</p>` +
    (list.length
      ? `<div class="tableScroll"><table><thead><tr><th></th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>` +
        list.map(r =>
          `<tr><th>${esc(r.label)}<small>${esc(r.unit)}</small></th>` +
          cols.map(c => `<td><b class="mine">${f(r.A[c], r.signed)}</b><span class="ref">${f(r.B[c], r.signed)}</span></td>`).join('') +
          `</tr>`).join('') +
        `</tbody></table></div>`
      : '');
}
