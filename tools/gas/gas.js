// Gas planning: re-runs the deco planner's last plan (or an example), integrates gas use per mix and
// checks it against the cylinders carried, the reserve rule and the breathing-gas density limits.
Site.strings({
  zh: {
    gpEyebrow: '技术潜水工具箱', gpTitle: '气量规划',
    gpLead: '根据减压计划的实际剖面，按耗气率算出每种气体的用量，并检查所带气瓶、储备规则和气体密度是否满足。',
    gpSafety: '此项目处于测试阶段，计算结果须与经认证的潜水电脑及所受训练规则独立核对，谨慎用于实际潜水。',
    gpPlanKicker: '潜水计划',
    gpFromPlanner: '来自减压计划器 · {ago}保存',
    gpExample: '示例计划（尚未在减压计划器中计算过）',
    gpEditPlan: '在减压计划器中修改 →',
    gpPlanLine: '{levels} · 减压气 {deco} · 总时间 {run} min · GF {gf}',
    gpNoDeco: '无',
    gpSettings: '耗气率与规则',
    gpBottomRmv: '底部耗气率（RMV）', gpDecoRmv: '减压阶段耗气率（RMV）',
    gpRmvHint: 'RMV：换算到水面的每分钟呼吸量（L/min），与气瓶大小无关。如果你只知道 SAC（bar/min），乘以测量时所用气瓶的水容积即可，例如 1.5 bar/min × 12 L = 18 L/min。',
    gpRule: '底气储备规则', gpRuleRb: '最低气量（Rock bottom）', gpRuleThirds: '三分之一规则',
    gpRbLegend: '最低气量假设',
    gpTeamRmv: '应急耗气率 RMV（两人合计）', gpProblem: '水底处理问题时间', gpRbAscent: '应急上升速度',
    gpDecoReserve: '减压气储备',
    gpMethod: '用量 = RMV × 绝对压力 × 时间，沿剖面逐段累加（换气前后按实际呼吸的气体计算）。最低气量：两人在最大深度共用底气、处理问题后上升到第一个换气深度（无减压气时到水面）所需的气量。三分之一规则：计划用量不超过可用气量的 2/3。减压气：计划用量 × (1 + 储备比例)。',
    gpBottomGas: '底气', gpDecoGas: '减压 / 旅行气',
    gpCylinder: '气瓶', gpCustom: '自定义', gpVolume: '水容积', gpFill: '充气压力',
    gpPlanned: '计划用量', gpReserve: '需保留', gpAvailable: '携带气量', gpLeft: '出水剩余',
    gpEndBottom: '底部结束时剩余', gpTurn: '最低气量（开始上升的最低压力）',
    gpUseBar: '用量', gpReserveBar: '储备', gpSpareBar: '余量',
    gpDensity: '最大气体密度', gpDepth: '使用深度 ≤ {depth} m · {min} min',
    gpOk: '气量足够', gpShort: '气量不足：缺少约 {liters} L（约 {bar} bar）',
    gpEndBelowRb: '底部结束时的剩余压力低于最低气量，需要缩短底部时间或加大气瓶',
    verdictOk: '所有气体都满足储备要求', verdictBad: '{n} 种气体气量不足', verdictDensity: '气体密度提示',
    densityWarn: '{gas} 在 {depth} m 时气体密度 {density} g/L，超过 {limit} g/L 建议上限',
    densityDanger: '{gas} 在 {depth} m 时气体密度 {density} g/L，超过 {limit} g/L 上限',
  },
  en: {
    gpEyebrow: 'Tech diving toolbox', gpTitle: 'Gas planning',
    gpLead: 'Uses the actual profile from the deco planner to work out how much of each gas you breathe, then checks the cylinders, reserve rule and gas density.',
    gpSafety: 'Beta testing — cross-check against a certified dive computer and the rules you were trained on; use with caution for real dives.',
    gpPlanKicker: 'Dive plan',
    gpFromPlanner: 'From the deco planner · saved {ago}',
    gpExample: 'Example plan (nothing calculated in the deco planner yet)',
    gpEditPlan: 'Edit in the deco planner →',
    gpPlanLine: '{levels} · deco gas {deco} · run time {run} min · GF {gf}',
    gpNoDeco: 'none',
    gpSettings: 'RMV & rules',
    gpBottomRmv: 'Bottom RMV', gpDecoRmv: 'Deco RMV',
    gpRmvHint: 'RMV: respiratory minute volume at the surface (L/min), independent of cylinder size. If you only know your SAC (bar/min), multiply it by the water volume of the cylinder it was measured on — e.g. 1.5 bar/min × 12 L = 18 L/min.',
    gpRule: 'Bottom-gas reserve', gpRuleRb: 'Minimum gas (rock bottom)', gpRuleThirds: 'Rule of thirds',
    gpRbLegend: 'Minimum-gas assumptions',
    gpTeamRmv: 'Stressed RMV (two divers)', gpProblem: 'Problem-solving time at depth', gpRbAscent: 'Emergency ascent rate',
    gpDecoReserve: 'Deco gas reserve',
    gpMethod: 'Use = RMV × absolute pressure × time, summed along the profile with the gas actually breathed. Minimum gas: two divers sharing bottom gas at max depth, solving the problem, then ascending to the first gas switch (or the surface without deco gas). Rule of thirds: planned use ≤ 2/3 of the gas carried. Deco gas: planned use × (1 + reserve).',
    gpBottomGas: 'Bottom gas', gpDecoGas: 'Deco / travel gas',
    gpCylinder: 'Cylinder', gpCustom: 'Custom', gpVolume: 'Water volume', gpFill: 'Fill pressure',
    gpPlanned: 'Planned use', gpReserve: 'Reserve', gpAvailable: 'Gas carried', gpLeft: 'Left at surface',
    gpEndBottom: 'Left at end of bottom', gpTurn: 'Minimum gas (latest ascent pressure)',
    gpUseBar: 'use', gpReserveBar: 'reserve', gpSpareBar: 'spare',
    gpDensity: 'Max gas density', gpDepth: 'used to {depth} m · {min} min',
    gpOk: 'Enough gas', gpShort: 'Short by about {liters} L (≈ {bar} bar)',
    gpEndBelowRb: 'Pressure at the end of the bottom phase is below minimum gas — shorten the bottom time or carry more gas',
    verdictOk: 'Every gas meets its reserve', verdictBad: '{n} gas(es) short', verdictDensity: 'Gas density notes',
    densityWarn: '{gas} at {depth} m is {density} g/L, above the {limit} g/L recommended maximum',
    densityDanger: '{gas} at {depth} m is {density} g/L, above the {limit} g/L maximum',
  },
});

