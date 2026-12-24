const $ = id => document.getElementById(id);

// ---------- inputs ----------

function settings() {
  return {
    model: $('algorithm').value,
    gfLow: +$('gfLow').value / 100,
    gfHigh: +$('gfHigh').value / 100,
    lastStop: +$('lastStop').value,
    waterDensity: +$('waterType').value,
    surfacePressure: +$('surfacePressure').value,
    ascentRate: +$('ascentRate').value,
    descentRate: +$('descentRate').value,
    firstLevelIncludesDescent: $('bottomTimeMode').value === 'runtime'
  };
}

function bottomGas() {
  return Deco.makeGas($('bottomO2').value, $('bottomHe').value);
}

function stageGases() {
  return [...$('stageRows').children].map(row => Deco.makeGas(
    row.querySelector('.stageO2').value,
    row.querySelector('.stageHe').value,
    { switchDepth: +row.querySelector('.stageDepth').value, maxPpO2: +row.querySelector('.stagePpo2').value }
  ));
}

function gasValid(gas) {
  return gas.o2 > 0 && gas.he >= 0 && gas.n2 >= -1e-9 && gas.o2 <= 1;
}

function updateGasValidation() {
  const env = Deco.makeEnv(settings());
  const stages = stageGases(), bottom = bottomGas();
  const badMix = [bottom, ...stages].some(gas => !gasValid(gas));
  const badStage = stages.find(gas => gas.switchDepth > Deco.modDepth(env, gas, gas.maxPpO2) + 0.05);
  const badSettings = !(env.gfLow > 0 && env.gfHigh > 0 && env.gfLow <= env.gfHigh && env.ascentRate > 0 && env.descentRate > 0 && env.surfacePressure > 0);
  let message = t('validOk');
  if (badMix) message = t('validMix');
  else if (badStage) message = t('validStage', { gas: badStage.label, depth: badStage.switchDepth, mod: Deco.modDepth(env, badStage, badStage.maxPpO2).toFixed(1) });
  else if (badSettings) message = t('validSettings');
  const bad = badMix || !!badStage || badSettings;
  $('plannerValidation').textContent = message;
  $('plannerValidation').classList.toggle('invalid', bad);
  updateGasReadout();
  $('calculatePlan').disabled = bad;
  $('simulate').disabled = bad;
  return !bad;
}

// EAD of the bottom gas at the deepest planned level.
function updateGasReadout() {
  const depths = [...$('planProfileRows').children].map(row => +row.querySelector('.planDepth').value).filter(d => d > 0);
  const gas = bottomGas();
  if (!depths.length || !gasValid(gas)) {
    $('readoutTitle').textContent = t('readoutEmpty');
    $('eadValue').textContent = '—';
    return;
  }
  const env = Deco.makeEnv(settings()), depth = Math.max(...depths);
  $('readoutTitle').textContent = t('readoutTitle', { gas: gas.label, depth });
  $('eadValue').textContent = Math.max(0, Deco.equivalentAirDepth(env, depth, gas)).toFixed(1);
  $('gasReadout').title = t('readoutHint');
}

function gasOptions() {
  return '<option value="bottom">Bottom mix</option>' +
    stageGases().map((gas, i) => '<option value="stage:' + i + '">Stage ' + (i + 1) + ' ' + gas.label + '</option>').join('') +
    '<option value="air">Air</option>';
}

function gasFor(value) {
  if (value && value.startsWith('stage:')) return stageGases()[+value.split(':')[1]] || bottomGas();
  if (value === 'air') return Deco.makeGas(21, 0);
  return bottomGas();
}

function refreshGasOptions() {
  document.querySelectorAll('.planGas, .segmentGas').forEach(select => {
    const old = select.value;
    select.innerHTML = gasOptions();
    select.value = [...select.options].some(option => option.value === old) ? old : 'bottom';
  });
}

function readLevels(tbody, depthClass, minutesClass, gasClass) {
  return [...$(tbody).children]
    .map(row => ({
      depth: +row.querySelector(depthClass).value,
      minutes: +row.querySelector(minutesClass).value,
      gas: gasFor(row.querySelector(gasClass).value)
    }))
    .filter(level => Number.isFinite(level.depth) && Number.isFinite(level.minutes) && level.depth > 0 && level.minutes > 0);
}

// ---------- run ----------

let lastRun = null;

