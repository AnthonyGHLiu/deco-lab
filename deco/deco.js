// Bühlmann ZHL-16 + Gradient Factors decompression engine (no DOM access).
// Conventions follow Erik Baker's GF implementation:
//  - exact Schreiner equation for every linear depth change
//  - first stop = GF-Low ceiling at the end of the bottom phase, rounded up to the stop grid
//  - GF slope anchored at the first stop (GF Low) and the surface (GF High)
//  - a stop is left once the ceiling (at the next stop's GF) is at or above the next stop
//  - every stop ends on a whole run-time minute; shown stop time includes travel from the previous stop
(function (global) {
  'use strict';

  const ATM = 1.01325;
  const N2_HALF = [5, 8, 12.5, 18.5, 27, 38.3, 54.3, 77, 109, 146, 187, 239, 305, 390, 498, 635];
  const N2_B = [0.5578, 0.6514, 0.7222, 0.7825, 0.8126, 0.8434, 0.8693, 0.891, 0.9092, 0.9222, 0.9319, 0.9403, 0.9477, 0.9544, 0.9602, 0.9653];
  const HE_HALF = [1.88, 3.02, 4.72, 6.99, 10.21, 14.48, 20.53, 29.11, 41.2, 55.19, 70.69, 90.34, 115.29, 147.42, 188.24, 240.03];
  const HE_A = [1.6189, 1.383, 1.1919, 1.0458, 0.922, 0.8205, 0.7305, 0.6502, 0.595, 0.5545, 0.5333, 0.5189, 0.5181, 0.5176, 0.5172, 0.5119];
  const HE_B = [0.477, 0.5747, 0.6527, 0.7223, 0.7582, 0.7957, 0.8279, 0.8553, 0.8757, 0.8903, 0.8997, 0.9073, 0.9122, 0.9171, 0.9217, 0.9267];
  const N2_A = {
    'ZHL-16C': [1.1696, 1, 0.8618, 0.7562, 0.62, 0.5043, 0.441, 0.4, 0.375, 0.35, 0.3295, 0.3065, 0.2835, 0.261, 0.248, 0.2327],
    'ZHL-16B': [1.1696, 1, 0.8618, 0.7562, 0.6667, 0.56, 0.4947, 0.45, 0.4187, 0.3798, 0.3497, 0.3223, 0.285, 0.2737, 0.2523, 0.2327]
  };
  const AIR_N2 = 0.7902;

  const DEFAULTS = {
    model: 'ZHL-16C',
    gfLow: 0.3,
    gfHigh: 0.75,
    surfacePressure: ATM,     // bar
    waterDensity: 1.025,      // kg/L (1.025 salt, 1.000 fresh)
    waterVapor: 0.0493,       // bar, Schreiner/Baker value
    descentRate: 18,          // m/min
    ascentRate: 6,            // m/min
    stopInterval: 3,          // m
    lastStop: 6,              // m
    firstLevelIncludesDescent: true, // bottom time counted from leaving the surface
    gasSwitchMinutes: 1,      // minimum stop for a gas switch deeper than the first deco stop
    maxStopMinutes: 999
  };

  function makeEnv(options) {
    const env = Object.assign({}, DEFAULTS, options || {});
    env.barPerMeter = env.waterDensity * 9.80665 / 100;
    env.n2A = N2_A[env.model] || N2_A['ZHL-16C'];
    env.ambient = depth => env.surfacePressure + depth * env.barPerMeter;
    env.depthOf = pressure => (pressure - env.surfacePressure) / env.barPerMeter;
    return env;
  }

  function gasLabel(o2Percent, hePercent) {
    const o2 = Math.round(+o2Percent), he = Math.round(+hePercent);
    if (he > 0) return o2 + '/' + he;
    return o2 === 21 ? 'Air' : String(o2);
  }

  // Fractions in 0..1. extra may carry switchDepth (m) and maxPpO2 (ata).
  function makeGas(o2Percent, hePercent, extra) {
    const o2 = +o2Percent / 100, he = +hePercent / 100;
    return Object.assign({ o2, he, n2: 1 - o2 - he, label: gasLabel(o2Percent, hePercent) }, extra || {});
  }

  function initialTissues(env) {
    const pN2 = (env.surfacePressure - env.waterVapor) * AIR_N2;
    return { n2: Array(16).fill(pN2), he: Array(16).fill(0) };
  }

  function cloneTissues(tissues) {
    return { n2: tissues.n2.slice(), he: tissues.he.slice() };
  }

  // Schreiner equation: ambient pressure changes linearly from startDepth to endDepth.
  function loadSegment(env, tissues, startDepth, endDepth, minutes, gas) {
    if (!(minutes > 0)) return;
    const p0 = env.ambient(startDepth) - env.waterVapor;
    const rate = (env.ambient(endDepth) - env.ambient(startDepth)) / minutes;
    schreiner(tissues.n2, N2_HALF, p0 * gas.n2, rate * gas.n2, minutes);
    schreiner(tissues.he, HE_HALF, p0 * gas.he, rate * gas.he, minutes);
  }

  function schreiner(pressures, halfTimes, pInspired, rate, t) {
    for (let i = 0; i < 16; i++) {
      const k = Math.LN2 / halfTimes[i];
      pressures[i] = pInspired + rate * (t - 1 / k) - (pInspired - pressures[i] - rate / k) * Math.exp(-k * t);
    }
  }

  function coefficients(env, tissues, i) {
    const pN2 = tissues.n2[i], pHe = tissues.he[i], p = pN2 + pHe;
    return {
      p,
      a: (env.n2A[i] * pN2 + HE_A[i] * pHe) / p,
      b: (N2_B[i] * pN2 + HE_B[i] * pHe) / p
    };
  }

  // Lowest tolerated ambient pressure (bar) for gradient factor gf.
  function toleratedAmbient(env, tissues, gf) {
    let worst = -Infinity, compartment = 0;
    for (let i = 0; i < 16; i++) {
      const c = coefficients(env, tissues, i);
      const tolerated = (c.p - c.a * gf) / (gf / c.b + 1 - gf);
      if (tolerated > worst) { worst = tolerated; compartment = i; }
    }
    return { pressure: worst, compartment };
  }

  function ceilingDepth(env, tissues, gf) {
    return Math.max(0, env.depthOf(toleratedAmbient(env, tissues, gf).pressure));
  }

  // Supersaturation of every compartment at a depth, as a fraction of the Bühlmann M-value gradient.
  function gradients(env, tissues, depth) {
    const pAmb = env.ambient(depth);
    return tissues.n2.map((_, i) => {
      const c = coefficients(env, tissues, i);
      const m = c.a + pAmb / c.b;
      return (c.p - pAmb) / (m - pAmb);
    });
  }

  function roundUpTo(value, step) {
    return Math.ceil(value / step - 1e-7) * step;
  }

  function gfAtDepth(env, depth, firstStop) {
    if (!(firstStop > 0)) return env.gfHigh;
    const d = Math.max(0, Math.min(depth, firstStop));
    return env.gfHigh + (env.gfLow - env.gfHigh) * d / firstStop;
  }

  // Partial pressures are reported in ata.
  function ppO2(env, depth, gas) {
    return env.ambient(depth) / ATM * gas.o2;
  }

  function modDepth(env, gas, maxPpO2) {
    if (!(gas.o2 > 0)) return Infinity;
    return Math.max(0, env.depthOf(maxPpO2 / gas.o2 * ATM));
  }

  // Equivalent narcotic depth: O2 + N2 narcotic for trimix, classic EAD for nitrox/air.
  function narcoticDepth(env, depth, gas) {
    const factor = gas.he > 0 ? gas.o2 + gas.n2 : gas.n2 / AIR_N2;
    return Math.max(0, env.depthOf(env.ambient(depth) * factor));
  }

  // EAD: depth on air with the same N₂ partial pressure (N₂ only; helium and O₂ ignored).
  function equivalentAirDepth(env, depth, gas) {
    return env.depthOf(env.ambient(depth) * gas.n2 / AIR_N2);
  }

  // END: depth on air with the same narcotic load. By default O₂ counts as narcotic like N₂ and helium does not
  // (narcotic fraction = fN₂ + fO₂); with o2Narcotic = false only N₂ counts, which equals EAD.
  function equivalentNarcoticDepth(env, depth, gas, o2Narcotic = true) {
    const narcotic = o2Narcotic ? gas.n2 + gas.o2 : gas.n2 / AIR_N2;
    return env.depthOf(env.ambient(depth) * narcotic);
  }

  function gasUsable(env, gas, depth) {
    if (gas.switchDepth != null && depth > gas.switchDepth + 1e-6) return false;
    if (gas.maxPpO2 != null && ppO2(env, depth, gas) > gas.maxPpO2 + 1e-6) return false;
    return true;
  }

  // Richest-O2 deco gas usable at depth, or the current gas if none is better.
  function bestGas(env, gases, depth, current) {
    let best = current;
    for (const gas of gases) {
      if (gasUsable(env, gas, depth) && gas.o2 > best.o2 + 1e-9) best = gas;
    }
    return best;
  }

  // NOAA single-exposure limits as piecewise-linear segments (Baker): limit = slope * pO2 + intercept (min).
  const CNS_RANGES = [
    [0.5, 0.6, -1800, 1800], [0.6, 0.7, -1500, 1620], [0.7, 0.8, -1200, 1410], [0.8, 0.9, -900, 1170],
    [0.9, 1.1, -600, 900], [1.1, 1.5, -300, 570], [1.5, Infinity, -750, 1245]
  ];

  function cnsLimit(pO2) {
    if (pO2 <= 0.5) return Infinity;
    const range = CNS_RANGES.find(r => pO2 <= r[1]);
    return Math.max(range[2] * pO2 + range[3], 1);
  }

  // Oxygen toxicity for a linear pO2 change: CNS as a fraction of the NOAA limit, OTU per Lambertsen.
  function oxygenExposure(pStart, pEnd, minutes) {
    if (!(minutes > 0)) return { cns: 0, otu: 0 };
    const steps = Math.max(1, Math.ceil(minutes * 12));
    const dt = minutes / steps;
    let cns = 0, otu = 0;
    for (let i = 0; i < steps; i++) {
      const pO2 = pStart + (pEnd - pStart) * (i + 0.5) / steps;
      cns += dt / cnsLimit(pO2);
      if (pO2 > 0.5) otu += dt * Math.pow((pO2 - 0.5) / 0.5, 0.833);
    }
    return { cns, otu };
  }

  function travelTime(env, from, to) {
    return Math.abs(to - from) / (to > from ? env.descentRate : env.ascentRate);
  }

  // Minutes left at depth before a direct ascent would violate GF High.
  function noDecoLimit(env, tissues, depth, gas, cap = 999) {
    const t = cloneTissues(tissues);
    for (let m = 0; m < cap; m++) {
      const probe = cloneTissues(t);
      loadSegment(env, probe, depth, 0, travelTime(env, depth, 0), gas);
      if (ceilingDepth(env, t, env.gfHigh) > 0 || ceilingDepth(env, probe, env.gfHigh) > 0) return m;
      loadSegment(env, t, depth, depth, 1, gas);
    }
    return cap;
  }

  const TIMELINE_NDL_CAP = 99;

  /**
   * levels:    [{depth, minutes, gas}] in dive order (gas from makeGas)
   * decoGases: [makeGas(..., {switchDepth, maxPpO2})]
   * options:   overrides for DEFAULTS
   */
  function planDive(levels, decoGases, options) {
    const env = makeEnv(options);
    const tissues = initialTissues(env);
    const rows = [], samples = [], warnings = [];
    let depth = 0, run = 0, gas = levels[0].gas, firstStop = 0;

    const oxygen = { cns: 0, otu: 0 };
    // Timeline point: ceiling on the active GF, NDL (GF High, capped), GF99 (% of the raw M-value
    // at current depth, floored at 0) and cumulative CNS %.
    const sample = () => {
      const point = {
        t: run, depth, gas,
        ceiling: ceilingDepth(env, tissues, firstStop ? gfAtDepth(env, depth, firstStop) : env.gfLow),
        ndl: depth > 0 ? noDecoLimit(env, tissues, depth, gas, TIMELINE_NDL_CAP) : null,
        gf99: Math.max(0, ...gradients(env, tissues, depth)) * 100,
        cns: oxygen.cns * 100
      };
      const last = samples[samples.length - 1];
      if (last && Math.abs(last.t - run) < 1e-9) samples[samples.length - 1] = point;
      else samples.push(point);
    };
    const expose = (from, to, minutes) => {
      const dose = oxygenExposure(ppO2(env, from, gas), ppO2(env, to, gas), minutes);
      oxygen.cns += dose.cns;
      oxygen.otu += dose.otu;
    };
    // Load a linear segment in short slices so the chart has a dense timeline (Schreiner slices are exact).
    const SAMPLE_STEP = 0.25;
    const advance = (to, minutes) => {
      const from = depth, slices = Math.max(1, Math.ceil(minutes / SAMPLE_STEP - 1e-9));
      for (let i = 1; i <= slices; i++) {
        const next = i === slices ? to : from + (to - from) * i / slices;
        loadSegment(env, tissues, depth, next, minutes / slices, gas);
        expose(depth, next, minutes / slices);
        run += minutes / slices;
        depth = next;
        sample();
      }
    };
    const addRow = (type, stop) => rows.push({
      type, depth, stop, run, gas,
      ppO2: type === 'surface' ? null : ppO2(env, depth, gas),
      ead: type === 'surface' ? null : narcoticDepth(env, depth, gas),
      density: type === 'surface' ? null : gasDensity(env, depth, gas)
    });
    const travel = (to, travelGas) => {
      const minutes = travelTime(env, depth, to);
      gas = travelGas;
      if (!(minutes > 0)) return;
      advance(to, minutes);
    };
    const stay = minutes => {
      if (!(minutes > 0)) return;
      advance(depth, minutes);
    };

    sample();
    levels.forEach((level, index) => {
      const descending = level.depth > depth;
      const minutes = travelTime(env, depth, level.depth);
      if (minutes > 0) {
        travel(level.depth, descending ? level.gas : gas);
        addRow(descending ? 'descent' : 'ascent', null);
        sample();
        if (!descending && ceilingDepth(env, tissues, env.gfLow) > depth + 0.05) {
          warnings.push({ code: 'ceilingViolation', depth });
        }
      }
      gas = level.gas;
      const atDepth = index === 0 && env.firstLevelIncludesDescent ? Math.max(0, level.minutes - minutes) : level.minutes;
      stay(atDepth);
      addRow('level', atDepth);
      sample();
    });

    const bottomRun = run;
    const endTissues = cloneTissues(tissues);
    const ndl = noDecoLimit(env, tissues, depth, gas);
    const bottomCeiling = ceilingDepth(env, tissues, env.gfLow);

    const grid = env.stopInterval;
    const deepestGridStop = Math.floor(depth / grid + 1e-9) * grid;
    // No stops when a direct ascent stays within GF High (inside the no-deco limit).
    const direct = cloneTissues(tissues);
    loadSegment(env, direct, depth, 0, travelTime(env, depth, 0), gas);
    const directOk = ceilingDepth(env, tissues, env.gfHigh) <= 0 && ceilingDepth(env, direct, env.gfHigh) <= 0;
    if (!directOk && bottomCeiling > 1e-9) {
      firstStop = Math.max(roundUpTo(bottomCeiling, grid), env.lastStop);
      firstStop = Math.min(firstStop, deepestGridStop);
    }

    const stopsNeeded = firstStop > 0;
    let totalStop = 0;

    if (stopsNeeded) {
      // Gas switches that become available below the first deco stop get their own short stop.
      for (let d = deepestGridStop; d > firstStop; d -= grid) {
        const better = bestGas(env, decoGases, d, gas);
        if (better === gas) continue;
        if (depth > d) {
          travel(d, gas);
          addRow('ascent', null);
        }
        const arrived = run;
        gas = better;
        stay(Math.ceil(run + env.gasSwitchMinutes - 1e-6) - run);
        totalStop += run - arrived;
        addRow('switch', run - arrived);
        sample();
      }

      if (depth > firstStop) {
        travel(firstStop, gas);
        addRow('ascent', null);
        sample();
      }

      let stop = firstStop, arrived = run;
      while (stop > 0) {
        const next = stop <= env.lastStop ? 0 : Math.max(stop - grid, 0);
        const before = gas;
        gas = bestGas(env, decoGases, stop, gas);
        const gfNext = gfAtDepth(env, next, firstStop);
        let minutes = Math.max(0, Math.ceil(run - 1e-6) - run);
        stay(minutes);
        while (ceilingDepth(env, tissues, gfNext) > next + 1e-6 && minutes < env.maxStopMinutes) {
          stay(1);
          minutes += 1;
          sample();
        }
        totalStop += minutes;
        if (minutes > 1e-6 || gas !== before) {
          addRow('stop', run - arrived);
          sample();
          arrived = run;
        }
        travel(next, gas);
        stop = next;
      }
    } else if (depth > 0) {
      travel(0, gas);
    }
    addRow('surface', null);
    sample();

    return {
      env, rows, samples, warnings, tissues, endTissues,
      firstStop, bottomRun, bottomCeiling, ndl,
      runtime: run,
      cns: oxygen.cns * 100, // % of the NOAA single-exposure limit
      otu: oxygen.otu,
      tts: run - bottomRun,
      totalStop,
      maxDepth: Math.max(0, ...levels.map(level => level.depth)),
      endGradients: gradients(env, endTissues, 0)
    };
  }

  // ---------- gas density & gas planning ----------

  // Gas densities at 0 °C, 1 atm (g/L); the usual basis for the 5.2 / 6.2 g/L breathing-gas guidance.
  const DENSITY = { o2: 1.429, n2: 1.251, he: 0.1786 };
  const DENSITY_ADVISORY = 5.2; // g/L: recommended maximum
  const DENSITY_LIMIT = 6.2;    // g/L: hard maximum

  function gasDensity(env, depth, gas) {
    const surface = gas.o2 * DENSITY.o2 + gas.n2 * DENSITY.n2 + gas.he * DENSITY.he;
    return surface * env.ambient(depth) / ATM;
  }

  /**
   * Gas used per mix over a planned dive, integrated along the timeline.
   * opts: { bottomRmv, decoRmv } — respiratory minute volume in L/min at the surface; the bottom RMV applies until
   * the end of the bottom phase.
   * Returns [{ gas, liters, bottomLiters, minutes, maxDepth, maxDensity }] in order of first use.
   */
  function gasUsage(result, opts) {
    const env = result.env, samples = result.samples, byLabel = new Map();
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1], b = samples[i], dt = b.t - a.t;
      if (!(dt > 0)) continue;
      const bottom = b.t <= result.bottomRun + 1e-9;
      const rmv = bottom ? opts.bottomRmv : opts.decoRmv;
      const avgDepth = (a.depth + b.depth) / 2;
      const liters = rmv * env.ambient(avgDepth) * dt;
      let use = byLabel.get(b.gas.label);
      if (!use) {
        use = { gas: b.gas, liters: 0, bottomLiters: 0, minutes: 0, maxDepth: 0, maxDensity: 0 };
        byLabel.set(b.gas.label, use);
      }
      use.liters += liters;
      if (bottom) use.bottomLiters += liters;
      use.minutes += dt;
      use.maxDepth = Math.max(use.maxDepth, a.depth, b.depth);
      use.maxDensity = Math.max(use.maxDensity, gasDensity(env, Math.max(a.depth, b.depth), b.gas));
    }
    return [...byLabel.values()];
  }

  /**
   * Minimum gas ("rock bottom") on the bottom mix: a team sharing gas at a stressed RMV, solving the problem
   * at depth, then ascending to the first gas switch (or the surface when there is none).
   * opts: { depth, targetDepth, teamRmv (L/min, whole team), problemMinutes, ascentRate }
   */
  function rockBottom(env, opts) {
    const ascent = Math.max(0, opts.depth - opts.targetDepth) / opts.ascentRate;
    const liters = opts.teamRmv * (opts.problemMinutes * env.ambient(opts.depth) +
      ascent * env.ambient((opts.depth + opts.targetDepth) / 2));
    return { liters, ascentMinutes: ascent };
  }

  global.Deco = {
    ATM, DEFAULTS, TIMELINE_NDL_CAP, DENSITY_ADVISORY, DENSITY_LIMIT, models: Object.keys(N2_A),
    makeEnv, makeGas, gasLabel, planDive, modDepth, ppO2, narcoticDepth, equivalentAirDepth, equivalentNarcoticDepth,
    ceilingDepth, gradients, initialTissues, cloneTissues, loadSegment, oxygenExposure,
    gasDensity, gasUsage, rockBottom
  };
})(typeof window !== 'undefined' ? window : globalThis);