const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const CYLINDERS = [
  { id: 'd12', label: '2 × 12 L', volume: 24, fill: 232 },
  { id: 's12', label: '12 L', volume: 12, fill: 232 },
  { id: 's15', label: '15 L', volume: 15, fill: 232 },
  { id: 'dal80', label: '2 × AL80', volume: 22.2, fill: 207 },
  { id: 'al80', label: 'AL80 (11.1 L)', volume: 11.1, fill: 207 },
  { id: 'al40', label: 'AL40 (5.7 L)', volume: 5.7, fill: 207 },
  { id: 's7', label: '7 L', volume: 7, fill: 232 },
  { id: 'custom', label: null, volume: 12, fill: 232 },
];

const EXAMPLE = {
  levels: [{ depth: 48, minutes: 25, o2: 21, he: 35 }, { depth: 33, minutes: 4, o2: 21, he: 35 }],
  decoGases: [{ o2: 50, he: 0, switchDepth: 21, maxPpO2: 1.6 }],
  settings: { model: 'ZHL-16C', gfLow: 0.3, gfHigh: 0.75, lastStop: 6 },
};

const DEFAULTS = { bottomRmv: 20, decoRmv: 16, rule: 'rockbottom', teamRmv: 40, problemMinutes: 1, rbAscent: 9, decoReserve: 50 };
const STORE = 'diveAtlasGasPlan';