function runLevels(levels, source) {
  if (!updateGasValidation()) return;
  if (!levels.length) {
    $('plannerValidation').textContent = t('needLevel');
    return;
  }
  ['statusText', 'statusDetail', 'planMeta'].forEach(id => delete $(id).dataset.i18n);
  const result = Deco.planDive(levels, stageGases(), settings());
  saveLastPlan(levels);
  const deco = result.firstStop > 0;
  $('maxDepth').textContent = result.maxDepth.toFixed(0);
  $('ndl').textContent = deco ? '0' : result.ndl >= 999 ? '>999' : String(result.ndl);
  $('ceiling').textContent = result.bottomCeiling.toFixed(1);
  $('tts').textContent = String(Math.ceil(result.tts - 1e-9));
  $('statusText').textContent = t(deco ? 'statusDeco' : 'statusNoDeco');
  $('statusDetail').textContent = t('statusDetail', { source: t(source), run: Math.ceil(result.runtime - 1e-9) });
  $('planMeta').textContent = t('planMeta');
  renderPlan(result.rows);
  renderModel(result);
  drawProfile(result.samples, result.env);
  drawTissues(result.endTissues);
}

// The gas planner (tools/gas/) re-runs this exact plan, so keep its inputs in localStorage.
function saveLastPlan(levels) {
  const plain = gas => ({ o2: Math.round(gas.o2 * 1000) / 10, he: Math.round(gas.he * 1000) / 10 });
  const plan = {
    savedAt: new Date().toISOString(),
    levels: levels.map(level => ({ depth: level.depth, minutes: level.minutes, ...plain(level.gas) })),
    decoGases: stageGases().map(gas => ({ ...plain(gas), switchDepth: gas.switchDepth, maxPpO2: gas.maxPpO2 })),
    settings: settings()
  };
  try { localStorage.setItem('diveDecoLastPlan', JSON.stringify(plan)); } catch (error) { /* storage unavailable */ }
}

function densityCell(density) {
  if (density == null) return '-';
  const level = density > Deco.DENSITY_LIMIT ? 'danger' : density > Deco.DENSITY_ADVISORY ? 'caution' : '';
  return '<span class="density ' + level + '">' + density.toFixed(1) + '</span>';
}

function calculatePlan() {
  lastRun = calculatePlan;
  saveForm();
  runLevels(readLevels('planProfileRows', '.planDepth', '.planMinutes', '.planGas'), 'sourcePlanner');
}

function run() {
  lastRun = run;
  saveForm();
  runLevels(readLevels('profileRows', '.depth', '.minutes', '.segmentGas'), 'sourceProfile');
}

// ---------- output ----------

const ICONS = {
  descent: ['↓', 'descent', 'rowDescent'],
  ascent: ['↑', 'ascent', 'rowAscent'],
  level: ['↔', 'level', 'rowLevel'],
  switch: ['⇄', 'stop', 'rowSwitch'],
  stop: ['⛔', 'stop', 'rowStop'],
  surface: ['⌂', 'surface', 'rowSurface']
};