let saved = null;
try { saved = JSON.parse(localStorage.getItem('diveDecoLastPlan') || 'null'); } catch (error) { saved = null; }
const plan = saved && saved.levels && saved.levels.length ? saved : EXAMPLE;

let prefs = { ...DEFAULTS, cylinders: {} };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch (error) { /* keep defaults */ }
// Earlier versions stored these as bottomSac / decoSac / teamSac (they were always L/min, i.e. RMV).
['bottom', 'deco', 'team'].forEach(k => { if (prefs[k + 'Sac'] != null) { prefs[k + 'Rmv'] = prefs[k + 'Sac']; delete prefs[k + 'Sac']; } });
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(prefs)); } catch (error) { /* storage unavailable */ } };

// ---------- plan ----------

const levels = plan.levels.map(l => ({ depth: l.depth, minutes: l.minutes, gas: Deco.makeGas(l.o2, l.he) }));
const decoGases = plan.decoGases.map(g => Deco.makeGas(g.o2, g.he, { switchDepth: g.switchDepth, maxPpO2: g.maxPpO2 }));
const result = Deco.planDive(levels, decoGases, plan.settings);
const env = result.env;

function renderPlan() {
  const levelText = plan.levels.map(l => l.depth + ' m / ' + l.minutes + ' min ' + Deco.gasLabel(l.o2, l.he)).join(' → ');
  const deco = plan.decoGases.length ? plan.decoGases.map(g => Deco.gasLabel(g.o2, g.he) + ' @ ' + g.switchDepth + ' m').join(', ') : Site.t('gpNoDeco');
  $('planSummary').textContent = Site.t('gpPlanLine', {
    levels: levelText, deco, run: Math.ceil(result.runtime - 1e-9),
    gf: Math.round(env.gfLow * 100) + '/' + Math.round(env.gfHigh * 100),
  });
  $('planOrigin').textContent = plan === EXAMPLE ? Site.t('gpExample') : Site.t('gpFromPlanner', { ago: Site.ago(plan.savedAt) });
}

// ---------- calculation ----------

function cylinderFor(label, isBottom) {
  const chosen = prefs.cylinders[label];
  if (chosen) return chosen;
  const preset = CYLINDERS.find(c => c.id === (isBottom ? 'd12' : 'al80'));
  return { id: preset.id, volume: preset.volume, fill: preset.fill };
}

function evaluate() {
  const usage = Deco.gasUsage(result, { bottomRmv: prefs.bottomRmv, decoRmv: prefs.decoRmv });
  const bottomLabel = usage.reduce((a, b) => (b.maxDepth > a.maxDepth ? b : a)).gas.label;
  const usedSwitches = decoGases.filter(g => usage.some(u => u.gas.label === g.label)).map(g => g.switchDepth);
  const target = usedSwitches.length ? Math.max(...usedSwitches) : 0;
  return usage.map(u => {
    const isBottom = u.gas.label === bottomLabel;
    const cyl = cylinderFor(u.gas.label, isBottom);
    const available = cyl.volume * cyl.fill;
    let reserve, rb = null;
    if (isBottom && prefs.rule === 'rockbottom') {
      rb = Deco.rockBottom(env, { depth: u.maxDepth, targetDepth: Math.min(target, u.maxDepth), teamRmv: prefs.teamRmv, problemMinutes: prefs.problemMinutes, ascentRate: prefs.rbAscent });
      reserve = rb.liters;
    } else if (isBottom) {
      reserve = u.liters / 2;            // planned use may be at most 2/3 of the gas carried
    } else {
      reserve = u.liters * prefs.decoReserve / 100;
    }
    const need = u.liters + reserve;
    const endBottomBar = cyl.fill - u.bottomLiters / cyl.volume;
    const rbBar = rb ? Math.ceil(rb.liters / cyl.volume / 5) * 5 : null;
    return {
      ...u, isBottom, cyl, available, reserve, need,
      ok: need <= available + 1e-6 && (rbBar == null || endBottomBar >= rbBar),
      short: Math.max(0, need - available),
      leftBar: (available - u.liters) / cyl.volume,
      endBottomBar, rbBar,
    };
  });
}

// ---------- rendering ----------

function densityClass(d) {
  return d > Deco.DENSITY_LIMIT ? 'danger' : d > Deco.DENSITY_ADVISORY ? 'caution' : 'ok';
}

function cylinderSelect(label, cyl) {
  return '<select class="cyl-preset" data-gas="' + esc(label) + '">' +
    CYLINDERS.map(c => '<option value="' + c.id + '"' + (c.id === cyl.id ? ' selected' : '') + '>' + esc(c.label || Site.t('gpCustom')) + '</option>').join('') +
    '</select>';
}

function bar(g) {
  const total = Math.max(g.available, g.need);
  const pct = v => Math.max(0, Math.min(100, v / total * 100)).toFixed(1) + '%';
  const spare = Math.max(0, g.available - g.need);
  return '<div class="gas-bar" role="img" aria-label="' + esc(Site.t('gpPlanned') + ' ' + Math.round(g.liters) + ' L / ' + Site.t('gpAvailable') + ' ' + Math.round(g.available) + ' L') + '">' +
    '<span class="use" style="width:' + pct(g.liters) + '"></span>' +
    '<span class="res" style="width:' + pct(g.reserve) + '"></span>' +
    (spare ? '<span class="spare" style="width:' + pct(spare) + '"></span>' : '') +
    (g.need > g.available ? '<i class="cap" style="left:' + pct(g.available) + '"></i>' : '') +
    '</div><div class="bar-legend"><span><i class="use"></i>' + Site.t('gpUseBar') + '</span><span><i class="res"></i>' + Site.t('gpReserveBar') + '</span><span><i class="spare"></i>' + Site.t('gpSpareBar') + '</span></div>';
}