function clock(minutes) {
  const seconds = Math.round(minutes * 60);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function renderPlan(rows) {
  let firstLevel = true;
  $('planRows').innerHTML = rows.map(row => {
    const [glyph, css, title] = ICONS[row.type];
    const travelling = row.type === 'descent' || row.type === 'ascent';
    let stop = '-';
    if (row.type === 'level') {
      stop = firstLevel ? String(Math.floor(row.stop + 1e-9)) : clock(row.stop);
      firstLevel = false;
    } else if (row.stop != null) {
      stop = row.stop >= 10 && Math.abs(row.stop - Math.round(row.stop)) < 1e-6 ? String(Math.round(row.stop)) : clock(row.stop);
    }
    const cells = [
      '<span class="row-icon ' + css + '" title="' + t(title) + '">' + glyph + '</span>',
      row.type === 'surface' ? '-' : String(Math.round(row.depth)),
      stop,
      String(Math.floor(row.run + 1e-9)),
      row.gas.label,
      travelling || row.ppO2 == null ? '-' : row.ppO2.toFixed(2),
      travelling || row.ead == null ? '-' : String(Math.round(row.ead)),
      travelling ? '-' : densityCell(row.density)
    ];
    return '<tr class="row-' + row.type + '">' + cells.map(cell => '<td>' + cell + '</td>').join('') + '</tr>';
  }).join('') || '<tr><td colspan="8" class="empty">' + t('noPlan') + '</td></tr>';
}

function renderModel(result) {
  const env = result.env;
  const gradients = result.endGradients;
  const leading = gradients.indexOf(Math.max(...gradients));
  const items = [
    [t('mModel'), env.model + ' · GF ' + Math.round(env.gfLow * 100) + '/' + Math.round(env.gfHigh * 100)],
    [t('mBottomRun'), result.bottomRun.toFixed(1) + ' min'],
    [t('mFirstStop', { ceiling: result.bottomCeiling.toFixed(1) }), result.firstStop ? result.firstStop + ' m' : t('mNone')],
    [t('mLeading'), 'C' + (leading + 1) + ' · ' + Math.round(gradients[leading] * 100) + '%'],
    [t('mTotalStop'), clock(result.totalStop)],
    [t('mTts'), result.tts.toFixed(1) + ' / ' + result.runtime.toFixed(1) + ' min'],
    [t('mCns'), Math.round(result.cns) + '%'],
    [t('mOtu'), String(Math.round(result.otu))]
  ];
  // Densest point of the dive (depth + gas), checked against the 5.2 / 6.2 g/L guidance.
  const densest = result.samples.reduce((best, s) => {
    const density = Deco.gasDensity(env, s.depth, s.gas);
    return density > best.density ? { density, depth: s.depth, gas: s.gas } : best;
  }, { density: 0, depth: 0, gas: null });
  items.push([t('mDensity'), densest.gas ? densest.density.toFixed(2) + ' g/L · ' + Math.round(densest.depth) + ' m · ' + densest.gas.label : '-']);
  const warnings = result.warnings.map(warning => t('warnCeiling', { depth: warning.depth }));
  if (densest.density > Deco.DENSITY_LIMIT) warnings.push(t('warnDensityHigh', { density: densest.density.toFixed(1), limit: Deco.DENSITY_LIMIT }));
  else if (densest.density > Deco.DENSITY_ADVISORY) warnings.push(t('warnDensity', { density: densest.density.toFixed(1), limit: Deco.DENSITY_ADVISORY }));
  if (result.cns >= 80) warnings.push(t('warnCns'));
  if (result.otu > 300) warnings.push(t('warnOtu'));
  $('modelSummary').innerHTML = items.map(([label, value]) => '<div class="model-row"><span>' + label + '</span><strong>' + value + '</strong></div>').join('') +
    warnings.map(warning => '<div class="model-row warning"><span>' + t('warning') + '</span><strong>' + warning + '</strong></div>').join('');
}

// ---------- charts ----------

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1, rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const context = canvas.getContext('2d');
  context.scale(dpr, dpr);
  return { x: context, w: rect.width, h: rect.height };
}

function grid(context, w, h) {
  context.strokeStyle = '#1d363b';
  context.lineWidth = 1;
  for (let i = 1; i < 5; i++) { const x = i * w / 5; context.beginPath(); context.moveTo(x, 0); context.lineTo(x, h); context.stroke(); }
  for (let i = 1; i < 4; i++) { const y = i * h / 4; context.beginPath(); context.moveTo(0, y); context.lineTo(w, y); context.stroke(); }
}

// 10 min / 10 m grid; labels thin out when cells get too narrow to fit them.
// The time axis ends exactly at the end of the dive, so the last cell may be partial.
function profileGrid(context, w, h, maxTime, maxDepth, x, y, left) {
  context.strokeStyle = '#1d363b';
  context.lineWidth = 1;
  context.font = '10px Segoe UI';
  const every = (cells, span, minGap) => Math.max(1, Math.ceil(minGap / (span / cells)));
  const tCells = maxTime / 10, dCells = maxDepth / 10;
  const tLabel = every(tCells, w - left - 6, 36), dLabel = every(dCells, h - 30, 14);
  const vline = px => { context.beginPath(); context.moveTo(px, 14); context.lineTo(px, h - 16); context.stroke(); };
  const endLabel = Math.round(maxTime) + ' min', endLeft = w - 2 - context.measureText(endLabel).width;
  for (let i = 0; i * 10 <= maxTime; i++) {
    const px = Math.round(x(i * 10)) + 0.5;
    vline(px);
    const label = String(i * 10), labelLeft = px - context.measureText(label).width / 2;
    if (i > 0 && i % tLabel === 0 && labelLeft + context.measureText(label).width + 8 < endLeft) text(context, label, labelLeft, h - 4);
  }
  vline(Math.round(x(maxTime)) - 0.5);
  text(context, endLabel, endLeft, h - 4);
  for (let i = 0; i <= dCells; i++) {
    const py = Math.round(y(i * 10)) + 0.5;
    context.beginPath(); context.moveTo(left, py); context.lineTo(w - 6, py); context.stroke();
    if (i % dLabel === 0) {
      const label = i * 10 + ' m';
      context.font = '10px Segoe UI';
      text(context, label, left - 4 - context.measureText(label).width, py + 3);
    }
  }
}

function text(context, value, x, y, color) {
  context.fillStyle = color || '#78918f';
  context.font = '10px Segoe UI';
  context.fillText(value, x, y);
}

let profileChart = null;

function drawProfile(samples, env) {
  profileChart = { samples, env, hoverT: null };
  $('profileTip').hidden = true;
  renderProfile();
}

// Optional series on the right-hand axis (0 at the bottom, rising upward).
const SERIES = {
  ndl: { label: 'NDL', color: '#9df0c9', dash: [], format: v => v == null ? '-' : v >= Deco.TIMELINE_NDL_CAP ? Deco.TIMELINE_NDL_CAP + '+ min' : Math.round(v) + ' min' },
  gf99: { label: 'GF99', color: '#ff8a8a', dash: [], format: v => Math.round(v) + '%' },
  cns: { label: 'CNS', color: '#b9a4f2', dash: [2, 3], format: v => v.toFixed(1) + '%' }
};

let visibleSeries = [];
try { visibleSeries = JSON.parse(localStorage.getItem('diveDecoSeries') || '[]').filter(key => SERIES[key]); } catch (error) { visibleSeries = []; }

function syncSeriesToggles() {
  $('seriesToggles').querySelectorAll('input').forEach(input => { input.checked = visibleSeries.includes(input.value); });
}

function toggleSeries() {
  visibleSeries = [...$('seriesToggles').querySelectorAll('input:checked')].map(input => input.value);
  try { localStorage.setItem('diveDecoSeries', JSON.stringify(visibleSeries)); } catch (error) { /* storage unavailable */ }
  renderProfile();
}

// Values interpolated at time t; gas is the one breathed on the segment that contains t.
function profileAt(samples, t) {
  const i = samples.findIndex(s => s.t >= t);
  if (i < 0) return samples[samples.length - 1];
  if (i === 0) return samples[0];
  const a = samples[i - 1], b = samples[i], f = (t - a.t) / (b.t - a.t || 1);
  const lerp = key => a[key] == null || b[key] == null ? b[key] : a[key] + (b[key] - a[key]) * f;
  return { t, gas: b.gas, depth: lerp('depth'), ceiling: lerp('ceiling'), ndl: lerp('ndl'), gf99: lerp('gf99'), cns: lerp('cns') };
}

function renderProfile() {
  if (!profileChart) return;
  const samples = profileChart.samples;
  const chart = setupCanvas($('profileChart')), context = chart.x, w = chart.w, h = chart.h;
  context.clearRect(0, 0, w, h);
  // One grid cell = 10 min horizontally, 10 m vertically; depth snaps to whole cells, time ends at the dive's end.
  const endTime = Math.max(...samples.map(s => s.t), 1);
  const maxTime = endTime, maxDepth = Math.ceil(Math.max(...samples.map(s => Math.max(s.depth, s.ceiling)), 1) / 10) * 10;
  const secondaryMax = Math.max(100, ...visibleSeries.flatMap(key => samples.map(s => s[key] || 0)));
  const left = 34, x = t => t / maxTime * (w - left - 6) + left, y = d => d / maxDepth * (h - 30) + 14;
  const y2 = v => h - 16 - v / secondaryMax * (h - 30);
  Object.assign(profileChart, { w, h, left, maxTime, endTime, x, y, y2 });
  profileGrid(context, w, h, maxTime, maxDepth, x, y, left);
  const line = (value, scale, color, dash) => {
    context.beginPath();
    let pen = false;
    samples.forEach(s => {
      const v = value(s);
      if (v == null) { pen = false; return; }
      pen ? context.lineTo(x(s.t), scale(v)) : context.moveTo(x(s.t), scale(v));
      pen = true;
    });
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.setLineDash(dash);
    context.stroke();
    context.setLineDash([]);
  };
  visibleSeries.forEach(key => line(s => s[key], y2, SERIES[key].color, SERIES[key].dash));
  line(s => s.depth, y, '#6cd5dd', []);
  line(s => s.ceiling, y, '#f3bb63', [5, 4]);
  if (visibleSeries.length) {
    text(context, '0', w - 12, h - 18);
  }

  // Legend, right-aligned.
  const legend = [[t('chartDepth'), '#6cd5dd'], ['- - Ceiling', '#f3bb63'], ...visibleSeries.map(key => ['— ' + SERIES[key].label, SERIES[key].color])];
  context.font = '10px Segoe UI';
  let right = w - 4;
  legend.reverse().forEach(([label, color]) => {
    const width = context.measureText(label).width;
    text(context, label, right - width, 12, color);
    right -= width + 12;
  });
  if (profileChart.hoverT != null) drawProfileCursor(context, profileAt(samples, profileChart.hoverT));
}