function render() {
  const gases = evaluate();
  const bad = gases.filter(g => !g.ok);
  const densityNotes = gases.filter(g => g.maxDensity > Deco.DENSITY_ADVISORY).map(g => {
    const danger = g.maxDensity > Deco.DENSITY_LIMIT;
    return '<li class="' + (danger ? 'danger' : 'caution') + '">' + esc(Site.t(danger ? 'densityDanger' : 'densityWarn', {
      gas: g.gas.label, depth: Math.round(g.maxDepth), density: g.maxDensity.toFixed(1),
      limit: danger ? Deco.DENSITY_LIMIT : Deco.DENSITY_ADVISORY,
    })) + '</li>';
  });
  $('verdict').className = 'panel verdict ' + (bad.length ? 'bad' : 'good');
  $('verdict').innerHTML = '<strong>' + esc(bad.length ? Site.t('verdictBad', { n: bad.length }) : Site.t('verdictOk')) + '</strong>' +
    (densityNotes.length ? '<div class="density-notes"><span>' + Site.t('verdictDensity') + '</span><ul>' + densityNotes.join('') + '</ul></div>' : '');

  $('gasCards').innerHTML = gases.map(g => {
    const rows = [
      [Site.t('gpPlanned'), Math.round(g.liters) + ' L'],
      [Site.t('gpReserve'), Math.round(g.reserve) + ' L'],
      [Site.t('gpAvailable'), Math.round(g.available) + ' L'],
      [Site.t('gpLeft'), Math.round(g.leftBar) + ' bar'],
    ];
    if (g.rbBar != null) {
      rows.push([Site.t('gpTurn'), g.rbBar + ' bar']);
      rows.push([Site.t('gpEndBottom'), Math.round(g.endBottomBar) + ' bar', g.endBottomBar < g.rbBar ? 'bad' : '']);
    }
    const status = g.ok ? '<span class="badge ok">' + Site.t('gpOk') + '</span>'
      : '<span class="badge none">' + Site.t('gpShort', { liters: Math.round(g.short), bar: Math.ceil(g.short / g.cyl.volume) }) + '</span>';
    return '<article class="panel gas-card' + (g.ok ? '' : ' short') + '">' +
      '<div class="gas-head"><div><span class="kicker">' + Site.t(g.isBottom ? 'gpBottomGas' : 'gpDecoGas') + '</span><h3>' + esc(g.gas.label) + '</h3>' +
        '<span class="small muted">' + Site.t('gpDepth', { depth: Math.round(g.maxDepth), min: Math.round(g.minutes) }) + '</span></div>' + status + '</div>' +
      '<div class="cyl-row">' +
        '<label><span>' + Site.t('gpCylinder') + '</span>' + cylinderSelect(g.gas.label, g.cyl) + '</label>' +
        '<label><span>' + Site.t('gpVolume') + '</span><input class="cyl-volume" data-gas="' + esc(g.gas.label) + '" type="number" min="1" max="60" step="0.1" value="' + g.cyl.volume + '"><span class="unit">L</span></label>' +
        '<label><span>' + Site.t('gpFill') + '</span><input class="cyl-fill" data-gas="' + esc(g.gas.label) + '" type="number" min="50" max="300" step="1" value="' + g.cyl.fill + '"><span class="unit">bar</span></label>' +
      '</div>' + bar(g) +
      '<dl class="gas-stats">' + rows.map(([k, v, cls]) => '<div class="' + (cls || '') + '"><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
        '<div><dt>' + Site.t('gpDensity') + '</dt><dd class="density ' + densityClass(g.maxDensity) + '">' + g.maxDensity.toFixed(2) + ' g/L</dd></div></dl>' +
      (g.rbBar != null && g.endBottomBar < g.rbBar ? '<p class="small warn-line">' + Site.t('gpEndBelowRb') + '</p>' : '') +
      '</article>';
  }).join('');
}

// ---------- wiring ----------

function syncInputs() {
  ['bottomRmv', 'decoRmv', 'rule', 'teamRmv', 'problemMinutes', 'rbAscent', 'decoReserve'].forEach(id => { $(id).value = prefs[id]; });
  $('rbFields').hidden = prefs.rule !== 'rockbottom';
}

['bottomRmv', 'decoRmv', 'teamRmv', 'problemMinutes', 'rbAscent', 'decoReserve'].forEach(id => {
  $(id).oninput = e => {
    const v = parseFloat(e.target.value);
    if (!(v >= 0)) return;
    prefs[id] = v;
    persist();
    render();
  };
});
$('rule').onchange = e => { prefs.rule = e.target.value; $('rbFields').hidden = prefs.rule !== 'rockbottom'; persist(); render(); };

$('gasCards').addEventListener('change', e => {
  const label = e.target.dataset.gas;
  if (!label) return;
  const current = { ...cylinderFor(label, evaluate().find(g => g.gas.label === label).isBottom) };
  if (e.target.classList.contains('cyl-preset')) {
    const preset = CYLINDERS.find(c => c.id === e.target.value);
    Object.assign(current, { id: preset.id }, preset.id === 'custom' ? {} : { volume: preset.volume, fill: preset.fill });
  } else if (e.target.classList.contains('cyl-volume')) {
    const v = parseFloat(e.target.value);
    if (v > 0) Object.assign(current, { volume: v, id: 'custom' });
  } else if (e.target.classList.contains('cyl-fill')) {
    const v = parseFloat(e.target.value);
    if (v > 0) current.fill = v;
  }
  prefs.cylinders[label] = current;
  persist();
  render();
});

Site.init();
syncInputs();
renderPlan();
render();
Site.onLang(() => { renderPlan(); render(); });