function drawProfileCursor(context, point) {
  const { x, y, y2, w, h, env } = profileChart, px = x(point.t);
  context.strokeStyle = 'rgba(255,255,255,.75)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(px, 0);
  context.lineTo(px, h);
  context.stroke();
  const dots = [[y(point.ceiling), '#f3bb63'], [y(point.depth), '#6cd5dd']];
  visibleSeries.forEach(key => { if (point[key] != null) dots.push([y2(point[key]), SERIES[key].color]); });
  dots.forEach(([py, color]) => {
    context.beginPath();
    context.arc(px, py, 4, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
    context.strokeStyle = '#fff';
    context.stroke();
  });

  const tip = $('profileTip');
  const rows = [
    [t('tipDepth'), point.depth.toFixed(1) + ' m'],
    [t('tipCeiling'), point.ceiling.toFixed(1) + ' m'],
    [t('tipGas'), point.gas.label],
    [t('tipPpo2'), Deco.ppO2(env, point.depth, point.gas).toFixed(2)],
    ...visibleSeries.map(key => [SERIES[key].label, SERIES[key].format(point[key])])
  ];
  tip.innerHTML = '<div class="tip-title">' + t('tipTime') + ' ' + clock(point.t) + '</div>' +
    rows.map(([label, value]) => '<div class="tip-row"><span>' + label + '</span><strong>' + value + '</strong></div>').join('');
  tip.hidden = false;
  const left = px + 14 + tip.offsetWidth > w ? px - 14 - tip.offsetWidth : px + 14;
  const top = Math.min(Math.max(y(point.depth) - tip.offsetHeight / 2, 0), h - tip.offsetHeight);
  tip.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
}

function hoverProfile(event) {
  if (!profileChart || !profileChart.x) return;
  const rect = $('profileChart').getBoundingClientRect();
  const t = (event.clientX - rect.left - profileChart.left) / (profileChart.w - profileChart.left - 6) * profileChart.maxTime;
  profileChart.hoverT = Math.min(Math.max(t, 0), profileChart.endTime);
  renderProfile();
}

function leaveProfile() {
  if (!profileChart) return;
  profileChart.hoverT = null;
  $('profileTip').hidden = true;
  renderProfile();
}

function drawTissues(tissues) {
  const chart = setupCanvas($('tissueChart')), context = chart.x, w = chart.w, h = chart.h;
  context.clearRect(0, 0, w, h);
  grid(context, w, h);
  const loads = tissues.n2.map((n2, i) => n2 + tissues.he[i]), max = Math.max(...loads, 1e-9);
  const slot = (w - 16) / 16, barWidth = slot * 0.7, scale = (h - 34) / max;
  loads.forEach((load, i) => {
    const left = 8 + i * slot + (slot - barWidth) / 2, base = h - 18;
    const n2Height = tissues.n2[i] * scale, heHeight = tissues.he[i] * scale;
    context.fillStyle = '#66c9bd';
    context.fillRect(left, base - n2Height, barWidth, n2Height);
    context.fillStyle = '#b9a4f2';
    context.fillRect(left, base - n2Height - heHeight, barWidth, heHeight);
    text(context, String(i + 1), left + barWidth / 2 - 3, h - 4);
  });
  text(context, 'N₂', w - 60, 12, '#66c9bd');
  text(context, 'He', w - 36, 12, '#b9a4f2');
  text(context, max.toFixed(2) + ' bar', 4, 12);
}

// ---------- editable rows ----------

function removeButton(row, after) {
  row.querySelector('.remove').onclick = () => { row.remove(); if (after) after(); updateGasReadout(); saveForm(); };
}

function addPlanSegment(depth = 48, minutes = 25, gasValue = 'bottom') {
  const row = document.createElement('tr');
  row.innerHTML = '<td><input class="planDepth" type="number" min="0" max="150" value="' + depth + '"></td><td><input class="planMinutes" type="number" min="0" max="300" step="0.5" value="' + minutes + '"></td><td><select class="planGas">' + gasOptions() + '</select></td><td><button type="button" class="remove">×</button></td>';
  row.querySelector('.planGas').value = gasValue;
  removeButton(row);
  $('planProfileRows').appendChild(row);
  updateGasReadout();
}

function renumberSegments() {
  [...$('profileRows').children].forEach((item, i) => item.children[0].textContent = String(i + 1).padStart(2, '0'));
}

function addSegment(depth = 30, minutes = 20, gasValue = 'bottom') {
  const row = document.createElement('tr');
  row.innerHTML = '<td></td><td><input class="depth" type="number" min="0" max="150" value="' + depth + '"></td><td><input class="minutes" type="number" min="0" max="300" step="0.5" value="' + minutes + '"></td><td><select class="segmentGas">' + gasOptions() + '</select></td><td><button type="button" class="remove">×</button></td>';
  row.querySelector('.segmentGas').value = gasValue;
  removeButton(row, renumberSegments);
  $('profileRows').appendChild(row);
  renumberSegments();
}

function addStage(depth = 21, o2 = 50, he = 0, ppo2 = 1.6) {
  const row = document.createElement('tr');
  row.innerHTML = '<td><input class="stageDepth" type="number" min="0" max="100" value="' + depth + '"></td><td><input class="stageO2" type="number" min="1" max="100" value="' + o2 + '"></td><td class="stageN2">' + (100 - o2 - he) + '</td><td><input class="stageHe" type="number" min="0" max="100" value="' + he + '"></td><td><input class="stagePpo2" type="number" min="1.0" max="1.6" step="0.05" value="' + ppo2 + '"></td><td><button type="button" class="remove">×</button></td>';
  const changed = () => { refreshGasOptions(); updateGasValidation(); };
  removeButton(row, changed);
  row.querySelectorAll('input').forEach(input => input.oninput = () => {
    row.querySelector('.stageN2').textContent = 100 - (+row.querySelector('.stageO2').value) - (+row.querySelector('.stageHe').value);
    changed();
  });
  $('stageRows').appendChild(row);
  changed();
}

// Reference scenario: 21/35, 48 m to run 25, 4 min at 33 m, EAN50 from 21 m.
function loadDefaults() {
  $('algorithm').value = 'ZHL-16C';
  $('gfLow').value = 30;
  $('gfHigh').value = 75;
  $('lastStop').value = '6';
  $('waterType').value = '1.025';
  $('bottomTimeMode').value = 'runtime';
  $('bottomO2').value = 21;
  $('bottomHe').value = 35;
  $('ascentRate').value = 6;
  $('descentRate').value = 18;
  $('surfacePressure').value = 1.01325;
}

function loadExample() {
  loadDefaults();
  $('stageRows').innerHTML = '';
  addStage(21, 50, 0, 1.6);
  $('planProfileRows').innerHTML = '';
  addPlanSegment(48, 25, 'bottom');
  addPlanSegment(33, 4, 'bottom');
  $('profileRows').innerHTML = '';
  addSegment(48, 25, 'bottom');
  addSegment(33, 4, 'bottom');
  calculatePlan();
}

// ---------- form persistence ----------
// Inputs survive leaving the page: they are saved on every edit and restored on load. Only "Clear" resets them.

const FORM_KEY = 'diveDecoForm';
const FIELDS = ['algorithm', 'gfLow', 'gfHigh', 'lastStop', 'waterType', 'bottomTimeMode', 'bottomO2', 'bottomHe', 'ascentRate', 'descentRate', 'surfacePressure'];
let restoring = false;

function saveForm() {
  if (restoring) return;
  const rows = (tbody, read) => [...$(tbody).children].map(read);
  const form = {
    fields: Object.fromEntries(FIELDS.map(id => [id, $(id).value])),
    stages: rows('stageRows', r => [r.querySelector('.stageDepth').value, r.querySelector('.stageO2').value, r.querySelector('.stageHe').value, r.querySelector('.stagePpo2').value]),
    plan: rows('planProfileRows', r => [r.querySelector('.planDepth').value, r.querySelector('.planMinutes').value, r.querySelector('.planGas').value]),
    profile: rows('profileRows', r => [r.querySelector('.depth').value, r.querySelector('.minutes').value, r.querySelector('.segmentGas').value]),
    mode: lastRun === calculatePlan ? 'plan' : lastRun === run ? 'profile' : null
  };
  try { localStorage.setItem(FORM_KEY, JSON.stringify(form)); } catch (error) { /* storage unavailable */ }
}

function restoreForm() {
  let form = null;
  try { form = JSON.parse(localStorage.getItem(FORM_KEY) || 'null'); } catch (error) { form = null; }
  if (!form || !form.fields) return false;
  restoring = true;
  FIELDS.forEach(id => { if (form.fields[id] != null) $(id).value = form.fields[id]; });
  ['stageRows', 'planProfileRows', 'profileRows'].forEach(id => { $(id).innerHTML = ''; });
  (form.stages || []).forEach(r => addStage(...r));        // stages first: plan/profile gas options refer to them
  (form.plan || []).forEach(r => addPlanSegment(...r));
  (form.profile || []).forEach(r => addSegment(...r));
  refreshGasOptions();
  updateGasValidation();
  restoring = false;
  if (form.mode === 'plan') calculatePlan();
  else if (form.mode === 'profile') run();
  return true;
}

function resetResults() {
  lastRun = null;
  profileChart = null;
  [['statusText', 'waiting'], ['statusDetail', 'waitingDetail'], ['planMeta', 'planMetaEmpty']].forEach(([id, key]) => { $(id).dataset.i18n = key; });
  ['maxDepth', 'ndl', 'ceiling', 'tts'].forEach(id => { $(id).textContent = '—'; });
  $('planRows').innerHTML = '<tr><td colspan="8" class="empty" data-i18n="noPlan"></td></tr>';
  $('modelSummary').innerHTML = '<div class="empty" data-i18n="modelEmpty"></div>';
  $('profileTip').hidden = true;
  ['profileChart', 'tissueChart'].forEach(id => { const c = $(id); c.getContext('2d').clearRect(0, 0, c.width, c.height); });
  applyStaticText();
}

// Clear: empty every dive level and stage, default settings, no results.
function clearAll() {
  if (!window.confirm(t('clearConfirm'))) return;
  restoring = true;
  loadDefaults();
  ['stageRows', 'planProfileRows', 'profileRows'].forEach(id => { $(id).innerHTML = ''; });
  refreshGasOptions();
  restoring = false;
  resetResults();
  updateGasValidation();
  saveForm();
}

$('addStage').onclick = () => { addStage(); saveForm(); };
$('addPlanSegment').onclick = () => { addPlanSegment(); saveForm(); };
$('addSegment').onclick = () => { addSegment(); saveForm(); };
$('clearAll').onclick = clearAll;
document.querySelector('main').addEventListener('input', saveForm);
$('planProfileRows').addEventListener('input', updateGasReadout);
document.querySelector('main').addEventListener('change', saveForm);
$('calculatePlan').onclick = calculatePlan;
$('simulate').onclick = run;
$('loadExample').onclick = loadExample;
['bottomO2', 'bottomHe', 'ascentRate', 'descentRate', 'gfLow', 'gfHigh', 'surfacePressure'].forEach(id => $(id).oninput = () => { refreshGasOptions(); updateGasValidation(); });
['algorithm', 'lastStop', 'waterType', 'bottomTimeMode'].forEach(id => $(id).onchange = () => updateGasValidation() && calculatePlan());
window.onresize = () => { if (lastRun) lastRun(); };
$('profileChart').addEventListener('pointermove', hoverProfile);
$('profileChart').addEventListener('pointerdown', hoverProfile);
$('profileChart').addEventListener('pointerleave', leaveProfile);
syncSeriesToggles();
$('seriesToggles').addEventListener('change', toggleSeries);
$('langToggle').onclick = () => {
  setLanguage(currentLang === 'zh' ? 'en' : 'zh');
  updateGasReadout();
  if (lastRun) lastRun(); else updateGasValidation();
};
applyStaticText();
if (!restoreForm()) loadExample();
Site.init();
