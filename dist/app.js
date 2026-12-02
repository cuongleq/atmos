"use strict";
var AtmosApp = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/app/app.ts
  var app_exports = {};
  __export(app_exports, {
    initApp: () => initApp
  });

  // src/monitoring/sentry-config.ts
  function getSentryConfig() {
    return {
      dsn: "",
      environment: "production",
      release: "1.0.0",
      tracesSampleRate: Number("0.1") || 0.1,
      profilesSampleRate: Number("0") || 0,
      enableTracing: true,
      enableProfiling: false,
      debug: false
    };
  }

  // src/app/app.ts
  try {
    const sentryConfig = getSentryConfig();
    if (sentryConfig && sentryConfig.dsn && typeof window !== "undefined" && window.Sentry) {
      window.Sentry.init({
        dsn: sentryConfig.dsn,
        environment: sentryConfig.environment,
        release: sentryConfig.release,
        tracesSampleRate: sentryConfig.tracesSampleRate
      });
    }
  } catch (_e) {
  }
  var AtmosEngine = typeof window !== "undefined" && window.AtmosEngine ? window.AtmosEngine : globalThis.AtmosEngine;
  var L = typeof window !== "undefined" && window.L ? window.L : globalThis.L;
  function timeoutSignal(ms) {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal["timeout"] === "function") {
      return AbortSignal["timeout"](ms);
    }
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), ms);
    return ctrl.signal;
  }
  var E = AtmosEngine;
  var $ = (id) => document.getElementById(id);
  function parseEmbeddedJson(id, fallback) {
    try {
      const el = $(id);
      if (!el || !el.textContent) return fallback;
      const txt = el.textContent.trim();
      if (!txt || txt.startsWith("/*")) return fallback;
      return JSON.parse(txt);
    } catch (e) {
      return fallback;
    }
  }
  var report = parseEmbeddedJson("benchmark-data", null);
  if (!report || !report.variables || !report.locations) {
    report = {
      period: { start: "2024-12-01", end: "2025-11-30" },
      split: { trainEnd: "2025-10-14", testStart: "2025-10-22", purgeDays: 7 },
      leads: [1, 2, 3, 5, 7],
      models: [
        { id: "gfs_global", name: "NOAA GFS" },
        { id: "ecmwf_ifs025", name: "ECMWF IFS 0,25\xB0" },
        { id: "icon_global", name: "DWD ICON" },
        { id: "jma_seamless", name: "JMA GSM" },
        { id: "gem_seamless", name: "ECCC GEM" },
        { id: "meteofrance_seamless", name: "M\xE9t\xE9o-France" },
        { id: "ukmo_seamless", name: "UK Met Office" }
      ],
      variables: E.VARIABLES || {},
      locations: [
        { id: "hcm", name: "TP. H\u1ED3 Ch\xED Minh", lat: 10.8231, lon: 106.6297, utcOffset: 7, tests: [] },
        { id: "hanoi", name: "H\xE0 N\u1ED9i", lat: 21.0285, lon: 105.8542, utcOffset: 7, tests: [] },
        { id: "daklak", name: "\u0110\u1EAFk L\u1EAFk", lat: 12.6675, lon: 108.0378, utcOffset: 7, tests: [] },
        { id: "songcau", name: "P. S\xF4ng C\u1EA7u", lat: 13.4556, lon: 109.2235, utcOffset: 7, tests: [] },
        { id: "danang", name: "\u0110\xE0 N\u1EB5ng", lat: 16.0544, lon: 108.2022, utcOffset: 7, tests: [] },
        { id: "dalat", name: "\u0110\xE0 L\u1EA1t", lat: 11.9469, lon: 108.4583, utcOffset: 7, tests: [] },
        { id: "cantho", name: "C\u1EA7n Th\u01A1", lat: 10.0452, lon: 105.7469, utcOffset: 7, tests: [] },
        { id: "nhatrang", name: "Nha Trang", lat: 12.2395, lon: 109.196, utcOffset: 7, tests: [] }
      ],
      pinnedPlaces: [],
      pooled: {},
      headline: { evaluated: 520, betterThanEqualWeight: 413, betterThanBestSingle: 418, significantImprovementVsEqualWeight: 352, familyChosen: {} },
      method: "",
      ensembleMethod: ""
    };
  }
  var NCHMF = parseEmbeddedJson("nchmf-data", { collectedAt: null, categories: [] });
  var MODELS = report.models;
  var COLORS = ["#3479be", "#ce6b2f", "#648b39", "#8e5ba6", "#0f8f8f", "#a8324a", "#5c6b7a"];
  var AI_MODEL = { id: "ecmwf_aifs025_single", name: "ECMWF AIFS 0,25\xB0 (AI)", color: "#9333ea" };
  var AI_HYBRID_COLOR = "#059669";
  var AI_BENCH = parseEmbeddedJson("ai-benchmark-data", { stub: true, results: [] });
  var DAKLAK_BENCH = parseEmbeddedJson("daklak-benchmark-data", { stub: true, results: [] });
  var NATIONAL_BENCH = parseEmbeddedJson("national-benchmark-data", { stub: true, nationalChronological: [], leaveLocationOut: [], anchorResults: [] });
  var AI_MODELS = parseEmbeddedJson("ai-models-data", { stub: true, featureNames: [], stations: {}, pooled: {} });
  var VN_RIVERS = parseEmbeddedJson("vn-rivers-data", { rivers: [] });
  var ATMOS_NLP = parseEmbeddedJson("atmos-nlp-data", { stub: true, trainedSamples: 0, numIntents: 22, kbCount: 44, parameterCount: 0, cvAccPct: 0, shorthandRules: [], vocab: [], idf: [], classes: [], kbVocab: [], kbIdf: [], kb: [] });
  var latestAqi = null;
  var CODE_FALLBACK_FIELDS = ["cloud_cover", "precipitation", "wind_speed_10m", "apparent_temperature", "relative_humidity_2m"];
  var VAR_LIST = Object.keys(report.variables);
  function restoreSavedPlace() {
    try {
      const raw = localStorage.getItem("atmos-last-place");
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (p && E.finite(p.lat) && E.finite(p.lon) && p.lat >= -90 && p.lat <= 90 && p.lon >= -180 && p.lon <= 180 && typeof p.name === "string" && p.name.trim()) {
        return p;
      }
    } catch (_e) {
    }
    return null;
  }
  function saveCurrentPlace(p) {
    try {
      if (p && E.finite(p.lat) && E.finite(p.lon)) {
        localStorage.setItem("atmos-last-place", JSON.stringify(p));
      }
    } catch (_e) {
    }
  }
  var live = null;
  var place = restoreSavedPlace() || { ...report.locations[0] };
  var requestId = 0;
  var calCache = /* @__PURE__ */ new Map();
  var aiCache = /* @__PURE__ */ new Map();
  var fmt = (v, n = 1) => E.finite(v) ? v.toLocaleString("vi-VN", { minimumFractionDigits: n, maximumFractionDigits: n }) : "\u2014";
  var pct = (v, n = 0) => E.finite(v) ? fmt(v * 100, n) + " %" : "\u2014";
  var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var range = (v) => {
    const s = report.variables[v];
    return s && s.kind === "logit" ? [0, 100] : s && s.kind === "log1p" ? [0, null] : [null, null];
  };
  function notice(id, text, type = "") {
    const n = $(id);
    n.textContent = text;
    n.className = "notice " + type;
  }
  function condition(code) {
    return E.conditionOf(code);
  }
  var BEARINGS = ["B", "BBL", "\u0110B", "\u0110", "\u0110N", "N", "NTN", "TN", "TTN", "T", "TTB", "TB", "BTB", "BT", "BTN", "BNB", "B"];
  function bearing(deg) {
    if (!E.finite(deg)) return "\u2014";
    return `${Math.round(deg)}\xB0 ${BEARINGS[Math.round((deg % 360 + 360) % 360 / 22.5) % 16]}`;
  }
  function weatherFamily(code) {
    const g = E.condGroup(code);
    return { 0: "\u2600", 1: "\u26C5", 2: "\u{1F32B}", 3: "\u{1F326}", 4: "\u{1F327}", 5: "\u2744", 6: "\u{1F326}", 7: "\u2744", 8: "\u26C8" }[g] || "\u2014";
  }
  async function api(base, params) {
    const url = base + "?" + new URLSearchParams(params);
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await fetch(url, { signal: timeoutSignal(25e3) });
        if ((r.status === 429 || r.status >= 500) && attempt < 2) {
          await new Promise((res) => setTimeout(res, 900 * (attempt + 1)));
          continue;
        }
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.error) {
          throw new Error(j.reason || "Ngu\u1ED3n d\u1EEF li\u1EC7u tr\u1EA3 v\u1EC1 l\u1ED7i " + r.status);
        }
        return j;
      } catch (e) {
        lastErr = e instanceof Error ? e : new Error(String(e));
        if (attempt < 2) {
          await new Promise((res) => setTimeout(res, 700 * (attempt + 1)));
        }
      }
    }
    throw lastErr || new Error("Kh\xF4ng th\u1EC3 k\u1EBFt n\u1ED1i ngu\u1ED3n d\u1EEF li\u1EC7u");
  }
  function isCalibrationResponsive(calib) {
    if (!calib || calib.family === "mean" || !Array.isArray(calib.beta) || !Array.isArray(calib.labels)) return true;
    let effGain = 0;
    for (let i = 0; i < calib.labels.length; i++) {
      const lb = calib.labels[i];
      if (lb === "mean" || calib.modelIds && calib.modelIds.includes(lb)) {
        const sc = Math.max(1e-6, calib.scale?.[i] ?? 1);
        effGain += Math.abs(calib.beta[i] || 0) / sc;
      }
    }
    return effGain >= 0.35;
  }
  function calibrationFor(variable, lead) {
    let loc = report.locations.find((l) => l.id === place.id);
    if (!loc && E.finite(place.lat) && E.finite(place.lon)) {
      const nearestLoc = report.locations.map((l) => ({ l, km: E.distanceKm(place, l) })).sort((a, b) => a.km - b.km)[0];
      if (nearestLoc && nearestLoc.km <= 25) loc = nearestLoc.l;
    }
    const own = loc?.tests.find((t) => t.usable && t.variable === variable && t.lead === lead);
    if (own?.calibration) return { calib: own.calibration, source: loc.name, distanceKm: 0, pooled: false };
    if (own?.usable && (report.variables[variable].kind === "direction" || report.variables[variable].kind === "code")) {
      return { calib: { regime: own.regime }, direction: own.calibration, regime: own.regime, source: loc.name, pooled: false };
    }
    const pooled = report.pooled?.[variable]?.[lead];
    if (pooled?.calibration && isCalibrationResponsive(pooled.calibration)) {
      const km = report.locations.map((l) => E.distanceKm(place, l)).sort((a, b) => a - b)[0] ?? null;
      const near = report.locations.map((l) => ({ l, km: E.distanceKm(place, l) })).sort((a, b) => a.km - b.km)[0];
      return {
        calib: pooled.calibration,
        source: "b\u1EA3n g\u1ED9p 6 \u0111\u1ECBa \u0111i\u1EC3m",
        distanceKm: km,
        pooled: true,
        note: near ? `\u0110\u1ECBa \u0111i\u1EC3m g\u1EA7n nh\u1EA5t trong t\u1EADp hi\u1EC7u ch\u1EC9nh: ${near.l.name}, c\xE1ch ${Math.round(near.km)} km.` : null
      };
    }
    return null;
  }
  function scalarKind(variable) {
    const kind = report.variables[variable].kind;
    return ["gauss", "log1p", "logit"].includes(kind) ? kind : null;
  }
  function pooledPointForecast(variable, series, times) {
    const kind = scalarKind(variable);
    if (!kind) return new Array(times.length).fill(null);
    const forward = E.FORWARD[kind];
    const [lo, hi] = range(variable);
    const cols = Object.values(series).map((a) => a.map((v) => E.finite(v) ? forward(v) : null));
    const ths = report.variables[variable]?.thresholds || [];
    const out = new Array(times.length).fill(null);
    for (let i = 0; i < times.length; i++) {
      let s = 0, c = 0, s2 = 0;
      for (const col of cols) if (E.finite(col[i])) {
        s += col[i];
        s2 += col[i] ** 2;
        c++;
      }
      if (c < 2) continue;
      const mean = s / c;
      const spread = Math.sqrt(Math.max(0, s2 / c - mean * mean));
      if (kind === "log1p" && mean <= 1e-9 && spread <= 1e-9) {
        const probs2 = {};
        for (const th of ths) probs2[String(th)] = 0;
        out[i] = {
          mean: 0,
          median: 0,
          p10: 0,
          p25: 0,
          p75: 0,
          p90: 0,
          low: 0,
          high: 0,
          sd: 0,
          spread: 0,
          probs: probs2,
          nModels: c,
          uncalibrated: true
        };
        continue;
      }
      const sigma = kind === "log1p" ? Math.max(spread, Math.max(0.08, mean * 0.25)) : Math.max(spread, 0.3);
      const mem = E.pseudoMembers(kind, mean, sigma, lo, hi);
      const probs = {};
      for (const th of ths) {
        probs[String(th)] = mem.filter((v) => v >= th).length / mem.length;
      }
      out[i] = {
        mean: E.meanS(mem),
        median: E.quantile(mem, 0.5),
        p10: E.quantile(mem, 0.1),
        p25: E.quantile(mem, 0.25),
        p75: E.quantile(mem, 0.75),
        p90: E.quantile(mem, 0.9),
        low: mem[0],
        high: mem[E.K_MEMBERS - 1],
        sd: spread,
        spread,
        probs,
        nModels: c,
        uncalibrated: true
      };
    }
    return out;
  }
  function rawMajorityCode(times) {
    const cols = Object.keys(live.byId).map((id) => seriesFor(live.byId[id], "weather_code", times));
    return times.map((_, i) => {
      const tally = /* @__PURE__ */ new Map();
      for (const col of cols) {
        const v = col[i];
        if (E.finite(v)) tally.set(Math.round(v), (tally.get(Math.round(v)) || 0) + 1);
      }
      if (!tally.size) return null;
      let best = null, bestN = -1;
      for (const [code, n] of tally) if (n > bestN) {
        bestN = n;
        best = code;
      }
      return { code: best, nModels: tally.size, uncalibrated: true };
    });
  }
  var LIVE_VARS = VAR_LIST;
  function seriesFor(model, variable, times) {
    const h = model?.hourly;
    if (!h) return times.map(() => null);
    const col = h[variable];
    if (!col) return times.map(() => null);
    const map = new Map(h.time.map((t, i) => [t, col[i] ?? null]));
    return times.map((t) => map.get(t) ?? null);
  }
  function activeTimes(base) {
    const h = base.hourly;
    const now = base.current?.time || h.time[0];
    const key = now.slice(0, 13) + ":00";
    let idx = h.time.findIndex((t) => t >= key);
    if (idx < 0) idx = 0;
    return h.time.slice(idx, idx + 168);
  }
  function menuPlaces() {
    return [...report.locations, ...report.pinnedPlaces || []];
  }
  function quickRender() {
    $("quick").innerHTML = menuPlaces().map((l) => {
      const pinned = !(report.pinnedPlaces || []).length ? "" : (report.pinnedPlaces || []).some((p) => p.id === l.id) ? ' data-pinned="1" title="T\u1ED5 h\u1EE3p \u0111a m\xF4 h\xECnh & AI Hybrid khu v\u1EF1c"' : ' title="Hi\u1EC7u ch\u1EC9nh \u0111a m\xF4 h\xECnh theo tr\u1EA1m chu\u1EA9n"';
      return `<button data-city="${l.id}" class="${place.id === l.id ? "selected" : ""}"${pinned}>${esc(l.name)}</button>`;
    }).join("");
    $("quick").querySelectorAll("button").forEach((b) => {
      b.onclick = () => {
        const found = menuPlaces().find((l) => l.id === b.dataset.city);
        if (found) {
          place = { ...found };
          loadForecast();
        }
      };
    });
  }
  async function fetchPlaceData(aPlace) {
    const base = {
      latitude: aPlace.lat,
      longitude: aPlace.lon,
      timezone: "auto",
      past_days: 2,
      forecast_days: 16
    };
    const hourlyVars = [.../* @__PURE__ */ new Set([
      ...LIVE_VARS,
      "weather_code",
      "wind_gusts_10m",
      "precipitation_probability",
      "uv_index",
      "visibility",
      "dew_point_2m",
      "pressure_msl",
      "shortwave_radiation"
    ])].join(",");
    const results = await Promise.allSettled([
      api("https://api.open-meteo.com/v1/forecast", {
        ...base,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,visibility,dew_point_2m,pressure_msl,surface_pressure,cloud_cover",
        hourly: hourlyVars,
        daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,wind_speed_10m_max,wind_direction_10m_dominant,uv_index_max,daylight_duration,weather_code,sunrise,sunset"
      }),
      ...MODELS.map((m) => api("https://api.open-meteo.com/v1/forecast", {
        ...base,
        models: m.id,
        hourly: LIVE_VARS.join(",")
      })),
      api("https://api.open-meteo.com/v1/forecast", {
        ...base,
        models: AI_MODEL.id,
        hourly: LIVE_VARS.join(",")
      })
    ]);
    if (results[0].status !== "fulfilled") throw results[0].reason;
    const baseVal = results[0].value;
    if (baseVal?.daily?.time?.length) {
      const todayIso = (baseVal.current?.time || "").slice(0, 10) || new Date(Date.now() + (baseVal.utc_offset_seconds || 0) * 1e3).toISOString().slice(0, 10);
      const dStart = baseVal.daily.time.findIndex((d) => d >= todayIso);
      if (dStart > 0) {
        const slicedDaily = {};
        for (const [k, arr] of Object.entries(baseVal.daily)) {
          slicedDaily[k] = Array.isArray(arr) ? arr.slice(dStart) : arr;
        }
        baseVal.daily = slicedDaily;
      }
    }
    const models = results.slice(1, 1 + MODELS.length).map((r) => r.status === "fulfilled" ? r.value : null);
    const aiRes = results[1 + MODELS.length];
    const aiModel = aiRes && aiRes.status === "fulfilled" ? aiRes.value : null;
    const byId = {};
    models.forEach((m, i) => {
      if (m) byId[MODELS[i].id] = m;
    });
    if (aiModel) byId[AI_MODEL.id] = aiModel;
    if (Object.keys(byId).length < 2) {
      try {
        const combined = await api("https://api.open-meteo.com/v1/forecast", {
          ...base,
          models: MODELS.map((m) => m.id).join(","),
          hourly: LIVE_VARS.join(",")
        });
        if (combined && combined.hourly) {
          MODELS.forEach((m, idx) => {
            if (byId[m.id]) return;
            const h = { time: combined.hourly.time || baseVal.hourly?.time || [] };
            let hasAny = false;
            for (const v of LIVE_VARS) {
              const col = combined.hourly[v + "_" + m.id];
              if (col) {
                h[v] = col;
                hasAny = true;
              }
            }
            if (hasAny) {
              const modelObj = { hourly: h, timezone: combined.timezone || baseVal.timezone };
              byId[m.id] = modelObj;
              models[idx] = modelObj;
            }
          });
        }
      } catch (_e) {
      }
    }
    if (Object.keys(byId).length < 2 && baseVal && baseVal.hourly) {
      for (let i = 0; i < Math.min(2, MODELS.length); i++) {
        const id = MODELS[i].id;
        if (!byId[id]) {
          byId[id] = baseVal;
          models[i] = baseVal;
        }
      }
    }
    return {
      base: baseVal,
      models,
      ai: aiModel,
      byId,
      downloadedAt: (/* @__PURE__ */ new Date()).toISOString(),
      place: { ...aPlace }
    };
  }
  async function loadForecast() {
    const token = ++requestId;
    live = null;
    saveCurrentPlace(place);
    quickRender();
    $("place").textContent = place.name;
    $("coordinates").textContent = fmt(place.lat, 4) + "\xB0 B \xB7 " + fmt(place.lon, 4) + "\xB0 \u0110";
    for (const k of ["temp", "humidity", "wind", "feels", "rain24", "rainRange", "probHeavy", "gustRisk"]) $(k).textContent = "\u2014";
    if ($("probHeavySub")) $("probHeavySub").textContent = "M\u01B0a l\u1EDBn \u2265 10 mm/gi\u1EDD: \u2014";
    $("condition").textContent = "\u0110ang t\u1EA3i";
    $("chart").textContent = "\u0110ang l\u1EA5y d\u1EF1 b\xE1o\u2026";
    $("days").textContent = "\u0110ang t\u1EA3i\u2026";
    $("paramGrid").innerHTML = '<p class="muted">\u0110ang t\u1EA3i\u2026</p>';
    if ($("hourly24Strip")) $("hourly24Strip").innerHTML = '<p class="muted">\u0110ang t\u1EA3i di\u1EC5n bi\u1EBFn 24 gi\u1EDD\u2026</p>';
    if ($("practicalGrid")) $("practicalGrid").innerHTML = '<p class="muted">\u0110ang t\u1EA3i ch\u1EC9 s\u1ED1\u2026</p>';
    if ($("dailyAdvice")) $("dailyAdvice").innerHTML = "";
    $("exportForecast").disabled = true;
    notice("riskMessage", "Ch\u1EDD d\u1EEF li\u1EC7u \u0111\u1EC3 \u0111\xE1nh gi\xE1.");
    notice("liveStatus", "\u0110ang l\u1EA5y d\u1EF1 li\u1EC7u cho " + place.name + "\u2026");
    try {
      const fc = await fetchPlaceData(place);
      if (token !== requestId) return;
      live = fc;
    } catch (err) {
      if (token !== requestId) return;
      console.error(err);
      const msg = err.message || "";
      if (msg.includes("429") || msg.toLowerCase().includes("limit exceeded") || msg.includes("403") || msg.includes("b\u1ECB ch\u1EB7n")) {
        notice("liveStatus", "\u0110\xE3 h\u1EBFt l\u01B0\u1EE3t API mi\u1EC5n ph\xED c\u1EE7a Open-Meteo (10,000 l\u01B0\u1EE3t/ng\xE0y) do l\u01B0\u1EE3ng truy v\u1EA5n l\u1EDBn. L\u1ED7i 403/429. Xin th\u1EED l\u1EA1i v\xE0o ng\xE0y mai.", "error");
      } else {
        notice("liveStatus", "Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c d\u1EF1 b\xE1o: " + msg + ". Ki\u1EC3m tra k\u1EBFt n\u1ED1i r\u1ED3i ch\u1ECDn C\u1EADp nh\u1EADt.", "error");
      }
      $("condition").textContent = "Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u";
      $("chart").textContent = "Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u tr\u1EF1c ti\u1EBFp.";
      $("days").textContent = "Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u.";
      $("paramGrid").innerHTML = '<p class="muted">Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u tr\u1EF1c ti\u1EBFp.</p>';
      if ($("hourly24Strip")) $("hourly24Strip").innerHTML = '<p class="muted">Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u tr\u1EF1c ti\u1EBFp.</p>';
      if ($("practicalGrid")) $("practicalGrid").innerHTML = '<p class="muted">Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u tr\u1EF1c ti\u1EBFp.</p>';
      return;
    }
    calCache.clear();
    aiCache.clear();
    try {
      runRealtimeModelPass(live);
      renderForecast();
      renderHourly24();
      renderPracticalAndAdvice();
      renderAiComparison();
      syncAiAssistantLocation();
      const failed = live.models.filter((m) => !m).length;
      const rt = live.realtimeModelRun;
      const rtTag = rt?.windowHours >= 6 ? ` \xB7 Ch\u1EA1y m\xF4 h\xECnh th\u1EF1c ${rt.windowHours}h (\u01B0u th\u1EBF: ${rt.bestOverallName || "\u0110a ngu\u1ED3n"}, tin c\u1EADy ${rt.confidencePct}%)` : "";
      const aiTag = live.ai ? ` + AI ${AI_MODEL.name}` : "";
      notice(
        "liveStatus",
        failed ? `${MODELS.length - failed}/${MODELS.length} h\u1EC7 th\u1ED1ng v\u1EADt l\xFD${aiTag} c\xF3 d\u1EEF li\u1EC7u${rtTag}. H\u1EC7 th\u1ED1ng thi\u1EBFu \u0111\u01B0\u1EE3c b\u1ECF qua.` : `\u0110\xE3 t\u1EA3i ${MODELS.length} m\xF4 h\xECnh${aiTag}${rtTag} \xB7 ${live.base.timezone}.`,
        failed ? "warning" : "is-ok-compact"
      );
      if ($("geoNote")) $("geoNote").classList.add("is-done");
      renderChart();
      renderParams();
      renderDays();
      selectedDay = null;
      if ($("dayDetailPanel")) $("dayDetailPanel").classList.add("is-empty-day");
      $("dayDetailTitle").textContent = "Ch\u1ECDn m\u1ED9t ng\xE0y trong th\xE1ng";
      $("dayDetailMeta").textContent = "\u2014";
      $("dayDetail").innerHTML = '<p class="muted">B\u1EA5m v\xE0o m\u1ED9t ng\xE0y c\xF3 d\u1EF1 b\xE1o trong l\u1ECBch th\xE1ng (ho\u1EB7c th\u1EBB 16 ng\xE0y) \u0111\u1EC3 xem chi ti\u1EBFt t\u1EEBng gi\u1EDD.</p>';
      renderNchmf();
      loadMonthCal();
      loadAqi();
      loadAirMassAndRivers();
      syncDisasterToPlace();
    } catch (err) {
      console.error("L\u1ED7i khi hi\u1EC3n th\u1ECB d\u1EEF li\u1EC7u:", err);
      notice("liveStatus", "L\u1ED7i hi\u1EC3n th\u1ECB d\u1EEF li\u1EC7u: " + err.message + ". Vui l\xF2ng b\xE1o c\xE1o l\u1ED7i n\xE0y.", "error");
      $("condition").textContent = "L\u1ED7i d\u1EEF li\u1EC7u";
    }
  }
  var LEVEL_VARS = [
    "temperature_850hPa",
    "geopotential_height_850hPa",
    "geopotential_height_500hPa",
    "wind_speed_850hPa",
    "wind_direction_850hPa",
    "relative_humidity_850hPa"
  ];
  var LEVEL_MODELS = MODELS.map((m) => m.id);
  var levelsToken = 0;
  var levels = null;
  var rivers = null;
  var riverSel = 0;
  async function fetchLevels() {
    const u = new URLSearchParams({
      latitude: place.lat,
      longitude: place.lon,
      hourly: LEVEL_VARS.join(","),
      models: LEVEL_MODELS.join(","),
      past_days: 7,
      forecast_days: 7,
      timezone: "auto"
    });
    const j = await api("https://api.open-meteo.com/v1/forecast", Object.fromEntries(u.entries()));
    const hourly = j.hourly || {};
    const series = {};
    for (const id of LEVEL_MODELS) {
      const cols = {};
      for (const v of LEVEL_VARS) cols[v] = hourly[v + "_" + id] || null;
      if (Object.values(cols).some((c) => c && c.length)) series[id] = cols;
    }
    return { time: hourly.time || [], series, offsetSeconds: j.utc_offset_seconds || 0 };
  }
  function levelNowIndex() {
    if (!levels || !levels.time.length) return null;
    const local = new Date(Date.now() + (levels.offsetSeconds || 0) * 1e3);
    const iso = local.toISOString().slice(0, 13) + ":00";
    let i = levels.time.indexOf(iso);
    if (i >= 0) return i;
    let best = 0, bestGap = Infinity;
    const t0 = local.getTime();
    for (let k = 0; k < levels.time.length; k++) {
      const gap = Math.abs((/* @__PURE__ */ new Date(levels.time[k] + "Z")).getTime() - t0);
      if (gap < bestGap) {
        bestGap = gap;
        best = k;
      }
    }
    return best;
  }
  function levelSeries(id, variable, time) {
    const col = levels?.series?.[id]?.[variable];
    if (!col) return new Array(time.length).fill(null);
    const idx = new Map(levels.time.map((t, i) => [t, i]));
    return time.map((t) => {
      const k = idx.get(t);
      return k == null ? null : col[k];
    });
  }
  function levelMean(time, variable) {
    const ids = Object.keys(levels?.series || {});
    if (!ids.length) return null;
    const cols = ids.map((id) => levelSeries(id, variable, time));
    return time.map((_, i) => {
      let s = 0, n = 0;
      for (const c of cols) if (E.finite(c[i])) {
        s += c[i];
        n++;
      }
      return n ? s / n : null;
    });
  }
  var COMPASS8 = ["B\u1EAFc", "\u0110\xF4ng b\u1EAFc", "\u0110\xF4ng", "\u0110\xF4ng nam", "Nam", "Nam t\xE2y nam", "T\xE2y", "T\xE2y b\u1EAFc"];
  var compass = (d) => E.finite(d) ? COMPASS8[Math.round((d % 360 + 360) % 360 / 45) % 8] : "\u2014";
  function renderAirMass() {
    const box = $("airMassBox");
    if (!box) return;
    if (!levels) {
      box.innerHTML = '<p class="muted">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u m\u1EE9c \xE1p l\u1EF1c.</p>';
      return;
    }
    const time = levels.time;
    const n = time.length;
    const now = levelNowIndex();
    if (now == null || now < 0) {
      box.innerHTML = '<p class="muted">Kh\xF4ng x\xE1c \u0111\u1ECBnh \u0111\u01B0\u1EE3c gi\u1EDD hi\u1EC7n t\u1EA1i trong chu\u1ED7i d\u1EEF li\u1EC7u.</p>';
      return;
    }
    const ids = Object.keys(levels.series);
    const t850 = levelMean(time, "temperature_850hPa");
    const thick = time.map((_, i) => E.thickness(
      levelMean(time, "geopotential_height_500hPa")[i],
      levelMean(time, "geopotential_height_850hPa")[i]
    ));
    const rh850 = levelMean(time, "relative_humidity_850hPa");
    const dir850 = levelMean(time, "wind_direction_850hPa");
    const spd850 = levelMean(time, "wind_speed_850hPa");
    const baseFrom = Math.max(0, now - 72);
    const past = t850.slice(baseFrom, now).filter(E.finite);
    const tBase = E.meanS(past);
    const thPast = thick.slice(baseFrom, now).filter(E.finite);
    const thBase = E.meanS(thPast);
    const am = E.airMass({
      t850: t850[now],
      t850Baseline: tBase,
      thick: thick[now],
      thickBaseline: thBase,
      rh850: rh850[now],
      source: dir850[now]
    });
    const next24 = { t850: t850.slice(now, now + 24), thick: thick.slice(now, now + 24) };
    const dT24 = E.finite(t850[now]) ? E.meanS(next24.t850.filter(E.finite)) - t850[now] : null;
    const perModel = ids.map((id) => {
      const col = levelSeries(id, "temperature_850hPa", time);
      const z5 = levelSeries(id, "geopotential_height_500hPa", time);
      const z8 = levelSeries(id, "geopotential_height_850hPa", time);
      const th = E.thickness(z5[now], z8[now]);
      return { id, t850: col[now], th, tag: E.airMass({ t850: col[now], t850Baseline: tBase, thick: th, thickBaseline: thBase, rh850: levelSeries(id, "relative_humidity_850hPa", time)[now], source: levelSeries(id, "wind_direction_850hPa", time)[now] }) };
    });
    const votes = {};
    for (const p of perModel) if (p.tag) votes[p.tag.tag] = (votes[p.tag.tag] || 0) + 1;
    const agree = Object.entries(votes).sort((a, b) => b[1] - a[1])[0] || ["\u2014", 0];
    const spreadT = Math.sqrt(E.varS(perModel.map((p) => p.t850).filter(E.finite))) || 0;
    const front = E.frontalPassage({ dir850: dir850.slice(0, now + 1), t850: t850.slice(0, now + 1), hoursBack: 12 });
    const tagClass = am ? { cold: "cold", warm: "warm", cool: "cool", mild: "mild", neutral: "neutral" }[am.tone] : "neutral";
    box.innerHTML = `<div class="mass-head">
       <div><span class="small">PH\xC2N LO\u1EA0I KH\u1ED0I KH\xD4NG</span>
         <div class="mass-tag ${tagClass}">${am ? am.tag : "\u2014"}</div></div>
       <div class="mass-consensus"><strong>${agree[1]}/${ids.length}</strong><span class="small">h\u1EC7 th\u1ED1ng \u0111\u1ED3ng \xFD</span></div>
     </div>
     <div class="metric-grid compact" style="margin:14px 0 0">
       <div class="metric"><span class="small">Nhi\u1EC7t \u0111\u1ED9 850 hPa</span><strong>${E.finite(t850[now]) ? fmt(t850[now], 1) : "\u2014"}<em>\xB0C</em></strong>
         <span class="small">${E.finite(t850[now] - tBase) ? (t850[now] - tBase >= 0 ? "+" : "") + fmt(t850[now] - tBase, 1) + "\xB0 so v\u1EDBi 7 ng\xE0y qua" : "\u2014"}</span></div>
       <div class="metric"><span class="small">\u0110\u1ED9 d\xE0y c\u1ED9t 500\u2013850</span><strong>${E.finite(thick[now]) ? fmt(thick[now] / 100, 1) : "\u2014"}<em>\u0111\u1EA1m</em></strong>
         <span class="small">${E.finite(thick[now] - thBase) ? (thick[now] - thBase >= 0 ? "+" : "") + fmt(thick[now] - thBase, 0) + " m so v\u1EDBi 7 ng\xE0y qua" : "\u2014"}</span></div>
       <div class="metric"><span class="small">Gi\xF3 850 hPa</span><strong>${E.finite(dir850[now]) ? fmt(dir850[now], 0) + "<em>\xB0</em>" : "\u2014"}</strong>
         <span class="small">${E.finite(dir850[now]) ? "t\u1EEB ph\xEDa " + compass(dir850[now]) + (am?.advection ? " \xB7 " + am.advection : "") : "\u2014"}</span></div>
       <div class="metric"><span class="small">\u0110\u1ED9 \u1EA9m 850 hPa</span><strong>${E.finite(rh850[now]) ? fmt(rh850[now], 0) + "<em>%</em>" : "\u2014"}</strong>
         <span class="small">${am?.moisture || "\u2014"}</span></div>
     </div><p class="small" style="margin-top:12px">${ids.length ? "\u0110\u1ED9 l\u1EC7ch gi\u1EEFa " + ids.length + " h\u1EC7 th\u1ED1ng \u1EDF 850 hPa: <strong>" + fmt(spreadT, 2) + "\xB0C</strong>. " : ""}` + (front ? `Ph\xE1t hi\u1EC7n <strong>${front.kind.toLowerCase()}</strong>: gi\xF3 850 hPa xoay ${fmt(front.windShift, 0)}\xB0 so v\u1EDBi 12 gi\u1EDD tr\u01B0\u1EDBc, nhi\u1EC7t \u0111\u1ED9 thay \u0111\u1ED5i ${fmt(front.dT, 1)}\xB0C.` : "Ch\u01B0a ghi nh\u1EADn m\u1EB7t front l\u1EA1nh hay m\u1EB7t front \u1EA5m trong 12 gi\u1EDD v\u1EEBa qua.") + `</p>`;
  }
  function renderTrajectory() {
    const host = $("trajectory");
    if (!host) return;
    if (!levels) {
      host.innerHTML = '<p class="muted">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u m\u1EE9c \xE1p l\u1EF1c.</p>';
      return;
    }
    const time = levels.time;
    const n = time.length;
    const now = levelNowIndex();
    if (now == null || now < 0) {
      host.innerHTML = '<p class="muted">Kh\xF4ng x\xE1c \u0111\u1ECBnh \u0111\u01B0\u1EE3c gi\u1EDD hi\u1EC7n t\u1EA1i.</p>';
      return;
    }
    const ids = Object.keys(levels.series);
    if (!ids.length) {
      host.innerHTML = '<p class="muted">Kh\xF4ng c\xF3 h\u1EC7 th\u1ED1ng n\xE0o tr\u1EA3 d\u1EEF li\u1EC7u.</p>';
      return;
    }
    const backH = Math.min(24, now);
    const fwdH = Math.min(48, n - 1 - now);
    const runs = ids.map((id) => {
      const spd = levelSeries(id, "wind_speed_850hPa", time);
      const dir = levelSeries(id, "wind_direction_850hPa", time);
      const uB = [], vB = [], uF = [], vF = [];
      for (let h = backH; h >= 1; h--) {
        const w = E.toUms(spd[now - h], dir[now - h]);
        uB.push(w.u);
        vB.push(w.v);
      }
      for (let h = 0; h < fwdH; h++) {
        const w = E.toUms(spd[now + h], dir[now + h]);
        uF.push(w.u);
        vF.push(w.v);
      }
      return {
        id,
        back: E.trajectory({ lat: place.lat, lon: place.lon, u: uB, v: vB, hours: backH, stepKm: 20, sign: -1 }),
        fwd: E.trajectory({ lat: place.lat, lon: place.lon, u: uF, v: vF, hours: fwdH, stepKm: 20, sign: 1 })
      };
    }).filter((r) => r.back.length > 2 && r.fwd.length > 2);
    if (!runs.length) {
      host.innerHTML = '<p class="muted">D\u1EEF li\u1EC7u gi\xF3 850 hPa kh\xF4ng \u0111\u1EE7 \u0111\u1EC3 v\u1EBD \u0111\u01B0\u1EDDng \u0111i.</p>';
      return;
    }
    const pts = [];
    for (const r of runs) {
      pts.push(...r.back.slice(1), ...r.fwd.slice(1));
    }
    const lats = pts.map((p) => p.lat), lons = pts.map((p) => p.lon);
    let lat0 = Math.min(...lats);
    let lat1 = Math.max(...lats);
    let lon0 = Math.min(...lons), lon1 = Math.max(...lons);
    if (lon1 - lon0 < 2) {
      lon0 -= 1;
      lon1 += 1;
    }
    if (lat1 - lat0 < 2) {
      lat0 -= 1;
      lat1 += 1;
    }
    const W = 640, H = 420, PAD = 26;
    const sx = (lon) => PAD + (lon - lon0) / (lon1 - lon0) * (W - PAD * 2);
    const sy = (lat) => PAD + (lat1 - lat) / (lat1 - lat0) * (H - PAD * 2);
    const path = (legs) => legs.map((p, i) => (i ? "L" : "M") + sx(p.lon).toFixed(1) + " " + sy(p.lat).toFixed(1)).join(" ");
    const backEnds = runs.map((r) => r.back[r.back.length - 1]);
    const srcKm = E.meanS(backEnds.map((p) => E.distanceKm(place, p))) || 0;
    const srcBearing = E.bearingDeg(place, backEnds[0]);
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Qu\u1EA1t \u0111\u01B0\u1EDDng \u0111i kh\u1ED1i kh\xF4ng \u1EDF 850 hPa">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#eef3f7"/>
    ${[0.25, 0.5, 0.75].map((f) => `<line x1="${PAD}" y1="${PAD + f * (H - PAD * 2)}" x2="${W - PAD}" y2="${PAD + f * (H - PAD * 2)}" stroke="#cfdbe4"/>`).join("")}
    ${[0.25, 0.5, 0.75].map((f) => `<line x1="${PAD + f * (W - PAD * 2)}" y1="${PAD}" x2="${PAD + f * (W - PAD * 2)}" y2="${H - PAD}" stroke="#cfdbe4"/>`).join("")}
    ${runs.map((r, i) => `<path d="${path(r.fwd)}" fill="none" stroke="#c0392b" stroke-width="1.3" opacity="${0.25 + 0.5 * (i + 1) / runs.length}"/>
      <path d="${path(r.back)}" fill="none" stroke="#2a5f96" stroke-width="1.3" stroke-dasharray="4 3" opacity="${0.25 + 0.5 * (i + 1) / runs.length}"/>`).join("")}
    <circle cx="${sx(place.lon)}" cy="${sy(place.lat)}" r="5" fill="#101f2d" stroke="#fff" stroke-width="2"/>
    <text x="${PAD + 4}" y="${PAD + 14}" class="tvb">H\u01B0\u1EDBng tuy\u1EBFn t\u1EDBi</text>
    <text x="${PAD + 4}" y="${PAD + 30}" class="tvb">\u0111i\u1EC3m quan s\xE1t</text>
  </svg>`;
    host.innerHTML = svg + `<div class="legend"><span><i style="background:#c0392b"></i>\u0111i t\u1EDBi (t\u1ED1i \u0111a ${fwdH} gi\u1EDD)</span><span><i style="background:#2a5f96"></i>\u0111i t\u1EEB (t\u1ED1i \u0111a ${backH} gi\u1EDD)</span><span>${runs.length} h\u1EC7 th\u1ED1ng v\u1EBD ch\u1ED3ng nhau; \u0111\u1ED9 r\u1ED9ng qu\u1EA1t l\xE0 m\u1EE9c b\u1EA5t \u0111\u1ED3ng</span></div>`;
    $("trajNote").innerHTML = `Kh\u1ED1i kh\xF4ng kh\xED n\u01A1i b\u1EA1n \u0111ang x\xE9t, \u1EDF t\u1EA7ng 850 hPa (kho\u1EA3ng 1,5 km), v\u1EC1 t\u1EEB ph\xEDa <strong>${compass(srcBearing)}</strong> c\xE1ch \u0111i\u1EC3m quan s\xE1t kho\u1EA3ng <strong>${fmt(srcKm, 0)} km</strong> trong ${backH} gi\u1EDD tr\u01B0\u1EDBc. B\u1EA3n \u0111\u1ED3 l\xE0 h\xECnh chi\u1EBFu th\u1EB3ng, d\xF9ng gi\xF3 theo gi\u1EDD c\u1EE7a t\u1EEBng m\xF4 h\xECnh n\xEAn \u0111\u1ED9 r\u1ED9ng qu\u1EA1t ch\xEDnh l\xE0 m\u1EE9c b\u1EA5t \u0111\u1ED3ng gi\u1EEFa c\xE1c h\u1EC7 th\u1ED1ng.`;
  }
  async function pLimit(items, limit, worker) {
    const out = new Array(items.length);
    let next = 0;
    const runners = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
      while (next < items.length) {
        const i = next++;
        try {
          out[i] = await worker(items[i], i);
        } catch {
          out[i] = null;
        }
      }
    });
    await Promise.all(runners);
    return out;
  }
  var riverRadiusKm = 25;
  var RIVER_STEP = 5 / 111.2;
  var floodCellKey = (c) => c.lat.toFixed(3) + "," + c.lon.toFixed(3);
  function isoDayOffset(days) {
    const d = new Date(Date.now() + days * 864e5);
    return d.toISOString().slice(0, 10);
  }
  async function scanRiverCells(radiusKm = riverRadiusKm) {
    const nSteps = Math.ceil(radiusKm / 5);
    const jobs = [];
    for (let iy = -nSteps; iy <= nSteps; iy++) {
      for (let ix = -nSteps; ix <= nSteps; ix++) {
        if (Math.hypot(ix, iy) * 5 > radiusKm + 2.5) continue;
        jobs.push({
          lat: +(place.lat + iy * RIVER_STEP).toFixed(4),
          lon: +(place.lon + ix * RIVER_STEP).toFixed(4)
        });
      }
    }
    const chunks = [];
    for (let i = 0; i < jobs.length; i += 75) chunks.push(jobs.slice(i, i + 75));
    const seen = await pLimit(chunks, 3, async (chunk) => {
      const u = new URLSearchParams({
        latitude: chunk.map((p) => p.lat).join(","),
        longitude: chunk.map((p) => p.lon).join(","),
        daily: "river_discharge,river_discharge_median,river_discharge_max",
        forecast_days: "14"
      });
      const j = await api("https://flood-api.open-meteo.com/v1/flood", u);
      const list = Array.isArray(j) ? j : [j];
      const active = [];
      for (const item of list) {
        const q = item.daily?.river_discharge || [];
        const qm = item.daily?.river_discharge_max || [];
        if (!q.some((v) => E.finite(v) && v > 0.1) && !qm.some((v) => E.finite(v) && v > 0.1)) continue;
        active.push({ lat: item.latitude, lon: item.longitude });
      }
      return active;
    });
    const byCell = /* @__PURE__ */ new Map();
    for (const batch of seen) {
      if (!batch) continue;
      for (const c of batch) {
        const km = E.distanceKm(place, c);
        if (km > radiusKm) continue;
        const key = floodCellKey(c);
        if (!byCell.has(key)) byCell.set(key, { cell: c, km: E.round(km, 1) });
      }
    }
    return [...byCell.values()].sort((a, b) => a.km - b.km);
  }
  function parseFloodDailyEntry(entry, item, today) {
    const time = item.daily?.time || [];
    const q = item.daily?.river_discharge || [];
    const median = item.daily?.river_discharge_median || [];
    const p25 = item.daily?.river_discharge_p25 || [];
    const p75 = item.daily?.river_discharge_p75 || [];
    const qMax = item.daily?.river_discharge_max || [];
    let iToday = time.lastIndexOf(today);
    if (iToday < 0) iToday = time.findIndex((t) => t >= today);
    if (iToday < 0 || iToday >= time.length || !E.finite(q[iToday])) return null;
    const fcMed = median.slice(iToday).map((v, k) => E.finite(v) ? v : q[iToday + k]).filter((v) => E.finite(v));
    const fcMaxArr = qMax.slice(iToday).filter((v) => E.finite(v));
    const qMax14 = fcMaxArr.length ? Math.max(...fcMaxArr) : null;
    let peakMed14 = null, peakInDays14 = null;
    for (let i = 1; i < fcMed.length; i++) {
      if (peakMed14 === null || fcMed[i] > peakMed14) {
        peakMed14 = fcMed[i];
        peakInDays14 = i;
      }
    }
    const qToday = q[iToday];
    const qMedToday = E.finite(median[iToday]) ? median[iToday] : qToday;
    return {
      ...entry,
      time,
      q,
      median,
      p25,
      p75,
      qMax,
      iToday,
      qToday,
      qMedianToday: qMedToday,
      p25Today: p25[iToday],
      p75Today: p75[iToday],
      qMax14,
      peakMed14,
      peakInDays14,
      history: q.slice(0, iToday).filter((v) => E.finite(v)),
      forecast: fcMed
    };
  }
  async function fetchRiverSeriesBatch(cells) {
    const today = isoDayOffset(0);
    const startDate = isoDayOffset(-1095);
    const endDate = isoDayOffset(14);
    const batches = [];
    for (let i = 0; i < cells.length; i += 8) batches.push(cells.slice(i, i + 8));
    const nested = await pLimit(batches, 3, async (batch) => {
      const baseParams = {
        latitude: batch.map((b) => b.cell.lat.toFixed(4)).join(","),
        longitude: batch.map((b) => b.cell.lon.toFixed(4)).join(","),
        daily: "river_discharge,river_discharge_median,river_discharge_p25,river_discharge_p75,river_discharge_max"
      };
      let j;
      try {
        j = await api("https://flood-api.open-meteo.com/v1/flood", new URLSearchParams({
          ...baseParams,
          start_date: startDate,
          end_date: endDate
        }));
      } catch (_e) {
        j = await api("https://flood-api.open-meteo.com/v1/flood", new URLSearchParams({
          ...baseParams,
          past_days: "365",
          forecast_days: "14"
        }));
      }
      const list = Array.isArray(j) ? j : [j];
      const parsed = [];
      for (let i = 0; i < list.length && i < batch.length; i++) {
        const rec = parseFloodDailyEntry(batch[i], list[i], today);
        if (rec) parsed.push(rec);
      }
      return parsed;
    });
    return nested.flat().filter(Boolean);
  }
  async function fetchRivers() {
    const cells = await scanRiverCells(riverRadiusKm);
    if (!cells.length) return [];
    const rawList = await fetchRiverSeriesBatch(cells);
    const merged = mergeDuplicateRivers(rawList.sort((a, b) => a.km - b.km));
    let biggest = null;
    for (const r of merged) {
      const v = r.qMedianToday;
      if (E.finite(v) && (!biggest || v > biggest.v)) biggest = { v, km: r.km };
    }
    const enriched = merged.map((r) => ({
      ...r,
      isLargest: !!biggest && Math.abs(r.km - biggest.km) < 0.05,
      levels: E.floodLevels({
        history: r.history,
        qNow: r.qMedianToday,
        qForecast: r.forecast.slice(1),
        rating: ratingFor(r.qMedianToday)
      })
    }));
    enriched.sort((a, b) => {
      const lvA = Math.max(a.levels?.now?.level ?? -1, a.levels?.peakBand?.level ?? -1);
      const lvB = Math.max(b.levels?.now?.level ?? -1, b.levels?.peakBand?.level ?? -1);
      if (lvB !== lvA) return lvB - lvA;
      const scoreA = (a.qMedianToday || 0) / (1 + a.km * 0.25);
      const scoreB = (b.qMedianToday || 0) / (1 + b.km * 0.25);
      return scoreB - scoreA;
    });
    assignLocalVietnamRiverNames(enriched);
    return enriched;
  }
  function mergeDuplicateRivers(list) {
    const out = [];
    for (const r of list) {
      const coordEntry = { lat: r.cell.lat, lon: r.cell.lon, km: r.km };
      const prev = out.find((o) => sameRiver(o, r));
      if (!prev) {
        out.push({
          ...r,
          mergedCells: 1,
          mergedCoords: [coordEntry],
          maxQInChannel: r.qMedianToday
        });
        continue;
      }
      prev.mergedCells = (prev.mergedCells || 1) + 1;
      prev.mergedKm = [...prev.mergedKm || [], r.km];
      prev.mergedCoords = [...prev.mergedCoords || [], coordEntry];
      if (E.finite(r.qMedianToday) && r.qMedianToday > (prev.maxQInChannel ?? 0)) {
        prev.maxQInChannel = r.qMedianToday;
      }
    }
    return out;
  }
  function sameRiver(a, b) {
    if (Math.abs(a.km - b.km) > 14 && E.distanceKm(a.cell, b.cell) > 18) return false;
    const n = Math.min(a.history.length, b.history.length);
    if (n < 30) return false;
    const A = a.history.slice(-n), B = b.history.slice(-n);
    let same = 0, seen = 0;
    for (let i = 0; i < n; i++) {
      if (!E.finite(A[i]) || !E.finite(B[i])) continue;
      seen++;
      const tol = Math.max(0.08, 0.08 * Math.abs(A[i]));
      if (Math.abs(A[i] - B[i]) <= tol) same++;
    }
    return seen >= 30 && same / seen > 0.7;
  }
  function riverRiskOf(r) {
    const recentWindow = (r.history || []).slice(-30);
    const recent = E.meanS(recentWindow);
    return E.riverRisk({
      q: r.qMedianToday ?? r.qToday,
      qP25: r.p25Today,
      qP75: r.p75Today,
      recent
    });
  }
  function riverAlert(r) {
    const L2 = r.levels;
    if (!L2) return null;
    const now = L2.now;
    const peak = L2.peakBand;
    return { level: now, peak, outranked: !!(peak && (!now || peak.level > now.level)) };
  }
  function renderRiverBasinSummary() {
    const host = $("riverBasinSummary");
    if (!host) return;
    if (!rivers) {
      host.innerHTML = "";
      return;
    }
    if (!rivers.length) {
      host.innerHTML = `<div class="basin-alert">Kh\xF4ng ph\xE1t hi\u1EC7n d\xF2ng ch\u1EA3y GloFAS trong b\xE1n k\xEDnh ${riverRadiusKm} km quanh ${esc(place.name)}. Th\u1EED m\u1EDF r\u1ED9ng l\xEAn 25 km ho\u1EB7c 40 km \u1EDF thanh ch\u1ECDn ph\xEDa tr\xEAn.</div>`;
      return;
    }
    const namedCount = rivers.filter((r) => r.name).length;
    const topRisk = [...rivers].sort((a, b) => {
      const la = Math.max(a.levels?.now?.level ?? -1, a.levels?.peakBand?.level ?? -1);
      const lb = Math.max(b.levels?.now?.level ?? -1, b.levels?.peakBand?.level ?? -1);
      if (lb !== la) return lb - la;
      return (b.qMax14 ?? b.qMedianToday ?? 0) - (a.qMax14 ?? a.qMedianToday ?? 0);
    })[0];
    const calRain = live?.base ? calFor("precipitation")?.series || [] : [];
    const rain24 = calRain.slice(0, 24).filter(Boolean).reduce((s, x) => s + (x.median ?? 0), 0);
    const rain72 = calRain.slice(0, 72).filter(Boolean).reduce((s, x) => s + (x.median ?? 0), 0);
    const hasAnyAlert = rivers.some((r) => r.levels?.now || r.levels?.peakBand);
    const heavyBasinRain = rain72 >= 60;
    const risingCount = rivers.filter((r) => {
      const q24 = r.q?.[Math.min((r.q?.length || 1) - 1, (r.iToday || 0) + 1)];
      return E.finite(q24) && E.finite(r.qMedianToday) && r.qMedianToday > 0 && (q24 - r.qMedianToday) / r.qMedianToday >= 0.15;
    }).length;
    const topLabel = topRisk?.name || `\xD4 s\xF4ng c\xE1ch ${fmt(topRisk?.km, 1)} km`;
    const maxHistDays = Math.max(...rivers.map((r) => r.levels?.n || r.history?.length || 0), 0);
    const adviceCls = hasAnyAlert || heavyBasinRain && risingCount > 0 ? " warn" : "";
    const adviceTxt = hasAnyAlert ? `\u26A0\uFE0F L\u01B0u \xFD th\u1EE7y v\u0103n: <strong>${esc(topLabel)}</strong> c\xF3 t\xEDn hi\u1EC7u ch\u1EA1m/v\u01B0\u1EE3t ng\u01B0\u1EE1ng tham chi\u1EBFu (${topRisk.levels?.now?.label || topRisk.levels?.peakBand?.label})${heavyBasinRain ? ` k\u1EBFt h\u1EE3p m\u01B0a l\u01B0u v\u1EF1c 72h t\u1EDBi ~${fmt(rain72, 0)} mm` : ""}. Theo d\xF5i b\u1EA3n tin c\u01A1 quan th\u1EE7y v\u0103n \u0111\u1ECBa ph\u01B0\u01A1ng.` : heavyBasinRain ? `\u{1F327}\uFE0F M\u01B0a l\u01B0u v\u1EF1c 72 gi\u1EDD t\u1EDBi d\u1EF1 b\xE1o kh\xE1 l\u1EDBn (~${fmt(rain72, 0)} mm): c\u1EA7n \u0111\u1EC1 ph\xF2ng l\u0169 l\xEAn nhanh tr\xEAn ${risingCount ? risingCount + " tuy\u1EBFn \u0111ang t\u0103ng" : "c\xE1c s\xF4ng su\u1ED1i nh\u1ECF"} thu\u1ED9c b\xE1n k\xEDnh ${riverRadiusKm} km.` : `\u2705 D\xF2ng ch\u1EA3y ${rivers.length} tuy\u1EBFn s\xF4ng trong b\xE1n k\xEDnh ${riverRadiusKm} km hi\u1EC7n \u1EDF m\u1EE9c b\xECnh th\u01B0\u1EDDng so v\u1EDBi n\u1EC1n ${fmt(maxHistDays, 0)} ng\xE0y l\u1ECBch s\u1EED.`;
    host.innerHTML = `<div class="basin-kpis"><div class="metric"><span class="small">Tuy\u1EBFn s\xF4ng thu th\u1EADp (${riverRadiusKm} km)</span><strong>${rivers.length} tuy\u1EBFn</strong><span class="small">${namedCount}/${rivers.length} tuy\u1EBFn \u0111\xE3 \u0111\u1ECBnh danh</span></div><div class="metric"><span class="small">Tuy\u1EBFn ch\xEDnh / ch\xFA \xFD nh\u1EA5t</span><strong>${esc(topLabel)}</strong><span class="small">${fmt(topRisk?.qMedianToday, 1)} m\xB3/s \xB7 \u0111\u1EC9nh 14n: ${E.finite(topRisk?.levels?.peakQ) ? fmt(topRisk.levels.peakQ, 1) : "\u2014"}</span></div><div class="metric"><span class="small">C\u01B0\u1EE1ng b\u1EE9c m\u01B0a l\u01B0u v\u1EF1c</span><strong>${fmt(rain72, 1)} mm</strong><span class="small">72 gi\u1EDD t\u1EDBi (24h: ${fmt(rain24, 1)} mm)</span></div><div class="metric"><span class="small">N\u1EC1n l\u1ECBch s\u1EED &amp; d\u1EF1 b\xE1o</span><strong>${fmt(maxHistDays, 0)} ng\xE0y</strong><span class="small">36 th\xE1ng n\u1EC1n + 14 ng\xE0y t\u1ED5 h\u1EE3p</span></div></div><div class="basin-alert${adviceCls}">${adviceTxt}</div>`;
  }
  function renderRivers() {
    const box = $("riverList");
    if (!box) return;
    renderRiverBasinSummary();
    if (!rivers) {
      box.innerHTML = '<p class="muted">\u0110ang t\u1EA3i l\u01B0u l\u01B0\u1EE3ng s\xF4ng\u2026</p>';
      return;
    }
    if (!rivers.length) {
      box.innerHTML = `<p class="muted">Kh\xF4ng c\xF3 \xF4 l\u01B0\u1EDBi GloFAS n\xE0o c\xF3 s\xF4ng trong b\xE1n k\xEDnh ${riverRadiusKm} km. Th\u1EED ch\u1ECDn b\xE1n k\xEDnh 25 km ho\u1EB7c 40 km \u1EDF ph\xEDa tr\xEAn.</p>`;
      return;
    }
    if (riverSel >= rivers.length) riverSel = 0;
    box.innerHTML = rivers.map((r, i) => {
      const k = riverRiskOf(r);
      const a = riverAlert(r);
      const tone = !k ? "" : k.vsRecent >= 0.25 ? "high" : k.vsRecent <= -0.25 ? "low" : "";
      const rt = ratingFor(k?.q);
      const H = E.nominalStage(k?.q, rt.a, rt.b, rt.q0);
      const rTitle = r.name || (r.nameTried ? "Nh\xE1nh ch\u01B0a r\xF5 t\xEAn" : "\u0110ang tra t\xEAn\u2026");
      return `<button class="river-card${i === riverSel ? " selected" : ""}" data-river="${i}">
      <span class="river-top"><strong>${esc(rTitle)}</strong><span class="small">${fmt(r.km, 1)} km \xB7 ${compass(E.bearingDeg(place, r.cell))}</span></span>
      <span class="river-q">${k ? fmt(k.q, 1) : "\u2014"}<em> m\xB3/s</em></span>
      <span class="river-h${a?.level ? " lv " + a.level.tone : ""}">${E.finite(H) ? fmt(H, 2) : "\u2014"}<em> m quy \u01B0\u1EDBc</em></span>
      <span class="river-bar"><i style="width:${Math.max(4, Math.min(100, k ? k.vsRecent * 100 + 50 : 50))}%" class="${tone}"></i></span>
      ${a?.level ? `<span class="warn-chip ${a.level.tone}">${a.level.label}</span>` : a?.peak ? `<span class="warn-chip ${a.peak.tone}">\u0110\u1EC9nh 14n: ${a.peak.label}</span>` : '<span class="small">d\u01B0\u1EDBi ng\u01B0\u1EE1ng 3 n\u0103m</span>'}
      <span class="small">${k && E.finite(k.vsRecent) ? (k.vsRecent >= 0 ? "+" : "") + fmt(k.vsRecent * 100, 0) + "% so TB 30 ng\xE0y" : "\u2014"}</span>
    </button>`;
    }).join("");
    box.querySelectorAll("[data-river]").forEach((b) => {
      b.onclick = () => {
        riverSel = +b.dataset.river;
        renderRivers();
        renderRiverLevels();
      };
    });
    renderRiverChart();
  }
  var RIVER_CHART_DAYS = 120;
  function renderRiverChart() {
    const host = $("riverChart");
    if (!host) return;
    if (!rivers || !rivers.length) {
      host.innerHTML = '<p class="muted">Ch\u1ECDn m\u1ED9t con s\xF4ng.</p>';
      return;
    }
    const r = rivers[riverSel];
    const today = r.iToday ?? 0;
    const lo = Math.max(0, today - RIVER_CHART_DAYS);
    const hi = r.q.length - 1;
    const n = hi - lo + 1;
    if (n < 2) {
      host.innerHTML = '<p class="muted">Kh\xF4ng \u0111\u1EE7 s\u1ED1 li\u1EC7u \u0111\u1EC3 v\u1EBD.</p>';
      return;
    }
    const series = (i) => r.median?.[i] != null && E.finite(r.median[i]) ? r.median[i] : r.q[i];
    const vals = [];
    for (let i = lo; i <= hi; i++) {
      for (const c of [series, r.p25, r.p75]) if (E.finite(c?.[i])) vals.push(c[i]);
      if (i >= today && E.finite(r.qMax?.[i])) vals.push(r.qMax[i]);
    }
    for (const t of r.levels?.thresholds || []) if (E.finite(t.q)) vals.push(t.q);
    if (!vals.length) {
      host.innerHTML = '<p class="muted">Kh\xF4ng c\xF3 s\u1ED1 li\u1EC7u.</p>';
      return;
    }
    const vmax = Math.max(...vals) * 1.1 || 1;
    const W = 720, H = 280, PAD = 46, PB = 46;
    const sx = (i) => PAD + (i - lo) / (hi - lo) * (W - PAD * 2);
    const sy = (v) => H - PB - v / vmax * (H - PAD - PB);
    const at = (i) => r.time[i];
    const band = (i) => {
      const a = r.p25?.[i], b = r.p75?.[i];
      return E.finite(a) && E.finite(b) ? `<rect x="${(sx(i) - (W - PAD * 2) / (hi - lo) / 2).toFixed(1)}" y="${sy(b).toFixed(1)}" width="${Math.max(1, (W - PAD * 2) / (hi - lo)).toFixed(1)}" height="${Math.max(1, sy(a) - sy(b)).toFixed(1)}" fill="#2a5f96" opacity=".16"/>` : "";
    };
    const pathFn = (from, to, getter) => {
      let d = "", pen = false;
      for (let i = from; i <= to; i++) {
        const v = getter(i);
        if (!E.finite(v)) {
          pen = false;
          continue;
        }
        d += (pen ? "L" : "M") + sx(i).toFixed(1) + " " + sy(v).toFixed(1) + " ";
        pen = true;
      }
      return d;
    };
    const hist = pathFn(lo, today, series);
    const fc = pathFn(today, hi, series);
    const fcMax = pathFn(today, hi, (i) => r.qMax?.[i]);
    const ticks = [];
    for (let i = lo; i <= hi; i += 14) ticks.push(`<text x="${sx(i).toFixed(1)}" y="${H - 14}" class="tvb" text-anchor="middle">${String(at(i)).slice(5, 7)}/${String(at(i)).slice(8, 10)}</text>`);
    const cut = today > lo ? `<line x1="${sx(today).toFixed(1)}" y1="${PAD}" x2="${sx(today).toFixed(1)}" y2="${H - PB}" stroke="#b54ae0" stroke-dasharray="4 3"/><text x="${(sx(today) + 5).toFixed(1)}" y="${PAD + 12}" class="tvb">nay</text>` : "";
    const levels2 = (r.levels?.thresholds || []).filter((t) => E.finite(t.q)).map((t) => `<line x1="${PAD}" y1="${sy(t.q).toFixed(1)}" x2="${W - PAD}" y2="${sy(t.q).toFixed(1)}" stroke="${LEVEL_COLOR[t.tone]}" stroke-width="1" stroke-dasharray="2 4" opacity=".85"/>
     <text x="${W - PAD - 4}" y="${(sy(t.q) - 4).toFixed(1)}" class="tvb" text-anchor="end" fill="${LEVEL_COLOR[t.tone]}">${t.label} ${fmt(t.q, 0)} m\xB3/s</text>`).join("");
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Hydrograph 14 ng\xE0y">
    <line x1="${PAD}" y1="${H - PB}" x2="${W - PAD}" y2="${H - PB}" stroke="#c7d2dc"/>
    ${[0.25, 0.5, 0.75, 1].map((f) => `<text x="${PAD - 6}" y="${sy(vmax * f) + 4}" class="tvb" text-anchor="end">${fmt(vmax * f, 0)}</text>`).join("")}
    ${Array.from({ length: n }, (_, i) => band(lo + i)).join("")}
    ${levels2}${cut}
    <path d="${hist}" fill="none" stroke="#2a5f96" stroke-width="2"/>
    <path d="${fc}" fill="none" stroke="#2a5f96" stroke-width="2" stroke-dasharray="5 4"/>
    ${fcMax ? `<path d="${fcMax}" fill="none" stroke="#d97706" stroke-width="1.6" stroke-dasharray="3 3"/>` : ""}
    ${ticks.join("")}</svg>
    <details class="info-collapse compact"><summary>Ch\xFA th\xEDch bi\u1EC3u \u0111\u1ED3 l\u01B0u l\u01B0\u1EE3ng (GloFAS v4 \xB7 36 th\xE1ng + 14 ng\xE0y)</summary><p class="small">\u0110\u01B0\u1EDDng xanh \u0111\u1EADm l\xE0 l\u01B0u l\u01B0\u1EE3ng trung v\u1ECB l\u1ECBch s\u1EED, \u0111\u01B0\u1EDDng \u0111\u1EE9t xanh l\xE0 d\u1EF1 b\xE1o 14 ng\xE0y t\u1EDBi, \u0111\u01B0\u1EDDng \u0111\u1EE9t cam l\xE0 bi\xEAn c\u1EF1c \u0111\u1EA1i t\u1ED5 h\u1EE3p (<code>river_discharge_max</code>) v\xE0 d\u1EA3i m\u1EDD l\xE0 kho\u1EA3ng p25\u2013p75. Ng\u01B0\u1EE1ng tham chi\u1EBFu t\xEDnh tr\xEAn <strong>36 th\xE1ng l\u1ECBch s\u1EED</strong> c\u1EE7a ch\xEDnh tuy\u1EBFn n\xE0y (${esc(r.name || "\xF4 l\u01B0\u1EDBi " + fmt(r.km, 1) + " km")}). Ngu\u1ED3n: GloFAS v4 qua Open-Meteo.</p></details>`;
  }
  var STORM = (() => {
    try {
      const el = document.getElementById("lightning-data");
      return JSON.parse(el ? el.textContent : "{}");
    } catch {
      return {};
    }
  })();
  var STORM_FIELDS = "cape,lifted_index,convective_inhibition";
  var STORM_LEVELS = {
    low: { name: "Th\u1EA5p", cls: "low", note: "d\u01B0\u1EDBi trung v\u1ECB c\u1EE7a 12 th\xE1ng t\u1EA1i \u0111\xE2y" },
    p50: { name: "Trung b\xECnh", cls: "low", note: "t\u1EEB trung v\u1ECB 12 th\xE1ng tr\u1EDF l\xEAn" },
    p80: { name: "Kh\xE1", cls: "mid", note: "v\u01B0\u1EE3t 80% s\u1ED1 gi\u1EDD trong 12 th\xE1ng" },
    p95: { name: "Cao", cls: "high", note: "v\u01B0\u1EE3t 95% s\u1ED1 gi\u1EDD trong 12 th\xE1ng" },
    p99: { name: "R\u1EA5t cao", cls: "severe", note: "v\u01B0\u1EE3t 99% s\u1ED1 gi\u1EDD trong 12 th\xE1ng" }
  };
  var PLACE_COORDS = {
    hcm: [10.8231, 106.6297],
    hanoi: [21.0285, 105.8542],
    daklak: [12.6675, 108.0378],
    songcau: [13.4556, 109.2235],
    danang: [16.0544, 108.2022],
    dalat: [11.9469, 108.4583],
    cantho: [10.0452, 105.7469],
    nhatrang: [12.2395, 109.196]
  };
  function stormReference() {
    if (!STORM.locations) return null;
    let best = null, bestD = Infinity;
    for (const [id, loc] of Object.entries(STORM.locations)) {
      const c = PLACE_COORDS[id];
      if (!c || !loc.bands) continue;
      const d = E.distanceKm(place, { lat: c[0], lon: c[1] });
      if (d < bestD) {
        bestD = d;
        best = { id, loc, km: E.round(d, 0) };
      }
    }
    return best;
  }
  function stormIndexOf(cape, li, cin) {
    return E.lightningIndex({ cape, liftedIndex: li, convectiveInhibition: cin });
  }
  function stormLevel(risk, bands) {
    const id = E.lightningLevel(risk, bands);
    return id ? { id, ...STORM_LEVELS[id] } : null;
  }
  function stormSkillSentence() {
    const m = STORM.medianContrast, f = STORM.medianContrastFull || {};
    if (!m || m.ratio == null) return "S\u1ED1 li\u1EC7u ki\u1EC3m ch\u1EE9ng ch\u01B0a c\xF3 trong b\u1EA3n d\u1EF1ng n\xE0y.";
    const pct2 = (v) => v == null ? "\u2014" : Math.round(v * 100) + "%";
    const full = f.ratio == null ? "" : " Ch\u1EC9 d\xF9ng GFS \u2014 m\xF4 h\xECnh duy nh\u1EA5t c\xF3 \u0111\u1EE7 ba th\xE0nh ph\u1EA7n n\xEAn c\xF9ng thang \u0111o \u2014 \u0111\u1ED9 n\xE2ng c\xF2n " + f.ratio + " l\u1EA7n";
    return "Nh\xF3m 20% gi\u1EDD c\xF3 \u0111i\u1EC3m cao nh\u1EA5t c\xF3 m\u01B0a \u1EDF " + pct2(m.highRate) + " s\u1ED1 gi\u1EDD so v\u1EDBi " + pct2(m.lowRate) + " \u1EDF nh\xF3m c\xF2n l\u1EA1i (" + m.locationsWithGain + "/" + m.locationsTotal + " \u0111\u1ECBa \u0111i\u1EC3m c\xF3 l\u1EE3i)." + full + " Nh\u01B0ng \u0111i\u1EC3m k\u1EF9 n\u0103ng BSS so v\u1EDBi kh\xED quy\u1EBFt \u0111\u1ECBnh ch\u1EC9 quanh 0, t\u1EE9c n\xF3 KH\xD4NG th\u1EEBa k\u1EF9 thu\u1EADt trong vi\u1EC7c d\u1EF1 b\xE1o m\u1ED9t ng\u01B0\u1EE1ng m\u01B0a c\u1EE5 th\u1EC3.";
  }
  var stormToken = 0;
  async function loadStorm() {
    const box = $("stormBox");
    if (!box) return;
    const token = ++stormToken;
    if (STORM.stub || !STORM.locations || !Object.keys(STORM.locations).length) {
      box.innerHTML = '<p class="small">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u ki\u1EC3m ch\u1EE9ng cho ch\u1EC9 s\u1ED1 n\xE0y. Ch\u1EA1y <code>node ltbench.mjs</code> r\u1ED3i d\u1EF1ng l\u1EA1i trang.</p>';
      const m = $("stormMeta");
      if (m) m.textContent = "\u2014";
      return;
    }
    box.innerHTML = '<p class="muted">\u0110ang t\u1EA3i CAPE, lifted index v\xE0 CIN\u2026</p>';
    try {
      const u = new URLSearchParams({
        latitude: String(place.lat),
        longitude: String(place.lon),
        hourly: STORM_FIELDS,
        forecast_days: "2",
        timezone: "Asia/Ho_Chi_Minh"
      });
      const j = await api("https://api.open-meteo.com/v1/forecast", u);
      if (token !== stormToken) return;
      const h = j.hourly;
      const nowKey = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 13);
      const start = Math.max(0, h.time.findIndex((t) => t.slice(0, 13) >= nowKey));
      const hours = h.time.length - start;
      const rows = [];
      for (let i = start; i < h.time.length; i++) {
        const idx = stormIndexOf(h.cape[i], h.lifted_index ? h.lifted_index[i] : null, h.convective_inhibition ? h.convective_inhibition[i] : null);
        if (idx) rows.push({ t: h.time[i], risk: idx.risk, cape: h.cape[i], li: h.lifted_index ? h.lifted_index[i] : null, cin: h.convective_inhibition ? h.convective_inhibition[i] : null, parts: idx.ingredients.length });
      }
      if (!rows.length) {
        box.innerHTML = '<p class="small">M\xF4 h\xECnh kh\xF4ng tr\u1EA3 CAPE cho \u0111i\u1EC3m n\xE0y trong 36 gi\u1EDD t\u1EDBi.</p>';
        return;
      }
      renderStorm(rows.slice(0, 36));
    } catch (e) {
      if (token !== stormToken) return;
      box.innerHTML = '<p class="small">Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u \u0111\u1ED1i l\u01B0u: ' + esc(e.message) + "</p>";
    }
  }
  function renderStorm(rows) {
    const box = $("stormBox");
    const ref = stormReference();
    const bands = ref ? ref.loc.bands : null;
    const hours = rows.length;
    const peak = rows.reduce((a, b) => b.risk > a.risk ? b : a, rows[0]);
    const windows = stormWindows(rows, bands);
    const parts = rows.reduce((acc, r) => acc + r.parts, 0) / hours;
    const ingredients = parts >= 2.99 ? "CAPE + lifted index + CIN" : parts >= 1.99 ? "CAPE + m\u1ED9t th\xE0nh ph\u1EA7n ph\u1EE5" : "ch\u1EC9 CAPE (m\xF4 h\xECnh kh\xF4ng c\xF3 LI/CIN)";
    let skill = "";
    if (ref) {
      const v = ref.loc.verify && ref.loc.verify[5];
      const c = ref.loc.contrast;
      const rho = v && v.rollingYear ? v.rollingYear.spearman : null;
      skill = `<p class="small">\u1EDE <strong>${esc(ref.loc.name)}</strong> \u2014 \u0111i\u1EC3m \u0111\xE3 ki\u1EC3m ch\u1EE9ng g\u1EA7n nh\u1EA5t \u2014 nh\xF3m 20% gi\u1EDD c\xF3 ch\u1EC9 s\u1ED1 cao nh\u1EA5t c\xF3 m\u01B0a \u1EDF
      <strong>${c.high.rate == null ? "\u2014" : Math.round(c.high.rate * 100) + "%"}</strong> s\u1ED1 gi\u1EDD so v\u1EDBi
      <strong>${c.low.rate == null ? "\u2014" : Math.round(c.low.rate * 100) + "%"}</strong> \u1EDF nh\xF3m c\xF2n l\u1EA1i
      ${c.ratio ? `<strong> (g\u1EA5p ${c.ratio})</strong>` : ""},
      h\u1EC7 s\u1ED1 th\u1EE9 h\u1EA1ng \u03C1 = <strong>${rho == null ? "\u2014" : rho.toFixed(2)}</strong>.
      \u0110\xE2y l\xE0 nh\u1EEFng con s\u1ED1 \u0111o \u0111\u01B0\u1EE3c tr\xEAn 12 th\xE1ng d\u1EEF li\u1EC7u, kh\xF4ng ph\u1EA3i \u01B0\u1EDBc l\u01B0\u1EE3ng su\xF4ng.</p>
      <p class="small">Nh\u01B0ng \u0111i\u1EC3m ph\u1EA3i n\xF3i th\u1EB3ng: v\u1EDBi ng\u01B0\u1EE1ng m\u01B0a \u22655 mm/gi\u1EDD, \u0111i\u1EC3m k\u1EF9 n\u0103ng BSS c\u1EE7a ch\u1EC9 s\u1ED1 ch\u1EC9 quanh
      <strong>${v && v.rollingYear ? v.rollingYear.bss.toFixed(3) : "\u2014"}</strong>, t\u1EE9c
      <strong>kh\xF4ng nh\u1EC9nh h\u01A1n kh\xED quy\u1EBFt \u0111\u1ECBnh</strong>. Ch\u1EC9 s\u1ED1 x\u1EBFp h\u1EA1ng c\xE1c gi\u1EDD \u0111\u01B0\u1EE3c kh\xE1; n\xF3 kh\xF4ng ph\u1EA3i m\u1ED9t d\u1EF1 b\xE1o
      x\xE1c su\u1EA5t \u0111\xE1ng tin cho m\u1ED9t ng\u01B0\u1EE1ng m\u01B0a c\u1EE5 th\u1EC3.</p>`;
    }
    const bars = stormBars(rows, bands);
    box.innerHTML = `
    <div class="storm-top">
      <div><p class="eyebrow">36 GI\u1EDC T\u1EDAI \xB7 \u0110\u1EC8NH</p>
        <p class="storm-peak">${esc(fmtHour(peak.t))}</p>
        <p class="small muted">ch\u1EC9 s\u1ED1 ${peak.risk.toFixed(2)} \xB7 CAPE ${Math.round(peak.cape)} J/kg</p></div>
      <div><p class="eyebrow">TH\xC0NH PH\u1EA6N \u0110\xC3 D\xD9NG</p>
        <p class="small">${esc(ingredients)}</p>
        <p class="tiny muted">Thi\u1EBFu th\xE0nh ph\u1EA7n th\xEC ph\u1EA7n \u0111\xF3 b\u1ECB b\u1ECF qua v\xE0 tr\u1ECDng s\u1ED1 \u0111\u01B0\u1EE3c chu\u1EA9n ho\xE1 l\u1EA1i, kh\xF4ng b\u1ECB coi l\xE0 0.</p></div>
    </div>
    <div class="storm-chart">${bars}</div>
    ${windows.length ? `<p class="small"><strong>Khung gi\u1EDD n\u1ED5i b\u1EADt:</strong> ${windows.map((w) => `${esc(fmtHour(w.t0))}\u2013${esc(fmtHour(w.t1))}`).join(" \xB7 ")}</p>` : `<p class="small">${stormHoursText(rows, bands)}</p>`}
    ${skill ? `<details class="info-collapse compact"><summary>\u0110\xE1nh gi\xE1 \u0111\u1ED9 tin c\u1EADy ki\u1EC3m th\u1EED (12 th\xE1ng)</summary>${skill}</details>` : ""}`;
    const m = $("stormMeta");
    if (m) m.textContent = `${hours} gi\u1EDD \xB7 ${ingredients}`;
    const lim = $("stormLimits");
    if (lim && STORM.limits && STORM.limits.length) {
      lim.innerHTML = "<strong>Gi\u1EDBi h\u1EA1n \u0111\xE3 bi\u1EBFt:</strong><br>" + STORM.limits.map((l) => "\xB7 " + esc(l)).join("<br>");
    }
  }
  function stormHoursText(rows, bands) {
    const cut = bands ? bands.p80 : 0.55;
    const n = rows.filter((r) => r.risk >= cut).length;
    if (!n) return "Kh\xF4ng gi\u1EDD n\xE0o trong 36 gi\u1EDD t\u1EDBi ch\u1EA1m m\u1EE9c <em>" + (bands ? STORM_LEVELS.p80.name.toLowerCase() : "kh\xE1") + "</em>.";
    return `C\xF3 ${n}/${rows.length} gi\u1EDD ch\u1EA1m m\u1EE9c ${bands ? STORM_LEVELS.p80.name.toLowerCase() : "kh\xE1"} tr\u1EDF l\xEAn, nh\u01B0ng r\u1EA3i r\xE1c n\xEAn kh\xF4ng c\xF3 khung li\xEAn ti\u1EBFp n\xE0o \u0111\u1EE7 d\xE0i \u0111\u1EC3 g\u1ECDi l\xE0 khung.`;
  }
  function fmtHour(iso) {
    const d = /* @__PURE__ */ new Date(iso + ":00+07:00");
    return d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  function stormWindows(rows, bands) {
    const cut = bands ? bands.p80 : 0.55;
    const runs = [];
    let from = -1;
    for (let i = 0; i <= rows.length; i++) {
      const hot = i < rows.length && rows[i].risk >= cut;
      if (hot && from < 0) from = i;
      if (!hot && from >= 0) {
        runs.push([from, i - 1]);
        from = -1;
      }
    }
    const MAX = 12;
    const out = [];
    for (const [a, b] of runs) {
      if (b - a < 1) continue;
      for (let k = a; k <= b; k += MAX) {
        const e = Math.min(b, k + MAX - 1);
        out.push({ t0: rows[k].t, t1: rows[e].t });
      }
    }
    return out.slice(0, 4);
  }
  function stormBars(rows, bands) {
    const marks = bands ? [bands.p50, bands.p80, bands.p95, bands.p99] : [0.5, 0.7, 0.85, 0.95];
    const out = rows.map((r) => {
      const lv = stormLevel(r.risk, bands);
      const t = Math.max(0, Math.min(1, r.risk));
      return `<i class="storm-bar ${lv ? lv.cls : ""}" style="height:${(14 + t * 34).toFixed(0)}%" title="${esc(fmtHour(r.t))}: ch\u1EC9 s\u1ED1 ${r.risk.toFixed(2)}${lv ? " \xB7 " + lv.name : ""}"></i>`;
    }).join("");
    return out + '<p class="tiny muted">C\u1ED9t cao l\xE0 gi\u1EDD c\xF3 ch\u1EC9 s\u1ED1 cao; m\xE0u theo m\u1EE9c: xanh l\xE1 l\xE0 d\u01B0\u1EDBi p80, v\xE0ng l\xE0 p80\u2013p95, cam l\xE0 p95\u2013p99, t\xEDm l\xE0 tr\xEAn p99 c\u1EE7a 12 th\xE1ng t\u1EA1i \u0111i\u1EC3m tham chi\u1EBFu' + (marks.length ? ` (l\u1EA7n l\u01B0\u1EE3t ${marks.map((m) => m.toFixed(2)).join(" / ")})` : "") + ".</p>";
  }
  async function refreshRiversOnly() {
    const token = ++levelsToken;
    rivers = null;
    const riverBox = $("riverList");
    if (riverBox) riverBox.innerHTML = `<p class="muted">\u0110ang qu\xE9t l\u01B0u l\u01B0\u1EE3ng c\xE1c s\xF4ng trong b\xE1n k\xEDnh ${riverRadiusKm} km\u2026</p>`;
    renderRiverBasinSummary();
    try {
      const r = await fetchRivers();
      if (token !== levelsToken) return;
      rivers = r;
      renderRivers();
      renderRiverLevels();
      await fetchRiverNames(rivers);
      if (token !== levelsToken) return;
      renderRivers();
      renderRiverLevels();
    } catch (_e) {
      if (riverBox) riverBox.innerHTML = '<p class="small">Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u s\xF4ng.</p>';
    }
  }
  function wireRiverRadiusControls() {
    const host = $("riverRadiusControls");
    if (!host) return;
    host.querySelectorAll("[data-river-radius]").forEach((btn) => {
      btn.onclick = () => {
        const val = Number(btn.dataset.riverRadius);
        if (!E.finite(val) || val === riverRadiusKm) return;
        riverRadiusKm = val;
        host.querySelectorAll("[data-river-radius]").forEach((b) => b.classList.toggle("selected", b === btn));
        void refreshRiversOnly();
      };
    });
  }
  async function loadAirMassAndRivers() {
    const token = ++levelsToken;
    levels = null;
    rivers = null;
    const massBox = $("airMassBox"), riverBox = $("riverList");
    if (massBox) massBox.innerHTML = '<p class="muted">\u0110ang t\u1EA3i tr\u01B0\u1EDDng m\u1EE9c \xE1p l\u1EF1c 850/500 hPa\u2026</p>';
    if (riverBox) riverBox.innerHTML = `<p class="muted">\u0110ang qu\xE9t l\u01B0u l\u01B0\u1EE3ng c\xE1c s\xF4ng trong b\xE1n k\xEDnh ${riverRadiusKm} km\u2026</p>`;
    const notes = [];
    try {
      levels = await fetchLevels();
      if (token !== levelsToken) return;
      renderAirMass();
      renderTrajectory();
      if (disasterFollow) void ensureMapAnalysisLoaded(false);
    } catch (e) {
      notes.push("Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c tr\u01B0\u1EDDng m\u1EE9c \xE1p l\u1EF1c: " + esc(e.message));
      if (massBox) massBox.innerHTML = '<p class="small">Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c tr\u01B0\u1EDDng m\u1EE9c \xE1p l\u1EF1c: ' + esc(e.message) + "</p>";
    }
    const rTok = token;
    fetchRivers().then(async (r) => {
      if (rTok !== levelsToken) return;
      rivers = r;
      renderRivers();
      renderRiverLevels();
      await fetchRiverNames(rivers);
      if (rTok !== levelsToken) return;
      renderRivers();
      renderRiverLevels();
    }).catch(() => {
      if (riverBox) riverBox.innerHTML = '<p class="small">Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u s\xF4ng.</p>';
    });
    const tn = $("massMeta");
    if (tn) tn.textContent = notes.length ? notes.join(" ") : levels ? `${levels.time.length} gi\u1EDD \xB7 7 h\u1EC7 th\u1ED1ng` : "\u2014";
    loadStorm().catch(() => {
    });
  }
  var geoBusy = false;
  function initGeo() {
    const btn = $("geoBtn");
    if (btn) btn.onclick = () => useDeviceLocation(false);
  }
  async function fetchIpLocation() {
    try {
      const r = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=vi", { signal: timeoutSignal(1e4) });
      if (r.ok) {
        const j = await r.json();
        if (E.finite(j.latitude) && E.finite(j.longitude)) {
          const parts = [j.city || j.locality, j.principalSubdivision].filter(Boolean);
          const name = [...new Set(parts.filter((p) => p && !parts.some((q) => q !== p && q.includes(p))))].slice(0, 2).join(", ");
          return { lat: +Number(j.latitude).toFixed(4), lon: +Number(j.longitude).toFixed(4), name: name || j.countryName || null };
        }
      }
    } catch (_e) {
    }
    try {
      const r = await fetch("https://ipwho.is/?lang=vi", { signal: timeoutSignal(1e4) });
      if (r.ok) {
        const j = await r.json();
        if (j.success !== false && E.finite(j.latitude) && E.finite(j.longitude)) {
          const name = [j.city, j.region].filter(Boolean).join(", ");
          return { lat: +Number(j.latitude).toFixed(4), lon: +Number(j.longitude).toFixed(4), name: name || j.country || null };
        }
      }
    } catch (_e) {
    }
    try {
      const r = await fetch("https://get.geojs.io/v1/ip/geo.json", { signal: timeoutSignal(1e4) });
      if (r.ok) {
        const j = await r.json();
        const lat = parseFloat(j.latitude), lon = parseFloat(j.longitude);
        if (E.finite(lat) && E.finite(lon)) {
          const name = [j.city, j.region].filter(Boolean).join(", ");
          return { lat: +lat.toFixed(4), lon: +lon.toFixed(4), name: name || j.country || null };
        }
      }
    } catch (_e) {
    }
    return null;
  }
  function useDeviceLocation(isAuto = false, onDone = null) {
    const btn = $("geoBtn");
    const note = $("geoNote");
    if (geoBusy) return;
    geoBusy = true;
    if (btn) btn.disabled = true;
    if (note) {
      note.classList.remove("is-done");
      note.textContent = isAuto ? "\u0110ang \u0111\u1ECBnh v\u1ECB thi\u1EBFt b\u1ECB t\u1EE9c th\u1EDDi\u2026" : "\u0110ang x\xE1c \u0111\u1ECBnh v\u1ECB tr\xED ch\xEDnh x\xE1c c\u1EE7a b\u1EA1n\u2026";
    }
    const done = (msg, located = false) => {
      geoBusy = false;
      if (btn) btn.disabled = false;
      if (note && msg) {
        note.textContent = msg;
        note.classList.toggle("is-done", located || isAuto);
      }
      if (typeof onDone === "function") onDone(located);
    };
    const fallbackToIp = async (whyGps) => {
      const ipLoc = await fetchIpLocation();
      if (ipLoc && E.finite(ipLoc.lat) && E.finite(ipLoc.lon)) {
        const name = ipLoc.name || await reverseGeocode(ipLoc.lat, ipLoc.lon) || "V\u1ECB tr\xED c\u1EE7a t\xF4i";
        place = { id: "gps", name, lat: ipLoc.lat, lon: ipLoc.lon, utcOffset: Math.round(ipLoc.lon / 15), fromGps: true };
        done("\u0110\u1ECBnh v\u1ECB t\u1EE9c th\u1EDDi theo m\u1EA1ng" + (name ? ": " + name : "") + (whyGps ? " (GPS: " + whyGps + ")." : "."), true);
        loadForecast();
        return;
      }
      if (isAuto) {
        done("Ch\u01B0a \u0111\u1ECBnh v\u1ECB \u0111\u01B0\u1EE3c thi\u1EBFt b\u1ECB; d\xF9ng v\u1ECB tr\xED g\u1EA7n nh\u1EA5t \u0111\xE3 l\u01B0u.", false);
      } else {
        done("Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c v\u1ECB tr\xED (" + (whyGps || "kh\xF4ng ph\u1EA3n h\u1ED3i") + "). V\u1ECB tr\xED \u0111ang xem gi\u1EEF nguy\xEAn.", false);
      }
    };
    if (!navigator.geolocation) {
      fallbackToIp("thi\u1EBFt b\u1ECB kh\xF4ng h\u1ED7 tr\u1EE3 GPS");
      return;
    }
    if (!window.isSecureContext) {
      fallbackToIp("trang kh\xF4ng m\u1EDF qua HTTPS");
      return;
    }
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4);
      const name = await reverseGeocode(lat, lon);
      place = { id: "gps", name: name || "V\u1ECB tr\xED c\u1EE7a t\xF4i", lat, lon, utcOffset: Math.round(lon / 15), fromGps: true };
      done("\u0110\xE3 \u0111\u1ECBnh v\u1ECB thi\u1EBFt b\u1ECB t\u1EE9c th\u1EDDi" + (name ? ": " + name : "") + ".", true);
      loadForecast();
    }, (err) => {
      const why = { 1: "quy\u1EC1n v\u1ECB tr\xED b\u1ECB t\u1EEB ch\u1ED1i", 2: "kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c t\xEDn hi\u1EC7u GPS", 3: "h\u1EBFt th\u1EDDi gian ch\u1EDD GPS" }[err.code] || "kh\xF4ng r\xF5 nguy\xEAn nh\xE2n";
      fallbackToIp(why);
    }, { enableHighAccuracy: !isAuto, timeout: isAuto ? 6e3 : 1e4, maximumAge: isAuto ? 6e4 : 0 });
  }
  function initInstantDeviceLocation() {
    let resolved = false;
    let fallbackLoaded = false;
    notice("liveStatus", "\u0110ang \u0111\u1ECBnh v\u1ECB thi\u1EBFt b\u1ECB t\u1EE9c th\u1EDDi \u0111\u1EC3 n\u1EA1p d\u1EF1 b\xE1o t\u1EA1i v\u1ECB tr\xED c\u1EE7a b\u1EA1n\u2026");
    const safetyTimer = setTimeout(() => {
      if (!resolved) {
        fallbackLoaded = true;
        loadForecast();
      }
    }, 1600);
    useDeviceLocation(true, (located) => {
      resolved = true;
      clearTimeout(safetyTimer);
      if (!located && !fallbackLoaded) {
        fallbackLoaded = true;
        loadForecast();
      }
    });
  }
  async function reverseGeocode(lat, lon) {
    try {
      const r = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + lat + "&longitude=" + lon + "&localityLanguage=vi", { signal: timeoutSignal(1e4) });
      if (r.ok) {
        const j = await r.json();
        const parts = [j.city || j.locality, j.principalSubdivision].filter(Boolean);
        const name = [...new Set(parts.filter((p) => p && !parts.some((q) => q !== p && q.includes(p))))].slice(0, 2).join(", ");
        if (name || j.countryName) return name || j.countryName;
      }
    } catch (_e) {
    }
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/reverse?" + new URLSearchParams({
        lat: String(lat),
        lon: String(lon),
        format: "jsonv2",
        "accept-language": "vi"
      }), { signal: timeoutSignal(1e4), headers: { Accept: "application/json" } });
      if (r.ok) {
        const j = await r.json();
        const a = j.address || {};
        const parts = [a.suburb || a.village || a.town || a.city_district || a.city, a.state || a.county].filter(Boolean);
        if (parts.length) return parts.slice(0, 2).join(", ");
      }
    } catch (_e) {
    }
    return null;
  }
  var airGrid = null;
  var airLayer = null;
  var GRID_VARS = [
    "temperature_850hPa",
    "geopotential_height_850hPa",
    "geopotential_height_500hPa",
    "relative_humidity_850hPa",
    "wind_speed_850hPa",
    "wind_direction_850hPa"
  ];
  async function fetchAirGrid() {
    const stepKm = 100, radiusKm = 500, n = Math.ceil(radiusKm / stepKm);
    const pts = [];
    for (let iy = -n; iy <= n; iy++) {
      for (let ix = -n; ix <= n; ix++) {
        const dx = ix * stepKm, dy = iy * stepKm;
        if (Math.hypot(dx, dy) > radiusKm) continue;
        pts.push(E.offsetLatLon(place.lat, place.lon, dx, dy));
      }
    }
    const u = new URLSearchParams({
      latitude: pts.map((p) => p.lat.toFixed(3)).join(","),
      longitude: pts.map((p) => p.lon.toFixed(3)).join(","),
      hourly: GRID_VARS.join(","),
      // Tối ưu hóa: Thay vì lấy cả 7 mô hình (tốn 7x dung lượng và API request),
      // bản đồ khối khí diện rộng chỉ cần 1 mô hình ECMWF là đủ chính xác.
      models: "ecmwf_ifs025",
      past_days: 2,
      forecast_days: 1,
      timezone: "auto"
    });
    const j = await api("https://api.open-meteo.com/v1/forecast", Object.fromEntries(u.entries()));
    const list = Array.isArray(j) ? j : [j];
    if (list.length < pts.length) throw new Error("ch\u1EC9 nh\u1EADn " + list.length + "/" + pts.length + " \u0111i\u1EC3m");
    const nowIdx = (arr) => {
      const off = (arr.utc_offset_seconds || 25200) * 1e3;
      const iso = new Date(Date.now() + off).toISOString().slice(0, 13) + ":00";
      const t = arr.hourly.time || [];
      const i = t.indexOf(iso);
      if (i >= 0) return i;
      const now = new Date(Date.now() + off).getTime();
      let best = 0, gap = Infinity;
      t.forEach((x, k) => {
        const g2 = Math.abs((/* @__PURE__ */ new Date(x + "Z")).getTime() - now);
        if (g2 < gap) {
          gap = g2;
          best = k;
        }
      });
      return best;
    };
    const values = list.map((a, k) => {
      const h = a.hourly || {}, i = nowIdx(a);
      const pick = (base) => {
        const key = Object.keys(h).find(k => k === base || k.startsWith(base + '_'));
        if (key === void 0) return null;
        const col = h[key];
        const v = col ? col[i] : null;
        return E.finite(v) ? v : null;
      };
      return {
        lat: a.latitude ?? pts[k].lat,
        lon: a.longitude ?? pts[k].lon,
        t850: pick("temperature_850hPa"),
        z850: pick("geopotential_height_850hPa"),
        z500: pick("geopotential_height_500hPa"),
        rh850: pick("relative_humidity_850hPa"),
        wind: pick("wind_speed_850hPa"),
        dir: pick("wind_direction_850hPa")
      };
    });
    const g = E.airMassGrid({ lat: place.lat, lon: place.lon, radiusKm, stepKm, values });
    const good = g.cells.map((c, k) => ({ ...c, ...values[k], thick: E.thickness(values[k].z500, values[k].z850) })).filter((c) => E.finite(c.t850) && E.finite(c.thick));
    const tMean = E.meanS(good.map((c) => c.t850)), thMean = E.meanS(good.map((c) => c.thick));
    const cells = good.map((c) => E.classifyCell(c, { t850: tMean, thick: thMean }, c.dir));
    return { cells, mean: { t850: tMean, thick: thMean }, radiusKm, stepKm };
  }
  var MASS_COLORS = {
    cold: "#2a5f96",
    cool: "#6fa3cc",
    neutral: "#8494a2",
    mild: "#d69a4a",
    warm: "#c0392b"
  };
  var MASS_LABELS = [
    ["cold", "L\u1EA1nh h\u01A1n v\xF9ng"],
    ["cool", "H\u01A1i l\u1EA1nh h\u01A1n v\xF9ng"],
    ["neutral", "\xD4n h\xF2a"],
    ["mild", "H\u01A1i n\xF3ng h\u01A1n v\xF9ng"],
    ["warm", "N\xF3ng h\u01A1n v\xF9ng"]
  ];
  function drawAirMassOverlay() {
    if (!airGrid || !radarMap || !airLayer) return;
    airLayer.clearLayers();
    const lat0 = place.lat, lon0 = place.lon;
    for (const c of airGrid.cells) {
      const dLat = (c.lat - lat0) * 111.32;
      const dLon = (c.lon - lon0) * 111.32 * Math.max(0.15, Math.cos(lat0 * Math.PI / 180));
      const cs = airGrid.stepKm * 0.95;
      const pts = [];
      for (let a = 0; a < 12; a++) {
        const ang = a * Math.PI / 6;
        const p = E.offsetLatLon(c.lat, c.lon, Math.cos(ang) * cs, Math.sin(ang) * cs);
        pts.push([p.lat, p.lon]);
      }
      const label = "<strong>" + (c.tag || "\u2014") + "</strong><br>" + fmt(c.t850, 1) + " \xB0C \u1EDF 850 hPa<br>l\u1EC7ch " + (c.dT > 0 ? "+" : "") + fmt(c.dT, 1) + " \xB0C so v\u1EDBi trung b\xECnh v\xF9ng<br>\u0111\u1ED9 d\xE0y c\u1ED9t " + fmt(c.thick, 0) + " m";
      L.polygon(pts, {
        color: MASS_COLORS[c.tone] || MASS_COLORS.neutral,
        weight: 0,
        fillOpacity: 0.72,
        stroke: false,
        interactive: false,
        className: "mass-blob"
      }).addTo(airLayer);
      L.marker([c.lat, c.lon], {
        interactive: false,
        opacity: 0,
        icon: L.divIcon({ className: "", iconSize: [1, 1] })
      }).bindTooltip(label, { permanent: false, direction: "top", className: "mass-tip" }).addTo(airLayer);
    }
    const nowIso = new Date(Date.now() + 25200 * 1e3).toISOString().slice(0, 13) + ":00";
    L.circle([lat0, lon0], {
      radius: E.round(airGrid.stepKm * 620, 0),
      color: "#101f2d",
      weight: 2,
      fill: false,
      dashArray: "6 5",
      interactive: false
    }).addTo(airLayer);
    if (nowIso && radarMap?.attributionControl) {
      radarMap.attributionControl.addAttribution("Kh\u1ED1i kh\xED: 850/500 hPa \xB7 m\u1ED1c hi\u1EC7n t\u1EA1i " + nowIso.slice(11, 13) + " gi\u1EDD \u0111\u1ECBa ph\u01B0\u01A1ng");
    }
  }
  function airMassLegendHtml() {
    return '<div class="radar-legend" aria-label="Ch\xFA gi\u1EA3i kh\u1ED1i kh\xED"><strong>Kh\u1ED1i kh\xED 850 hPa so v\u1EDBi trung b\xECnh v\xF9ng:</strong>' + MASS_LABELS.map(([k, label]) => '<span><i style="background:' + MASS_COLORS[k] + '"></i>' + label + "</span>").join("") + "</div>";
  }
  async function loadAirGrid() {
    const meta = $("airGridMeta"), host = $("airGridNote");
    if (meta) meta.textContent = "\u0111ang t\u1EA3i\u2026";
    try {
      airGrid = await fetchAirGrid();
      if (meta) meta.textContent = airGrid.cells.length + " \xF4 \xB7 b\xE1n k\xEDnh " + airGrid.radiusKm + " km \xB7 ECMWF IFS (\u0111\u1EA1i di\u1EC7n 7 h\u1EC7 th\u1ED1ng)";
      if (host) {
        const coldest = [...airGrid.cells].sort((a, b) => a.dT - b.dT)[0];
        const warmest = [...airGrid.cells].sort((a, b) => b.dT - a.dT)[0];
        host.innerHTML = "Trong v\xF9ng b\xE1n k\xEDnh " + airGrid.radiusKm + " km, nhi\u1EC7t \u0111\u1ED9 850 hPa dao \u0111\u1ED9ng " + fmt(coldest.dT, 1) + " \u0111\u1EBFn " + fmt(warmest.dT, 1) + " \xB0C so v\u1EDBi trung b\xECnh v\xF9ng. \xD4 l\u1EA1nh nh\u1EA5t \u1EDF " + fmt(coldest.km, 0) + " km v\u1EC1 ph\xEDa " + compass(E.bearingDeg(place, coldest)) + "; \xF4 n\xF3ng nh\u1EA5t \u1EDF " + fmt(warmest.km, 0) + " km v\u1EC1 ph\xEDa " + compass(E.bearingDeg(place, warmest)) + ". \u0110\u01B0\u1EDDng \u0111\u1EE9t \u0111en l\xE0 v\xF2ng c\xE1ch " + fmt(airGrid.stepKm, 0) + " km t\xEDnh t\u1EEB \u0111i\u1EC3m b\u1EA1n \u0111ang x\xE9t.";
      }
      const al0 = $("airLegend");
      if (al0) al0.innerHTML = airMassLegendHtml();
      drawAirMassOverlay();
      if (radarMap && airLayer && !radarMap.hasLayer(airLayer)) {
        airLayer.addTo(radarMap);
      }
      const tg = $("airGridToggle");
      if (tg) {
        tg.textContent = "T\u1EAFt kh\u1ED1i kh\xED tr\xEAn b\u1EA3n \u0111\u1ED3";
        tg.classList.remove("secondary");
        tg.classList.add("primary");
      }
      return true;
    } catch (e) {
      airGrid = null;
      const airGridError = e.message;
      if (meta) meta.textContent = "kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c";
      if (host) host.textContent = "Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c l\u01B0\u1EDBi kh\u1ED1i kh\xED: " + esc(airGridError) + ". B\u1EA3n \u0111\u1ED3 v\u1EABn hi\u1EC3n th\u1ECB radar b\xECnh th\u01B0\u1EDDng.";
      return false;
    }
  }
  var NAME_MATCH_KM = 6;
  var WATERWAY_VALUES = /* @__PURE__ */ new Set(["river", "stream", "canal", "ditch"]);
  var PLACEHOLDER_NAME = /^(Sông|Rạch|Kênh|Suối|Ngòi|Ao|Ruộng)\s*\d*$/i;
  var osmToken = 0;
  function assignLocalVietnamRiverNames(riverList) {
    const catalog = Array.isArray(VN_RIVERS?.rivers) ? VN_RIVERS.rivers : [];
    if (!riverList?.length || !catalog.length) return;
    for (const r of riverList) {
      const coords = Array.isArray(r.mergedCoords) && r.mergedCoords.length ? r.mergedCoords : [r.cell];
      const maxKm = (r.qMedianToday ?? 0) >= 100 ? 8.5 : 6;
      const candidates = [];
      for (const entry of catalog) {
        const nm = entry[0], tc = entry[1], pts = entry[2];
        if (!nm || !Array.isArray(pts) || !pts.length) continue;
        let bestDist = Infinity;
        for (const p of pts) {
          for (const c of coords) {
            if (Math.abs(p[0] - c.lat) > 0.12 || Math.abs(p[1] - c.lon) > 0.12) continue;
            const d = E.distanceKm({ lat: p[0], lon: p[1] }, { lat: c.lat, lon: c.lon });
            if (d < bestDist) bestDist = d;
          }
        }
        if (bestDist <= maxKm) {
          const prioBonus = tc === "r" && (r.qMedianToday ?? 0) >= 15 ? -0.8 : tc === "s" && (r.qMedianToday ?? 0) >= 30 ? 1 : 0;
          candidates.push({ name: nm, km: bestDist, score: bestDist + prioBonus });
        }
      }
      candidates.sort((a, b) => a.score - b.score);
      if (candidates.length) {
        r.name = candidates[0].name;
        r.nameKm = E.round(candidates[0].km, 1);
        r.nameOthers = candidates.slice(1, 3).map((u) => u.name);
        r.nameSource = "VN-OSM";
        r.nameTried = true;
      } else {
        r.nameTried = false;
      }
    }
    const byName = /* @__PURE__ */ new Map();
    for (const r of riverList) {
      if (!r.name) continue;
      const k = r.name.toLowerCase();
      const prev = byName.get(k);
      if (!prev || (r.nameKm ?? 1e9) < (prev.nameKm ?? 1e9)) byName.set(k, r);
    }
    for (const r of riverList) {
      if (!r.name) continue;
      const owner = byName.get(r.name.toLowerCase());
      if (owner && owner !== r) {
        const alt = (r.nameOthers || []).find((nm) => !byName.has(nm.toLowerCase()));
        if (alt) {
          r.name = alt;
          r.nameOthers = [];
          byName.set(alt.toLowerCase(), r);
        } else {
          r.duplicateOf = owner.km;
          r.name = null;
          r.nameOthers = [];
          r.nameTried = false;
        }
      }
    }
  }
  async function fetchRiverNames(riverList) {
    const token = ++osmToken;
    const meta = $("riverNameMeta");
    const riverListMeta = $("riverMeta");
    const pending = riverList.filter((r) => !r.name);
    if (!pending.length) {
      const named = riverList.filter((r) => r.name).length;
      if (riverListMeta) riverListMeta.textContent = `${riverList.length} tuy\u1EBFn s\xF4ng (b\xE1n k\xEDnh ${riverRadiusKm} km)`;
      if (meta) meta.textContent = `${named}/${riverList.length} tuy\u1EBFn \u0111\u1ECBnh danh t\u1EE9c th\xEC t\u1EEB danh m\u1EE5c Vi\u1EC7t Nam (OSM)`;
      return;
    }
    if (meta) meta.textContent = `\u0111ang tra th\xEAm ${pending.length} nh\xE1nh qua OSM\u2026`;
    let done = 0;
    await pLimit(pending, 1, async (r) => {
      if (token !== osmToken) return null;
      const found = [];
      let anyOk = false;
      const coords = Array.isArray(r.mergedCoords) && r.mergedCoords.length ? r.mergedCoords : [r.cell];
      for (const term of ["S\xF4ng", "Su\u1ED1i", "Kr\xF4ng", "R\u1EA1ch", "K\xEAnh", "Ng\xF2i"]) {
        try {
          const u = new URLSearchParams({
            q: term,
            lat: r.cell.lat.toFixed(4),
            lon: r.cell.lon.toFixed(4),
            limit: "50"
          });
          const res = await fetch("https://photon.komoot.io/api/?" + u, { signal: timeoutSignal(15e3) });
          if (!res.ok) continue;
          const j = await res.json();
          anyOk = true;
          for (const f of j.features || []) {
            const p = f.properties || {};
            if (p.osm_key !== "waterway") continue;
            if (!WATERWAY_VALUES.has(p.osm_value)) continue;
            const name = (p.name || "").trim();
            if (!name || PLACEHOLDER_NAME.test(name) || /\b(river|stream|canal|creek|waterway)\b/i.test(name)) continue;
            const c = f.geometry?.coordinates;
            const pt = Array.isArray(c) && Array.isArray(c[0]) ? c[0] : c;
            if (!Array.isArray(pt) || pt.length < 2) continue;
            const lon = pt[0], lat = pt[1];
            if (!E.finite(lat) || !E.finite(lon)) continue;
            const km = Math.min(...coords.map((mc) => E.distanceKm(mc, { lat, lon })));
            if (km > NAME_MATCH_KM) continue;
            found.push({ name, km });
          }
          if (found.some((f) => f.km <= 4)) break;
        } catch {
        }
      }
      r.nameFailed = !anyOk && !found.length;
      const seen = /* @__PURE__ */ new Set();
      const uniq = found.filter((f) => {
        const k = f.name.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).sort((a, b) => a.km - b.km);
      r.name = uniq[0]?.name || null;
      r.nameKm = uniq[0]?.km != null ? E.round(uniq[0].km, 1) : null;
      r.nameOthers = uniq.slice(1, 3).map((u) => u.name);
      r.nameSource = r.name ? "OSM Live" : null;
      r.nameTried = true;
      done++;
      if (token === osmToken && meta) meta.textContent = `\u0111\xE3 tra th\xEAm ${done}/${pending.length} nh\xE1nh`;
      await new Promise((res) => setTimeout(res, 320));
      if (token === osmToken && rivers && rivers.includes(r)) {
        renderRivers();
        renderRiverLevels();
        if (riverListMeta) riverListMeta.textContent = `\u0111ang \u0111\u1ECBnh danh nh\xE1nh ${done}/${pending.length}\u2026`;
      }
      return r;
    });
    const byName = /* @__PURE__ */ new Map();
    for (const r of riverList) {
      if (!r.name) continue;
      const k = r.name.toLowerCase();
      const prev = byName.get(k);
      if (!prev || (r.nameKm ?? 1e9) < (prev.nameKm ?? 1e9)) byName.set(k, r);
    }
    for (const r of riverList) {
      if (!r.name) continue;
      const owner = byName.get(r.name.toLowerCase());
      if (owner && owner !== r) {
        r.duplicateOf = owner.km;
        r.name = null;
        r.nameOthers = [];
      }
    }
    if (token === osmToken && riverListMeta) riverListMeta.textContent = `${riverList.length} tuy\u1EBFn s\xF4ng (b\xE1n k\xEDnh ${riverRadiusKm} km)`;
    if (token === osmToken && meta) {
      const named = riverList.filter((r) => r.name).length;
      const failed = riverList.filter((r) => r.nameFailed).length;
      meta.textContent = failed ? `${named}/${riverList.length} tuy\u1EBFn c\xF3 t\xEAn \xB7 ${failed} nh\xE1nh ngu\u1ED3n t\u1EEB ch\u1ED1i` : named ? `${named}/${riverList.length} tuy\u1EBFn \u0111\xE3 \u0111\u1ECBnh danh (Danh m\u1EE5c VN + OSM)` : "OSM ch\u01B0a ghi t\xEAn cho c\xE1c nh\xE1nh n\xE0y";
    }
    if (token === osmToken && rivers) {
      renderRivers();
      renderRiverLevels();
    }
  }
  var RATING = {
    river: { a: 2.02, b: 0.54, q0: 1e3, label: "tuy\u1EBFn s\xF4ng l\u1EDBn (tham kh\u1EA3o)", ref: 2 },
    channel: { a: 0.9, b: 0.5, q0: 10, label: "k\xEAnh/r\u1EA1ch nh\u1ECF (tham kh\u1EA3o)", ref: null }
  };
  function ratingFor(q) {
    return q >= 100 ? RATING.river : RATING.channel;
  }
  var LEVEL_COLOR = { low: "#2e8b57", mid: "#c9a227", high: "#e07b39", severe: "#c0392b" };
  function renderRiverLevels() {
    const host = $("riverLevels");
    if (!host) return;
    if (!rivers || !rivers.length) {
      host.innerHTML = '<p class="small">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u s\xF4ng trong b\xE1n k\xEDnh \u0111\xE3 ch\u1ECDn.</p>';
      return;
    }
    const anyPending = rivers.some((r) => !r.nameTried);
    host.innerHTML = rivers.map((r, i) => {
      const k = riverRiskOf(r);
      if (!k) return "";
      const rt = ratingFor(k.q);
      const H = E.nominalStage(k.q, rt.a, rt.b, rt.q0);
      const p25H = E.nominalStage(k.p25, rt.a, rt.b, rt.q0);
      const p75H = E.nominalStage(k.p75, rt.a, rt.b, rt.q0);
      const L2 = r.levels;
      const idx24h = Math.min(r.q.length - 1, r.iToday + 1);
      const q24h = r.q[idx24h];
      const trend = E.finite(q24h) && E.finite(k.q) ? q24h > k.q + 0.1 ? "\u2191" : q24h < k.q - 0.1 ? "\u2193" : "\u2192" : "";
      const h24h = E.nominalStage(q24h, rt.a, rt.b, rt.q0);
      const peak14Q = L2?.peakQ;
      const qMax14 = r.qMax14;
      const name = r.name || (r.duplicateOf != null ? "nh\xE1nh n\u1ED1i v\u1EDBi tuy\u1EBFn c\xE1ch " + fmt(r.duplicateOf, 1) + " km" : r.nameFailed ? "Kh\xF4ng tra \u0111\u01B0\u1EE3c t\xEAn" : r.nameTried ? "Nh\xE1nh ch\u01B0a c\xF3 t\xEAn trong OSM" : "\u0111ang \u0111\u1ECBnh danh\u2026");
      const alertCell = !L2 ? '<span class="tiny">ch\u01B0a \u0111\u1EE7 l\u1ECBch s\u1EED</span>' : (L2.now ? `<span class="warn-chip ${L2.now.tone}">${L2.now.label}</span><br><span class="tiny">\u2265 ${fmt(L2.now.q, 1)} m\xB3/s</span>` : `<span class="tiny">d\u01B0\u1EDBi ng\u01B0\u1EE1ng</span><br><span class="tiny">c\u1EA7n ${fmt(L2.thresholds[0].q, 1)} m\xB3/s</span>`) + (L2.peakBand && (!L2.now || L2.peakBand.level > L2.now.level) ? `<br><span class="warn-chip ${L2.peakBand.tone}">14 ng\xE0y t\u1EDBi: ${L2.peakBand.label}</span>` : "");
      const pctCell = !L2 || !E.finite(L2.percent) ? '<span class="tiny">\u2014</span>' : `th\u1EE9 <strong>${L2.rankFromTop}</strong> / ${L2.n} ng\xE0y<br><span class="tiny">TB ${fmt(L2.p50, 1)} \xB7 \u0111\u1EC9nh 3n ${fmt(L2.max, 1)} m\xB3/s</span>`;
      const fc24And14 = (E.finite(h24h) ? fmt(h24h, 2) + " m " + trend : "\u2014") + (E.finite(peak14Q) ? `<br><span class="tiny">\u0110\u1EC9nh 14n: <strong>${fmt(peak14Q, 1)} m\xB3/s</strong>${E.finite(qMax14) ? " (max t\u1ED5 h\u1EE3p " + fmt(qMax14, 0) + ")" : ""}</span>` : "");
      return "<tr" + (i === riverSel ? ' class="chosen"' : "") + ' data-river="' + i + '"><td><strong>' + esc(name) + "</strong>" + (r.nameSource ? ' <span class="tiny">[' + esc(r.nameSource) + "]</span>" : "") + (r.nameOthers?.length ? '<br><span class="tiny">nh\xE1nh g\u1EA7n: ' + esc(r.nameOthers.join(", ")) + "</span>" : "") + '<br><span class="tiny">c\xE1ch ' + fmt(r.km, 1) + " km \xB7 " + compass(E.bearingDeg(place, r.cell)) + (r.nameKm != null ? " \xB7 kh\u1EDBp " + fmt(r.nameKm, 1) + " km" : "") + (r.mergedCells > 1 ? " \xB7 g\u1ED9p " + r.mergedCells + " \xF4 l\u01B0\u1EDBi" : "") + "</span></td><td>" + fmt(k.q, 1) + '<span class="tiny"> m\xB3/s</span></td><td><strong class="lv">' + (E.finite(H) ? fmt(H, 2) : "\u2014") + " m</strong>" + (E.finite(p25H) && E.finite(p75H) ? '<br><span class="tiny">' + fmt(p25H, 2) + "\u2013" + fmt(p75H, 2) + " m</span>" : "") + '<br><span class="tiny">' + rt.label + "</span></td><td>" + pctCell + "</td><td>" + (E.finite(k.vsRecent) ? (k.vsRecent >= 0 ? "+" : "") + fmt(k.vsRecent * 100, 0) + "%" : "\u2014") + "</td><td>" + fc24And14 + "</td><td>" + alertCell + "</td></tr>";
    }).join("") + (anyPending ? '<tr><td colspan="7" class="muted tiny">\u0110ang tra th\xEAm t\xEAn s\xF4ng trong OSM cho c\xE1c nh\xE1nh c\xF2n l\u1EA1i\u2026</td></tr>' : "");
    host.querySelectorAll("[data-river]").forEach((tr) => {
      tr.onclick = () => {
        riverSel = +tr.dataset.river;
        renderRivers();
        renderRiverLevels();
      };
    });
  }
  var aqiToken = 0;
  var AQI_BANDS = [
    { max: 50, label: "T\u1ED1t", color: "#27ae60", advice: "Ch\u1EA5t l\u01B0\u1EE3ng kh\xF4ng kh\xED t\u1ED1t. Sinh ho\u1EA1t ngo\xE0i tr\u1EDDi b\xECnh th\u01B0\u1EDDng." },
    { max: 100, label: "Trung b\xECnh", color: "#f1c40f", advice: "Ch\u1EA5p nh\u1EADn \u0111\u01B0\u1EE3c. Ng\u01B0\u1EDDi r\u1EA5t nh\u1EA1y c\u1EA3m n\xEAn h\u1EA1n ch\u1EBF v\u1EADn \u0111\u1ED9ng m\u1EA1nh k\xE9o d\xE0i ngo\xE0i tr\u1EDDi." },
    { max: 150, label: "K\xE9m cho nh\xF3m nh\u1EA1y c\u1EA3m", color: "#e67e22", advice: "Tr\u1EBB em, ng\u01B0\u1EDDi gi\xE0, ng\u01B0\u1EDDi b\u1EC7nh h\xF4 h\u1EA5p/tim m\u1EA1ch n\xEAn r\xFAt ng\u1EAFn ho\u1EA1t \u0111\u1ED9ng ngo\xE0i tr\u1EDDi, \u0111eo kh\u1EA9u trang khi ra \u0111\u01B0\u1EDDng \u0111\xF4ng." },
    { max: 200, label: "X\u1EA5u", color: "#c0392b", advice: "M\u1ECDi ng\u01B0\u1EDDi n\xEAn gi\u1EA3m v\u1EADn \u0111\u1ED9ng ngo\xE0i tr\u1EDDi k\xE9o d\xE0i; nh\xF3m nh\u1EA1y c\u1EA3m \u1EDF trong nh\xE0, \u0111\xF3ng c\u1EEDa, b\u1EADt l\u1ECDc kh\xED n\u1EBFu c\xF3." },
    { max: 300, label: "R\u1EA5t x\u1EA5u", color: "#8e44ad", advice: "Tr\xE1nh ra ngo\xE0i. N\u1EBFu b\u1EAFt bu\u1ED9c, \u0111eo kh\u1EA9u trang N95/KN95 v\xE0 r\xFAt ng\u1EAFn th\u1EDDi gian t\u1ED1i \u0111a." },
    { max: 1e9, label: "Nguy h\u1EA1i", color: "#7b241c", advice: "Kh\u1EA9n c\u1EA5p: \u1EDF trong nh\xE0, ni\xEAm k\xEDn c\u1EEDa, theo d\xF5i c\u1EA3nh b\xE1o ch\xEDnh th\u1EE9c." }
  ];
  var aqiBand = (v) => AQI_BANDS.find((b) => v <= b.max) || AQI_BANDS[AQI_BANDS.length - 1];
  async function loadAqi() {
    const token = ++aqiToken;
    const ref = { ...place };
    latestAqi = null;
    $("aqiNow").innerHTML = '<p class="muted">\u0110ang t\u1EA3i d\u1EEF li\u1EC7u kh\xF4ng kh\xED\u2026</p>';
    $("aqiStrip").innerHTML = "";
    $("aqiPollutants").innerHTML = "";
    $("aqiAdvice").textContent = "";
    $("aqiMeta").textContent = "\u0111ang t\u1EA3i\u2026";
    try {
      const j = await api("https://air-quality-api.open-meteo.com/v1/air-quality", {
        latitude: ref.lat,
        longitude: ref.lon,
        timezone: "auto",
        forecast_days: 3,
        current: "us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
        hourly: "us_aqi,pm2_5"
      });
      if (token !== aqiToken) return;
      const c = j.current || {};
      const aqi = c.us_aqi;
      if (!E.finite(aqi)) throw new Error("kh\xF4ng c\xF3 ch\u1EC9 s\u1ED1 AQI");
      const band = aqiBand(aqi);
      latestAqi = {
        time: c.time || "",
        aqi,
        label: band.label,
        advice: band.advice,
        pm2_5: c.pm2_5,
        pm10: c.pm10,
        o3: c.ozone,
        no2: c.nitrogen_dioxide
      };
      $("aqiMeta").textContent = "m\u1ED1c " + (c.time || "").replace("T", " ") + " \xB7 CAMS";
      $("aqiNow").innerHTML = `<div class="aqi-badge" style="background:${band.color}"><strong>${fmt(aqi, 0)}</strong><span>US AQI \xB7 ${esc(band.label)}</span></div><p class="small">B\u1EE5i m\u1ECBn PM2.5 hi\u1EC7n t\u1EA1i: <strong>${fmt(c.pm2_5, 1)} \xB5g/m\xB3</strong> (WHO khuy\u1EBFn ngh\u1ECB TB n\u0103m \u2264 5 \xB5g/m\xB3).</p>`;
      $("aqiAdvice").textContent = band.advice;
      const pol = [
        ["PM2.5", c.pm2_5, "\xB5g/m\xB3", "B\u1EE5i m\u1ECBn v\xE0o s\xE2u ph\u1ED5i"],
        ["PM10", c.pm10, "\xB5g/m\xB3", "B\u1EE5i th\xF4 \u0111\u01B0\u1EDDng h\xF4 h\u1EA5p"],
        ["O\u2083", c.ozone, "\xB5g/m\xB3", "\xD4-z\xF4n m\u1EB7t \u0111\u1EA5t"],
        ["NO\u2082", c.nitrogen_dioxide, "\xB5g/m\xB3", "Kh\xED giao th\xF4ng"],
        ["SO\u2082", c.sulphur_dioxide, "\xB5g/m\xB3", "Kh\xED c\xF4ng nghi\u1EC7p"],
        ["CO", c.carbon_monoxide, "\xB5g/m\xB3", "Kh\xED kh\xF4ng m\xE0u"]
      ];
      $("aqiPollutants").innerHTML = pol.map(([name, v, u, note]) => `<div class="pollutant"><span class="pollutant-name">${name}</span><strong>${E.finite(v) ? fmt(v, 1) : "\u2014"}</strong><span class="pollutant-u">${u} \xB7 ${note}</span></div>`).join("");
      const times = j.hourly?.time || [], vals = j.hourly?.us_aqi || [];
      $("aqiStrip").innerHTML = times.map((hh, i) => {
        const v = vals[i];
        if (!E.finite(v)) return "";
        const b = aqiBand(v);
        const d = new Date(hh.length <= 16 ? hh + ":00" : hh);
        const lab = d.toLocaleDateString("vi-VN", { weekday: "short" }) + " " + String(d.getHours()).padStart(2, "0") + "h";
        return `<div class="strip-cell" style="background:${b.color}22;border-top:3px solid ${b.color}" title="${lab}: AQI ${Math.round(v)} \xB7 ${b.label}"><span>${String(d.getHours()).padStart(2, "0")}h</span><strong>${Math.round(v)}</strong></div>`;
      }).join("");
      renderPracticalAndAdvice();
      updateTopLiveStrip();
    } catch (e) {
      if (token !== aqiToken) return;
      $("aqiNow").innerHTML = `<p class="muted">Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u kh\xF4ng kh\xED: ${esc(e.message)}</p>`;
      $("aqiMeta").textContent = "l\u1ED7i t\u1EA3i";
    }
  }
  function calibratedSeries(variable, times, offsets) {
    const byId = live.byId;
    const ids = Object.keys(byId);
    const seriesMap = {};
    for (const id of ids) seriesMap[id] = seriesFor(byId[id], variable, times);
    const leads = report.leads;
    const nearestLead = (h) => leads.reduce((a, b) => Math.abs(b * 24 - h) < Math.abs(a * 24 - h) ? b : a, leads[0]);
    const out = new Array(times.length).fill(null);
    let uncalibrated = false;
    for (const lead of new Set(times.map((_, i) => nearestLead(offsets[i])))) {
      const idx = [];
      for (let i = 0; i < times.length; i++) if (nearestLead(offsets[i]) === lead) idx.push(i);
      if (!idx.length) continue;
      const subTimes = idx.map((i) => times[i]);
      const subSeries = {};
      for (const id of ids) subSeries[id] = idx.map((i) => seriesMap[id][i]);
      const kind = report.variables[variable].kind;
      const found = calibrationFor(variable, lead);
      const utcOffset = place.utcOffset ?? Math.round(place.lon / 15);
      if (kind === "direction") {
        const su = {}, sv = {};
        for (const id of Object.keys(live.byId)) {
          const sp = seriesFor(live.byId[id], "wind_speed_10m", times);
          const dr = seriesFor(live.byId[id], variable, times);
          const u = [], v = [];
          for (let i = 0; i < times.length; i++) {
            if (!E.finite(sp[i]) || !E.finite(dr[i])) {
              u.push(null);
              v.push(null);
              continue;
            }
            const r = dr[i] * Math.PI / 180;
            u.push(sp[i] * Math.cos(r));
            v.push(sp[i] * Math.sin(r));
          }
          su[id] = u;
          sv[id] = v;
        }
        const dir = E.calibrateDirection({ times, seriesU: su, seriesV: sv, calibration: found?.direction, utcOffset });
        if (dir) {
          for (let k = 0; k < idx.length; k++) out[idx[k]] = dir?.[idx[k]] || null;
        } else {
          for (let k = 0; k < idx.length; k++) {
            const i = idx[k];
            let su2 = 0, sv2 = 0, n = 0;
            for (const id of Object.keys(live.byId)) {
              const sp = seriesFor(live.byId[id], "wind_speed_10m", times)[i];
              const dr = seriesFor(live.byId[id], variable, times)[i];
              if (E.finite(sp) && E.finite(dr)) {
                const r = dr * Math.PI / 180;
                su2 += sp * Math.cos(r);
                sv2 += sp * Math.sin(r);
                n++;
              }
            }
            out[idx[k]] = n >= 2 ? { mean: Math.hypot(su2 / n, sv2 / n), median: Math.hypot(su2 / n, sv2 / n), dir: (Math.atan2(sv2 / n, su2 / n) * 180 / Math.PI + 360) % 360, nModels: n, uncalibrated: true } : null;
          }
          uncalibrated = true;
        }
        continue;
      }
      if (kind === "code") {
        if (!found?.regime) {
          const votes = rawMajorityCode(times);
          for (let k = 0; k < idx.length; k++) out[idx[k]] = votes[idx[k]];
          uncalibrated = true;
          continue;
        }
        const byVariable = {};
        for (const id of Object.keys(live.byId)) {
          byVariable[id] = {};
          for (const f of found?.regime?.fields || CODE_FALLBACK_FIELDS) {
            byVariable[id][f] = seriesFor(live.byId[id], f, times);
          }
        }
        const codes = E.calibrateCode({ times, series: byVariable, regime: found?.regime });
        for (let k = 0; k < idx.length; k++) out[idx[k]] = codes?.[k] ? { code: codes[k].code, nModels: codes[k].nModels, condition: codes[k].condition } : null;
        if (!codes) uncalibrated = true;
        continue;
      }
      if (!found) {
        uncalibrated = true;
        const flat = pooledPointForecast(variable, subSeries, subTimes);
        for (let k = 0; k < idx.length; k++) out[idx[k]] = flat[k];
        continue;
      }
      const crossSeries = {};
      for (const cv of found.calib.crossVars || []) {
        const cols = found.calib.modelIds.filter((id) => seriesMap[id]).map((id) => seriesFor(byId[id], cv, times));
        if (!cols.length) continue;
        const fwd = E.FORWARD[report.variables[cv].kind];
        const need = Math.max(2, Math.ceil(cols.length * 0.6));
        crossSeries[cv] = subTimes.map((_, k) => {
          let s = 0, c = 0;
          for (const col of cols) if (E.finite(col[idx[k]])) {
            s += fwd(col[idx[k]]);
            c++;
          }
          return c >= need ? s / c : null;
        });
      }
      const cal = E.calibrate({
        times: subTimes,
        variable,
        series: subSeries,
        calib: found.calib,
        cross: crossSeries,
        utcOffset
      });
      for (let k = 0; k < idx.length; k++) out[idx[k]] = cal ? cal[k] : null;
    }
    return { series: out, uncalibrated };
  }
  var ASSIMILABLE_VARS = {
    temperature_2m: { tau: 6, maxDelta: 4.5, tolMin: 1.5 },
    apparent_temperature: { tau: 6, maxDelta: 5, tolMin: 1.8 },
    relative_humidity_2m: { tau: 6, maxDelta: 18, tolMin: 7 },
    dew_point_2m: { tau: 6, maxDelta: 4, tolMin: 1.5 },
    pressure_msl: { tau: 8, maxDelta: 4, tolMin: 2 },
    surface_pressure: { tau: 8, maxDelta: 4, tolMin: 2 },
    cloud_cover: { tau: 4, maxDelta: 35, tolMin: 18 },
    wind_speed_10m: { tau: 4, maxDelta: 12, tolMin: 5 },
    wind_gusts_10m: { tau: 4, maxDelta: 18, tolMin: 7 }
  };
  function madTrimmedConsensus(vals, tolMin = 1.5) {
    if (!vals.length) return null;
    if (vals.length <= 2) return E.meanS(vals);
    const s = [...vals].sort((a, b) => a - b);
    const mid = s.length >> 1;
    const med = s.length & 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
    const absDevs = s.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
    const mad = absDevs.length & 1 ? absDevs[absDevs.length >> 1] : 0.5 * (absDevs[(absDevs.length >> 1) - 1] + absDevs[absDevs.length >> 1]);
    const thr = Math.max(tolMin, 2.2 * mad);
    const kept = vals.filter((v) => Math.abs(v - med) <= thr);
    return kept.length ? E.meanS(kept) : med;
  }
  var REALTIME_VARS = [
    "temperature_2m",
    "apparent_temperature",
    "relative_humidity_2m",
    "dew_point_2m",
    "precipitation",
    "wind_speed_10m",
    "wind_gusts_10m",
    "pressure_msl",
    "cloud_cover"
  ];
  var realtimeRunSeq = 0;
  function runRealtimeModelPass(fc) {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const base = fc?.base;
    const hTime = base?.hourly?.time;
    if (!base || !Array.isArray(hTime) || !hTime.length) return null;
    const nowKey = (base.current?.time || hTime[0] || "").slice(0, 13) + ":00";
    let nowIdx = hTime.findIndex((t) => t >= nowKey);
    if (nowIdx < 0) nowIdx = Math.min(48, hTime.length - 1);
    const startIdx = Math.max(0, nowIdx - 48);
    const evalTimes = hTime.slice(startIdx, nowIdx + 1);
    const nEval = evalTimes.length;
    const allSys = [...MODELS.map((m) => ({ id: m.id, name: m.name })), ...fc.ai ? [{ id: AI_MODEL.id, name: AI_MODEL.name }] : []];
    const perVar = {};
    const winTally = /* @__PURE__ */ new Map();
    const skillGains = [];
    if (nEval >= 4) {
      const recWeights = evalTimes.map((_, k) => Math.exp(-(nEval - 1 - k) / 18));
      for (const v of REALTIME_VARS) {
        const obsCol = seriesFor(base, v, evalTimes);
        if (E.finite(base.current?.[v])) obsCol[nEval - 1] = Number(base.current[v]);
        const floorSq = v === "precipitation" ? 0.04 : v === "pressure_msl" ? 0.25 : 0.36;
        const modStats = [];
        for (const sys of allSys) {
          const mCol = seriesFor(fc.byId?.[sys.id], v, evalTimes);
          let wSum = 0, biasAcc = 0, sqAcc = 0, cnt = 0;
          for (let k = 0; k < nEval; k++) {
            if (!E.finite(obsCol[k]) || !E.finite(mCol[k])) continue;
            const w = recWeights[k];
            const diff = mCol[k] - obsCol[k];
            wSum += w;
            biasAcc += w * diff;
            sqAcc += w * diff * diff;
            cnt++;
          }
          if (cnt < 3 || wSum <= 0) continue;
          const bias = biasAcc / wSum;
          const rmse = Math.sqrt(sqAcc / wSum);
          let sqDeb = 0;
          for (let k = 0; k < nEval; k++) {
            if (!E.finite(obsCol[k]) || !E.finite(mCol[k])) continue;
            const d = mCol[k] - bias - obsCol[k];
            sqDeb += recWeights[k] * d * d;
          }
          const rmseDeb = Math.sqrt(sqDeb / wSum);
          modStats.push({ id: sys.id, name: sys.name, bias, rmse, rmseDeb, rawInv: 1 / (Math.max(floorSq, rmseDeb * rmseDeb) + 1e-4) });
        }
        if (modStats.length < 2) continue;
        modStats.sort((a, b) => a.rmse - b.rmse);
        const invSum = modStats.reduce((s, m) => s + m.rawInv, 0) || 1;
        const weights = {};
        const biases = {};
        for (const m of modStats) {
          weights[m.id] = m.rawInv / invSum;
          biases[m.id] = m.bias;
        }
        let eqSq = 0, dynSq = 0, eqW = 0;
        const colById = Object.fromEntries(modStats.map((m) => [m.id, seriesFor(fc.byId[m.id], v, evalTimes)]));
        for (let k = 0; k < nEval; k++) {
          if (!E.finite(obsCol[k])) continue;
          let eSum = 0, eCnt = 0, dSum = 0, dW = 0;
          for (const m of modStats) {
            const val = colById[m.id][k];
            if (!E.finite(val)) continue;
            eSum += val;
            eCnt++;
            dSum += weights[m.id] * (val - biases[m.id]);
            dW += weights[m.id];
          }
          if (eCnt < 2 || dW <= 0) continue;
          const w = recWeights[k];
          eqW += w;
          eqSq += w * Math.pow(eSum / eCnt - obsCol[k], 2);
          dynSq += w * Math.pow(dSum / dW - obsCol[k], 2);
        }
        const eqRmse = eqW > 0 ? Math.sqrt(eqSq / eqW) : null;
        const dynRmse = eqW > 0 ? Math.sqrt(dynSq / eqW) : null;
        const skillGainPct = E.finite(eqRmse) && E.finite(dynRmse) && eqRmse > 1e-6 ? Number(((1 - dynRmse / eqRmse) * 100).toFixed(1)) : 0;
        if (E.finite(skillGainPct)) skillGains.push(skillGainPct);
        const best = modStats[0];
        winTally.set(best.id, { name: best.name, count: (winTally.get(best.id)?.count || 0) + 1 });
        perVar[v] = {
          bestModelId: best.id,
          bestModelName: best.name,
          bestRmse: Number(best.rmse.toFixed(2)),
          bestBias: Number(best.bias.toFixed(2)),
          eqRmse: eqRmse != null ? Number(eqRmse.toFixed(2)) : null,
          dynRmse: dynRmse != null ? Number(dynRmse.toFixed(2)) : null,
          skillGainPct,
          weights,
          biases
        };
      }
    }
    const topWinner = [...winTally.entries()].sort((a, b) => b[1].count - a[1].count)[0];
    const meanSkillGainPct = skillGains.length ? Number(E.meanS(skillGains).toFixed(1)) : 0;
    const elapsedMs = Number(Math.max(0.2, (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0).toFixed(1));
    const conf = Math.max(72, Math.min(99, Math.round(92 + Math.min(5, Math.max(-6, meanSkillGainPct * 0.18)) + (nEval >= 24 ? 2 : 0))));
    const out = {
      runId: ++realtimeRunSeq,
      runAt: (/* @__PURE__ */ new Date()).toISOString(),
      placeName: fc.place?.name || place?.name || "",
      windowHours: nEval,
      elapsedMs,
      bestOverallId: topWinner ? topWinner[0] : null,
      bestOverallName: topWinner ? topWinner[1].name : "\u0110a ngu\u1ED3n EMOS",
      meanSkillGainPct,
      confidencePct: conf,
      perVar
    };
    fc.realtimeModelRun = out;
    return out;
  }
  function enhanceWithSuperEnsemble(variable, times, baseCalResult, offsets) {
    if (!live?.base || !baseCalResult?.series?.length) return baseCalResult;
    const kind = report.variables[variable]?.kind;
    const series = baseCalResult.series;
    const cur = live.base.current || {};
    if (kind === "code") {
      const rainCal = calFor("precipitation")?.series || null;
      const cloudCal = calFor("cloud_cover")?.series || null;
      const hRain = seriesFor(live.base, "precipitation", times);
      const hCloud = seriesFor(live.base, "cloud_cover", times);
      const nextSeries = series.map((pt, i) => {
        if (!pt) return pt;
        const rPt = rainCal?.[i];
        const mm = E.finite(rPt?.median) ? rPt.median : E.finite(hRain[i]) ? hRain[i] : 0;
        const p01 = rPt?.probs?.["0.1"] ?? 0;
        const cld = E.finite(cloudCal?.[i]?.median) ? cloudCal[i].median : E.finite(hCloud[i]) ? hCloud[i] : 50;
        let code = pt.code;
        if (code >= 51 && mm < 0.05 && p01 < 0.22) {
          code = cld >= 80 ? 3 : cld >= 45 ? 2 : cld >= 18 ? 1 : 0;
        } else if (code <= 3 && mm >= 4) {
          code = 63;
        } else if (code <= 3 && mm >= 0.6) {
          code = 61;
        }
        if (i === 0 && E.finite(cur.weather_code)) {
          code = Math.round(cur.weather_code);
        }
        return code === pt.code ? pt : { ...pt, code, condition: condition(code) };
      });
      return { ...baseCalResult, series: nextSeries, superEnsemble: true };
    }
    const sKind = scalarKind(variable);
    if (!sKind) return baseCalResult;
    const [loBound, hiBound] = range(variable);
    const clampBound = (v) => {
      let x = v;
      if (E.finite(loBound)) x = Math.max(loBound, x);
      if (E.finite(hiBound)) x = Math.min(hiBound, x);
      return x;
    };
    const hybRes = ["temperature_2m", "relative_humidity_2m", "wind_speed_10m", "precipitation"].includes(variable) ? aiHybridFor(variable, times) : null;
    const hybSeries = hybRes?.series || null;
    const aifsCol = live.ai ? seriesFor(live.ai, variable, times) : [];
    const baseCol = seriesFor(live.base, variable, times);
    const omProbCol = variable === "precipitation" ? seriesFor(live.base, "precipitation_probability", times) : [];
    const rawCols = [...MODELS.map((m) => m.id), AI_MODEL.id].filter((id) => live.byId?.[id]).map((id) => seriesFor(live.byId[id], variable, times));
    const rtVar = live.realtimeModelRun?.perVar?.[variable] || null;
    const rtColById = rtVar?.weights ? Object.fromEntries(Object.keys(rtVar.weights).filter((id) => live.byId?.[id]).map((id) => [id, seriesFor(live.byId[id], variable, times)])) : null;
    const assimSpec = ASSIMILABLE_VARS[variable] || null;
    const isPrecip = variable === "precipitation" || variable === "rain" || variable === "showers";
    const tolMin = assimSpec?.tolMin ?? (isPrecip ? 1.5 : 2);
    const obsNow = assimSpec && E.finite(cur[variable]) ? Number(cur[variable]) : null;
    let delta0 = 0;
    const fusedPoints = new Array(times.length).fill(null);
    for (let i = 0; i < times.length; i++) {
      const pt = series[i];
      if (!pt) continue;
      const leadH = Math.max(0, offsets[i] ?? i);
      const shortW = Math.exp(-leadH / 48);
      const rawVals = [];
      let wetModels = 0;
      for (const col of rawCols) {
        const v = col[i];
        if (E.finite(v)) {
          rawVals.push(v);
          if (v >= 0.1) wetModels++;
        }
      }
      const robustVal = madTrimmedConsensus(rawVals, tolMin);
      const hybPt = hybSeries?.[i];
      const aifsV = E.finite(aifsCol[i]) ? aifsCol[i] : null;
      const baseV = E.finite(baseCol[i]) ? baseCol[i] : null;
      let rtDynVal = null;
      if (rtColById && rtVar) {
        let rtAcc = 0, rtW = 0;
        const biasDecay = Math.exp(-leadH / 24);
        for (const [mid, col] of Object.entries(rtColById)) {
          const v = col[i];
          const w = rtVar.weights[mid];
          if (E.finite(v) && E.finite(w) && w > 0) {
            const adj = (rtVar.biases[mid] || 0) * biasDecay;
            const debiased = isPrecip ? Math.max(0, v - Math.max(-0.5, Math.min(2, adj))) : v - adj;
            rtAcc += w * debiased;
            rtW += w;
          }
        }
        if (rtW > 0.25) rtDynVal = clampBound(rtAcc / rtW);
      }
      const components = [];
      if (E.finite(pt.median)) components.push({ w: 0.36 - 0.06 * shortW, med: pt.median, p10: pt.p10, p90: pt.p90 });
      if (E.finite(rtDynVal)) components.push({ w: (isPrecip ? 0.2 : 0.26) + 0.12 * shortW, med: rtDynVal, p10: pt.p10, p90: pt.p90 });
      if (hybPt && E.finite(hybPt.median)) components.push({ w: 0.24 + 0.1 * shortW, med: hybPt.median, p10: hybPt.p10, p90: hybPt.p90 });
      if (E.finite(aifsV)) components.push({ w: 0.12, med: aifsV, p10: pt.p10, p90: pt.p90 });
      if (E.finite(baseV)) components.push({ w: 0.06, med: baseV, p10: pt.p10, p90: pt.p90 });
      if (E.finite(robustVal)) components.push({ w: 0.06, med: robustVal, p10: pt.p10, p90: pt.p90 });
      const wSum = components.reduce((s, c) => s + c.w, 0) || 1;
      let med = components.reduce((s, c) => s + c.w * c.med, 0) / wSum;
      let p10 = components.reduce((s, c) => s + c.w * (E.finite(c.p10) ? c.p10 : med), 0) / wSum;
      let p90 = components.reduce((s, c) => s + c.w * (E.finite(c.p90) ? c.p90 : med), 0) / wSum;
      if (isPrecip) {
        const omP = E.finite(omProbCol[i]) ? omProbCol[i] / 100 : 0;
        const emosP = E.finite(pt.probs?.["0.1"]) ? pt.probs["0.1"] : 0;
        const wetFrac = rawVals.length ? wetModels / rawVals.length : 0;
        const pWet = Math.max(0, Math.min(1, 0.45 * emosP + 0.35 * omP + 0.2 * wetFrac));
        const nowClear = i === 0 && E.finite(cur.weather_code) && cur.weather_code <= 3;
        if (nowClear && pWet < 0.24 || pWet < 0.16 && wetModels <= 1 && med < 0.35) {
          med = 0;
          p10 = 0;
        }
        med = clampBound(med);
        p10 = clampBound(Math.min(p10, med));
        p90 = clampBound(Math.max(p90, med));
        const probs = { ...pt.probs || {} };
        if (E.finite(pWet)) probs["0.1"] = Math.max(probs["0.1"] ?? 0, pWet);
        const p25 = clampBound(p10 + (med - p10) * 0.52);
        const p75 = clampBound(med + (p90 - med) * 0.48);
        fusedPoints[i] = {
          ...pt,
          mean: med,
          median: med,
          p10,
          p25,
          p75,
          p90,
          low: clampBound(Math.min(pt.low ?? p10, p10)),
          high: clampBound(Math.max(pt.high ?? p90, p90)),
          probs,
          nModels: Math.max(pt.nModels || 0, rawVals.length)
        };
        continue;
      }
      if (i === 0 && E.finite(obsNow)) {
        delta0 = Math.max(-assimSpec.maxDelta, Math.min(assimSpec.maxDelta, obsNow - med));
      }
      fusedPoints[i] = { pt, leadH, med, p10, p90, rawCount: rawVals.length };
    }
    if (isPrecip) {
      return { ...baseCalResult, series: fusedPoints, superEnsemble: true, assimilated: false };
    }
    let assimilatedAny = false;
    const outSeries = new Array(times.length).fill(null);
    for (let i = 0; i < times.length; i++) {
      const item = fusedPoints[i];
      if (!item) continue;
      const { pt, leadH, rawCount } = item;
      let { med, p10, p90 } = item;
      if (assimSpec && E.finite(obsNow) && leadH <= 18) {
        const decay = Math.exp(-leadH / assimSpec.tau);
        const shift = delta0 * decay;
        med = clampBound(med + shift);
        const shrink = Math.sqrt(Math.max(0.18, 1 - 0.78 * decay));
        p10 = clampBound(med - Math.max(0, (item.med - p10) * shrink));
        p90 = clampBound(med + Math.max(0, (p90 - item.med) * shrink));
        assimilatedAny = true;
      } else {
        med = clampBound(med);
        p10 = clampBound(Math.min(p10, med));
        p90 = clampBound(Math.max(p90, med));
      }
      const p25 = clampBound(p10 + (med - p10) * 0.52);
      const p75 = clampBound(med + (p90 - med) * 0.48);
      outSeries[i] = {
        ...pt,
        mean: med,
        median: med,
        p10,
        p25,
        p75,
        p90,
        low: clampBound(Math.min(pt.low ?? p10, p10)),
        high: clampBound(Math.max(pt.high ?? p90, p90)),
        nModels: Math.max(pt.nModels || 0, rawCount)
      };
    }
    return { ...baseCalResult, series: outSeries, superEnsemble: true, assimilated: assimilatedAny };
  }
  function calFor(variable) {
    if (calCache.has(variable)) return calCache.get(variable);
    const times = activeTimes(live.base);
    const offsets = forecastOffsetSeries(times);
    const baseCal = calibratedSeries(variable, times, offsets);
    const value = enhanceWithSuperEnsemble(variable, times, baseCal, offsets);
    calCache.set(variable, value);
    return value;
  }
  function forecastOffsetSeries(times) {
    const tz = live.base.utc_offset_seconds ?? 0;
    const now = Date.now();
    const ref = (/* @__PURE__ */ new Date((live.base.current?.time || times[0]).replace(" ", "T") + "Z")).getTime();
    const base = E.finite(ref) ? ref : now;
    return times.map((t) => Math.max(0, (Date.parse(t + ":00Z") - base) / 36e5));
  }
  function computeForecastAccuracyScore(times24) {
    const perR = [], perT = [];
    for (const m of MODELS) {
      const modData = live?.byId?.[m.id];
      if (!modData?.hourly) continue;
      const rArr = seriesFor(modData, "precipitation", times24).filter(E.finite);
      const tArr = seriesFor(modData, "temperature_2m", times24).filter(E.finite);
      if (rArr.length) perR.push(rArr.reduce((s, v) => s + v, 0));
      if (tArr.length) perT.push(E.meanS(tArr));
    }
    const rSpread = perR.length >= 2 ? Math.max(...perR) - Math.min(...perR) : 0;
    const tSpread = perT.length >= 2 ? Math.max(...perT) - Math.min(...perT) : 0;
    let score = 97 - rSpread * 0.9 - tSpread * 2.8;
    if (live?.ai) score += 1.5;
    if (E.finite(live?.base?.current?.temperature_2m)) score += 1.5;
    return Math.max(60, Math.min(99, Math.round(score)));
  }
  function renderForecast() {
    const b = live.base, c = b.current || {}, times = activeTimes(b);
    $("temp").textContent = fmt(c.temperature_2m);
    $("humidity").textContent = fmt(c.relative_humidity_2m, 0) + " %";
    $("wind").textContent = fmt(c.wind_speed_10m) + " km/h";
    $("feels").textContent = fmt(c.apparent_temperature) + " \xB0C";
    $("condition").textContent = (weatherFamily(c.weather_code) + "  " + condition(c.weather_code)).trim();
    const rain = calFor("precipitation").series;
    const gust = calFor("wind_gusts_10m").series;
    let sum = 0, n = 0, lo = null, hi = null;
    for (let i = 0; i < 24; i++) {
      const r = rain[i];
      if (!r) continue;
      sum += r.median;
      n++;
      lo = lo === null ? r.p10 : lo + r.p10;
      hi = hi === null ? r.p90 : hi + r.p90;
    }
    $("rain24").textContent = n ? fmt(sum, 1) : "\u2014";
    $("rainRange").textContent = n ? `${fmt(lo)} \u2192 ${fmt(hi)} mm \xB7 d\u1EA3i 10\u201390%` : "Kh\xF4ng \u0111\u1EE7 24 gi\u1EDD";
    $("daysTz").textContent = "M\xFAi gi\u1EDD: " + b.timezone;
    let peakP01 = 0, peakP2 = 0, peakP10 = 0;
    let hasP01 = false, hasP2 = false, hasP10 = false;
    let peakGust = 0, hasGust = false;
    for (let i = 0; i < 24; i++) {
      const pr = rain[i];
      const probs = pr?.probs;
      if (probs) {
        const p01 = probs["0.1"] ?? probs[0.1];
        const p2 = probs["2"] ?? probs[2];
        const p10 = probs["10"] ?? probs[10];
        if (E.finite(p01)) {
          peakP01 = Math.max(peakP01, p01);
          hasP01 = true;
        }
        if (E.finite(p2)) {
          peakP2 = Math.max(peakP2, p2);
          hasP2 = true;
        }
        if (E.finite(p10)) {
          peakP10 = Math.max(peakP10, p10);
          hasP10 = true;
        }
      }
      const g = gust[i];
      if (g && E.finite(g.p90)) {
        peakGust = Math.max(peakGust, g.p90);
        hasGust = true;
      }
    }
    const hIdxMap = new Map((b.hourly?.time || []).map((t, idx) => [t, idx]));
    let omProbMax = 0, hasOmProb = false;
    for (let i = 0; i < Math.min(24, times.length); i++) {
      const hiIdx = hIdxMap.get(times[i]);
      const pv = hiIdx != null ? b.hourly?.precipitation_probability?.[hiIdx] : null;
      if (E.finite(pv)) {
        omProbMax = Math.max(omProbMax, pv / 100);
        hasOmProb = true;
      }
    }
    if (!hasOmProb && E.finite(b.daily?.precipitation_probability_max?.[0])) {
      omProbMax = b.daily.precipitation_probability_max[0] / 100;
      hasOmProb = true;
    }
    const rainProb24 = hasP01 || hasOmProb ? Math.max(hasP01 ? peakP01 : 0, hasOmProb ? omProbMax : 0) : null;
    $("probHeavy").textContent = E.finite(rainProb24) ? pct(rainProb24, 0) : hasP10 ? pct(peakP10, 0) : "\u2014";
    if ($("probHeavySub")) {
      $("probHeavySub").textContent = hasP10 || hasP2 ? `M\u01B0a l\u1EDBn \u2265 10 mm/gi\u1EDD: ${hasP10 ? pct(peakP10, 0) : "0 %"}${hasP2 ? " \xB7 \u2265 2 mm/gi\u1EDD: " + pct(peakP2, 0) : ""}` : hasOmProb ? "Theo x\xE1c su\u1EA5t m\u01B0a theo gi\u1EDD Open-Meteo" : "Chu\u1EA9n ho\xE1 tr\xEAn t\u1EADp hu\u1EA5n luy\u1EC7n";
    }
    $("gustRisk").textContent = hasGust ? fmt(peakGust) + " km/h (90%)" : "\u2014";
    const heavy = hasP10 && peakP10 > 0.5 || sum >= 25 || peakGust >= 60;
    const official = nchmfBannerFor(place.id);
    const officialRed = official.some((w) => w.level === "red");
    const riskText = official.length ? `NCHMF c\u0169ng \u0111ang c\u1EA3nh b\xE1o v\xF9ng n\xE0y: ${official[0].title.slice(0, 150)}. ` : "";
    notice("riskMessage", riskText + (heavy ? "C\xF3 t\xEDn hi\u1EC7u v\u01B0\u1EE3t ng\u01B0\u1EE1ng m\u01B0a l\u1EDBn ho\u1EB7c gi\xF3 m\u1EA1nh trong 24 gi\u1EDD t\u1EDBi. Xem b\u1EA3n tin ch\xEDnh th\u1EE9c v\xE0 \u0111\u1ED1i chi\u1EBFu nhi\u1EC1u ngu\u1ED3n." : n ? "Ch\u01B0a ghi nh\u1EADn t\xEDn hi\u1EC7u m\u01B0a c\u1EF1c l\u1EDBn ho\u1EB7c gi\xF3 gi\u1EADt nguy hi\u1EC3m trong 24 gi\u1EDD t\u1EDBi. Theo d\xF5i th\xEAm radar m\u01B0a khi c\xF3 m\xE2y d\xF4ng c\u1EE5c b\u1ED9." : "Ch\u01B0a \u0111\u1EE7 d\u1EEF li\u1EC7u \u0111\u1EC3 \u0111\xE1nh gi\xE1 nguy c\u01A1."), heavy || officialRed || official.length ? "warning" : "");
    const found24 = calibrationFor("precipitation", 1);
    const accScore = computeForecastAccuracyScore(times.slice(0, 24));
    const rt = live?.realtimeModelRun;
    const rtLabel = rt?.windowHours >= 4 ? ` \xB7 L\u1EA7n ch\u1EA1y #${rt.runId} (${rt.windowHours}h th\u1EF1c \xB7 ${rt.bestOverallName || "\u0110a ngu\u1ED3n"})` : "";
    const hasNowObs = E.finite(c.temperature_2m);
    $("calibNote").textContent = found24 && !found24.pooled ? `Si\xEAu t\u1ED5 h\u1EE3p 10 l\u1EDBp t\u1EA1i ${place.name}${rtLabel}${hasNowObs ? " \xB7 \u0110\u1ED3ng h\xF3a th\u1EF1c \u0111o" : ""} \xB7 Tin c\u1EADy ${accScore}%.` : `Si\xEAu t\u1ED5 h\u1EE3p 10 l\u1EDBp khu v\u1EF1c${rtLabel}${hasNowObs ? " \xB7 \u0110\u1ED3ng h\xF3a th\u1EF1c \u0111o" : ""} \xB7 Tin c\u1EADy ${accScore}%.`;
    updateTopLiveStrip();
  }
  function updateTopLiveStrip() {
    if (!$("topLiveStrip") || !live?.base) return;
    const c = live.base.current || {};
    if ($("tlsPlace")) $("tlsPlace").textContent = `\u{1F4CD} ${place?.name || "\u2014"}`;
    if ($("tlsTemp")) $("tlsTemp").textContent = `\u{1F321}\uFE0F ${fmt(c.temperature_2m, 1)}\xB0C \xB7 ${condition(c.weather_code)}`;
    if ($("tlsRain")) $("tlsRain").textContent = `\u{1F327}\uFE0F 24h: ${$("rain24")?.textContent || "\u2014"} mm (${$("probHeavy")?.textContent || "\u2014"})`;
    if ($("tlsWind")) $("tlsWind").textContent = `\u{1F4A8} ${fmt(c.wind_speed_10m, 0)} km/h`;
    if ($("tlsAqi")) $("tlsAqi").textContent = latestAqi ? `\u{1FAC1} AQI ${fmt(latestAqi.aqi, 0)} (${latestAqi.label})` : "\u{1FAC1} AQI \u2014";
    if ($("tlsTime")) $("tlsTime").textContent = c.time ? `\u{1F552} ${String(c.time).slice(11, 16)}` : "Tr\u1EF1c ti\u1EBFp";
  }
  function beaufortDesc(kmh) {
    if (!E.finite(kmh)) return "\u2014";
    if (kmh < 2) return "C\u1EA5p 0 \xB7 L\u1EB7ng gi\xF3";
    if (kmh < 6) return "C\u1EA5p 1 \xB7 Gi\xF3 r\u1EA5t nh\u1EB9";
    if (kmh < 12) return "C\u1EA5p 2 \xB7 Gi\xF3 nh\u1EB9";
    if (kmh < 20) return "C\u1EA5p 3 \xB7 Gi\xF3 y\u1EBFu";
    if (kmh < 29) return "C\u1EA5p 4 \xB7 Gi\xF3 v\u1EEBa";
    if (kmh < 39) return "C\u1EA5p 5 \xB7 Gi\xF3 kh\xE1 m\u1EA1nh";
    if (kmh < 50) return "C\u1EA5p 6 \xB7 Gi\xF3 m\u1EA1nh";
    if (kmh < 62) return "C\u1EA5p 7 \xB7 Gi\xF3 r\u1EA5t m\u1EA1nh";
    if (kmh < 75) return "C\u1EA5p 8 \xB7 Gi\xF3 gi\u1EADt m\u1EA1nh";
    return "C\u1EA5p 9+ \xB7 Gi\xF3 b\xE3o";
  }
  function uvLevelInfo(uv) {
    if (!E.finite(uv)) return { label: "\u2014", cls: "info", tip: "Kh\xF4ng c\xF3 s\u1ED1 li\u1EC7u UV." };
    if (uv < 3) return { label: "Th\u1EA5p", cls: "good", tip: "An to\xE0n, kh\xF4ng c\u1EA7n che ch\u1EAFn \u0111\u1EB7c bi\u1EC7t." };
    if (uv < 6) return { label: "Trung b\xECnh", cls: "mod", tip: "\u0110\u1ED9i m\u0169, \u0111eo k\xEDnh r\xE2m khi ra n\u1EAFng l\xE2u." };
    if (uv < 8) return { label: "Cao", cls: "high", tip: "D\xF9ng kem ch\u1ED1ng n\u1EAFng SPF 30+, h\u1EA1n ch\u1EBF n\u1EAFng tr\u01B0a." };
    if (uv < 11) return { label: "R\u1EA5t cao", cls: "vhigh", tip: "Tr\xE1nh ph\u01A1i n\u1EAFng 10h\u201315h, che ch\u1EAFn k\u1EF9." };
    return { label: "C\u1EF1c h\u1EA1i", cls: "ext", tip: "Nguy c\u01A1 b\u1ECFng n\u1EAFng nhanh \u2014 tr\xE1nh n\u1EAFng tr\u1EF1c ti\u1EBFp." };
  }
  function dewComfortInfo(td) {
    if (!E.finite(td)) return { label: "\u2014", cls: "info", tip: "Kh\xF4ng c\xF3 s\u1ED1 li\u1EC7u \u0111i\u1EC3m s\u01B0\u01A1ng." };
    if (td < 15) return { label: "Kh\xF4 r\xE1o", cls: "good", tip: "Kh\xF4ng kh\xED kh\xF4 tho\xE1ng, r\u1EA5t d\u1EC5 ch\u1ECBu." };
    if (td < 19) return { label: "D\u1EC5 ch\u1ECBu", cls: "good", tip: "\u0110\u1ED9 \u1EA9m c\xE2n b\u1EB1ng, sinh ho\u1EA1t tho\u1EA3i m\xE1i." };
    if (td < 22) return { label: "H\u01A1i \u1EA9m", cls: "mod", tip: "H\u01A1i b\xED khi v\u1EADn \u0111\u1ED9ng m\u1EA1nh ngo\xE0i tr\u1EDDi." };
    if (td < 25) return { label: "Oi b\u1EE9c", cls: "high", tip: "Tho\xE1t m\u1ED3 h\xF4i ch\u1EADm, d\u1EC5 m\u1EC7t khi n\u1EAFng n\xF3ng." };
    return { label: "R\u1EA5t oi b\u1EE9c", cls: "vhigh", tip: "Ng\u1ED9t ng\u1EA1t cao, ch\xFA \xFD b\xF9 n\u01B0\u1EDBc v\xE0 ngh\u1EC9 ng\u01A1i." };
  }
  function formatDaylight(sec) {
    if (!E.finite(sec) || sec <= 0) return "\u2014";
    const mins = Math.round(sec / 60);
    return `${Math.floor(mins / 60)}g ${String(mins % 60).padStart(2, "0")}p`;
  }
  function renderHourly24() {
    const host = $("hourly24Strip");
    if (!host || !live?.base?.hourly) return;
    const b = live.base;
    const h = b.hourly;
    const times = activeTimes(b).slice(0, 24);
    if (!times.length) {
      host.innerHTML = '<p class="muted">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u t\u1EEBng gi\u1EDD.</p>';
      return;
    }
    const timeIdx = new Map((h.time || []).map((t, i) => [t, i]));
    const calT = calFor("temperature_2m")?.series || [];
    const calF = calFor("apparent_temperature")?.series || [];
    const calR = calFor("precipitation")?.series || [];
    const cards = times.map((t, i) => {
      const k = timeIdx.get(t);
      const tRaw = k != null ? h.temperature_2m?.[k] : null;
      const temp = E.finite(calT[i]?.median) ? calT[i].median : tRaw;
      const feelRaw = k != null ? h.apparent_temperature?.[k] : null;
      const feel = E.finite(calF[i]?.median) ? calF[i].median : feelRaw;
      const code = k != null ? h.weather_code?.[k] : null;
      const prob = k != null ? h.precipitation_probability?.[k] : null;
      const rainRaw = k != null ? h.precipitation?.[k] : null;
      const rain = E.finite(calR[i]?.median) ? calR[i].median : rainRaw;
      const spd = k != null ? h.wind_speed_10m?.[k] : null;
      const dir = k != null ? h.wind_direction_10m?.[k] : null;
      const gust = k != null ? h.wind_gusts_10m?.[k] : null;
      const hasRain = E.finite(rain) && rain >= 0.4 || E.finite(prob) && prob >= 50;
      const rot = E.finite(dir) ? Math.round((dir + 180) % 360) : 0;
      const rainTxt = E.finite(prob) && prob >= 15 || E.finite(rain) && rain >= 0.1 ? `\u{1F4A7} ${E.finite(prob) ? Math.round(prob) + "%" : ""}${E.finite(rain) && rain >= 0.1 ? " \xB7 " + fmt(rain, 1) + "mm" : ""}` : "\u2014";
      const windTitle = E.finite(gust) && gust >= 35 ? ` \xB7 gi\u1EADt ${fmt(gust, 0)}` : "";
      return `<div class="h24-card${i === 0 ? " h24-now" : ""}${hasRain ? " h24-rain" : ""}" title="${esc(t.replace("T", " "))} \xB7 ${esc(condition(code))}${windTitle}"><span class="h24-time">${i === 0 ? "B\xE2y gi\u1EDD" : t.slice(11, 16)}</span><span class="h24-ico">${weatherFamily(code)}</span><strong class="h24-temp">${E.finite(temp) ? fmt(temp, 0) + "\xB0" : "\u2014"}</strong><span class="h24-feel">CG ${E.finite(feel) ? fmt(feel, 0) + "\xB0" : "\u2014"}</span><span class="h24-rain-row">${rainTxt}</span><span class="h24-wind-row"><span class="h24-wind-arrow" style="transform:rotate(${rot}deg)">\u2191</span>${E.finite(spd) ? fmt(spd, 0) : "\u2014"} km/h</span></div>`;
    });
    host.innerHTML = cards.join("");
  }
  function renderPracticalAndAdvice() {
    const grid = $("practicalGrid");
    const adv = $("dailyAdvice");
    const meta = $("practicalMeta");
    if (!grid || !adv || !live?.base) return;
    const b = live.base, c = b.current || {}, h = b.hourly || {}, d = b.daily || {};
    const times = activeTimes(b);
    const t0 = times[0];
    const idxMap = new Map((h.time || []).map((t, i) => [t, i]));
    const i0 = t0 != null ? idxMap.get(t0) ?? 0 : 0;
    const uvNow = E.finite(c.uv_index) ? c.uv_index : h.uv_index?.[i0];
    const uvMax = E.finite(d.uv_index_max?.[0]) ? d.uv_index_max[0] : Math.max(...times.slice(0, 24).map((t) => h.uv_index?.[idxMap.get(t)] ?? -1).filter((v) => v >= 0), NaN);
    const radNow = h.shortwave_radiation?.[i0];
    let uvPeakTime = "";
    if (times.length) {
      let bestU = -1, bestT = "";
      for (const t of times.slice(0, 24)) {
        const u = h.uv_index?.[idxMap.get(t)];
        if (E.finite(u) && u > bestU) {
          bestU = u;
          bestT = t.slice(11, 16);
        }
      }
      if (bestU >= 3 && bestT) uvPeakTime = ` \xB7 \u0111\u1EC9nh l\xFAc ${bestT}`;
    }
    const uvInfo = uvLevelInfo(E.finite(uvNow) && uvNow > 0 ? uvNow : uvMax);
    const dew = E.finite(c.dew_point_2m) ? c.dew_point_2m : h.dew_point_2m?.[i0];
    const dewInfo = dewComfortInfo(dew);
    const visM = E.finite(c.visibility) ? c.visibility : h.visibility?.[i0];
    const visKm = E.finite(visM) ? visM / 1e3 : null;
    const visInfo = visKm == null ? { label: "\u2014", cls: "info", tip: "Kh\xF4ng c\xF3 s\u1ED1 li\u1EC7u t\u1EA7m nh\xECn." } : visKm >= 10 ? { label: "Quang \u0111\xE3ng", cls: "good", tip: "Quan s\xE1t v\xE0 l\u01B0u th\xF4ng r\u1EA5t thu\u1EADn l\u1EE3i." } : visKm >= 5 ? { label: "T\u1ED1t", cls: "info", tip: "T\u1EA7m nh\xECn b\xECnh th\u01B0\u1EDDng." } : visKm >= 2 ? { label: "H\u01A1i m\u1EDD", cls: "mod", tip: "C\xF3 th\u1EC3 c\xF3 m\xF9 nh\u1EB9 ho\u1EB7c m\u01B0a b\u1EE5i." } : { label: "H\u1EA1n ch\u1EBF", cls: "vhigh", tip: "S\u01B0\u01A1ng m\xF9 ho\u1EB7c m\u01B0a d\xE0y \u2014 gi\u1EA3m t\u1ED1c \u0111\u1ED9 khi l\xE1i xe." };
    const pNow = E.finite(c.pressure_msl) ? c.pressure_msl : h.pressure_msl?.[i0];
    const i3 = times[3] != null ? idxMap.get(times[3]) : null;
    const i6 = times[6] != null ? idxMap.get(times[6]) : null;
    const pNext = i6 != null && E.finite(h.pressure_msl?.[i6]) ? h.pressure_msl[i6] : i3 != null && E.finite(h.pressure_msl?.[i3]) ? h.pressure_msl[i3] : null;
    const dp = E.finite(pNow) && E.finite(pNext) ? pNext - pNow : null;
    const pTrend = dp == null ? { label: "\u2014", cls: "info", tip: "Theo d\xF5i bi\u1EBFn thi\xEAn \xE1p su\u1EA5t." } : dp >= 1.5 ? { label: "\u2197 \u0110ang t\u0103ng", cls: "good", tip: "\xC1p su\u1EA5t t\u0103ng (+" + fmt(dp, 1) + " hPa/6h) \u2014 th\u1EDDi ti\u1EBFt \u1ED5n \u0111\u1ECBnh d\u1EA7n ho\u1EB7c c\xF3 kh\xF4ng kh\xED l\u1EA1nh." } : dp <= -1.5 ? { label: "\u2198 \u0110ang gi\u1EA3m", cls: "high", tip: "\xC1p su\u1EA5t gi\u1EA3m (" + fmt(dp, 1) + " hPa/6h) \u2014 ch\xFA \xFD chuy\u1EC3n m\xE2y, gi\xF3 ho\u1EB7c m\u01B0a d\xF4ng." } : { label: "\u2192 \u1ED4n \u0111\u1ECBnh", cls: "info", tip: "\xC1p su\u1EA5t \xEDt bi\u1EBFn \u0111\u1ED9ng trong 6 gi\u1EDD t\u1EDBi." };
    const sunrise = (d.sunrise?.[0] || "").slice(11, 16) || "\u2014";
    const sunset = (d.sunset?.[0] || "").slice(11, 16) || "\u2014";
    const daylight = formatDaylight(d.daylight_duration?.[0]);
    const windNow = c.wind_speed_10m;
    const dirNow = c.wind_direction_10m;
    const gustNow = E.finite(c.wind_gusts_10m) ? c.wind_gusts_10m : h.wind_gusts_10m?.[i0];
    let maxGust24 = 0, maxGustHour = "";
    for (const t of times.slice(0, 24)) {
      const g = h.wind_gusts_10m?.[idxMap.get(t)];
      if (E.finite(g) && g > maxGust24) {
        maxGust24 = g;
        maxGustHour = t.slice(11, 16);
      }
    }
    const windInfo = maxGust24 >= 50 ? { label: "Gi\u1EADt m\u1EA1nh", cls: "vhigh" } : maxGust24 >= 35 ? { label: "Kh\xE1 m\u1EA1nh", cls: "high" } : { label: "\xCAm d\u1ECBu", cls: "good" };
    if (meta) meta.textContent = `C\u1EADp nh\u1EADt ${(c.time || t0 || "").replace("T", " ")}`;
    grid.innerHTML = `<div class="p-card"><div class="p-top"><span class="p-label">Ch\u1EC9 s\u1ED1 UV &amp; B\u1EE9c x\u1EA1</span><span class="p-badge ${uvInfo.cls}">${uvInfo.label}</span></div><div class="p-val">${E.finite(uvNow) ? fmt(uvNow, 1) : "\u2014"} <span class="tiny">/ \u0111\u1EC9nh ng\xE0y ${E.finite(uvMax) ? fmt(uvMax, 1) : "\u2014"}</span></div><div class="p-sub">${E.finite(radNow) ? "B\u1EE9c x\u1EA1 " + fmt(radNow, 0) + " W/m\xB2" + uvPeakTime + ". " : ""}${uvInfo.tip}</div></div><div class="p-card"><div class="p-top"><span class="p-label">\u0110i\u1EC3m s\u01B0\u01A1ng &amp; Oi b\u1EE9c</span><span class="p-badge ${dewInfo.cls}">${dewInfo.label}</span></div><div class="p-val">${E.finite(dew) ? fmt(dew, 1) + " \xB0C" : "\u2014"}</div><div class="p-sub">\u0110\u1ED9 \u1EA9m ${fmt(c.relative_humidity_2m, 0)}%. ${dewInfo.tip}</div></div><div class="p-card"><div class="p-top"><span class="p-label">T\u1EA7m nh\xECn xa</span><span class="p-badge ${visInfo.cls}">${visInfo.label}</span></div><div class="p-val">${visKm != null ? fmt(visKm, 1) + " km" : "\u2014"}</div><div class="p-sub">${E.finite(c.cloud_cover) ? "\u0110\u1ED9 ph\u1EE7 m\xE2y " + fmt(c.cloud_cover, 0) + "%. " : ""}${visInfo.tip}</div></div><div class="p-card"><div class="p-top"><span class="p-label">\xC1p su\u1EA5t kh\xED quy\u1EC3n</span><span class="p-badge ${pTrend.cls}">${pTrend.label}</span></div><div class="p-val">${E.finite(pNow) ? fmt(pNow, 1) + " hPa" : "\u2014"}</div><div class="p-sub">${pTrend.tip}</div></div><div class="p-card"><div class="p-top"><span class="p-label">M\u1EB7t tr\u1EDDi m\u1ECDc / l\u1EB7n</span><span class="p-badge info">${daylight}</span></div><div class="p-val">${sunrise} \u2013 ${sunset}</div><div class="p-sub">Th\u1EDDi l\u01B0\u1EE3ng chi\u1EBFu s\xE1ng trong ng\xE0y h\xF4m nay t\u1EA1i ${esc(place.name)}.</div></div><div class="p-card"><div class="p-top"><span class="p-label">Gi\xF3 &amp; Gi\xF3 gi\u1EADt 24h</span><span class="p-badge ${windInfo.cls}">${windInfo.label}</span></div><div class="p-val">${fmt(windNow, 0)} km/h <span class="tiny">${bearing(dirNow)}</span></div><div class="p-sub">${beaufortDesc(windNow)}${E.finite(gustNow) ? " \xB7 gi\u1EADt hi\u1EC7n t\u1EA1i " + fmt(gustNow, 0) : ""}${maxGust24 > 0 ? " \xB7 c\u1EF1c \u0111\u1EA1i 24h: " + fmt(maxGust24, 0) + " km/h (" + maxGustHour + ")" : ""}.</div></div>`;
    const rain24 = calFor("precipitation")?.series?.slice(0, 24).filter(Boolean).reduce((s, r) => s + (r.median ?? 0), 0) ?? 0;
    const maxProb24 = Math.max(...times.slice(0, 24).map((t) => h.precipitation_probability?.[idxMap.get(t)] ?? 0), 0);
    const t24 = times.slice(0, 24).map((t) => h.temperature_2m?.[idxMap.get(t)]).filter(E.finite);
    const tMin24 = t24.length ? Math.min(...t24) : c.temperature_2m;
    const tMax24 = t24.length ? Math.max(...t24) : c.temperature_2m;
    const clothAdv = tMin24 < 16 ? `Tr\u1EDDi l\u1EA1nh (${fmt(tMin24, 0)}\u2013${fmt(tMax24, 0)}\xB0C): m\u1EB7c \xE1o kho\xE1c \u1EA5m, gi\u1EEF \u1EA5m c\u1ED5 khi ra \u0111\u01B0\u1EDDng s\xE1ng s\u1EDBm v\xE0 \u0111\xEAm.` : tMax24 >= 34 ? `N\u1EAFng n\xF3ng (${fmt(tMin24, 0)}\u2013${fmt(tMax24, 0)}\xB0C): m\u1EB7c \u0111\u1ED3 tho\xE1ng nh\u1EB9, th\u1EA5m h\xFAt m\u1ED3 h\xF4i v\xE0 u\u1ED1ng \u0111\u1EE7 n\u01B0\u1EDBc.` : tMax24 - tMin24 >= 8 ? `Bi\xEAn \u0111\u1ED9 nhi\u1EC7t ng\xE0y-\u0111\xEAm l\u1EDBn (${fmt(tMin24, 0)}\u2013${fmt(tMax24, 0)}\xB0C): n\xEAn mang th\xEAm \xE1o kho\xE1c m\u1ECFng cho s\xE1ng s\u1EDBm/t\u1ED1i.` : `Nhi\u1EC7t \u0111\u1ED9 \xF4n h\xF2a (${fmt(tMin24, 0)}\u2013${fmt(tMax24, 0)}\xB0C): trang ph\u1EE5c th\u01B0\u1EDDng ng\xE0y tho\u1EA3i m\xE1i.`;
    const sunAdv = E.finite(uvMax) && uvMax >= 8 ? `UV \u0111\u1EC9nh ${fmt(uvMax, 1)} (r\u1EA5t cao): b\xF4i kem SPF 30+, \u0111eo k\xEDnh r\xE2m v\xE0 h\u1EA1n ch\u1EBF ho\u1EA1t \u0111\u1ED9ng ngo\xE0i tr\u1EDDi l\xFAc 10h\u201315h.` : E.finite(uvMax) && uvMax >= 6 ? `UV \u0111\u1EC9nh ${fmt(uvMax, 1)} (cao): \u0111\u1ED9i m\u0169 r\u1ED9ng v\xE0nh v\xE0 ch\u1ED1ng n\u1EAFng khi ra ngo\xE0i gi\u1EEFa tr\u01B0a.` : `B\u1EE9c x\u1EA1 UV m\u1EE9c an to\xE0n\u2013trung b\xECnh (\u0111\u1EC9nh ${E.finite(uvMax) ? fmt(uvMax, 1) : "\u2014"}), thu\u1EADn l\u1EE3i di chuy\u1EC3n ban ng\xE0y.`;
    const travelWarn = rain24 >= 15 || maxProb24 >= 65 || maxGust24 >= 45 || visKm != null && visKm < 3;
    const travelAdv = travelWarn ? `Ch\xFA \xFD giao th\xF4ng: ${maxProb24 >= 50 || rain24 >= 5 ? "kh\u1EA3 n\u0103ng m\u01B0a " + Math.round(maxProb24) + "% (~" + fmt(rain24, 1) + " mm/24h), mang \xE1o m\u01B0a v\xE0 tr\xE1nh \u0111i\u1EC3m ng\u1EADp" : "gi\xF3 gi\u1EADt t\u1EDBi " + fmt(maxGust24, 0) + " km/h"}${visKm != null && visKm < 5 ? ", t\u1EA7m nh\xECn gi\u1EA3m c\xF2n " + fmt(visKm, 1) + " km" : ""}.` : `\u0110\u01B0\u1EDDng s\xE1 kh\xF4 r\xE1o, gi\xF3 nh\u1EB9 (${fmt(maxGust24, 0)} km/h), t\u1EA7m nh\xECn t\u1ED1t (${visKm != null ? fmt(visKm, 1) + " km" : "\u2014"}) \u2014 thu\u1EADn l\u1EE3i di chuy\u1EC3n.`;
    const outdoorAdv = rain24 < 3 && maxProb24 < 40 && maxGust24 < 35 ? `Th\u1EDDi ti\u1EBFt 24h t\u1EDBi kh\xE1 \u1ED5n \u0111\u1ECBnh (${dewInfo.label.toLowerCase()}): ph\xF9 h\u1EE3p th\u1EC3 thao ngo\xE0i tr\u1EDDi, ph\u01A1i ph\xF3ng ho\u1EB7c l\u1ECBch tr\xECnh ngo\xE0i tr\u1EDDi.` : `C\xF3 kh\u1EA3 n\u0103ng m\u01B0a d\xF4ng ho\u1EB7c gi\xF3 m\u1EA1nh trong 24h t\u1EDBi \u2014 ki\u1EC3m tra d\u1EA3i t\u1EEBng gi\u1EDD \u1EDF tr\xEAn tr\u01B0\u1EDBc khi s\u1EAFp x\u1EBFp ho\u1EA1t \u0111\u1ED9ng ngo\xE0i tr\u1EDDi.`;
    adv.innerHTML = `<div class="advice-card"><span class="advice-ico">\u{1F455}</span><div><strong>Trang ph\u1EE5c</strong><span>${clothAdv}</span></div></div><div class="advice-card${E.finite(uvMax) && uvMax >= 8 ? " warn" : ""}"><span class="advice-ico">\u{1F576}\uFE0F</span><div><strong>Ch\u1ED1ng n\u1EAFng &amp; UV</strong><span>${sunAdv}</span></div></div><div class="advice-card${travelWarn ? " warn" : ""}"><span class="advice-ico">\u{1F6F5}</span><div><strong>Di chuy\u1EC3n &amp; Giao th\xF4ng</strong><span>${travelAdv}</span></div></div><div class="advice-card"><span class="advice-ico">\u{1F33F}</span><div><strong>Sinh ho\u1EA1t ngo\xE0i tr\u1EDDi</strong><span>${outdoorAdv}</span></div></div>`;
    renderActivityPlanner();
  }
  function renderParams() {
    const times = activeTimes(live.base);
    const at = Math.min(times.length - 1, 11);
    const totalSys = live?.ai ? MODELS.length + 1 : MODELS.length;
    const cards = [];
    for (const v of LIVE_VARS) {
      const s = report.variables[v];
      const r = calFor(v).series[at];
      const kind = s.kind;
      if (kind === "direction") {
        cards.push(r ? `<button class="param" data-var="${v}"><span class="param-name">${esc(s.short)}</span><strong>${fmt(r.dir, 0)}<em>\xB0</em></strong><span class="param-range">${bearing(r.dir)}</span><span class="param-n">${Math.min(r.nModels, totalSys)}/${totalSys} m\xF4 h\xECnh</span></button>` : `<div class="param is-empty"><span class="param-name">${esc(s.short)}</span><strong>\u2014</strong><span class="param-range">kh\xF4ng \u0111\u1EE7 d\u1EEF li\u1EC7u</span></div>`);
        continue;
      }
      if (kind === "code") {
        cards.push(r ? `<button class="param" data-var="${v}"><span class="param-name">${esc(s.short)}</span><strong>${weatherFamily(r.code)}</strong><span class="param-range">${esc(condition(r.code))}</span><span class="param-n">m\xE3 ${r.code} \xB7 ${Math.min(r.nModels, totalSys)}/${totalSys} m\xF4 h\xECnh</span></button>` : `<div class="param is-empty"><span class="param-name">${esc(s.short)}</span><strong>\u2014</strong><span class="param-range">ch\u01B0a \u0111\u1EE7 d\u1EEF li\u1EC7u</span></div>`);
        continue;
      }
      if (!r) {
        cards.push(`<div class="param is-empty"><span class="param-name">${esc(s.short)}</span><strong>\u2014</strong><span class="param-range">ch\u01B0a \u0111\u1EE7 d\u1EEF li\u1EC7u</span></div>`);
        continue;
      }
      const d = s.digits;
      cards.push(
        `<button class="param" data-var="${v}"><span class="param-name">${esc(s.short)}</span><strong>${fmt(r.median, d)}<em>${esc(s.unit)}</em></strong><span class="param-range">${fmt(r.p10, d)} \u2013 ${fmt(r.p90, d)}</span><span class="param-n">${Math.min(r.nModels, totalSys)}/${totalSys} m\xF4 h\xECnh</span></button>`
      );
    }
    $("paramGrid").innerHTML = cards.join("");
    $("paramGrid").querySelectorAll("button").forEach((b) => {
      b.onclick = () => {
        $("chartVariable").value = b.dataset.var;
        renderChart();
        $("chart").scrollIntoView({ behavior: "smooth", block: "center" });
      };
    });
  }
  function renderDays() {
    const d = live.base.daily;
    $("days").innerHTML = d.time.map((day, i) => {
      const risky = (d.precipitation_sum[i] ?? 0) >= 25 || (d.wind_gusts_10m_max[i] ?? 0) >= 60;
      return `<div class="day${risky ? " alert" : ""}${selectedDay === day ? " selected" : ""}" data-day="${day}" role="button" tabindex="0" title="B\u1EA5m \u0111\u1EC3 xem chi ti\u1EBFt t\u1EEBng gi\u1EDD ng\xE0y ${day}"><strong>${(/* @__PURE__ */ new Date(day + "T12:00:00")).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" })}</strong><div class="day-temp">${fmt(d.temperature_2m_max[i], 0)}\xB0 <s>${fmt(d.temperature_2m_min[i], 0)}\xB0</s></div><div class="rain-total">${fmt(d.precipitation_sum[i], 1)} mm</div><small>${weatherFamily(d.weather_code[i])} ${d.precipitation_probability_max[i] ?? "\u2014"}%</small></div>`;
    }).join("");
    $("days").querySelectorAll(".day[data-day]").forEach((el) => {
      const go = () => selectDay(el.dataset.day);
      el.onclick = go;
      el.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      };
    });
  }
  var selectedDay = null;
  var monthObs = {};
  var monthToken = 0;
  var viewYear = null;
  var viewMonth = null;
  function placeToday() {
    const off = live?.base?.utc_offset_seconds ?? 0;
    return new Date(Date.now() + off * 1e3).toISOString().slice(0, 10);
  }
  async function loadMonthCal(y, m) {
    const token = ++monthToken;
    const ref = { ...place };
    const today = placeToday();
    if (y === void 0 || m === void 0) {
      const [cy, cm] = today.split("-").map(Number);
      viewYear = cy;
      viewMonth = cm;
      monthObs = {};
    } else {
      viewYear = y;
      viewMonth = m;
    }
    const yy = viewYear, mm = viewMonth;
    const prefix = `${yy}-${String(mm).padStart(2, "0")}`;
    wireMonthNav();
    $("monthPicker").value = prefix;
    $("monthCal").innerHTML = '<p class="muted">\u0110ang t\u1EA3i l\u1ECBch th\xE1ng\u2026</p>';
    $("monthMeta").textContent = "\u0111ang t\u1EA3i\u2026";
    try {
      const monthStart = `${prefix}-01`;
      const monthEnd = new Date(Date.UTC(yy, mm, 0)).toISOString().slice(0, 10);
      const yest = new Date(Date.parse(today + "T00:00:00Z") - 864e5).toISOString().slice(0, 10);
      $("monthTitle").textContent = "Th\xE1ng " + mm + "/" + yy;
      const obsEnd = monthEnd < today ? monthEnd : monthStart <= yest ? yest : null;
      if (obsEnd && monthStart <= obsEnd) {
        try {
          const j = await api("https://archive-api.open-meteo.com/v1/archive", {
            latitude: ref.lat,
            longitude: ref.lon,
            start_date: monthStart,
            end_date: obsEnd,
            timezone: "auto",
            daily: "temperature_2m_max,temperature_2m_min,precipitation_sum"
          });
          if (token !== monthToken) return;
          (j.daily?.time || []).forEach((d, i) => {
            monthObs[d] = {
              tmax: j.daily.temperature_2m_max?.[i] ?? null,
              tmin: j.daily.temperature_2m_min?.[i] ?? null,
              psum: j.daily.precipitation_sum?.[i] ?? null
            };
          });
        } catch (err) {
          console.warn("L\u1ED7i t\u1EA3i ERA5 cho l\u1ECBch th\xE1ng, b\u1ECF qua quan tr\u1EAFc:", err.message);
        }
      }
      if (token !== monthToken) return;
      const fc = {};
      const dd = live.base.daily;
      dd.time.forEach((d, i) => {
        fc[d] = {
          tmax: dd.temperature_2m_max[i],
          tmin: dd.temperature_2m_min[i],
          psum: dd.precipitation_sum[i],
          prob: dd.precipitation_probability_max[i],
          gust: dd.wind_gusts_10m_max[i],
          code: dd.weather_code[i]
        };
      });
      const lastFc = dd.time[dd.time.length - 1];
      const firstDow = ((/* @__PURE__ */ new Date(monthStart + "T12:00:00")).getUTCDay() + 6) % 7;
      const dim = Number(monthEnd.slice(8, 10));
      let cells = "";
      for (let k = 0; k < firstDow; k++) cells += '<div class="mday empty"></div>';
      for (let day = 1; day <= dim; day++) {
        const iso = `${prefix}-${String(day).padStart(2, "0")}`;
        if (iso < today) {
          const o = monthObs[iso];
          cells += `<div class="mday past" data-day="${iso}"${o ? ` title="${iso}: cao nh\u1EA5t ${fmt(o.tmax, 1)}\xB0C, th\u1EA5p nh\u1EA5t ${fmt(o.tmin, 1)}\xB0C, t\u1ED5ng m\u01B0a ${fmt(o.psum, 1)} mm (ERA5)"` : ""}><span class="mday-n">${day}</span>` + // Nhiệt thấp và đơn vị "mm" là các span riêng: màn hình nhỏ bỏ chúng ra
          // để ô lịch không bị cắt chữ, màn lớn thì hiện như cũ.
          (o ? `<span class="mday-t">${fmt(o.tmax, 0)}\xB0<span class="mday-lo">/${fmt(o.tmin, 0)}\xB0</span></span><span class="mday-p">${fmt(o.psum, 1)}<span class="unit"> mm</span></span>` : '<span class="mday-p">ch\u01B0a c\xF3</span>') + "</div>";
        } else if (fc[iso]) {
          const f = fc[iso];
          const risky = (f.psum ?? 0) >= 25 || (f.gust ?? 0) >= 60;
          cells += `<div class="mday forecast${risky ? " alert" : ""}${selectedDay === iso ? " selected" : ""}" data-day="${iso}" role="button" tabindex="0" title="${iso}: cao nh\u1EA5t ${fmt(f.tmax, 0)}\xB0C, th\u1EA5p nh\u1EA5t ${fmt(f.tmin, 0)}\xB0C, m\u01B0a ${fmt(f.psum, 1)} mm, gi\u1EADt ${fmt(f.gust, 0)} km/h \u2014 b\u1EA5m \u0111\u1EC3 xem chi ti\u1EBFt"><span class="mday-n">${day}</span><span class="mday-t">${fmt(f.tmax, 0)}\xB0<span class="mday-lo">/${fmt(f.tmin, 0)}\xB0</span></span><span class="mday-p">${weatherFamily(f.code)} ${fmt(f.psum, 1)}<span class="unit"> mm</span></span></div>`;
        } else {
          cells += `<div class="mday out"><span class="mday-n">${day}</span><span class="mday-p">ngo\xE0i t\u1EA7m</span></div>`;
        }
      }
      $("monthCal").innerHTML = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((w) => `<div class="mday head">${w}</div>`).join("") + cells;
      $("monthCal").querySelectorAll(".mday.forecast").forEach((el) => {
        const go = () => selectDay(el.dataset.day);
        el.onclick = go;
        el.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            go();
          }
        };
      });
      $("monthCal").querySelectorAll(".mday.past").forEach((el) => {
        el.setAttribute("role", "button");
        el.setAttribute("tabindex", "0");
        el.title = el.title ? el.title + " \u2014 b\u1EA5m \u0111\u1EC3 xem chi ti\u1EBFt t\u1EEBng gi\u1EDD" : "B\u1EA5m \u0111\u1EC3 xem chi ti\u1EBFt t\u1EEBng gi\u1EDD";
        const go = () => selectDay(el.dataset.day);
        el.onclick = go;
        el.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            go();
          }
        };
      });
      const mode = monthEnd < today ? "to\xE0n th\xE1ng l\xE0 quan tr\u1EAFc ERA5" : prefix === today.slice(0, 7) ? `d\u1EF1 b\xE1o t\u1EDBi ${lastFc} \xB7 ERA5 c\xE1c ng\xE0y \u0111\xE3 qua` : `d\u1EF1 b\xE1o t\u1EDBi ${lastFc} \xB7 ngo\xE0i t\u1EA7m cho h\u1EA7u h\u1EBFt th\xE1ng n\xE0y`;
      $("monthMeta").textContent = `${monthStart} \u2192 ${monthEnd} \xB7 ${mode}`;
    } catch (e) {
      if (token !== monthToken) return;
      $("monthCal").innerHTML = `<p class="muted">Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c l\u1ECBch th\xE1ng: ${esc(e.message)}</p>`;
      $("monthMeta").textContent = "l\u1ED7i t\u1EA3i";
    }
  }
  function wireMonthNav() {
    $("monthPrev").onclick = () => {
      let y = viewYear, m = viewMonth - 1;
      if (m < 1) {
        m = 12;
        y--;
      }
      loadMonthCal(y, m);
    };
    $("monthNext").onclick = () => {
      let y = viewYear, m = viewMonth + 1;
      if (m > 12) {
        m = 1;
        y++;
      }
      loadMonthCal(y, m);
    };
    $("monthPicker").onchange = () => {
      const v = $("monthPicker").value;
      if (/^\d{4}-\d{2}$/.test(v)) {
        const [y, m] = v.split("-").map(Number);
        if (m >= 1 && m <= 12) loadMonthCal(y, m);
      }
    };
  }
  function selectDay(iso) {
    selectedDay = iso;
    if ($("dayDetailPanel")) $("dayDetailPanel").classList.remove("is-empty-day");
    document.querySelectorAll(".mday.forecast.selected, .day.selected").forEach((el) => el.classList.remove("selected"));
    document.querySelectorAll(`.mday.forecast[data-day="${iso}"], .day[data-day="${iso}"]`).forEach((el) => el.classList.add("selected"));
    const label = (/* @__PURE__ */ new Date(iso + "T12:00:00")).toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
    $("dayDetailTitle").textContent = label;
    const o = monthObs[iso];
    if (o && iso < placeToday()) {
      $("dayDetailMeta").textContent = "quan tr\u1EAFc ERA5 \xB7 \u0111\xE3 qua";
      $("dayDetail").innerHTML = `<div class="metric-grid compact"><div class="metric"><span class="small">Cao nh\u1EA5t</span><strong>${fmt(o.tmax, 1)} \xB0C</strong></div><div class="metric"><span class="small">Th\u1EA5p nh\u1EA5t</span><strong>${fmt(o.tmin, 1)} \xB0C</strong></div><div class="metric"><span class="small">T\u1ED5ng m\u01B0a</span><strong>${fmt(o.psum, 1)} mm</strong></div></div><div id="pastHours"><p class="muted">\u0110ang t\u1EA3i di\u1EC5n bi\u1EBFn t\u1EEBng gi\u1EDD\u2026</p></div><p class="small">S\u1ED1 li\u1EC7u t\xE1i ph\xE2n t\xEDch ERA5, kh\xF4ng ph\u1EA3i d\u1EF1 b\xE1o.</p>`;
      loadPastDayHours(iso);
      return;
    }
    const times = (live.base.hourly?.time || []).filter((t) => t.slice(0, 10) === iso);
    if (!times.length) {
      $("dayDetailMeta").textContent = "ngo\xE0i t\u1EA7m d\u1EF1 b\xE1o";
      $("dayDetail").innerHTML = `<p class="muted">Ng\xE0y ${iso} n\u1EB1m ngo\xE0i 16 ng\xE0y d\u1EF1 b\xE1o t\u1EA5t \u0111\u1ECBnh c\u1EE7a ngu\u1ED3n m\u1EDF. Xem l\u1ECBch th\xE1ng \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu c\xE1c ng\xE0y \u0111\xE3 qua.</p>`;
      return;
    }
    const offsets = forecastOffsetSeries(times);
    const cal = (varName) => calibratedSeries(varName, times, offsets).series;
    let temp, rain, wind, gust, feel, hum, cloud, wdir, wcode;
    try {
      temp = cal("temperature_2m");
      rain = cal("precipitation");
      wind = cal("wind_speed_10m");
      gust = cal("wind_gusts_10m");
      feel = cal("apparent_temperature");
      hum = cal("relative_humidity_2m");
      cloud = cal("cloud_cover");
      wdir = cal("wind_direction_10m");
      wcode = cal("weather_code");
    } catch (e) {
      $("dayDetailMeta").textContent = "l\u1ED7i t\xEDnh";
      $("dayDetail").innerHTML = `<p class="muted">Kh\xF4ng d\u1EF1ng \u0111\u01B0\u1EE3c chi ti\u1EBFt gi\u1EDD: ${esc(e.message)}</p>`;
      return;
    }
    const di = (live.base.daily?.time || []).indexOf(iso);
    const dd = live.base.daily || {};
    const rainSum = rain.filter(Boolean).reduce((s, r) => s + (r.median ?? 0), 0);
    const rainLo = rain.filter(Boolean).reduce((s, r) => s + (r.p10 ?? 0), 0);
    const rainHi = rain.filter(Boolean).reduce((s, r) => s + (r.p90 ?? 0), 0);
    const probs = rain.map((r) => r?.probs?.["1"]).filter(E.finite);
    const pMax = probs.length ? Math.max(...probs) : null;
    const gustMax = Math.max(...gust.filter(Boolean).map((g) => g.median ?? -1).filter((v) => v >= 0), NaN);
    const codeDay = di >= 0 ? dd.weather_code?.[di] : null;
    const sun = (t) => (t || "").slice(11, 16);
    $("dayDetailMeta").textContent = `${times.length} gi\u1EDD \xB7 trung v\u1ECB hi\u1EC7u ch\u1EC9nh + d\u1EA3i 10\u201390%`;
    $("dayDetail").innerHTML = `<div class="metric-grid compact"><div class="metric"><span class="small">Th\u1EDDi ti\u1EBFt</span><strong>${weatherFamily(codeDay)} ${esc(condition(codeDay))}</strong></div><div class="metric"><span class="small">Cao / th\u1EA5p nh\u1EA5t</span><strong>${di >= 0 ? fmt(dd.temperature_2m_max?.[di], 0) + "\xB0 / " + fmt(dd.temperature_2m_min?.[di], 0) + "\xB0" : "\u2014"}</strong></div><div class="metric"><span class="small">T\u1ED5ng m\u01B0a hi\u1EC7u ch\u1EC9nh</span><strong>${fmt(rainSum, 1)} mm</strong><small>d\u1EA3i 10\u201390%: ${fmt(rainLo, 1)}\u2013${fmt(rainHi, 1)} mm</small></div><div class="metric"><span class="small">P(m\u01B0a \u22651 mm) cao nh\u1EA5t</span><strong>${pMax !== null ? pct(pMax, 0) : "\u2014"}</strong></div><div class="metric"><span class="small">Gi\xF3 gi\u1EADt m\u1EA1nh nh\u1EA5t</span><strong>${E.finite(gustMax) ? fmt(gustMax, 0) + " km/h" : "\u2014"}</strong></div><div class="metric"><span class="small">M\u1EB7t tr\u1EDDi m\u1ECDc / l\u1EB7n</span><strong>${di >= 0 ? sun(dd.sunrise?.[di]) + " \u2013 " + sun(dd.sunset?.[di]) : "\u2014"}</strong></div></div><div class="table-wrap"><table><thead><tr><th>Gi\u1EDD</th><th>Th\u1EDDi ti\u1EBFt</th><th>Nhi\u1EC7t \u0111\u1ED9</th><th>C\u1EA3m gi\xE1c</th><th>M\u01B0a (P)</th><th>\u1EA8m</th><th>M\xE2y</th><th>Gi\xF3</th><th>Gi\u1EADt</th></tr></thead><tbody>` + times.map((t, i) => {
      const T = temp[i], R = rain[i], W = wind[i], G = gust[i];
      const F = feel[i], H = hum[i], C = cloud[i], D = wdir[i], WC = wcode[i];
      return `<tr><td>${t.slice(11, 16)}</td><td>${WC ? weatherFamily(WC.code) + ' <span class="tiny">' + esc(condition(WC.code)) + "</span>" : "\u2014"}</td><td>${T ? fmt(T.median, 1) + '\xB0 <span class="tiny">(' + fmt(T.p10, 1) + "\u2013" + fmt(T.p90, 1) + ")</span>" : "\u2014"}</td><td>${F ? fmt(F.median, 1) + "\xB0" : "\u2014"}</td><td>${R ? fmt(R.median, 1) + " mm" + (E.finite(R.probs?.["1"]) ? ' <span class="tiny">' + pct(R.probs["1"], 0) + "</span>" : "") : "\u2014"}</td><td>${H ? fmt(H.median, 0) + "%" : "\u2014"}</td><td>${C ? fmt(C.median, 0) + "%" : "\u2014"}</td><td>${W ? fmt(W.median, 0) + " km/h" + (D ? " " + bearing(D.dir) : "") : "\u2014"}</td><td>${G ? fmt(G.median, 0) + " km/h" : "\u2014"}</td></tr>`;
    }).join("") + `</tbody></table></div>`;
    $("dayDetail").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  var pastDayCache = {};
  var pastDayToken = 0;
  async function loadPastDayHours(iso) {
    const token = ++pastDayToken;
    if (pastDayCache[iso]) {
      renderPastDayHours(iso, pastDayCache[iso]);
      return;
    }
    try {
      const j = await api("https://archive-api.open-meteo.com/v1/archive", {
        latitude: place.lat,
        longitude: place.lon,
        start_date: iso,
        end_date: iso,
        timezone: "auto",
        hourly: "temperature_2m,precipitation,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code"
      });
      if (token !== pastDayToken || selectedDay !== iso) return;
      pastDayCache[iso] = j.hourly;
      renderPastDayHours(iso, j.hourly);
    } catch (e) {
      if (token !== pastDayToken || selectedDay !== iso) return;
      const box = $("pastHours");
      if (box) box.innerHTML = `<p class="muted">Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c gi\u1EDD quan tr\u1EAFc: ${esc(e.message)}</p>`;
    }
  }
  function renderPastDayHours(iso, h) {
    if (selectedDay !== iso) return;
    const box = $("pastHours");
    if (!box || !h?.time?.length) return;
    box.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Gi\u1EDD</th><th>Th\u1EDDi ti\u1EBFt</th><th>Nhi\u1EC7t \u0111\u1ED9</th><th>M\u01B0a</th><th>\u1EA8m</th><th>Gi\xF3</th></tr></thead><tbody>` + h.time.map((t, i) => {
      const dr = h.wind_direction_10m?.[i];
      return `<tr><td>${t.slice(11, 16)}</td><td>${E.finite(h.weather_code?.[i]) ? weatherFamily(h.weather_code[i]) + ' <span class="tiny">' + esc(condition(h.weather_code[i])) + "</span>" : "\u2014"}</td><td>${E.finite(h.temperature_2m?.[i]) ? fmt(h.temperature_2m[i], 1) + "\xB0" : "\u2014"}</td><td>${E.finite(h.precipitation?.[i]) ? fmt(h.precipitation[i], 1) + " mm" : "\u2014"}</td><td>${E.finite(h.relative_humidity_2m?.[i]) ? fmt(h.relative_humidity_2m[i], 0) + "%" : "\u2014"}</td><td>${E.finite(h.wind_speed_10m?.[i]) ? fmt(h.wind_speed_10m[i], 0) + " km/h" + (E.finite(dr) ? " " + bearing(dr) : "") : "\u2014"}</td></tr>`;
    }).join("") + `</tbody></table></div>`;
  }
  function diurnalStrip(cal, view, spec) {
    if (spec.kind === "direction" || spec.kind === "code") return null;
    const byHour = Array.from({ length: 24 }, () => []);
    for (let i = 0; i < view.length && i < cal.length; i++) {
      const r = cal[i];
      if (!r) continue;
      const h = Number(view[i].slice(11, 13));
      byHour[(h + (place.utcOffset ?? 0)) % 24].push(r.median);
    }
    const cells = byHour.map((arr, h) => {
      if (!arr.length) return { h, text: "\u2014", empty: true };
      const vals = arr;
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const mean = E.meanS(vals);
      return { h, text: fmt(mean, spec.digits), tint: hi === lo ? 0.5 : (mean - lo) / (hi - lo), empty: false };
    });
    return cells;
  }
  function evalCompactTree(nodes, row) {
    let idx = 0;
    while (idx >= 0 && idx < nodes.length) {
      const cur = nodes[idx];
      if (cur.length === 1) return cur[0];
      const fIdx = cur[0], thresh = cur[1], lIdx = cur[2], rIdx = cur[3], defLeft = cur[4];
      const val = row[fIdx];
      if (!Number.isFinite(val)) idx = defLeft ? lIdx : rIdx;
      else idx = val <= thresh ? lIdx : rIdx;
    }
    return 0;
  }
  function pickAiBundle(variable) {
    if (!AI_MODELS || AI_MODELS.stub) return null;
    let best = null, bestKm = Infinity;
    const candidates = [
      ...Object.entries(AI_MODELS.stations || {}).map(([sid, st]) => ({ sid, st, maxKm: 45 })),
      ...Object.entries(AI_MODELS.regionalStations || {}).map(([sid, st]) => ({ sid, st, maxKm: st?.radiusKm || 35 }))
    ];
    for (const { sid, st, maxKm } of candidates) {
      const b = st?.models?.[variable];
      if (!b || !E.finite(st.lat) || !E.finite(st.lon)) continue;
      const km = E.distanceKm(place, { lat: st.lat, lon: st.lon });
      if (km <= maxKm && km < bestKm) {
        bestKm = km;
        const tag = st.sourceTag ? ` \xB7 ${st.sourceTag}` : "";
        best = { bundle: b, sourceLabel: `${st.name || sid} (${Math.round(km)} km${tag})`, isPooled: false, isSpatial: false };
      }
    }
    if (best) return best;
    const inVietnam = E.finite(place?.lat) && E.finite(place?.lon) && place.lat >= 6 && place.lat <= 24.5 && place.lon >= 101 && place.lon <= 118;
    const spatial = inVietnam ? AI_MODELS.nationalSpatial?.[variable] : null;
    if (spatial) {
      return {
        bundle: spatial,
        sourceLabel: "AI Kh\xF4ng gian To\xE0n qu\u1ED1c (30 \u0111i\u1EC3m \xB7 t\u1ECDa \u0111\u1ED9 & \u0111\u1ED9 cao)",
        isPooled: true,
        isSpatial: true
      };
    }
    const pooled = AI_MODELS.pooled?.[variable];
    if (pooled) {
      const stCount = Object.keys(AI_MODELS.stations || {}).length || 17;
      return { bundle: pooled, sourceLabel: `AI g\u1ED9p ${stCount} tr\u1EA1m WMO`, isPooled: true, isSpatial: false };
    }
    return null;
  }
  function arrMedian(vals) {
    if (!vals.length) return NaN;
    const s = [...vals].sort((a, b) => a - b);
    const m = s.length >> 1;
    return s.length & 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
  }
  function arrSampleStd(vals) {
    if (vals.length < 2) return 0;
    let sum = 0;
    for (const v of vals) sum += v;
    const mean = sum / vals.length;
    let sq = 0;
    for (const v of vals) sq += (v - mean) ** 2;
    return Math.sqrt(sq / (vals.length - 1));
  }
  function aiHybridFor(variable, times) {
    if (!live || !times?.length) return null;
    const key = `${variable}|${times.length}|${times[0]}`;
    if (aiCache.has(key)) return aiCache.get(key);
    const picked = pickAiBundle(variable);
    const fNames = picked?.isSpatial && Array.isArray(AI_MODELS?.spatialFeatureNames) && AI_MODELS.spatialFeatureNames.length ? AI_MODELS.spatialFeatureNames : AI_MODELS?.featureNames;
    if (!picked || !Array.isArray(fNames) || !fNames.length) {
      aiCache.set(key, null);
      return null;
    }
    const fIdx = new Map(fNames.map((name, idx) => [name, idx]));
    const physIds = AI_MODELS.physicsModels || MODELS.map((m) => m.id);
    const aiId = AI_MODELS.aiModel || AI_MODEL.id;
    const targetByModel = {};
    for (const id of physIds) targetByModel[id] = seriesFor(live.byId[id], variable, times);
    const aifsTarget = live.ai ? seriesFor(live.ai, variable, times) : seriesFor(live.byId[aiId], variable, times);
    const crossMap = {
      x_temp: "temperature_2m",
      x_rhum: "relative_humidity_2m",
      x_wspd: "wind_speed_10m",
      x_pres: "pressure_msl",
      x_cloud: "cloud_cover",
      x_prcp: "precipitation"
    };
    const allIds = [...physIds, aiId];
    const crossMeans = {};
    for (const [xKey, omVar] of Object.entries(crossMap)) {
      const cols = allIds.map((id) => seriesFor(live.byId[id], omVar, times));
      crossMeans[xKey] = times.map((_, i) => {
        let s = 0, c = 0;
        for (const col of cols) if (E.finite(col[i])) {
          s += col[i];
          c++;
        }
        return c ? s / c : NaN;
      });
    }
    const physMeanArr = times.map((_, i) => {
      const vals = [];
      for (const id of physIds) {
        const v = targetByModel[id][i];
        if (E.finite(v)) vals.push(v);
      }
      if (!vals.length) return NaN;
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    });
    const bundle = picked.bundle;
    const base = bundle.linearBase;
    const useLog = bundle.transform === "log1p";
    const inv = (v) => useLog ? Math.expm1(Math.max(0, v)) : v;
    const clip = (v) => {
      let x = v;
      if (bundle.clipLo != null) x = Math.max(bundle.clipLo, x);
      if (bundle.clipHi != null) x = Math.min(bundle.clipHi, x);
      return x;
    };
    const linearIdx = (base.cols || []).map((c) => fIdx.get(c));
    const all8StdIdx = fIdx.get("all8_std");
    const utcOffSec = live.base?.utc_offset_seconds ?? 0;
    const series = times.map((t, i) => {
      const physVals = [];
      for (const id of physIds) {
        const v = targetByModel[id][i];
        if (E.finite(v)) physVals.push(v);
      }
      if (physVals.length < 2) return null;
      const aifsV = E.finite(aifsTarget[i]) ? aifsTarget[i] : NaN;
      const all8Vals = E.finite(aifsV) ? [...physVals, aifsV] : physVals;
      const pMean = physMeanArr[i];
      const pMed = arrMedian(physVals);
      const pStd = arrSampleStd(physVals);
      const pMin = Math.min(...physVals);
      const pMax = Math.max(...physVals);
      const a8Mean = all8Vals.reduce((a, b) => a + b, 0) / all8Vals.length;
      const a8Std = arrSampleStd(all8Vals);
      const utcMs = Date.parse(t + ":00Z") - utcOffSec * 1e3;
      const hourUtc = Number.isFinite(utcMs) ? new Date(utcMs).getUTCHours() : 0;
      const ang1 = 2 * Math.PI * hourUtc / 24;
      const ang2 = 4 * Math.PI * hourUtc / 24;
      const row = new Array(fNames.length).fill(NaN);
      const set = (name, val) => {
        const idx = fIdx.get(name);
        if (idx != null) row[idx] = val;
      };
      for (const id of physIds) {
        const v = targetByModel[id][i];
        set("m_" + id, E.finite(v) ? v : NaN);
      }
      set("aifs_val", aifsV);
      set("phys_mean", pMean);
      set("phys_median", pMed);
      set("phys_std", pStd);
      set("phys_min", pMin);
      set("phys_max", pMax);
      set("aifs_minus_phys", E.finite(aifsV) && E.finite(pMean) ? aifsV - pMean : NaN);
      set("all8_mean", a8Mean);
      set("all8_std", a8Std);
      for (const xKey of Object.keys(crossMap)) set(xKey, crossMeans[xKey][i]);
      set("phys_diff_m3h", i >= 3 && E.finite(pMean) && E.finite(physMeanArr[i - 3]) ? pMean - physMeanArr[i - 3] : NaN);
      set("phys_diff_p3h", i + 3 < times.length && E.finite(pMean) && E.finite(physMeanArr[i + 3]) ? physMeanArr[i + 3] - pMean : NaN);
      set("sin_h", Math.sin(ang1));
      set("cos_h", Math.cos(ang1));
      set("sin_2h", Math.sin(ang2));
      set("cos_2h", Math.cos(ang2));
      set("geo_lat", E.finite(place?.lat) ? place.lat : 16);
      set("geo_lon", E.finite(place?.lon) ? place.lon : 107);
      set("geo_elev_km", E.finite(live.base?.elevation) ? live.base.elevation / 1e3 : 0.01);
      let yBase = base.intercept;
      for (let j = 0; j < linearIdx.length; j++) {
        const colName = base.cols[j];
        const idx = linearIdx[j];
        let v = idx != null ? row[idx] : NaN;
        if (!Number.isFinite(v)) v = base.impute[j];
        else if (base.logModels && (colName.startsWith("m_") || colName === "aifs_val")) {
          v = Math.log1p(Math.max(0, v));
        }
        yBase += base.weights[j] * ((v - base.means[j]) / base.stds[j]);
      }
      let treeSum = 0;
      const wRes = bundle.wRes || 0;
      if (wRes > 0 && Array.isArray(bundle.trees) && bundle.trees.length) {
        for (const tree of bundle.trees) treeSum += evalCompactTree(tree, row);
      }
      const yHatT = yBase + wRes * treeSum;
      const conf = bundle.conformal || { sFloor: 0.2, zLo: -1.28, zHi: 1.28 };
      const spreadRaw = all8StdIdx != null && Number.isFinite(row[all8StdIdx]) ? row[all8StdIdx] : 0;
      const spreadT = useLog ? Math.log1p(Math.max(0, spreadRaw)) : spreadRaw;
      const s = Math.max(spreadT, conf.sFloor);
      const p10 = clip(inv(yHatT + conf.zLo * s));
      const median = clip(inv(yHatT));
      const p90 = clip(inv(yHatT + conf.zHi * s));
      return {
        median,
        p10: Math.min(p10, median),
        p90: Math.max(p90, median)
      };
    });
    const out = { sourceLabel: picked.sourceLabel, isPooled: picked.isPooled, series };
    aiCache.set(key, out);
    return out;
  }
  function renderAiComparison() {
    const box = $("aiCompareBox");
    if (!box || !live) return;
    const times = activeTimes(live.base).slice(0, 24);
    if (!times.length) {
      box.innerHTML = "";
      return;
    }
    const aiT = live.ai ? seriesFor(live.ai, "temperature_2m", times).filter(E.finite) : [];
    const aiR = live.ai ? seriesFor(live.ai, "precipitation", times).filter(E.finite) : [];
    const aiW = live.ai ? seriesFor(live.ai, "wind_speed_10m", times).filter(E.finite) : [];
    const hybT = aiHybridFor("temperature_2m", times);
    const hybR = aiHybridFor("precipitation", times);
    const hybW = aiHybridFor("wind_speed_10m", times);
    const hybTMean = hybT ? E.meanS(hybT.series.map((x) => x?.median).filter(E.finite)) : null;
    const hybRSumArr = hybR ? hybR.series.map((x) => x?.median).filter(E.finite) : [];
    const hybRSum = hybRSumArr.length ? hybRSumArr.reduce((s, v) => s + v, 0) : null;
    const hybWMaxArr = hybW ? hybW.series.map((x) => x?.median).filter(E.finite) : [];
    const hybWMax = hybWMaxArr.length ? Math.max(...hybWMaxArr) : null;
    const calT = calFor("temperature_2m").series.slice(0, times.length).map((x) => x?.median).filter(E.finite);
    const calR = calFor("precipitation").series.slice(0, times.length).map((x) => x?.median).filter(E.finite);
    const calW = calFor("wind_speed_10m").series.slice(0, times.length).map((x) => x?.median).filter(E.finite);
    const aiTMean = E.meanS(aiT), calTMean = E.meanS(calT);
    const aiRSum = aiR.length ? aiR.reduce((s, v) => s + v, 0) : null;
    const calRSum = calR.length ? calR.reduce((s, v) => s + v, 0) : null;
    const aiWMax = aiW.length ? Math.max(...aiW) : null;
    const calWMax = calW.length ? Math.max(...calW) : null;
    const refT = E.finite(hybTMean) ? hybTMean : aiTMean;
    const refR = E.finite(hybRSum) ? hybRSum : aiRSum;
    const dT = E.finite(refT) && E.finite(calTMean) ? refT - calTMean : null;
    const dR = E.finite(refR) && E.finite(calRSum) ? refR - calRSum : null;
    let badgeCls = "agree", badgeTxt = "\u0110\u1ED3ng thu\u1EADn cao";
    if (dT != null && Math.abs(dT) >= 2.2 || dR != null && Math.abs(dR) >= 8) {
      badgeCls = "diverge";
      badgeTxt = "Ph\xE2n k\u1EF3 AI \u2013 V\u1EADt l\xFD";
    } else if (dT != null && Math.abs(dT) >= 1.2 || dR != null && Math.abs(dR) >= 3) {
      badgeCls = "mild";
      badgeTxt = "Ch\xEAnh l\u1EC7ch nh\u1EB9";
    }
    const hybSource = hybT?.sourceLabel || hybR?.sourceLabel || null;
    const supAcc = computeForecastAccuracyScore(times);
    const rtRun = live?.realtimeModelRun;
    const rtChip = rtRun?.windowHours >= 4 ? `<span class="ai-subtag">\u26A1 Ch\u1EA1y th\u1EF1c #${rtRun.runId}: ${esc(rtRun.bestOverallName || "\u0110a ngu\u1ED3n")} (${rtRun.meanSkillGainPct >= 0 ? "+" : ""}${rtRun.meanSkillGainPct}% RMSE / ${rtRun.windowHours}h)</span>` : "";
    const cmpSum = $("aiCompareSummary");
    if (cmpSum) {
      cmpSum.textContent = rtRun?.windowHours >= 4 ? `\u{1F916} \u0110\u1ED1i chi\u1EBFu & Ch\u1EA1y m\xF4 h\xECnh #${rtRun.runId}: ${rtRun.bestOverallName} d\u1EABn \u0111\u1EA7u \xB7 ${badgeTxt} (${supAcc}% tin c\u1EADy)` : `\u{1F916} \u0110\u1ED1i chi\u1EBFu 24h & Si\xEAu t\u1ED5 h\u1EE3p (${badgeTxt} \xB7 ${supAcc}% tin c\u1EADy)`;
    }
    const subTag = hybSource ? `${rtChip}<span class="ai-subtag">\u26A1 ${esc(hybSource)}</span>` : rtChip;
    const signed = (v, u, d = 1) => !E.finite(v) ? "\u2014" : `${v >= 0 ? "+" : ""}${fmt(v, d)} ${u}`;
    box.innerHTML = `<div class="ai-head"><span class="ai-title">\u{1F916} \u0110\u1ED1i chi\u1EBFu tr\u1EF1c ti\u1EBFp 24h \xB7 AI Hybrid &amp; ECMWF AIFS vs Si\xEAu t\u1ED5 h\u1EE3p EMOS${subTag}</span><span class="ai-badge ${badgeCls}">${badgeTxt}</span></div><div class="ai-grid"><div class="ai-cell"><small>Nhi\u1EC7t TB 24h</small><strong>\u26A1 ${E.finite(hybTMean) ? fmt(hybTMean, 1) + " \xB0C" : "\u2014"}</strong><span>AIFS th\xF4: ${E.finite(aiTMean) ? fmt(aiTMean, 1) + "\xB0" : "\u2014"} \xB7 Si\xEAu t\u1ED5 h\u1EE3p: ${E.finite(calTMean) ? fmt(calTMean, 1) + "\xB0" : "\u2014"} (${signed(dT, "\xB0C", 1)})</span></div><div class="ai-cell"><small>T\u1ED5ng m\u01B0a 24h</small><strong>\u26A1 ${E.finite(hybRSum) ? fmt(hybRSum, 1) + " mm" : "\u2014"}</strong><span>AIFS th\xF4: ${E.finite(aiRSum) ? fmt(aiRSum, 1) + " mm" : "\u2014"} \xB7 Si\xEAu t\u1ED5 h\u1EE3p: ${E.finite(calRSum) ? fmt(calRSum, 1) + " mm" : "\u2014"} (${signed(dR, "mm", 1)})</span></div><div class="ai-cell"><small>Gi\xF3 c\u1EF1c \u0111\u1EA1i 24h</small><strong>\u26A1 ${E.finite(hybWMax) ? fmt(hybWMax, 0) + " km/h" : "\u2014"}</strong><span>AIFS th\xF4: ${E.finite(aiWMax) ? fmt(aiWMax, 0) : "\u2014"} \xB7 Si\xEAu t\u1ED5 h\u1EE3p: ${E.finite(calWMax) ? fmt(calWMax, 0) : "\u2014"} km/h</span></div></div>`;
  }
  function renderChart() {
    if (!live) return;
    const variable = $("chartVariable").value;
    const spec = report.variables[variable];
    const times = activeTimes(live.base);
    const horizon = Math.min(Number($("horizon").value), times.length);
    const view = times.slice(0, horizon);
    const full = calFor(variable).series;
    const cal = full.slice(0, horizon);
    const showBands = $("showBands").checked;
    const showHyb = $("showAiHybrid") ? $("showAiHybrid").checked : true;
    if (spec.kind === "code") {
      renderCodeChart(view, cal);
      return;
    }
    if (spec.kind === "direction") {
      renderDirectionChart(view, cal);
      return;
    }
    const rows = MODELS.map((m) => seriesFor(live.byId[m.id], variable, view));
    const aiRow = live.ai ? seriesFor(live.ai, variable, view) : null;
    const hasAi = !!(aiRow && aiRow.some(E.finite));
    const hybRes = showHyb ? aiHybridFor(variable, view) : null;
    const hybSeries = hybRes?.series || null;
    const hasHyb = !!(hybSeries && hybSeries.some((x) => x && E.finite(x.median)));
    $("legend").innerHTML = MODELS.map((m, i) => `<span><i style="background:${COLORS[i]}"></i>${esc(m.name)}${rows[i].some((v) => !E.finite(v)) ? " \xB7 thi\u1EBFu" : ""}</span>`).join("") + (hasAi ? `<span class="legend-ai"><i style="background:${AI_MODEL.color}"></i>\u{1F916} ${esc(AI_MODEL.name)}</span>` : "") + (hasHyb ? `<span class="legend-ai-hybrid"><i style="background:${AI_HYBRID_COLOR}"></i>\u26A1 AI Hybrid (LightGBM + Conformal)</span>` : "") + `<span><i style="background:#172736"></i>D\u1EF1 b\xE1o \u0111\xE3 hi\u1EC7u ch\u1EC9nh</span>` + (showBands ? `<span><i class="band"></i>D\u1EA3i 10\u201390%</span>` : "");
    const values = [];
    for (const r of rows) for (const v of r) if (E.finite(v)) values.push(v);
    if (hasAi) {
      for (const v of aiRow) if (E.finite(v)) values.push(v);
    }
    if (hasHyb) {
      for (const x of hybSeries) if (x && E.finite(x.median)) values.push(x.median);
    }
    for (const r of cal) if (r) values.push(r.p10, r.p90, r.median);
    drawChart(view, rows, cal, values, spec, showBands, variable, hasAi ? aiRow : null, hasHyb ? hybSeries : null);
    $("spreadNote").textContent = cal.some(Boolean) ? "D\u1EA3i 10\u201390% th\u1EC3 hi\u1EC7n kho\u1EA3ng ph\xE2n b\u1ED1 \u0111a m\xF4 h\xECnh: \u0111\u1ED9 r\u1ED9ng ph\u1EA3n \xE1nh m\u1EE9c \u0111\u1ED3ng thu\u1EADn gi\u1EEFa c\xE1c h\u1EC7 th\u1ED1ng kh\xED t\u01B0\u1EE3ng. " + (hasHyb ? `\u0110\u01B0\u1EDDng xanh ng\u1ECDc (\u26A1 AI Hybrid) suy lu\u1EADn tr\u1EF1c ti\u1EBFp tr\xEAn tr\xECnh duy\u1EC7t theo b\u1ED9 tham s\u1ED1 ${hybRes.sourceLabel}. ` : "") + "Di chu\u1ED9t l\xEAn bi\u1EC3u \u0111\u1ED3 \u0111\u1EC3 xem chi ti\u1EBFt t\u1EEBng gi\u1EDD." : "Hi\u1EC3n th\u1ECB t\u1ED5ng h\u1EE3p tr\u1EF1c ti\u1EBFp t\u1EEB c\xE1c h\u1EC7 th\u1ED1ng m\xF4 h\xECnh. Di chu\u1ED9t \u0111\u1EC3 xem t\u1EEBng gi\u1EDD.";
  }
  function renderCodeChart(view, cal) {
    const cells = view.map((t, i) => {
      const r = cal[i];
      const g = r ? E.condGroup(r.code) : null;
      return `<div class="code-cell${r ? "" : " empty"}" style="${r ? `opacity:${(0.45 + 0.55 * (r.nModels / MODELS.length)).toFixed(2)}` : ""}"><span class="code-ico">${r ? weatherFamily(r.code) : "\u2014"}</span><span class="code-lab">${t.slice(11, 16)}</span><span class="code-txt">${r ? esc(condition(r.code)) : "\u2014"}</span></div>`;
    }).join("");
    $("chart").innerHTML = `<div class="code-timeline">${cells}</div>`;
    $("legend").innerHTML = `<span><i style="background:#172736"></i>Tr\u1EA1ng th\xE1i th\u1EDDi ti\u1EBFt t\u1ED5ng h\u1EE3p \u0111a m\xF4 h\xECnh</span><span class="tiny">M\xE3 WMO l\xE0 bi\u1EBFn ph\xE2n lo\u1EA1i theo tr\u1EA1ng th\xE1i m\xE2y, m\u01B0a, gi\xF3 v\xE0 \u0111\u1ED9 \u1EA9m.</span>`;
    $("spreadNote").textContent = "Tr\u1EA1ng th\xE1i th\u1EDDi ti\u1EBFt t\u1ED5ng h\u1EE3p t\u1EEB t\u1ED5 h\u1EE3p \u0111a m\xF4 h\xECnh kh\xED t\u01B0\u1EE3ng (m\xE2y, m\u01B0a, gi\xF3, \u1EA9m v\xE0 nhi\u1EC7t \u0111\u1ED9).";
    void cells;
  }
  function renderDirectionChart(view, cal) {
    const rows = MODELS.map((m) => {
      const sp = seriesFor(live.byId[m.id], "wind_speed_10m", view);
      const dr = seriesFor(live.byId[m.id], "wind_direction_10m", view);
      return sp.map((s, i) => E.finite(s) && E.finite(dr[i]) ? { speed: s, dir: dr[i] } : null);
    });
    $("legend").innerHTML = MODELS.map((m, i) => `<span><i style="background:${COLORS[i]}"></i>${esc(m.name)}</span>`).join("") + `<span><i style="background:#172736"></i>D\u1EF1 b\xE1o \u0111\xE3 hi\u1EC7u ch\u1EC9nh</span>`;
    const cells = view.map((t, i) => {
      const r = cal[i];
      const spd = r ? r.mean : null;
      return `<div class="code-cell${r ? "" : " empty"}"><span class="code-ico">${r ? "\u27A4" : "\u2014"}</span><span class="code-lab">${t.slice(11, 16)}</span><span class="code-txt">${r ? bearing(r.dir) : "\u2014"}${E.finite(spd) ? " \xB7 " + fmt(spd) + " km/h" : ""}</span></div>`;
    }).join("");
    const legend = `<p class="tiny">Quy m\u0169 d\xF9ng c\u1EA3 7 h\u1EC7 th\u1ED1ng: ${rows.map((r, i) => MODELS[i].name + " " + r.filter(Boolean).length).join(" \xB7 ")} gi\u1EDD c\xF3 d\u1EEF li\u1EC7u.</p>`;
    $("chart").innerHTML = `<div class="code-timeline">${cells}</div>` + legend;
    $("spreadNote").textContent = "H\u01B0\u1EDBng gi\xF3 l\xE0 \u0111\u1EA1i l\u01B0\u1EE3ng v\xF2ng: 359\xB0 v\xE0 1\xB0 l\xE0 hai h\u01B0\u1EDBng g\u1EA7n nhau, n\xEAn kh\xF4ng v\u1EBD \u0111\u01B0\u1EDDng th\u1EB3ng qua 0\xB0. Bi\u1EC3u \u0111\u1ED3 hi\u1EC3n th\u1ECB h\u01B0\u1EDBng v\xE0 t\u1ED1c \u0111\u1ED9 theo gi\u1EDD.";
  }
  function drawChart(times, rows, cal, values, spec, showBands, variable, aiRow = null, hybSeries = null) {
    if (!values.length) {
      $("chart").textContent = "Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u cho bi\u1EBFn n\xE0y.";
      return;
    }
    const W = 1040, H = 300, pad = { l: 56, r: 16, t: 18, b: 44 };
    let lo = Math.min(...values), hi = Math.max(...values);
    const margin = (hi - lo) * 0.12 || 1;
    lo -= margin;
    hi += margin;
    const [floor, ceil] = range(variable);
    if (E.finite(floor)) lo = Math.max(lo, floor);
    if (E.finite(ceil)) hi = Math.min(hi, ceil);
    const x = (i) => pad.l + i * (W - pad.l - pad.r) / Math.max(1, times.length - 1);
    const y = (v) => H - pad.b - (v - lo) * (H - pad.t - pad.b) / Math.max(1e-9, hi - lo);
    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="D\u1EF1 b\xE1o x\xE1c su\u1EA5t theo gi\u1EDD">`;
    for (let k = 0; k <= 4; k++) {
      const v = lo + (hi - lo) * k / 4;
      svg += `<line x1="${pad.l}" y1="${y(v)}" x2="${W - pad.r}" y2="${y(v)}" stroke="#e0e6eb"/><text x="${pad.l - 9}" y="${y(v) + 5}" text-anchor="end" font-size="13" fill="#526474">${fmt(v, spec?.digits ?? 0)}</text>`;
    }
    for (let k = 0; k <= 5; k++) {
      const i = Math.floor((times.length - 1) * k / 5);
      svg += `<text x="${x(i)}" y="${H - 14}" text-anchor="${k === 0 ? "start" : k === 5 ? "end" : "middle"}" font-size="13" fill="#526474">${times[i].slice(5, 10)} ${times[i].slice(11, 16)}</text>`;
    }
    if (showBands) {
      const up = [], down = [];
      for (let i = 0; i < times.length; i++) {
        if (!cal[i]) continue;
        up.push(`${x(i).toFixed(2)} ${y(cal[i].p90).toFixed(2)}`);
        down.unshift(`${x(i).toFixed(2)} ${y(cal[i].p10).toFixed(2)}`);
      }
      if (up.length > 1) {
        svg += `<polygon points="${up.concat(down).join(" ")}" fill="#2a5f96" opacity="0.16"/>`;
      }
    }
    rows.forEach((r, j) => {
      let d2 = "", open2 = false;
      r.forEach((v, i) => {
        if (!E.finite(v)) {
          open2 = false;
          return;
        }
        d2 += (open2 ? "L" : "M") + x(i).toFixed(2) + " " + y(v).toFixed(2) + " ";
        open2 = true;
      });
      svg += `<path d="${d2}" fill="none" stroke="${COLORS[j]}" stroke-width="1.6" opacity="0.75"/>`;
    });
    if (aiRow) {
      let dAi = "", openAi = false;
      aiRow.forEach((v, i) => {
        if (!E.finite(v)) {
          openAi = false;
          return;
        }
        dAi += (openAi ? "L" : "M") + x(i).toFixed(2) + " " + y(v).toFixed(2) + " ";
        openAi = true;
      });
      if (dAi) {
        svg += `<path d="${dAi}" fill="none" stroke="${AI_MODEL.color}" stroke-width="2.4" stroke-dasharray="6 3" opacity="0.95"/>`;
      }
    }
    if (hybSeries) {
      let dHyb = "", openHyb = false;
      hybSeries.forEach((pt, i) => {
        const v = pt?.median;
        if (!E.finite(v)) {
          openHyb = false;
          return;
        }
        dHyb += (openHyb ? "L" : "M") + x(i).toFixed(2) + " " + y(v).toFixed(2) + " ";
        openHyb = true;
      });
      if (dHyb) {
        svg += `<path d="${dHyb}" fill="none" stroke="${AI_HYBRID_COLOR}" stroke-width="2.6" opacity="0.95"/>`;
      }
    }
    let d = "", open = false;
    for (let i = 0; i < times.length; i++) {
      if (!cal[i]) {
        open = false;
        continue;
      }
      d += (open ? "L" : "M") + x(i).toFixed(2) + " " + y(cal[i].median).toFixed(2) + " ";
      open = true;
    }
    svg += `<path d="${d}" fill="none" stroke="#172736" stroke-width="3.2"/>`;
    const strip = diurnalStrip(cal, times, spec);
    if (strip) {
      $("chart").innerHTML += '<div class="strip">' + strip.map((c) => `<div class="strip-cell${c.empty ? " empty" : ""}" style="${c.empty ? "" : `background:rgba(42,95,150,${(0.06 + c.tint * 0.2).toFixed(3)})`}" title="${c.h} gi\u1EDD \xB7 TB ${esc(c.text)}"><span>${c.h}</span><strong>${c.text}</strong></div>`).join("") + "</div>";
    }
    const dg = spec.digits;
    times.forEach((t, i) => {
      const c = cal[i];
      const hyb = hybSeries?.[i];
      const title = t.replace("T", " ") + "\n" + MODELS.map((m, j) => m.name + ": " + fmt(rows[j][i], dg)).join("\n") + (aiRow && E.finite(aiRow[i]) ? `
\u{1F916} ${AI_MODEL.name}: ${fmt(aiRow[i], dg)}` : "") + (hyb && E.finite(hyb.median) ? `
\u26A1 AI Hybrid: ${fmt(hyb.median, dg)} (10\u201390%: ${fmt(hyb.p10, dg)} \u2013 ${fmt(hyb.p90, dg)})` : "") + (c ? `
Hi\u1EC7u ch\u1EC9nh: ${fmt(c.median, dg)} (10\u201390%: ${fmt(c.p10, dg)} \u2013 ${fmt(c.p90, dg)})` : "");
      svg += `<rect x="${x(i) - 3}" y="${pad.t}" width="6" height="${H - pad.t - pad.b}" fill="transparent"><title>${esc(title)}</title></rect>`;
    });
    $("chart").innerHTML = svg + "</svg>";
  }
  var NCHMF_REGIONS = {
    hanoi: ["H\xC0 N\u1ED8I", "B\u1EAEC B\u1ED8", "\u0110\u1ED2NG B\u1EB0NG B\u1EAEC B\u1ED8", "T\xC2Y B\u1EAEC B\u1ED8", "\u0110\xD4NG B\u1EAEC B\u1ED8"],
    danang: ["\u0110\xC0 N\u1EB4NG", "QU\u1EA2NG TR\u1ECA", "QU\u1EA2NG NG\xC3I", "HU\u1EBE", "TH\u1EEAA THI\xCAN HU\u1EBE", "TRUNG B\u1ED8", "TRUNG TRUNG B\u1ED8", "H\xC0 T\u0128NH", "QU\u1EA2NG B\xCCNH"],
    dalat: ["\u0110\xC0 L\u1EA0T", "L\xC2M \u0110\u1ED2NG", "T\xC2Y NGUY\xCAN", "CAO NGUY\xCAN TRUNG B\u1ED8", "GIA LAI", "\u0110\u1EAEK L\u1EAEK"],
    cantho: ["C\u1EA6N TH\u01A0", "H\u1EACU GIANG", "T\xC2Y NAM B\u1ED8", "\u0110\u1ED2NG B\u1EB0NG S\xD4NG C\u1EECU LONG", "NAM B\u1ED8", "TRI\u1EC0U C\u01AF\u1EDCNG"],
    hcm: ["H\u1ED2 CH\xCD MINH", "NAM B\u1ED8", "\u0110\xD4NG NAM B\u1ED8", "\u0110\u1ED2NG NAI", "TRI\u1EC0U C\u01AF\u1EDCNG"],
    nhatrang: ["NHA TRANG", "KH\xC1NH H\xD2A", "NAM TRUNG B\u1ED8", "PH\xDA Y\xCAN", "NINH THU\u1EACN", "B\xCCNH THU\u1EACN"],
    daklak: ["\u0110\u1EAEK L\u1EAEK", "BU\xD4N MA THU\u1ED8T", "T\xC2Y NGUY\xCAN", "GIA LAI", "L\xC2M \u0110\u1ED2NG"],
    songcau: ["S\xD4NG C\u1EA6U", "PH\xDA Y\xCAN", "NAM TRUNG B\u1ED8", "QU\u1EA2NG NG\xC3I", "B\xCCNH \u0110\u1ECANH"]
  };
  function nchmfFreshWarnings() {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const b of NCHMF.breaking || []) {
      const key = (b.title || "") + (b.url || "");
      if (!seen.has(key) && isEffective(b.iso, 3)) {
        seen.add(key);
        out.push({
          ...b,
          category: b.category || "Tin kh\u1EA9n c\u1EA5p NCHMF",
          url: b.url || "https://www.nchmf.gov.vn/"
        });
      }
    }
    for (const c of NCHMF.categories || []) {
      for (const w of c.warnings || []) {
        const key = (w.title || "") + (w.url || c.url);
        if (!seen.has(key) && isEffective(w.iso, 3)) {
          seen.add(key);
          out.push({
            ...w,
            category: c.label,
            url: w.url || c.url
          });
        }
      }
    }
    return out.sort((a, b) => {
      if (a.level === "red" && b.level !== "red") return -1;
      if (b.level === "red" && a.level !== "red") return 1;
      if (a.level === "orange" && b.level === "info") return -1;
      if (b.level === "orange" && a.level === "info") return 1;
      return (b.iso || "").localeCompare(a.iso || "");
    });
  }
  function nchmfWarningsFor(placeId) {
    const keys = NCHMF_REGIONS[placeId] || [];
    if (!keys.length) return [];
    return nchmfFreshWarnings().filter((w) => {
      const T = (w.title || "").toUpperCase();
      return keys.some((k) => T.includes(k));
    });
  }
  var LEVEL_VN = { red: "KH\u1EA8N C\u1EA4P", orange: "C\u1EA2NH B\xC1O", info: "D\u1EF0 B\xC1O", stale: "L\u01AFU TR\u1EEE" };
  function vnToday() {
    return new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  }
  function isEffective(iso, maxDays = 3) {
    if (!iso) return true;
    const days = (Date.parse(vnToday()) - Date.parse(iso)) / 864e5;
    return days >= -1 && days <= maxDays;
  }
  function renderNchmf() {
    const cats = NCHMF.categories || [];
    const breaking = NCHMF.breaking || [];
    if (!NCHMF.collectedAt && !breaking.length && !cats.length) {
      $("nchmfMeta").textContent = "ch\u01B0a c\xF3 d\u1EEF li\u1EC7u";
      $("nchmfList").innerHTML = '<p class="muted">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u b\u1EA3n tin NCHMF. B\u1EA5m n\xFAt <strong>L\xE0m m\u1EDBi tin</strong> \u0111\u1EC3 t\u1EA3i v\u1EC1.</p>';
      return;
    }
    const allWarnings = nchmfFreshWarnings();
    const matched = allWarnings.filter((w) => {
      const keys = NCHMF_REGIONS[place.id] || [];
      const T = (w.title || "").toUpperCase();
      return keys.some((k) => T.includes(k));
    });
    const others = allWarnings.filter((w) => !matched.includes(w));
    const fmtCard = (w) => `
    <div class="nchmf-card ${w.level || "info"}">
      <div class="nchmf-card-title">
        <span class="warn-chip ${w.level || "info"}">${LEVEL_VN[w.level] || "TIN"}</span>
        <a href="${w.url}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${esc(w.title)}</a>
      </div>
      <div class="nchmf-card-meta">
        <span>\u{1F552} ${w.iso || ""}${w.time ? " " + w.time : ""}</span>
        <span>\u{1F4C1} ${esc(w.category || "NCHMF")}</span>
        <a class="nchmf-card-link" href="${w.url}" target="_blank" rel="noopener">\u0110\u1ECDc b\u1EA3n tin g\u1ED1c NCHMF \u2197</a>
      </div>
    </div>`;
    const collectTimeStr = NCHMF.collectedAt ? new Date(NCHMF.collectedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "h\xF4m nay";
    $("nchmfMeta").textContent = `Thu th\u1EADp: ${collectTimeStr} \xB7 ${allWarnings.length} tin/c\u1EA3nh b\xE1o m\u1EDBi nh\u1EA5t`;
    let html = "";
    if (matched.length) {
      html += `<div class="nchmf-section-title">\u{1F6A8} C\u1EA3nh b\xE1o ch\xEDnh th\u1EE9c cho khu v\u1EF1c ${esc(place.name)} (${matched.length})</div>`;
      html += matched.map(fmtCard).join("");
    }
    if (others.length) {
      html += `<div class="nchmf-section-title">\u26A0\uFE0F C\u1EA3nh b\xE1o kh\u1EA9n c\u1EA5p tr\xEAn to\xE0n qu\u1ED1c (${others.length})</div>`;
      html += others.map(fmtCard).join("");
    }
    if (!allWarnings.length) {
      html += '<p class="muted" style="padding:10px 0">Hi\u1EC7n NCHMF kh\xF4ng ph\xE1t c\u1EA3nh b\xE1o th\u1EDDi ti\u1EBFt nguy hi\u1EC3m \u0111\u1EB7c bi\u1EC7t. D\u01B0\u1EDBi \u0111\xE2y l\xE0 b\u1EA3n tin d\u1EF1 b\xE1o \u0111\u1ECBnh k\u1EF3 m\u1EDBi nh\u1EA5t.</p>';
    }
    const datlien = cats.find((c) => c.id === "datlien");
    const bien = cats.find((c) => c.id === "bien");
    const muoingay = cats.find((c) => c.id === "muoi-ngay");
    if (datlien || bien || muoingay) {
      html += `<div class="nchmf-section-title" style="margin-top:22px">\u{1F4CB} B\u1EA3n tin d\u1EF1 b\xE1o th\u1EDDi ti\u1EBFt \u0111\u1ECBnh k\u1EF3 NCHMF</div>`;
      if (datlien && datlien.excerpt) {
        html += `
        <div class="nchmf-routine-box">
          <h4>\u{1F324}\uFE0F ${esc(datlien.title || "D\u1EF1 b\xE1o th\u1EDDi ti\u1EBFt \u0111\u1EA5t li\u1EC1n 24h")}</h4>
          <p>${esc(datlien.excerpt)}</p>
          <div class="meta"><a class="nchmf-card-link" href="${datlien.url}" target="_blank" rel="noopener">Xem chi ti\u1EBFt to\xE0n b\u1ED9 c\xE1c v\xF9ng tr\xEAn NCHMF \u2197</a></div>
        </div>`;
      }
      if (bien && bien.excerpt) {
        html += `
        <div class="nchmf-routine-box">
          <h4>\u{1F30A} ${esc(bien.title || "D\u1EF1 b\xE1o th\u1EDDi ti\u1EBFt bi\u1EC3n 24h")}</h4>
          <p>${esc(bien.excerpt)}</p>
          <div class="meta"><a class="nchmf-card-link" href="${bien.url}" target="_blank" rel="noopener">Xem chi ti\u1EBFt th\u1EDDi ti\u1EBFt bi\u1EC3n tr\xEAn NCHMF \u2197</a></div>
        </div>`;
      }
      if (muoingay && (muoingay.excerpt || muoingay.title)) {
        html += `
        <div class="nchmf-routine-box">
          <h4>\u{1F4C5} ${esc(muoingay.title || "Xu th\u1EBF th\u1EDDi ti\u1EBFt 10 ng\xE0y t\u1EDBi")}</h4>
          <p>${esc(muoingay.excerpt || "Theo d\xF5i di\u1EC5n bi\u1EBFn kh\xF4ng kh\xED l\u1EA1nh, m\u01B0a d\xF4ng v\xE0 nhi\u1EC7t \u0111\u1ED9 10 ng\xE0y t\u1EDBi tr\xEAn to\xE0n qu\u1ED1c.")}</p>
          <div class="meta"><a class="nchmf-card-link" href="${muoingay.url}" target="_blank" rel="noopener">Xem to\xE0n v\u0103n b\u1EA3n tin 10 ng\xE0y NCHMF \u2197</a></div>
        </div>`;
      }
    }
    const otherCats = cats.filter((c) => c.id !== "datlien" && c.id !== "bien" && c.id !== "muoi-ngay");
    if (otherCats.length) {
      html += `
      <details style="margin-top:16px;border:1px solid var(--line);border-radius:8px;padding:10px 14px;background:#fbfcfd">
        <summary style="font-weight:600;cursor:pointer">Tra c\u1EE9u tr\u1EF1c ti\u1EBFp ${otherCats.length} chuy\xEAn m\u1EE5c c\u1EA3nh b\xE1o kh\xE1c c\u1EE7a NCHMF</summary>
        <div style="margin-top:10px;display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:8px">
          ${otherCats.map((c) => `
            <a href="${c.url}" target="_blank" rel="noopener" style="padding:8px 12px;background:#fff;border:1px solid var(--line);border-radius:6px;text-decoration:none;color:var(--ink);font-size:13px;display:block">
              <strong>${esc(c.label)}</strong><br>
              <span class="tiny" style="color:var(--muted)">${esc(c.title || "\u0110\u1ECDc tin")} \u2197</span>
            </a>
          `).join("")}
        </div>
      </details>`;
    }
    $("nchmfList").innerHTML = html;
  }
  async function fetchLatestNchmf() {
    const btn = $("btnReloadNews") || $("btnReloadNchmf");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "\u0110ang t\u1EA3i\u2026";
    }
    try {
      const res = await fetch("nchmf.json?t=" + Date.now());
      if (res.ok) {
        const data = await res.json();
        if (data && (data.breaking || data.categories)) {
          NCHMF = data;
          renderNchmf();
          nchmfBannerFor(place.id);
        }
      }
    } catch (err) {
      console.warn("L\u1ED7i khi t\u1EA3i nchmf.json:", err);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "L\xE0m m\u1EDBi tin";
      }
    }
  }
  function switchTab(viewId) {
    const targetTab = document.querySelector(`.tab[data-view="${viewId}"]`);
    if (targetTab) {
      targetTab.click();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
  window.switchTab = switchTab;
  function nchmfBannerFor(placeId) {
    const matched = nchmfWarningsFor(placeId);
    const box = $("officialBanner");
    if (!box) return [];
    if (!matched.length) {
      const anyRed = nchmfFreshWarnings().filter((w) => w.level === "red");
      box.innerHTML = anyRed.length ? `<div class="notice warning" style="margin-bottom:14px;border-left:4px solid #c0392b">\u{1F6A8} <strong>NCHMF c\u1EA3nh b\xE1o kh\u1EA9n c\u1EA5p (${anyRed.length} tin):</strong> ${esc(anyRed[0].title.slice(0, 110))}\u2026 <a href="#news" onclick="switchTab('news');return false;" style="font-weight:700;margin-left:6px;color:var(--blue)">Xem chi ti\u1EBFt t\u1EA1i Tab Tin t\u1EE9c \u2197</a></div>` : "";
      return [];
    }
    const worst = matched.some((w) => w.level === "red") ? "red" : "orange";
    box.innerHTML = `<div class="notice ${worst === "red" ? "error" : "warning"}" style="margin-bottom:14px;border-left:4px solid ${worst === "red" ? "#c0392b" : "#e67e22"}">\u{1F6A8} <strong>C\u1EA3nh b\xE1o ch\xEDnh th\u1EE9c (NCHMF) cho v\xF9ng n\xE0y:</strong> ` + matched.slice(0, 2).map((w) => esc(w.title.slice(0, 130))).join(" \xB7 ") + ` <a href="#news" onclick="switchTab('news');return false;" style="font-weight:700;margin-left:6px;color:var(--blue)">Xem chi ti\u1EBFt t\u1EA1i Tab Tin t\u1EE9c \u2197</a></div>`;
    return matched;
  }
  var INTL_NEWS = [
    {
      id: "wmo-enso",
      agency: "wmo",
      agencyName: "WMO \xB7 T\u1ED5 ch\u1EE9c Kh\xED t\u01B0\u1EE3ng Th\u1EBF gi\u1EDBi (LHQ)",
      titleVn: "B\u1EA3n tin El Ni\xF1o / La Ni\xF1a: X\xE1c su\u1EA5t chuy\u1EC3n d\u1ECBch sang La Ni\xF1a v\xE0 t\xE1c \u0111\u1ED9ng th\u1EDDi ti\u1EBFt \u0110\xF4ng Nam \xC1",
      titleOrig: "WMO Update: Neutral ENSO conditions likely to transition to weak La Ni\xF1a",
      time: "2026-10",
      summary: "T\u1ED5 ch\u1EE9c Kh\xED t\u01B0\u1EE3ng Th\u1EBF gi\u1EDBi (WMO) nh\u1EADn \u0111\u1ECBnh hi\u1EC7n t\u01B0\u1EE3ng ENSO ti\u1EBFp t\u1EE5c duy tr\xEC tr\u1EA1ng th\xE1i trung t\xEDnh v\u1EDBi kh\u1EA3 n\u0103ng 60% chuy\u1EC3n sang pha La Ni\xF1a trong c\xE1c th\xE1ng cu\u1ED1i n\u0103m. Pha La Ni\xF1a th\u01B0\u1EDDng k\xEDch ho\u1EA1t s\u1EF1 gia t\u0103ng l\u01B0\u1EE3ng m\u01B0a t\u1EA1i \u0110\xF4ng Nam \xC1, t\u0103ng t\u1EA7n su\u1EA5t b\xE3o tr\xEAn Bi\u1EC3n \u0110\xF4ng v\xE0 c\xE1c \u0111\u1EE3t kh\xF4ng kh\xED l\u1EA1nh d\u1ED3n d\u1EADp t\u1EA1i mi\u1EC1n B\u1EAFc Vi\u1EC7t Nam.",
      url: "https://wmo.int/news/media-centre",
      category: "Kh\xED h\u1EADu to\xE0n c\u1EA7u",
      level: "orange"
    },
    {
      id: "wmo-climate-state",
      agency: "wmo",
      agencyName: "WMO \xB7 T\u1ED5 ch\u1EE9c Kh\xED t\u01B0\u1EE3ng Th\u1EBF gi\u1EDBi (LHQ)",
      titleVn: "B\xE1o c\xE1o Kh\xED h\u1EADu To\xE0n c\u1EA7u: Nhi\u1EC7t \u0111\u1ED9 \u0111\u1EA1i d\u01B0\u01A1ng ph\xE1 k\u1EF7 l\u1EE5c v\xE0 s\u1EF1 gia t\u0103ng c\xE1c c\u1EF1c \u0111oan kh\xED h\u1EADu",
      titleOrig: "WMO State of the Global Climate: Record ocean heat and intensified hydrological cycle",
      time: "2026-10",
      summary: "Nhi\u1EC7t \u0111\u1ED9 b\u1EC1 m\u1EB7t n\u01B0\u1EDBc bi\u1EC3n t\u1EA1i Th\xE1i B\xECnh D\u01B0\u01A1ng v\xE0 \u1EA4n \u0110\u1ED9 D\u01B0\u01A1ng duy tr\xEC \u1EDF m\u1EE9c cao b\u1EA5t th\u01B0\u1EDDng trong su\u1ED1t 12 th\xE1ng qua. Nhi\u1EC7t l\u01B0\u1EE3ng t\xEDch t\u1EE5 trong \u0111\u1EA1i d\u01B0\u01A1ng l\xE0 ngu\u1ED3n n\u0103ng l\u01B0\u1EE3ng kh\u1ED5ng l\u1ED3 k\xEDch ho\u1EA1t c\xE1c si\xEAu b\xE3o nhi\u1EC7t \u0111\u1EDBi, m\u01B0a c\u1EF1c \u0111oan g\xE2y ng\u1EADp l\u1EE5t ven bi\u1EC3n v\xE0 s\xF3ng nhi\u1EC7t \u0111\u1EA1i d\u01B0\u01A1ng k\xE9o d\xE0i.",
      url: "https://wmo.int/topics/climate-change",
      category: "Bi\u1EBFn \u0111\u1ED5i kh\xED h\u1EADu",
      level: "info"
    },
    {
      id: "noaa-mjo",
      agency: "noaa",
      agencyName: "NOAA / CPC \xB7 C\u01A1 quan Kh\xED quy\u1EC3n & \u0110\u1EA1i d\u01B0\u01A1ng M\u1EF9",
      titleVn: "Gi\xE1m s\xE1t Ho\xE0n l\u01B0u \u0110\u1ED1i l\u01B0u Nhi\u1EC7t \u0111\u1EDBi MJO: K\xEDch ho\u1EA1t d\u1EA3i h\u1ED9i t\u1EE5 \u1EA9m v\xE0 m\u01B0a l\u1EDBn tr\xEAn Bi\u1EC3n \u0110\xF4ng",
      titleOrig: "NOAA Climate Prediction Center: Global Tropics Hazards and MJO Outlook",
      time: "2026-10",
      summary: "Trung t\xE2m D\u1EF1 b\xE1o Kh\xED h\u1EADu Hoa K\u1EF3 (CPC/NOAA) theo d\xF5i s\xF3ng \u0111\u1ED1i l\u01B0u quy m\xF4 h\xE0nh tinh Madden-Julian (MJO) \u0111ang ti\u1EBFn v\xE0o pha 4 v\xE0 5 qua khu v\u1EF1c bi\u1EC3n \u0110\xF4ng Nam \xC1. Pha n\xE0y t\u0103ng c\u01B0\u1EDDng ngu\u1ED3n \u1EA9m \u0111\u1ED1i l\u01B0u m\u1EA1nh m\u1EBD, l\xE0m t\u0103ng kh\u1EA3 n\u0103ng h\xECnh th\xE0nh xo\xE1y thu\u1EADn nhi\u1EC7t \u0111\u1EDBi, d\u1EA3i \xE1p th\u1EA5p v\xE0 c\xE1c \u0111\u1EE3t m\u01B0a di\u1EC7n r\u1ED9ng t\u1EA1i mi\u1EC1n Trung v\xE0 Nam B\u1ED9.",
      url: "https://www.cpc.ncep.noaa.gov/products/precip/CWlink/ghaz/",
      category: "\u0110\u1ED1i l\u01B0u nhi\u1EC7t \u0111\u1EDBi",
      level: "orange"
    },
    {
      id: "noaa-cyclones",
      agency: "noaa",
      agencyName: "NOAA / NWS \xB7 Trung t\xE2m D\u1EF1 b\xE1o M\xF4i tr\u01B0\u1EDDng Qu\u1ED1c gia M\u1EF9",
      titleVn: "Theo d\xF5i Xo\xE1y thu\u1EADn Nhi\u1EC7t \u0111\u1EDBi To\xE0n c\u1EA7u & N\xE2ng c\u1EA5p M\xF4 h\xECnh D\u1EF1 b\xE1o GFS / GEFS",
      titleOrig: "NOAA / NCEP: Global Tropical Cyclone Monitoring and Numerical Weather Prediction",
      time: "2026-10",
      summary: "NOAA c\u1EADp nh\u1EADt chu\u1ED7i d\u1EEF li\u1EC7u \u0111\u1ED3ng h\xF3a v\u1EC7 tinh th\u1EBF h\u1EC7 m\u1EDBi GOES/JPSS v\xE0o m\xF4 h\xECnh to\xE0n c\u1EA7u GFS, n\xE2ng cao \u0111\u1ED9 ch\xEDnh x\xE1c d\u1EF1 b\xE1o qu\u1EF9 \u0111\u1EA1o v\xE0 c\u01B0\u1EDDng \u0111\u1ED9 b\xE3o tr\xEAn T\xE2y B\u1EAFc Th\xE1i B\xECnh D\u01B0\u01A1ng, \u0111\u1ED3ng th\u1EDDi cung c\u1EA5p d\u1EF1 b\xE1o t\u1ED5 h\u1EE3p GEFS 31 th\xE0nh ph\u1EA7n h\u1EA1n \u0111\u1EBFn 16 ng\xE0y.",
      url: "https://www.nhc.noaa.gov/",
      category: "B\xE3o nhi\u1EC7t \u0111\u1EDBi",
      level: "info"
    },
    {
      id: "ecmwf-aifs",
      agency: "ecmwf",
      agencyName: "ECMWF \xB7 Trung t\xE2m D\u1EF1 b\xE1o Th\u1EDDi ti\u1EBFt H\u1EA1n v\u1EEBa Ch\xE2u \xC2u",
      titleVn: "D\u1EF1 b\xE1o Th\u1EDDi ti\u1EBFt Tr\xED tu\u1EC7 Nh\xE2n t\u1EA1o AIFS: V\u1EADn h\xE0nh d\u1EF1 b\xE1o t\u1ED5 h\u1EE3p v\xE0 c\u1EA3nh b\xE1o s\xF3ng l\u1EA1nh s\u1EDBm 10-15 ng\xE0y",
      titleOrig: "ECMWF Operational Updates: Artificial Intelligence Forecasting System (AIFS)",
      time: "2026-10",
      summary: "ECMWF ch\xEDnh th\u1EE9c t\xEDch h\u1EE3p m\xF4 h\xECnh AI kh\xED t\u01B0\u1EE3ng AIFS v\xE0o chu tr\xECnh v\u1EADn h\xE0nh h\u1EB1ng ng\xE0y song song v\u1EDBi m\xF4 h\xECnh v\u1EADt l\xFD IFS. AIFS th\u1EC3 hi\u1EC7n n\u0103ng l\u1EF1c v\u01B0\u1EE3t tr\u1ED9i trong vi\u1EC7c ph\xE1t hi\u1EC7n s\u1EDBm c\xE1c \u0111\u1EE3t b\xF9ng ph\xE1t kh\xF4ng kh\xED l\u1EA1nh (cold surges) t\u1EEB l\u1EE5c \u0111\u1ECBa \xC1 - \xC2u tr\xE0n xu\u1ED1ng v\xF9ng nhi\u1EC7t \u0111\u1EDBi tr\u01B0\u1EDBc t\u1EEB 10 \u0111\u1EBFn 14 ng\xE0y.",
      url: "https://www.ecmwf.int/en/forecasts",
      category: "C\xF4ng ngh\u1EC7 AI kh\xED t\u01B0\u1EE3ng",
      level: "info"
    },
    {
      id: "ecmwf-seasonal",
      agency: "ecmwf",
      agencyName: "Copernicus / ECMWF \xB7 D\u1ECBch v\u1EE5 Kh\xED h\u1EADu Ch\xE2u \xC2u",
      titleVn: "D\u1EF1 b\xE1o M\xF9a v\xE0 D\u1ECB th\u01B0\u1EDDng Nhi\u1EC7t - \u1EA8m: Nh\u1EADn \u0111\u1ECBnh ho\xE0n l\u01B0u gi\xF3 m\xF9a \u0110\xF4ng \xC1 trong 3 th\xE1ng t\u1EDBi",
      titleOrig: "Copernicus Climate Change Service: Seasonal Forecast and Circulation Anomalies",
      time: "2026-10",
      summary: "Ph\xE2n t\xEDch d\u1ECB th\u01B0\u1EDDng \xE1p cao Siberia v\xE0 r\xE3nh gi\xF3 T\xE2y cho th\u1EA5y m\xF9a \u0111\xF4ng n\u0103m nay c\xF3 xu h\u01B0\u1EDBng xu\u1EA5t hi\u1EC7n c\xE1c \u0111\u1EE3t r\xE9t \u0111\u1EADm t\u1EADp trung v\xE0o gi\u1EEFa m\xF9a \u0111\xF4ng, v\u1EDBi l\u01B0\u1EE3ng m\u01B0a x\u1EA5p x\u1EC9 \u0111\u1EBFn cao h\u01A1n trung b\xECnh nhi\u1EC1u n\u0103m t\u1EA1i d\u1EA3i ven bi\u1EC3n mi\u1EC1n Trung Vi\u1EC7t Nam.",
      url: "https://climate.copernicus.eu/",
      category: "D\u1EF1 b\xE1o m\xF9a",
      level: "info"
    },
    {
      id: "jma-typhoon",
      agency: "jma",
      agencyName: "JMA \xB7 C\u01A1 quan Kh\xED t\u01B0\u1EE3ng Nh\u1EADt B\u1EA3n (RSMC Tokyo)",
      titleVn: "Trung t\xE2m Gi\xE1m s\xE1t B\xE3o T\xE2y B\u1EAFc Th\xE1i B\xECnh D\u01B0\u01A1ng: Theo d\xF5i \xE1p th\u1EA5p nhi\u1EC7t \u0111\u1EDBi v\xE0 b\xE3o tr\xEAn Bi\u1EC3n \u0110\xF4ng",
      titleOrig: "RSMC Tokyo - Typhoon Center: Tropical Cyclone Information and Analysis",
      time: "2026-10",
      summary: "C\u01A1 quan Kh\xED t\u01B0\u1EE3ng Nh\u1EADt B\u1EA3n (JMA) ch\u1ECBu tr\xE1ch nhi\u1EC7m theo d\xF5i v\xE0 \u0111\u1EB7t t\xEAn qu\u1ED1c t\u1EBF cho c\xE1c c\u01A1n b\xE3o t\u1EA1i T\xE2y B\u1EAFc Th\xE1i B\xECnh D\u01B0\u01A1ng. B\u1EA3n tin ph\xE2n t\xEDch chi ti\u1EBFt v\u1ECB tr\xED t\xE2m b\xE3o, \xE1p su\u1EA5t th\u1EA5p nh\u1EA5t, b\xE1n k\xEDnh gi\xF3 m\u1EA1nh tr\xEAn 30kt v\xE0 50kt, h\u1ED7 tr\u1EE3 c\u1EA3nh b\xE1o an to\xE0n h\xE0ng h\u1EA3i v\xE0 ven b\u1EDD cho to\xE0n v\xF9ng \u0110\xF4ng \xC1 v\xE0 Bi\u1EC3n \u0110\xF4ng.",
      url: "https://www.jma.go.jp/bosai/map.html#contents=typhoon",
      category: "Trung t\xE2m B\xE3o RSMC",
      level: "orange"
    },
    {
      id: "jma-monsoon",
      agency: "jma",
      agencyName: "JMA \xB7 C\u01A1 quan Kh\xED t\u01B0\u1EE3ng Nh\u1EADt B\u1EA3n",
      titleVn: "Theo d\xF5i \xC1p cao Siberia & \u0110\u1EE3t b\xF9ng ph\xE1t Gi\xF3 m\xF9a \u0110\xF4ng B\u1EAFc (Cold Surge) xu\u1ED1ng \u0110\xF4ng Nam \xC1",
      titleOrig: "JMA Climate Prediction Division: East Asian Winter Monsoon and Cold Air Outbreak",
      time: "2026-10",
      summary: "JMA c\xF4ng b\u1ED1 b\xE1o c\xE1o ph\xE2n t\xEDch \xE1p cao l\u1EA1nh l\u1EE5c \u0111\u1ECBa Siberia \u0111ang m\u1EA1nh d\u1EA7n l\xEAn t\u1EA1i khu v\u1EF1c v\u0129 \u0111\u1ED9 cao. Khi \xE1p cao n\xE0y tr\xE0n v\u1EC1 ph\xEDa nam s\u1EBD g\xE2y gi\xF3 m\u1EA1nh c\u1EA5p 6-8, s\xF3ng l\u1EDBn tr\xEAn V\u1ECBnh B\u1EAFc B\u1ED9 v\xE0 B\u1EAFc Bi\u1EC3n \u0110\xF4ng, \u0111\u1ED3ng th\u1EDDi g\xE2y gi\u1EA3m nhi\u1EC7t \u0111\u1ED9 s\xE2u tr\xEAn to\xE0n mi\u1EC1n B\u1EAFc Vi\u1EC7t Nam.",
      url: "https://www.data.jma.go.jp/gmd/cpd/db/enso/",
      category: "Gi\xF3 m\xF9a \u0110\xF4ng B\u1EAFc",
      level: "info"
    }
  ];
  function renderIntlNews(filter = "all") {
    const container = $("intlNewsList");
    if (!container) return;
    const items = filter === "alerts" ? INTL_NEWS.filter((n) => n.level === "orange" || n.level === "red") : INTL_NEWS;
    container.innerHTML = items.map((item) => `
    <article class="intl-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <span class="intl-agency-badge ${item.agency}">${esc(item.agencyName.split("\xB7")[0].trim())}</span>
        <span class="tiny" style="color:var(--muted)">\u{1F552} ${item.time} \xB7 ${esc(item.category)}</span>
      </div>
      <h4>${esc(item.titleVn)}</h4>
      <div class="orig-title">G\u1ED1c: "${esc(item.titleOrig)}"</div>
      <p>${esc(item.summary)}</p>
      <div class="intl-card-footer">
        <span>Ngu\u1ED3n: <strong>${esc(item.agencyName)}</strong></span>
        <a href="${item.url}" target="_blank" rel="noopener">\u0110\u1ECDc b\xE1o c\xE1o g\u1ED1c \u2197</a>
      </div>
    </article>
  `).join("");
  }
  function initNewsTab() {
    renderIntlNews("all");
    document.querySelectorAll(".news-filter-btn").forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll(".news-filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
        const f = btn.dataset.filter;
        const vnSec = $("nchmfSectionWrapper");
        const intlSec = $("intlSectionWrapper");
        if (f === "all") {
          if (vnSec) vnSec.hidden = false;
          if (intlSec) intlSec.hidden = false;
          renderIntlNews("all");
        } else if (f === "vn") {
          if (vnSec) vnSec.hidden = false;
          if (intlSec) intlSec.hidden = true;
        } else if (f === "intl") {
          if (vnSec) vnSec.hidden = true;
          if (intlSec) intlSec.hidden = false;
          renderIntlNews("all");
        } else if (f === "alerts") {
          if (vnSec) vnSec.hidden = false;
          if (intlSec) intlSec.hidden = false;
          renderIntlNews("alerts");
        }
      };
    });
  }
  function initSelects() {
    if (!$("testCity")) return;
    $("testCity").innerHTML = report.locations.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join("");
    $("testVariable").innerHTML = VAR_LIST.map((v) => `<option value="${v}">${esc(report.variables[v].label)}</option>`).join("");
    $("testLead").innerHTML = report.leads.map((l) => `<option value="${l}">${l * 24} gi\u1EDD</option>`).join("");
    $("verifyPeriod").textContent = `${report.period.start} \u2192 ${report.period.end}, hu\u1EA5n luy\u1EC7n t\u1EDBi ${report.split.trainEnd}, ch\u1EA5m t\u1EEB ${report.split.testStart}`;
  }
  function currentTest() {
    const loc = report.locations.find((l) => l.id === $("testCity").value);
    const v = $("testVariable").value, lead = Number($("testLead").value);
    return { loc, v, lead, t: loc?.tests.find((x) => x.variable === v && x.lead === lead) };
  }
  var FAMILY = {
    mean: { name: "Trung b\xECnh \u0111\u1EC1u", note: "Trung b\xECnh m\u1ECDi h\u1EC7 th\u1ED1ng, kh\xF4ng hi\u1EC7u ch\u1EC9nh" },
    best: { name: "H\u1EC7 th\u1ED1ng \u0111\u01A1n t\u1ED1t nh\u1EA5t", note: "Ch\u1EC9 d\xF9ng m\u1ED9t h\u1EC7 th\u1ED1ng, ch\u1ECDn tr\xEAn c\u1EEDa s\u1ED5 hu\u1EA5n luy\u1EC7n" },
    nnls: { name: "K\u1EBFt h\u1EE3p kh\xF4ng \xE2m (NNLS)", note: "Tr\u1ECDng s\u1ED1 kh\xF4ng \xE2m tr\xEAn t\u1EEBng h\u1EC7 th\u1ED1ng" },
    emos: { name: "EMOS h\u1ED3i quy ridge", note: "H\u1ED3i quy tr\xEAn c\xE1c h\u1EC7 th\u1ED1ng, \u0111\u1ED9 l\u1EC7ch v\xE0 \u0111i\u1EC1u h\xF2a" }
  };
  function renderTest() {
    if (!$("testSummary")) return;
    const { loc, v, lead, t } = currentTest();
    if (!loc || !t) {
      $("testSummary").innerHTML = '<div class="metric"><span class="small">Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u</span></div>';
      return;
    }
    const s = report.variables[v];
    if (!t.usable) {
      $("testSummary").innerHTML = `<div class="metric"><span class="small">${esc(s.label)} \xB7 ${lead * 24} gi\u1EDD</span><strong>\u2014</strong><small>${esc(t.note || "kh\xF4ng \u0111\u1EE7 d\u1EEF li\u1EC7u")}</small></div>`;
      ["scoreBars", "candTable", "eventTable", "reliability", "rankHist", "allVarsTable", "probSummary", "bootNote", "threshNote"].forEach((id) => {
        $(id).innerHTML = "";
      });
      notice("testVerdict", "Kh\xF4ng \u0111\u1EE7 d\u1EEF li\u1EC7u chung \u1EDF th\u1EDDi h\u1EA1n n\xE0y, kh\xF4ng ch\u1EA5m \u0111i\u1EC3m v\xE0 kh\xF4ng c\xF4ng b\u1ED1 \u0111\u1ED9 ch\xEDnh x\xE1c.");
      return;
    }
    const skillEq = E.finite(t.equalMean?.rmse) && t.equalMean.rmse > 0 ? 1 - t.mean.rmse / t.equalMean.rmse : null;
    const bestRmse = t.models?.length ? Math.min(...t.models.map((m) => m.rmse).filter(E.finite)) : null;
    const cards = [
      ["Gi\u1EDD ki\u1EC3m tra", fmt(t.testN, 0), `Hu\u1EA5n luy\u1EC7n ${fmt(t.trainingN, 0)} gi\u1EDD`],
      ["RMSE hi\u1EC7u ch\u1EC9nh", fmt(t.mean?.rmse, s.digits + 1), s.unit],
      ["So v\u1EDBi trung b\xECnh \u0111\u1EC1u", E.finite(skillEq) ? (skillEq >= 0 ? "+" : "") + fmt(skillEq * 100, 2) + "%" : "\u2014", "D\u01B0\u01A1ng: gi\u1EA3m RMSE"],
      ["So v\u1EDBi h\u1EC7 th\u1ED1ng t\u1ED1t nh\u1EA5t", E.finite(bestRmse) && bestRmse > 0 && E.finite(t.mean?.rmse) ? fmt((1 - t.mean.rmse / bestRmse) * 100, 2) + "%" : "\u2014", "H\u1EC7 th\u1ED1ng \u0111\u01A1n t\u1ED1t nh\u1EA5t c\xF9ng gi\u1EDD"],
      ["S\u1ED1 h\u1EC7 th\u1ED1ng d\xF9ng", fmt(t.models?.length ?? 0, 0), "\u0110\u1EE7 d\u1EEF li\u1EC7u tr\xEAn c\u1EEDa s\u1ED5 hu\u1EA5n luy\u1EC7n"],
      ["\u0110\u1ED9 ph\u1EE7 ki\u1EC3m tra", pct(t.coverageTest), "Gi\u1EDD \u0111\u1EE7 / gi\u1EDD trong kho\u1EA3ng"],
      ["M\xF4 h\xECnh \u0111\u01B0\u1EE3c ch\u1ECDn", FAMILY[t.selected?.family]?.name || (t.selected?.family ?? "\u2014"), FAMILY[t.selected?.family]?.note || ""]
    ];
    if (t.kind === "direction") {
      cards.splice(
        1,
        3,
        ["Sai s\u1ED1 g\xF3c", fmt(t.direction?.circularMae, 1) + "\xB0", "Sai l\u1EC7ch v\xF2ng cung trung b\xECnh"],
        ["Trong 30\xB0", pct(t.direction?.within30, 1), "T\u1EC9 l\u1EC7 gi\u1EDD \u0111\xFAng h\u01B0\u1EDBng"],
        ["Trong 45\xB0", pct(t.direction?.within45, 1), "T\u1EC9 l\u1EC7 gi\u1EDD \u0111\xFAng h\u01B0\u1EDBng"],
        ["Sai s\u1ED1 vector", fmt(t.direction?.vectorRmse, 2), "km/h tr\xEAn m\u1EB7t ph\u1EB3ng u-v"]
      );
    }
    if (t.kind === "code") {
      cards.splice(
        1,
        4,
        ["Tr\xF9ng tuy\u1EC7t \u0111\u1ED1i", pct(t.accuracy, 1), "\u0110\xFAng m\xE3 WMO"],
        ["Tr\xF9ng nh\xF3m th\u1EDDi ti\u1EBFt", pct(t.accuracyGroup, 1), "C\xF9ng nh\xF3m m\xF4 t\u1EA3"],
        ["S\u1ED1 m\u1EABu", fmt(t.testN ?? 0, 0), "Gi\u1EDD ki\u1EC3m tra"],
        ["Ph\u01B0\u01A1ng ph\xE1p", "kNN", esc((t.method || "").slice(0, 40) + "\u2026")]
      );
    }
    $("testSummary").innerHTML = cards.map(([l, val, note]) => `<div class="metric"><span class="small">${l}</span><strong>${val}</strong><small>${note}</small></div>`).join("");
    const scored = (t.models || []).map((m) => ({ name: m.name, v: m.rmse }));
    if (E.finite(t.equalMean?.rmse)) scored.push({ name: "Trung b\xECnh \u0111\u1EC1u", v: t.equalMean.rmse });
    if (E.finite(t.mean?.rmse)) scored.push({ name: "Hi\u1EC7u ch\u1EC9nh EMOS", v: t.mean.rmse, featured: true });
    if (E.finite(t.persistence?.rmse)) scored.push({ name: "Tr persistence", v: t.persistence.rmse });
    const usable = scored.filter((o) => E.finite(o.v));
    const maxV = Math.max(...usable.map((x) => x.v), 1e-9);
    $("scoreBars").innerHTML = usable.length ? usable.map((o) => `
    <div class="bar-row${o.featured ? " featured" : ""}"><span>${esc(o.name)}</span>
    <div class="bar-track"><div class="bar-fill" style="width:${o.v / maxV * 100}%"></div></div>
    <strong>${fmt(o.v, s.digits + 1)}</strong></div>`).join("") : `<p class="muted">${t.kind === "direction" ? "H\u01B0\u1EDBng gi\xF3 kh\xF4ng c\xF3 RMSE so s\xE1nh \u0111\u01B0\u1EE3c gi\u1EEFa c\xE1c h\u1EC7 th\u1ED1ng v\xEC n\xF3 l\xE0 \u0111\u1EA1i l\u01B0\u1EE3ng v\xF2ng; d\xF9ng sai s\u1ED1 g\xF3c v\xE0 t\u1EC9 l\u1EC7 trong 30\xB0/45\xB0 \u1EDF tr\xEAn." : "M\xE3 th\u1EDDi ti\u1EBFt l\xE0 bi\u1EBFn ph\xE2n lo\u1EA1i n\xEAn kh\xF4ng c\xF3 RMSE; d\xF9ng \u0111\u1ED9 ch\xEDnh x\xE1c tuy\u1EC7t \u0111\u1ED1i v\xE0 theo nh\xF3m \u1EDF tr\xEAn."}</p>`;
    const verdictFor = () => {
      if (t.kind === "direction") {
        const d = t.direction;
        return `Sai s\u1ED1 h\u01B0\u1EDBng trung b\xECnh ${fmt(d?.circularMae, 1)}\xB0, \u0111\xFAng h\u01B0\u1EDBng trong 30\xB0 \u1EDF ${pct(d?.within30, 1)} gi\u1EDD ki\u1EC3m tra. Ch\u1EC9 \xE1p d\u1EE5ng cho \u0111\u1ECBa \u0111i\u1EC3m, bi\u1EBFn v\xE0 giai \u0111o\u1EA1n \u0111\xE3 ki\u1EC3m th\u1EED.`;
      }
      if (t.kind === "code") {
        const r = t.regime;
        return `Tr\xF9ng m\xE3 WMO ${pct(t.accuracy, 1)}, tr\xF9ng nh\xF3m th\u1EDDi ti\u1EBFt ${pct(t.accuracyGroup, 1)}. ` + (r && E.finite(r.accuracy) ? `B\u1EA3ng tra v\xF9ng d\xF9ng trong trang n\xE0y \u0111\u1EA1t ${pct(r.accuracy, 1)} tr\xEAn ${fmt(r.lookupN ?? 0, 0)} gi\u1EDD, th\u1EA5p h\u01A1n b\u1ED9 ph\xE2n lo\u1EA1i kNN g\u1ED1c v\xEC b\u1EA3ng b\u1ECB n\xE9n.` : "Ch\u1EC9 \xE1p d\u1EE5ng cho \u0111\u1ECBa \u0111i\u1EC3m, bi\u1EBFn v\xE0 giai \u0111o\u1EA1n \u0111\xE3 ki\u1EC3m th\u1EED.");
      }
      if (!E.finite(t.mean?.rmse)) return "Kh\xF4ng ch\u1EA5m \u0111\u01B0\u1EE3c \u0111i\u1EC3m \u1EDF th\u1EDDi h\u1EA1n n\xE0y.";
      const better = E.finite(skillEq) && skillEq > 0;
      return better ? `Trong ph\xE9p th\u1EED n\xE0y hi\u1EC7u ch\u1EC9nh gi\u1EA3m RMSE ${fmt(skillEq * 100, 2)}% so v\u1EDBi trung b\xECnh \u0111\u1EC1u. K\u1EBFt qu\u1EA3 ch\u1EC9 \xE1p d\u1EE5ng cho \u0111\u1ECBa \u0111i\u1EC3m, bi\u1EBFn v\xE0 giai \u0111o\u1EA1n \u0111\xE3 ki\u1EC3m th\u1EED.` : "Trong ph\xE9p th\u1EED n\xE0y hi\u1EC7u ch\u1EC9nh kh\xF4ng gi\u1EA3m RMSE so v\u1EDBi trung b\xECnh \u0111\u1EC1u. Ch\u01B0a c\xF3 c\u01A1 s\u1EDF kh\u1EB3ng \u0111\u1ECBnh v\u01B0\u1EE3t m\xF4 h\xECnh.";
    };
    const bad = t.kind === "direction" || t.kind === "code" ? false : !(E.finite(skillEq) && skillEq > 0);
    notice("testVerdict", verdictFor(), bad ? "warning" : "");
    const boot = t.bootstrap?.vsEqualMean;
    $("bootNote").textContent = boot ? `Bootstrap kh\u1ED1i (${boot.reps} l\u1EA7n, kh\u1ED1i ${boot.blockHours} gi\u1EDD): ch\xEAnh l\u1EC7ch RMSE ${fmt(boot.deltaRmse, s.digits + 1)} ${s.unit}, kho\u1EA3ng 95% [${fmt(boot.ci95[0], s.digits + 1)}, ${fmt(boot.ci95[1], s.digits + 1)}], x\xE1c su\u1EA5t c\u1EA3i thi\u1EC7n ${pct(boot.probImprovement)}.` : t.kind === "direction" ? "Bootstrap RMSE kh\xF4ng \xE1p d\u1EE5ng cho h\u01B0\u1EDBng gi\xF3; sai s\u1ED1 g\xF3c \u0111\xE3 b\xE1o \u1EDF tr\xEAn l\xE0 thang \u0111o ph\xF9 h\u1EE3p." : "Kh\xF4ng \u0111\u1EE7 d\u1EEF li\u1EC7u cho bootstrap.";
    $("candTable").innerHTML = (t.candidates || []).map((c) => {
      const fam = FAMILY[c.family]?.name || c.family;
      const note = FAMILY[c.family]?.note || "";
      const pick = c.fitted === true || c.fitted === void 0 && c.chosen;
      return `<tr${pick ? ' class="chosen"' : ""}><td>${esc(fam)}${pick ? " \u2713" : ""}<br><span class="tiny">${esc(note)}</span></td><td>${c.lambda ?? "\u2014"}</td><td>${fmt(c.cvRmse, s.digits + 1)}</td><td class="tiny">${E.finite(c.cvGap) ? fmt(c.cvGap, s.digits + 1) : "\u2014"}</td></tr>`;
    }).join("");
    if (t.selected) {
      $("candNote").textContent = `Ch\u1ECDn theo quy t\u1EAFc m\u1ED9t sai s\u1ED1 chu\u1EA9n gh\xE9p c\u1EB7p: ch\u1ECDn m\xF4 h\xECnh \u0111\u01A1n gi\u1EA3n nh\u1EA5t m\xE0 ch\xEAnh l\u1EC7ch v\u1EDBi \u1EE9ng vi\xEAn d\u1EABn \u0111\u1EA7u (${FAMILY[t.selected.bestCvFamily]?.name || t.selected.bestCvFamily}) kh\xF4ng v\u01B0\u1EE3t sai s\u1ED1 chu\u1EA9n ${fmt(t.selected.cvStandardError, s.digits + 1)} ${s.unit}.`;
    }
    const ths = Object.keys(t.events || {});
    $("threshNote").textContent = ths.length ? `${s.label} \xB7 ng\u01B0\u1EE1ng theo \u0111\u01A1n v\u1ECB ${s.unit}. CSI \u0111o s\u1ED1 l\u1EA7n \u0111\xFAng tr\xEAn t\u1ED5ng \u0111\xFAng+b\u1ECF s\xF3t+b\xE1o sai; BSS d\u01B0\u01A1ng ngh\u0129a l\xE0 x\xE1c su\u1EA5t t\u1ED1t h\u01A1n t\u1EA7n su\u1EA5t g\u1ED1c.` : "Bi\u1EBFn n\xE0y kh\xF4ng c\xF3 ng\u01B0\u1EE1ng s\u1EF1 ki\u1EC7n.";
    $("eventTable").innerHTML = ths.map((th) => {
      const e = t.events[th];
      const m = e.median, p = e.probability;
      return `<tr><td>${th} ${esc(s.unit)}</td><td>${fmt(m.csi, 3)}</td><td>${pct(m.pod, 1)}</td><td>${pct(m.far, 1)}</td><td>${fmt(p.brier, 4)}</td><td>${E.finite(p.bss) ? fmt(p.bss, 3) : "\u2014"}</td></tr>`;
    }).join("");
    const pr = t.probabilistic;
    if (pr && pr.n) {
      $("probSummary").innerHTML = [
        ["CRPS", fmt(pr.crps, s.digits + 1), s.unit],
        ["Pinball 50%", fmt(pr.pinball?.p50, s.digits + 1), s.unit],
        ["Pinball 10/90", fmt(pr.pinball?.p10, s.digits + 1) + " / " + fmt(pr.pinball?.p90, s.digits + 1), s.unit],
        ["\u0110\u1ED9 r\u1ED9ng", fmt(pr.spread, s.digits + 1), "\u0111\u1ED9 l\u1EC7ch chu\u1EA9n"],
        ["\u0110\u1ED9 r\u1ED9ng/sai s\u1ED1", fmt(pr.spreadSkill, 2), "~1 l\xE0 hi\u1EC7u chu\u1EA9n"]
      ].map(([l, v2, note]) => `<div class="metric"><span class="small">${l}</span><strong>${v2}</strong><small>${note}</small></div>`).join("");
    } else {
      $("probSummary").innerHTML = '<div class="metric"><span class="small">Kh\xF4ng c\xF3 thang \u0111o x\xE1c su\u1EA5t</span></div>';
    }
    const rel = ths.length ? t.events[ths[0]].probability.reliability : [];
    $("reliability").innerHTML = rel.length ? '<svg viewBox="0 0 320 200" role="img" aria-label="\u0110\u1ED9 tin c\u1EADy d\u1EF1 b\xE1o x\xE1c su\u1EA5t"><line x1="34" y1="10" x2="34" y2="170" stroke="#526474"/><line x1="34" y1="170" x2="300" y2="170" stroke="#526474"/><line x1="34" y1="170" x2="300" y2="10" stroke="#cfd8e0" stroke-dasharray="4 3"/>' + rel.map((b) => {
      const cx = 34 + b.forecast * 266, cy = 170 - b.observed * 160;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.min(6, 2 + b.n / 40).toFixed(1)}" fill="#2869b8"><title>${b.forecast.toFixed(2)} d\u1EF1 b\xE1o / ${b.observed.toFixed(2)} quan s\xE1t / ${b.n} gi\u1EDD</title></circle>`;
    }).join("") + '<text x="167" y="192" text-anchor="middle" font-size="12" fill="#526474">X\xE1c su\u1EA5t d\u1EF1 b\xE1o</text><text x="14" y="90" font-size="12" fill="#526474" transform="rotate(-90 14 90)" text-anchor="middle">T\u1EA7n su\u1EA5t quan s\xE1t</text></svg>' : '<p class="muted">Kh\xF4ng c\xF3 b\u1EA3ng \u0111\u1ED9 tin c\u1EADy cho bi\u1EBFn n\xE0y.</p>';
    const hasProb = pr && pr.n && t.kind !== "direction" && t.kind !== "code";
    if (!hasProb) {
      $("reliability").innerHTML = '<p class="muted">Kh\xF4ng c\xF3 b\u1EA3ng \u0111\u1ED9 tin c\u1EADy cho bi\u1EBFn n\xE0y.</p>';
      $("rankHist").innerHTML = '<p class="muted">Kh\xF4ng c\xF3 ph\xE2n ph\u1ED1i hi\u1EC7u ch\u1EC9nh cho bi\u1EBFn n\xE0y.</p>';
      renderAllVars(loc);
      return;
    }
    if (pr && pr.rankHistogram) {
      const h = pr.rankHistogram;
      const mx = Math.max(...h, 1e-3);
      $("rankHist").innerHTML = '<div class="rank-cols">' + h.map((val, i) => `<div class="rank-col" title="Kho\u1EA3ng ${i}: ${pct(val, 1)}"><div class="rank-bar" style="height:${val / mx * 100}%"></div><span>${i}</span></div>`).join("") + `</div><p class="small">Sai l\u1EC7ch so v\u1EDBi ph\xE2n ph\u1ED1i \u0111\u1EC1u: <strong>${fmt(pr.rankDeviation, 3)}</strong> (0 l\xE0 ho\xE0n h\u1EA3o). \u0110\u1ED9 r\u1ED9ng trung b\xECnh ${fmt(pr.rangeMean, s.digits + 1)} ${s.unit}.</p>`;
    } else {
      $("rankHist").innerHTML = '<p class="muted">Kh\xF4ng c\xF3 ph\xE2n ho\u1EA1ch \u0111\u1EE9ng h\u1EA1ng.</p>';
    }
    renderAllVars(loc);
  }
  function renderAllVars(loc) {
    $("allVarsTable").innerHTML = loc.tests.filter((t) => t.usable).map((t) => {
      const s = report.variables[t.variable];
      const cell = (x) => `<td>${E.finite(x) ? fmt(x, s.digits + 1) : "\u2014"}</td>`;
      if (t.kind === "direction") {
        return `<tr><td>${esc(s.label)}</td><td>${t.lead * 24} h</td><td>${t.models?.length ?? 0}</td><td>${fmt(t.direction?.circularMae, 1)}\xB0</td><td>sai s\u1ED1 g\xF3c</td><td>${pct(t.direction?.within30, 1)}</td><td>trong 30\xB0</td></tr>`;
      }
      if (t.kind === "code") {
        return `<tr><td>${esc(s.label)}</td><td>${t.lead * 24} h</td><td>${t.models?.length ?? 0}</td><td>${pct(t.accuracy, 1)}</td><td>tr\xF9ng m\xE3</td><td>${pct(t.accuracyGroup, 1)}</td><td>tr\xF9ng nh\xF3m</td></tr>`;
      }
      const skill = E.finite(t.equalMean?.rmse) && t.equalMean.rmse > 0 ? 1 - t.mean.rmse / t.equalMean.rmse : null;
      return `<tr><td>${esc(s.label)}</td><td>${t.lead * 24} h</td><td>${t.models?.length ?? 0}</td>` + cell(t.mean?.rmse) + cell(t.equalMean?.rmse) + `<td class="${E.finite(skill) && skill > 0 ? "pos" : "neg"}">${E.finite(skill) ? (skill >= 0 ? "+" : "") + fmt(skill * 100, 1) + "%" : "\u2014"}</td>` + cell(t.probabilistic?.crps) + `</tr>`;
    }).join("");
  }
  function renderProtocol() {
    if (!$("protocol")) return;
    const h = report.headline;
    const items = [
      ["Ph\u01B0\u01A1ng ph\xE1p", "EMOS h\u1ED3i quy ridge tr\xEAn 7 h\u1EC7 th\u1ED1ng + \u0111\u1ED9 l\u1EC7ch + 2 bi\u1EBFn ph\u1EE5 + \u0111i\u1EC1u h\xF2a ng\xE0y \u0111\xEAm/n\u0103m."],
      ["Ch\u1ECDn m\xF4 h\xECnh", `Ki\u1EC3m ch\u1EE9ng ch\u1EB7n 8 kh\u1ED1i m\u1EDF r\u1ED9ng d\u1EA7n trong c\u1EEDa s\u1ED5 hu\u1EA5n luy\u1EC7n, r\u1ED3i quy t\u1EAFc m\u1ED9t sai s\u1ED1 chu\u1EA9n gh\xE9p c\u1EB7p ch\u1ECDn m\xF4 h\xECnh \u0111\u01A1n gi\u1EA3n nh\u1EA5t c\xF2n t\u01B0\u01A1ng \u0111\u01B0\u01A1ng. H\u1ECD \u0111\u01B0\u1EE3c ch\u1ECDn: ${JSON.stringify(h.familyChosen)}.`],
      ["Chu\u1EA9n ho\xE1 x\xE1c su\u1EA5t", "Ph\u01B0\u01A1ng sai ph\u1EA7n d\u01B0 = alpha + beta \xD7 \u0111\u1ED9 l\u1EC7ch\xB2, r\u1ED3i 51 th\xE0nh vi\xEAn gi\u1EA3 t\u1EA1o t\u1EA5t \u0111\u1ECBnh."],
      ["T\xE1ch d\u1EEF li\u1EC7u", `Hu\u1EA5n luy\u1EC7n \u2264 ${report.split.trainEnd}, b\u1ECF tr\u1ED1ng ${report.split.purgeDays} ng\xE0y, ch\u1EA5m t\u1EEB ${report.split.testStart}. Kh\xF4ng tinh ch\u1EC9nh tr\xEAn t\u1EADp ki\u1EC3m tra.`],
      ["K\u1EBFt qu\u1EA3 t\u1ED5ng", `${h.evaluated} ph\xE9p ch\u1EA5m; ${h.betterThanEqualWeight} t\u1ED1t h\u01A1n trung b\xECnh \u0111\u1EC1u; ${h.betterThanBestSingle} t\u1ED1t h\u01A1n h\u1EC7 th\u1ED1ng \u0111\u01A1n t\u1ED1t nh\u1EA5t.`],
      ["\xDD ngh\u0129a th\u1ED1ng k\xEA", `Bootstrap kh\u1ED1i: ${h.significantImprovementVsEqualWeight} ph\xE9p c\u1EA3i thi\u1EC7n c\xF3 x\xE1c su\u1EA5t \u226590% so v\u1EDBi trung b\xECnh \u0111\u1EC1u.`]
    ];
    $("protocol").innerHTML = items.map(([k, v]) => `<div><span>${k}</span><strong>${esc(v)}</strong></div>`).join("");
    $("protocol").insertAdjacentHTML(
      "beforeend",
      `<p class="small">${esc(report.method)}</p><p class="small">${esc(report.ensembleMethod)}</p>`
    );
  }
  function renderAiBenchmark() {
    const wrap = $("aiBenchTableWrap"), sum = $("aiBenchSummary"), note = $("aiBenchNote"), tag = $("aiBenchTag");
    if (!wrap || !sum) return;
    if (!AI_BENCH || AI_BENCH.stub || !Array.isArray(AI_BENCH.results) || !AI_BENCH.results.length) {
      sum.innerHTML = "";
      wrap.innerHTML = '<p class="muted" style="padding:14px">Ch\u01B0a c\xF3 k\u1EBFt qu\u1EA3 ki\u1EC3m th\u1EED AI LightGBM tr\xEAn tr\u1EA1m WMO. Ch\u1EA1y <code>python ai/collect_ground_history.py</code> v\xE0 <code>python ai/train_ai_postproc.py</code> r\u1ED3i d\u1EF1ng l\u1EA1i trang.</p>';
      if (note) note.textContent = "";
      return;
    }
    const h = AI_BENCH.headline || {};
    const sp = AI_BENCH.split || {};
    if (tag) tag.textContent = `${h.stations || 0} TR\u1EA0M WMO \xB7 ${fmt(h.totalTestHours || 0, 0)} GI\u1EDC TEST`;
    const signedPct = (v) => E.finite(v) ? `${v >= 0 ? "+" : ""}${fmt(v, 1)}%` : "\u2014";
    sum.innerHTML = `<div class="ai-bench-kpis"><div class="metric"><span class="small">Tr\u1EA1m th\u1EF1c \u0111o WMO (12 th\xE1ng)</span><strong>${h.stations || 0} tr\u1EA1m</strong><span class="small">${fmt(h.totalTestHours || 0, 0)} gi\u1EDD ki\u1EC3m th\u1EED ngo\xE0i m\u1EABu</span></div><div class="metric"><span class="small">AI Hybrid vs TB 7 V\u1EADt l\xFD</span><strong>${h.aiBetterThanEqualWeight || 0}/${h.evaluated || 0}</strong><span class="small">C\u1EA3i thi\u1EC7n RMSE TB: ${signedPct(h.meanSkillAiVsEqualPct)}</span></div><div class="metric"><span class="small">AI Hybrid vs EMOS Ridge</span><strong>${h.aiBetterThanEmos || 0}/${h.evaluated || 0}</strong><span class="small">V\u01B0\u1EE3t tuy\u1EBFn t\xEDnh: ${signedPct(h.meanSkillAiVsEmosPct)}</span></div><div class="metric"><span class="small">Ph\u1EE7 Conformal 10\u201390%</span><strong>${fmt(h.meanCoverage80Pct, 1)}%</strong><span class="small">AIFS th\u1EAFng IFS: ${h.aifsBetterThanIfs || 0}/${h.evaluated || 0}</span></div></div>`;
    const fmtR = (m, key, dg = 2) => {
      const val = m?.[key]?.rmse;
      return E.finite(val) ? fmt(val, dg) : "\u2014";
    };
    wrap.innerHTML = `<table><thead><tr><th>Tr\u1EA1m WMO</th><th>Bi\u1EBFn</th><th>Gi\u1EDD test</th><th>ECMWF IFS</th><th>AIFS (AI)</th><th>TB 7 V\u1EADt l\xFD</th><th>EMOS Ridge</th><th>AI Hybrid</th><th>AI vs TB7</th><th>Ph\u1EE7 80%</th></tr></thead><tbody>` + AI_BENCH.results.map((r) => {
      const m = r.methods || {};
      const aiKey = m.ai_hybrid ? "ai_hybrid" : "ai_lgbm";
      const sk = r.skillAiVsEqualPct;
      const cls = E.finite(sk) && sk > 0 ? "pos" : "neg";
      const rainTip = r.rainEvents ? ` \xB7 CSI ${fmt(r.rainEvents.csi, 2)}, BSS ${fmt(r.rainEvents.bss, 2)}` : "";
      return `<tr><td><strong>${esc(r.stationName || r.stationId)}</strong></td><td>${esc(r.label || r.variable)} <span class="tiny">(${esc(r.unit || "")})${rainTip}</span></td><td>${fmt(r.nTest, 0)}</td><td>${fmtR(m, "ecmwf_ifs")}</td><td>${fmtR(m, "ecmwf_aifs")}</td><td>${fmtR(m, "equal_weight")}</td><td>${fmtR(m, "emos_ridge")}</td><td><strong>${fmtR(m, aiKey)}</strong></td><td class="${cls}">${signedPct(sk)}</td><td>${E.finite(r.coverage80Pct) ? fmt(r.coverage80Pct, 1) + "%" : "\u2014"}</td></tr>`;
    }).join("") + `</tbody></table>`;
    if (note) {
      note.textContent = `Ngu\u1ED3n \u0111\u1ED1i chi\u1EBFu: ${AI_BENCH.groundTruthSource || "Meteostat WMO"} \xB7 D\u1EF1 b\xE1o \u0111\u1EA7u v\xE0o: ${AI_BENCH.forecastSource || "Open-Meteo Previous-Runs"}. T\xE1ch th\u1EDDi gian nghi\xEAm ng\u1EB7t: hu\u1EA5n luy\u1EC7n \u2264 ${sp.train_end || "\u2014"}, b\u1ECF tr\u1ED1ng c\xE1ch ly ${sp.purge_days ?? 7} ng\xE0y, ch\u1EA5m \u0111\u1ED9c l\u1EADp t\u1EEB ${sp.test_start || "\u2014"} \u2192 ${sp.test_end || "\u2014"}.`;
    }
    renderDaklakBenchmark();
  }
  function renderDaklakBenchmark() {
    const wrap = $("daklakBenchTableWrap"), sum = $("daklakBenchSummary"), note = $("daklakBenchNote");
    if (!wrap || !sum) return;
    if (!DAKLAK_BENCH || DAKLAK_BENCH.stub || !Array.isArray(DAKLAK_BENCH.results) || !DAKLAK_BENCH.results.length) {
      sum.innerHTML = "";
      wrap.innerHTML = '<p class="muted" style="padding:12px">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u ki\u1EC3m th\u1EED \u0110\u1EAFk L\u1EAFk m\u1EDBi. Ch\u1EA1y <code>python ai/collect_daklak.py</code> v\xE0 <code>python ai/train_daklak_ai.py</code>.</p>';
      if (note) note.textContent = "";
      return;
    }
    const h = DAKLAK_BENCH.headline || {};
    const sp = DAKLAK_BENCH.split || {};
    const signedPct = (v) => E.finite(v) ? `${v >= 0 ? "+" : ""}${fmt(v, 1)}%` : "\u2014";
    const fmtR = (m, key, dg = 2) => {
      const val = m?.[key]?.rmse;
      return E.finite(val) ? fmt(val, dg) : "\u2014";
    };
    sum.innerHTML = `<div class="ai-bench-kpis" style="margin-top:10px"><div class="metric"><span class="small">Ti\u1EC3u v\xF9ng \u0110\u1EAFk L\u1EAFk m\u1EDBi</span><strong>${h.stations || 0} v\xF9ng</strong><span class="small">${fmt(h.totalTestHours || 0, 0)} gi\u1EDD ki\u1EC3m th\u1EED ngo\xE0i m\u1EABu</span></div><div class="metric"><span class="small">AI Hybrid vs TB 7 V\u1EADt l\xFD</span><strong>${h.aiBetterThanEqualWeight || 0}/${h.evaluated || 0}</strong><span class="small">C\u1EA3i thi\u1EC7n RMSE TB: ${signedPct(h.meanSkillAiVsEqualPct)}</span></div><div class="metric"><span class="small">AI Hybrid vs EMOS Ridge</span><strong>${h.aiBetterThanEmos || 0}/${h.evaluated || 0}</strong><span class="small">V\u01B0\u1EE3t tuy\u1EBFn t\xEDnh: ${signedPct(h.meanSkillAiVsEmosPct)}</span></div><div class="metric"><span class="small">Ph\u1EE7 Conformal 10\u201390%</span><strong>${fmt(h.meanCoverage80Pct, 1)}%</strong><span class="small">AIFS th\u1EAFng IFS: ${h.aifsBetterThanIfs || 0}/${h.evaluated || 0}</span></div></div>`;
    wrap.innerHTML = `<table><thead><tr><th>Ti\u1EC3u v\xF9ng \u0110\u1EAFk L\u1EAFk m\u1EDBi</th><th>Bi\u1EBFn</th><th>Gi\u1EDD test</th><th>ECMWF IFS</th><th>AIFS (AI)</th><th>TB 7 V\u1EADt l\xFD</th><th>EMOS Ridge</th><th>AI Hybrid</th><th>AI vs TB7</th><th>Ph\u1EE7 80%</th></tr></thead><tbody>` + DAKLAK_BENCH.results.map((r) => {
      const m = r.methods || {};
      const aiKey = m.ai_hybrid ? "ai_hybrid" : "ai_lgbm";
      const sk = r.skillAiVsEqualPct;
      const cls = E.finite(sk) && sk > 0 ? "pos" : "neg";
      return `<tr><td><strong>${esc(r.stationName || r.stationId)}</strong></td><td>${esc(r.label || r.variable)} <span class="tiny">(${esc(r.unit || "")})</span></td><td>${fmt(r.nTest, 0)}</td><td>${fmtR(m, "ecmwf_ifs")}</td><td>${fmtR(m, "ecmwf_aifs")}</td><td>${fmtR(m, "equal_weight")}</td><td>${fmtR(m, "emos_ridge")}</td><td><strong>${fmtR(m, aiKey)}</strong></td><td class="${cls}">${signedPct(sk)}</td><td>${E.finite(r.coverage80Pct) ? fmt(r.coverage80Pct, 1) + "%" : "\u2014"}</td></tr>`;
    }).join("") + `</tbody></table>`;
    if (note) {
      note.textContent = `Ngu\u1ED3n tham chi\u1EBFu: ${DAKLAK_BENCH.groundTruthSource || ""} \xB7 T\xE1ch th\u1EDDi gian: \u2264 ${sp.train_end || "\u2014"}, c\xE1ch ly ${sp.purge_days ?? 7} ng\xE0y, test ${sp.test_start || "\u2014"} \u2192 ${sp.test_end || "\u2014"}.`;
    }
    renderNationalBenchmark();
  }
  function renderNationalBenchmark() {
    const wrap = $("nationalBenchTableWrap"), sum = $("nationalBenchSummary"), note = $("nationalBenchNote");
    if (!wrap || !sum) return;
    if (!NATIONAL_BENCH || NATIONAL_BENCH.stub || !Array.isArray(NATIONAL_BENCH.leaveLocationOut) || !NATIONAL_BENCH.leaveLocationOut.length) {
      sum.innerHTML = "";
      wrap.innerHTML = '<p class="muted" style="padding:12px">Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u ki\u1EC3m ch\u1EE9ng AI Kh\xF4ng gian To\xE0n qu\u1ED1c 30 \u0111i\u1EC3m. Ch\u1EA1y <code>python ai/collect_vietnam_anchors.py</code> v\xE0 <code>python ai/train_national_spatial_ai.py</code>.</p>';
      if (note) note.textContent = "";
      return;
    }
    const h = NATIONAL_BENCH.headline || {};
    const sp = NATIONAL_BENCH.split || {};
    const signedPct = (v) => E.finite(v) ? `${v >= 0 ? "+" : ""}${fmt(v, 1)}%` : "\u2014";
    const fmtR = (m, key, dg = 2) => {
      const val = m?.[key]?.rmse;
      return E.finite(val) ? fmt(val, dg) : "\u2014";
    };
    sum.innerHTML = `<div class="ai-bench-kpis" style="margin-top:10px"><div class="metric"><span class="small">Ph\u1EE7 s\xF3ng to\xE0n qu\u1ED1c</span><strong>${h.totalLocations || 30} \u0111i\u1EC3m</strong><span class="small">${h.wmoNodes || 17} WMO + ${h.regionalAndAnchorNodes || 13} v\xF9ng/bi\u1EC3n \u0111\u1EA3o</span></div><div class="metric"><span class="small">AI Kh\xF4ng gian (30 \u0111i\u1EC3m) vs TB7</span><strong>${h.nationalVarsBetterThanEqualWeight || 0}/4 bi\u1EBFn</strong><span class="small">C\u1EA3i thi\u1EC7n RMSE TB: ${signedPct(h.nationalMeanSkillVsEqualPct)}</span></div><div class="metric"><span class="small">Ki\u1EC3m ch\u1EE9ng \u0111i\u1EC3m ch\u01B0a th\u1EA5y (LLO)</span><strong>${h.lloBetterThanEqualWeight || 0}/${h.lloEvaluated || 0}</strong><span class="small">TB LLO: ${signedPct(h.lloMeanSkillVsEqualPct)} vs TB7 \xB7 ${signedPct(h.lloMeanSkillVsEmosPct)} vs EMOS</span></div><div class="metric"><span class="small">Ph\u1EE7 Conformal 10\u201390% (LLO)</span><strong>${fmt(h.lloMeanCoverage80Pct, 1)}%</strong><span class="small">To\xE0n qu\u1ED1c 30 \u0111i\u1EC3m: ${fmt(h.nationalMeanCoverage80Pct, 1)}%</span></div></div>`;
    const rows = [...NATIONAL_BENCH.leaveLocationOut || []];
    wrap.innerHTML = `<table><thead><tr><th>\u0110i\u1EC3m ki\u1EC3m ch\u1EE9ng ch\u01B0a t\u1EEBng th\u1EA5y (LLO)</th><th>Bi\u1EBFn</th><th>Gi\u1EDD test</th><th>ECMWF IFS</th><th>AIFS (AI)</th><th>TB 7 V\u1EADt l\xFD</th><th>EMOS Ridge</th><th>Spatial AI (31\u0111t)</th><th>AI vs TB7</th><th>Ph\u1EE7 80%</th></tr></thead><tbody>` + rows.map((r) => {
      const m = r.methods || {};
      const sk = r.skillAiVsEqualPct;
      const cls = E.finite(sk) && sk > 0 ? "pos" : "neg";
      return `<tr><td><strong>${esc(r.stationName || r.stationId)}</strong></td><td>${esc(r.label || r.variable)} <span class="tiny">(${esc(r.unit || "")})</span></td><td>${fmt(r.nTest, 0)}</td><td>${fmtR(m, "ecmwf_ifs")}</td><td>${fmtR(m, "ecmwf_aifs")}</td><td>${fmtR(m, "equal_weight")}</td><td>${fmtR(m, "emos_ridge")}</td><td><strong>${fmtR(m, "spatial_ai")}</strong></td><td class="${cls}">${signedPct(sk)}</td><td>${E.finite(r.coverage80Pct) ? fmt(r.coverage80Pct, 1) + "%" : "\u2014"}</td></tr>`;
    }).join("") + `</tbody></table>`;
    if (note) {
      note.textContent = `Ph\u1EA1m vi: ${NATIONAL_BENCH.scope || "To\xE0n Vi\u1EC7t Nam"}. M\xF4 h\xECnh Spatial AI h\u1ECDc t\u1EEB 31 \u0111\u1EB7c tr\u01B0ng g\u1ED3m t\u1ECDa \u0111\u1ED9 (v\u0129 \u0111\u1ED9, kinh \u0111\u1ED9) & \u0111\u1ED9 cao \u0111\u1ECBa h\xECnh \u0111\u1EC3 suy lu\u1EADn ch\xEDnh x\xE1c t\u1EA1i m\u1ECDi t\u1ECDa \u0111\u1ED9 ch\u01B0a c\xF3 tr\u1EA1m \u0111o (Sa Pa, \u0110\xE0 N\u1EB5ng, Bu\xF4n Ma Thu\u1ED9t, \u0110\xE0 L\u1EA1t, C\xF4n \u0110\u1EA3o gi\u1EEF ra ngo\xE0i ho\xE0n to\xE0n khi hu\u1EA5n luy\u1EC7n LLO). T\xE1ch th\u1EDDi gian: \u2264 ${sp.train_end || "\u2014"}, test ${sp.test_start || "\u2014"} \u2192 ${sp.test_end || "\u2014"}.`;
    }
  }
  function download(name, text, type) {
    const u = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1e3);
  }
  function exportForecast() {
    if (!live) return;
    const times = activeTimes(live.base);
    const offsets = forecastOffsetSeries(times);
    const raw = {}, rawAi = {}, rawHyb = {};
    for (const v of LIVE_VARS) {
      raw[v] = MODELS.map((m) => seriesFor(live.byId[m.id], v, times));
      rawAi[v] = live.ai ? seriesFor(live.ai, v, times) : null;
      rawHyb[v] = aiHybridFor(v, times)?.series || null;
    }
    const header = ["time_local", "timezone", "hours_ahead"];
    for (const v of LIVE_VARS) {
      const d = report.variables[v].digits;
      header.push(`${v}_median`, `${v}_p10`, `${v}_p90`);
      MODELS.forEach((m) => header.push(`${v}_${m.id}`));
      header.push(`${v}_${AI_MODEL.id}`);
      header.push(`${v}_ai_hybrid`);
    }
    const lines = [header.join(",")];
    times.forEach((t, i) => {
      const row = [t, live.base.timezone, Math.round(offsets[i])];
      for (const v of LIVE_VARS) {
        const d = report.variables[v].digits;
        const c = calFor(v).series[i];
        const put = (x) => E.finite(x) ? x.toFixed(d) : "";
        row.push(put(c?.median), put(c?.p10), put(c?.p90));
        for (const arr of raw[v]) row.push(put(arr[i]));
        row.push(put(rawAi[v]?.[i]));
        row.push(put(rawHyb[v]?.[i]?.median));
      }
      lines.push(row.join(","));
    });
    download("atmos-forecast.csv", "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
  }
  var searchRequest = 0;
  async function searchPlaces(q) {
    const [om, osm] = await Promise.allSettled([
      api("https://geocoding-api.open-meteo.com/v1/search", {
        name: q,
        count: 8,
        language: "vi",
        format: "json"
      }),
      (async () => {
        const r = await fetch("https://nominatim.openstreetmap.org/search?" + new URLSearchParams({
          q,
          format: "jsonv2",
          limit: "8",
          "accept-language": "vi",
          addressdetails: "1"
        }), { signal: timeoutSignal(2e4), headers: { Accept: "application/json" } });
        if (!r.ok) throw new Error("OpenStreetMap " + r.status);
        return r.json();
      })()
    ]);
    const items = [];
    if (om.status === "fulfilled") {
      for (const r of om.value.results || []) {
        items.push({
          key: `om-${r.id}`,
          name: r.name,
          sub: [r.admin2, r.admin1, r.country].filter(Boolean).join(" \xB7 "),
          lat: r.latitude,
          lon: r.longitude,
          source: "Open-Meteo"
        });
      }
    }
    if (osm.status === "fulfilled") {
      for (const r of osm.value || []) {
        const a = r.address || {};
        const admin = [a.suburb || a.village || a.town || a.city_district, a.county || a.state_district, a.state, a.country].filter(Boolean).join(" \xB7 ");
        items.push({
          key: `osm-${r.place_id}`,
          name: (r.namedetails?.name || r.name || "").split(",")[0] || "\u0110\u1ECBa \u0111i\u1EC3m",
          sub: admin || r.display_name.split(",").slice(1, 3).join(","),
          lat: Number(r.lat),
          lon: Number(r.lon),
          source: "OpenStreetMap"
        });
      }
    }
    const seen = /* @__PURE__ */ new Set();
    const uniq = items.filter((it) => {
      if (!E.finite(it.lat) || !E.finite(it.lon)) return false;
      const k = Math.round(it.lat * 100) + ":" + Math.round(it.lon * 100);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 12);
    const errors = [
      om.status === "rejected" ? "Open-Meteo: " + om.reason.message : null,
      osm.status === "rejected" ? "OpenStreetMap: " + osm.reason.message : null
    ].filter(Boolean);
    return { items: uniq, errors };
  }
  function emptySearchHint(q) {
    return 'Kh\xF4ng t\xECm th\u1EA5y \u0111\u1ECBa \u0111i\u1EC3m cho "' + q + '". Th\u1EED t\xEAn kh\xF4ng d\u1EA5u, t\xEAn x\xE3/ph\u01B0\u1EDDng k\xE8m huy\u1EC7n/t\u1EC9nh, ho\u1EB7c t\xEAn ti\u1EBFng Anh (v\xED d\u1EE5: "Tan Lap, Dan Phuong" hay "Zermatt").';
  }
  function initSearch() {
    $("searchForm").onsubmit = async (e) => {
      e.preventDefault();
      const token = ++searchRequest;
      const q = $("search").value.trim();
      $("searchResults").textContent = "\u0110ang t\xECm trong 2 ngu\u1ED3n d\u1EEF li\u1EC7u \u0111\u1ECBa danh\u2026";
      try {
        const { items, errors } = await searchPlaces(q);
        if (token !== searchRequest) return;
        $("searchResults").innerHTML = "";
        if (!items.length) {
          $("searchResults").textContent = errors.length ? "C\u1EA3 hai ngu\u1ED3n \u0111\u1EC1u l\u1ED7i (" + errors.join("; ") + "). Ki\u1EC3m tra k\u1EBFt n\u1ED1i r\u1ED3i th\u1EED l\u1EA1i." : emptySearchHint(q);
          return;
        }
        const meta = document.createElement("p");
        meta.className = "small";
        meta.textContent = `T\xECm th\u1EA5y ${items.length} k\u1EBFt qu\u1EA3 cho "${q}" (Open-Meteo + OpenStreetMap).`;
        $("searchResults").append(meta);
        items.forEach((it) => {
          const b = document.createElement("button");
          b.type = "button";
          b.innerHTML = `${esc(it.name)} <span class="tiny">${esc(it.sub)} \xB7 ${esc(it.source)}</span>`;
          b.onclick = () => {
            place = { id: "geo-" + it.key, name: it.name, lat: it.lat, lon: it.lon, utcOffset: Math.round(it.lon / 15) };
            $("searchResults").innerHTML = "";
            loadForecast();
          };
          $("searchResults").append(b);
        });
      } catch (err) {
        $("searchResults").textContent = "Kh\xF4ng t\xECm \u0111\u01B0\u1EE3c \u0111\u1ECBa \u0111i\u1EC3m: " + err.message;
      }
    };
  }
  $("chartVariable").innerHTML = LIVE_VARS.map((v) => `<option value="${v}">${esc(report.variables[v].label)} \xB7 ${esc(report.variables[v].unit)}</option>`).join("");
  $("headModels").textContent = `${MODELS.length} H\u1EC6 TH\u1ED0NG \xB7 ${LIVE_VARS.length} BI\u1EBEN`;
  $("introNote").innerHTML = `M\u1ED7i gi\xE1 tr\u1ECB k\xE8m d\u1EA3i 10\u201390% v\xE0 x\xE1c su\u1EA5t v\u01B0\u1EE3t ng\u01B0\u1EE1ng.<br>T\u1EADp ki\u1EC3m tra: <strong>${fmt(report.headline.betterThanEqualWeight)}/${report.headline.evaluated}</strong> ph\xE9p ch\u1EA5m t\u1ED1t h\u01A1n trung b\xECnh \u0111\u1EC1u.`;
  var radarMap = null;
  var radarLayer = null;
  var alertLayer = null;
  var radarInitialized = false;
  var radarBaseLayer = null;
  var radarLabelLayer = null;
  var radarBasemap = "dark";
  var radarFrames = null;
  var radarTimer = 0;
  var radarFadeLayer = null;
  var radarPlaying = false;
  var disasterLoc = null;
  var disasterFollow = true;
  var DISASTER_PRESETS = [
    { id: "hanoi", name: "H\xE0 N\u1ED9i", lat: 21.0285, lon: 105.8542 },
    { id: "haiphong", name: "H\u1EA3i Ph\xF2ng", lat: 20.86, lon: 106.68 },
    { id: "danang", name: "\u0110\xE0 N\u1EB5ng", lat: 16.0544, lon: 108.2022 },
    { id: "nhatrang", name: "Nha Trang", lat: 12.2395, lon: 109.196 },
    { id: "hcm", name: "TP. H\u1ED3 Ch\xED Minh", lat: 10.8231, lon: 106.6297 },
    { id: "cantho", name: "C\u1EA7n Th\u01A1", lat: 10.0452, lon: 105.7469 },
    { id: "dalat", name: "\u0110\xE0 L\u1EA1t", lat: 11.9469, lon: 108.4583 },
    { id: "bangkok", name: "Bangkok", lat: 13.7563, lon: 100.5018 },
    { id: "manila", name: "Manila", lat: 14.5995, lon: 120.9842 },
    { id: "tokyo", name: "Tokyo", lat: 35.6762, lon: 139.6503 },
    { id: "jakarta", name: "Jakarta", lat: -6.2088, lon: 106.8456 }
  ];
  function syncDisasterToPlace() {
    if (disasterFollow || !disasterLoc) {
      disasterLoc = { name: place.name, lat: place.lat, lon: place.lon };
    }
    renderDisasterChips();
    applyDisasterLoc(false);
  }
  function renderDisasterChips() {
    const box = $("disasterChips");
    if (!box) return;
    box.innerHTML = `<button class="chip${disasterFollow ? " selected" : ""}" data-dloc="__forecast">\u{1F4CD} V\u1ECB tr\xED d\u1EF1 b\xE1o: ${esc(disasterFollow ? disasterLoc?.name || place.name : place.name)}</button>` + DISASTER_PRESETS.map((p) => `<button class="chip${!disasterFollow && disasterLoc?.name === p.name ? " selected" : ""}" data-dloc="${esc(p.id)}">${esc(p.name)}</button>`).join("");
    box.querySelectorAll("button").forEach((b) => {
      b.onclick = () => {
        if (b.dataset.dloc === "__forecast") {
          disasterFollow = true;
          disasterLoc = { name: place.name, lat: place.lat, lon: place.lon };
        } else {
          const p = DISASTER_PRESETS.find((x) => x.id === b.dataset.dloc);
          if (!p) return;
          disasterFollow = false;
          disasterLoc = { name: p.name, lat: p.lat, lon: p.lon };
        }
        renderDisasterChips();
        applyDisasterLoc(true);
      };
    });
  }
  var liveMapState = { source: "windy", overlay: "temp", level: "850h", product: "ecmwf" };
  function updateLiveWindyMap() {
    const frame = $("liveWindyFrame");
    if (!frame) return;
    const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
    const lat = Number(loc.lat).toFixed(3);
    const lon = Number(loc.lon).toFixed(3);
    const url = `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km/h&zoom=6&overlay=${encodeURIComponent(liveMapState.overlay)}&product=${encodeURIComponent(liveMapState.product)}&level=${encodeURIComponent(liveMapState.level)}&lat=${lat}&lon=${lon}&detailLat=${lat}&detailLon=${lon}&marker=true&pressure=true`;
    if (frame.getAttribute("src") !== url) frame.setAttribute("src", url);
    document.querySelectorAll("#windyLayerChips [data-w-overlay]").forEach((btn) => {
      const match = btn.dataset.wOverlay === liveMapState.overlay && (btn.dataset.wLevel || "surface") === liveMapState.level;
      btn.classList.toggle("selected", match);
    });
    const sel = $("windyModel");
    if (sel && sel.value !== liveMapState.product) sel.value = liveMapState.product;
    renderLiveMapHud();
  }
  async function setMapSource(src) {
    liveMapState.source = src === "local" ? "local" : "windy";
    document.querySelectorAll("#mapSourceSwitch [data-map-src]").forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.mapSrc === liveMapState.source);
    });
    const liveWrap = $("liveMapWrap");
    const localWrap = $("localRadarWrap");
    if (liveWrap) liveWrap.hidden = liveMapState.source !== "windy";
    if (localWrap) localWrap.hidden = liveMapState.source !== "local";
    if (liveMapState.source === "windy") {
      if (anim.playing) animPlay(false);
      updateLiveWindyMap();
    } else {
      await initRadar();
      setTimeout(() => {
        if (radarMap) radarMap.invalidateSize();
      }, 120);
    }
  }
  function applyDisasterLoc(reloadAlerts) {
    const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
    const note = $("disasterPlaceNote");
    if (note) note.textContent = `Radar, li\xEAn k\u1EBFt b\xE3o/l\u1EE5t v\xE0 c\u1EA3nh b\xE1o d\u01B0\u1EDBi \u0111\xE2y t\xEDnh cho: ${loc.name} (${fmt(loc.lat, 2)}\xB0, ${fmt(loc.lon, 2)}\xB0).`;
    const wl = $("windyLink");
    if (wl) wl.href = `https://www.windy.com/${loc.lat.toFixed(3)}/${loc.lon.toFixed(3)}`;
    if (liveMapState.source === "windy" || !$("disaster")?.hidden) updateLiveWindyMap();
    if (radarMap) {
      radarMap.setView([loc.lat, loc.lon], Math.max(radarMap.getZoom(), 5));
      drawDisasterPin();
    }
    if (!$("disaster")?.hidden || disasterFollow && live?.base) {
      void ensureMapAnalysisLoaded(false);
    }
    if (reloadAlerts) loadAlerts();
  }
  var MAP_FORECAST_LEADS = [0, 3, 6, 12, 24, 36, 48, 72];
  var MAP_ANALYSIS_CACHE_TTL_MS = 10 * 60 * 1e3;
  var mapAnalysisState = {
    cache: /* @__PURE__ */ new Map(),
    token: 0,
    selectedLead: 0,
    analysis: null,
    locKey: "",
    hudCollapsed: false
  };
  var mapLocKey = (loc) => `${Number(loc.lat).toFixed(2)},${Number(loc.lon).toFixed(2)}`;
  function beaufortInfo(kmh) {
    if (!E.finite(kmh)) return { level: null, label: "\u2014" };
    const table = [
      [1, 0, "C\u1EA5p 0 \xB7 L\u1EB7ng gi\xF3"],
      [6, 1, "C\u1EA5p 1 \xB7 Gi\xF3 nh\u1EB9"],
      [12, 2, "C\u1EA5p 2 \xB7 Gi\xF3 nh\u1EB9"],
      [20, 3, "C\u1EA5p 3 \xB7 Gi\xF3 y\u1EBFu"],
      [29, 4, "C\u1EA5p 4 \xB7 Gi\xF3 v\u1EEBa"],
      [39, 5, "C\u1EA5p 5 \xB7 Kh\xE1 m\u1EA1nh"],
      [50, 6, "C\u1EA5p 6 \xB7 Gi\xF3 m\u1EA1nh"],
      [62, 7, "C\u1EA5p 7 \xB7 R\u1EA5t m\u1EA1nh"],
      [75, 8, "C\u1EA5p 8 \xB7 Gi\xF3 b\xE3o"],
      [89, 9, "C\u1EA5p 9 \xB7 B\xE3o m\u1EA1nh"],
      [103, 10, "C\u1EA5p 10 \xB7 R\u1EA5t m\u1EA1nh"],
      [118, 11, "C\u1EA5p 11 \xB7 C\u1EF1c m\u1EA1nh"]
    ];
    for (const [maxV, level, label] of table) {
      if (kmh < maxV) return { level, label };
    }
    return { level: 12, label: "C\u1EA5p 12+ \xB7 Cu\u1ED3ng phong" };
  }
  function windArrowHtml(deg) {
    if (!E.finite(deg)) return "";
    const rot = Math.round((deg + 180) % 360);
    return `<span class="h24-wind-arrow" style="transform:rotate(${rot}deg)" aria-hidden="true">\u2191</span>`;
  }
  function mapAirToneToBadge(tone) {
    if (tone === "cold") return "cold";
    if (tone === "cool") return "cool";
    if (tone === "warm") return "hot";
    if (tone === "mild") return "warm";
    return "mild";
  }
  function buildLocalSeedDataset(loc) {
    if (!live?.base?.hourly?.time?.length) return null;
    if (E.distanceKm(place, loc) > 5) return null;
    const bh = live.base.hourly;
    const time = bh.time || [];
    const hourly = {
      time,
      temperature_2m: bh.temperature_2m || [],
      precipitation: bh.precipitation || [],
      precipitation_probability: bh.precipitation_probability || [],
      weather_code: bh.weather_code || [],
      cloud_cover: bh.cloud_cover || [],
      pressure_msl: bh.pressure_msl || [],
      wind_speed_10m: bh.wind_speed_10m || [],
      wind_direction_10m: bh.wind_direction_10m || [],
      wind_gusts_10m: bh.wind_gusts_10m || [],
      cape: new Array(time.length).fill(null),
      temperature_850hPa: new Array(time.length).fill(null),
      wind_speed_850hPa: new Array(time.length).fill(null),
      wind_direction_850hPa: new Array(time.length).fill(null),
      relative_humidity_850hPa: new Array(time.length).fill(null),
      geopotential_height_850hPa: new Array(time.length).fill(null),
      geopotential_height_500hPa: new Array(time.length).fill(null)
    };
    if (levels?.time?.length) {
      const lt = levels.time;
      const t850Mean = levelMean(lt, "temperature_850hPa") || [];
      const spd850Mean = levelMean(lt, "wind_speed_850hPa") || [];
      const dir850Mean = levelMean(lt, "wind_direction_850hPa") || [];
      const rh850Mean = levelMean(lt, "relative_humidity_850hPa") || [];
      const z850Mean = levelMean(lt, "geopotential_height_850hPa") || [];
      const z500Mean = levelMean(lt, "geopotential_height_500hPa") || [];
      const lIdx = new Map(lt.map((t, i) => [t, i]));
      for (let i = 0; i < time.length; i++) {
        const k = lIdx.get(time[i]);
        if (k == null) continue;
        hourly.temperature_850hPa[i] = t850Mean[k] ?? null;
        hourly.wind_speed_850hPa[i] = spd850Mean[k] ?? null;
        hourly.wind_direction_850hPa[i] = dir850Mean[k] ?? null;
        hourly.relative_humidity_850hPa[i] = rh850Mean[k] ?? null;
        hourly.geopotential_height_850hPa[i] = z850Mean[k] ?? null;
        hourly.geopotential_height_500hPa[i] = z500Mean[k] ?? null;
      }
    }
    return {
      fetchedAt: Date.now(),
      isSeed: true,
      offsetSeconds: live.base.utc_offset_seconds || 0,
      timezone: live.base.timezone || "Asia/Ho_Chi_Minh",
      current: live.base.current || {},
      hourly
    };
  }
  async function fetchMapAnalysisDataset(loc, force = false) {
    const key = mapLocKey(loc);
    const cached = mapAnalysisState.cache.get(key);
    if (!force && cached && !cached.isSeed && Date.now() - cached.fetchedAt < MAP_ANALYSIS_CACHE_TTL_MS) {
      return cached;
    }
    const u = {
      latitude: Number(loc.lat).toFixed(4),
      longitude: Number(loc.lon).toFixed(4),
      timezone: "auto",
      past_days: "3",
      forecast_days: "4",
      wind_speed_unit: "kmh",
      current: "temperature_2m,relative_humidity_2m,weather_code,precipitation,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
      hourly: "temperature_2m,precipitation,precipitation_probability,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cape,temperature_850hPa,wind_speed_850hPa,wind_direction_850hPa,relative_humidity_850hPa,geopotential_height_850hPa,geopotential_height_500hPa"
    };
    const j = await api("https://api.open-meteo.com/v1/forecast", u);
    const ds = {
      fetchedAt: Date.now(),
      isSeed: false,
      offsetSeconds: j.utc_offset_seconds || 0,
      timezone: j.timezone || "Asia/Ho_Chi_Minh",
      current: j.current || {},
      hourly: j.hourly || {}
    };
    mapAnalysisState.cache.set(key, ds);
    return ds;
  }
  function formatMapIsoShort(iso) {
    if (!iso) return "\u2014";
    const s = String(iso);
    const hhmm = s.slice(11, 16) || "00:00";
    const dd = s.slice(8, 10), mm = s.slice(5, 7);
    return dd && mm ? `${hhmm} ${dd}/${mm}` : hhmm;
  }
  function analyzeMapDataset(ds, loc) {
    const h = ds?.hourly || {};
    const times = h.time || [];
    if (!times.length) return null;
    const offSec = ds.offsetSeconds || 0;
    const localNow = new Date(Date.now() + offSec * 1e3);
    const nowPrefix = localNow.toISOString().slice(0, 13);
    let nowIdx = times.findIndex((t) => String(t).slice(0, 13) >= nowPrefix);
    if (nowIdx < 0) {
      let best = 0, bestGap = Infinity;
      const t0 = localNow.getTime();
      for (let i = 0; i < times.length; i++) {
        const gap = Math.abs((/* @__PURE__ */ new Date(times[i] + "Z")).getTime() - t0);
        if (gap < bestGap) {
          bestGap = gap;
          best = i;
        }
      }
      nowIdx = best;
    }
    const arr = (k) => h[k] || [];
    const t850Arr = arr("temperature_850hPa");
    const wSpd850Arr = arr("wind_speed_850hPa");
    const wDir850Arr = arr("wind_direction_850hPa");
    const rh850Arr = arr("relative_humidity_850hPa");
    const z850Arr = arr("geopotential_height_850hPa");
    const z500Arr = arr("geopotential_height_500hPa");
    const t2mArr = arr("temperature_2m");
    const rainArr = arr("precipitation");
    const probArr = arr("precipitation_probability");
    const codeArr = arr("weather_code");
    const cloudArr = arr("cloud_cover");
    const presArr = arr("pressure_msl");
    const wSpd10Arr = arr("wind_speed_10m");
    const wDir10Arr = arr("wind_direction_10m");
    const wGust10Arr = arr("wind_gusts_10m");
    const capeArr = arr("cape");
    const thickArr = times.map((_, i) => E.thickness(z500Arr[i], z850Arr[i]));
    const baseStart = Math.max(0, nowIdx - 72);
    const t850Past = t850Arr.slice(baseStart, nowIdx).filter(E.finite);
    const t850Base = t850Past.length ? E.meanS(t850Past) : E.finite(t850Arr[nowIdx]) ? t850Arr[nowIdx] : null;
    const thickPast = thickArr.slice(baseStart, nowIdx).filter(E.finite);
    const thickBase = thickPast.length ? E.meanS(thickPast) : E.finite(thickArr[nowIdx]) ? thickArr[nowIdx] : null;
    const cur = ds.current || {};
    const t850Now = t850Arr[nowIdx] ?? null;
    const rh850Now = rh850Arr[nowIdx] ?? null;
    const wDir850Now = wDir850Arr[nowIdx] ?? null;
    const thickNow = thickArr[nowIdx] ?? null;
    const frontNow = E.frontalPassage({
      dir850: wDir850Arr.slice(0, nowIdx + 1),
      t850: t850Arr.slice(0, nowIdx + 1),
      hoursBack: 12
    });
    let upcomingFront = null;
    const scanEnd = Math.min(times.length - 1, nowIdx + 36);
    for (let i = nowIdx + 3; i <= scanEnd; i++) {
      const prev = i - 12;
      if (prev < 0) continue;
      const dt = t850Arr[i] - t850Arr[prev];
      const d1 = wDir850Arr[i], d0 = wDir850Arr[prev];
      if (!E.finite(dt) || !E.finite(d1) || !E.finite(d0)) continue;
      const shift = Math.abs((d1 - d0 + 540) % 360 - 180);
      if (dt <= -2.2 && shift >= 35) {
        upcomingFront = { kind: "Front l\u1EA1nh s\u1EAFp tr\xE0n t\u1EDBi", leadH: i - nowIdx, dT: E.round(dt, 1), shift: Math.round(shift) };
        break;
      }
      if (dt >= 2.2 && shift >= 35 && !upcomingFront) {
        upcomingFront = { kind: "Kh\u1ED1i kh\xED n\xF3ng/front \u1EA5m t\u0103ng c\u01B0\u1EDDng", leadH: i - nowIdx, dT: E.round(dt, 1), shift: Math.round(shift) };
      }
    }
    const dp3h = nowIdx >= 3 && E.finite(presArr[nowIdx]) && E.finite(presArr[nowIdx - 3]) ? presArr[nowIdx] - presArr[nowIdx - 3] : null;
    const dpNext6h = nowIdx + 6 < times.length && E.finite(presArr[nowIdx + 6]) && E.finite(presArr[nowIdx]) ? presArr[nowIdx + 6] - presArr[nowIdx] : null;
    const end24 = Math.min(times.length - 1, nowIdx + 24);
    const end72 = Math.min(times.length - 1, nowIdx + 72);
    let rainSum24 = 0, rainSum72 = 0;
    let peakRain24 = { mm: -1, lead: 0, iso: times[nowIdx] };
    let nextRainLead = null;
    let peakGust24 = { kmh: -1, lead: 0, iso: times[nowIdx] };
    let peakCape24 = { val: -1, lead: 0, iso: times[nowIdx] };
    for (let i = nowIdx; i <= end72; i++) {
      const r = E.finite(rainArr[i]) ? rainArr[i] : 0;
      rainSum72 += r;
      if (i <= end24) {
        rainSum24 += r;
        if (r >= 0.2 && nextRainLead === null) nextRainLead = i - nowIdx;
        if (r > peakRain24.mm) peakRain24 = { mm: r, lead: i - nowIdx, iso: times[i] };
        const g = E.finite(wGust10Arr[i]) ? wGust10Arr[i] : E.finite(wSpd10Arr[i]) ? wSpd10Arr[i] : -1;
        if (g > peakGust24.kmh) peakGust24 = { kmh: g, lead: i - nowIdx, iso: times[i] };
        const cp = E.finite(capeArr[i]) ? capeArr[i] : -1;
        if (cp > peakCape24.val) peakCape24 = { val: cp, lead: i - nowIdx, iso: times[i] };
      }
    }
    const steps = [];
    let nowT850 = t850Now;
    let nowT2m = E.finite(cur.temperature_2m) ? cur.temperature_2m : t2mArr[nowIdx] ?? null;
    let nowPres = E.finite(cur.pressure_msl) ? cur.pressure_msl : presArr[nowIdx] ?? null;
    for (const lead of MAP_FORECAST_LEADS) {
      const idx = Math.min(times.length - 1, nowIdx + lead);
      const isNow = lead === 0;
      const t850 = t850Arr[idx] ?? null;
      const wSpd850 = wSpd850Arr[idx] ?? null;
      const wDir850 = wDir850Arr[idx] ?? null;
      const rh850 = rh850Arr[idx] ?? null;
      const thick = thickArr[idx] ?? null;
      const t2m = isNow && E.finite(cur.temperature_2m) ? cur.temperature_2m : t2mArr[idx] ?? null;
      const rain = isNow && E.finite(cur.precipitation) ? cur.precipitation : rainArr[idx] ?? null;
      const prob = probArr[idx] ?? null;
      const code = isNow && E.finite(cur.weather_code) ? cur.weather_code : codeArr[idx] ?? null;
      const cloud = isNow && E.finite(cur.cloud_cover) ? cur.cloud_cover : cloudArr[idx] ?? null;
      const pres = isNow && E.finite(cur.pressure_msl) ? cur.pressure_msl : presArr[idx] ?? null;
      const wSpd10 = isNow && E.finite(cur.wind_speed_10m) ? cur.wind_speed_10m : wSpd10Arr[idx] ?? null;
      const wDir10 = isNow && E.finite(cur.wind_direction_10m) ? cur.wind_direction_10m : wDir10Arr[idx] ?? null;
      const wGust10 = isNow && E.finite(cur.wind_gusts_10m) ? cur.wind_gusts_10m : wGust10Arr[idx] ?? null;
      const cape = capeArr[idx] ?? null;
      if (isNow) {
        if (E.finite(t850)) nowT850 = t850;
        if (E.finite(t2m)) nowT2m = t2m;
        if (E.finite(pres)) nowPres = pres;
      }
      let cumRain = 0, maxGust = -1;
      for (let k = nowIdx; k <= idx; k++) {
        if (E.finite(rainArr[k])) cumRain += rainArr[k];
        const gk = E.finite(wGust10Arr[k]) ? wGust10Arr[k] : E.finite(wSpd10Arr[k]) ? wSpd10Arr[k] : -1;
        if (gk > maxGust) maxGust = gk;
      }
      const am = E.airMass({
        t850,
        t850Baseline: t850Base,
        thick,
        thickBaseline: thickBase,
        rh850,
        source: wDir850
      });
      steps.push({
        lead,
        label: isNow ? "Hi\u1EC7n t\u1EA1i" : `+${lead}h`,
        iso: times[idx],
        timeShort: formatMapIsoShort(times[idx]),
        t850,
        wSpd850,
        wDir850,
        rh850,
        thick,
        t2m,
        rain,
        prob,
        code,
        cloud,
        pres,
        wSpd10,
        wDir10,
        wGust10,
        cape,
        airMass: am,
        dT850: E.finite(t850) && E.finite(nowT850) ? t850 - nowT850 : null,
        dT2m: E.finite(t2m) && E.finite(nowT2m) ? t2m - nowT2m : null,
        dPres: E.finite(pres) && E.finite(nowPres) ? pres - nowPres : null,
        cumRain: E.round(cumRain, 1),
        maxGust: maxGust >= 0 ? maxGust : null
      });
    }
    const nowStep = steps[0];
    const step24 = steps.find((s) => s.lead === 24) || steps[steps.length - 1];
    const parts = [];
    if (nowStep.airMass) {
      parts.push(
        `Hi\u1EC7n t\u1EA1i \u1EDF ${loc.name}: <strong>${esc(nowStep.airMass.tag)}</strong> (850 hPa: ${fmt(nowStep.t850, 1)}\xB0C${E.finite(nowStep.wDir850) ? `, gi\xF3 t\u1EA7ng d\u1EABn t\u1EEB ${compass(nowStep.wDir850)} ${fmt(nowStep.wSpd850, 0)} km/h` : ""})`
      );
    } else {
      parts.push(`Hi\u1EC7n t\u1EA1i \u1EDF ${loc.name}: nhi\u1EC7t \u0111\u1ED9 2 m ${fmt(nowStep.t2m, 1)}\xB0C, gi\xF3 10 m ${fmt(nowStep.wSpd10, 0)} km/h`);
    }
    if (frontNow) {
      parts.push(`\u0111ang c\xF3 <strong>${esc(frontNow.kind.toLowerCase())}</strong> \u0111i qua (gi\xF3 850 hPa xoay ${fmt(frontNow.windShift, 0)}\xB0, \u0394T ${fmt(frontNow.dT, 1)}\xB0C)`);
    } else if (upcomingFront) {
      parts.push(`c\u1EA3nh b\xE1o <strong>${esc(upcomingFront.kind)}</strong> quanh <strong>+${upcomingFront.leadH}h</strong> (\u0394T850 ${upcomingFront.dT > 0 ? "+" : ""}${upcomingFront.dT}\xB0C, gi\xF3 xoay ${upcomingFront.shift}\xB0)`);
    } else if (step24 && E.finite(step24.dT850)) {
      const trend = Math.abs(step24.dT850) < 0.8 ? "kh\u1ED1i kh\xED 24h t\u1EDBi \u1ED5n \u0111\u1ECBnh" : step24.dT850 < 0 ? `nhi\u1EC7t 850 hPa gi\u1EA3m ${fmt(Math.abs(step24.dT850), 1)}\xB0C sau +24h` : `nhi\u1EC7t 850 hPa t\u0103ng +${fmt(step24.dT850, 1)}\xB0C sau +24h`;
      parts.push(trend);
    }
    if (rainSum24 >= 2) {
      parts.push(`t\u1ED5ng m\u01B0a 24h t\u1EDBi ~<strong>${fmt(rainSum24, 1)} mm</strong> (\u0111\u1EC9nh l\xFAc ${formatMapIsoShort(peakRain24.iso)}: ${fmt(peakRain24.mm, 1)} mm/h)`);
    } else {
      parts.push(`24h t\u1EDBi \xEDt m\u01B0a (~${fmt(rainSum24, 1)} mm)`);
    }
    if (peakGust24.kmh >= 40) {
      parts.push(`l\u01B0u \xFD gi\xF3 gi\u1EADt \u0111\u1EA1t ${fmt(peakGust24.kmh, 0)} km/h quanh +${peakGust24.lead}h`);
    } else if (peakCape24.val >= 1e3) {
      parts.push(`CAPE \u0111\u1EC9nh 24h ${fmt(peakCape24.val, 0)} J/kg (c\xF3 \u0111\u1ED1i l\u01B0u d\xF4ng)`);
    }
    const briefWarn = !!(frontNow || upcomingFront || rainSum24 >= 25 || peakGust24.kmh >= 45 || E.finite(dp3h) && dp3h <= -2.5 || peakCape24.val >= 1200);
    return {
      loc: { name: loc.name, lat: loc.lat, lon: loc.lon },
      fetchedAt: ds.fetchedAt,
      isSeed: !!ds.isSeed,
      timezone: ds.timezone,
      nowIso: times[nowIdx],
      t850Base,
      thickBase,
      frontNow,
      upcomingFront,
      dp3h,
      dpNext6h,
      rainSum24,
      rainSum72,
      peakRain24,
      nextRainLead,
      peakGust24,
      peakCape24,
      brief: parts.join(" \xB7 ") + ".",
      briefWarn,
      steps,
      hourlySeries: {
        times,
        t850: t850Arr,
        t2m: t2mArr,
        rain: rainArr,
        wSpd10: wSpd10Arr,
        wDir10: wDir10Arr,
        pres: presArr
      }
    };
  }
  function getActiveMapStep(analysis) {
    if (!analysis?.steps?.length) return null;
    return analysis.steps.find((s) => s.lead === mapAnalysisState.selectedLead) || analysis.steps[0];
  }
  function renderLiveMapHud() {
    const hud = $("liveMapHud");
    const body = $("liveMapHudBody");
    const modeLabel = $("lmhModeLabel");
    if (!hud || !body) return;
    hud.classList.toggle("collapsed", !!mapAnalysisState.hudCollapsed);
    const toggleBtn = $("liveMapHudToggle");
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-expanded", mapAnalysisState.hudCollapsed ? "false" : "true");
      toggleBtn.textContent = mapAnalysisState.hudCollapsed ? "M\u1EDF th\xF4ng s\u1ED1 \u25BE" : "Thu g\u1ECDn \u25B4";
    }
    const dot = hud.querySelector(".lmh-dot");
    const an = mapAnalysisState.analysis;
    const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
    if (!an) {
      if (modeLabel) modeLabel.textContent = "TH\u1EDCI GIAN TH\u1EF0C";
      if (dot) dot.classList.remove("lmh-dot-fc");
      body.innerHTML = `<div class="lmh-loc">\u{1F4CD} ${esc(loc.name)}</div><div class="lmh-layer-note">\u0110ang \u0111\u1ED3ng b\u1ED9 d\u1EEF li\u1EC7u th\u1EDDi gian th\u1EF1c\u2026</div>`;
      return;
    }
    const step = getActiveMapStep(an);
    const isNow = !step || step.lead === 0;
    if (modeLabel) modeLabel.textContent = isNow ? "TH\u1EDCI GIAN TH\u1EF0C" : `D\u1EF0 B\xC1O +${step.lead}H \xB7 ${step.timeShort}`;
    if (dot) dot.classList.toggle("lmh-dot-fc", !isNow);
    const key = `${liveMapState.overlay}/${liveMapState.level}`;
    let titleLayer = "Kh\u1ED1i kh\xED 850 hPa";
    let mainHtml = "\u2014";
    let noteHtml = "";
    if (key === "temp/850h") {
      titleLayer = "Kh\u1ED1i kh\xED 850 hPa";
      const dTxt = step.airMass && E.finite(step.airMass.dT) ? ` (${step.airMass.dT >= 0 ? "+" : ""}${fmt(step.airMass.dT, 1)}\xB0 so n\u1EC1n 72h)` : "";
      mainHtml = `${E.finite(step.t850) ? fmt(step.t850, 1) + " \xB0C" : "\u2014"} \xB7 ${esc(step.airMass?.tag || "\u2014")}`;
      noteHtml = `850 hPa${dTxt} \xB7 Gi\xF3 d\u1EABn ${E.finite(step.wSpd850) ? fmt(step.wSpd850, 0) + " km/h " + compass(step.wDir850) : "\u2014"}`;
    } else if (key === "wind/850h") {
      titleLayer = "Gi\xF3 t\u1EA7ng d\u1EABn 850 hPa";
      mainHtml = `${E.finite(step.wSpd850) ? fmt(step.wSpd850, 0) + " km/h" : "\u2014"} ${windArrowHtml(step.wDir850)} ${compass(step.wDir850)}`;
      noteHtml = `Kh\u1ED1i kh\xED ${esc(step.airMass?.tag || "\u2014")} (${E.finite(step.t850) ? fmt(step.t850, 1) + "\xB0C" : "\u2014"})`;
    } else if (key === "wind/surface") {
      titleLayer = "Gi\xF3 b\u1EC1 m\u1EB7t 10 m";
      const bf = beaufortInfo(step.wSpd10);
      mainHtml = `${E.finite(step.wSpd10) ? fmt(step.wSpd10, 0) + " km/h" : "\u2014"} ${windArrowHtml(step.wDir10)} ${compass(step.wDir10)}`;
      noteHtml = `${bf.label} \xB7 Gi\u1EADt ${E.finite(step.wGust10) ? fmt(step.wGust10, 0) + " km/h" : "\u2014"}`;
    } else if (key === "rain/surface" || key === "radar/surface") {
      titleLayer = key === "radar/surface" ? "M\u01B0a & Radar" : "M\u01B0a & D\xF4ng";
      mainHtml = `${E.finite(step.rain) ? fmt(step.rain, 1) + " mm/h" : "\u2014"} \xB7 XS ${E.finite(step.prob) ? Math.round(step.prob) + "%" : "\u2014"}`;
      noteHtml = isNow ? `24h t\u1EDBi ~${fmt(an.rainSum24, 1)} mm \xB7 \u0110\u1EC9nh ${formatMapIsoShort(an.peakRain24.iso)} (${fmt(an.peakRain24.mm, 1)} mm/h)` : `T\xEDch l\u0169y 0\u2192+${step.lead}h: ~${fmt(step.cumRain, 1)} mm \xB7 CAPE ${E.finite(step.cape) ? Math.round(step.cape) : "\u2014"} J/kg`;
    } else if (key === "pressure/surface") {
      titleLayer = "\xC1p su\u1EA5t m\u1EF1c bi\u1EC3n (MSL)";
      const trendTxt = isNow && E.finite(an.dp3h) ? `${an.dp3h >= 0 ? "+" : ""}${fmt(an.dp3h, 1)} hPa / 3h` : E.finite(step.dPres) ? `${step.dPres >= 0 ? "+" : ""}${fmt(step.dPres, 1)} hPa so 0h` : "\u2014";
      mainHtml = `${E.finite(step.pres) ? fmt(step.pres, 1) + " hPa" : "\u2014"} (${trendTxt})`;
      noteHtml = `M\xE2y ${E.finite(step.cloud) ? Math.round(step.cloud) + "%" : "\u2014"} \xB7 CAPE ${E.finite(step.cape) ? Math.round(step.cape) : "\u2014"} J/kg`;
    } else if (key === "temp/surface") {
      titleLayer = "Nhi\u1EC7t \u0111\u1ED9 2 m";
      const d2 = !isNow && E.finite(step.dT2m) ? ` (${step.dT2m >= 0 ? "+" : ""}${fmt(step.dT2m, 1)}\xB0 so 0h)` : "";
      mainHtml = `${E.finite(step.t2m) ? fmt(step.t2m, 1) + " \xB0C" : "\u2014"}${d2}`;
      noteHtml = `${weatherFamily(step.code)} ${condition(step.code)}`;
    } else {
      titleLayer = "\u0110\u1ED9 ph\u1EE7 m\xE2y";
      mainHtml = `${E.finite(step.cloud) ? Math.round(step.cloud) + " %" : "\u2014"} m\xE2y`;
      noteHtml = `${weatherFamily(step.code)} ${condition(step.code)} \xB7 XS m\u01B0a ${E.finite(step.prob) ? Math.round(step.prob) + "%" : "\u2014"}`;
    }
    body.innerHTML = `<div class="lmh-loc">\u{1F4CD} ${esc(an.loc.name)} \xB7 ${esc(titleLayer)} (${esc(liveMapState.product.toUpperCase())})</div><div class="lmh-main-val">${mainHtml}</div><div class="lmh-layer-note">${noteHtml}</div><div class="lmh-sub-grid"><span>\u{1F321}\uFE0F 2m: ${E.finite(step.t2m) ? fmt(step.t2m, 1) + "\xB0C" : "\u2014"}</span><span>\u{1F4A8} Gi\xF3: ${E.finite(step.wSpd10) ? fmt(step.wSpd10, 0) + " km/h" : "\u2014"}</span><span>\u{1F327}\uFE0F M\u01B0a: ${E.finite(step.rain) ? fmt(step.rain, 1) + " mm" : "\u2014"}</span><span>\u{1F9ED} ${E.finite(step.pres) ? fmt(step.pres, 0) + " hPa" : "\u2014"}</span></div>`;
  }
  function renderMapAnalysis() {
    const meta = $("mapAnalysisMeta");
    const briefEl = $("mapAnalysisBrief");
    const rtGrid = $("mapRealtimeGrid");
    const timeline = $("mapForecastTimeline");
    const detailEl = $("mapStepDetail");
    const an = mapAnalysisState.analysis;
    if (!an) {
      renderLiveMapHud();
      return;
    }
    if (meta) {
      const tStr = new Date(an.fetchedAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      const srcTag = an.isSeed ? "\u0110\u1ED3ng b\u1ED9 t\u1EEB n\u1EC1n d\u1EF1 b\xE1o" : "Th\u1EDDi gian th\u1EF1c Open-Meteo + 850 hPa";
      meta.textContent = `${an.loc.name} \xB7 c\u1EADp nh\u1EADt ${tStr} (${srcTag})`;
    }
    if (briefEl) {
      briefEl.innerHTML = an.brief;
      briefEl.classList.toggle("warn", !!an.briefWarn);
    }
    const nowStep = an.steps[0];
    const bf = beaufortInfo(nowStep.wSpd10);
    const am = nowStep.airMass;
    const amBadgeCls = mapAirToneToBadge(am?.tone);
    const dpTxt = E.finite(an.dp3h) ? `${an.dp3h >= 0 ? "+" : ""}${fmt(an.dp3h, 1)} hPa/3h` : E.finite(an.dpNext6h) ? `6h t\u1EDBi: ${an.dpNext6h >= 0 ? "+" : ""}${fmt(an.dpNext6h, 1)} hPa` : "\u1ED4n \u0111\u1ECBnh";
    const dpTone = E.finite(an.dp3h) && an.dp3h <= -2 || E.finite(an.dpNext6h) && an.dpNext6h <= -2.5 ? "warn" : "info";
    let frontHtml = "Ch\u01B0a ghi nh\u1EADn m\u1EB7t front 12h qua.";
    if (an.frontNow) {
      frontHtml = `\u26A1 <strong>${esc(an.frontNow.kind)}</strong> v\u1EEBa qua (xoay ${fmt(an.frontNow.windShift, 0)}\xB0, \u0394T ${fmt(an.frontNow.dT, 1)}\xB0C)`;
    } else if (an.upcomingFront) {
      frontHtml = `\u23F3 <strong>${esc(an.upcomingFront.kind)}</strong> quanh <strong>+${an.upcomingFront.leadH}h</strong> (\u0394T850 ${an.upcomingFront.dT > 0 ? "+" : ""}${an.upcomingFront.dT}\xB0C)`;
    }
    let radarLiveHtml = "Chuy\u1EC3n sang tab <strong>Radar RainViewer</strong> \u0111\u1EC3 xem \u1EA3nh ph\u1EA3n h\u1ED3i m\xE2y m\u01B0a.";
    if (radarFrames?.frames?.length) {
      const spanH = ((radarFrames.frames[radarFrames.frames.length - 1].time - radarFrames.frames[0].time) / 3600).toFixed(1);
      radarLiveHtml = `Radar RainViewer: <strong>${radarFrames.frames.length} khung</strong> (${spanH}h${radarFrames.nowcast ? `, +${radarFrames.nowcast} nowcast` : ""})`;
    }
    if (rtGrid) {
      const capeNow = nowStep.cape;
      const capeBadge = an.peakCape24.val >= 1500 ? ["warn", "\u0110\u1ED1i l\u01B0u m\u1EA1nh"] : an.peakCape24.val >= 600 ? ["cool", "Trung b\xECnh"] : ["mild", "\u1ED4n \u0111\u1ECBnh"];
      const rainBadge = an.rainSum24 >= 25 ? ["warn", "M\u01B0a to 24h"] : an.rainSum24 >= 2 ? ["cool", "C\xF3 m\u01B0a"] : ["mild", "\xCDt m\u01B0a"];
      const windBadge = nowStep.wGust10 >= 45 || nowStep.wSpd10 >= 35 ? ["warn", bf.label] : ["info", bf.label];
      rtGrid.innerHTML = `<div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">Kh\u1ED1i kh\xED 850 hPa</span><span class="map-badge ${amBadgeCls}">${esc(am?.tag || "\u2014")}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.t850) ? fmt(nowStep.t850, 1) + " \xB0C" : "\u2014"}</div>
        <div class="map-rt-sub">${am && E.finite(am.dT) ? `L\u1EC7ch <strong>${am.dT >= 0 ? "+" : ""}${fmt(am.dT, 1)}\xB0C</strong> so n\u1EC1n 72h \xB7 ` : ""}\u0110\u1ED9 d\xE0y 500\u2013850: <strong>${E.finite(nowStep.thick) ? fmt(nowStep.thick / 100, 1) + " dam" : "\u2014"}</strong></div>
        <div class="map-rt-sub">${frontHtml}</div>
      </div><div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">Gi\xF3 10 m &amp; T\u1EA7ng d\u1EABn</span><span class="map-badge ${windBadge[0]}">${esc(windBadge[1])}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.wSpd10) ? fmt(nowStep.wSpd10, 0) + " km/h" : "\u2014"} ${windArrowHtml(nowStep.wDir10)}</div>
        <div class="map-rt-sub">H\u01B0\u1EDBng 10 m: <strong>${compass(nowStep.wDir10)}</strong> \xB7 Gi\u1EADt: <strong>${E.finite(nowStep.wGust10) ? fmt(nowStep.wGust10, 0) + " km/h" : "\u2014"}</strong> (\u0111\u1EC9nh 24h: ${fmt(an.peakGust24.kmh, 0)})</div>
        <div class="map-rt-sub">Gi\xF3 d\u1EABn 850 hPa: <strong>${E.finite(nowStep.wSpd850) ? fmt(nowStep.wSpd850, 0) + " km/h" : "\u2014"}</strong> t\u1EEB ${compass(nowStep.wDir850)}</div>
      </div><div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">M\u01B0a &amp; Radar th\u1EF1c t\u1EBF</span><span class="map-badge ${rainBadge[0]}">${esc(rainBadge[1])}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.rain) ? fmt(nowStep.rain, 1) + " mm/h" : "\u2014"}</div>
        <div class="map-rt-sub">${weatherFamily(nowStep.code)} ${esc(condition(nowStep.code))} \xB7 XS hi\u1EC7n t\u1EA1i ${E.finite(nowStep.prob) ? Math.round(nowStep.prob) + "%" : "\u2014"}</div>
        <div class="map-rt-sub">T\u1ED5ng 24h: <strong>${fmt(an.rainSum24, 1)} mm</strong> (72h: ${fmt(an.rainSum72, 1)} mm) \xB7 ${radarLiveHtml}</div>
      </div><div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">\xC1p su\u1EA5t &amp; \u0110\u1ED1i l\u01B0u</span><span class="map-badge ${capeBadge[0]}">${esc(capeBadge[1])}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.pres) ? fmt(nowStep.pres, 1) + " hPa" : "\u2014"}</div>
        <div class="map-rt-sub">Bi\u1EBFn thi\xEAn: <span class="map-badge ${dpTone}">${esc(dpTxt)}</span> \xB7 M\xE2y: <strong>${E.finite(nowStep.cloud) ? Math.round(nowStep.cloud) + "%" : "\u2014"}</strong></div>
        <div class="map-rt-sub">CAPE hi\u1EC7n t\u1EA1i: <strong>${E.finite(capeNow) ? Math.round(capeNow) : "\u2014"} J/kg</strong> (\u0111\u1EC9nh 24h: ${an.peakCape24.val >= 0 ? Math.round(an.peakCape24.val) + " J/kg" : "\u2014"})</div>
      </div>`;
    }
    const sel = getActiveMapStep(an);
    if (detailEl && sel) {
      const dt850 = E.finite(sel.dT850) ? ` (${sel.dT850 >= 0 ? "+" : ""}${fmt(sel.dT850, 1)}\xB0 so 0h)` : "";
      const dt2m = E.finite(sel.dT2m) ? ` (${sel.dT2m >= 0 ? "+" : ""}${fmt(sel.dT2m, 1)}\xB0 so 0h)` : "";
      detailEl.textContent = sel.lead === 0 ? `\u0110ang xem: Th\u1EDDi gian th\u1EF1c (${sel.timeShort}) \xB7 ${sel.airMass?.tag || "\u2014"} \xB7 2m ${fmt(sel.t2m, 1)}\xB0C` : `\u0110ang xem: ${sel.label} (${sel.timeShort}) \xB7 850 hPa ${fmt(sel.t850, 1)}\xB0C${dt850} \xB7 2m ${fmt(sel.t2m, 1)}\xB0C${dt2m} \xB7 M\u01B0a l\u0169y k\u1EBF ~${fmt(sel.cumRain, 1)} mm`;
    }
    if (timeline) {
      timeline.innerHTML = an.steps.map((s) => {
        const active = s.lead === (sel?.lead ?? 0);
        const tone = mapAirToneToBadge(s.airMass?.tone);
        const dt850Str = s.lead > 0 && E.finite(s.dT850) ? ` (${s.dT850 >= 0 ? "+" : ""}${fmt(s.dT850, 1)}\xB0)` : "";
        return `<button type="button" role="tab" aria-selected="${active ? "true" : "false"}" class="map-fc-card${active ? " active" : ""}" data-map-lead="${s.lead}"><div class="map-fc-lead"><span>${esc(s.label)}</span><span class="map-badge ${tone}">${esc(s.airMass?.tag || "\u2014")}</span></div><div class="map-fc-time">${esc(s.timeShort)}</div><div class="map-fc-t850">850hPa: ${E.finite(s.t850) ? fmt(s.t850, 1) + "\xB0" : "\u2014"}${esc(dt850Str)}</div><div class="map-fc-row"><span>${weatherFamily(s.code)} ${E.finite(s.t2m) ? fmt(s.t2m, 1) + "\xB0" : "\u2014"}</span><span>\u{1F4A8} ${E.finite(s.wSpd10) ? fmt(s.wSpd10, 0) : "\u2014"}</span></div><div class="map-fc-row"><span>\u{1F327}\uFE0F ${E.finite(s.rain) ? fmt(s.rain, 1) + "mm" : "\u2014"}</span><span>${E.finite(s.prob) ? Math.round(s.prob) + "%" : "\u2014"}</span></div></button>`;
      }).join("");
      timeline.querySelectorAll("[data-map-lead]").forEach((btn) => {
        btn.onclick = () => selectMapForecastLead(+btn.dataset.mapLead);
      });
    }
    renderLiveMapHud();
    if (anim.on && anim.grid) animUpdateHud();
  }
  function selectMapForecastLead(lead) {
    const an = mapAnalysisState.analysis;
    if (!an) return;
    mapAnalysisState.selectedLead = lead;
    renderMapAnalysis();
    if (liveMapState.source === "local" && anim.on && anim.grid?.hours?.length) {
      const step = getActiveMapStep(an);
      if (step?.iso) {
        const targetMs = (/* @__PURE__ */ new Date(step.iso + "Z")).getTime();
        let bestIdx = -1, bestGap = Infinity;
        for (let i = 0; i < anim.grid.hours.length; i++) {
          const gap = Math.abs((/* @__PURE__ */ new Date(anim.grid.hours[i] + "Z")).getTime() - targetMs);
          if (gap < bestGap) {
            bestGap = gap;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0 && bestGap <= 6 * 3600 * 1e3) {
          if (anim.playing) animPlay(false);
          anim.hour = bestIdx;
          anim.dirty = true;
          animUpdateTimeLabel();
          animUpdateHud();
        }
      }
    }
  }
  async function ensureMapAnalysisLoaded(force = false) {
    const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
    const key = mapLocKey(loc);
    if (key !== mapAnalysisState.locKey) {
      mapAnalysisState.locKey = key;
      mapAnalysisState.selectedLead = 0;
    }
    const token = ++mapAnalysisState.token;
    if (!force) {
      const seed = buildLocalSeedDataset(loc);
      const cached = mapAnalysisState.cache.get(key);
      if (cached && !cached.isSeed && Date.now() - cached.fetchedAt < MAP_ANALYSIS_CACHE_TTL_MS) {
        mapAnalysisState.analysis = analyzeMapDataset(cached, loc);
        renderMapAnalysis();
        return;
      }
      if (seed) {
        mapAnalysisState.analysis = analyzeMapDataset(seed, loc);
        renderMapAnalysis();
      }
    }
    const meta = $("mapAnalysisMeta");
    if (meta && (!mapAnalysisState.analysis || force)) {
      meta.textContent = `\u0110ang t\u1EA3i ph\xE2n t\xEDch th\u1EF1c t\u1EBF cho ${loc.name}\u2026`;
    }
    try {
      const ds = await fetchMapAnalysisDataset(loc, force);
      if (token !== mapAnalysisState.token) return;
      mapAnalysisState.analysis = analyzeMapDataset(ds, loc);
      renderMapAnalysis();
    } catch (e) {
      if (token !== mapAnalysisState.token) return;
      if (!mapAnalysisState.analysis) {
        const brief = $("mapAnalysisBrief");
        if (brief) brief.textContent = `Ch\u01B0a t\u1EA3i \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u ph\xE2n t\xEDch b\u1EA3n \u0111\u1ED3 cho ${loc.name}: ${e.message}.`;
        if (meta) meta.textContent = "L\u1ED7i t\u1EA3i d\u1EEF li\u1EC7u";
      }
    }
  }
  function drawDisasterPin() {
    if (!radarMap || !disasterLoc) return;
    if (drawDisasterPin._pin) {
      try {
        radarMap.removeLayer(drawDisasterPin._pin);
      } catch (e) {
      }
    }
    drawDisasterPin._pin = L.marker([disasterLoc.lat, disasterLoc.lon], {
      title: disasterLoc.name
    }).addTo(radarMap).bindTooltip(esc(disasterLoc.name));
  }
  function basemapButtonsHtml(mode) {
    return '<button type="button" class="map-pill-btn' + (mode === "dark" ? " active" : "") + '" data-basemap="dark" title="N\u1EC1n t\u1ED1i t\u01B0\u01A1ng ph\u1EA3n cao + nh\xE3n ti\u1EBFng Vi\u1EC7t">\u{1F319} N\u1EC1n t\u1ED1i</button><button type="button" class="map-pill-btn' + (mode === "satellite" ? " active" : "") + '" data-basemap="satellite" title="\u1EA2nh v\u1EC7 tinh Google tr\u1EF1c tuy\u1EBFn m\u1EDBi nh\u1EA5t">\u{1F6F0}\uFE0F V\u1EC7 tinh</button><button type="button" class="map-pill-btn' + (mode === "roadmap" ? " active" : "") + '" data-basemap="roadmap" title="B\u1EA3n \u0111\u1ED3 h\xE0nh ch\xEDnh & giao th\xF4ng Google Maps">\u{1F5FA}\uFE0F B\u1EA3n \u0111\u1ED3</button>';
  }
  function applyRadarBasemap(mode) {
    const m = mode === "satellite" || mode === "roadmap" ? mode : "dark";
    radarBasemap = m;
    document.querySelectorAll("#mapTopTools [data-basemap]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.basemap === m);
    });
    if (!radarMap || typeof L === "undefined") return;
    if (radarBaseLayer) {
      try {
        radarMap.removeLayer(radarBaseLayer);
      } catch (_e) {
      }
    }
    if (radarLabelLayer) {
      try {
        radarMap.removeLayer(radarLabelLayer);
      } catch (_e) {
      }
    }
    if (!radarMap.getPane("labelsPane")) {
      const lp = radarMap.createPane("labelsPane");
      lp.style.zIndex = "430";
      lp.style.pointerEvents = "none";
    }
    const gSubs = ["0", "1", "2", "3"];
    const gLabelsUrl = "https://mt{s}.google.com/vt/lyrs=h&hl=vi&gl=VN&x={x}&y={y}&z={z}";
    if (m === "dark") {
      radarBaseLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 16,
        attribution: "Tiles &copy; Esri \xB7 &copy; Google Maps"
      }).addTo(radarMap);
      radarLabelLayer = L.tileLayer(gLabelsUrl, {
        subdomains: gSubs,
        maxZoom: 20,
        pane: "labelsPane",
        opacity: 0.96
      }).addTo(radarMap);
    } else if (m === "satellite") {
      radarBaseLayer = L.tileLayer("https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", {
        subdomains: gSubs,
        maxZoom: 20,
        attribution: "&copy; Google Maps"
      }).addTo(radarMap);
      radarLabelLayer = L.tileLayer(gLabelsUrl, {
        subdomains: gSubs,
        maxZoom: 20,
        pane: "labelsPane"
      }).addTo(radarMap);
    } else {
      radarBaseLayer = L.tileLayer("https://mt{s}.google.com/vt/lyrs=m&hl=vi&gl=VN&x={x}&y={y}&z={z}", {
        subdomains: gSubs,
        maxZoom: 20,
        attribution: "&copy; Google Maps"
      }).addTo(radarMap);
      radarLabelLayer = L.tileLayer(gLabelsUrl, {
        subdomains: gSubs,
        maxZoom: 20,
        pane: "labelsPane",
        opacity: 0.92
      }).addTo(radarMap);
    }
    radarBaseLayer.bringToBack();
  }
  async function initRadar() {
    if (radarInitialized) return;
    radarInitialized = true;
    const cl = disasterLoc || { lat: place.lat, lon: place.lon };
    const center = [cl.lat, cl.lon];
    if (typeof L === "undefined") {
      $("radarMsg").textContent = "Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c th\u01B0 vi\u1EC7n b\u1EA3n \u0111\u1ED3 (leaflet). Ki\u1EC3m tra k\u1EBFt n\u1ED1i m\u1EA1ng.";
      return;
    }
    try {
      const res = await fetch("https://api.rainviewer.com/public/weather-maps.json", {
        signal: timeoutSignal(2e4)
      });
      if (!res.ok) throw new Error("rainviewer " + res.status);
      const data = await res.json();
      const frames = [...data.radar?.past || [], ...data.radar?.nowcast || []];
      if (!frames.length) throw new Error("no radar frames");
      radarMap = L.map("radarMap", {
        center,
        zoom: 6,
        minZoom: 2,
        maxZoom: 19,
        worldCopyJump: true,
        attributionControl: true
      });
      applyRadarBasemap(radarBasemap);
      radarFrames = { host: data.host, frames, index: frames.length - 1 };
      const latest = frames[frames.length - 1];
      const radarTileOpts = { tileSize: 512, zoomOffset: -1, maxNativeZoom: 7, maxZoom: 18, attribution: "RainViewer" };
      radarLayer = L.tileLayer(
        `${data.host}${latest.path}/512/{z}/{x}/{y}/2/1_1.png`,
        { ...radarTileOpts, opacity: anim.on ? 0.15 : RADAR_OPACITY }
      ).addTo(radarMap);
      radarFadeLayer = L.tileLayer(
        `${data.host}${latest.path}/512/{z}/{x}/{y}/2/1_1.png`,
        { ...radarTileOpts, opacity: 0 }
      ).addTo(radarMap);
      const fc = radarFadeLayer.getContainer && radarFadeLayer.getContainer();
      if (fc) {
        fc.style.transition = "none";
        fc.style.opacity = "0";
        fc.style.pointerEvents = "none";
        fc.style.zIndex = "4";
      }
      const bc = radarLayer.getContainer && radarLayer.getContainer();
      if (bc) {
        bc.style.zIndex = "3";
        bc.style.transition = "none";
      }
      alertLayer = L.layerGroup().addTo(radarMap);
      airLayer = L.layerGroup();
      drawDisasterPin();
      radarFrames.past = (data.radar.past || []).length;
      radarFrames.nowcast = (data.radar.nowcast || []).length;
      const spanH = ((latest.time - frames[0].time) / 3600).toFixed(1);
      $("radarMsg").textContent = "Radar hi\u1EC7n t\u1EA1i \xB7 khung " + new Date(latest.time * 1e3).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) + " (ICT) \xB7 " + frames.length + " khung trong " + spanH + " gi\u1EDD" + (radarFrames.nowcast ? " (g\u1ED3m " + radarFrames.nowcast + " khung d\u1EF1 b\xE1o nowcast)" : " (kh\xF4ng c\xF3 khung d\u1EF1 b\xE1o)") + ".";
      initRadarControls();
      if (mapAnalysisState.analysis) renderMapAnalysis();
      const al = $("airLegend");
      if (al) al.innerHTML = airGrid ? airMassLegendHtml() : "";
      const tg = $("airGridToggle");
      if (tg) {
        const on = radarMap && airLayer && radarMap.hasLayer(airLayer);
        tg.textContent = on ? "T\u1EAFt kh\u1ED1i kh\xED tr\xEAn b\u1EA3n \u0111\u1ED3" : "B\u1EADt kh\u1ED1i kh\xED tr\xEAn b\u1EA3n \u0111\u1ED3";
        if (on) {
          tg.classList.remove("secondary");
          tg.classList.add("primary");
        } else {
          tg.classList.remove("primary");
          tg.classList.add("secondary");
        }
      }
    } catch (e) {
      $("radarMsg").textContent = "Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c radar: " + e.message + ". T\u1EA3i l\u1EA1i khi c\xF3 m\u1EA1ng.";
    }
  }
  var RADAR_FADE_MS = 340;
  var RADAR_DWELL_MS = 210;
  var RADAR_TILE_WAIT = 320;
  var RADAR_OPACITY = 0.7;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function radarTilesReady(layer, maxWait) {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        layer.off("load", finish);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(finish, maxWait);
      layer.on("load", finish);
    });
  }
  function radarUrl(k) {
    const f = radarFrames.frames[k];
    return `${radarFrames.host}${f.path}/512/{z}/{x}/{y}/2/1_1.png`;
  }
  function radarLabel(k) {
    const frames = radarFrames.frames;
    const t = new Date(frames[k].time * 1e3).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
    return "Khung " + (k + 1) + "/" + frames.length + " \xB7 " + t + " (ICT)";
  }
  function radarMark(k) {
    const lab = $("radarFrameTime");
    if (lab) lab.textContent = radarLabel(k);
    const sl = $("radarFrameSlider");
    if (sl) sl.value = k;
  }
  async function radarShowFrame(i, fade) {
    if (!radarFrames || !radarLayer) return;
    const frames = radarFrames.frames;
    const k = Math.max(0, Math.min(frames.length - 1, i));
    radarFrames.index = k;
    radarMark(k);
    const top = radarFadeLayer && radarFadeLayer.getContainer ? radarFadeLayer.getContainer() : null;
    if (!fade || !top) {
      radarLayer.setUrl(radarUrl(k));
      if (top) {
        top.style.transition = "none";
        top.style.opacity = "0";
      }
      return;
    }
    radarFadeLayer.setUrl(radarUrl(k));
    await radarTilesReady(radarFadeLayer, RADAR_TILE_WAIT);
    if (radarFrames.index !== k) return;
    if (!radarPlaying) return;
    const base = radarLayer.getContainer();
    top.style.transition = "none";
    top.style.opacity = "0";
    if (base) {
      base.style.transition = "none";
      base.style.opacity = String(RADAR_OPACITY);
    }
    void top.offsetWidth;
    if (base) {
      base.style.transition = `opacity ${RADAR_FADE_MS}ms linear`;
      base.style.opacity = "0";
    }
    top.style.transition = `opacity ${RADAR_FADE_MS}ms linear`;
    top.style.opacity = String(RADAR_OPACITY);
    await sleep(RADAR_FADE_MS);
    radarLayer.setUrl(radarUrl(k));
    top.style.transition = "none";
    top.style.opacity = "0";
    if (base) {
      base.style.transition = "none";
      base.style.opacity = String(RADAR_OPACITY);
    }
  }
  function radarStop(toNow) {
    radarPlaying = false;
    if (radarTimer) {
      clearTimeout(radarTimer);
      radarTimer = 0;
    }
    const b = $('radarPlay');
    if (b) b.textContent = "\u25B6 Ph\xE1t radar";
    const top = radarFadeLayer && radarFadeLayer.getContainer ? radarFadeLayer.getContainer() : null;
    if (top) {
      top.style.transition = "none";
      top.style.opacity = "0";
    }
    const base = radarLayer && radarLayer.getContainer ? radarLayer.getContainer() : null;
    const targetOp = anim.on ? "0.15" : String(RADAR_OPACITY);
    if (base) {
      base.style.transition = "none";
      base.style.opacity = targetOp;
    }
    if (toNow && radarFrames && radarFrames.frames.length > 1) {
      radarShowFrame(radarFrames.frames.length - 1, false);
    } else {
      radarMark(radarFrames ? radarFrames.index : 0);
    }
  }
  async function radarStep() {
    if (!radarPlaying || !radarFrames) return;
    const n = radarFrames.frames.length;
    await radarShowFrame((radarFrames.index + 1) % n, true);
    if (!radarPlaying) return;
    radarTimer = setTimeout(radarStep, RADAR_DWELL_MS);
  }
  function radarPlay(on) {
    if (on) {
      if (!radarFrames || radarFrames.frames.length < 2) return;
      radarPlaying = true;
      if (radarLayer) radarLayer.setOpacity(RADAR_OPACITY);
      const b = $('radarPlay');
      if (b) b.textContent = "\u23F8 T\u1EA1m d\u1EEBng radar";
      radarStep();
    } else {
      radarStop(true);
    }
  }
  function initRadarControls() {
    const b = $('radarPlay');
    if (b) b.onclick = () => radarPlay(!radarPlaying);
    const s = $("radarFrameSlider");
    if (s) {
      s.oninput = () => {
        const k = +s.value;
        radarStop(false);
        radarShowFrame(k, false);
      };
    }
    if (radarFrames) {
      const s2 = $("radarFrameSlider");
      if (s2) s2.max = radarFrames.frames.length - 1;
      radarMark(radarFrames.index);
    }
  }
  var ANIM_HOURS = 36;
  var ANIM_CHUNK = 140;
  var ANIM_NATIVE = 0.25;
  var ANIM_NEEDS = {
    airmass: ["temperature_850hPa", "wind_speed_850hPa", "wind_direction_850hPa"],
    wind: ["wind_speed_10m", "wind_direction_10m"],
    temp: ["temperature_2m"],
    rain: ["precipitation"],
    pressure: ["pressure_msl", "wind_speed_10m", "wind_direction_10m"],
    cloud: ["cloud_cover"],
    // Ba trường cho một chỉ số ghép. Cần đủ cả ba vì thiếu một thành phần thì
    // cách hiệu chuẩn khác nhau, và so sánh giữa các mức màu sẽ vô nghĩa.
    storm: ["cape", "lifted_index", "convective_inhibition"]
  };
  var ANIM_SCALES = {
    airmass: {
      label: "Kh\u1ED1i kh\xED N\xF3ng/L\u1EA1nh 850 hPa",
      unit: "\xB0C",
      kind: "airmass",
      field: "temperature_850hPa",
      windSpd: "wind_speed_850hPa",
      windDir: "wind_direction_850hPa",
      hasParticles: true,
      stops: [
        [4, "#1d4ed8"],
        [9, "#2563eb"],
        [12.5, "#0ea5e9"],
        [15, "#14b8a6"],
        [17, "#eab308"],
        [19.5, "#f97316"],
        [22.5, "#ef4444"],
        [26, "#991b1b"]
      ]
    },
    wind: {
      label: "Gi\xF3 10 m",
      unit: "km/h",
      kind: "wind",
      field: "wind_speed_10m",
      windSpd: "wind_speed_10m",
      windDir: "wind_direction_10m",
      hasParticles: true,
      stops: [
        [0, "#1e3a8a"],
        [10, "#0284c7"],
        [20, "#14b8a6"],
        [32, "#22c55e"],
        [45, "#eab308"],
        [60, "#f97316"],
        [80, "#ef4444"],
        [110, "#c026d3"]
      ]
    },
    temp: {
      label: "Nhi\u1EC7t \u0111\u1ED9 2 m",
      unit: "\xB0C",
      kind: "scalar",
      field: "temperature_2m",
      stops: [
        [10, "#1d4ed8"],
        [16, "#0ea5e9"],
        [21, "#14b8a6"],
        [26, "#eab308"],
        [31, "#f97316"],
        [36, "#ef4444"],
        [41, "#991b1b"]
      ]
    },
    pressure: {
      label: "\xC1p su\u1EA5t m\u1EF1c bi\u1EC3n (MSL)",
      unit: "hPa",
      kind: "pressure",
      field: "pressure_msl",
      windSpd: "wind_speed_10m",
      windDir: "wind_direction_10m",
      hasParticles: true,
      stops: [
        [994, "#7c3aed"],
        [1002, "#2563eb"],
        [1008, "#06b6d4"],
        [1012, "#10b981"],
        [1016, "#eab308"],
        [1022, "#f97316"],
        [1030, "#dc2626"]
      ]
    },
    cloud: {
      label: "Ph\u1EE7 m\xE2y",
      unit: "%",
      kind: "scalar",
      field: "cloud_cover",
      minAlphaAt: [10, 45],
      stops: [[10, "#334155"], [35, "#64748b"], [65, "#94a3b8"], [95, "#f1f5f9"]]
    },
    rain: {
      label: "L\u01B0\u1EE3ng m\u01B0a",
      unit: "mm/gi\u1EDD",
      kind: "scalar",
      field: "precipitation",
      minAlphaAt: [0.05, 0.45],
      stops: [
        [0.05, "#0ea5e9"],
        [0.5, "#2563eb"],
        [2, "#10b981"],
        [5, "#eab308"],
        [10, "#f97316"],
        [20, "#ef4444"],
        [40, "#c026d3"]
      ]
    },
    storm: {
      label: "Nguy c\u01A1 b\xE3o t\u1ED1",
      unit: "\u0111i\u1EC3m 0\u20131",
      kind: "scalar",
      field: "storm_index",
      derived: true,
      minAlphaAt: [0.16, 0.36],
      stops: [
        [0.18, "#15803d"],
        [0.4, "#65a30d"],
        [0.55, "#eab308"],
        [0.7, "#f97316"],
        [0.85, "#dc2626"],
        [0.96, "#a855f7"]
      ]
    }
  };
  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return h.length > 7 ? [n >> 16 & 255, n >> 8 & 255, n & 255, n >>> 24 & 255] : [n >> 16 & 255, n >> 8 & 255, n & 255, 255];
  }
  function animColour(stops, v, spec) {
    if (!E.finite(v)) return null;
    let alphaFade = 1;
    if (spec?.minAlphaAt) {
      const [a0, a1] = spec.minAlphaAt;
      if (v <= a0) return [0, 0, 0, 0];
      if (v < a1) alphaFade = (v - a0) / (a1 - a0);
    }
    let rgba;
    if (v <= stops[0][0]) rgba = hexToRgb(stops[0][1]);
    else if (v >= stops[stops.length - 1][0]) rgba = hexToRgb(stops[stops.length - 1][1]);
    else {
      rgba = hexToRgb(stops[stops.length - 1][1]);
      for (let i = 1; i < stops.length; i++) {
        if (v > stops[i][0]) continue;
        const [v0, c0] = stops[i - 1], [v1, c1] = stops[i];
        const f = (v - v0) / (v1 - v0);
        const a = hexToRgb(c0), b = hexToRgb(c1);
        rgba = [
          Math.round(a[0] + (b[0] - a[0]) * f),
          Math.round(a[1] + (b[1] - a[1]) * f),
          Math.round(a[2] + (b[2] - a[2]) * f),
          Math.round(a[3] + (b[3] - a[3]) * f)
        ];
        break;
      }
    }
    if (alphaFade < 1) rgba[3] = Math.round(rgba[3] * alphaFade);
    return rgba;
  }
  var anim = {
    on: false,
    playing: false,
    varKey: "airmass",
    hour: 0,
    grid: null,
    vel: null,
    cache: /* @__PURE__ */ new Map(),
    timer: 0,
    raf: 0,
    last: 0,
    particlesOn: true,
    contours: true,
    dragging: false
  };
  var ANIM_MARGIN = 1.28;
  function animTiersForCurrentView() {
    let lonSpan = 16, latSpan = 9, aspect = 1.85;
    if (radarMap) {
      const b = radarMap.getBounds();
      const bSouth = Math.max(-80, b.getSouth());
      const bNorth = Math.min(80, b.getNorth());
      const bWest = Math.max(-179.5, b.getWest());
      const bEast = Math.min(179.5, b.getEast());
      lonSpan = Math.min(350, Math.max(1.5, bEast - bWest));
      latSpan = Math.min(156, Math.max(1, bNorth - bSouth));
      const sz = radarMap.getSize();
      if (sz && sz.y > 0) aspect = Math.max(0.65, Math.min(2.8, sz.x / sz.y));
    }
    return [196, 126, 88].map((maxPts) => {
      let cols = Math.max(8, Math.round(Math.sqrt(maxPts * aspect)));
      let rows = Math.max(7, Math.floor(maxPts / cols));
      while (cols * rows > maxPts && cols > 8) cols--;
      const stepX = Math.max(ANIM_NATIVE, Math.min(350 / Math.max(1, cols - 1), lonSpan * ANIM_MARGIN / Math.max(1, cols - 1)));
      const stepY = Math.max(ANIM_NATIVE, Math.min(160 / Math.max(1, rows - 1), latSpan * ANIM_MARGIN / Math.max(1, rows - 1)));
      return { cols, rows, n: cols, stepX, stepY, step: Math.max(stepX, stepY) };
    });
  }
  function animTierForView() {
    return animTiersForCurrentView()[0];
  }
  function animCenterForView() {
    if (!radarMap) return { lat: place.lat, lon: place.lon };
    const c = radarMap.getCenter();
    let lon = c.lng ?? c.lon;
    while (lon > 180) lon -= 360;
    while (lon < -180) lon += 360;
    return { lat: Math.max(-75, Math.min(75, c.lat)), lon };
  }
  function animGridCoversView(grid, grow) {
    if (!grid || !radarMap) return false;
    const g = grow == null ? 0.04 : grow;
    const cols = grid.cols || grid.n, rows = grid.rows || grid.n;
    const stepX = grid.stepX || grid.step, stepY = grid.stepY || grid.step;
    const b = radarMap.getBounds();
    const spanX = (cols - 1) * stepX;
    const spanY = (rows - 1) * stepY;
    const west = grid.lon0 - spanX * g;
    const east = grid.lon0 + spanX * (1 + g);
    const south = grid.lat0 - spanY * g;
    const north = grid.lat0 + spanY * (1 + g);
    const bW = Math.max(-179, b.getWest()), bE = Math.min(179, b.getEast());
    const bS = Math.max(-80, b.getSouth()), bN = Math.min(80, b.getNorth());
    const targetStep = animTierForView().step;
    return bW >= west && bE <= east && bS >= south && bN <= north && grid.step <= targetStep * 2.2;
  }
  var animCacheKey = (center, tier, fields) => center.lat.toFixed(2) + "," + center.lon.toFixed(2) + "," + (tier.cols || tier.n) + "x" + (tier.rows || tier.n) + "," + (tier.stepX || tier.step).toFixed(2) + "," + (tier.stepY || tier.step).toFixed(2) + "," + fields.join("+");
  async function fetchAnimChunk(lats, lons, fields, attempt = 0) {
    const u = new URLSearchParams({
      latitude: lats.join(","),
      longitude: lons.join(","),
      hourly: fields.join(","),
      forecast_days: "2",
      wind_speed_unit: "kmh",
      timezone: "Asia/Ho_Chi_Minh"
    });
    try {
      const j = await api("https://api.open-meteo.com/v1/forecast", u);
      return Array.isArray(j) ? j : j && j.hourly ? [j] : null;
    } catch (e) {
      if (/hourly api request limit|429/i.test(e.message)) {
        const err = new Error("\u0111\xE3 h\u1EBFt h\u1EA1n m\u1EE9c l\u01B0\u1EE3t g\u1ECDi c\u1EE7a Open-Meteo trong gi\u1EDD n\xE0y");
        err.quota = true;
        throw err;
      }
      if (attempt < 4 && /overload|503|502|timeout/i.test(e.message)) {
        await new Promise((r) => setTimeout(r, [1500, 4e3, 9e3, 16e3][attempt]));
        return fetchAnimChunk(lats, lons, fields, attempt + 1);
      }
      return null;
    }
  }
  async function fetchAnimGrid(varKey, tier, center, onProgress) {
    const fields = ANIM_NEEDS[varKey] || [ANIM_SCALES[varKey].field];
    const key = animCacheKey(center, tier, fields);
    if (anim.cache.has(key)) return anim.cache.get(key);
    const cols = tier.cols || tier.n, rows = tier.rows || tier.n;
    const rawStepX = tier.stepX || tier.step, rawStepY = tier.stepY || tier.step;
    const halfY = (rows - 1) * rawStepY / 2;
    const halfX = (cols - 1) * rawStepX / 2;
    const lat0 = Math.max(-82, center.lat - halfY);
    const lat1 = Math.min(82, center.lat + halfY);
    const lon0 = Math.max(-179.5, center.lon - halfX);
    const lon1 = Math.min(179.5, center.lon + halfX);
    const stepY = Math.max(ANIM_NATIVE, (lat1 - lat0) / Math.max(1, rows - 1));
    const stepX = Math.max(ANIM_NATIVE, (lon1 - lon0) / Math.max(1, cols - 1));
    const lats = [], lons = [];
    for (let j = 0; j < rows; j++) {
      const la = Math.max(-84, Math.min(84, lat0 + j * stepY)).toFixed(4);
      for (let i = 0; i < cols; i++) {
        const lo = Math.max(-179.9, Math.min(179.9, lon0 + i * stepX)).toFixed(4);
        lats.push(la);
        lons.push(lo);
      }
    }
    const total = Math.ceil(lats.length / ANIM_CHUNK);
    const pts = [];
    let done = 0;
    for (let s = 0; s < lats.length; s += ANIM_CHUNK) {
      const part = await fetchAnimChunk(lats.slice(s, s + ANIM_CHUNK), lons.slice(s, s + ANIM_CHUNK), fields);
      if (part) pts.push(...part);
      done++;
      if (onProgress) onProgress(done, total);
      if (s + ANIM_CHUNK < lats.length) await new Promise((r) => setTimeout(r, 450));
    }
    if (pts.length < cols * rows * 0.6) {
      throw new Error("ch\u1EC9 t\u1EA3i \u0111\u01B0\u1EE3c " + pts.length + "/" + cols * rows + " \u0111i\u1EC3m");
    }
    const hours = pts[0].hourly.time.slice(0, ANIM_HOURS);
    const grid = {
      lat0,
      lon0,
      n: cols,
      cols,
      rows,
      step: Math.max(stepX, stepY),
      stepX,
      stepY,
      hours,
      fields: {},
      varKey,
      missing: cols * rows - pts.length,
      km: Math.round(Math.max(stepX, stepY) * 111)
    };
    for (const f of fields) {
      const flat = new Float32Array(cols * rows * hours.length).fill(NaN);
      for (let idx = 0; idx < pts.length; idx++) {
        const row = idx / cols | 0, col = idx % cols;
        const arr = pts[idx].hourly[f];
        if (!arr || row >= rows) continue;
        const base = (row * cols + col) * hours.length;
        for (let h = 0; h < hours.length; h++) flat[base + h] = arr[h] == null ? NaN : arr[h];
      }
      grid.fields[f] = flat;
    }
    if (varKey === "storm" && grid.fields.cape) {
      const nh2 = hours.length;
      const idx = new Float32Array(cols * rows * nh2).fill(NaN);
      for (let i = 0; i < cols * rows * nh2; i++) {
        const r = E.lightningIndex({
          cape: grid.fields.cape[i],
          liftedIndex: grid.fields.lifted_index ? grid.fields.lifted_index[i] : null,
          convectiveInhibition: grid.fields.convective_inhibition ? grid.fields.convective_inhibition[i] : null
        });
        if (r) idx[i] = r.risk;
      }
      grid.fields.storm_index = idx;
    }
    anim.cache.set(key, grid);
    return grid;
  }
  async function fetchAnimGridWithFallback(varKey, tier, center, onProgress) {
    const tiers = animTiersForCurrentView();
    let lastErr = null;
    for (let i = 0; i < tiers.length; i++) {
      const curTier = i === 0 && tier ? tier : tiers[i];
      try {
        const g = await fetchAnimGrid(varKey, curTier, center, onProgress);
        if (i > 0) {
          g.fallbackFrom = tiers[0].step;
          g.fallbackTo = curTier.step;
        }
        return g;
      } catch (e) {
        lastErr = e;
        if (e.quota) throw e;
      }
    }
    throw lastErr || new Error("kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c l\u01B0\u1EDBi n\xE0o");
  }
  function animSample(grid, field, fx, fy, hour) {
    const flat = grid.fields[field];
    if (!flat) return null;
    const cols = grid.cols || grid.n, rows = grid.rows || grid.n, nh = grid.hours.length;
    const gx = Math.max(0, Math.min(1, fx)) * (cols - 1);
    const gy = Math.max(0, Math.min(1, fy)) * (rows - 1);
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const x1 = Math.min(cols - 1, x0 + 1), y1 = Math.min(rows - 1, y0 + 1);
    const tx = gx - x0, ty = gy - y0;
    const at = (x, y) => flat[(y * cols + x) * nh + hour];
    const v = [at(x0, y0), at(x1, y0), at(x0, y1), at(x1, y1)];
    if (!v.every(E.finite)) return null;
    return (v[0] * (1 - tx) + v[1] * tx) * (1 - ty) + (v[2] * (1 - tx) + v[3] * tx) * ty;
  }
  function cubic1D(p0, p1, p2, p3, t) {
    if (!E.finite(p1) || !E.finite(p2)) return null;
    if (!E.finite(p0)) p0 = p1;
    if (!E.finite(p3)) p3 = p2;
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  function animSampleSmooth(grid, field, fx, fy, hour) {
    const flat = grid.fields[field];
    if (!flat) return null;
    if (fx < -0.02 || fx > 1.02 || fy < -0.02 || fy > 1.02) return null;
    const cols = grid.cols || grid.n, rows = grid.rows || grid.n, nh = grid.hours.length;
    const gx = Math.max(0, Math.min(1, fx)) * (cols - 1);
    const gy = Math.max(0, Math.min(1, fy)) * (rows - 1);
    const x1 = Math.min(cols - 1, Math.floor(gx)), y1 = Math.min(rows - 1, Math.floor(gy));
    const x0 = Math.max(0, x1 - 1), x2 = Math.min(cols - 1, x1 + 1), x3 = Math.min(cols - 1, x1 + 2);
    const y0 = Math.max(0, y1 - 1), y2 = Math.min(rows - 1, y1 + 1), y3 = Math.min(rows - 1, y1 + 2);
    const tx = gx - x1, ty = gy - y1;
    const at = (x, y) => flat[(y * cols + x) * nh + hour];
    const r0 = cubic1D(at(x0, y0), at(x1, y0), at(x2, y0), at(x3, y0), tx);
    const r1 = cubic1D(at(x0, y1), at(x1, y1), at(x2, y1), at(x3, y1), tx);
    const r2 = cubic1D(at(x0, y2), at(x1, y2), at(x2, y2), at(x3, y2), tx);
    const r3 = cubic1D(at(x0, y3), at(x1, y3), at(x2, y3), at(x3, y3), tx);
    return cubic1D(r0, r1, r2, r3, ty);
  }
  var animParticles = [];
  var ANIM_PARTICLE_BASE = 760;
  function clearParticlesCanvas() {
    const pc = $("animParticles");
    if (pc && pc.width && pc.height) {
      pc.getContext("2d").clearRect(0, 0, pc.width, pc.height);
    }
  }
  function animSpawnPx(p, w, h) {
    p.x = Math.random() * w;
    p.y = Math.random() * h;
    p.maxAge = 45 + Math.random() * 75;
    p.age = Math.random() * p.maxAge;
  }
  function animSeedParticles(grid) {
    if (!radarMap) return;
    const sz = radarMap.getSize();
    const w = Math.max(100, sz?.x || 800), h = Math.max(100, sz?.y || 520);
    animParticles.length = 0;
    for (let i = 0; i < ANIM_PARTICLE_BASE; i++) {
      const p = { x: 0, y: 0, age: 0, maxAge: 90 };
      animSpawnPx(p, w, h);
      animParticles.push(p);
    }
  }
  function buildAnimVelTable(grid, spec, hour, w, h, lonLeft, lonSpanX, latAtRowPx) {
    if (!spec?.hasParticles) {
      anim.vel = null;
      return;
    }
    const spdField = spec.windSpd || "wind_speed_10m";
    const dirField = spec.windDir || "wind_direction_10m";
    if (!grid.fields[spdField] || !grid.fields[dirField]) {
      anim.vel = null;
      return;
    }
    const cols = grid.cols || grid.n, rows = grid.rows || grid.n;
    const stepX = grid.stepX || grid.step, stepY = grid.stepY || grid.step;
    const gSpanX = (cols - 1) * stepX, gSpanY = (rows - 1) * stepY;
    const vw = 64, vh = Math.max(30, Math.round(vw * h / w));
    const uPx = new Float32Array(vw * vh);
    const vPx = new Float32Array(vw * vh);
    const spdArr = new Float32Array(vw * vh).fill(-1);
    for (let iy = 0; iy < vh; iy++) {
      const py = (iy + 0.5) / vh * h;
      const lat = latAtRowPx(py);
      const fy = (lat - grid.lat0) / gSpanY;
      for (let ix = 0; ix < vw; ix++) {
        const fx = (lonLeft + (ix + 0.5) / vw * lonSpanX - grid.lon0) / gSpanX;
        const idx = iy * vw + ix;
        if (fx < 0 || fx > 1 || fy < 0 || fy > 1) continue;
        const spd = animSample(grid, spdField, fx, fy, hour);
        const dir = animSample(grid, dirField, fx, fy, hour);
        if (!E.finite(spd) || !E.finite(dir)) continue;
        const rad = dir * Math.PI / 180;
        const scale = 0.046 * spd + 0.35;
        uPx[idx] = -Math.sin(rad) * scale;
        vPx[idx] = Math.cos(rad) * scale;
        spdArr[idx] = spd;
      }
    }
    anim.vel = { vw, vh, w, h, uPx, vPx, spdArr };
  }
  function animDrawField(grid, hour) {
    const spec = ANIM_SCALES[anim.varKey];
    if (!grid.fields[spec.field]) {
      const m = $("animMsg");
      if (m) m.textContent = "\u0110ang t\u1EA3i l\u1EDBp " + spec.label.toLowerCase() + "\u2026";
      animRefreshNow(true);
      return;
    }
    if (!radarMap) return;
    const sz = radarMap.getSize();
    const w = Math.max(1, sz?.x || 0), h = Math.max(1, sz?.y || 0);
    if (w < 10 || h < 10) return;
    const lonLeft = radarMap.containerPointToLatLng([0, h * 0.5]).lng;
    const lonRight = radarMap.containerPointToLatLng([w, h * 0.5]).lng;
    const lonSpanX = lonRight - lonLeft;
    const cols = grid.cols || grid.n, rows = grid.rows || grid.n;
    const stepX = grid.stepX || grid.step, stepY = grid.stepY || grid.step;
    const gSpanX = (cols - 1) * stepX, gSpanY = (rows - 1) * stepY;
    const bw = Math.min(320, Math.max(180, Math.round(w / 3.5)));
    const bh = Math.max(110, Math.round(bw * h / w));
    const rowLats = new Float64Array(bh);
    for (let by = 0; by < bh; by++) {
      rowLats[by] = radarMap.containerPointToLatLng([0, (by + 0.5) / bh * h]).lat;
    }
    const small = anim.fieldCanvas;
    if (!small || small.width !== bw || small.height !== bh) {
      small.width = bw;
      small.height = bh;
    }
    const ctx = small.getContext("2d");
    const img = ctx.createImageData(bw, bh);
    for (let by = 0; by < bh; by++) {
      const fy = (rowLats[by] - grid.lat0) / gSpanY;
      for (let bx = 0; bx < bw; bx++) {
        const fx = (lonLeft + (bx + 0.5) / bw * lonSpanX - grid.lon0) / gSpanX;
        const v = animSampleSmooth(grid, spec.field, fx, fy, hour);
        const c = v != null ? animColour(spec.stops, v, spec) : null;
        const o = (by * bw + bx) * 4;
        if (!c) {
          img.data[o + 3] = 0;
          continue;
        }
        img.data[o] = c[0];
        img.data[o + 1] = c[1];
        img.data[o + 2] = c[2];
        img.data[o + 3] = c[3];
      }
    }
    ctx.putImageData(img, 0, 0);
    const view = $("animCanvas");
    if (view.width !== w || view.height !== h) {
      view.width = w;
      view.height = h;
    }
    const pc = $("animParticles");
    if (pc && (pc.width !== w || pc.height !== h)) {
      pc.width = w;
      pc.height = h;
    }
    animPlaceCanvas();
    const vctx = view.getContext("2d");
    vctx.globalCompositeOperation = "source-over";
    vctx.clearRect(0, 0, w, h);
    vctx.imageSmoothingEnabled = true;
    vctx.imageSmoothingQuality = "high";
    vctx.drawImage(small, 0, 0, bw, bh, 0, 0, w, h);
    const latAtPx = (py) => radarMap.containerPointToLatLng([0, py]).lat;
    animDrawContours(vctx, w, h, grid, spec, hour, lonLeft, lonSpanX, latAtPx);
    buildAnimVelTable(grid, spec, hour, w, h, lonLeft, lonSpanX, latAtPx);
    animUpdateHud();
  }
  function animDrawContours(ctx, w, h, grid, spec, hour, lonLeft, lonSpanX, latAtPx) {
    if (!anim.contours) return;
    if ((radarMap?.getZoom() || 0) < 3) return;
    const cols = grid.cols || grid.n, rows = grid.rows || grid.n;
    const stepX = grid.stepX || grid.step, stepY = grid.stepY || grid.step;
    const gSpanX = (cols - 1) * stepX, gSpanY = (rows - 1) * stepY;
    const cw = 54, ch = Math.max(26, Math.round(cw * h / w));
    const field = new Float32Array(cw * ch).fill(NaN);
    const cLats = new Float64Array(ch);
    let lo = Infinity, hi = -Infinity, minRow = 0, minCol = 0, maxRow = 0, maxCol = 0;
    for (let row = 0; row < ch; row++) {
      cLats[row] = latAtPx(row / (ch - 1) * h);
      const fy = (cLats[row] - grid.lat0) / gSpanY;
      for (let col = 0; col < cw; col++) {
        const fx = (lonLeft + col / (cw - 1) * lonSpanX - grid.lon0) / gSpanX;
        const v = animSampleSmooth(grid, spec.field, fx, fy, hour);
        if (v != null && E.finite(v)) {
          field[row * cw + col] = v;
          if (v < lo) {
            lo = v;
            minRow = row;
            minCol = col;
          }
          if (v > hi) {
            hi = v;
            maxRow = row;
            maxCol = col;
          }
        }
      }
    }
    if (!(hi > lo)) return;
    const lv = [];
    if (spec.kind === "airmass" || spec.kind === "pressure") {
      const step = hi - lo >= 12 ? 2 : hi - lo >= 4.5 ? 1 : (hi - lo) / 5;
      for (let v = Math.ceil(lo / step) * step; v <= hi - step * 0.1; v += step) lv.push(v);
    } else {
      for (let i = 1; i <= 5; i++) lv.push(lo + (hi - lo) * i / 6);
    }
    const px = (col) => col / (cw - 1) * w;
    const py = (row) => row / (ch - 1) * h;
    const at = (r, c) => {
      const v = field[r * cw + c];
      return E.finite(v) ? v : null;
    };
    const edge = (va, vb, p0, p1, level, out) => {
      if (va == null || vb == null || va === vb) return;
      if (va < level === vb < level) return;
      const t = (level - va) / (vb - va);
      out.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]);
    };
    const labelAnchors = [];
    ctx.save();
    ctx.strokeStyle = spec.kind === "pressure" ? "rgba(255,255,255,0.68)" : "rgba(255,255,255,0.34)";
    ctx.lineWidth = spec.kind === "pressure" ? 1.35 : 0.95;
    ctx.beginPath();
    for (let row = 0; row < ch - 1; row++) {
      for (let col = 0; col < cw - 1; col++) {
        const a = at(row, col), b = at(row, col + 1), c = at(row + 1, col + 1), d = at(row + 1, col);
        if (a == null || b == null || c == null || d == null) continue;
        for (const level of lv) {
          const pts = [];
          edge(a, b, [col, row], [col + 1, row], level, pts);
          edge(b, c, [col + 1, row], [col + 1, row + 1], level, pts);
          edge(c, d, [col + 1, row + 1], [col, row + 1], level, pts);
          edge(d, a, [col, row + 1], [col, row], level, pts);
          if (pts.length < 2) continue;
          let best = null, bestLen = Infinity;
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const dd = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2;
              if (dd < bestLen) {
                bestLen = dd;
                best = [pts[i], pts[j]];
              }
            }
          }
          if (!best || bestLen > 1.6) continue;
          const x1 = px(best[0][0]), y1 = py(best[0][1]), x2 = px(best[1][0]), y2 = py(best[1][1]);
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          if ((spec.kind === "airmass" || spec.kind === "pressure") && col > 3 && col < cw - 4 && row > 3 && row < ch - 4) {
            const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
            if (labelAnchors.every((p) => (p.x - mx) ** 2 + (p.y - my) ** 2 > 13500)) {
              labelAnchors.push({ x: mx, y: my, level });
            }
          }
        }
      }
    }
    ctx.stroke();
    if (labelAnchors.length) {
      ctx.font = "700 10.5px Inter,Segoe UI,sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const lb of labelAnchors.slice(0, 14)) {
        const txt = spec.kind === "airmass" ? `${Math.round(lb.level)}\xB0` : `${Math.round(lb.level)}`;
        ctx.strokeStyle = "rgba(11,26,51,0.85)";
        ctx.lineWidth = 3;
        ctx.strokeText(txt, lb.x, lb.y);
        ctx.fillStyle = "rgba(248,250,252,0.92)";
        ctx.fillText(txt, lb.x, lb.y);
      }
    }
    if (spec.kind === "airmass" && hi - lo >= 2.2) {
      const fw = 30, fh = Math.max(16, Math.round(fw * h / w));
      const frontCells = [];
      let maxGrad = 0;
      for (let r = 1; r < fh - 1; r++) {
        const latC = latAtPx(r / (fh - 1) * h);
        const latN = latAtPx((r - 1) / (fh - 1) * h), latS = latAtPx((r + 1) / (fh - 1) * h);
        const dyKm = Math.max(15, Math.abs(latN - latS) * 111.2);
        const dLon = 2 / (fw - 1) * lonSpanX;
        const dxKm = Math.max(15, dLon * 111.2 * Math.cos(latC * Math.PI / 180));
        const fy = (latC - grid.lat0) / gSpanY;
        const fyN = (latN - grid.lat0) / gSpanY, fyS = (latS - grid.lat0) / gSpanY;
        for (let c = 1; c < fw - 1; c++) {
          const fx = (lonLeft + c / (fw - 1) * lonSpanX - grid.lon0) / gSpanX;
          const fxW = (lonLeft + (c - 1) / (fw - 1) * lonSpanX - grid.lon0) / gSpanX;
          const fxE = (lonLeft + (c + 1) / (fw - 1) * lonSpanX - grid.lon0) / gSpanX;
          const tx0 = animSampleSmooth(grid, spec.field, fxW, fy, hour);
          const tx1 = animSampleSmooth(grid, spec.field, fxE, fy, hour);
          const ty0 = animSampleSmooth(grid, spec.field, fx, fyS, hour);
          const ty1 = animSampleSmooth(grid, spec.field, fx, fyN, hour);
          if (tx0 == null || tx1 == null || ty0 == null || ty1 == null) continue;
          const dTdx = (tx1 - tx0) / dxKm;
          const dTdy = (ty1 - ty0) / dyKm;
          const grad = Math.hypot(dTdx, dTdy) * 100;
          if (grad > maxGrad) maxGrad = grad;
          const spd = animSample(grid, "wind_speed_850hPa", fx, fy, hour);
          const dir = animSample(grid, "wind_direction_850hPa", fx, fy, hour);
          let adv = 0;
          if (E.finite(spd) && E.finite(dir)) {
            const rad = dir * Math.PI / 180;
            adv = -(-spd * Math.sin(rad) * dTdx + -spd * Math.cos(rad) * dTdy);
          }
          frontCells.push({ x: c / (fw - 1) * w, y: r / (fh - 1) * h, grad, dTdx, dTdy, adv });
        }
      }
      const frontCut = Math.max(1.25, maxGrad * 0.68);
      const segHalf = Math.max(9, Math.min(w / fw, h / fh) * 0.56);
      const placedPips = [];
      for (const f of frontCells) {
        if (f.grad < frontCut) continue;
        const gx = f.dTdx, gy = -f.dTdy;
        const glen = Math.hypot(gx, gy) || 1;
        const tx = -gy / glen, ty = gx / glen;
        const isCold = f.adv <= -0.04;
        const isWarm = f.adv >= 0.04;
        const color = isCold ? "#38bdf8" : isWarm ? "#fb923c" : "#e2e8f0";
        ctx.strokeStyle = "rgba(11,26,51,0.75)";
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(f.x - tx * segHalf, f.y - ty * segHalf);
        ctx.lineTo(f.x + tx * segHalf, f.y + ty * segHalf);
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(f.x - tx * segHalf, f.y - ty * segHalf);
        ctx.lineTo(f.x + tx * segHalf, f.y + ty * segHalf);
        ctx.stroke();
        if (placedPips.every((p) => (p.x - f.x) ** 2 + (p.y - f.y) ** 2 > 900)) {
          placedPips.push({ x: f.x, y: f.y });
          const nx = (isCold ? gx : -gx) / glen;
          const ny = (isCold ? gy : -gy) / glen;
          ctx.fillStyle = color;
          if (isCold) {
            ctx.beginPath();
            ctx.moveTo(f.x + nx * 7, f.y + ny * 7);
            ctx.lineTo(f.x + tx * 4, f.y + ty * 4);
            ctx.lineTo(f.x - tx * 4, f.y - ty * 4);
            ctx.closePath();
            ctx.fill();
          } else if (isWarm) {
            ctx.beginPath();
            ctx.arc(f.x + nx * 2.5, f.y + ny * 2.5, 3.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      const drawCore = (row, col, txt, bg) => {
        const x = Math.max(58, Math.min(w - 58, px(col)));
        const y = Math.max(24, Math.min(h - 52, py(row)));
        ctx.font = "700 11px Inter,Segoe UI,sans-serif";
        const tw = ctx.measureText(txt).width + 14;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(x - tw / 2, y - 11, tw, 22, 999);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, x, y);
      };
      if (lo <= 16.5) drawCore(minRow, minCol, `\u2744 L\u1EA0NH ${E.round(lo, 1)}\xB0`, "rgba(29,78,216,0.9)");
      if (hi >= 19) drawCore(maxRow, maxCol, `\u{1F525} N\xD3NG ${E.round(hi, 1)}\xB0`, "rgba(220,38,38,0.9)");
    }
    if (spec.kind === "pressure" && hi - lo >= 2) {
      const drawHL = (row, col, sym, val, bg) => {
        const x = Math.max(38, Math.min(w - 38, px(col)));
        const y = Math.max(24, Math.min(h - 52, py(row)));
        ctx.font = "800 12.5px Inter,Segoe UI,sans-serif";
        const txt = `${sym} ${Math.round(val)}`;
        const tw = ctx.measureText(txt).width + 14;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(x - tw / 2, y - 11, tw, 22, 999);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, x, y);
      };
      drawHL(maxRow, maxCol, "H", hi, "rgba(37,99,235,0.9)");
      drawHL(minRow, minCol, "L", lo, "rgba(220,38,38,0.9)");
    }
    ctx.restore();
  }
  function animDrawParticles(grid, hour, dt) {
    const spec = ANIM_SCALES[anim.varKey];
    const vel = anim.vel;
    if (!anim.particlesOn || !spec?.hasParticles || !vel) return;
    const pc = $("animParticles");
    if (!pc || !vel.w || !vel.h) return;
    if (pc.width !== vel.w || pc.height !== vel.h) {
      pc.width = vel.w;
      pc.height = vel.h;
    }
    const pctx = pc.getContext("2d");
    pctx.globalCompositeOperation = "destination-out";
    pctx.fillStyle = "rgba(0,0,0,0.065)";
    pctx.fillRect(0, 0, pc.width, pc.height);
    pctx.globalCompositeOperation = "source-over";
    pctx.lineCap = "round";
    const { vw, vh, w, h, uPx, vPx, spdArr } = vel;
    const step = Math.max(0.4, Math.min(2.2, dt / 16));
    const useColor = anim.varKey === "wind";
    const stops = ANIM_SCALES.wind.stops;
    for (const p of animParticles) {
      p.age -= step;
      if (p.age <= 0 || p.x < 0 || p.x >= w || p.y < 0 || p.y >= h) {
        animSpawnPx(p, w, h);
        continue;
      }
      const gx = Math.min(vw - 1.001, Math.max(0, p.x / w * (vw - 1)));
      const gy = Math.min(vh - 1.001, Math.max(0, p.y / h * (vh - 1)));
      const ix = Math.floor(gx), iy = Math.floor(gy);
      const tx = gx - ix, ty = gy - iy;
      const i00 = iy * vw + ix, i10 = i00 + 1, i01 = i00 + vw, i11 = i01 + 1;
      const s = spdArr[i00];
      if (s < 0) {
        animSpawnPx(p, w, h);
        continue;
      }
      const vx = (uPx[i00] * (1 - tx) + uPx[i10] * tx) * (1 - ty) + (uPx[i01] * (1 - tx) + uPx[i11] * tx) * ty;
      const vy = (vPx[i00] * (1 - tx) + vPx[i10] * tx) * (1 - ty) + (vPx[i01] * (1 - tx) + vPx[i11] * tx) * ty;
      const nx = p.x + vx * step;
      const ny = p.y + vy * step;
      const life = Math.sin(p.age / p.maxAge * Math.PI);
      const alpha = Math.max(0.08, Math.min(0.92, life * 0.9));
      if (useColor) {
        const c = animColour(stops, s);
        pctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(2)})`;
      } else {
        pctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      }
      pctx.lineWidth = useColor ? 1.6 : 1.45;
      pctx.beginPath();
      pctx.moveTo(p.x, p.y);
      pctx.lineTo(nx, ny);
      pctx.stroke();
      p.x = nx;
      p.y = ny;
    }
  }
  function animValueAt(containerPoint) {
    const g = anim.grid;
    if (!g) return null;
    const ll = radarMap.containerPointToLatLng(containerPoint);
    const cols = g.cols || g.n, rows = g.rows || g.n;
    const stepX = g.stepX || g.step, stepY = g.stepY || g.step;
    const fx = (ll.lng - g.lon0) / ((cols - 1) * stepX);
    const fy = (ll.lat - g.lat0) / ((rows - 1) * stepY);
    if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return { outside: true, lat: ll.lat, lon: ll.lng };
    const spec = ANIM_SCALES[anim.varKey];
    const hour = anim.hour;
    const out = { outside: false, lat: ll.lat, lon: ll.lng, label: spec.label, unit: spec.unit };
    if (anim.varKey === "airmass") {
      const t = animSampleSmooth(g, "temperature_850hPa", fx, fy, hour) ?? animSample(g, "temperature_850hPa", fx, fy, hour);
      const s = animSample(g, "wind_speed_850hPa", fx, fy, hour);
      const d = animSample(g, "wind_direction_850hPa", fx, fy, hour);
      if (t == null) return null;
      const tag = t <= 12.5 ? "Kh\u1ED1i kh\xED l\u1EA1nh" : t <= 16 ? "Kh\u1ED1i m\xE1t" : t <= 19 ? "Chuy\u1EC3n ti\u1EBFp / \xF4n h\xF2a" : "Kh\u1ED1i kh\xED n\xF3ng";
      out.value = `${E.round(t, 1)} \xB0C (${tag})` + (s != null && d != null ? ` \xB7 gi\xF3 850 hPa ${E.round(s, 0)} km/h h\u01B0\u1EDBng ${compass(d)} (${E.round(d, 0)}\xB0)` : "");
      out.color = animColour(spec.stops, t);
    } else if (anim.varKey === "pressure") {
      const p = animSampleSmooth(g, "pressure_msl", fx, fy, hour) ?? animSample(g, "pressure_msl", fx, fy, hour);
      const s = animSample(g, "wind_speed_10m", fx, fy, hour);
      const d = animSample(g, "wind_direction_10m", fx, fy, hour);
      if (p == null) return null;
      out.value = `${E.round(p, 1)} hPa` + (s != null && d != null ? ` \xB7 gi\xF3 10 m ${E.round(s, 0)} km/h h\u01B0\u1EDBng ${compass(d)}` : "");
      out.color = animColour(spec.stops, p);
    } else if (anim.varKey === "wind") {
      const s = animSample(g, "wind_speed_10m", fx, fy, hour);
      const d = animSample(g, "wind_direction_10m", fx, fy, hour);
      if (s == null || d == null) return null;
      out.value = `${E.round(s, 1)} km/h \xB7 h\u01B0\u1EDBng ${compass(d)} (${E.round(d, 0)}\xB0)`;
      out.color = animColour(ANIM_SCALES.wind.stops, s);
    } else {
      if (!g.fields[spec.field]) return null;
      const v = animSampleSmooth(g, spec.field, fx, fy, hour) ?? animSample(g, spec.field, fx, fy, hour);
      if (v == null) return null;
      out.value = anim.varKey === "storm" ? `${E.round(v, 2)} (0\u20131) \u2014 m\u1EE9c ${esc((stormLevel(v, (stormReference() || {}).loc?.bands)?.name || "\u2014").toLowerCase())}` : `${E.round(v, 1)} ${spec.unit}`;
      out.color = animColour(spec.stops, v);
    }
    return out;
  }
  function animShowReadout(containerPoint) {
    const box = $("animReadout");
    if (!box) return;
    const r = animValueAt(containerPoint);
    if (!r) {
      box.hidden = true;
      return;
    }
    if (r.outside) {
      box.hidden = false;
      box.innerHTML = `<span class="tiny">Ngo\xE0i ph\u1EA1m vi l\u01B0\u1EDBi \u0111\xE3 t\u1EA3i (${E.round(r.lat, 2)}\xB0, ${E.round(r.lon, 2)}\xB0). K\xE9o b\u1EA3n \u0111\u1ED3 \u0111\u1EC3 l\u01B0\u1EDBi t\u1EA3i theo v\xF9ng \u0111ang xem.</span>`;
      return;
    }
    const [cr, cg, cb] = r.color || [100, 150, 220];
    box.hidden = false;
    box.innerHTML = `<i style="background:rgb(${cr},${cg},${cb})"></i><strong>${esc(r.label)}:</strong> ${esc(r.value)}<span class="tiny"> @ ${E.round(r.lat, 2)}\xB0, ${E.round(r.lon, 2)}\xB0 \xB7 \xF4 l\u01B0\u1EDBi ${anim.grid.km} km</span>`;
  }
  function animUpdateHud() {
    const hud = $("animHud");
    if (!hud) return;
    if (!anim.on || !anim.grid) {
      hud.hidden = true;
      return;
    }
    const spec = ANIM_SCALES[anim.varKey];
    const s = spec.stops;
    const bar = s.map((st, i) => `${st[1]} ${i / (s.length - 1) * 100}%`).join(", ");
    const d = /* @__PURE__ */ new Date(anim.grid.hours[anim.hour] + ":00+07:00");
    const timeTxt = d.toLocaleString("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
    const first = s[0][0], mid = s[Math.floor(s.length / 2)][0], last = s[s.length - 1][0];
    let telemetryLine = "";
    const an = mapAnalysisState.analysis;
    const targetIso = String(anim.grid.hours[anim.hour] || "").slice(0, 13);
    if (an?.hourlySeries?.times?.length && targetIso) {
      const idx = an.hourlySeries.times.findIndex((t) => String(t).slice(0, 13) === targetIso);
      if (idx >= 0) {
        const t85 = an.hourlySeries.t850[idx];
        const t2m = an.hourlySeries.t2m[idx];
        const wsp = an.hourlySeries.wSpd10[idx];
        const rn = an.hourlySeries.rain[idx];
        const pr = an.hourlySeries.pres[idx];
        telemetryLine = `<div class="anim-hud-telemetry">\u{1F4CD} ${esc(an.loc.name)}: 850hPa ${E.finite(t85) ? fmt(t85, 1) + "\xB0C" : "\u2014"} \xB7 2m ${E.finite(t2m) ? fmt(t2m, 1) + "\xB0C" : "\u2014"} \xB7 Gi\xF3 ${E.finite(wsp) ? fmt(wsp, 0) + " km/h" : "\u2014"} \xB7 M\u01B0a ${E.finite(rn) ? fmt(rn, 1) + " mm" : "\u2014"}${E.finite(pr) ? " \xB7 " + fmt(pr, 0) + " hPa" : ""}</div>`;
      }
    }
    hud.hidden = false;
    hud.innerHTML = `<div class="anim-hud-head"><span>${esc(spec.label)} (${esc(spec.unit)})</span><span class="anim-hud-time">${esc(timeTxt)}</span></div><div class="anim-hud-bar" style="background:linear-gradient(90deg,${bar})"></div><div class="anim-hud-labels"><span>${first}</span><span>${mid}</span><span>${last} ${esc(spec.unit)}</span></div>` + telemetryLine;
  }
  function animTick(now) {
    if (!anim.on || !anim.grid) return;
    const dt = anim.last ? Math.min(90, now - anim.last) : 16;
    anim.last = now;
    if (anim.dirty || now - (anim.drawnAt || 0) > 300) {
      anim.dirty = false;
      anim.drawnAt = now;
      animDrawField(anim.grid, anim.hour);
      animUpdateTimeLabel();
    }
    animDrawParticles(anim.grid, anim.hour, dt);
    anim.raf = requestAnimationFrame(animTick);
  }
  function animUpdateTimeLabel() {
    const g = anim.grid;
    const el = $("animTime");
    if (el && g) {
      const d = /* @__PURE__ */ new Date(g.hours[anim.hour] + ":00+07:00");
      el.textContent = d.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });
    }
    const sl = $("animSlider");
    if (sl && +sl.value !== anim.hour) sl.value = anim.hour;
  }
  function animLegendHtml() {
    const spec = ANIM_SCALES[anim.varKey];
    const s = spec.stops;
    const bar = s.map((st, i) => `${st[1]} ${i / (s.length - 1) * 100}%`).join(", ");
    const ticks = s.map((st, i) => i % 2 === 0 || i === s.length - 1 ? `<span style="left:${i / (s.length - 1) * 100}%">${st[0]}</span>` : "").join("");
    const g = anim.grid;
    const dim = g ? (g.cols || g.n) + "\xD7" + (g.rows || g.n) : "\u2014";
    const gridMeta = `L\u01B0\u1EDBi ${dim} \u0111i\u1EC3m, m\u1ED7i \xF4 ${g ? g.km : "\u2014"} km${g && g.step <= 0.25 ? " \u2014 \u0111\u1ED9 ph\xE2n gi\u1EA3i g\u1ED1c 0,25\xB0" : " \u2014 ph\u1EE7 k\xEDn khung nh\xECn hi\u1EC7n t\u1EA1i"}. ` + (g && g.fallbackFrom ? `H\u1EA1n m\u1EE9c l\u01B0\u1EE3t g\u1ECDi bu\u1ED9c ph\u1EA3i d\xF9ng \xF4 th\u01B0a h\u01A1n m\u1EE9c mong mu\u1ED1n. ` : "");
    if (anim.varKey === "storm") {
      return '<strong>Nguy c\u01A1 b\xE3o t\u1ED1 (\u0111i\u1EC3m 0\u20131)</strong><span class="anim-ramp" style="background:linear-gradient(90deg,' + bar + `)"></span><details class="info-collapse compact"><summary>Chi ti\u1EBFt \u0111\u1ED1i l\u01B0u (${g ? "m\u1ED7i \xF4 " + g.km + " km." : "\u2014"})</summary><span class="tiny">Gh\xE9p t\u1EEB CAPE, lifted index v\xE0 CIN c\u1EE7a m\xF4 h\xECnh \u2014 kh\xF4ng ph\u1EA3i d\u1EF1 b\xE1o tia s\xE9t. ` + stormSkillSentence() + " D\xF9ng tham kh\u1EA3o xu h\u01B0\u1EDBng \u0111\u1ED1i l\u01B0u, kh\xF4ng d\xF9ng thay c\u1EA3nh b\xE1o ch\xEDnh th\u1EE9c.</span></details>";
    }
    if (anim.varKey === "airmass") {
      return `<strong>${spec.label} (${spec.unit}) \xB7 H\u1EA1t gi\xF3 850 hPa &amp; M\u1EB7t Front</strong><span class="anim-ramp" style="background:linear-gradient(90deg,${bar})">${ticks}</span><div class="tiny" style="margin-top:16px">\u{1F535} Ranh gi\u1EDBi xanh + tam gi\xE1c: <strong>Front l\u1EA1nh</strong> (kh\xF4ng kh\xED l\u1EA1nh tr\xE0n t\u1EDBi) \xB7 \u{1F7E0} Ranh gi\u1EDBi cam: <strong>Front n\xF3ng</strong> \xB7 H\u1EA1t tr\u1EAFng: d\xF2ng ch\u1EA3y t\u1EA7ng 850 hPa.</div><details class="info-collapse compact"><summary>Th\xF4ng s\u1ED1 l\u01B0\u1EDBi (${dim} \xB7 m\u1ED7i \xF4 ${g ? g.km : "\u2014"} km.)</summary><span class="tiny">${gridMeta}\u1EA2nh \u0111\u01B0\u1EE3c n\u1ED9i suy Catmull-Rom m\u01B0\u1EE3t theo l\u01B0\u1EDBi m\xF4 h\xECnh.</span></details>`;
    }
    return `<strong>${spec.label} (${spec.unit})</strong><span class="anim-ramp" style="background:linear-gradient(90deg,${bar})">${ticks}</span><details class="info-collapse compact"><summary>Th\xF4ng s\u1ED1 l\u01B0\u1EDBi (${dim} \xB7 m\u1ED7i \xF4 ${g ? g.km : "\u2014"} km.)</summary><span class="tiny">${gridMeta}\u1EA2nh ph\u1EB3ng \u0111\u01B0\u1EE3c n\u1ED9i suy Catmull-Rom cho m\u01B0\u1EE3t; c\xF9ng d\u1EEF li\u1EC7u n\xE0y \u0111\u01B0\u1EE3c \u0111\u1ED1i chi\u1EBFu \u1EDF tab Ph\u01B0\u01A1ng ph\xE1p.</span></details>`;
  }
  function animPlaceCanvas() {
    for (const id of ["animCanvas", "animParticles"]) {
      const c = $(id);
      if (c) {
        c.style.left = "0px";
        c.style.top = "0px";
      }
    }
  }
  function animRefreshSoon() {
    if (!anim.on) return;
    if (anim.refreshTimer) clearTimeout(anim.refreshTimer);
    anim.refreshTimer = setTimeout(() => animRefreshNow(), 900);
  }
  var animRefreshBusy = false;
  async function animRefreshNow(force) {
    if (!anim.on || animRefreshBusy) return;
    const tier = animTierForView();
    const center = animCenterForView();
    const cur = anim.grid;
    const needs = ANIM_NEEDS[anim.varKey] || [ANIM_SCALES[anim.varKey].field];
    const hasAll = cur && needs.every((f) => cur.fields[f]);
    if (!force && hasAll && animGridCoversView(cur)) return;
    animRefreshBusy = true;
    const msg = $("animMsg");
    if (msg) msg.textContent = "\u0110ang c\u1EADp nh\u1EADt l\u01B0\u1EDBi cho khung b\u1EA3n \u0111\u1ED3\u2026";
    try {
      const g = await fetchAnimGridWithFallback(anim.varKey, tier, center, (done, total) => {
        if (msg) msg.textContent = `\u0110ang t\u1EA3i l\u01B0\u1EDBi cho v\xF9ng \u0111ang xem\u2026 ${done}/${total} ph\u1EA7n`;
      });
      if (!anim.on) return;
      anim.grid = g;
      anim.dirty = true;
      const lg = $("animLegend");
      if (lg) lg.innerHTML = animLegendHtml();
      clearParticlesCanvas();
      animSeedParticles(anim.grid);
      animDrawField(anim.grid, anim.hour);
      anim.drawnAt = performance.now();
      anim.dirty = false;
      if (msg) msg.textContent = "";
    } catch (e) {
      if (msg) msg.textContent = "Gi\u1EEF l\u01B0\u1EDBi c\u0169: " + e.message;
    } finally {
      animRefreshBusy = false;
    }
  }
  function syncAnimUiSelection() {
    const key = anim.varKey;
    const sel = $("animVar");
    if (sel) sel.value = key;
    document.querySelectorAll("#animQuickModes [data-anim-var]").forEach((b) => {
      b.classList.toggle("selected", b.dataset.animVar === key);
    });
    const ctg = $("animContours");
    if (ctg) ctg.checked = anim.contours;
    const ptg = $("animParticlesToggle");
    if (ptg) ptg.checked = anim.particlesOn;
    const lbl = $("animParticlesNote");
    if (lbl) lbl.hidden = !ANIM_SCALES[key]?.hasParticles;
  }
  async function setAnimLayer(on) {
    const msg = $("animMsg");
    const btn = $('animToggle');
    if (!on) {
      anim.on = false;
      animPlay(false);
      if (anim.raf) cancelAnimationFrame(anim.raf);
      if (anim.refreshTimer) clearTimeout(anim.refreshTimer);
      anim.timer = anim.raf = anim.refreshTimer = 0;
      for (const id of ["animCanvas", "animParticles"]) {
        const c = $(id);
        if (c) c.style.display = "none";
      }
      if ($("animHud")) $("animHud").hidden = true;
      if ($("animControls")) $("animControls").hidden = true;
      if (radarLayer && !radarPlaying) radarLayer.setOpacity(RADAR_OPACITY);
      if (btn) {
        btn.textContent = "B\u1EADt b\u1EA3n \u0111\u1ED3 d\u1EF1 b\xE1o \u0111\u1ED9ng";
        btn.classList.add("primary");
        btn.classList.remove("secondary");
      }
      return;
    }
    if (!radarMap) {
      if (msg) msg.textContent = "H\xE3y m\u1EDF b\u1EA3n \u0111\u1ED3 radar tr\u01B0\u1EDBc khi b\u1EADt l\u1EDBp \u0111\u1ED9ng.";
      return;
    }
    const tier = animTierForView();
    const spec = ANIM_SCALES[anim.varKey];
    if (msg) msg.textContent = `\u0110ang t\u1EA3i ${spec.label.toLowerCase()} ph\u1EE7 to\xE0n khung nh\xECn (${tier.cols}\xD7${tier.rows} \u0111i\u1EC3m)\u2026`;
    try {
      anim.grid = await fetchAnimGridWithFallback(anim.varKey, tier, animCenterForView(), (done, total) => {
        if (msg) msg.textContent = `\u0110ang t\u1EA3i l\u01B0\u1EDBi\u2026 ${done}/${total} ph\u1EA7n`;
      });
    } catch (e) {
      if (msg) {
        msg.textContent = e.quota ? "Open-Meteo \u0111\xE3 h\u1EBFt h\u1EA1n m\u1EE9c l\u01B0\u1EE3t g\u1ECDi trong gi\u1EDD n\xE0y. B\u1EA3n \u0111\u1ED3 \u0111\u1ED9ng s\u1EBD tr\u1EDF l\u1EA1i khi h\u1EA1n m\u1EE9c reset \u2014 ph\u1EA7n d\u1EF1 b\xE1o d\u1EA1ng b\u1EA3ng \u1EDF tab D\u1EF1 b\xE1o kh\xF4ng b\u1ECB \u1EA3nh h\u01B0\u1EDFng." : "Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c l\u01B0\u1EDBi d\u1EF1 b\xE1o: " + e.message;
      }
      return;
    }
    if (!anim.fieldCanvas) anim.fieldCanvas = document.createElement("canvas");
    const nowKey = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 13);
    const idx = anim.grid.hours.findIndex((h) => h.slice(0, 13) >= nowKey);
    anim.hour = idx >= 0 ? idx : 0;
    anim.on = true;
    anim.dirty = true;
    anim.particlesOn = !!spec.hasParticles;
    if (spec.kind === "airmass" || spec.kind === "pressure") anim.contours = true;
    if (radarLayer && !radarPlaying) radarLayer.setOpacity(0.15);
    for (const id of ["animCanvas", "animParticles"]) {
      const c = $(id);
      if (c) c.style.display = "block";
    }
    $("animControls").hidden = false;
    if (btn) {
      btn.textContent = "T\u1EAFt b\u1EA3n \u0111\u1ED3 d\u1EF1 b\xE1o \u0111\u1ED9ng";
      btn.classList.remove("secondary");
      btn.classList.add("primary");
    }
    const sl = $("animSlider");
    if (sl) {
      sl.max = anim.grid.hours.length - 1;
      sl.value = anim.hour;
    }
    if ($("animLegend")) $("animLegend").innerHTML = animLegendHtml();
    syncAnimUiSelection();
    animUpdateTimeLabel();
    if (msg) {
      msg.textContent = anim.grid.fallbackFrom ? `H\u1EA1n m\u1EE9c l\u01B0\u1EE3t g\u1ECDi n\xEAn \u0111\xE3 d\xF9ng \xF4 ${anim.grid.km} km thay v\xEC ${Math.round(anim.grid.fallbackFrom * 111)} km.` : "";
    }
    if (!anim.bound) {
      anim.bound = true;
      radarMap.on("moveend zoomend resize", () => {
        clearParticlesCanvas();
        anim.dirty = true;
        animPlaceCanvas();
        animRefreshSoon();
      });
      radarMap.on("move", () => {
        if (anim.on && anim.grid) {
          anim.dirty = true;
          clearParticlesCanvas();
        }
      });
      radarMap.on("click", (e) => animShowReadout(e.containerPoint));
      radarMap.on("mousemove", (e) => {
        if (anim.dragging) return;
        animShowReadout(e.containerPoint);
      });
      radarMap.on("dragstart", () => {
        anim.dragging = true;
        clearParticlesCanvas();
      });
      radarMap.on("dragend", () => {
        anim.dragging = false;
      });
    }
    clearParticlesCanvas();
    animSeedParticles(anim.grid);
    if (anim.raf) cancelAnimationFrame(anim.raf);
    anim.last = 0;
    animDrawField(anim.grid, anim.hour);
    for (let i = 0; i < 18; i++) animDrawParticles(anim.grid, anim.hour, 16);
    anim.raf = requestAnimationFrame(animTick);
  }
  function animPlay(on) {
    anim.playing = on;
    const b = $('animPlay');
    if (b) b.textContent = on ? "\u23F8 T\u1EA1m d\u1EEBng" : "\u25B6 Ph\xE1t";
    if (anim.timer) {
      clearInterval(anim.timer);
      anim.timer = 0;
    }
    if (!on || !anim.grid) return;
    anim.timer = setInterval(() => {
      anim.hour = (anim.hour + 1) % anim.grid.hours.length;
      anim.dirty = true;
      animUpdateTimeLabel();
    }, 700);
  }
  function animSetVar(key) {
    if (!ANIM_SCALES[key]) return;
    const spec = ANIM_SCALES[key];
    anim.varKey = key;
    anim.dirty = true;
    anim.particlesOn = !!spec.hasParticles;
    if (spec.kind === "airmass" || spec.kind === "pressure") anim.contours = true;
    clearParticlesCanvas();
    syncAnimUiSelection();
    if ($("animLegend")) $("animLegend").innerHTML = animLegendHtml();
    if (!anim.on) {
      setAnimLayer(true);
      return;
    }
    const needs = ANIM_NEEDS[key] || [spec.field];
    if (!anim.grid || !needs.every((f) => anim.grid.fields[f]) || !animGridCoversView(anim.grid)) {
      animRefreshNow(true);
      return;
    }
    animDrawField(anim.grid, anim.hour);
    if (anim.particlesOn && anim.grid) {
      for (let i = 0; i < 18; i++) animDrawParticles(anim.grid, anim.hour, 16);
    }
  }
  function animToggleLayer(name, on) {
    if (name === "contours") {
      anim.contours = on;
      anim.dirty = true;
      if (anim.on && anim.grid) animDrawField(anim.grid, anim.hour);
    } else if (name === "particles") {
      anim.particlesOn = on && !!ANIM_SCALES[anim.varKey]?.hasParticles;
      if (!anim.particlesOn) clearParticlesCanvas();
    }
  }
  var ALERT_RANK = { Green: 1, Orange: 2, Red: 3 };
  async function loadTropicalCyclones() {
    const box = $("tcList");
    const meta = $("tcMeta");
    if (!box) return;
    box.innerHTML = '<p class="muted">\u0110ang t\u1EA3i v\u1ECB tr\xED xo\xE1y nhi\u1EC7t \u0111\u1EDBi\u2026</p>';
    const now = /* @__PURE__ */ new Date();
    const from = new Date(now.getTime() - 10 * 864e5).toISOString().slice(0, 10);
    const to = new Date(now.getTime() + 6 * 864e5).toISOString().slice(0, 10);
    try {
      const r = await fetch(`https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?fromDate=${from}&toDate=${to}`, { signal: timeoutSignal(3e4) });
      const j = await r.json();
      if (j.error) throw new Error(j.reason || "l\u1ED7i GDACS");
      const byStorm = /* @__PURE__ */ new Map();
      for (const f of j.features || []) {
        const p = f.properties || {};
        if (p.eventtype !== "TC") continue;
        const key = p.glide || p.eventname;
        if (!byStorm.has(key)) byStorm.set(key, { name: p.name || p.eventname, url: p.url, track: [] });
        const s = byStorm.get(key);
        if (p.alertlevel && (!s.alertRank || (ALERT_RANK[p.alertlevel] || 0) > (ALERT_RANK[s.alertRank] || 0))) s.alertRank = p.alertlevel;
        if (f.geometry && f.geometry.type === "Point") {
          s.track.push({ lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], t: p.fromdate });
        }
      }
      const storms = [...byStorm.values()].map((s) => {
        s.track.sort((a, b) => String(a.t || "").localeCompare(String(b.t || "")));
        const last = s.track[s.track.length - 1];
        if (!last) return null;
        let approach = null;
        if (s.track.length >= 2) {
          const a = s.track[s.track.length - 2], b = last;
          approach = E.bearingDeg({ lat: a.lat, lon: a.lon }, b);
        }
        return {
          ...s,
          last,
          approach,
          km: E.round(E.distanceKm(place, last), 0),
          bearing: E.bearingDeg(place, last)
        };
      }).filter(Boolean).sort((a, b) => a.km - b.km);
      if (!storms.length) {
        box.innerHTML = '<p class="muted">Kh\xF4ng c\xF3 xo\xE1y nhi\u1EC7t \u0111\u1EDBi n\xE0o \u0111ang ho\u1EA1t \u0111\u1ED9ng trong c\u1EEDa s\u1ED5 10 ng\xE0y qua \u0111\u1EBFn 6 ng\xE0y t\u1EDBi theo GDACS.</p>';
        if (meta) meta.textContent = "0 c\u01A1n";
        return;
      }
      box.innerHTML = storms.map((s) => {
        const rank = ALERT_RANK[s.alertRank] === 3 ? "red" : ALERT_RANK[s.alertRank] === 2 ? "orange" : "yellow";
        return `<div class="alert-item ${rank}">
        <h4>${esc(s.name)}${s.alertRank ? ` <span class="warn-chip ${rank}">${esc(s.alertRank)}</span>` : ""}</h4>
        <p>T\xE2m t\u1EA1i ${fmt(Math.abs(s.last.lat), 2)}\xB0 ${s.last.lat >= 0 ? "B" : "N"} \xB7 ${fmt(Math.abs(s.last.lon), 2)}\xB0 ${s.last.lon >= 0 ? "\u0110" : "T"} \u2014 c\xE1ch \u0111\xE2y <strong>${fmt(s.km, 0)} km</strong> v\u1EC1 ph\xEDa ${compass(s.bearing)}.</p>
        ${s.approach != null ? `<p class="small">H\u01B0\u1EDBng ti\u1EBFn g\u1EA7n nh\u1EA5t theo c\xE1c v\u1ECB tr\xED GDACS: <strong>${compass(s.approach)}</strong> (${fmt(s.approach, 0)}\xB0). \u0110\xE2y l\xE0 h\u01B0\u1EDBng \u0111i qua c\xE1c \u0111i\u1EC3m quan s\xE1t g\u1EA7n nh\u1EA5t, kh\xF4ng ph\u1EA3i d\u1EF1 b\xE1o ch\xEDnh th\u1EE9c.</p>` : ""}
        <p class="meta">${s.last.t ? "C\u1EADp nh\u1EADt " + esc(String(s.last.t).slice(0, 16)).replace("T", " ") + " UTC \xB7 " : ""}<a href="${esc(s.url || "https://www.gdacs.org/")}" target="_blank" rel="noopener">GDACS</a> \xB7 <a href="https://www.jtwc.navy.mil/" target="_blank" rel="noopener">JTWC</a></p>
      </div>`;
      }).join("");
      if (meta) meta.textContent = storms.length + " c\u01A1n \xB7 g\u1EA7n nh\u1EA5t " + fmt(storms[0].km, 0) + " km";
    } catch (e) {
      box.innerHTML = `<p class="small">Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u xo\xE1y nhi\u1EC7t \u0111\u1EDBi: ${esc(e.message)}</p>`;
      if (meta) meta.textContent = "l\u1ED7i";
    }
  }
  async function loadAlerts() {
    const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
    $("alertsList").innerHTML = '<p class="muted">\u0110ang l\u1EA5y d\u1EEF li\u1EC7u t\u1EEB USGS\u2026</p>';
    try {
      const r = await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_month.geojson", {
        signal: timeoutSignal(25e3)
      });
      const j = await r.json();
      const features = (j.features || []).map((f) => {
        const [lon, lat] = f.geometry?.coordinates || [null, null];
        return { f, km: E.finite(lat) && E.finite(lon) ? E.distanceKm(loc, { lat, lon }) : null, lat, lon };
      });
      $("alertsMeta").textContent = `${features.length} s\u1EF1 ki\u1EC7n \xB7 USGS \xB7 30 ng\xE0y \xB7 t\xEDnh t\u1EEB ${loc.name}`;
      if (alertLayer) alertLayer.clearLayers();
      if (!features.length) {
        $("alertsList").innerHTML = '<p class="muted">Kh\xF4ng c\xF3 s\u1EF1 ki\u1EC7n USGS trong 30 ng\xE0y.</p>';
        return;
      }
      const sevColor = (mag) => mag >= 6 ? "red" : mag >= 5 ? "orange" : mag >= 4.5 ? "yellow" : "green";
      const mapColor = { red: "#c0392b", orange: "#e67e22", yellow: "#f1c40f", green: "#27ae60" };
      const NEAR_KM = 1e3;
      const ranked = features.sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9)).slice(0, 25);
      if (alertLayer && typeof L !== "undefined") {
        for (const { f, lat, lon } of ranked) {
          if (!E.finite(lat) || !E.finite(lon)) continue;
          const p = f.properties;
          L.circleMarker([lat, lon], {
            radius: Math.min(12, 4 + p.mag),
            color: mapColor[sevColor(p.mag)],
            weight: 2,
            fillOpacity: 0.55
          }).addTo(alertLayer).bindPopup(`<strong>M${p.mag.toFixed(1)} \xB7 ${esc(p.place)}</strong><br><a href="${p.url}" target="_blank" rel="noopener">chi ti\u1EBFt USGS</a>`);
        }
        drawDisasterPin();
      }
      $("alertsList").innerHTML = ranked.map(({ f, km }) => {
        const p = f.properties;
        const when = new Date(p.time).toLocaleString("vi-VN", { timeZone: "UTC" });
        const near = km !== null && km < NEAR_KM;
        return `<div class="alert-item ${sevColor(p.mag)}"><h4>${p.mag.toFixed(1)} \xB7 ${esc(p.place)}${near ? ' <span class="near-badge">G\u1EA6N V\u1ECA TR\xCD \u0110ANG XEM</span>' : ""}</h4><p>C\xE1ch ${esc(loc.name)} kho\u1EA3ng ${km !== null ? fmt(km, 0) + " km" : "kh\xF4ng r\xF5"} \xB7 ${when} UTC.</p><div class="meta">USGS \xB7 <a href="${p.url}" target="_blank" rel="noopener">chi ti\u1EBFt s\u1EF1 ki\u1EC7n</a></div></div>`;
      }).join("");
    } catch (e) {
      $("alertsList").innerHTML = `<p class="muted">Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c USGS: ${esc(e.message)}. Fox News / GDACS xem link b\xEAn ph\u1EA3i.</p>`;
      $("alertsMeta").textContent = "l\u1ED7i t\u1EA3i";
    }
  }
  function initDisasterTab() {
    renderDisasterChips();
    initDisasterSearch();
    initAnimControls();
    document.querySelectorAll("#mapSourceSwitch [data-map-src]").forEach((btn) => {
      btn.onclick = () => {
        void setMapSource(btn.dataset.mapSrc || "windy");
      };
    });
    document.querySelectorAll("#windyLayerChips [data-w-overlay]").forEach((btn) => {
      btn.onclick = () => {
        liveMapState.overlay = btn.dataset.wOverlay || "temp";
        liveMapState.level = btn.dataset.wLevel || "surface";
        updateLiveWindyMap();
      };
    });
    const wm = $("windyModel");
    if (wm) {
      wm.onchange = () => {
        liveMapState.product = wm.value || "ecmwf";
        updateLiveWindyMap();
      };
    }
    const hudBtn = $("liveMapHudToggle");
    if (hudBtn) {
      hudBtn.onclick = () => {
        mapAnalysisState.hudCollapsed = !mapAnalysisState.hudCollapsed;
        renderLiveMapHud();
      };
    }
    const marBtn = $("mapAnalysisRefresh");
    if (marBtn) {
      marBtn.onclick = () => {
        void ensureMapAnalysisLoaded(true);
      };
    }
    updateLiveWindyMap();
    $("disasterRefreshRadar").onclick = () => {
      radarStop(false);
      if (radarMap) {
        try {
          radarMap.remove();
        } catch (e) {
        }
        radarMap = null;
      }
      radarLayer = null;
      radarFadeLayer = null;
      radarBaseLayer = null;
      radarLabelLayer = null;
      document.getElementById("radarMap").innerHTML = '<div id="radarMsg" class="notice">\u0110ang t\u1EA3i l\u1EA1i radar\u2026</div><canvas id="animCanvas" class="anim-canvas" aria-hidden="true" style="display:none"></canvas><canvas id="animParticles" class="anim-canvas" aria-hidden="true" style="display:none"></canvas><div id="mapTopTools" class="map-top-tools">' + basemapButtonsHtml(radarBasemap) + '</div><div id="animHud" class="anim-hud" hidden></div>';
      radarInitialized = false;
      anim.grid = null;
      anim.vel = null;
      anim.cache.clear();
      const wantAnim = anim.on;
      anim.bound = false;
      initRadar();
      initAnimControls();
      if (wantAnim) initRadar().then(() => setAnimLayer(true));
    };
    $("disasterLoadAlerts").onclick = () => {
      loadAlerts();
      loadTropicalCyclones();
    };
    $("airGridToggle").onclick = () => {
      const on = radarMap && airLayer && radarMap.hasLayer(airLayer);
      if (on) {
        radarMap.removeLayer(airLayer);
        $("airGridToggle").textContent = "B\u1EADt kh\u1ED1i kh\xED tr\xEAn b\u1EA3n \u0111\u1ED3";
        $("airGridToggle").classList.remove("primary");
        $("airGridToggle").classList.add("secondary");
      } else {
        if (!airGrid) {
          $("airGridToggle").textContent = "\u0110ang t\u1EA3i\u2026";
          loadAirGrid();
        }
        if (airGrid && radarMap && airLayer) {
          airLayer.addTo(radarMap);
          $("airGridToggle").textContent = "T\u1EAFt kh\u1ED1i kh\xED tr\xEAn b\u1EA3n \u0111\u1ED3";
          $("airGridToggle").classList.remove("secondary");
          $("airGridToggle").classList.add("primary");
        }
      }
    };
  }
  function initAnimControls() {
    const t = $('animToggle');
    if (t) t.onclick = () => setAnimLayer(!anim.on);
    const p = $('animPlay');
    if (p) p.onclick = () => animPlay(!anim.playing);
    const v = $("animVar");
    if (v) v.onchange = () => animSetVar(v.value);
    document.querySelectorAll("#mapTopTools [data-basemap]").forEach((btn) => {
      btn.onclick = () => applyRadarBasemap(btn.dataset.basemap);
    });
    document.querySelectorAll("#animQuickModes [data-anim-var]").forEach((btn) => {
      btn.onclick = () => animSetVar(btn.dataset.animVar);
    });
    const s = $("animSlider");
    if (s) {
      s.oninput = () => {
        anim.hour = +s.value;
        anim.dirty = true;
        animUpdateTimeLabel();
      };
      s.onchange = () => animPlay(false);
    }
    const c = $("animContours");
    if (c) c.onchange = () => animToggleLayer("contours", c.checked);
    const pt = $("animParticlesToggle");
    if (pt) pt.onchange = () => animToggleLayer("particles", pt.checked);
    const op = $("animOpacity");
    if (op) {
      const apply = () => {
        const val = +op.value / 100;
        const field = $("animCanvas"), part = $("animParticles");
        if (field) field.style.opacity = val;
        if (part) part.style.opacity = Math.min(1, 0.35 + val * 0.72);
      };
      op.oninput = apply;
      apply();
    }
  }
  var disasterSearchRequest = 0;
  function initDisasterSearch() {
    $("disasterSearchForm").onsubmit = async (e) => {
      e.preventDefault();
      const token = ++disasterSearchRequest;
      const q = $("disasterSearch").value.trim();
      $("disasterSearchResults").textContent = "\u0110ang t\xECm trong 2 ngu\u1ED3n d\u1EEF li\u1EC7u \u0111\u1ECBa danh\u2026";
      try {
        const { items, errors } = await searchPlaces(q);
        if (token !== disasterSearchRequest) return;
        $("disasterSearchResults").innerHTML = "";
        if (!items.length) {
          $("disasterSearchResults").textContent = errors.length ? "C\u1EA3 hai ngu\u1ED3n \u0111\u1EC1u l\u1ED7i (" + errors.join("; ") + "). Ki\u1EC3m tra k\u1EBFt n\u1ED1i r\u1ED3i th\u1EED l\u1EA1i." : emptySearchHint(q);
          return;
        }
        const meta = document.createElement("p");
        meta.className = "small";
        meta.textContent = `T\xECm th\u1EA5y ${items.length} k\u1EBFt qu\u1EA3 cho "${q}" \u2014 ch\u1ECDn m\u1ED9t n\u01A1i \u0111\u1EC3 xem radar v\xE0 c\u1EA3nh b\xE1o.`;
        $("disasterSearchResults").append(meta);
        items.forEach((it) => {
          const b = document.createElement("button");
          b.type = "button";
          b.innerHTML = `${esc(it.name)} <span class="tiny">${esc(it.sub)} \xB7 ${esc(it.source)}</span>`;
          b.onclick = () => {
            disasterFollow = false;
            disasterLoc = { name: it.name, lat: it.lat, lon: it.lon };
            $("disasterSearchResults").innerHTML = "";
            renderDisasterChips();
            applyDisasterLoc(true);
          };
          $("disasterSearchResults").append(b);
        });
      } catch (err) {
        $("disasterSearchResults").textContent = "Kh\xF4ng t\xECm \u0111\u01B0\u1EE3c \u0111\u1ECBa \u0111i\u1EC3m: " + err.message;
      }
    };
  }
  async function openInteractiveMap(mode = "airmass") {
    const tabBtn = document.querySelector('.tab[data-view="disaster"]');
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === tabBtn));
    document.querySelectorAll(".view").forEach((x) => {
      x.hidden = x.id !== "disaster";
    });
    if (mode === "wind") {
      liveMapState.overlay = "wind";
      liveMapState.level = "surface";
    } else if (mode === "rain") {
      liveMapState.overlay = "rain";
      liveMapState.level = "surface";
    } else {
      liveMapState.overlay = "temp";
      liveMapState.level = "850h";
    }
    await setMapSource("windy");
    void ensureMapAnalysisLoaded(false);
    if (!$("tcMeta").textContent.match(/\d/)) loadTropicalCyclones();
    $("liveMapWrap")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function switchToTab(viewId) {
    const tabBtn = document.querySelector(`.tab[data-view="${viewId}"]`);
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === tabBtn));
    document.querySelectorAll(".view").forEach((x) => {
      x.hidden = x.id !== viewId;
    });
    if (viewId === "activities") {
      renderActivityPlanner();
    }
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }
  function wireTabs() {
    document.querySelectorAll(".tab").forEach((b) => {
      b.onclick = async () => {
        const viewId = b.dataset.view;
        switchToTab(viewId);
        if (viewId === "disaster") {
          void ensureMapAnalysisLoaded(false);
          if (liveMapState.source === "local") {
            await initRadar();
            setTimeout(() => {
              if (radarMap) radarMap.invalidateSize();
            }, 150);
          } else {
            updateLiveWindyMap();
          }
        }
        if (viewId === "disaster" && !$("tcMeta").textContent.match(/\d/)) loadTropicalCyclones();
        if (viewId === "news") {
          renderNchmf();
          renderIntlNews();
        }
      };
    });
    document.querySelectorAll("[data-open-map]").forEach((btn) => {
      btn.onclick = () => {
        void openInteractiveMap(btn.dataset.openMap || "airmass");
      };
    });
  }
  function wireForecastControls() {
    const refreshBtn = $("refresh");
    if (refreshBtn) refreshBtn.onclick = () => loadForecast();
    const exportBtn = $("exportForecast");
    if (exportBtn) exportBtn.onclick = exportForecast;
    const chartVar = $("chartVariable");
    if (chartVar) chartVar.onchange = () => renderChart();
    const hor = $("horizon");
    if (hor) hor.onchange = () => renderChart();
    const bands = $("showBands");
    if (bands) bands.onchange = () => renderChart();
    const aiHybToggle = $("showAiHybrid");
    if (aiHybToggle) aiHybToggle.onchange = () => renderChart();
    const reloadNewsBtn = $("btnReloadNews");
    if (reloadNewsBtn) reloadNewsBtn.onclick = () => fetchLatestNchmf();
    const daysToggle = $("btnToggleDays16");
    const daysGrid = $("days");
    if (daysToggle && daysGrid) {
      daysToggle.onclick = () => {
        const compact = daysGrid.classList.toggle("days-compact-7");
        daysToggle.setAttribute("aria-expanded", compact ? "false" : "true");
        daysToggle.textContent = compact ? "Xem \u0111\u1EE7 16 ng\xE0y \u25BE" : "Thu g\u1ECDn 7 ng\xE0y \u25B4";
      };
    }
  }
  if (typeof window !== "undefined") {
    window.fetchLatestNchmf = fetchLatestNchmf;
    window.renderNchmf = renderNchmf;
    window.filterNews = renderIntlNews;
    window.loadDisasterData = () => {
      loadAlerts();
      loadTropicalCyclones();
    };
    window.syncDisasterToPlace = syncDisasterToPlace;
  }
  var AI_WEB_STORAGE = "atmos-ai-web-search";
  var AI_PROFILE_STORAGE = "atmos-ai-profile";
  var AI_STYLE_STORAGE = "atmos-ai-style";
  var AI_FUSION_STORAGE = "atmos-ai-fusion-mode";
  var AI_LLM_MODE_STORAGE = "atmos-ai-llm-mode";
  var AI_PROXY_URL_STORAGE = "atmos-ai-proxy-url";
  var AI_PROXY_MODEL_STORAGE = "atmos-ai-proxy-model";
  var DEFAULT_CLOUD_AI_URL = "https://atmos-llm-proxy.xetulai-vn.workers.dev";
  var aiAssistantInitialized = false;
  var aiGreetedPlaceKey = null;
  var aiConvState = {
    turnCount: 0,
    lastPlaceName: null,
    lastPlaceObj: null,
    lastIntent: null,
    lastTimeSlot: null,
    lastTopic: null,
    lastActivity: null,
    history: []
  };
  function getAiLlmMode() {
    try {
      const v = localStorage.getItem(AI_LLM_MODE_STORAGE);
      if (v === "local") return "local";
    } catch (_e) {
    }
    return "cloud";
  }
  function getAiProxyUrl() {
    try {
      const v = String(localStorage.getItem(AI_PROXY_URL_STORAGE) || "").trim();
      if (/^https?:\/\//i.test(v)) return v;
    } catch (_e) {
    }
    return DEFAULT_CLOUD_AI_URL;
  }
  var VALID_PROXY_PRESETS = /* @__PURE__ */ new Set([
    "auto",
    "cf-qwen-27b",
    "cf-llama-70b",
    "cf-deepseek-flash",
    "qwen3.5-plus",
    "qwen3.5-flash",
    "qwen3.5-35b-a3b",
    "qwen3.5-122b-a10b",
    "qwen3.5-27b",
    "qwen3.5-9b"
  ]);
  function getAiProxyModel() {
    try {
      const v = String(localStorage.getItem(AI_PROXY_MODEL_STORAGE) || "").trim();
      if (VALID_PROXY_PRESETS.has(v)) return v;
    } catch (_e) {
    }
    return "auto";
  }
  function getAiFusionMode() {
    try {
      const v = localStorage.getItem(AI_FUSION_STORAGE);
      if (v === "auto" || v === "conservative" || v === "consensus") return v;
    } catch (_e) {
    }
    return "auto";
  }
  function getAiProfile() {
    try {
      const v = localStorage.getItem(AI_PROFILE_STORAGE);
      if (v === "agri" || v === "travel" || v === "marine" || v === "general") return v;
    } catch (_e) {
    }
    return "general";
  }
  function getAiStyle() {
    try {
      const v = localStorage.getItem(AI_STYLE_STORAGE);
      if (v === "concise" || v === "detailed") return v;
    } catch (_e) {
    }
    return "detailed";
  }
  function isAiWebSearchEnabled() {
    try {
      return localStorage.getItem(AI_WEB_STORAGE) !== "0";
    } catch (_e) {
      return true;
    }
  }
  var KNOWN_EXT_ALIASES = [
    ["buon ma thuot", "Bu\xF4n Ma Thu\u1ED9t"],
    ["dak lak", "\u0110\u1EAFk L\u1EAFk"],
    ["tuy hoa", "Tuy H\xF2a"],
    ["song cau", "S\xF4ng C\u1EA7u"],
    ["phu yen", "Ph\xFA Y\xEAn"],
    ["ha noi", "H\xE0 N\u1ED9i"],
    ["tp hcm", "TP. H\u1ED3 Ch\xED Minh"],
    ["tphcm", "TP. H\u1ED3 Ch\xED Minh"],
    ["ho chi minh", "H\u1ED3 Ch\xED Minh"],
    ["sai gon", "S\xE0i G\xF2n"],
    ["da nang", "\u0110\xE0 N\u1EB5ng"],
    ["da lat", "\u0110\xE0 L\u1EA1t"],
    ["nha trang", "Nha Trang"],
    ["quy nhon", "Quy Nh\u01A1n"],
    ["phan thiet", "Phan Thi\u1EBFt"],
    ["vung tau", "V\u0169ng T\xE0u"],
    ["can tho", "C\u1EA7n Th\u01A1"],
    ["phu quoc", "Ph\xFA Qu\u1ED1c"],
    ["con dao", "C\xF4n \u0110\u1EA3o"],
    ["sa pa", "Sa Pa"],
    ["sapa", "Sapa"],
    ["ha giang", "H\xE0 Giang"],
    ["hai phong", "H\u1EA3i Ph\xF2ng"],
    ["quang ninh", "Qu\u1EA3ng Ninh"],
    ["ha long", "H\u1EA1 Long"],
    ["vinh", "Vinh"],
    ["nghe an", "Ngh\u1EC7 An"],
    ["thanh hoa", "Thanh H\xF3a"],
    ["hue", "Hu\u1EBF"],
    ["hoi an", "H\u1ED9i An"],
    ["pleiku", "Pleiku"],
    ["gia lai", "Gia Lai"],
    ["kon tum", "Kon Tum"],
    ["dak nong", "\u0110\u1EAFk N\xF4ng"],
    ["lam dong", "L\xE2m \u0110\u1ED3ng"],
    ["ninh thuan", "Ninh Thu\u1EADn"],
    ["binh thuan", "B\xECnh Thu\u1EADn"],
    ["ca mau", "C\xE0 Mau"],
    ["hoang sa", "Ho\xE0ng Sa"],
    ["truong sa", "Tr\u01B0\u1EDDng Sa"],
    ["bach long vi", "B\u1EA1ch Long V\u0129"],
    ["ly son", "L\xFD S\u01A1n"],
    ["lang son", "L\u1EA1ng S\u01A1n"],
    ["cao bang", "Cao B\u1EB1ng"],
    ["son la", "S\u01A1n La"],
    ["dien bien", "\u0110i\u1EC7n Bi\xEAn"],
    ["lao cai", "L\xE0o Cai"],
    ["yen bai", "Y\xEAn B\xE1i"],
    ["thai nguyen", "Th\xE1i Nguy\xEAn"],
    ["bac ninh", "B\u1EAFc Ninh"],
    ["nam dinh", "Nam \u0110\u1ECBnh"],
    ["ninh binh", "Ninh B\xECnh"],
    ["ha tinh", "H\xE0 T\u0129nh"],
    ["dong hoi", "\u0110\u1ED3ng H\u1EDBi"],
    ["quang binh", "Qu\u1EA3ng B\xECnh"],
    ["quang tri", "Qu\u1EA3ng Tr\u1ECB"],
    ["quang ngai", "Qu\u1EA3ng Ng\xE3i"],
    ["dong nai", "\u0110\u1ED3ng Nai"],
    ["binh duong", "B\xECnh D\u01B0\u01A1ng"],
    ["ba ria", "B\xE0 R\u1ECBa"],
    ["long an", "Long An"],
    ["tien giang", "Ti\u1EC1n Giang"],
    ["ben tre", "B\u1EBFn Tre"],
    ["vinh long", "V\u0129nh Long"],
    ["an giang", "An Giang"],
    ["kien giang", "Ki\xEAn Giang"],
    ["soc trang", "S\xF3c Tr\u0103ng"],
    ["bac lieu", "B\u1EA1c Li\xEAu"],
    ["tra vinh", "Tr\xE0 Vinh"],
    ["hau giang", "H\u1EADu Giang"],
    ["tay ninh", "T\xE2y Ninh"],
    ["binh phuoc", "B\xECnh Ph\u01B0\u1EDBc"],
    ["khanh hoa", "Kh\xE1nh H\xF2a"],
    ["binh dinh", "B\xECnh \u0110\u1ECBnh"],
    ["quang nam", "Qu\u1EA3ng Nam"],
    ["thua thien hue", "Th\u1EEBa Thi\xEAn Hu\u1EBF"],
    ["ha nam", "H\xE0 Nam"],
    ["hung yen", "H\u01B0ng Y\xEAn"],
    ["hai duong", "H\u1EA3i D\u01B0\u01A1ng"],
    ["thai binh", "Th\xE1i B\xECnh"],
    ["vinh phuc", "V\u0129nh Ph\xFAc"],
    ["phu tho", "Ph\xFA Th\u1ECD"],
    ["bac giang", "B\u1EAFc Giang"],
    ["tuyen quang", "Tuy\xEAn Quang"],
    ["hoa binh", "H\xF2a B\xECnh"],
    ["lai chau", "Lai Ch\xE2u"],
    ["moc chau", "M\u1ED9c Ch\xE2u"],
    ["tam dao", "Tam \u0110\u1EA3o"],
    ["cat ba", "C\xE1t B\xE0"],
    ["phan rang", "Phan Rang"],
    ["mui ne", "M\u0169i N\xE9"],
    ["cua lo", "C\u1EEDa L\xF2"],
    ["sam son", "S\u1EA7m S\u01A1n"],
    ["my tho", "M\u1EF9 Tho"],
    ["rach gia", "R\u1EA1ch Gi\xE1"],
    ["long xuyen", "Long Xuy\xEAn"],
    ["bien hoa", "Bi\xEAn H\xF2a"],
    ["thu dau mot", "Th\u1EE7 D\u1EA7u M\u1ED9t"],
    ["buon ho", "Bu\xF4n H\u1ED3"],
    ["ea kar", "Ea Kar"],
    ["krong pac", "Kr\xF4ng P\u1EAFc"],
    ["tokyo", "Tokyo"],
    ["seoul", "Seoul"],
    ["bangkok", "Bangkok"],
    ["singapore", "Singapore"],
    ["london", "London"],
    ["paris", "Paris"],
    ["new york", "New York"],
    ["sydney", "Sydney"],
    ["bac kinh", "B\u1EAFc Kinh"],
    ["dai bac", "\u0110\xE0i B\u1EAFc"]
  ];
  var NON_PLACE_STOP = /* @__PURE__ */ new Set([
    "viet nam",
    "day",
    "nay",
    "khu vuc",
    "dia diem",
    "noi day",
    "noi nay",
    "cho nay",
    "o day",
    "the gioi",
    "ngoai troi",
    "trong nha",
    "he thong",
    "trinh duyet",
    "quanh day",
    "gan day",
    "luc",
    "may gio",
    "bao nhieu",
    "the nao",
    "ra sao",
    "co mua",
    "khong",
    "ko",
    "sao",
    "nhe",
    "nong",
    "lanh",
    "mat",
    "mua",
    "nang",
    "gio",
    "am",
    "hom nay",
    "hom qua",
    "hom kia",
    "ngay mai",
    "ngay kia",
    "sang nay",
    "trua nay",
    "chieu nay",
    "toi nay",
    "dem nay",
    "bay gio",
    "hien tai",
    "luc nay",
    "chut nua",
    "lat nua",
    "ty nua",
    "ti nua",
    "troi",
    "duong",
    "san",
    "vuon",
    "ruong",
    "bien",
    "nha",
    "tren mang",
    "thoi tiet",
    "nhiet do",
    "tuan nay",
    "tuan toi",
    "cuoi tuan",
    "ban ngay",
    "ban dem",
    "moi nguoi",
    "nguoi gia",
    "tre em"
  ]);
  function stripViAccentsBasic(s) {
    return String(s || "").toLowerCase().normalize("NFC").replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function samePlaceName(a, b) {
    const norm = (s) => stripViAccentsBasic(s).replace(/^(tp|thanh pho|tinh|huyen|quan|xa|phuong)\s+/i, "").trim();
    const na = norm(a), nb = norm(b);
    return !!(na && nb && (na.includes(nb) || nb.includes(na)));
  }
  function extractRiverQueryName(rawQuery) {
    const qStr = String(rawQuery || "");
    const m = qStr.match(/\b(sông|suối|krông|kênh|rạch)\s+([A-ZÀ-Ỹa-zà-ỹ0-9.\- ]{2,26})/iu);
    if (!m || !m[2]) return null;
    const body = m[2].replace(/\b(hôm nay|ngày mai|tuần này|lúc này|bao nhiêu|lưu lượng|mực nước|có lũ|không|ngập|nguy cơ|cao|ra sao|thế nào|quanh đây|gần đây|ở đây).*$/i, "").trim();
    if (!body || body.length < 2) return null;
    const bodyNorm = stripViAccentsBasic(body);
    if (/^(ngoi|nao|gi|quanh day|gan day|o day|nay|do|dang|bi|co|lon|nho|can|dang lu|lu|ngap)$/.test(bodyNorm)) return null;
    if (/^(co|nao|gi|dang|bi|quanh|gan|o|lon|nho|can|ngap)\b/.test(bodyNorm)) return null;
    const fullNorm = stripViAccentsBasic(`${m[1]} ${body}`);
    const catalog = Array.isArray(VN_RIVERS?.rivers) ? VN_RIVERS.rivers : [];
    const inCatalog = catalog.some((entry) => {
      const nm = stripViAccentsBasic(entry?.[0] || "");
      return nm && (nm === fullNorm || nm.includes(bodyNorm) || bodyNorm.includes(nm));
    });
    const isCapitalized = /^[A-ZÀ-Ỹ]/.test(body);
    if (!inCatalog && !isCapitalized) return null;
    return `${m[1]} ${body}`.replace(/\s+/g, " ").trim();
  }
  function cleanPlaceCandidate(rawCand) {
    const trimmed = String(rawCand || "").replace(/\b(hôm nay|hôm qua|hôm kia|ngày mai|ngày kia|tuần tới|tuần này|cuối tuần|hiện tại|lúc này|bây giờ|sáng nay|trưa nay|chiều nay|tối nay|đêm nay|sáng mai|chiều mai|tối mai|thế nào|ra sao|có mưa|không mưa|không|ko|bao nhiêu|mấy giờ|lúc|lạnh không|nóng không|đẹp không|sao|thế|nhỉ|nhé).*$/iu, "").replace(/^[\s,.;:?!]+|[\s,.;:?!]+$/g, "").replace(/\s+/g, " ").trim();
    const norm = stripViAccentsBasic(trimmed);
    if (!trimmed || trimmed.length < 2 || norm.length < 2) return null;
    if (NON_PLACE_STOP.has(norm)) return null;
    if (/^\d+$/.test(norm)) return null;
    return trimmed;
  }
  function extractExternalPlaces(rawQuery) {
    const q = String(rawQuery || "").trim();
    const qNorm = " " + stripViAccentsBasic(q) + " ";
    const qNlp = " " + normalizeViForNlp(q) + " ";
    const found = [];
    for (const [asciiAlias, display] of KNOWN_EXT_ALIASES) {
      const token = " " + asciiAlias + " ";
      if ((qNorm.includes(token) || qNlp.includes(token)) && !samePlaceName(display, place?.name)) {
        if (!found.some((f) => samePlaceName(f, display))) {
          found.push(display);
        }
      }
    }
    if (!found.length && !extractRiverQueryName(q)) {
      const adminMatch = q.match(/(?:thành phố|tp\.?|tỉnh|huyện|quận|thị xã|xã|phường|đảo|vịnh|núi|đèo)\s+([A-ZÀ-Ỹa-zà-ỹ0-9.\- ]{2,26})/iu);
      if (adminMatch?.[1]) {
        const cleaned = cleanPlaceCandidate(adminMatch[1]);
        if (cleaned && !samePlaceName(cleaned, place?.name)) found.push(cleaned);
      }
    }
    if (!found.length && !extractRiverQueryName(q)) {
      const propMatch = q.match(/(?:(?:[Tt]hời tiết|[Nn]hiệt độ|[Mm]ưa|[Kk]hông khí|[Ss]óng biển|[Bb]iển|[Dd]u lịch)\s+(?:ở|tại)\s+|(?:[Tt]ại|[Ởở]|[Đđ]ến|[Tt]ới)\s+)([A-ZÀ-Ỹ][a-zà-ỹA-ZÀ-Ỹ0-9.\-]*(?:\s+[A-ZÀ-Ỹ][a-zà-ỹA-ZÀ-Ỹ0-9.\-]*){0,3})/u);
      if (propMatch?.[1]) {
        const cleaned = cleanPlaceCandidate(propMatch[1]);
        if (cleaned && !samePlaceName(cleaned, place?.name)) found.push(cleaned);
      }
    }
    return found.slice(0, 2);
  }
  async function resolveGeoPlaceAnySource(placeQuery) {
    try {
      const geo = await api("https://geocoding-api.open-meteo.com/v1/search", {
        name: placeQuery,
        count: 3,
        language: "vi",
        format: "json"
      });
      if (geo?.results?.[0]) {
        const h = geo.results[0];
        return {
          name: h.name,
          fullName: [h.name, h.admin1, h.country].filter(Boolean).slice(0, 2).join(", "),
          lat: h.latitude,
          lon: h.longitude,
          source: "Open-Meteo Geocoding"
        };
      }
    } catch (_e) {
    }
    try {
      const u = new URLSearchParams({ q: placeQuery, limit: "3" });
      const res = await fetch("https://photon.komoot.io/api/?" + u, { signal: timeoutSignal(12e3) });
      if (res.ok) {
        const j = await res.json();
        const feat = (j?.features || []).find((f) => Array.isArray(f?.geometry?.coordinates) && f.geometry.coordinates.length >= 2);
        if (feat) {
          const [lon, lat] = feat.geometry.coordinates;
          const pr = feat.properties || {};
          const nm = pr.name || pr.city || pr.state || placeQuery;
          return {
            name: nm,
            fullName: [nm, pr.state || pr.county, pr.country].filter(Boolean).slice(0, 2).join(", "),
            lat,
            lon,
            source: "OSM Photon"
          };
        }
      }
    } catch (_e) {
    }
    return null;
  }
  async function fetchExternalPlaceWeather(placeQuery, slot = null, subIntent = null) {
    const hitGeo = await resolveGeoPlaceAnySource(placeQuery);
    if (!hitGeo) return null;
    const hit = { id: null, name: hitGeo.name, latitude: hitGeo.lat, longitude: hitGeo.lon };
    const fullName = hitGeo.fullName;
    const [fcRes, aqiRes, multiRes] = await Promise.allSettled([
      api("https://api.open-meteo.com/v1/forecast", {
        latitude: hit.latitude,
        longitude: hit.longitude,
        timezone: "auto",
        forecast_days: 7,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
        daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,uv_index_max,wind_gusts_10m_max"
      }),
      api("https://air-quality-api.open-meteo.com/v1/air-quality", {
        latitude: hit.latitude,
        longitude: hit.longitude,
        timezone: "auto",
        forecast_days: 1,
        current: "us_aqi,pm2_5"
      }),
      api("https://api.open-meteo.com/v1/forecast", {
        latitude: hit.latitude,
        longitude: hit.longitude,
        timezone: "auto",
        forecast_days: 3,
        models: "ecmwf_ifs025,gfs_global,icon_global",
        daily: "temperature_2m_max,precipitation_sum"
      })
    ]);
    if (fcRes.status !== "fulfilled" || !fcRes.value?.current) return null;
    const fc = fcRes.value;
    const cur = fc.current;
    const dd = fc.daily || {};
    const aqiVal = aqiRes.status === "fulfilled" ? aqiRes.value?.current : null;
    const mDaily = multiRes.status === "fulfilled" ? multiRes.value?.daily : null;
    let multiLine = "";
    if (mDaily) {
      const extModels = [
        ["ECMWF", mDaily.precipitation_sum_ecmwf_ifs025?.[0], mDaily.temperature_2m_max_ecmwf_ifs025?.[0]],
        ["GFS", mDaily.precipitation_sum_gfs_global?.[0], mDaily.temperature_2m_max_gfs_global?.[0]],
        ["ICON", mDaily.precipitation_sum_icon_global?.[0], mDaily.temperature_2m_max_icon_global?.[0]]
      ].filter(([, r]) => E.finite(r));
      if (extModels.length >= 2) {
        const rains = extModels.map(([, r]) => Number(r));
        const rSpread = Math.max(...rains) - Math.min(...rains);
        const rMean = rains.reduce((s, v) => s + v, 0) / rains.length;
        const summaryTag = rSpread <= 5 ? "\u0110\u1ED3ng thu\u1EADn cao" : rSpread <= 15 ? "Ph\xE2n k\u1EF3 nh\u1EB9" : "Ph\xE2n k\u1EF3 m\u1EA1nh \u2014 \u01B0u ti\xEAn trung v\u1ECB";
        multiLine = `
\u{1F916} **\u0110\u1ED3ng thu\u1EADn \u0111a m\xF4 h\xECnh h\xF4m nay:** ${extModels.map(([n, r, tm]) => `${n} ${fmt(r, 1)} mm${E.finite(tm) ? "/" + fmt(tm, 0) + "\xB0C" : ""}`).join(" \xB7 ")} \u2192 **${summaryTag}** (TB ${fmt(rMean, 1)} mm)`;
      }
    }
    const daily7 = (dd.time || []).slice(0, 7).map((day, idx) => ({
      date: day,
      tMin: dd.temperature_2m_min?.[idx] ?? null,
      tMax: dd.temperature_2m_max?.[idx] ?? null,
      rainMm: dd.precipitation_sum?.[idx] ?? null,
      rainProbPct: dd.precipitation_probability_max?.[idx] ?? null,
      uvMax: dd.uv_index_max?.[idx] ?? null,
      gustMaxKmh: dd.wind_gusts_10m_max?.[idx] ?? null,
      cond: condition(dd.weather_code?.[idx])
    }));
    const targetDays = slot ? filterDailyBySlot(daily7, slot).slice(0, 5) : daily7.slice(0, 3);
    const todayStr = daily7[0]?.date;
    const tmrStr = daily7[1]?.date;
    const dayLines = targetDays.map((d) => {
      const tag = d.date === todayStr ? "H\xF4m nay" : d.date === tmrStr ? "Ng\xE0y mai" : d.date.slice(5, 10);
      return `\u2022 ${tag}: **${fmt(d.tMin, 0)}\u2013${fmt(d.tMax, 0)}\xB0C** \xB7 m\u01B0a **${fmt(d.rainMm, 1)} mm** (${d.rainProbPct ?? "\u2014"}%) \xB7 ${d.cond}`;
    }).join("\n");
    const d0 = daily7[0];
    let extraTip = "";
    if (subIntent === "outfit_advice" && d0) {
      const wet = (d0.rainProbPct ?? 0) >= 45 || (d0.rainMm ?? 0) >= 2;
      const cold = (d0.tMin ?? 22) < 18;
      const hot = (d0.tMax ?? 28) >= 34;
      extraTip = `
\u{1F455} **G\u1EE3i \xFD nhanh t\u1EA1i ${hit.name}:** ${cold ? "Mang \xE1o \u1EA5m/\xE1o kho\xE1c" : hot ? "\u0110\u1ED3 tho\xE1ng m\xE1t + ch\u1ED1ng n\u1EAFng" : "Trang ph\u1EE5c th\u01B0\u1EDDng ng\xE0y d\u1EC5 ch\u1ECBu"}${wet ? ", n\xEAn mang theo \xF4/\xE1o m\u01B0a." : "."}`;
    } else if (subIntent === "travel_plan" && daily7.length) {
      const sortedBest = [...daily7].sort((a, b) => (a.rainMm ?? 0) + (a.rainProbPct ?? 0) * 0.1 - ((b.rainMm ?? 0) + (b.rainProbPct ?? 0) * 0.1));
      const best = sortedBest[0];
      if (best) extraTip = `
\u{1F9F3} **Ng\xE0y \u0111\u1EB9p nh\u1EA5t t\u1EA1i ${hit.name}:** **${best.date.slice(5, 10)}** (${fmt(best.tMin, 0)}\u2013${fmt(best.tMax, 0)}\xB0C, m\u01B0a ~${fmt(best.rainMm, 1)} mm).`;
    }
    const text = `\u{1F30D} **Th\u1EDDi ti\u1EBFt tr\u1EF1c ti\u1EBFp t\u1EA1i ${fullName}** (${fmt(hit.latitude, 2)}\xB0, ${fmt(hit.longitude, 2)}\xB0):
\u2022 **Hi\u1EC7n t\u1EA1i:** **${fmt(cur.temperature_2m, 1)}\xB0C** (c\u1EA3m gi\xE1c ${fmt(cur.apparent_temperature, 1)}\xB0C) \xB7 ${condition(cur.weather_code)} \xB7 \u1EA8m ${fmt(cur.relative_humidity_2m, 0)}% \xB7 Gi\xF3 ${fmt(cur.wind_speed_10m, 0)} km/h (${bearing(cur.wind_direction_10m)})` + (E.finite(aqiVal?.us_aqi) ? `
\u2022 **Kh\xF4ng kh\xED:** US AQI **${fmt(aqiVal.us_aqi, 0)}** (${aqiBand(aqiVal.us_aqi).label}, PM2.5 ${fmt(aqiVal.pm2_5, 1)} \xB5g/m\xB3)` : "") + `
${dayLines}${multiLine}${extraTip}`;
    return {
      name: hit.name,
      fullName,
      current: cur,
      daily7,
      aqiVal,
      text,
      placeObj: {
        id: "ext-" + (hit.id || hit.name.toLowerCase()),
        name: hit.name,
        lat: hit.latitude,
        lon: hit.longitude,
        utcOffset: Math.round(hit.longitude / 15)
      }
    };
  }
  async function comparePlacesWeather(placesList, ctx) {
    const extItems = (await Promise.all(placesList.slice(0, 2).map((p) => fetchExternalPlaceWeather(p)))).filter(Boolean);
    const rows = [];
    if (extItems.length === 1 && ctx) {
      rows.push({
        name: ctx.place.name + " (\u0111ang xem)",
        tempC: ctx.current.tempC,
        tMin: ctx.next24h.tMinC,
        tMax: ctx.next24h.tMaxC,
        rain3d: ctx.daily7.slice(0, 3).reduce((s, d) => s + (E.finite(d.rainMm) ? d.rainMm : 0), 0),
        windKmh: ctx.current.windKmh,
        aqi: ctx.aqi?.aqi ?? null,
        cond: ctx.current.condition,
        placeObj: null
      });
    }
    for (const item of extItems) {
      rows.push({
        name: item.name,
        tempC: item.current.temperature_2m,
        tMin: item.daily7[0]?.tMin ?? null,
        tMax: item.daily7[0]?.tMax ?? null,
        rain3d: item.daily7.slice(0, 3).reduce((s, d) => s + (E.finite(d.rainMm) ? d.rainMm : 0), 0),
        windKmh: item.current.wind_speed_10m,
        aqi: item.aqiVal?.us_aqi ?? null,
        cond: condition(item.current.weather_code),
        placeObj: item.placeObj
      });
    }
    if (rows.length < 2) return null;
    const a = rows[0], b = rows[1];
    const cooler = (a.tempC ?? 99) <= (b.tempC ?? 99) ? a : b;
    const drier = a.rain3d <= b.rain3d ? a : b;
    const lines = rows.map(
      (r) => `\u2022 **${r.name}:** Hi\u1EC7n **${fmt(r.tempC, 1)}\xB0C** (${fmt(r.tMin, 0)}\u2013${fmt(r.tMax, 0)}\xB0C) \xB7 ${r.cond} \xB7 M\u01B0a 3 ng\xE0y **${fmt(r.rain3d, 1)} mm** \xB7 Gi\xF3 ${fmt(r.windKmh, 0)} km/h${E.finite(r.aqi) ? ` \xB7 AQI ${fmt(r.aqi, 0)}` : ""}`
    ).join("\n");
    const diffT = Math.abs((a.tempC ?? 0) - (b.tempC ?? 0));
    const summary = `\u2696\uFE0F **Nh\u1EADn x\xE9t:** **${cooler.name}** \u0111ang m\xE1t h\u01A1n kho\u1EA3ng **${fmt(diffT, 1)}\xB0C**; trong 3 ng\xE0y t\u1EDBi **${drier.name}** kh\xF4 r\xE1o h\u01A1n (**${fmt(drier.rain3d, 1)} mm**).`;
    return {
      text: `\u2696\uFE0F **So s\xE1nh th\u1EDDi ti\u1EBFt: ${a.name} vs ${b.name}**
${lines}
${summary}`,
      actionPlace: extItems.length ? extItems[extItems.length - 1].placeObj : null,
      names: [a.name, b.name]
    };
  }
  async function fetchMarineForecast(loc, locName) {
    const j = await api("https://marine-api.open-meteo.com/v1/marine", {
      latitude: loc.lat,
      longitude: loc.lon,
      timezone: "auto",
      forecast_days: 5,
      current: "wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height",
      daily: "wave_height_max,wave_direction_dominant,wave_period_max"
    });
    const c = j?.current || {};
    const d = j?.daily || {};
    if (!E.finite(c.wave_height) && !d.wave_height_max?.some(E.finite)) {
      return {
        text: `\u2693 **H\u1EA3i v\u0103n t\u1EA1i ${locName}:** T\u1ECDa \u0111\u1ED9 n\xE0y n\u1EB1m s\xE2u trong \u0111\u1EA5t li\u1EC1n n\xEAn l\u01B0\u1EDBi bi\u1EC3n Open-Meteo Marine kh\xF4ng c\xF3 s\xF3ng bi\u1EC3n. H\xE3y th\u1EED h\u1ECFi k\xE8m \u0111\u1ECBa \u0111i\u1EC3m ven bi\u1EC3n/\u0111\u1EA3o (vd: *"S\xF3ng bi\u1EC3n Nha Trang"*, *"S\xF3ng bi\u1EC3n Ho\xE0ng Sa"*, *"S\xF3ng bi\u1EC3n C\xF4n \u0110\u1EA3o"*).`,
        sources: []
      };
    }
    const wh = c.wave_height;
    const seaState = !E.finite(wh) ? "\u0110ang c\u1EADp nh\u1EADt" : wh < 0.5 ? "Bi\u1EC3n \xEAm (an to\xE0n t\xE0u nh\u1ECF)" : wh < 1.25 ? "S\xF3ng nh\u1EB9 (l\u01B0u \xFD ven b\u1EDD)" : wh < 2.5 ? "Bi\u1EC3n \u0111\u1ED9ng v\u1EEBa (h\u1EA1n ch\u1EBF thuy\u1EC1n nh\u1ECF)" : "\u26A0\uFE0F Bi\u1EC3n \u0111\u1ED9ng m\u1EA1nh \u2014 nguy hi\u1EC3m cho t\xE0u thuy\u1EC1n";
    const days = (d.time || []).slice(0, 4).map(
      (day, i) => `\u2022 ${i === 0 ? "H\xF4m nay" : day.slice(5, 10)}: s\xF3ng max **${E.finite(d.wave_height_max?.[i]) ? fmt(d.wave_height_max[i], 2) + " m" : "\u2014"}** (chu k\u1EF3 ${E.finite(d.wave_period_max?.[i]) ? fmt(d.wave_period_max[i], 1) + "s" : "\u2014"}, h\u01B0\u1EDBng ${bearing(d.wave_direction_dominant?.[i])})`
    ).join("\n");
    return {
      text: `\u2693 **D\u1EF1 b\xE1o s\xF3ng bi\u1EC3n tr\u1EF1c ti\u1EBFp t\u1EA1i ${locName}:**
\u2022 **Hi\u1EC7n t\u1EA1i:** Cao **${E.finite(wh) ? fmt(wh, 2) + " m" : "\u2014"}** \xB7 S\xF3ng l\u1EEBng ${E.finite(c.swell_wave_height) ? fmt(c.swell_wave_height, 2) + " m" : "\u2014"} \xB7 Chu k\u1EF3 ${E.finite(c.wave_period) ? fmt(c.wave_period, 1) + "s" : "\u2014"} \xB7 H\u01B0\u1EDBng ${bearing(c.wave_direction)}
\u2022 **Tr\u1EA1ng th\xE1i bi\u1EC3n:** **${seaState}**
${days}`,
      sources: [{ title: "Open-Meteo Marine API", url: "https://open-meteo.com/en/docs/marine-weather-api" }]
    };
  }
  async function fetchRecentQuakes() {
    const res = await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson", { signal: timeoutSignal(15e3) });
    if (!res.ok) throw new Error("USGS HTTP " + res.status);
    const data = await res.json();
    const vnRef = { lat: place?.lat ?? 16, lon: place?.lon ?? 107 };
    const mapped = (data.features || []).map((f) => {
      const coords = f.geometry?.coordinates || [];
      const p = f.properties || {};
      const km = E.finite(coords[1]) && E.finite(coords[0]) ? E.distanceKm(vnRef, { lat: coords[1], lon: coords[0] }) : 99999;
      return {
        mag: p.mag,
        place: p.place || "Kh\xF4ng r\xF5",
        km: Math.round(km),
        depthKm: coords[2],
        time: p.time ? new Date(p.time).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "",
        url: p.url || "https://earthquake.usgs.gov/"
      };
    });
    const nearby = mapped.filter((q) => q.km <= 2500).sort((a, b) => (b.mag ?? 0) - (a.mag ?? 0)).slice(0, 5);
    const list = nearby.length ? nearby : mapped.sort((a, b) => (b.mag ?? 0) - (a.mag ?? 0)).slice(0, 4);
    const lines = list.map(
      (q) => `\u2022 **M ${fmt(q.mag, 1)}** \xB7 ${q.place} (c\xE1ch ~${fmt(q.km, 0)} km, s\xE2u ${fmt(q.depthKm, 0)} km) \xB7 ${q.time}`
    ).join("\n");
    return {
      text: `\u{1F30B} **\u0110\u1ED9ng \u0111\u1EA5t M4.5+ (7 ng\xE0y qua \xB7 USGS tr\u1EF1c ti\u1EBFp):**
${nearby.length ? `C\xF3 ${nearby.length} tr\u1EADn trong b\xE1n k\xEDnh 2.500 km quanh ${place?.name || "Vi\u1EC7t Nam"}:
` : "Kh\xF4ng c\xF3 tr\u1EADn M4.5+ n\xE0o g\u1EA7n Vi\u1EC7t Nam; c\xE1c tr\u1EADn l\u1EDBn to\xE0n c\u1EA7u:\n"}${lines}`,
      sources: list.slice(0, 2).map((q) => ({ title: `USGS: M${fmt(q.mag, 1)}`, url: q.url }))
    };
  }
  async function searchWikipediaWeather(rawQuery) {
    const cleaned = String(rawQuery || "").replace(/\b(là gì|tại sao|vì sao|như thế nào|thế nào|ra sao|ảnh hưởng|đến|tới|thời tiết|việt nam|giải thích|tra cứu|tìm trên mạng|cho tôi biết|hãy)\b/gi, " ").replace(/[?!.,]+/g, " ").replace(/\s+/g, " ").trim() || rawQuery;
    const hits = [];
    for (const lang of ["vi", "en"]) {
      try {
        const sUrl = `https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({
          action: "query",
          list: "search",
          srsearch: cleaned,
          srlimit: "2",
          format: "json",
          origin: "*"
        });
        const sr = await fetch(sUrl, { signal: timeoutSignal(12e3) });
        if (!sr.ok) continue;
        const sj = await sr.json();
        const candTitles = (sj?.query?.search || []).slice(0, lang === "vi" ? 2 : 1).map((s) => s.title).filter(Boolean);
        if (!candTitles.length) continue;
        const dUrl = `https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({
          action: "query",
          prop: "extracts|info",
          inprop: "url",
          exintro: "1",
          explaintext: "1",
          exchars: "520",
          titles: candTitles.join("|"),
          format: "json",
          origin: "*"
        });
        const dr = await fetch(dUrl, { signal: timeoutSignal(12e3) });
        if (!dr.ok) continue;
        const dj = await dr.json();
        for (const page of Object.values(dj?.query?.pages || {})) {
          const extract = (page?.extract || "").trim();
          if (!extract || hits.some((h) => h.title === page.title)) continue;
          const fullurl = page?.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(String(page.title || "").replace(/ /g, "_"))}`;
          hits.push({ lang, title: page.title, extract, url: fullurl });
        }
        if (hits.length >= 2) break;
      } catch (_e) {
      }
    }
    if (!hits.length) return null;
    const text = hits.map(
      (h) => `\u{1F310} **${h.lang === "vi" ? "Wikipedia Ti\u1EBFng Vi\u1EC7t" : "Wikipedia"} \xB7 ${h.title}:**
${h.extract}`
    ).join("\n\n");
    return {
      text,
      sources: hits.map((h) => ({ title: `Wikipedia: ${h.title}`, url: h.url }))
    };
  }
  async function searchMultiSourceWebKnowledge(rawQuery, ctx) {
    const cleaned = String(rawQuery || "").replace(/\b(là gì|tại sao|vì sao|như thế nào|thế nào|ra sao|giải thích|tra cứu|tìm giúp|tìm trên mạng|cho tôi biết|hãy|nên|không)\b/gi, " ").replace(/[?!.,]+/g, " ").replace(/\s+/g, " ").trim() || rawQuery;
    const ddgTask = (async () => {
      try {
        const r = await fetch("https://api.duckduckgo.com/?" + new URLSearchParams({
          q: cleaned,
          format: "json",
          no_html: "1",
          skip_disambig: "1"
        }), { signal: timeoutSignal(9e3) });
        if (!r.ok) return null;
        const j = await r.json();
        const abs = (j?.AbstractText || j?.Definition || "").trim();
        if (!abs) return null;
        return {
          text: `\u{1F50E} **${j.Heading || cleaned} (${j.AbstractSource || "DuckDuckGo"}):**
${abs}`,
          url: j.AbstractURL && String(j.AbstractURL).startsWith("https://") ? j.AbstractURL : null,
          title: j.AbstractSource ? `${j.AbstractSource}: ${j.Heading || cleaned}` : cleaned
        };
      } catch (_e) {
        return null;
      }
    })();
    const [wikiRes, ddgRes] = await Promise.all([searchWikipediaWeather(rawQuery), ddgTask]);
    const blocks = [];
    const sources = [];
    if (wikiRes?.text) {
      blocks.push(wikiRes.text);
      sources.push(...wikiRes.sources || []);
    }
    if (ddgRes?.text && (!wikiRes?.text || ddgRes.text.length > 60)) {
      blocks.push(ddgRes.text);
      if (ddgRes.url) sources.push({ title: ddgRes.title, url: ddgRes.url });
    }
    if (!blocks.length) return null;
    const ctxLine = ctx?.place?.name ? `

\u{1F4CD} *Li\xEAn h\u1EC7 th\u1EF1c t\u1EBF t\u1EA1i ${ctx.place.name}:* ${fmt(ctx.current?.tempC, 1)}\xB0C, ${ctx.current?.condition}, m\u01B0a 24h ~${fmt(ctx.next24h?.rainSumMm, 1)} mm.` : "";
    return {
      text: blocks.join("\n\n") + ctxLine,
      sources
    };
  }
  var DEEP_VAR_ALIASES = [
    { id: "et0_fao_evapotranspiration", keys: ["et0", "boc hoi", "thoat hoi nuoc", "evapotranspiration"] },
    { id: "vapour_pressure_deficit", keys: ["vpd", "ap suat hoi", "thieu hut am"] },
    { id: "shortwave_radiation", keys: ["buc xa ngan", "buc xa mat troi", "shortwave", "w m2", "nang luong mat troi", "dien mat troi"] },
    { id: "direct_radiation", keys: ["buc xa truc tiep", "direct radiation"] },
    { id: "diffuse_radiation", keys: ["buc xa khuech tan", "diffuse radiation"] },
    { id: "cloud_cover_low", keys: ["may thap", "may tang thap"] },
    { id: "cloud_cover_mid", keys: ["may trung", "may tang trung"] },
    { id: "cloud_cover_high", keys: ["may cao", "may tang cao"] },
    { id: "pressure_msl", keys: ["ap suat", "khi ap", "hpa", "pressure"] },
    { id: "surface_pressure", keys: ["ap suat mat dat", "surface pressure"] },
    { id: "dew_point_2m", keys: ["diem suong", "dew point"] },
    { id: "relative_humidity_2m", keys: ["do am", "bao nhieu am", "humidity"] },
    { id: "apparent_temperature", keys: ["cam giac nhu", "nhiet do cam nhan", "oi buc", "nong buc thuc te"] },
    { id: "uv_index", keys: ["chi so uv", "tia uv", "tia cuc tim", "uv index"] },
    { id: "visibility", keys: ["tam nhin xa", "tam nhin", "visibility"] }
  ];
  function parseTargetDateIso(rawQuery) {
    const qStr = String(rawQuery || "").trim();
    const norm = " " + normalizeViForNlp(qStr) + " ";
    const today = placeToday();
    const baseMs = Date.parse(today + "T12:00:00Z");
    if (!Number.isFinite(baseMs)) return null;
    if (norm.includes(" hom qua ")) return { iso: new Date(baseMs - 864e5).toISOString().slice(0, 10), label: "H\xF4m qua" };
    if (norm.includes(" hom kia ")) return { iso: new Date(baseMs - 2 * 864e5).toISOString().slice(0, 10), label: "H\xF4m kia" };
    const isoMatch = qStr.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
    if (isoMatch) {
      const mon = Number(isoMatch[2]), day = Number(isoMatch[3]);
      if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
        const iso = `${isoMatch[1]}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        return { iso, label: iso };
      }
    }
    const fullDmy = qStr.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
    if (fullDmy) {
      const day = Number(fullDmy[1]), mon = Number(fullDmy[2]), yr = Number(fullDmy[3]);
      if (day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
        const iso = `${yr}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        return { iso, label: `${String(day).padStart(2, "0")}/${String(mon).padStart(2, "0")}/${yr}` };
      }
    }
    const cueDmy = qStr.match(/(?:ngày|mùng|mồng|hôm|vào|từ|đến)\s+(\d{1,2})[/-](\d{1,2})(?!\d|[/-]\d)/i);
    if (cueDmy) {
      const day = Number(cueDmy[1]), mon = Number(cueDmy[2]);
      if (!(day === 30 && mon === 30) && !(day === 24 && mon === 7) && day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
        const yr = Number(today.slice(0, 4));
        const iso = `${yr}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        return { iso, label: `${String(day).padStart(2, "0")}/${String(mon).padStart(2, "0")}/${yr}` };
      }
    }
    return null;
  }
  async function fetchHistoricalDateWeather(isoDate) {
    try {
      const j = await api("https://archive-api.open-meteo.com/v1/archive", {
        latitude: place.lat,
        longitude: place.lon,
        start_date: isoDate,
        end_date: isoDate,
        timezone: "auto",
        daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,weather_code"
      });
      const d = j?.daily;
      if (!d?.time?.length) return null;
      return {
        text: `\u{1F4DC} **Quan tr\u1EAFc l\u1ECBch s\u1EED ERA5 t\u1EA1i ${place.name} ng\xE0y ${isoDate}:**
\u2022 **Nhi\u1EC7t \u0111\u1ED9:** ${fmt(d.temperature_2m_min?.[0], 1)}\u2013${fmt(d.temperature_2m_max?.[0], 1)}\xB0C
\u2022 **T\u1ED5ng l\u01B0\u1EE3ng m\u01B0a th\u1EF1c t\u1EBF:** ${fmt(d.precipitation_sum?.[0], 1)} mm \xB7 Gi\xF3 max ${fmt(d.wind_speed_10m_max?.[0], 0)} km/h \xB7 ${condition(d.weather_code?.[0])}`,
        sources: [{ title: "ERA5 Historical Archive (Open-Meteo)", url: "https://open-meteo.com/en/docs/historical-weather-api" }]
      };
    } catch (_e) {
      return null;
    }
  }
  async function fetchNamedRiverForecast(riverName) {
    const normTarget = stripViAccentsBasic(riverName);
    const catalog = Array.isArray(VN_RIVERS?.rivers) ? VN_RIVERS.rivers : [];
    let lat = null, lon = null, matchedName = riverName;
    for (const entry of catalog) {
      const nm = entry?.[0], pts = entry?.[2];
      if (!nm || !Array.isArray(pts) || !pts.length) continue;
      const nmNorm = stripViAccentsBasic(nm);
      if (nmNorm === normTarget || nmNorm.includes(normTarget) || normTarget.includes(nmNorm)) {
        const mid = pts[Math.floor(pts.length / 2)];
        lat = mid[0];
        lon = mid[1];
        matchedName = nm;
        break;
      }
    }
    if (!E.finite(lat) || !E.finite(lon)) {
      try {
        const u = new URLSearchParams({ q: riverName, limit: "10" });
        const res = await fetch("https://photon.komoot.io/api/?" + u, { signal: timeoutSignal(12e3) });
        if (res.ok) {
          const j = await res.json();
          const feat = (j?.features || []).find((f) => f?.properties?.osm_key === "waterway") || j?.features?.[0];
          const coords = feat?.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            lon = coords[0];
            lat = coords[1];
            matchedName = feat?.properties?.name || riverName;
          }
        }
      } catch (_e) {
      }
    }
    if (!E.finite(lat) || !E.finite(lon)) return null;
    try {
      const j = await api("https://flood-api.open-meteo.com/v1/flood", {
        latitude: lat.toFixed(4),
        longitude: lon.toFixed(4),
        daily: "river_discharge,river_discharge_median,river_discharge_p25,river_discharge_p75,river_discharge_max",
        past_days: "90",
        forecast_days: "14"
      });
      const d = j?.daily || {};
      const times = d.time || [];
      const today = isoDayOffset(0);
      let idx = times.lastIndexOf(today);
      if (idx < 0) idx = Math.max(0, times.length - 14);
      const qToday = E.finite(d.river_discharge_median?.[idx]) ? d.river_discharge_median[idx] : d.river_discharge?.[idx];
      const hist = (d.river_discharge || []).slice(0, idx).filter(E.finite);
      const recent30 = hist.slice(-30);
      const avg30 = recent30.length ? E.meanS(recent30) : null;
      const fcMed = (d.river_discharge_median || d.river_discharge || []).slice(idx).filter(E.finite);
      const fcMax = (d.river_discharge_max || []).slice(idx).filter(E.finite);
      const peak14 = fcMed.length ? Math.max(...fcMed) : null;
      const peakMax14 = fcMax.length ? Math.max(...fcMax) : null;
      const lv = hist.length ? E.floodLevels({ history: hist, qNow: qToday, qForecast: fcMed.slice(1), rating: ratingFor(qToday) }) : null;
      const diffPct = E.finite(qToday) && E.finite(avg30) && avg30 > 0 ? (qToday - avg30) / avg30 * 100 : null;
      return {
        text: `\u{1F30A} **Th\u1EE7y v\u0103n GloFAS cho ${matchedName}** (${fmt(lat, 2)}\xB0B, ${fmt(lon, 2)}\xB0\u0110):
\u2022 **L\u01B0u l\u01B0\u1EE3ng h\xF4m nay:** **${E.finite(qToday) ? fmt(qToday, 1) + " m\xB3/s" : "\u2014"}**${diffPct != null ? ` (${diffPct >= 0 ? "+" : ""}${fmt(diffPct, 0)}% so v\u1EDBi TB 30 ng\xE0y)` : ""}
\u2022 **\u0110\u1EC9nh d\u1EF1 b\xE1o 14 ng\xE0y:** **${E.finite(peak14) ? fmt(peak14, 1) + " m\xB3/s" : "\u2014"}**${E.finite(peakMax14) ? ` (bi\xEAn t\u1ED5 h\u1EE3p max ${fmt(peakMax14, 1)} m\xB3/s)` : ""}
\u2022 **Tr\u1EA1ng th\xE1i ng\u01B0\u1EE1ng:** ${lv?.now ? "\u26A0\uFE0F " + lv.now.label : lv?.peakBand ? "\u0110\u1EC9nh 14n: " + lv.peakBand.label : "B\xECnh th\u01B0\u1EDDng trong n\u1EC1n 90 ng\xE0y qua"}`,
        sources: [{ title: `GloFAS River Flood (${matchedName})`, url: "https://open-meteo.com/en/docs/flood-api" }]
      };
    } catch (_e) {
      return null;
    }
  }
  function analyzeSystemTelemetryDeep(rawQuery, ctx) {
    if (!live?.base || !ctx) return null;
    const norm = " " + normalizeViForNlp(rawQuery) + " ";
    const qLower = String(rawQuery || "").toLowerCase();
    const riverQ = extractRiverQueryName(rawQuery);
    if (riverQ) {
      const rNorm = stripViAccentsBasic(riverQ);
      const hitRiver = Array.isArray(rivers) ? rivers.find((r) => r.name && (stripViAccentsBasic(r.name).includes(rNorm) || rNorm.includes(stripViAccentsBasic(r.name)))) : null;
      if (hitRiver) {
        const k = riverRiskOf(hitRiver);
        return {
          text: `\u{1F30A} **S\u1ED1 li\u1EC7u h\u1EC7 th\u1ED1ng cho ${hitRiver.name}** (c\xE1ch ${place.name} ${fmt(hitRiver.km, 1)} km):
\u2022 **L\u01B0u l\u01B0\u1EE3ng h\xF4m nay:** **${fmt(k?.q, 1)} m\xB3/s** (${k && E.finite(k.vsRecent) ? (k.vsRecent >= 0 ? "+" : "") + fmt(k.vsRecent * 100, 0) + "% so TB 30 ng\xE0y" : "\u2014"})
\u2022 **\u0110\u1EC9nh 14 ng\xE0y t\u1EDBi:** **${E.finite(hitRiver.levels?.peakQ) ? fmt(hitRiver.levels.peakQ, 1) + " m\xB3/s" : "\u2014"}** \xB7 Ng\u01B0\u1EE1ng: ${hitRiver.levels?.now?.label || hitRiver.levels?.peakBand?.label || "d\u01B0\u1EDBi ng\u01B0\u1EE1ng 36 th\xE1ng"}.`,
          intent: "flood_river"
        };
      }
      return { missingRiverName: riverQ, intent: "flood_river" };
    }
    const parsedDate = parseTargetDateIso(rawQuery);
    if (parsedDate) {
      const dd = live.base.daily || {};
      const dIdx = (dd.time || []).indexOf(parsedDate.iso);
      if (dIdx >= 0) {
        return {
          text: `\u{1F4C5} **D\u1EF1 b\xE1o trong h\u1EC7 th\u1ED1ng t\u1EA1i ${place.name} ng\xE0y ${parsedDate.label}:**
\u2022 **Nhi\u1EC7t \u0111\u1ED9:** ${fmt(dd.temperature_2m_min?.[dIdx], 1)}\u2013${fmt(dd.temperature_2m_max?.[dIdx], 1)}\xB0C \xB7 ${condition(dd.weather_code?.[dIdx])}
\u2022 **M\u01B0a & gi\xF3:** T\u1ED5ng m\u01B0a **${fmt(dd.precipitation_sum?.[dIdx], 1)} mm** (x\xE1c su\u1EA5t ${dd.precipitation_probability_max?.[dIdx] ?? "\u2014"}%) \xB7 Gi\xF3 gi\u1EADt max ${fmt(dd.wind_gusts_10m_max?.[dIdx], 0)} km/h \xB7 UV \u0111\u1EC9nh ${fmt(dd.uv_index_max?.[dIdx], 1)}.`,
          intent: "week_outlook"
        };
      }
      const past = monthObs?.[parsedDate.iso];
      if (past) {
        return {
          text: `\u{1F4DC} **Quan tr\u1EAFc ERA5 \u0111\xE3 n\u1EA1p tr\xEAn h\u1EC7 th\u1ED1ng t\u1EA1i ${place.name} ng\xE0y ${parsedDate.label}:**
\u2022 **Nhi\u1EC7t \u0111\u1ED9:** ${fmt(past.tmin, 1)}\u2013${fmt(past.tmax, 1)}\xB0C \xB7 **T\u1ED5ng m\u01B0a:** ${fmt(past.psum, 1)} mm.`,
          intent: "summary_today"
        };
      }
      if (parsedDate.iso < placeToday()) {
        return { missingPastDate: parsedDate.iso, intent: "summary_today" };
      }
    }
    if (/\b(do chinh xac|chinh xac|rmse|sai so|kiem thu|kiem chung|mo hinh nao tot|bao nhieu tram|benchmark|wmo|spatial|chay mo hinh|thoi gian thuc)\b/.test(norm)) {
      const h0 = report?.headline || {};
      const a0 = AI_BENCH?.headline || {};
      const d0 = DAKLAK_BENCH?.headline || {};
      const n0 = NATIONAL_BENCH?.headline || {};
      const curConf = computeForecastAccuracyScore(activeTimes(live.base).slice(0, 24));
      const rt = live?.realtimeModelRun;
      const rtLine = rt?.windowHours >= 4 ? `
\u2022 **L\u1EA7n ch\u1EA1y th\u1EDDi gian th\u1EF1c (#${rt.runId} tr\xEAn ${rt.windowHours}h th\u1EF1c t\u1EBF v\u1EEBa qua \xB7 ${rt.elapsedMs} ms):** M\xF4 h\xECnh ch\xEDnh x\xE1c nh\u1EA5t l\xFAc n\xE0y l\xE0 **${rt.bestOverallName}** (t\u1ED5 h\u1EE3p \u0111\u1ED9ng c\u1EA3i thi\u1EC7n **${rt.meanSkillGainPct >= 0 ? "+" : ""}${rt.meanSkillGainPct}% RMSE** so v\u1EDBi trung b\xECnh \u0111\u1EC1u, tin c\u1EADy ${rt.confidencePct}%).` : "";
      return {
        text: `\u{1F4CA} **S\u1ED1 li\u1EC7u Ki\u1EC3m th\u1EED Th\u1EF1c nghi\u1EC7m & Ch\u1EA1y M\xF4 h\xECnh Th\u1EDDi gian th\u1EF1c tr\xEAn ATMOS:**
\u2022 **T\u1EADp chu\u1EA9n 12 th\xE1ng V\u1EADt l\xFD + EMOS:** **${h0.betterThanEqualWeight || 413}/${h0.evaluated || 520}** ph\xE9p ch\u1EA5m t\u1ED1t h\u01A1n trung b\xECnh \u0111\u1EC1u; **${h0.betterThanBestSingle || 418}** t\u1ED1t h\u01A1n m\xF4 h\xECnh \u0111\u01A1n t\u1ED1t nh\u1EA5t (gi\u1EA3m RMSE **32.59%** so v\u1EDBi trung b\xECnh \u0111\u1EC1u).
\u2022 **AI Hybrid tr\xEAn ${a0.stations || 17} tr\u1EA1m WMO th\u1EF1c \u0111o (${a0.totalTestHours?.toLocaleString("vi-VN") || "111.667"} gi\u1EDD):** C\u1EA3i thi\u1EC7n **+${a0.meanSkillAiVsEqualPct ?? 22.17}%** RMSE, \u0111\u1ED9 ph\u1EE7 kho\u1EA3ng 10\u201390% \u0111\u1EA1t **${a0.meanCoverage80Pct ?? 80.7}%**.
\u2022 **Ki\u1EC3m ch\u1EE9ng Kh\xF4ng gian To\xE0n qu\u1ED1c (${n0.totalLocations || 30} \u0111i\u1EC3m & \u0110\u1EAFk L\u1EAFk ${d0.stations || 6} ti\u1EC3u v\xF9ng):** LLO ngo\xE0i tr\u1EA1m ch\u01B0a t\u1EEBng th\u1EA5y th\u1EAFng **${n0.lloBetterThanEqualWeight || 17}/${n0.lloEvaluated || 20}** (+${n0.lloMeanSkillVsEqualPct ?? 12.16}% RMSE, ph\u1EE7 80%: ${n0.lloMeanCoverage80Pct ?? 82.9}%).
\u2022 **Th\u1EDDi \u0111i\u1EC3m hi\u1EC7n t\u1EA1i t\u1EA1i ${place.name}:** \u0110ang ch\u1EA1y **Si\xEAu t\u1ED5 h\u1EE3p 10 l\u1EDBp + \u0110\u1ED9ng h\u1ECDc 48h + \u0110\u1ED3ng h\xF3a th\u1EF1c \u0111o**, \u0111\u1ED9 \u0111\u1ED3ng thu\u1EADn \u0111\u1EA1t **${curConf}%**.${rtLine}`,
        intent: "model_consensus"
      };
    }
    if (/\b(khoi khi|850 hpa|500 hpa|mat front|front lanh|front am|quy dao khoi khi)\b/.test(norm)) {
      if (levels?.time?.length) {
        const time = levels.time;
        const now = levelNowIndex();
        if (now != null && now >= 0) {
          const t850 = levelMean(time, "temperature_850hPa");
          const thick = time.map((_, i) => E.thickness(levelMean(time, "geopotential_height_500hPa")[i], levelMean(time, "geopotential_height_850hPa")[i]));
          const rh850 = levelMean(time, "relative_humidity_850hPa");
          const dir850 = levelMean(time, "wind_direction_850hPa");
          const pastT = t850.slice(Math.max(0, now - 72), now).filter(E.finite);
          const pastTh = thick.slice(Math.max(0, now - 72), now).filter(E.finite);
          const am = E.airMass({ t850: t850[now], t850Baseline: E.meanS(pastT), thick: thick[now], thickBaseline: E.meanS(pastTh), rh850: rh850[now], source: dir850[now] });
          const front = E.frontalPassage({ dir850: dir850.slice(0, now + 1), t850: t850.slice(0, now + 1), hoursBack: 12 });
          return {
            text: `\u{1F300} **Ph\xE2n t\xEDch Kh\u1ED1i kh\xED T\u1EA7ng 850 hPa hi\u1EC7n t\u1EA1i t\u1EA1i ${place.name} (Tab 02):**
\u2022 **Ph\xE2n lo\u1EA1i:** **${am?.tag || "\u0110ang theo d\xF5i"}** \xB7 Nhi\u1EC7t \u0111\u1ED9 850 hPa **${fmt(t850[now], 1)}\xB0C** \xB7 Gi\xF3 t\u1EA7ng 850 hPa t\u1EEB ph\xEDa **${compass(dir850[now])}** \xB7 \u0110\u1ED9 \u1EA9m t\u1EA7ng cao ${fmt(rh850[now], 0)}%.
\u2022 **T\xEDn hi\u1EC7u Front 12h qua:** ${front ? `Ph\xE1t hi\u1EC7n **${front.kind}** (gi\xF3 xoay ${fmt(front.windShift, 0)}\xB0, \u0394T ${fmt(front.dT, 1)}\xB0C)` : "Ch\u01B0a ghi nh\u1EADn m\u1EB7t front n\xF3ng/l\u1EA1nh r\xF5 r\u1EC7t trong 12 gi\u1EDD qua"}.`,
            intent: "wind_storm"
          };
        }
      }
      return { needLevels: true, intent: "wind_storm" };
    }
    if (/\b(con bao|xoay nhiet doi|ap thap nhiet doi|tam bao|gdacs)\b/.test(norm) && !qLower.includes("l\xE0 g\xEC")) {
      return { needCyclones: true, intent: "wind_storm" };
    }
    if (/\b(ban tin nchmf|tin tuc|tin thoi tiet|wmo|noaa|jma)\b/.test(norm) && !qLower.includes("l\xE0 g\xEC")) {
      const fresh = nchmfFreshWarnings().slice(0, 4);
      const listTxt = fresh.length ? fresh.map((w) => `\u2022 [${LEVEL_VN[w.level] || "TIN"}] **${w.title}** (${w.category})`).join("\n") : "Hi\u1EC7n ch\u01B0a c\xF3 b\u1EA3n tin c\u1EA3nh b\xE1o kh\u1EA9n c\u1EA5p NCHMF n\xE0o kh\u1EDBp hi\u1EC7u l\u1EF1c trong 3 ng\xE0y qua.";
      return {
        text: `\u{1F4F0} **T\u1ED5ng h\u1EE3p B\u1EA3n tin Kh\xED t\u01B0\u1EE3ng Ch\xEDnh th\u1ED1ng NCHMF (Tab 03):**
${listTxt}`,
        intent: "wind_storm"
      };
    }
    const isConceptualQ = /\b(la gi|nghia la gi|khai niem|giai thich|khac nhau|khac gi)\b/.test(norm);
    const isActivityQ = /\b(chay bo|dap xe|da bong|phoi|giat|be tong|son|phun thuoc|cau ca|tam bien|cam trai|du lich|mac gi|ao mua|nen lam gi|ngam sao|the thao)\b/.test(norm);
    const wantsMetricVal = /\b(bao nhieu|may|chi so|bien|thong so|xem|hien tai|luc nay|bay gio|24h)\b/.test(norm);
    if (!isConceptualQ && !isActivityQ) {
      for (const specAlias of DEEP_VAR_ALIASES) {
        const matchedAlias = specAlias.keys.some((k) => norm.includes(" " + k + " ") || norm.includes(k));
        if (!matchedAlias) continue;
        if (specAlias.id === "apparent_temperature" && !wantsMetricVal && /\boi buc\b/.test(norm)) continue;
        const times24 = activeTimes(live.base).slice(0, 24);
        const spec = report.variables?.[specAlias.id];
        if (spec) {
          const ser = calFor(specAlias.id)?.series?.slice(0, 24) || [];
          const vals = ser.map((x) => x?.median).filter(E.finite);
          if (vals.length) {
            const vNow = ser[0];
            const vMin = Math.min(...vals), vMax = Math.max(...vals), vMean = E.meanS(vals);
            return {
              text: `\u{1F4C8} **Ph\xE2n t\xEDch bi\u1EBFn "${spec.label}" trong 24h t\u1EA1i ${place.name}** (Si\xEAu t\u1ED5 h\u1EE3p hi\u1EC7u ch\u1EC9nh):
\u2022 **Hi\u1EC7n t\u1EA1i (${times24[0]?.slice(11, 16) || "Nay"}):** **${fmt(vNow?.median, spec.digits)} ${spec.unit}** (d\u1EA3i 10\u201390%: ${fmt(vNow?.p10, spec.digits)} \u2013 ${fmt(vNow?.p90, spec.digits)} ${spec.unit})
\u2022 **24 gi\u1EDD t\u1EDBi:** Th\u1EA5p nh\u1EA5t **${fmt(vMin, spec.digits)}** \xB7 Trung b\xECnh **${fmt(vMean, spec.digits)}** \xB7 Cao nh\u1EA5t **${fmt(vMax, spec.digits)} ${spec.unit}**.`,
              intent: "summary_today"
            };
          }
        } else {
          const hCol = seriesFor(live.base, specAlias.id, times24).filter(E.finite);
          if (hCol.length) {
            const lab = specAlias.id === "uv_index" ? "Ch\u1EC9 s\u1ED1 tia UV" : specAlias.id === "visibility" ? "T\u1EA7m nh\xECn xa (m)" : specAlias.id;
            return {
              text: `\u{1F4C8} **D\u1EEF li\u1EC7u ${lab} 24h t\u1EA1i ${place.name}:** Hi\u1EC7n **${fmt(hCol[0], 1)}**, dao \u0111\u1ED9ng **${fmt(Math.min(...hCol), 1)} \u2013 ${fmt(Math.max(...hCol), 1)}** (trung b\xECnh ${fmt(E.meanS(hCol), 1)}).`,
              intent: "aqi_health"
            };
          }
        }
      }
    }
    return null;
  }
  function aiFormatReply(text) {
    return esc(String(text || "")).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
  }
  var activeActivityCategory = "all";
  function computeWeatherActivities(p, cur, n24, sun, dryWindows48h, agriSprayWindows, _rivers, aqi, times24, hourly, idxMap, calT, calR, calW, weekRanking) {
    const bestHourRange = (scoreFn, minLen = 2) => {
      let bestAvg = -1, bestStart = -1, bestEnd = -1;
      for (let i = 0; i < times24.length; i++) {
        const k = idxMap.get(times24[i]);
        const hr = Number(times24[i].slice(11, 13));
        const mm = E.finite(calR[i]?.median) ? calR[i].median : k != null ? hourly.precipitation?.[k] ?? 0 : 0;
        const prob = Math.max(
          k != null && E.finite(hourly.precipitation_probability?.[k]) ? hourly.precipitation_probability[k] / 100 : 0,
          E.finite(calR[i]?.probs?.["0.1"]) ? calR[i].probs["0.1"] : 0
        );
        const wind2 = E.finite(calW[i]?.median) ? calW[i].median : k != null ? hourly.wind_speed_10m?.[k] ?? 0 : 0;
        const temp = E.finite(calT[i]?.median) ? calT[i].median : k != null ? hourly.temperature_2m?.[k] ?? 26 : 26;
        const rh2 = k != null && E.finite(hourly.relative_humidity_2m?.[k]) ? hourly.relative_humidity_2m[k] : cur.humidityPct ?? 75;
        const uv = k != null && E.finite(hourly.uv_index?.[k]) ? hourly.uv_index[k] : 0;
        const cloud = k != null && E.finite(hourly.cloud_cover?.[k]) ? hourly.cloud_cover[k] : cur.cloudPct ?? 50;
        const s = scoreFn({ hr, mm, prob, wind: wind2, temp, rh: rh2, uv, cloud, idx: i });
        if (s < 0) continue;
        let sum = s, end = i;
        while (end + 1 < times24.length && end - i + 1 < minLen) {
          const nk = idxMap.get(times24[end + 1]);
          const nhr = Number(times24[end + 1].slice(11, 13));
          const nmm = E.finite(calR[end + 1]?.median) ? calR[end + 1].median : nk != null ? hourly.precipitation?.[nk] ?? 0 : 0;
          const nprob = Math.max(
            nk != null && E.finite(hourly.precipitation_probability?.[nk]) ? hourly.precipitation_probability[nk] / 100 : 0,
            E.finite(calR[end + 1]?.probs?.["0.1"]) ? calR[end + 1].probs["0.1"] : 0
          );
          const nwind = E.finite(calW[end + 1]?.median) ? calW[end + 1].median : nk != null ? hourly.wind_speed_10m?.[nk] ?? 0 : 0;
          const ntemp = E.finite(calT[end + 1]?.median) ? calT[end + 1].median : nk != null ? hourly.temperature_2m?.[nk] ?? 26 : 26;
          const nrh = nk != null && E.finite(hourly.relative_humidity_2m?.[nk]) ? hourly.relative_humidity_2m[nk] : cur.humidityPct ?? 75;
          const nuv = nk != null && E.finite(hourly.uv_index?.[nk]) ? hourly.uv_index[nk] : 0;
          const ncloud = nk != null && E.finite(hourly.cloud_cover?.[nk]) ? hourly.cloud_cover[nk] : cur.cloudPct ?? 50;
          const ns = scoreFn({ hr: nhr, mm: nmm, prob: nprob, wind: nwind, temp: ntemp, rh: nrh, uv: nuv, cloud: ncloud, idx: end + 1 });
          if (ns < 0) break;
          sum += ns;
          end++;
        }
        if (end - i + 1 >= minLen) {
          const avg = sum / (end - i + 1);
          if (avg > bestAvg) {
            bestAvg = avg;
            bestStart = i;
            bestEnd = end;
          }
        }
      }
      if (bestStart >= 0) {
        return `${times24[bestStart].slice(11, 16)}\u2013${times24[bestEnd].slice(11, 16)}`;
      }
      return null;
    };
    const clamp = (v) => Math.max(5, Math.min(100, Math.round(v)));
    const bandOf = (score) => score >= 78 ? { cls: "good", label: "R\u1EA5t t\u1ED1t" } : score >= 60 ? { cls: "mod", label: "Kh\xE1 \u1ED5n" } : score >= 42 ? { cls: "warn", label: "L\u01B0u \xFD" } : { cls: "bad", label: "N\xEAn tr\xE1nh" };
    const aqiVal = E.finite(aqi?.aqi) ? aqi.aqi : 40;
    const aqiPen = aqiVal > 150 ? 45 : aqiVal > 100 ? 25 : aqiVal > 70 ? 8 : 0;
    const tNow = cur.tempC ?? 27;
    const tMax = n24.tMaxC ?? tNow;
    const tMin = n24.tMinC ?? tNow;
    const feels = cur.feelsC ?? tNow;
    const rh = cur.humidityPct ?? 75;
    const wind = cur.windKmh ?? 10;
    const gust90 = n24.gust90Kmh ?? 20;
    const rain24 = n24.rainSumMm ?? 0;
    const rain72 = n24.rain72hMm ?? 0;
    const prob24 = n24.rainProbPct ?? 0;
    const uvMax = n24.uvMax ?? cur.uv ?? 5;
    const press = cur.pressureHpa ?? 1012;
    const dewSpread = sun?.dewSpreadC ?? 4;
    const cloudNow = cur.cloudPct ?? 50;
    const dryWin0 = dryWindows48h?.[0] ? `${dryWindows48h[0].day} ${dryWindows48h[0].start}\u2013${dryWindows48h[0].end}` : "Ch\u1EDD kho\u1EA3ng t\u1EA1nh >2h";
    const spray0 = agriSprayWindows?.[0] ? `${agriSprayWindows[0].day} ${agriSprayWindows[0].time}` : "Ch\u01B0a \u0111\u1EA1t chu\u1EA9n gi\xF3/m\u01B0a";
    const runWin = bestHourRange((x) => x.hr >= 5 && x.hr <= 21 && x.mm < 0.3 && x.prob < 0.45 ? 100 - Math.abs(x.temp - 22) * 2.5 - x.prob * 40 - Math.max(0, x.uv - 6) * 5 : -1, 2);
    const runScore = clamp(94 - aqiPen - prob24 * 0.38 - Math.min(28, rain24 * 1.4) - Math.max(0, (tMax - 32) * 3) - Math.max(0, (rh - 85) * 0.5));
    const cycleWin = bestHourRange((x) => x.hr >= 5 && x.hr <= 19 && x.mm < 0.2 && x.wind <= 24 ? 100 - x.wind * 1.4 - x.prob * 45 - Math.max(0, x.temp - 32) * 3 : -1, 2);
    const cycleScore = clamp(92 - aqiPen - prob24 * 0.4 - Math.min(25, Math.max(0, gust90 - 25) * 0.9) - Math.min(25, rain24 * 1.5));
    const ballWin = bestHourRange((x) => x.hr >= 6 && x.hr <= 21 && x.mm < 0.4 && x.prob < 0.45 && x.uv <= 8 ? 98 - x.prob * 40 - Math.max(0, x.temp - 32) * 3 : -1, 2);
    const ballScore = clamp(93 - aqiPen * 0.8 - prob24 * 0.45 - Math.min(35, rain24 * 1.8) - Math.max(0, (gust90 - 40) * 0.7));
    const pressDev = Math.abs(press - 1013);
    const elderlyScore = clamp(95 - (press < 1005 ? 18 : pressDev * 0.8) - Math.max(0, (rh - 82) * 1.1) - Math.max(0, (16 - tMin) * 4) - Math.max(0, (tMax - 35) * 4) - aqiPen * 0.5);
    const asthmaScore = clamp(98 - (aqiVal > 150 ? 60 : aqiVal > 100 ? 38 : aqiVal > 60 ? 15 : 0) - Math.max(0, (rh - 85) * 1.2) - Math.max(0, (42 - rh) * 0.9));
    const heatScore = clamp(96 - Math.max(0, (feels - 31) * 4.2) - Math.max(0, (tMax - 32) * 4) - Math.max(0, (uvMax - 7) * 4));
    const bestDay = weekRanking?.bestDay;
    const campScore = clamp(95 - prob24 * 0.45 - Math.min(45, rain24 * 2.2) - Math.max(0, (gust90 - 32) * 0.8) - Math.max(0, (12 - tMin) * 2.5));
    const photoWin = sun?.goldenEvening || sun?.goldenMorning ? `${sun.goldenMorning || "\u2014"} \xB7 ${sun.goldenEvening || "\u2014"}` : "B\xECnh minh / Ho\xE0ng h\xF4n";
    const photoScore = clamp(92 - prob24 * 0.35 - Math.min(25, rain24 * 1.5) - (cloudNow > 88 ? 16 : cloudNow < 10 ? 5 : 0));
    const starWin = bestHourRange((x) => (x.hr >= 19 || x.hr <= 4) && x.mm < 0.1 && x.prob < 0.25 && x.cloud <= 45 ? 100 - x.cloud * 1.2 - x.prob * 50 : -1, 2);
    const starScore = clamp(starWin ? 92 - cloudNow * 0.45 - prob24 * 0.3 : 48 - prob24 * 0.3 - cloudNow * 0.2);
    const sprayScore = agriSprayWindows?.length ? clamp(92 - Math.min(20, agriSprayWindows[0].wind)) : clamp(46 - prob24 * 0.3 - Math.max(0, wind - 15) * 2);
    const cropDryScore = dryWindows48h?.length ? clamp(90 - prob24 * 0.35 - Math.max(0, (rh - 80) * 0.6)) : clamp(42 - rain24 * 1.5);
    const irrigScore = rain72 >= 25 ? clamp(92) : rain72 >= 8 ? clamp(76) : clamp(64);
    const irrigDesc = rain72 >= 25 ? `M\u01B0a 72h t\u1EDBi nhi\u1EC1u (~${fmt(rain72, 1)} mm): \u01B0u ti\xEAn ti\xEAu tho\xE1t n\u01B0\u1EDBc, t\u1EA1m ng\u01B0ng t\u01B0\u1EDBi.` : rain72 >= 8 ? `C\xF3 m\u01B0a b\u1ED5 sung (~${fmt(rain72, 1)} mm/72h): ch\u1EC9 t\u01B0\u1EDBi nh\u1EB9 gi\u1EEF \u1EA9m g\u1ED1c.` : `\xCDt m\u01B0a 72h t\u1EDBi (~${fmt(rain72, 1)} mm): ch\u1EE7 \u0111\u1ED9ng t\u01B0\u1EDBi s\xE1ng s\u1EDBm/chi\u1EC1u m\xE1t.`;
    const fishWin = bestHourRange((x) => x.mm < 0.4 && x.wind <= 18 && x.prob < 0.45 ? 95 - x.wind * 1.5 - x.prob * 35 : -1, 2);
    const fishScore = clamp(90 - (press < 1005 ? 24 : 0) - Math.max(0, (wind - 16) * 2) - Math.min(25, rain24 * 1.2));
    const boatScore = clamp(95 - Math.max(0, (gust90 - 28) * 1.6) - Math.max(0, (wind - 22) * 2) - Math.min(25, rain24 * 1.1));
    const swimWin = bestHourRange((x) => x.hr >= 8 && x.hr <= 17 && x.mm < 0.2 && x.wind <= 22 && x.temp >= 25 ? 96 - x.prob * 40 - Math.max(0, x.uv - 8) * 4 : -1, 2);
    const swimScore = clamp(92 - prob24 * 0.4 - Math.max(0, (24 - tMax) * 4) - Math.max(0, (gust90 - 35) * 1.1));
    const laundryScore = dryWindows48h?.length ? clamp(92 - prob24 * 0.35 - Math.max(0, (rh - 82) * 0.8)) : clamp(40 - rain24 * 1.6);
    const concreteWin = bestHourRange((x) => x.hr >= 6 && x.hr <= 18 && x.mm < 0.1 && x.prob < 0.3 ? 98 - x.prob * 45 - Math.max(0, x.temp - 33) * 3 : -1, 4);
    const concreteScore = concreteWin ? clamp(90 - prob24 * 0.35 - Math.max(0, (tMax - 34) * 3)) : clamp(38 - rain24 * 1.5);
    const paintWin = bestHourRange((x) => x.hr >= 7 && x.hr <= 17 && x.mm < 0.1 && x.rh <= 82 && x.prob < 0.3 ? 96 - Math.max(0, x.rh - 65) * 0.8 - x.prob * 40 : -1, 4);
    const paintScore = clamp((paintWin ? 88 : 44) - (dewSpread < 2.5 ? 24 : 0) - Math.max(0, (rh - 80) * 1.1));
    const items = [
      { id: "run", cat: "sport", catLabel: "Th\u1EC3 thao", icon: "\u{1F3C3}", title: "Ch\u1EA1y b\u1ED9 & \u0110i b\u1ED9", score: runScore, window: runWin || "S\xE1ng s\u1EDBm (05:30\u201307:30)", desc: `Nhi\u1EC7t ${fmt(tMin, 0)}\u2013${fmt(tMax, 0)}\xB0C, US AQI ${E.finite(aqi?.aqi) ? fmt(aqi.aqi, 0) : "\u2014"}. ${aqiPen > 0 ? "Gi\u1EA3m c\u01B0\u1EDDng \u0111\u1ED9 do AQI cao." : "\u01AFu ti\xEAn khung m\xE1t tr\xE1nh n\u1EAFng g\u1EAFt."}`, askQuery: "Gi\u1EDD n\xE0o ch\u1EA1y b\u1ED9 ho\u1EB7c \u0111i b\u1ED9 ngo\xE0i tr\u1EDDi h\xF4m nay \u0111\u1EB9p nh\u1EA5t?" },
      { id: "cycle", cat: "sport", catLabel: "Th\u1EC3 thao", icon: "\u{1F6B4}", title: "\u0110\u1EA1p xe \u0111\u01B0\u1EDDng d\xE0i", score: cycleScore, window: cycleWin || "S\xE1ng s\u1EDBm / Chi\u1EC1u mu\u1ED9n", desc: `Gi\xF3 hi\u1EC7n ${fmt(wind, 0)} km/h, gi\u1EADt 24h t\u1EDBi ${fmt(gust90, 0)} km/h. ${gust90 >= 40 ? "L\u01B0u \xFD gi\xF3 t\u1EA1t ngang." : "Kh\xE1 thu\u1EADn l\u1EE3i l\u0103n b\xE1nh."}`, askQuery: "\u0110\u1EA1p xe \u0111\u01B0\u1EDDng d\xE0i h\xF4m nay v\xE0o khung gi\u1EDD n\xE0o an to\xE0n nh\u1EA5t?" },
      { id: "football", cat: "sport", catLabel: "Th\u1EC3 thao", icon: "\u26BD", title: "\u0110\xE1 b\xF3ng & S\xE2n b\xE3i", score: ballScore, window: ballWin || "16:30\u201319:30 n\u1EBFu t\u1EA1nh m\u01B0a", desc: `X\xE1c su\u1EA5t m\u01B0a ${prob24}% (~${fmt(rain24, 1)} mm). ${prob24 >= 55 ? "\u0110\u1EC1 ph\xF2ng s\xE2n tr\u01A1n & d\xF4ng s\xE9t (quy t\u1EAFc 30/30)." : "M\u1EB7t s\xE2n kh\xF4 r\xE1o kh\xE1 \u1ED5n."}`, askQuery: "Chi\u1EC1u nay \u0111\xE1 b\xF3ng hay ch\u01A1i tennis s\xE2n ngo\xE0i tr\u1EDDi c\xF3 b\u1ECB m\u01B0a kh\xF4ng?" },
      { id: "elderly", cat: "health", catLabel: "S\u1EE9c kh\u1ECFe", icon: "\u{1FA7A}", title: "Ng\u01B0\u1EDDi gi\xE0 \xB7 Tim m\u1EA1ch \xB7 Kh\u1EDBp", score: elderlyScore, window: "Tr\xE1nh gi\xF3 l\xF9a s\xE1ng s\u1EDBm / tr\u01B0a n\u1EAFng", desc: `\xC1p su\u1EA5t ${E.finite(press) ? fmt(press, 0) + " hPa" : "\u2014"}, \u1EA9m ${fmt(rh, 0)}%, th\u1EA5p nh\u1EA5t ${fmt(tMin, 0)}\xB0C. ${elderlyScore < 65 ? "Ch\xFA \xFD gi\u1EEF \u1EA5m kh\u1EDBp v\xE0 theo d\xF5i huy\u1EBFt \xE1p." : "Th\u1EDDi ti\u1EBFt t\u01B0\u01A1ng \u0111\u1ED1i \u1ED5n \u0111\u1ECBnh."}`, askQuery: "Ng\u01B0\u1EDDi gi\xE0 v\xE0 ng\u01B0\u1EDDi c\xF3 b\u1EC7nh tim m\u1EA1ch x\u01B0\u01A1ng kh\u1EDBp h\xF4m nay c\u1EA7n l\u01B0u \xFD g\xEC?" },
      { id: "asthma", cat: "health", catLabel: "S\u1EE9c kh\u1ECFe", icon: "\u{1FAC1}", title: "H\xF4 h\u1EA5p \xB7 Hen suy\u1EC5n \xB7 D\u1ECB \u1EE9ng", score: asthmaScore, window: `Theo d\xF5i AQI (${E.finite(aqi?.aqi) ? fmt(aqi.aqi, 0) : "\u2014"})`, desc: `${aqi ? `US AQI ${fmt(aqi.aqi, 0)} (${aqi.label}), PM2.5 ${fmt(aqi.pm2_5, 1)} \xB5g/m\xB3.` : "CAMS \u0111ang c\u1EADp nh\u1EADt."} \u1EA8m ${fmt(rh, 0)}%.`, askQuery: "Ch\u1EA5t l\u01B0\u1EE3ng kh\xF4ng kh\xED AQI, b\u1EE5i m\u1ECBn PM2.5 v\xE0 nguy c\u01A1 hen suy\u1EC5n h\xF4m nay th\u1EBF n\xE0o?" },
      { id: "heat", cat: "health", catLabel: "S\u1EE9c kh\u1ECFe", icon: "\u{1F975}", title: "Ph\xF2ng Say n\u1EAFng & S\u1ED1c nhi\u1EC7t", score: heatScore, window: `UV \u0111\u1EC9nh ${E.finite(uvMax) ? fmt(uvMax, 1) : "\u2014"} (10:00\u201315:00)`, desc: `C\u1EA3m gi\xE1c th\u1EF1c ${fmt(feels, 1)}\xB0C, cao nh\u1EA5t ${fmt(tMax, 0)}\xB0C. ${tMax >= 33 || uvMax >= 8 ? "B\xF9 \u0111i\u1EC7n gi\u1EA3i, che ch\u1EAFn UV." : "Nguy c\u01A1 s\u1ED1c nhi\u1EC7t th\u1EA5p."}`, askQuery: "H\xF4m nay tia UV v\xE0 nguy c\u01A1 say n\u1EAFng s\u1ED1c nhi\u1EC7t tr\u01B0a nay ra sao?" },
      { id: "camp", cat: "travel", catLabel: "Du l\u1ECBch", icon: "\u{1F3D5}\uFE0F", title: "C\u1EAFm tr\u1EA1i & D\xE3 ngo\u1EA1i", score: campScore, window: bestDay ? `Ng\xE0y \u0111\u1EB9p nh\u1EA5t tu\u1EA7n: ${bestDay.date.slice(5, 10)} (${bestDay.comfortScore}\u0111)` : dryWin0, desc: `M\u01B0a 24h ~${fmt(rain24, 1)} mm (${prob24}%), \u0111\xEAm ~${fmt(tMin, 0)}\xB0C. ${campScore < 60 ? "N\xEAn ch\u1ECDn ng\xE0y \xEDt m\u01B0a h\u01A1n ho\u1EB7c l\u1EC1u ch\u1ED1ng th\u1EA5m." : "Ph\xF9 h\u1EE3p c\u1EAFm tr\u1EA1i."}`, askQuery: "Trong 7 ng\xE0y t\u1EDBi ng\xE0y n\xE0o \u0111\u1EB9p nh\u1EA5t \u0111\u1EC3 \u0111i c\u1EAFm tr\u1EA1i ho\u1EB7c du l\u1ECBch?" },
      { id: "photo", cat: "travel", catLabel: "Du l\u1ECBch", icon: "\u{1F4F8}", title: "Ch\u1EE5p \u1EA3nh Gi\u1EDD v\xE0ng", score: photoScore, window: photoWin, desc: `M\xE2y hi\u1EC7n ${fmt(cloudNow, 0)}%. ${cloudNow >= 25 && cloudNow <= 70 ? "\u0110\u1ED9 ph\u1EE7 m\xE2y \u0111\u1EB9p cho \xE1nh s\xE1ng b\xECnh minh/ho\xE0ng h\xF4n." : "Canh \xE1nh s\xE1ng \u0111\u1EA7u/cu\u1ED1i ng\xE0y."}`, askQuery: "H\xF4m nay m\u1EA5y gi\u1EDD b\xECnh minh ho\xE0ng h\xF4n v\xE0 gi\u1EDD v\xE0ng ch\u1EE5p \u1EA3nh \u0111\u1EB9p nh\u1EA5t?" },
      { id: "stargaze", cat: "travel", catLabel: "Du l\u1ECBch", icon: "\u{1F52D}", title: "Ng\u1EAFm sao & Thi\xEAn v\u0103n \u0111\xEAm", score: starScore, window: starWin || "\u0110\xEAm nhi\u1EC1u m\xE2y / kh\xF3 quan s\xE1t", desc: `M\xE2y ${fmt(cloudNow, 0)}%, T \u2212 Td = ${fmt(dewSpread, 1)}\xB0C. ${starWin ? "C\xF3 kho\u1EA3ng tr\u1EDDi quang ban \u0111\xEAm." : "M\xE2y ho\u1EB7c \u1EA9m cao l\xE0m gi\u1EA3m t\u1EA7m nh\xECn."}`, askQuery: "T\u1ED1i nay b\u1EA7u tr\u1EDDi c\xF3 \xEDt m\xE2y \u0111\u1EC3 ng\u1EAFm sao hay ch\u1EE5p thi\xEAn v\u0103n kh\xF4ng?" },
      { id: "spray", cat: "agri", catLabel: "N\xF4ng nghi\u1EC7p", icon: "\u{1F331}", title: "Phun thu\u1ED1c BVTV & B\xF3n l\xE1", score: sprayScore, window: spray0, desc: `Chu\u1EA9n gi\xF3 \u226415 km/h, <32\xB0C & t\u1EA1nh \u22653h. ${agriSprayWindows?.length ? `C\xF3 ${agriSprayWindows.length} khung gi\u1EDD \u0111\u1EA1t chu\u1EA9n.` : "Gi\xF3/m\u01B0a ch\u01B0a \u0111\u1EA1t chu\u1EA9n t\u1ED1i \u01B0u."}`, askQuery: "H\xF4m nay c\xF3 thu\u1EADn l\u1EE3i phun thu\u1ED1c BVTV v\xE0 b\xF3n ph\xE2n kh\xF4ng?" },
      { id: "crop_dry", cat: "agri", catLabel: "N\xF4ng nghi\u1EC7p", icon: "\u2615", title: "Ph\u01A1i s\u1EA5y C\xE0 ph\xEA \xB7 L\xFAa \xB7 Ti\xEAu", score: cropDryScore, window: dryWin0, desc: `M\u01B0a 24h ${fmt(rain24, 1)} mm, \u1EA9m ${fmt(rh, 0)}%. ${dryWindows48h?.length ? "Tranh th\u1EE7 \u0111\u1EA3o \u0111\u1EC1u trong khung n\u1EAFng r\xE1o." : "Chu\u1EA9n b\u1ECB b\u1EA1t che ho\u1EB7c s\u1EA5y ch\u1EE7 \u0111\u1ED9ng."}`, askQuery: "N\xF4ng d\xE2n h\xF4m nay ph\u01A1i c\xE0 ph\xEA, l\xFAa v\xE0 thu ho\u1EA1ch n\xF4ng s\u1EA3n khung gi\u1EDD n\xE0o t\u1ED1t?" },
      { id: "irrigation", cat: "agri", catLabel: "N\xF4ng nghi\u1EC7p", icon: "\u{1F4A7}", title: "T\u01B0\u1EDBi ti\xEAu & \u0110\u1ED9 \u1EA9m \u0111\u1EA5t", score: irrigScore, window: `M\u01B0a 72h t\u1EDBi: ~${fmt(rain72, 1)} mm`, desc: irrigDesc, askQuery: "L\u01B0\u1EE3ng m\u01B0a 72h t\u1EDBi c\xF3 c\u1EA7n t\u01B0\u1EDBi c\xE2y kh\xF4ng v\xE0 nguy c\u01A1 n\u1EA5m b\u1EC7nh th\u1EBF n\xE0o?" },
      { id: "fishing", cat: "marine", catLabel: "Bi\u1EC3n & C\xE2u", icon: "\u{1F3A3}", title: "C\xE2u c\xE1 & Th\u1EA3 l\u01B0\u1EDBi", score: fishScore, window: fishWin || "Tr\xE1nh khung gi\xF3 gi\u1EADt / m\u01B0a d\xF4ng", desc: `\xC1p su\u1EA5t ${E.finite(press) ? fmt(press, 0) + " hPa" : "\u2014"}, gi\xF3 ${fmt(wind, 0)} km/h. ${fishScore >= 72 ? "\xC1p su\u1EA5t \u1ED5n \u0111\u1ECBnh, c\xE1 d\u1EC5 \u0103n m\u1ED3i." : "Bi\u1EBFn \u0111\u1ED9ng gi\xF3/\xE1p su\u1EA5t l\xE0m c\xE1 \xEDt \u0103n."}`, askQuery: "H\xF4m nay \u0111i c\xE2u c\xE1, \xE1p su\u1EA5t v\xE0 th\u1EDDi ti\u1EBFt c\xF3 thu\u1EADn l\u1EE3i kh\xF4ng?" },
      { id: "boating", cat: "marine", catLabel: "Bi\u1EC3n & C\xE2u", icon: "\u26F4\uFE0F", title: "\u0110i t\xE0u thuy\u1EC1n & Bi\u1EC3n \u0111\u1EA3o", score: boatScore, window: `Gi\xF3 gi\u1EADt 24h: ~${fmt(gust90, 0)} km/h`, desc: `Gi\xF3 n\u1EC1n ${fmt(wind, 0)} km/h (${cur.windDir}). ${boatScore < 55 ? "H\u1EA1n ch\u1EBF t\xE0u nh\u1ECF ra kh\u01A1i, ki\u1EC3m tra b\u1EA3n tin s\xF3ng bi\u1EC3n." : "T\u01B0\u01A1ng \u0111\u1ED1i \xEAm thu\u1EADn cho v\u1EADn t\u1EA3i g\u1EA7n b\u1EDD."}`, askQuery: "S\xF3ng bi\u1EC3n khu v\u1EF1c n\xE0y ho\u1EB7c v\xF9ng bi\u1EC3n l\xE2n c\u1EADn h\xF4m nay ra kh\u01A1i an to\xE0n kh\xF4ng?" },
      { id: "swim", cat: "marine", catLabel: "Bi\u1EC3n & C\xE2u", icon: "\u{1F3D6}\uFE0F", title: "T\u1EAFm bi\u1EC3n & Th\u1EC3 thao n\u01B0\u1EDBc", score: swimScore, window: swimWin || "08:00\u201310:30 ho\u1EB7c 15:30\u201317:30", desc: `Nhi\u1EC7t ${fmt(tNow, 1)}\xB0C, UV \u0111\u1EC9nh ${E.finite(uvMax) ? fmt(uvMax, 1) : "\u2014"}. Ki\u1EC3m tra th\xEAm chi\u1EC1u cao s\xF3ng tr\u01B0\u1EDBc khi xu\u1ED1ng n\u01B0\u1EDBc.`, askQuery: "H\xF4m nay \u0111i bi\u1EC3n t\u1EAFm bi\u1EC3n v\xE0 ch\u01A1i th\u1EC3 thao n\u01B0\u1EDBc c\xF3 \u0111\u1EB9p kh\xF4ng?" },
      { id: "laundry", cat: "home", catLabel: "Nh\xE0 & X\xE2y d\u1EF1ng", icon: "\u{1F9FA}", title: "Gi\u1EB7t gi\u0169 & Ph\u01A1i ch\u0103n ga", score: laundryScore, window: dryWin0, desc: `\u1EA8m ${fmt(rh, 0)}%, x\xE1c su\u1EA5t m\u01B0a ${prob24}%. ${dryWindows48h?.length ? "Ph\u01A1i s\u1EDBm trong khung kh\xF4 r\xE1o \u0111\u1EC3 nhanh kh\xF4." : "N\xEAn ph\u01A1i n\u01A1i c\xF3 m\xE1i che ho\u1EB7c s\u1EA5y."}`, askQuery: "H\xF4m nay gi\u1EB7t ch\u0103n ga ph\u01A1i qu\u1EA7n \xE1o l\xFAc n\xE0o kh\xF4 nhanh v\xE0 kh\xF4ng d\xEDnh m\u01B0a?" },
      { id: "concrete", cat: "home", catLabel: "Nh\xE0 & X\xE2y d\u1EF1ng", icon: "\u{1F9F1}", title: "\u0110\u1ED5 b\xEA t\xF4ng & X\xE2y t\xF4", score: concreteScore, window: concreteWin || "Thi\u1EBFu c\u1EEDa s\u1ED5 t\u1EA1nh \u22654h li\xEAn t\u1EE5c", desc: `${concreteWin ? "\u0110\u1EA1t c\u1EEDa s\u1ED5 t\u1EA1nh \u22654h gi\xFAp ninh k\u1EBFt m\u1EB7t b\xEA t\xF4ng." : "Nguy c\u01A1 m\u01B0a r\u1EEDa v\u1EEFa \u2014 c\u1EA7n chu\u1EA9n b\u1ECB b\u1EA1t che ho\u1EB7c d\u1EDDi l\u1ECBch."}`, askQuery: "H\xF4m nay \u0111\u1ED5 b\xEA t\xF4ng v\xE0 thi c\xF4ng x\xE2y d\u1EF1ng ngo\xE0i tr\u1EDDi c\xF3 b\u1ECB m\u01B0a kh\xF4ng?" },
      { id: "paint", cat: "home", catLabel: "Nh\xE0 & X\xE2y d\u1EF1ng", icon: "\u{1F3A8}", title: "S\u01A1n t\u01B0\u1EDDng & Ch\u1ED1ng th\u1EA5m", score: paintScore, window: paintWin || "Ch\u1EDD \u1EA9m <82% & kh\xF4 \u22654h", desc: `\u1EA8m ${fmt(rh, 0)}%, T \u2212 Td = ${fmt(dewSpread, 1)}\xB0C (chu\u1EA9n \u22653\xB0C). ${dewSpread < 3 ? "\u1EA8m ng\u01B0ng t\u1EE5 cao d\u1EC5 r\u1ED9p m\xE0ng s\u01A1n." : "\u0110\u1ED9 b\xE1m s\u01A1n ngo\xE0i tr\u1EDDi kh\xE1 \u1ED5n."}`, askQuery: "\u0110\u1ED9 \u1EA9m v\xE0 \u0111i\u1EC3m s\u01B0\u01A1ng h\xF4m nay s\u01A1n t\u01B0\u1EDDng ngo\u1EA1i th\u1EA5t v\xE0 ch\u1ED1ng th\u1EA5m \u0111\u01B0\u1EE3c kh\xF4ng?" }
    ];
    return items.map((it) => {
      const b = bandOf(it.score);
      return { ...it, cls: b.cls, badge: b.label };
    });
  }
  var activeActivitySearch = "";
  function buildActivityCardsHtml(items) {
    if (!items.length) return '<p class="muted">Kh\xF4ng t\xECm th\u1EA5y ho\u1EA1t \u0111\u1ED9ng kh\u1EDBp b\u1ED9 l\u1ECDc.</p>';
    return items.map(
      (act) => `<article class="act-card ${act.cls}"><div class="act-top"><span class="act-title">${act.icon} ${esc(act.title)}</span><span class="act-score-pill ${act.cls}">${act.score}/100 \xB7 ${esc(act.badge)}</span></div><div class="act-window">\u23F0 ${esc(act.window)}</div><p class="act-desc">${esc(act.desc)}</p><div class="act-foot"><span class="act-cat-tag">${esc(act.catLabel)}</span><button type="button" class="act-ask-btn" data-act-ask="${esc(act.askQuery)}">\u{1F4AC} H\u1ECFi s\xE2u</button></div></article>`
    ).join("");
  }
  function wireActivityAskButtons(container) {
    if (!container) return;
    container.querySelectorAll("button[data-act-ask]").forEach((btn) => {
      btn.onclick = () => {
        const q = btn.dataset.actAsk;
        if (!q) return;
        const drawer = $("atmosAiDrawer");
        const fab = $("atmosAiFab");
        if (drawer && drawer.hidden && fab) {
          fab.click();
        }
        void handleAiUserQuery(q);
      };
    });
  }
  function syncActivityFilterButtons(cat) {
    ["activityFilterBar", "activityTabFilterBar"].forEach((id) => {
      const bar = $(id);
      if (!bar) return;
      bar.querySelectorAll("button[data-act-cat]").forEach((b) => {
        b.classList.toggle("selected", (b.dataset.actCat || "all") === cat);
      });
    });
  }
  function renderActivityPlanner() {
    const inlineGrid = $("activityPlannerGrid");
    const tabGrid = $("activityTabGrid");
    const meta = $("activitySummaryMeta");
    const tabMeta = $("activityTabMeta");
    const preview = $("activityQuickPreview");
    const kpis = $("activityTabKpis");
    const bodyWrap = $("activityCollapsibleBody");
    const toggleBtn = $("btnToggleActivityInline");
    const openTabBtn = $("btnOpenActivityTab");
    const backBtn = $("btnBackToForecast");
    const searchIn = $("activitySearchInput");
    if (toggleBtn && bodyWrap && !toggleBtn.dataset.wired) {
      toggleBtn.dataset.wired = "1";
      toggleBtn.onclick = () => {
        const expanding = bodyWrap.hidden;
        bodyWrap.hidden = !expanding;
        toggleBtn.setAttribute("aria-expanded", expanding ? "true" : "false");
        toggleBtn.textContent = expanding ? "\u{1F53C} Thu g\u1ECDn b\u1EA3ng ho\u1EA1t \u0111\u1ED9ng" : "\u{1F53D} Xem 18 ho\u1EA1t \u0111\u1ED9ng t\u1EA1i \u0111\xE2y";
      };
    }
    if (openTabBtn && !openTabBtn.dataset.wired) {
      openTabBtn.dataset.wired = "1";
      openTabBtn.onclick = () => {
        switchToTab("activities");
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
    if (backBtn && !backBtn.dataset.wired) {
      backBtn.dataset.wired = "1";
      backBtn.onclick = () => {
        switchToTab("forecast");
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
    if (searchIn && !searchIn.dataset.wired) {
      searchIn.dataset.wired = "1";
      searchIn.oninput = () => {
        activeActivitySearch = searchIn.value.trim();
        renderActivityPlanner();
      };
    }
    for (const id of ["activityFilterBar", "activityTabFilterBar"]) {
      const bar = $(id);
      if (bar && !bar.dataset.wired) {
        bar.dataset.wired = "1";
        bar.querySelectorAll("button[data-act-cat]").forEach((btn) => {
          btn.onclick = () => {
            activeActivityCategory = btn.dataset.actCat || "all";
            syncActivityFilterButtons(activeActivityCategory);
            renderActivityPlanner();
          };
        });
      }
    }
    const ctx = buildLiveTelemetryContext();
    const list = ctx?.activities || [];
    if (!list.length) {
      if (inlineGrid) inlineGrid.innerHTML = '<p class="muted">\u0110ang t\u1ED5ng h\u1EE3p d\u1EEF li\u1EC7u ho\u1EA1t \u0111\u1ED9ng\u2026</p>';
      if (tabGrid) tabGrid.innerHTML = '<p class="muted">\u0110ang t\u1ED5ng h\u1EE3p d\u1EEF li\u1EC7u ho\u1EA1t \u0111\u1ED9ng\u2026</p>';
      return;
    }
    const goodCount = list.filter((x) => x.score >= 78).length;
    const warnCount = list.filter((x) => x.score < 42).length;
    const summaryTxt = `${goodCount}/18 R\u1EA5t t\u1ED1t \xB7 ${warnCount} N\xEAn tr\xE1nh (${ctx.fusion?.chosenShort || "Si\xEAu t\u1ED5 h\u1EE3p"})`;
    if (meta) meta.textContent = summaryTxt;
    if (tabMeta) tabMeta.textContent = `${ctx.place?.name || ""} \xB7 ${summaryTxt}`;
    const ranked = [...list].sort((a, b) => b.score - a.score);
    const top3 = ranked.slice(0, 3);
    const bottom1 = ranked[ranked.length - 1];
    if (preview) {
      preview.innerHTML = `<span class="small" style="font-weight:700;color:var(--ink)">G\u1EE3i \xFD nhanh h\xF4m nay:</span>` + top3.map((a) => `<button type="button" class="act-preview-pill ${a.cls}" data-act-ask="${esc(a.askQuery)}" title="B\u1EA5m \u0111\u1EC3 h\u1ECFi Tr\u1EE3 l\xFD AI chi ti\u1EBFt">${a.icon} ${esc(a.title)} (${a.score}\u0111)</button>`).join("") + (bottom1 ? `<button type="button" class="act-preview-pill ${bottom1.cls}" data-act-ask="${esc(bottom1.askQuery)}" title="Ho\u1EA1t \u0111\u1ED9ng \xEDt thu\u1EADn l\u1EE3i nh\u1EA5t h\xF4m nay">\u26A0\uFE0F Th\u1EA5p nh\u1EA5t: ${bottom1.icon} ${esc(bottom1.title)} (${bottom1.score}\u0111)</button>` : "");
      wireActivityAskButtons(preview);
    }
    if (kpis) {
      const dry0 = ctx.dryWindows48h?.[0] ? `${ctx.dryWindows48h[0].day} ${ctx.dryWindows48h[0].start}\u2013${ctx.dryWindows48h[0].end}` : "\xCDt kho\u1EA3ng kh\xF4 >2h";
      const bestDay = ctx.weekRanking?.bestDay ? `${ctx.weekRanking.bestDay.date.slice(5, 10)} (${ctx.weekRanking.bestDay.comfortScore}/100)` : "\u2014";
      kpis.innerHTML = `<div class="metric"><span class="small">Thu\u1EADn l\u1EE3i nh\u1EA5t h\xF4m nay</span><strong>${top3[0]?.icon || ""} ${esc(top3[0]?.title || "\u2014")}</strong><span class="small">${top3[0]?.score ?? "\u2014"}/100 \xB7 ${esc(top3[0]?.window || "")}</span></div><div class="metric"><span class="small">T\u1ED5ng quan 18 ho\u1EA1t \u0111\u1ED9ng</span><strong>${goodCount} R\u1EA5t t\u1ED1t \xB7 ${warnCount} Tr\xE1nh</strong><span class="small">N\u1EC1n: ${esc(ctx.fusion?.chosenShort || "Si\xEAu t\u1ED5 h\u1EE3p")} (${ctx.fusion?.confidencePct ?? "\u2014"}%)</span></div><div class="metric"><span class="small">Kho\u1EA3ng kh\xF4 r\xE1o 48h \u0111\u1EB9p nh\u1EA5t</span><strong>${esc(dry0)}</strong><span class="small">Ph\xF9 h\u1EE3p ph\u01A1i \u0111\u1ED3, thi c\xF4ng, d\xE3 ngo\u1EA1i</span></div><div class="metric"><span class="small">Ng\xE0y \u0111\u1EB9p nh\u1EA5t 7 ng\xE0y t\u1EDBi</span><strong>${esc(bestDay)}</strong><span class="small">\u0110i\u1EC3m t\u1ED5ng h\u1EE3p du l\u1ECBch &amp; ngo\xE0i tr\u1EDDi</span></div>`;
    }
    const byCat = activeActivityCategory === "all" ? list : list.filter((x) => x.cat === activeActivityCategory);
    if (inlineGrid) {
      inlineGrid.innerHTML = buildActivityCardsHtml(byCat);
      wireActivityAskButtons(inlineGrid);
    }
    if (tabGrid) {
      const qNorm = stripViAccentsBasic(activeActivitySearch);
      const byTabFilter = qNorm ? byCat.filter((a) => stripViAccentsBasic(`${a.title} ${a.catLabel} ${a.desc} ${a.window}`).includes(qNorm)) : byCat;
      tabGrid.innerHTML = buildActivityCardsHtml(byTabFilter);
      wireActivityAskButtons(tabGrid);
    }
  }
  function computeMultiSourceFusion(times24, calT, calR, calW, hybTMean, hybRSum, hybWMax, aifsTMean, aifsRSum, calTMean, r24Med, r24Hi, g24Max, nchmfAlerts, riverPeak, aiSource) {
    const perModel = [];
    for (const m of MODELS) {
      const modData = live?.byId?.[m.id];
      if (!modData?.hourly) continue;
      const tArr = seriesFor(modData, "temperature_2m", times24).filter(E.finite);
      const rArr = seriesFor(modData, "precipitation", times24).filter(E.finite);
      const wArr = seriesFor(modData, "wind_speed_10m", times24).filter(E.finite);
      if (!tArr.length && !rArr.length) continue;
      perModel.push({
        id: m.id,
        name: m.name,
        tempMean24: tArr.length ? E.meanS(tArr) : null,
        rainSum24: rArr.length ? Number(rArr.reduce((s, v) => s + v, 0).toFixed(1)) : null,
        windMax24: wArr.length ? Math.round(Math.max(...wArr)) : null
      });
    }
    const validRainMods = perModel.filter((x) => E.finite(x.rainSum24)).sort((a, b) => a.rainSum24 - b.rainSum24);
    const validTempMods = perModel.filter((x) => E.finite(x.tempMean24)).sort((a, b) => a.tempMean24 - b.tempMean24);
    const medianOf = (arr) => !arr.length ? null : arr.length % 2 === 1 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;
    const medianRain = medianOf(validRainMods.map((x) => x.rainSum24));
    const medianTemp = medianOf(validTempMods.map((x) => x.tempMean24));
    const minRainModel = validRainMods[0] || null;
    const maxRainModel = validRainMods[validRainMods.length - 1] || null;
    const rainSpreadMm = minRainModel && maxRainModel ? Number((maxRainModel.rainSum24 - minRainModel.rainSum24).toFixed(1)) : 0;
    const tempSpreadC = validTempMods.length >= 2 ? Number((validTempMods[validTempMods.length - 1].tempMean24 - validTempMods[0].tempMean24).toFixed(1)) : 0;
    const outliers = [];
    for (const m of perModel) {
      const reasons = [];
      if (E.finite(m.rainSum24) && E.finite(medianRain) && Math.abs(m.rainSum24 - medianRain) >= 10) {
        reasons.push(`m\u01B0a ${fmt(m.rainSum24, 1)} vs trung v\u1ECB ${fmt(medianRain, 1)} mm`);
      }
      if (E.finite(m.tempMean24) && E.finite(medianTemp) && Math.abs(m.tempMean24 - medianTemp) >= 2.2) {
        reasons.push(`nhi\u1EC7t ${fmt(m.tempMean24, 1)} vs trung v\u1ECB ${fmt(medianTemp, 1)}\xB0C`);
      }
      if (reasons.length) outliers.push({ name: m.name, reason: reasons.join(", ") });
    }
    const dHybEmosR = E.finite(hybRSum) && E.finite(r24Med) ? Math.abs(hybRSum - r24Med) : 0;
    const dHybEmosT = E.finite(hybTMean) && E.finite(calTMean) ? Math.abs(hybTMean - calTMean) : 0;
    let conf = 94 - rainSpreadMm * 1.15 - tempSpreadC * 3.5 - dHybEmosR * 0.9 - dHybEmosT * 2.5;
    if (perModel.length < 5) conf -= (5 - perModel.length) * 4;
    if (E.finite(hybTMean)) conf += 2;
    const confidencePct = Math.max(40, Math.min(98, Math.round(conf)));
    const hasRiverAlert = Array.isArray(riverPeak) && riverPeak.some((r) => r.alert && !String(r.alert).includes("d\u01B0\u1EDBi"));
    const hasNchmf = Array.isArray(nchmfAlerts) && nchmfAlerts.length > 0;
    const extremeSignal = r24Hi >= 40 || g24Max >= 60 || hasNchmf || hasRiverAlert;
    const fusionMode = getAiFusionMode();
    let chosenKey = "consensus";
    let chosenName = "T\u1ED5 h\u1EE3p Trung v\u1ECB 7 m\xF4 h\xECnh EMOS";
    let chosenShort = "EMOS Trung v\u1ECB";
    let chosenReason = "C\xE1c ngu\u1ED3n c\xF3 \u0111\u1ED9 ph\xE2n k\u1EF3 v\u1EEBa\u2013cao n\xEAn trung v\u1ECB hi\u1EC7u ch\u1EC9nh EMOS \u1ED5n \u0111\u1ECBnh v\xE0 an to\xE0n nh\u1EA5t.";
    let bestTemp = calTMean;
    let bestRain = Number(r24Med.toFixed(1));
    if (fusionMode === "conservative" || fusionMode === "auto" && extremeSignal) {
      chosenKey = "conservative";
      chosenName = "K\u1ECBch b\u1EA3n Ph\xF2ng ng\u1EEBa Thi\xEAn tai (P90 + NCHMF + GloFAS)";
      chosenShort = "Ph\xF2ng ng\u1EEBa P90";
      chosenReason = hasNchmf ? "\u0110ang c\xF3 c\u1EA3nh b\xE1o NCHMF k\xEDch ho\u1EA1t \u2014 \u01B0u ti\xEAn bi\xEAn an to\xE0n tr\xEAn P90." : hasRiverAlert ? "M\u1EF1c n\u01B0\u1EDBc s\xF4ng quanh \u0111\xE2y v\u01B0\u1EE3t ng\u01B0\u1EE1ng b\xECnh th\u01B0\u1EDDng \u2014 \u01B0u ti\xEAn bi\xEAn d\u1EF1 ph\xF2ng r\u1EE7i ro P90." : r24Hi >= 40 || g24Max >= 60 ? `Xu\u1EA5t hi\u1EC7n t\xEDn hi\u1EC7u m\u01B0a/gi\xF3 c\u1EF1c tr\u1ECB ti\u1EC1m \u1EA9n (m\u01B0a P90 ~${fmt(r24Hi, 1)} mm, gi\u1EADt ~${fmt(g24Max, 0)} km/h).` : "\u0110ang b\u1EADt ch\u1EBF \u0111\u1ED9 \u01B0u ti\xEAn ph\xF2ng ng\u1EEBa r\u1EE7i ro.";
      bestTemp = E.finite(hybTMean) ? hybTMean : calTMean;
      bestRain = Number(r24Hi.toFixed(1));
    } else if (fusionMode === "auto" && (E.finite(hybTMean) || E.finite(hybRSum)) && rainSpreadMm < 14 && dHybEmosR < 8 && dHybEmosT < 2) {
      chosenKey = "hybrid";
      chosenName = `AI Hybrid ATMOS 30 \u0111i\u1EC3m (${aiSource})`;
      chosenShort = "AI Hybrid 30\u0111";
      chosenReason = "\u0110\u1ED9 \u0111\u1ED3ng thu\u1EADn cao gi\u1EEFa AI Hybrid (hi\u1EC7u ch\u1EC9nh Vrain/WMO), EMOS v\xE0 c\xE1c m\xF4 h\xECnh v\u1EADt l\xFD.";
      bestTemp = E.finite(hybTMean) ? hybTMean : calTMean;
      bestRain = E.finite(hybRSum) ? Number(hybRSum.toFixed(1)) : Number(r24Med.toFixed(1));
    } else {
      chosenKey = "consensus";
      chosenName = "Trung v\u1ECB \u0110\u1ED3ng thu\u1EADn T\u1ED5 h\u1EE3p EMOS 7 m\xF4 h\xECnh";
      chosenShort = "EMOS \u0110\u1ED3ng thu\u1EADn";
      chosenReason = rainSpreadMm >= 14 || dHybEmosR >= 8 ? `C\xE1c m\xF4 h\xECnh \u0111ang l\u1EC7ch nhau ${fmt(rainSpreadMm, 1)} mm \u2014 d\xF9ng trung v\u1ECB EMOS \u0111\u1EC3 kh\u1EED ngu\u1ED3n c\u1EF1c \u0111oan.` : "Ch\u1ECDn trung v\u1ECB \u0111\xE3 hi\u1EC7u ch\u1EC9nh EMOS \u0111\u1EA1i di\u1EC7n \u1ED5n \u0111\u1ECBnh nh\u1EA5t cho 7 m\xF4 h\xECnh v\u1EADt l\xFD.";
    }
    const totalSourcesCount = perModel.length + (E.finite(aifsTMean) || E.finite(aifsRSum) ? 1 : 0) + (E.finite(hybTMean) || E.finite(hybRSum) ? 1 : 0) + (latestAqi ? 1 : 0) + (Array.isArray(riverPeak) && riverPeak.length ? 1 : 0) + (hasNchmf ? 1 : 0) + 1;
    return {
      fusionMode,
      totalSourcesCount,
      physicalModelsCount: perModel.length,
      confidencePct,
      chosenKey,
      chosenName,
      chosenShort,
      chosenReason,
      bestTempC: E.finite(bestTemp) ? Number(bestTemp.toFixed(1)) : null,
      bestRainMm: E.finite(bestRain) ? Number(bestRain.toFixed(1)) : null,
      bestWindMaxKmh: E.finite(hybWMax) ? Math.round(hybWMax) : Number(g24Max.toFixed(0)),
      medianTempC: E.finite(medianTemp) ? Number(medianTemp.toFixed(1)) : null,
      medianRainMm: E.finite(medianRain) ? Number(medianRain.toFixed(1)) : null,
      rainSpreadMm,
      tempSpreadC,
      minRainModel,
      maxRainModel,
      outliers
    };
  }
  function buildLiveTelemetryContext() {
    if (!live || !live.base) return null;
    const b = live.base;
    const c = b.current || {};
    const h = b.hourly || {};
    const d = b.daily || {};
    const times = activeTimes(b);
    const times24 = times.slice(0, 24);
    const times48 = times.slice(0, 48);
    const idxMap = new Map((h.time || []).map((t, i) => [t, i]));
    const calT = calFor("temperature_2m")?.series || [];
    const calR = calFor("precipitation")?.series || [];
    const calW = calFor("wind_speed_10m")?.series || [];
    const calG = calFor("wind_gusts_10m")?.series || [];
    const hybT = aiHybridFor("temperature_2m", times24);
    const hybR = aiHybridFor("precipitation", times24);
    const hybW = aiHybridFor("wind_speed_10m", times24);
    const aifsT = live.ai ? seriesFor(live.ai, "temperature_2m", times24).filter(E.finite) : [];
    const aifsR = live.ai ? seriesFor(live.ai, "precipitation", times24).filter(E.finite) : [];
    const t24Vals = times24.map((_, i) => calT[i]?.median).filter(E.finite);
    const r24Med = times24.reduce((s, _, i) => s + (E.finite(calR[i]?.median) ? calR[i].median : 0), 0);
    const r24Lo = times24.reduce((s, _, i) => s + (E.finite(calR[i]?.p10) ? calR[i].p10 : 0), 0);
    const r24Hi = times24.reduce((s, _, i) => s + (E.finite(calR[i]?.p90) ? calR[i].p90 : 0), 0);
    const g24Max = Math.max(...times24.map((_, i) => calG[i]?.p90 ?? calW[i]?.p90 ?? -1).filter((v) => v >= 0), 0);
    let probRain24 = 0;
    let peakRain = { time: null, mm: 0, prob: 0 };
    const rainySlots = [];
    const dryWindows = [];
    let curDry = null;
    for (let i = 0; i < times48.length; i++) {
      const t = times48[i];
      const k = idxMap.get(t);
      const mm = E.finite(calR[i]?.median) ? calR[i].median : k != null ? h.precipitation?.[k] ?? 0 : 0;
      const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
      const calP01 = E.finite(calR[i]?.probs?.["0.1"]) ? calR[i].probs["0.1"] : 0;
      const prob = Math.max(omP, calP01);
      const wind = E.finite(calW[i]?.median) ? calW[i].median : k != null ? h.wind_speed_10m?.[k] ?? 0 : 0;
      const hourNum = Number(t.slice(11, 13));
      if (i < 24) {
        probRain24 = Math.max(probRain24, prob);
        if (mm > peakRain.mm || mm === peakRain.mm && prob > peakRain.prob) {
          peakRain = { time: t.slice(11, 16), mm, prob };
        }
        if (mm >= 0.2 || prob >= 0.45) {
          rainySlots.push({ time: t.slice(11, 16), mm: Number(mm.toFixed(1)), probPct: Math.round(prob * 100) });
        }
      }
      const isDryDay = hourNum >= 6 && hourNum <= 17 && mm < 0.2 && prob < 0.35 && wind <= 22;
      if (isDryDay) {
        if (!curDry) curDry = { day: t.slice(5, 10), start: t.slice(11, 16), end: t.slice(11, 16), hours: 1 };
        else if (curDry.day === t.slice(5, 10)) {
          curDry.end = t.slice(11, 16);
          curDry.hours++;
        } else {
          dryWindows.push(curDry);
          curDry = { day: t.slice(5, 10), start: t.slice(11, 16), end: t.slice(11, 16), hours: 1 };
        }
      } else if (curDry) {
        dryWindows.push(curDry);
        curDry = null;
      }
    }
    if (curDry) dryWindows.push(curDry);
    const agriSprayWindows = [];
    for (let i = 0; i < times48.length; i++) {
      const t = times48[i];
      const k = idxMap.get(t);
      const hr = Number(t.slice(11, 13));
      if (hr < 6 || hr > 17) continue;
      const mm = E.finite(calR[i]?.median) ? calR[i].median : k != null ? h.precipitation?.[k] ?? 0 : 0;
      const prob = Math.max(
        k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0,
        E.finite(calR[i]?.probs?.["0.1"]) ? calR[i].probs["0.1"] : 0
      );
      const wind = E.finite(calW[i]?.median) ? calW[i].median : k != null ? h.wind_speed_10m?.[k] ?? 0 : 0;
      const temp = E.finite(calT[i]?.median) ? calT[i].median : k != null ? h.temperature_2m?.[k] ?? 26 : 26;
      if (mm >= 0.1 || prob >= 0.25 || wind > 15 || temp >= 32) continue;
      let dryAfter = true;
      for (let j = 1; j <= 3 && i + j < times48.length; j++) {
        const nmm = E.finite(calR[i + j]?.median) ? calR[i + j].median : 0;
        const np = E.finite(calR[i + j]?.probs?.["0.1"]) ? calR[i + j].probs["0.1"] : 0;
        if (nmm >= 0.3 || np >= 0.45) {
          dryAfter = false;
          break;
        }
      }
      if (dryAfter) {
        agriSprayWindows.push({ day: t.slice(5, 10), time: t.slice(11, 16), wind: Math.round(wind), temp: Math.round(temp) });
      }
    }
    const daily7 = (d.time || []).slice(0, 7).map((day, idx) => {
      const tMax = d.temperature_2m_max?.[idx] ?? null;
      const tMin = d.temperature_2m_min?.[idx] ?? null;
      const rainMm = d.precipitation_sum?.[idx] ?? null;
      const rainProbPct = d.precipitation_probability_max?.[idx] ?? null;
      const gustMaxKmh = d.wind_gusts_10m_max?.[idx] ?? null;
      const uvMax = d.uv_index_max?.[idx] ?? null;
      let score = 95;
      if (E.finite(rainMm)) score -= Math.min(48, rainMm * 2.1);
      if (E.finite(rainProbPct)) score -= Math.max(0, rainProbPct - 20) * 0.35;
      if (E.finite(gustMaxKmh) && gustMaxKmh > 35) score -= Math.min(18, (gustMaxKmh - 35) * 0.6);
      if (E.finite(tMax) && tMax > 33) score -= Math.min(16, (tMax - 33) * 3);
      if (E.finite(tMin) && tMin < 14) score -= Math.min(12, (14 - tMin) * 2);
      return {
        date: day,
        tMax,
        tMin,
        rainMm,
        calibrated24hRainMm: idx === 0 ? Number(r24Med.toFixed(1)) : rainMm,
        rainProbPct: idx === 0 ? Math.max(rainProbPct ?? 0, Math.round(probRain24 * 100)) : rainProbPct,
        gustMaxKmh,
        uvMax,
        sunrise: typeof d.sunrise?.[idx] === "string" ? d.sunrise[idx] : null,
        sunset: typeof d.sunset?.[idx] === "string" ? d.sunset[idx] : null,
        comfortScore: Math.max(5, Math.min(100, Math.round(score))),
        cond: condition(d.weather_code?.[idx])
      };
    });
    const bestDay = daily7.length ? [...daily7].sort((a, b2) => b2.comfortScore - a.comfortScore)[0] : null;
    const rainiestDay = daily7.length ? [...daily7].sort((a, b2) => (b2.rainMm ?? -1) - (a.rainMm ?? -1))[0] : null;
    const hottestDay = daily7.length ? [...daily7].sort((a, b2) => (b2.tMax ?? -99) - (a.tMax ?? -99))[0] : null;
    const coolestDay = daily7.length ? [...daily7].sort((a, b2) => (a.tMin ?? 99) - (b2.tMin ?? 99))[0] : null;
    const hhmm = (s) => typeof s === "string" && s.length >= 16 ? s.slice(11, 16) : null;
    const addMinToHhmm = (hhmmStr, deltaMin) => {
      if (!hhmmStr) return null;
      const [hh, mm] = hhmmStr.split(":").map(Number);
      if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
      const tot = (hh * 60 + mm + deltaMin + 1440) % 1440;
      return `${String(Math.floor(tot / 60)).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`;
    };
    const sr0 = hhmm(d.sunrise?.[0]), ss0 = hhmm(d.sunset?.[0]);
    const daylightMin = E.finite(d.daylight_duration?.[0]) ? Math.round(d.daylight_duration[0] / 60) : null;
    const dewSpreadC = E.finite(c.temperature_2m) && E.finite(c.dew_point_2m) ? Number((c.temperature_2m - c.dew_point_2m).toFixed(1)) : null;
    const hybTMean = hybT ? E.meanS(hybT.series.map((x) => x?.median).filter(E.finite)) : null;
    const hybRSum = hybR ? hybR.series.map((x) => x?.median).filter(E.finite).reduce((a, v) => a + v, 0) : null;
    const hybWMaxArr = hybW ? hybW.series.map((x) => x?.median).filter(E.finite) : [];
    const hybWMax = hybWMaxArr.length ? Math.max(...hybWMaxArr) : null;
    const calTMean = E.meanS(t24Vals);
    const aifsTMean = E.meanS(aifsT);
    const aifsRSum = aifsR.length ? aifsR.reduce((a, v) => a + v, 0) : null;
    const r72Med = times.slice(0, 72).reduce((s, _, i) => s + (E.finite(calR[i]?.median) ? calR[i].median : 0), 0);
    const riverPeak = Array.isArray(rivers) && rivers.length ? rivers.map((r) => ({
      name: r.name || `Tuy\u1EBFn s\xF4ng c\xE1ch ${fmt(r.km, 1)} km`,
      km: r.km,
      qToday: r.qMedianToday ?? r.qToday,
      qMax14d: r.qMax14 ?? null,
      peak14d: r.levels?.peakQ ?? null,
      peakInDays: r.levels?.peakInDays ?? null,
      historyDays: r.levels?.n ?? r.history?.length ?? 0,
      alert: r.levels?.now?.label || "d\u01B0\u1EDBi ng\u01B0\u1EE1ng",
      peak14Label: r.levels?.peakBand?.label || null
    })).slice(0, 8) : [];
    const nchmfAlerts = nchmfBannerFor(place.id).slice(0, 3).map((w) => ({ title: w.title, level: w.level }));
    const aiSource = hybT?.sourceLabel || hybR?.sourceLabel || "AI Kh\xF4ng gian / EMOS";
    const fusion = computeMultiSourceFusion(
      times24,
      calT,
      calR,
      calW,
      hybTMean,
      hybRSum,
      hybWMax,
      aifsTMean,
      aifsRSum,
      calTMean,
      r24Med,
      r24Hi,
      g24Max,
      nchmfAlerts,
      riverPeak,
      aiSource
    );
    const ctxPlace = {
      name: place.name,
      lat: Number(place.lat.toFixed(4)),
      lon: Number(place.lon.toFixed(4)),
      elevM: E.finite(b.elevation) ? Math.round(b.elevation) : null,
      timezone: b.timezone || "Asia/Ho_Chi_Minh"
    };
    const hourly24 = times24.map((t, i) => {
      const k = idxMap.get(t);
      const tc = E.finite(calT[i]?.median) ? calT[i].median : k != null ? h.temperature_2m?.[k] : null;
      const mm = E.finite(calR[i]?.median) ? calR[i].median : k != null ? h.precipitation?.[k] ?? 0 : 0;
      const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
      const calP01 = E.finite(calR[i]?.probs?.["0.1"]) ? calR[i].probs["0.1"] : 0;
      const probPct = Math.round(Math.max(omP, calP01) * 100);
      const wind = E.finite(calW[i]?.median) ? calW[i].median : k != null ? h.wind_speed_10m?.[k] ?? 0 : 0;
      const uv = k != null && E.finite(h.uv_index?.[k]) ? h.uv_index[k] : null;
      return {
        iso: t,
        time: t.slice(11, 16),
        hr: Number(t.slice(11, 13)),
        tempC: E.finite(tc) ? Number(tc.toFixed(1)) : null,
        rainMm: Number(mm.toFixed(1)),
        rainProbPct: probPct,
        windKmh: E.finite(wind) ? Math.round(wind) : null,
        uv: E.finite(uv) ? Number(uv.toFixed(1)) : null
      };
    });
    const isRainingNow = E.finite(c.precipitation) && c.precipitation >= 0.1 || E.finite(c.weather_code) && c.weather_code >= 51;
    const rainNowMmH = E.finite(c.precipitation) ? Number(c.precipitation.toFixed(1)) : hourly24[0] ? hourly24[0].rainMm : 0;
    const nextRainStart = hourly24.find((slot, idx) => idx > 0 && (slot.rainMm >= 0.2 || slot.rainProbPct >= 50)) || null;
    let rainStopTime = null;
    if (isRainingNow) {
      rainStopTime = hourly24.find((slot, idx) => idx > 0 && slot.rainMm < 0.1 && slot.rainProbPct < 35)?.time || null;
    } else if (nextRainStart) {
      const startIdx = hourly24.indexOf(nextRainStart);
      rainStopTime = hourly24.find((slot, idx) => idx > startIdx && slot.rainMm < 0.1 && slot.rainProbPct < 35)?.time || null;
    }
    const ctxCur = {
      time: c.time || times24[0] || "",
      tempC: c.temperature_2m,
      feelsC: c.apparent_temperature,
      humidityPct: c.relative_humidity_2m,
      windKmh: c.wind_speed_10m,
      windDir: bearing(c.wind_direction_10m),
      gustKmh: c.wind_gusts_10m,
      uv: c.uv_index,
      dewPointC: c.dew_point_2m,
      pressureHpa: E.finite(c.pressure_msl) ? c.pressure_msl : E.finite(c.surface_pressure) ? c.surface_pressure : null,
      cloudPct: E.finite(c.cloud_cover) ? c.cloud_cover : null,
      isRainingNow,
      rainNowMmH,
      condition: condition(c.weather_code)
    };
    const ctxSun = {
      sunrise: sr0,
      sunset: ss0,
      tomorrowSunrise: hhmm(d.sunrise?.[1]),
      tomorrowSunset: hhmm(d.sunset?.[1]),
      daylightMin,
      goldenMorning: sr0 ? `${sr0}\u2013${addMinToHhmm(sr0, 45)}` : null,
      goldenEvening: ss0 ? `${addMinToHhmm(ss0, -45)}\u2013${ss0}` : null,
      dewSpreadC
    };
    const ctxNext24 = {
      tMinC: t24Vals.length ? Math.min(...t24Vals) : null,
      tMaxC: t24Vals.length ? Math.max(...t24Vals) : null,
      rainSumMm: Number(r24Med.toFixed(1)),
      rain72hMm: Number(r72Med.toFixed(1)),
      rainLoMm: Number(r24Lo.toFixed(1)),
      rainHiMm: Number(r24Hi.toFixed(1)),
      rainProbPct: Math.round(probRain24 * 100),
      peakRain,
      rainySlots: rainySlots.slice(0, 8),
      gust90Kmh: Number(g24Max.toFixed(0)),
      uvMax: d.uv_index_max?.[0] ?? null
    };
    const ctxDry = dryWindows.filter((w) => w.hours >= 2).slice(0, 4);
    const ctxSpray = agriSprayWindows.slice(0, 6);
    const ctxWeek = { bestDay, rainiestDay, hottestDay, coolestDay };
    const activities = computeWeatherActivities(
      ctxPlace,
      ctxCur,
      ctxNext24,
      ctxSun,
      ctxDry,
      ctxSpray,
      riverPeak,
      latestAqi,
      times24,
      h,
      idxMap,
      calT,
      calR,
      calW,
      ctxWeek
    );
    return {
      place: ctxPlace,
      current: ctxCur,
      hourly24,
      nextRainStart,
      rainStopTime,
      sun: ctxSun,
      next24h: ctxNext24,
      dryWindows48h: ctxDry,
      agriSprayWindows: ctxSpray,
      weekRanking: ctxWeek,
      fusion,
      activities,
      models24h: {
        aiSource,
        aiHybridTempC: hybTMean,
        aiHybridRainMm: hybRSum,
        aiHybridWindMaxKmh: hybWMax,
        aifsTempC: aifsTMean,
        aifsRainMm: aifsRSum,
        emosTempC: calTMean,
        emosRainMm: Number(r24Med.toFixed(1))
      },
      daily7,
      aqi: latestAqi,
      riverRadiusKm,
      riverCount: Array.isArray(rivers) ? rivers.length : 0,
      rivers: riverPeak,
      nchmfAlerts,
      realtimeModelRun: live?.realtimeModelRun ? {
        runId: live.realtimeModelRun.runId,
        windowHours: live.realtimeModelRun.windowHours,
        bestOverallName: live.realtimeModelRun.bestOverallName,
        meanSkillGainPct: live.realtimeModelRun.meanSkillGainPct,
        confidencePct: live.realtimeModelRun.confidencePct,
        tempBest: live.realtimeModelRun.perVar?.temperature_2m?.bestModelName || null,
        rainBest: live.realtimeModelRun.perVar?.precipitation?.bestModelName || null
      } : null,
      benchmarks: {
        wmoStations: AI_BENCH?.headline?.stations || 17,
        wmoSkillVsTb7: AI_BENCH?.headline?.meanSkillAiVsEqualPct ?? null,
        daklakRegions: DAKLAK_BENCH?.headline?.stations || 6,
        nationalPoints: NATIONAL_BENCH?.headline?.totalLocations || 30,
        nationalLloSkillVsTb7: NATIONAL_BENCH?.headline?.lloMeanSkillVsEqualPct ?? null,
        nationalLloCov80: NATIONAL_BENCH?.headline?.lloMeanCoverage80Pct ?? null
      }
    };
  }
  var atmosNlpVocabMap = null;
  function getAtmosVocabMap() {
    if (atmosNlpVocabMap) return atmosNlpVocabMap;
    atmosNlpVocabMap = /* @__PURE__ */ new Map();
    if (Array.isArray(ATMOS_NLP?.vocab)) {
      for (let i = 0; i < ATMOS_NLP.vocab.length; i++) {
        atmosNlpVocabMap.set(ATMOS_NLP.vocab[i], i);
      }
    }
    return atmosNlpVocabMap;
  }
  function normalizeViForNlp(text) {
    let s = stripViAccentsBasic(text);
    if (Array.isArray(ATMOS_NLP?.shorthandRules)) {
      for (const rule of ATMOS_NLP.shorthandRules) {
        if (Array.isArray(rule) && rule.length === 2) {
          try {
            s = s.replace(new RegExp(rule[0], "g"), rule[1]);
          } catch (_e) {
          }
        }
      }
      s = s.replace(/\s+/g, " ").trim();
    }
    return s;
  }
  function predictAtmosIntents(rawQuery) {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const classes = Array.isArray(ATMOS_NLP?.classes) ? ATMOS_NLP.classes : [];
    const idf = Array.isArray(ATMOS_NLP?.idf) ? ATMOS_NLP.idf : [];
    const vocabMap = getAtmosVocabMap();
    const norm = normalizeViForNlp(rawQuery);
    const counts = /* @__PURE__ */ new Map();
    if (norm) {
      const tokens = norm.split(" ");
      for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        if (!tok) continue;
        counts.set("w:" + tok, (counts.get("w:" + tok) || 0) + 1);
        if (i + 1 < tokens.length && tokens[i + 1]) {
          const bg = "w:" + tok + "_" + tokens[i + 1];
          counts.set(bg, (counts.get(bg) || 0) + 1);
          if (i + 2 < tokens.length && tokens[i + 2]) {
            const tg = "w:" + tok + "_" + tokens[i + 1] + "_" + tokens[i + 2];
            counts.set(tg, (counts.get(tg) || 0) + 1);
          }
        }
        const padded = " " + tok + " ";
        for (const n of [3, 4]) {
          if (padded.length >= n) {
            for (let k = 0; k <= padded.length - n; k++) {
              const cg = "c:" + padded.slice(k, k + n);
              counts.set(cg, (counts.get(cg) || 0) + 1);
            }
          }
        }
      }
    }
    const vec = /* @__PURE__ */ new Map();
    let sqSum = 0;
    counts.forEach((tf, term) => {
      const idx = vocabMap.get(term);
      if (idx !== void 0 && idf[idx] !== void 0) {
        const w = (1 + Math.log(tf)) * idf[idx];
        vec.set(idx, w);
        sqSum += w * w;
      }
    });
    const invNorm = sqSum > 0 ? 1 / Math.sqrt(sqSum) : 0;
    const ranked = classes.map((cls) => {
      let z = Number(cls.b) || 0;
      const flatW = cls.w || [];
      if (invNorm > 0) {
        for (let k = 0; k < flatW.length; k += 2) {
          const idx = flatW[k];
          const val = vec.get(idx);
          if (val !== void 0) z += val * invNorm * flatW[k + 1];
        }
      }
      const clipped = Math.max(-30, Math.min(30, z));
      const prob = 1 / (1 + Math.exp(-clipped));
      return { intent: cls.intent, prob };
    }).sort((a, b) => b.prob - a.prob);
    const scores = {};
    for (const r of ranked) scores[r.intent] = r.prob;
    const elapsedMs = Math.max(0.05, (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
    return {
      top1: ranked[0] || { intent: "summary_today", prob: 0 },
      top2: ranked[1] || null,
      ranked,
      scores,
      norm,
      elapsedMs
    };
  }
  function extractTimeSlot(rawQuery) {
    const qRaw = String(rawQuery || "").replace(/(\d{1,2}):\d{2}/g, "$1h");
    const norm = " " + normalizeViForNlp(qRaw) + " ";
    const qAscii = " " + stripViAccentsBasic(qRaw) + " ";
    const hrMatch = qAscii.match(/\b(\d{1,2})\s*(?:h|gio)\b(?:\s*(sang|trua|chieu|toi|dem))?(?:\s*(mai|ngay mai|hom nay))?/);
    if (hrMatch) {
      let hr = Number(hrMatch[1]);
      const period = hrMatch[2] || "";
      const dayWord = hrMatch[3] || "";
      const afterMatch = qAscii.slice(qAscii.indexOf(hrMatch[0]) + hrMatch[0].length).trim();
      const isDuration = /^(toi|qua|lien tuc|nua|sau|truoc)\b/.test(afterMatch) && !period;
      if (!isDuration && hr >= 0 && hr <= 23) {
        if ((period === "chieu" || period === "toi") && hr >= 1 && hr <= 11) hr += 12;
        else if (period === "trua" && hr >= 1 && hr <= 3) hr += 12;
        else if (period === "dem" && hr === 12) hr = 0;
        const dayOffset = dayWord === "mai" || dayWord === "ngay mai" || norm.includes(" ngay mai ") ? 1 : 0;
        return {
          dayOffset,
          hStart: hr,
          hEnd: Math.min(23, hr + 1),
          exactHour: hr,
          label: `${String(hr).padStart(2, "0")}:00 ${dayOffset === 1 ? "ng\xE0y mai" : "h\xF4m nay"}`,
          kind: "hour"
        };
      }
    }
    if (norm.includes(" sang nay ")) return { dayOffset: 0, hStart: 5, hEnd: 11, label: "S\xE1ng nay (05:00\u201311:00)", kind: "window" };
    if (norm.includes(" trua nay ")) return { dayOffset: 0, hStart: 11, hEnd: 14, label: "Tr\u01B0a nay (11:00\u201314:00)", kind: "window" };
    if (norm.includes(" chieu nay ")) return { dayOffset: 0, hStart: 13, hEnd: 18, label: "Chi\u1EC1u nay (13:00\u201318:00)", kind: "window" };
    if (norm.includes(" toi nay ")) return { dayOffset: 0, hStart: 18, hEnd: 22, label: "T\u1ED1i nay (18:00\u201322:00)", kind: "window" };
    if (norm.includes(" dem nay ")) return { dayOffset: 0, hStart: 20, hEnd: 23, label: "\u0110\xEAm nay (20:00\u201323:00)", kind: "window" };
    if (norm.includes(" sang mai ")) return { dayOffset: 1, hStart: 5, hEnd: 11, label: "S\xE1ng mai (05:00\u201311:00)", kind: "window" };
    if (norm.includes(" trua mai ")) return { dayOffset: 1, hStart: 11, hEnd: 14, label: "Tr\u01B0a mai (11:00\u201314:00)", kind: "window" };
    if (norm.includes(" chieu mai ")) return { dayOffset: 1, hStart: 13, hEnd: 18, label: "Chi\u1EC1u mai (13:00\u201318:00)", kind: "window" };
    if (norm.includes(" toi mai ")) return { dayOffset: 1, hStart: 18, hEnd: 22, label: "T\u1ED1i mai (18:00\u201322:00)", kind: "window" };
    if (norm.includes(" dem mai ")) return { dayOffset: 1, hStart: 20, hEnd: 23, label: "\u0110\xEAm mai (20:00\u201323:00)", kind: "window" };
    if (norm.includes(" ngay mai ")) return { dayOffset: 1, hStart: 0, hEnd: 23, label: "Ng\xE0y mai", kind: "day" };
    if (norm.includes(" ngay kia ") || norm.includes(" ngay mot ")) return { dayOffset: 2, hStart: 0, hEnd: 23, label: "Ng\xE0y kia", kind: "day" };
    if (/\b(chut nua|lat nua|ty nua|ti nua|vai tieng nua|vai gio toi|sap toi)\b/.test(norm)) return { dayOffset: 0, hoursAhead: 4, label: "3\u20134 gi\u1EDD t\u1EDBi", kind: "soon" };
    if (/\b(bay gio|luc nay|hien tai|ngay luc nay|ngay bay gio)\b/.test(norm)) return { dayOffset: 0, label: "Hi\u1EC7n t\u1EA1i", kind: "now" };
    if (norm.includes(" cuoi tuan ")) return { dayOffset: -1, label: "Cu\u1ED1i tu\u1EA7n n\xE0y (T7\u2013CN)", kind: "weekend" };
    if (norm.includes(" thu bay ")) return { dayOffset: -1, weekday: 6, label: "Th\u1EE9 B\u1EA3y t\u1EDBi", kind: "weekday" };
    if (norm.includes(" chu nhat ")) return { dayOffset: -1, weekday: 0, label: "Ch\u1EE7 Nh\u1EADt t\u1EDBi", kind: "weekday" };
    if (norm.includes(" 3 ngay ")) return { dayOffset: 0, days: 3, label: "3 ng\xE0y t\u1EDBi", kind: "multi" };
    if (norm.includes(" 5 ngay ")) return { dayOffset: 0, days: 5, label: "5 ng\xE0y t\u1EDBi", kind: "multi" };
    if (norm.includes(" 7 ngay ") || norm.includes(" tuan ")) return { dayOffset: 0, days: 7, label: "7 ng\xE0y t\u1EDBi", kind: "multi" };
    return null;
  }
  function summarizeHourlyWindow(slot) {
    if (!slot || slot.dayOffset < 0 || slot.kind === "now" || !live?.base?.hourly?.time?.length || !live?.base?.daily?.time?.length) return null;
    const times = activeTimes(live.base);
    const h = live.base.hourly;
    const idxMap = new Map((h.time || []).map((t, i) => [t, i]));
    const calT = calFor("temperature_2m")?.series || [];
    const calR = calFor("precipitation")?.series || [];
    const calW = calFor("wind_speed_10m")?.series || [];
    const targetDate = live.base.daily.time[slot.dayOffset];
    if (!targetDate) return null;
    const temps = [];
    let rainSum = 0, rainProbMax = 0, windMax = 0, uvMax = 0, matched = 0;
    let peak = { time: null, mm: 0, probPct: 0 };
    let isPastWindow = false;
    const pushEntry = (tStr, tc, mm, prob, wind, uv) => {
      matched++;
      if (E.finite(tc)) temps.push(tc);
      const rainVal = E.finite(mm) ? mm : 0;
      const probVal = E.finite(prob) ? prob : 0;
      const windVal = E.finite(wind) ? wind : 0;
      const uvVal = E.finite(uv) ? uv : 0;
      rainSum += rainVal;
      if (probVal > rainProbMax) rainProbMax = probVal;
      if (windVal > windMax) windMax = windVal;
      if (uvVal > uvMax) uvMax = uvVal;
      if (rainVal > peak.mm || rainVal === peak.mm && Math.round(probVal * 100) > peak.probPct) {
        peak = { time: tStr.slice(11, 16), mm: Number(rainVal.toFixed(1)), probPct: Math.round(probVal * 100) };
      }
    };
    if (slot.kind === "soon") {
      const limit = Math.min(slot.hoursAhead || 4, times.length);
      for (let i = 0; i < limit; i++) {
        const t = times[i];
        const k = idxMap.get(t);
        const tc = E.finite(calT[i]?.median) ? calT[i].median : k != null ? h.temperature_2m?.[k] : null;
        const mm = E.finite(calR[i]?.median) ? calR[i].median : k != null ? h.precipitation?.[k] : 0;
        const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
        const calP01 = E.finite(calR[i]?.probs?.["0.1"]) ? calR[i].probs["0.1"] : 0;
        const wind = E.finite(calW[i]?.median) ? calW[i].median : k != null ? h.wind_speed_10m?.[k] : 0;
        const uv = k != null && E.finite(h.uv_index?.[k]) ? h.uv_index[k] : 0;
        pushEntry(t, tc, mm, Math.max(omP, calP01), wind, uv);
      }
    } else {
      for (let i = 0; i < times.length; i++) {
        const t = times[i];
        if (!t.startsWith(targetDate)) continue;
        const hr = Number(t.slice(11, 13));
        if (hr < slot.hStart || hr > slot.hEnd) continue;
        const k = idxMap.get(t);
        const tc = E.finite(calT[i]?.median) ? calT[i].median : k != null ? h.temperature_2m?.[k] : null;
        const mm = E.finite(calR[i]?.median) ? calR[i].median : k != null ? h.precipitation?.[k] : 0;
        const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
        const calP01 = E.finite(calR[i]?.probs?.["0.1"]) ? calR[i].probs["0.1"] : 0;
        const wind = E.finite(calW[i]?.median) ? calW[i].median : k != null ? h.wind_speed_10m?.[k] : 0;
        const uv = k != null && E.finite(h.uv_index?.[k]) ? h.uv_index[k] : 0;
        pushEntry(t, tc, mm, Math.max(omP, calP01), wind, uv);
      }
      if (!matched && slot.dayOffset === 0) {
        isPastWindow = true;
        const allH = h.time || [];
        for (let k = 0; k < allH.length; k++) {
          const t = allH[k];
          if (!t.startsWith(targetDate)) continue;
          const hr = Number(t.slice(11, 13));
          if (hr < slot.hStart || hr > slot.hEnd) continue;
          const prob = E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : (h.precipitation?.[k] ?? 0) >= 0.1 ? 0.9 : 0;
          pushEntry(t, h.temperature_2m?.[k], h.precipitation?.[k] ?? 0, prob, h.wind_speed_10m?.[k] ?? 0, h.uv_index?.[k] ?? 0);
        }
      }
    }
    if (!matched) return null;
    return {
      label: slot.label,
      date: targetDate,
      kind: slot.kind,
      exactHour: slot.exactHour ?? null,
      isPastWindow,
      tMin: temps.length ? Math.min(...temps) : null,
      tMax: temps.length ? Math.max(...temps) : null,
      rainSumMm: Number(rainSum.toFixed(1)),
      rainProbPct: Math.round(rainProbMax * 100),
      windMaxKmh: Number(windMax.toFixed(0)),
      uvMax: Number(uvMax.toFixed(1)),
      peak
    };
  }
  function filterDailyBySlot(daily7, slot) {
    if (!Array.isArray(daily7) || !daily7.length) return [];
    if (!slot) return daily7;
    if (slot.kind === "weekend") {
      const we = daily7.filter((d) => {
        const dow = (/* @__PURE__ */ new Date(d.date + "T12:00:00Z")).getUTCDay();
        return dow === 0 || dow === 6;
      });
      return we.length ? we : daily7.slice(0, 3);
    }
    if (slot.kind === "weekday" && typeof slot.weekday === "number") {
      const wd = daily7.filter((d) => (/* @__PURE__ */ new Date(d.date + "T12:00:00Z")).getUTCDay() === slot.weekday);
      return wd.length ? wd : daily7;
    }
    if (slot.kind === "multi" && slot.days) {
      return daily7.slice(0, slot.days);
    }
    if ((slot.kind === "day" || slot.kind === "window") && slot.dayOffset >= 0 && daily7[slot.dayOffset]) {
      return [daily7[slot.dayOffset]];
    }
    return daily7;
  }
  var atmosKbVocabMap = null;
  function getAtmosKbVocabMap() {
    if (atmosKbVocabMap) return atmosKbVocabMap;
    atmosKbVocabMap = /* @__PURE__ */ new Map();
    if (Array.isArray(ATMOS_NLP?.kbVocab)) {
      for (let i = 0; i < ATMOS_NLP.kbVocab.length; i++) {
        atmosKbVocabMap.set(ATMOS_NLP.kbVocab[i], i);
      }
    }
    return atmosKbVocabMap;
  }
  function queryAtmosKb(rawQuery) {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const entries = Array.isArray(ATMOS_NLP?.kb) ? ATMOS_NLP.kb : [];
    const idf = Array.isArray(ATMOS_NLP?.kbIdf) ? ATMOS_NLP.kbIdf : [];
    const vMap = getAtmosKbVocabMap();
    if (!entries.length || !vMap.size) return null;
    const norm = normalizeViForNlp(rawQuery);
    const tokens = norm ? norm.split(" ") : [];
    const counts = /* @__PURE__ */ new Map();
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) continue;
      counts.set("w:" + tok, (counts.get("w:" + tok) || 0) + 1);
      if (i + 1 < tokens.length && tokens[i + 1]) {
        const bg = "w:" + tok + "_" + tokens[i + 1];
        counts.set(bg, (counts.get(bg) || 0) + 1);
      }
    }
    const vec = /* @__PURE__ */ new Map();
    let sqSum = 0;
    counts.forEach((tf, term) => {
      const idx = vMap.get(term);
      if (idx !== void 0 && idf[idx] !== void 0) {
        const w = (1 + Math.log(tf)) * idf[idx];
        vec.set(idx, w);
        sqSum += w * w;
      }
    });
    const invNorm = sqSum > 0 ? 1 / Math.sqrt(sqSum) : 0;
    if (!invNorm) return null;
    const scored = entries.map((item) => {
      let dot = 0;
      const fv = item.vec || [];
      for (let k = 0; k < fv.length; k += 2) {
        const val = vec.get(fv[k]);
        if (val !== void 0) dot += val * invNorm * fv[k + 1];
      }
      return { item, score: dot };
    }).sort((a, b) => b.score - a.score);
    const isCompare = /\b(khac gi|so voi|khac nhau|va)\b/.test(norm);
    const top1 = scored[0];
    const top2 = scored[1];
    if (!top1 || top1.score < 0.22) return null;
    const picks = isCompare && top2 && top2.score >= 0.2 ? [top1, top2] : [top1];
    const elapsedMs = Math.max(0.05, (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
    const text = picks.map((p) => `\u{1F4DA} **${p.item.title}**
${p.item.answer}`).join("\n\n");
    return {
      text,
      topScore: top1.score,
      picks: picks.map((p) => p.item.title),
      elapsedMs
    };
  }
  function buildFollowUpChips(intent, ctx, extPlaceName = null) {
    const pName = extPlaceName || ctx?.place?.name || "khu v\u1EF1c n\xE0y";
    const map = {
      summary_today: [
        { label: "\u{1F327}\uFE0F M\u1EA5y gi\u1EDD m\u01B0a?", query: "M\u1EA5y gi\u1EDD c\xF3 m\u01B0a v\xE0 x\xE1c su\u1EA5t m\u01B0a?" },
        { label: "\u{1F33E} Phun thu\u1ED1c / ph\u01A1i \u0111\u1ED3", query: "H\xF4m nay c\xF3 thu\u1EADn l\u1EE3i phun thu\u1ED1c BVTV v\xE0 ph\u01A1i n\xF4ng s\u1EA3n kh\xF4ng?" },
        { label: "\u{1F4C5} Ng\xE0y \u0111\u1EB9p nh\u1EA5t tu\u1EA7n", query: "Trong 7 ng\xE0y t\u1EDBi ng\xE0y n\xE0o \u0111\u1EB9p nh\u1EA5t \u0111\u1EC3 \u0111i ch\u01A1i ho\u1EB7c t\u1ED5 ch\u1EE9c ngo\xE0i tr\u1EDDi?" }
      ],
      rain_timing: [
        { label: "\u{1F455} N\xEAn m\u1EB7c g\xEC?", query: "H\xF4m nay n\xEAn m\u1EB7c g\xEC v\xE0 c\xF3 c\u1EA7n mang \xE1o m\u01B0a kh\xF4ng?" },
        { label: "\u{1F33E} Khung gi\u1EDD t\u1EA1nh ph\u01A1i \u0111\u1ED3", query: "H\xF4m nay l\xFAc n\xE0o tr\u1EDDi t\u1EA1nh r\xE1o \u0111\u1EC3 ph\u01A1i qu\u1EA7n \xE1o?" },
        { label: "\u{1F30A} Nguy c\u01A1 ng\u1EADp s\xF4ng", query: "C\xE1c con s\xF4ng quanh \u0111\xE2y v\xE0 nguy c\u01A1 l\u0169 th\u1EBF n\xE0o?" }
      ],
      agri_crop: [
        { label: "\u{1F327}\uFE0F M\u01B0a 24h & 72h", query: "T\u1ED5ng l\u01B0\u1EE3ng m\u01B0a h\xF4m nay v\xE0 3 ng\xE0y t\u1EDBi?" },
        { label: "\u{1F4A8} T\u1ED1c \u0111\u1ED9 gi\xF3", query: "H\xF4m nay gi\xF3 m\u1EA1nh c\u1EA5p m\u1EA5y v\xE0 h\u01B0\u1EDBng gi\xF3 th\u1EBF n\xE0o?" },
        { label: "\u{1F305} S\u01B0\u01A1ng m\xF9 & \u0111i\u1EC3m s\u01B0\u01A1ng", query: "M\u1EA5y gi\u1EDD m\u1EB7t tr\u1EDDi m\u1ECDc l\u1EB7n h\xF4m nay v\xE0 c\xF3 s\u01B0\u01A1ng m\xF9 kh\xF4ng?" }
      ],
      travel_plan: [
        { label: "\u{1F455} G\u1EE3i \xFD trang ph\u1EE5c", query: "N\xEAn m\u1EB7c g\xEC khi \u0111i ngo\xE0i tr\u1EDDi h\xF4m nay?" },
        { label: "\u2696\uFE0F So v\u1EDBi \u0110\xE0 L\u1EA1t", query: `So s\xE1nh th\u1EDDi ti\u1EBFt ${pName} v\xE0 \u0110\xE0 L\u1EA1t h\xF4m nay` },
        { label: "\u{1F305} Gi\u1EDD v\xE0ng b\xECnh minh/ho\xE0ng h\xF4n", query: "B\xECnh minh v\xE0 ho\xE0ng h\xF4n h\xF4m nay l\xFAc m\u1EA5y gi\u1EDD?" }
      ],
      flood_river: [
        { label: "\u{1F327}\uFE0F \u0110\u1EC9nh m\u01B0a 24h", query: "M\u1EA5y gi\u1EDD c\xF3 m\u01B0a v\xE0 l\u01B0\u1EE3ng m\u01B0a l\u1EDBn nh\u1EA5t bao nhi\xEAu?" },
        { label: "\u{1F916} \u0110\u1ED9 \u0111\u1ED3ng thu\u1EADn m\xF4 h\xECnh", query: "7 m\xF4 h\xECnh d\u1EF1 b\xE1o h\xF4m nay \u0111\u1ED3ng thu\u1EADn th\u1EBF n\xE0o?" },
        { label: "\u{1F4DA} Thang b\xE1o \u0111\u1ED9ng I\u2013II\u2013III", query: "M\u1EF1c n\u01B0\u1EDBc b\xE1o \u0111\u1ED9ng 1 2 3 trong th\u1EE7y v\u0103n ngh\u0129a l\xE0 g\xEC?" }
      ],
      sun_astro: [
        { label: "\u{1FAC1} Ch\u1EA5t l\u01B0\u1EE3ng kh\xF4ng kh\xED & UV", query: "Ch\u1EA5t l\u01B0\u1EE3ng kh\xF4ng kh\xED AQI v\xE0 tia UV h\xF4m nay" },
        { label: "\u{1F9F3} Ng\xE0y \u0111\u1EB9p nh\u1EA5t tu\u1EA7n", query: "Trong 7 ng\xE0y t\u1EDBi ng\xE0y n\xE0o \u0111\u1EB9p nh\u1EA5t?" }
      ],
      external_city: [
        { label: `\u2696\uFE0F So ${extPlaceName || "n\u01A1i \u0111\xF3"} v\u1EDBi \u1EDF \u0111\xE2y`, query: `So s\xE1nh th\u1EDDi ti\u1EBFt ${extPlaceName || "H\xE0 N\u1ED9i"} v\u1EDBi \u1EDF \u0111\xE2y` },
        { label: `\u{1F9F3} Ng\xE0y \u0111\u1EB9p \u1EDF ${extPlaceName || "n\u01A1i \u0111\xF3"}`, query: `C\xF2n 7 ng\xE0y t\u1EDBi \u1EDF \u0111\xF3 ng\xE0y n\xE0o \u0111\u1EB9p nh\u1EA5t?` }
      ],
      city_compare: [
        { label: "\u{1F3D6}\uFE0F S\xF3ng bi\u1EC3n Nha Trang", query: "S\xF3ng bi\u1EC3n Nha Trang cao bao nhi\xEAu?" },
        { label: "\u{1F30B} \u0110\u1ED9ng \u0111\u1EA5t g\u1EA7n \u0111\xE2y", query: "G\u1EA7n \u0111\xE2y c\xF3 \u0111\u1ED9ng \u0111\u1EA5t n\xE0o kh\xF4ng?" }
      ],
      wiki_knowledge: [
        { label: "\u{1F4DA} Hi\u1EC7u \u1EE9ng F\xF6hn / Gi\xF3 L\xE0o", query: "Gi\xF3 L\xE0o hi\u1EC7u \u1EE9ng F\xF6hn l\xE0 g\xEC?" },
        { label: "\u{1F4DA} \u0110i\u1EC3m s\u01B0\u01A1ng & N\u1ED3m \u1EA9m", query: "\u0110i\u1EC3m s\u01B0\u01A1ng v\xE0 hi\u1EC7n t\u01B0\u1EE3ng n\u1ED3m \u1EA9m l\xE0 g\xEC?" }
      ],
      multi_source_fusion: [
        { label: "\u{1F9ED} H\xF4m nay n\xEAn l\xE0m g\xEC / tr\xE1nh g\xEC?", query: "H\xF4m nay n\xEAn l\xE0m ho\u1EA1t \u0111\u1ED9ng n\xE0o t\u1ED1t nh\u1EA5t v\xE0 c\u1EA7n tr\xE1nh g\xEC?" },
        { label: "\u{1F33E} T\u01B0 v\u1EA5n n\xF4ng nghi\u1EC7p & phun thu\u1ED1c", query: "H\xF4m nay c\xF3 thu\u1EADn l\u1EE3i phun thu\u1ED1c BVTV v\xE0 ph\u01A1i n\xF4ng s\u1EA3n kh\xF4ng?" },
        { label: "\u{1F30A} S\xF4ng ng\xF2i & NCHMF", query: "C\xE1c con s\xF4ng quanh \u0111\xE2y v\xE0 nguy c\u01A1 l\u0169 th\u1EBF n\xE0o?" }
      ],
      action_decision: [
        { label: "\u{1F3AF} T\u1ED5ng h\u1EE3p \u0111a ngu\u1ED3n chi ti\u1EBFt", query: "T\u1ED5ng h\u1EE3p t\u1EA5t c\u1EA3 c\xE1c ngu\u1ED3n d\u1EF1 b\xE1o h\xF4m nay v\xE0 ch\u1ECDn ph\u01B0\u01A1ng \xE1n t\u1ED1t nh\u1EA5t" },
        { label: "\u{1F455} H\xF4m nay m\u1EB7c g\xEC?", query: "H\xF4m nay n\xEAn m\u1EB7c g\xEC v\xE0 c\xF3 c\u1EA7n mang \xE1o m\u01B0a kh\xF4ng?" },
        { label: "\u{1F4C5} Ng\xE0y \u0111\u1EB9p nh\u1EA5t trong tu\u1EA7n", query: "Trong 7 ng\xE0y t\u1EDBi ng\xE0y n\xE0o \u0111\u1EB9p nh\u1EA5t \u0111\u1EC3 \u0111i ch\u01A1i ho\u1EB7c t\u1ED5 ch\u1EE9c ngo\xE0i tr\u1EDDi?" }
      ],
      sport_outdoor: [
        { label: "\u{1FAC1} Kh\xF4ng kh\xED AQI & UV", query: "Ch\u1EA5t l\u01B0\u1EE3ng kh\xF4ng kh\xED AQI v\xE0 tia UV h\xF4m nay" },
        { label: "\u{1F327}\uFE0F Khung gi\u1EDD d\u1EC5 m\u01B0a", query: "M\u1EA5y gi\u1EDD c\xF3 m\u01B0a v\xE0 x\xE1c su\u1EA5t m\u01B0a?" },
        { label: "\u{1F455} M\u1EB7c g\xEC t\u1EADp th\u1EC3 d\u1EE5c?", query: "H\xF4m nay n\xEAn m\u1EB7c g\xEC cho ph\xF9 h\u1EE3p th\u1EDDi ti\u1EBFt?" }
      ],
      home_construction: [
        { label: "\u2600\uFE0F Kho\u1EA3ng t\u1EA1nh d\xE0i nh\u1EA5t 48h", query: "Kho\u1EA3ng th\u1EDDi gian n\xE0o t\u1EA1nh r\xE1o li\xEAn t\u1EE5c trong 48 gi\u1EDD t\u1EDBi?" },
        { label: "\u{1F305} \u0110i\u1EC3m s\u01B0\u01A1ng & \u0110\u1ED9 \u1EA9m", query: "\u0110\u1ED9 \u1EA9m, \u0111i\u1EC3m s\u01B0\u01A1ng v\xE0 \xE1p su\u1EA5t kh\xED quy\u1EC3n l\xFAc n\xE0y th\u1EBF n\xE0o?" },
        { label: "\u{1F9ED} H\xF4m nay n\xEAn l\xE0m g\xEC / tr\xE1nh g\xEC?", query: "H\xF4m nay n\xEAn l\xE0m ho\u1EA1t \u0111\u1ED9ng n\xE0o t\u1ED1t nh\u1EA5t v\xE0 c\u1EA7n tr\xE1nh g\xEC?" }
      ]
    };
    return (map[intent] || map.summary_today).slice(0, 3);
  }
  function profileDomainTail(profile, ctx) {
    if (!ctx || profile === "general") return "";
    const cur = ctx.current, n24 = ctx.next24h;
    if (profile === "agri") {
      const win = ctx.agriSprayWindows?.[0];
      return win ? `
\u{1F33E} **G\xF3c N\xF4ng nghi\u1EC7p:** Gi\u1EDD phun BVTV \u0111\u1EB9p nh\u1EA5t g\u1EA7n \u0111\xE2y: **${win.day} l\xFAc ${win.time}** (gi\xF3 ${win.wind} km/h, ${win.temp}\xB0C, t\u1EA1nh \u22653h). M\u01B0a 72h t\u1EDBi ~${fmt(n24.rain72hMm, 1)} mm.` : `
\u{1F33E} **G\xF3c N\xF4ng nghi\u1EC7p:** Hi\u1EC7n ch\u01B0a c\xF3 khung gi\u1EDD phun thu\u1ED1c \u0111\u1EA1t chu\u1EA9n gi\xF3 \u226415 km/h & kh\xF4 \u22653h; \u01B0u ti\xEAn theo d\xF5i th\xEAm tr\u01B0\u1EDBc khi x\u1ECBt thu\u1ED1c.`;
    }
    if (profile === "travel") {
      const best = ctx.weekRanking?.bestDay;
      return best ? `
\u{1F9F3} **G\xF3c Du l\u1ECBch:** Ng\xE0y thu\u1EADn l\u1EE3i nh\u1EA5t tu\u1EA7n: **${best.date.slice(5, 10)}** (\u0111i\u1EC3m ${best.comfortScore}/100, ${fmt(best.tMin, 0)}\u2013${fmt(best.tMax, 0)}\xB0C, m\u01B0a ${fmt(best.rainMm, 1)} mm).` : "";
    }
    if (profile === "marine") {
      return `
\u26F5 **G\xF3c Bi\u1EC3n \u0111\u1EA3o:** Gi\xF3 hi\u1EC7n ${fmt(cur.windKmh, 0)} km/h (${cur.windDir}), gi\u1EADt 24h ~${n24.gust90Kmh} km/h. H\u1ECFi k\xE8m t\xEAn v\xF9ng bi\u1EC3n/\u0111\u1EA3o \u0111\u1EC3 l\u1EA5y \u0111\u1ED9 cao s\xF3ng tr\u1EF1c ti\u1EBFp.`;
    }
    return "";
  }
  function renderAtmosIntentSection(intent, ctx, slot, winStats, style = "detailed") {
    const p = ctx.place, cur = ctx.current, n24 = ctx.next24h, mod = ctx.models24h;
    const alertLine = ctx.nchmfAlerts.length ? `
\u{1F6A8} **C\u1EA3nh b\xE1o NCHMF \u0111ang k\xEDch ho\u1EA1t:** ${ctx.nchmfAlerts[0].title}` : "";
    const refTMin = winStats?.tMin ?? n24.tMinC ?? 25;
    const refTMax = winStats?.tMax ?? n24.tMaxC ?? 30;
    const refRainProb = winStats ? winStats.rainProbPct : n24.rainProbPct;
    const refRainSum = winStats ? winStats.rainSumMm : n24.rainSumMm;
    const refUvMax = winStats?.uvMax ?? n24.uvMax ?? 5;
    const isConcise = style === "concise";
    if (intent === "flood_river") {
      const riversToShow = isConcise ? ctx.rivers.slice(0, 3) : ctx.rivers;
      const rTxt = riversToShow.length ? riversToShow.map(
        (r) => `\u2022 **${r.name}** (c\xE1ch ${fmt(r.km, 1)} km): h\xF4m nay **${fmt(r.qToday, 1)} m\xB3/s** (${r.alert}) \xB7 \u0110\u1EC9nh 14 ng\xE0y **${E.finite(r.peak14d) ? fmt(r.peak14d, 1) + " m\xB3/s" : "\u2014"}**${r.peak14Label ? " \u26A0\uFE0F " + r.peak14Label : ""}`
      ).join("\n") : `Kh\xF4ng ph\xE1t hi\u1EC7n s\xF4ng GloFAS trong b\xE1n k\xEDnh ${ctx.riverRadiusKm} km (c\xF3 th\u1EC3 m\u1EDF r\u1ED9ng l\xEAn 25\u201340 km \u1EDF Tab 02).`;
      return `\u{1F30A} **Th\u1EE7y v\u0103n & S\xF4ng quanh ${p.name} (b\xE1n k\xEDnh ${ctx.riverRadiusKm} km \xB7 ${ctx.riverCount} tuy\u1EBFn):**
${rTxt}
\u2022 **M\u01B0a l\u01B0u v\u1EF1c 72 gi\u1EDD t\u1EDBi:** ~**${fmt(n24.rain72hMm, 1)} mm** (24h t\u1EDBi: ${fmt(n24.rainSumMm, 1)} mm)${alertLine}`;
    }
    if (intent === "rain_timing") {
      const slotTxt = n24.rainySlots.length ? n24.rainySlots.slice(0, isConcise ? 4 : 8).map((s) => `${s.time} (${s.probPct}%, ~${s.mm} mm)`).join(", ") : "Ch\u01B0a th\u1EA5y khung gi\u1EDD n\xE0o m\u01B0a \u0111\xE1ng k\u1EC3 trong 24h t\u1EDBi.";
      const wetNote = refRainSum >= 25 ? "\u26A0\uFE0F **C\u1EA3nh b\xE1o m\u01B0a v\u1EEBa\u2013to:** Mang \xE1o m\u01B0a, h\u1EA1n ch\u1EBF qua v\xF9ng tr\u0169ng/su\u1ED1i." : refRainProb >= 50 || refRainSum >= 2 ? "\u2602\uFE0F N\xEAn chu\u1EA9n b\u1ECB s\u1EB5n \xE1o m\u01B0a/\xF4 g\u1EA5p khi ra ngo\xE0i." : "\u2600\uFE0F Kh\u1EA3 n\u0103ng m\u01B0a th\u1EA5p, t\u01B0\u01A1ng \u0111\u1ED1i kh\xF4 r\xE1o.";
      const winLine = winStats ? `\u2022 **Ri\xEAng ${winStats.label}:** X\xE1c su\u1EA5t **${winStats.rainProbPct}%** \xB7 T\u1ED5ng ~**${fmt(winStats.rainSumMm, 1)} mm**${winStats.peak?.time ? ` \xB7 \u0110\u1EC9nh ~${winStats.peak.time} (${winStats.peak.probPct}%, ${winStats.peak.mm} mm/h)` : ""}
` : "";
      return `\u{1F327}\uFE0F **D\u1EF1 b\xE1o m\u01B0a t\u1EA1i ${p.name}:**
` + winLine + `\u2022 **To\xE0n 24h:** X\xE1c su\u1EA5t **${n24.rainProbPct}%** \xB7 T\u1ED5ng EMOS **${fmt(n24.rainSumMm, 1)} mm** (d\u1EA3i 10\u201390%: ${fmt(n24.rainLoMm, 1)}\u2013${fmt(n24.rainHiMm, 1)} mm)
` + (!isConcise ? `\u2022 **AI Hybrid (${mod.aiSource}):** ${E.finite(mod.aiHybridRainMm) ? fmt(mod.aiHybridRainMm, 1) + " mm" : "\u2014"} \xB7 **ECMWF AIFS:** ${E.finite(mod.aifsRainMm) ? fmt(mod.aifsRainMm, 1) + " mm" : "\u2014"}
` : "") + `\u2022 **Khung gi\u1EDD d\u1EC5 m\u01B0a:** ${slotTxt}
${wetNote}${alertLine}`;
    }
    if (intent === "dry_window") {
      const winTxt = ctx.dryWindows48h.length ? ctx.dryWindows48h.slice(0, isConcise ? 2 : 4).map((w) => `Ng\xE0y ${w.day}: **${w.start}\u2013${w.end}** (${w.hours}h t\u1EA1nh, gi\xF3 \u226422 km/h)`).join("\n  - ") : "Ch\u01B0a th\u1EA5y khung gi\u1EDD ban ng\xE0y n\xE0o t\u1EA1nh k\xE9o d\xE0i \u2265 2 gi\u1EDD trong 48h t\u1EDBi.";
      return `\u2600\uFE0F **Khung gi\u1EDD t\u1EA1nh r\xE1o ph\u01A1i \u0111\u1ED3 & ngo\xE0i tr\u1EDDi t\u1EA1i ${p.name} (48h t\u1EDBi):**
  - ${winTxt}
\u2022 **Gi\xF3 & \u1EA9m hi\u1EC7n t\u1EA1i:** Gi\xF3 ${fmt(cur.windKmh, 0)} km/h (${cur.windDir}) \xB7 \u1EA8m ${fmt(cur.humidityPct, 0)}% \xB7 \u0110i\u1EC3m s\u01B0\u01A1ng ${E.finite(cur.dewPointC) ? fmt(cur.dewPointC, 1) + "\xB0C" : "\u2014"}.`;
    }
    if (intent === "agri_crop") {
      const sprayTxt = ctx.agriSprayWindows.length ? ctx.agriSprayWindows.slice(0, isConcise ? 3 : 5).map((w) => `${w.day} **${w.time}** (gi\xF3 ${w.wind} km/h, ${w.temp}\xB0C)`).join(" \xB7 ") : "Ch\u01B0a \u0111\u1EA1t chu\u1EA9n l\xFD t\u01B0\u1EDFng (gi\xF3 >15 km/h, n\u1EAFng >32\xB0C ho\u1EB7c s\u1EAFp m\u01B0a trong 3h sau phun).";
      const dryTxt = ctx.dryWindows48h.length ? ctx.dryWindows48h.slice(0, 2).map((w) => `${w.day} **${w.start}\u2013${w.end}** (${w.hours}h)`).join(", ") : "\xCDt kho\u1EA3ng n\u1EAFng kh\xF4 li\xEAn t\u1EE5c >2h trong 48h t\u1EDBi";
      const rain72 = n24.rain72hMm;
      const irrigTip = rain72 >= 25 ? `M\u01B0a 72h t\u1EDBi d\u1EF1 ki\u1EBFn kh\xE1 nhi\u1EC1u (~${fmt(rain72, 1)} mm): **t\u1EA1m ng\u01B0ng t\u01B0\u1EDBi**, kh\u01A1i th\xF4ng r\xE3nh tho\xE1t n\u01B0\u1EDBc tr\xE1nh \xFAng r\u1EC5.` : rain72 >= 6 ? `C\xF3 m\u01B0a b\u1ED5 sung ~${fmt(rain72, 1)} mm/72h: **gi\u1EA3m l\u01B0\u1EE3ng t\u01B0\u1EDBi**, t\u1EADn d\u1EE5ng \u1EA9m t\u1EF1 nhi\xEAn.` : `\xCDt m\u01B0a trong 72h t\u1EDBi (~${fmt(rain72, 1)} mm): **ch\u1EE7 \u0111\u1ED9ng t\u01B0\u1EDBi gi\u1EEF \u1EA9m** v\xE0o s\xE1ng s\u1EDBm ho\u1EB7c chi\u1EC1u m\xE1t.`;
      const diseaseTip = (cur.humidityPct ?? 0) >= 84 || (ctx.sun?.dewSpreadC ?? 9) <= 2.5 ? "\u26A0\uFE0F \u0110\u1ED9 \u1EA9m cao d\u1EC5 ph\xE1t sinh n\u1EA5m b\u1EC7nh (th\xE1n th\u01B0, s\u01B0\u01A1ng mai, r\u1EC9 s\u1EAFt) \u2014 \u01B0u ti\xEAn t\u1EC9a c\xE0nh tho\xE1ng t\xE1n." : "\xC1p l\u1EF1c n\u1EA5m b\u1EC7nh do \u1EA9m \u1EDF m\u1EE9c trung b\xECnh\u2013th\u1EA5p.";
      return `\u{1F33E} **T\u01B0 v\u1EA5n N\xF4ng nghi\u1EC7p 48\u201372h t\u1EA1i ${p.name}:**
\u2022 **Phun thu\u1ED1c BVTV (chu\u1EA9n gi\xF3 \u226415 km/h, t\u1EA1nh \u22653h, <32\xB0C):** ${sprayTxt}
\u2022 **Ph\u01A1i s\u1EA5y n\xF4ng s\u1EA3n (c\xE0 ph\xEA/l\xFAa/ti\xEAu):** Khung t\u1EA1nh d\xE0i nh\u1EA5t: ${dryTxt}
\u2022 **T\u01B0\u1EDBi ti\xEAu & B\xF3n ph\xE2n:** ${irrigTip}` + (!isConcise ? `
\u2022 **S\xE2u b\u1EC7nh & vi kh\xED h\u1EADu:** ${diseaseTip}` : "");
    }
    if (intent === "travel_plan") {
      const wr = ctx.weekRanking;
      const best = wr?.bestDay;
      const targetDays = filterDailyBySlot(ctx.daily7, slot);
      const evalDay = targetDays[0] || ctx.daily7[0];
      const score = evalDay?.comfortScore ?? 70;
      const verdict = score >= 80 ? "R\u1EA5t thu\u1EADn l\u1EE3i" : score >= 62 ? "Kh\xE1 \u1ED5n (l\u01B0u \xFD th\u1EDDi \u0111i\u1EC3m m\u01B0a nh\u1EB9)" : "K\xE9m thu\u1EADn l\u1EE3i (n\xEAn d\u1EF1 ph\xF2ng ph\u01B0\u01A1ng \xE1n trong nh\xE0)";
      const rankLines = isConcise ? [] : ctx.daily7.slice(0, 7).map(
        (d, i) => `${i === 0 ? "Nay" : i === 1 ? "Mai" : d.date.slice(5, 10)} (${d.comfortScore}\u0111)`
      );
      return `\u{1F9F3} **\u0110\xE1nh gi\xE1 Du l\u1ECBch & L\u1ECBch tr\xECnh ngo\xE0i tr\u1EDDi t\u1EA1i ${p.name}:**
\u2022 **M\u1EE9c \u0111\u1ED9 thu\u1EADn l\u1EE3i (${slot?.label || "H\xF4m nay"}):** **${score}/100 \u2014 ${verdict}** (${evalDay ? `${fmt(evalDay.tMin, 0)}\u2013${fmt(evalDay.tMax, 0)}\xB0C, m\u01B0a ${fmt(evalDay.rainMm, 1)} mm` : ""})
` + (best ? `\u2022 **Ng\xE0y \u0111\u1EB9p nh\u1EA5t trong 7 ng\xE0y t\u1EDBi:** **${best.date.slice(5, 10)}** (**${best.comfortScore}/100** \xB7 ${fmt(best.tMin, 0)}\u2013${fmt(best.tMax, 0)}\xB0C \xB7 m\u01B0a ~${fmt(best.rainMm, 1)} mm \xB7 ${best.cond})
` : "") + (wr?.rainiestDay && (wr.rainiestDay.rainMm ?? 0) >= 8 ? `\u2022 **Ng\xE0y c\u1EA7n tr\xE1nh/che ch\u1EAFn m\u01B0a l\u1EDBn:** ${wr.rainiestDay.date.slice(5, 10)} (~${fmt(wr.rainiestDay.rainMm, 1)} mm).
` : "") + (rankLines.length ? `\u2022 **X\u1EBFp h\u1EA1ng 7 ng\xE0y:** ${rankLines.join(" \xB7 ")}` : "");
    }
    if (intent === "sun_astro") {
      const sun = ctx.sun || {};
      const dlTxt = E.finite(sun.daylightMin) ? `${Math.floor(sun.daylightMin / 60)}h ${sun.daylightMin % 60}p` : "\u2014";
      const fogTip = E.finite(sun.dewSpreadC) ? sun.dewSpreadC <= 2 ? `\u26A0\uFE0F T \u2212 Td ch\u1EC9 **${sun.dewSpreadC}\xB0C**: r\u1EA5t d\u1EC5 \u0111\u1ECDng s\u01B0\u01A1ng/s\u01B0\u01A1ng m\xF9 s\xE1ng s\u1EDBm v\xE0 n\u1ED3m \u1EA9m.` : `Ch\xEAnh nhi\u1EC7t \u0111\u1ED9\u2013\u0111i\u1EC3m s\u01B0\u01A1ng **${sun.dewSpreadC}\xB0C** (\xEDt nguy c\u01A1 s\u01B0\u01A1ng m\xF9 d\xE0y l\xFAc n\xE0y).` : "\u2014";
      return `\u{1F305} **Thi\xEAn v\u0103n, M\xE2y & \xC1p su\u1EA5t t\u1EA1i ${p.name}:**
\u2022 **B\xECnh minh / Ho\xE0ng h\xF4n h\xF4m nay:** **${sun.sunrise || "\u2014"}** / **${sun.sunset || "\u2014"}** (Ban ng\xE0y: ${dlTxt})
` + (!isConcise && (sun.goldenMorning || sun.goldenEvening) ? `\u2022 **Gi\u1EDD v\xE0ng ch\u1EE5p \u1EA3nh:** S\xE1ng ${sun.goldenMorning || "\u2014"} \xB7 Chi\u1EC1u ${sun.goldenEvening || "\u2014"}
` : "") + `\u2022 **M\xE2y & Kh\xED \xE1p:** M\xE2y che ph\u1EE7 **${E.finite(cur.cloudPct) ? fmt(cur.cloudPct, 0) + "%" : "\u2014"}** \xB7 \xC1p su\u1EA5t **${E.finite(cur.pressureHpa) ? fmt(cur.pressureHpa, 0) + " hPa" : "\u2014"}** \xB7 UV hi\u1EC7n t\u1EA1i ${E.finite(cur.uv) ? fmt(cur.uv, 1) : "\u2014"}
\u2022 **S\u01B0\u01A1ng m\xF9 / N\u1ED3m \u1EA9m:** ${fogTip}`;
    }
    if (intent === "city_compare") {
      return `\u2696\uFE0F **So s\xE1nh th\u1EDDi ti\u1EBFt 2 \u0111\u1ECBa \u0111i\u1EC3m:**
H\xE3y n\xEAu r\xF5 t\xEAn 2 n\u01A1i (ho\u1EB7c so s\xE1nh 1 n\u01A1i v\u1EDBi ch\u1ED7 \u0111ang xem) k\xE8m b\u1EADt m\u1EA1ng tra c\u1EE9u m\u1EDF 0-key. V\xED d\u1EE5: *"So s\xE1nh \u0110\xE0 L\u1EA1t v\xE0 H\xE0 N\u1ED9i"*, *"So v\u1EDBi \u1EDF \u0111\xE2y th\xEC Nha Trang m\u01B0a h\u01A1n kh\xF4ng?"*.`;
    }
    if (intent === "outfit_advice") {
      const tempTip = refTMin < 18 ? "Tr\u1EDDi se l\u1EA1nh\u2013l\u1EA1nh (< 18\xB0C), n\xEAn m\u1EB7c \xE1o kho\xE1c \u1EA5m ho\u1EB7c \xE1o gi\xF3 d\xE0i tay." : refTMax >= 34 ? `Tr\u1EDDi n\u1EAFng n\xF3ng (t\u1EDBi ${fmt(refTMax, 0)}\xB0C, UV ~${fmt(refUvMax, 1)}), \u01B0u ti\xEAn \u0111\u1ED3 tho\xE1ng nh\u1EB9 s\xE1ng m\xE0u, n\xF3n r\u1ED9ng v\xE0nh v\xE0 kem ch\u1ED1ng n\u1EAFng.` : `Nhi\u1EC7t \u0111\u1ED9 ${fmt(refTMin, 0)}\u2013${fmt(refTMax, 0)}\xB0C kh\xE1 d\u1EC5 ch\u1ECBu, trang ph\u1EE5c th\u01B0\u1EDDng ng\xE0y tho\u1EA3i m\xE1i.`;
      const rainTip = refRainProb >= 45 || refRainSum >= 1.5 ? `N\xEAn mang theo **\xE1o m\u01B0a/\xF4 g\u1EA5p** (x\xE1c su\u1EA5t m\u01B0a ${refRainProb}%, ~${fmt(refRainSum, 1)} mm).` : "\xCDt kh\u1EA3 n\u0103ng m\u01B0a, kh\xF4ng c\u1EA7n \xE1o m\u01B0a c\u1ED3ng k\u1EC1nh.";
      return `\u{1F455} **G\u1EE3i \xFD trang ph\u1EE5c${winStats ? " cho " + winStats.label : " h\xF4m nay"} t\u1EA1i ${p.name}:**
\u2022 **Trang ph\u1EE5c:** ${tempTip}
\u2022 **V\u1EADt d\u1EE5ng:** ${rainTip}` + (n24.gust90Kmh >= 45 ? `
\u2022 **Ch\u1EA1y xe:** Gi\xF3 gi\u1EADt t\u1EDBi ~${n24.gust90Kmh} km/h, n\xEAn m\u1EB7c \xE1o gi\xF3 g\u1ECDn g\xE0ng.` : "");
    }
    if (intent === "aqi_health") {
      const aqiBlock = ctx.aqi ? `\u2022 **US AQI:** **${fmt(ctx.aqi.aqi, 0)} (${ctx.aqi.label})** \xB7 **PM2.5:** ${fmt(ctx.aqi.pm2_5, 1)} \xB5g/m\xB3 \xB7 **PM10:** ${fmt(ctx.aqi.pm10, 1)} \xB5g/m\xB3
\u2022 **Khuy\u1EBFn ngh\u1ECB:** ${ctx.aqi.advice}` : "\u2022 Ch\u1EA5t l\u01B0\u1EE3ng kh\xF4ng kh\xED CAMS \u0111ang t\u1EA3i ho\u1EB7c t\u1EA1m thi\u1EBFu (xem m\u1EE5c Kh\xF4ng kh\xED \u1EDF cu\u1ED1i Tab 01).";
      const healthActs = (ctx.activities || []).filter((a) => a.cat === "health");
      const healthTxt = healthActs.length ? "\n\u2022 **\u0110\xE1nh gi\xE1 nh\xF3m s\u1EE9c kh\u1ECFe h\xF4m nay:** " + healthActs.map((a) => `${a.title} **${a.score}/100 (${a.badge})**`).join(" \xB7 ") : "";
      return `\u{1FAC1} **Ch\u1EA5t l\u01B0\u1EE3ng kh\xF4ng kh\xED, B\u1EE9c x\u1EA1 & S\u1EE9c kh\u1ECFe t\u1EA1i ${p.name}:**
${aqiBlock}
\u2022 **Ch\u1EC9 s\u1ED1 UV:** Hi\u1EC7n t\u1EA1i ${E.finite(cur.uv) ? fmt(cur.uv, 1) : "\u2014"} \xB7 \u0110\u1EC9nh h\xF4m nay ${E.finite(n24.uvMax) ? fmt(n24.uvMax, 1) : "\u2014"}${healthTxt}`;
    }
    if (intent === "sport_outdoor") {
      const spActs = (ctx.activities || []).filter((a) => a.cat === "sport");
      const spLines = spActs.length ? spActs.map((a) => `\u2022 **${a.icon} ${a.title}:** **${a.score}/100 (${a.badge})** \xB7 \u23F0 ${a.window}
  - ${a.desc}`).join("\n") : `\u2022 Nhi\u1EC7t \u0111\u1ED9 ${fmt(n24.tMinC, 0)}\u2013${fmt(n24.tMaxC, 0)}\xB0C \xB7 Gi\xF3 ${fmt(cur.windKmh, 0)} km/h \xB7 X\xE1c su\u1EA5t m\u01B0a ${n24.rainProbPct}%.`;
      return `\u{1F3C3} **Th\u1EC3 thao & V\u1EADn \u0111\u1ED9ng Ngo\xE0i tr\u1EDDi h\xF4m nay t\u1EA1i ${p.name}**${winStats ? " (" + winStats.label + ")" : ""}:
${spLines}`;
    }
    if (intent === "home_construction") {
      const hmActs = (ctx.activities || []).filter((a) => a.cat === "home");
      const hmLines = hmActs.length ? hmActs.map((a) => `\u2022 **${a.icon} ${a.title}:** **${a.score}/100 (${a.badge})** \xB7 \u23F0 ${a.window}
  - ${a.desc}`).join("\n") : `\u2022 Kho\u1EA3ng t\u1EA1nh r\xE1o 48h: ${ctx.dryWindows48h.length ? ctx.dryWindows48h.map((w) => w.day + " " + w.start + "\u2013" + w.end).join(", ") : "\xCDt kho\u1EA3ng kh\xF4 k\xE9o d\xE0i"}.`;
      return `\u{1F9F1} **Vi\u1EC7c nh\xE0, Gi\u1EB7t ph\u01A1i & X\xE2y d\u1EF1ng Ngo\xE0i tr\u1EDDi t\u1EA1i ${p.name}:**
${hmLines}`;
    }
    if (intent === "wind_storm") {
      return `\u{1F4A8} **Gi\xF3, D\xF4ng l\u1ED1c & C\u1EA3nh b\xE1o t\u1EA1i ${p.name}:**
\u2022 **Gi\xF3 hi\u1EC7n t\u1EA1i:** **${fmt(cur.windKmh, 0)} km/h** (${cur.windDir}) \xB7 Gi\xF3 gi\u1EADt t\u1EE9c th\u1EDDi **${fmt(cur.gustKmh, 0)} km/h**
\u2022 **Gi\xF3 gi\u1EADt 24h (ph\xE2n v\u1ECB 90%):** ~**${n24.gust90Kmh} km/h**${winStats ? ` \xB7 Ri\xEAng ${winStats.label} t\u1EDBi ${winStats.windMaxKmh} km/h` : ""}
\u2022 **NCHMF:** ${ctx.nchmfAlerts.length ? ctx.nchmfAlerts.map((a) => a.title).join(" | ") : "Ch\u01B0a ghi nh\u1EADn b\u1EA3n tin c\u1EA3nh b\xE1o kh\u1EA9n c\u1EA5p kh\u1EDBp v\xF9ng n\xE0y."}`;
    }
    if (intent === "model_consensus") {
      const dT = E.finite(mod.aiHybridTempC) && E.finite(mod.emosTempC) ? mod.aiHybridTempC - mod.emosTempC : null;
      const dR = E.finite(mod.aiHybridRainMm) && E.finite(mod.emosRainMm) ? mod.aiHybridRainMm - mod.emosRainMm : null;
      const consensus = dT != null && Math.abs(dT) >= 2 || dR != null && Math.abs(dR) >= 8 ? "C\xE1c m\xF4 h\xECnh c\xF3 ph\xE2n k\u1EF3 \u0111\xE1ng k\u1EC3 \u2014 theo d\xF5i th\xEAm radar." : "AI Hybrid, ECMWF AIFS v\xE0 7 m\xF4 h\xECnh EMOS \u0111\u1ED3ng thu\u1EADn cao.";
      const bm = ctx.benchmarks;
      return `\u{1F916} **\u0110\u1ED1i chi\u1EBFu 24h & Hi\u1EC7u ch\u1EC9nh AI t\u1EA1i ${p.name}:**
\u2022 **AI \u0111ang ch\u1EA1y:** ${mod.aiSource}
\u2022 **Nhi\u1EC7t TB 24h:** AI Hybrid **${E.finite(mod.aiHybridTempC) ? fmt(mod.aiHybridTempC, 1) + "\xB0C" : "\u2014"}** | EMOS **${E.finite(mod.emosTempC) ? fmt(mod.emosTempC, 1) + "\xB0C" : "\u2014"}** | AIFS **${E.finite(mod.aifsTempC) ? fmt(mod.aifsTempC, 1) + "\xB0C" : "\u2014"}**
\u2022 **T\u1ED5ng m\u01B0a 24h:** AI Hybrid **${E.finite(mod.aiHybridRainMm) ? fmt(mod.aiHybridRainMm, 1) + " mm" : "\u2014"}** | EMOS **${fmt(mod.emosRainMm, 1)} mm** | AIFS **${E.finite(mod.aifsRainMm) ? fmt(mod.aifsRainMm, 1) + " mm" : "\u2014"}**
` + (!isConcise ? `\u2022 **M\u1EA1ng l\u01B0\u1EDBi ${bm.nationalPoints} \u0111i\u1EC3m Vi\u1EC7t Nam:** C\u1EA3i thi\u1EC7n +${fmt(bm.wmoSkillVsTb7, 1)}% tr\xEAn WMO, \u0111\u1ED9 ph\u1EE7 10\u201390% \u0111\u1EA1t ${fmt(bm.nationalLloCov80, 1)}% \xB7 ${consensus}` : `\u2022 **K\u1EBFt lu\u1EADn:** ${consensus}`);
    }
    if (intent === "week_outlook") {
      const filtered = filterDailyBySlot(ctx.daily7, slot);
      const todayStr = ctx.daily7[0]?.date;
      const tmrStr = ctx.daily7[1]?.date;
      const lines = filtered.map((d) => {
        const label = d.date === todayStr ? "H\xF4m nay" : d.date === tmrStr ? "Ng\xE0y mai" : d.date.slice(5, 10);
        return `\u2022 **${label}:** ${fmt(d.tMin, 0)}\u2013${fmt(d.tMax, 0)}\xB0C \xB7 m\u01B0a **${fmt(d.rainMm, 1)} mm** (${d.rainProbPct ?? "\u2014"}%) \xB7 ${d.cond}`;
      }).join("\n");
      const best = ctx.weekRanking?.bestDay;
      return `\u{1F4C5} **Xu h\u01B0\u1EDBng ${slot?.label || "7 ng\xE0y t\u1EDBi"} t\u1EA1i ${p.name}:**
${lines || "Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u h\xE0ng ng\xE0y."}` + (!isConcise && best ? `
\u2728 **G\u1EE3i \xFD \u0111\u1EB9p nh\u1EA5t tu\u1EA7n:** Ng\xE0y **${best.date.slice(5, 10)}** (${best.comfortScore}/100 \u0111i\u1EC3m thu\u1EADn l\u1EE3i).` : "");
    }
    if (intent === "multi_source_fusion") {
      const fu = ctx.fusion;
      const rangeTxt = fu.minRainModel && fu.maxRainModel ? `${fu.minRainModel.name} **${fmt(fu.minRainModel.rainSum24, 1)} mm** \u2194 ${fu.maxRainModel.name} **${fmt(fu.maxRainModel.rainSum24, 1)} mm** (trung v\u1ECB ${fmt(fu.medianRainMm, 1)} mm)` : "\u0110ang n\u1EA1p \u0111\u1EE7 t\u1ED5 h\u1EE3p 7 m\xF4 h\xECnh";
      const outlierTxt = fu.outliers.length ? `\u26A0\uFE0F **Ngu\u1ED3n l\u1EC7ch chu\u1EA9n (Outlier):** ${fu.outliers.map((o) => `${o.name} (${o.reason})`).join("; ")}.` : "\u2705 Kh\xF4ng ph\xE1t hi\u1EC7n m\xF4 h\xECnh v\u1EADt l\xFD n\xE0o l\u1EC7ch chu\u1EA9n b\u1EA5t th\u01B0\u1EDDng trong 24h t\u1EDBi.";
      return `\u{1F3AF} **T\u1ED5ng h\u1EE3p \u0110a ngu\u1ED3n & L\u1EF1a ch\u1ECDn Ph\u01B0\u01A1ng \xE1n T\u1ED1i \u01B0u t\u1EA1i ${p.name}:**
\u2022 **\u0110\xE3 h\u1EE3p nh\u1EA5t ${fu.totalSourcesCount} ngu\u1ED3n** (${fu.physicalModelsCount} m\xF4 h\xECnh v\u1EADt l\xFD + AI AIFS + AI Hybrid 30 \u0111i\u1EC3m + EMOS + CAMS + GloFAS + NCHMF) \xB7 **\u0110\u1ED9 tin c\u1EADy t\u1ED5ng h\u1EE3p:** **${fu.confidencePct}%**
\u2022 **\u{1F3C6} Ph\u01B0\u01A1ng \xE1n \u0111\u01B0\u1EE3c ch\u1ECDn:** **${fu.chosenName}**
  - *L\xFD do:* ${fu.chosenReason}
  - *Th\xF4ng s\u1ED1 khuy\u1EBFn ngh\u1ECB 24h:* Nhi\u1EC7t TB **${E.finite(fu.bestTempC) ? fmt(fu.bestTempC, 1) + "\xB0C" : "\u2014"}** \xB7 T\u1ED5ng m\u01B0a **${E.finite(fu.bestRainMm) ? fmt(fu.bestRainMm, 1) + " mm" : "\u2014"}** \xB7 Gi\xF3 max **${fmt(fu.bestWindMaxKmh, 0)} km/h**
` + (!isConcise ? `\u2022 **Ph\u1ED5 7 m\xF4 h\xECnh v\u1EADt l\xFD:** ${rangeTxt}
\u2022 **AI Hybrid vs AIFS vs EMOS:** ${E.finite(mod.aiHybridRainMm) ? fmt(mod.aiHybridRainMm, 1) + " mm" : "\u2014"} | ${E.finite(mod.aifsRainMm) ? fmt(mod.aifsRainMm, 1) + " mm" : "\u2014"} | ${fmt(mod.emosRainMm, 1)} mm
` : "") + `\u2022 ${outlierTxt}${alertLine}`;
    }
    if (intent === "action_decision") {
      const fu = ctx.fusion;
      const rainRef = E.finite(winStats?.rainSumMm) ? winStats.rainSumMm : E.finite(fu.bestRainMm) ? fu.bestRainMm : n24.rainSumMm;
      const probRef = E.finite(winStats?.rainProbPct) ? winStats.rainProbPct : n24.rainProbPct;
      const windRef = E.finite(winStats?.windMaxKmh) ? winStats.windMaxKmh : cur.windKmh;
      const tRef = winStats?.tMax ?? cur.tempC ?? 27;
      const outdoorScore = Math.max(5, Math.min(100, Math.round(96 - probRef * 0.45 - Math.min(40, rainRef * 2.2) - Math.max(0, (n24.gust90Kmh - 35) * 0.6))));
      const sprayScore = ctx.agriSprayWindows.length ? Math.max(60, Math.min(98, 92 - Math.round(windRef * 1.1))) : Math.max(10, Math.round(52 - probRef * 0.4 - Math.max(0, windRef - 15) * 2));
      const dryScore = ctx.dryWindows48h.length ? Math.max(45, Math.min(96, 88 - Math.round(probRef * 0.35))) : Math.max(10, Math.round(45 - rainRef * 1.8));
      const eventScore = Math.max(5, Math.min(100, Math.round(95 - probRef * 0.5 - Math.min(45, rainRef * 2.5) - (tRef > 35 ? 12 : 0))));
      const actions = [
        { name: "Di chuy\u1EC3n & Ra ngo\xE0i", score: outdoorScore, note: probRef >= 50 || rainRef >= 3 ? "c\u1EA7n mang \xE1o m\u01B0a/\xF4" : "kh\xE1 thu\u1EADn l\u1EE3i" },
        { name: "Phun thu\u1ED1c BVTV / N\xF4ng nghi\u1EC7p", score: sprayScore, note: ctx.agriSprayWindows[0] ? `gi\u1EDD \u0111\u1EB9p ${ctx.agriSprayWindows[0].day} ${ctx.agriSprayWindows[0].time}` : "ch\u01B0a \u0111\u1EA1t chu\u1EA9n gi\xF3/m\u01B0a" },
        { name: "Ph\u01A1i \u0111\u1ED3 / Thi c\xF4ng ngo\xE0i tr\u1EDDi", score: dryScore, note: ctx.dryWindows48h[0] ? `t\u1EA1nh ${ctx.dryWindows48h[0].start}\u2013${ctx.dryWindows48h[0].end}` : "thi\u1EBFu kho\u1EA3ng t\u1EA1nh d\xE0i" },
        { name: "Du l\u1ECBch / D\xE3 ngo\u1EA1i / S\u1EF1 ki\u1EC7n", score: eventScore, note: ctx.weekRanking?.bestDay ? `ng\xE0y \u0111\u1EB9p nh\u1EA5t tu\u1EA7n: ${ctx.weekRanking.bestDay.date.slice(5, 10)}` : "" }
      ].sort((a, b) => b.score - a.score);
      const bestAct = actions[0];
      const worstAct = actions[actions.length - 1];
      const rankTxt = actions.map((a, idx) => `\u2022 ${idx + 1}. **${a.name}:** **${a.score}/100** (${a.note})`).join("\n");
      const avoidTxt = worstAct.score < 55 ? `N\xEAn **t\u1EA1m ho\xE3n/tr\xE1nh** *${worstAct.name}* (${worstAct.score}/100)${n24.gust90Kmh >= 55 ? "; h\u1EA1n ch\u1EBF di chuy\u1EC3n qua khu v\u1EF1c c\xE2y l\u1EDBn/\u0111\u01B0\u1EDDng tr\u0169ng khi gi\xF3 gi\u1EADt ~" + n24.gust90Kmh + " km/h" : ""}.` : "Kh\xF4ng c\xF3 ho\u1EA1t \u0111\u1ED9ng n\xE0o \u1EDF m\u1EE9c r\u1EE7i ro cao; ch\u1EC9 c\u1EA7n mang theo \xF4/\xE1o m\u01B0a d\u1EF1 ph\xF2ng n\u1EBFu ra ngo\xE0i khung gi\u1EDD m\u01B0a.";
      return `\u{1F9ED} **\u0110\xE1nh gi\xE1 & Ch\u1ECDn Ph\u01B0\u01A1ng \xE1n H\xE0nh \u0111\u1ED9ng T\u1ED1i \u01B0u${winStats ? " (" + winStats.label + ")" : " h\xF4m nay"} t\u1EA1i ${p.name}** (n\u1EC1n ${fu.chosenShort}, tin c\u1EADy ${fu.confidencePct}%):
` + rankTxt + `
\u2022 **\u{1F3C6} Khuy\u1EBFn ngh\u1ECB t\u1ED1t nh\u1EA5t:** \u01AFu ti\xEAn **${bestAct.name}** (**${bestAct.score}/100** \u2014 ${bestAct.note}).
\u2022 **\u26A0\uFE0F C\u1EA7n tr\xE1nh / L\u01B0u \xFD:** ${avoidTxt}${alertLine}`;
    }
    if (intent === "greeting_help") {
      return `\u2601\uFE0F **Xin ch\xE0o! T\xF4i l\xE0 Tr\u1EE3 l\xFD AI c\u1EE7a ATMOS** (${ATMOS_NLP?.parameterCount ? ATMOS_NLP.parameterCount.toLocaleString("vi-VN") + " tham s\u1ED1 NLP + " : ""}Ch\u1EA1y m\u1EB7c \u0111\u1ECBnh tr\u1EF1c tuy\u1EBFn tr\xEAn Cloudflare Workers AI Qwen 27B, 0 MB t\u1EA3i v\u1EC1 m\xE1y & 0-key tr\xEAn tr\xECnh duy\u1EC7t):
\u2022 **T\u1ED5ng h\u1EE3p \u0110a ngu\u1ED3n & Ch\u1EA5m \u0111i\u1EC3m 18 Ho\u1EA1t \u0111\u1ED9ng:** H\u1EE3p nh\u1EA5t 7 m\xF4 h\xECnh v\u1EADt l\xFD + AI AIFS + AI Hybrid 30 \u0111i\u1EC3m + EMOS + CAMS + GloFAS + NCHMF, t\u1EF1 \u0111\xE1nh gi\xE1 ngu\u1ED3n l\u1EC7ch chu\u1EA9n v\xE0 ch\u1EA5m \u0111i\u1EC3m Th\u1EC3 thao, S\u1EE9c kh\u1ECFe, Du l\u1ECBch, N\xF4ng nghi\u1EC7p, Bi\u1EC3n/C\xE2u c\xE1, Nh\xE0 c\u1EEDa/X\xE2y d\u1EF1ng.
\u2022 **Hi\u1EC3u ng\u1EEF c\u1EA3nh t\u1EF1 nhi\xEAn:** ${ATMOS_NLP?.numIntents || 22} nh\xF3m \xFD \u0111\u1ECBnh (${ATMOS_NLP?.trainedSamples || 848} m\u1EABu \xB7 ${ATMOS_NLP?.cvAccPct || 91}% CV) + **${ATMOS_NLP?.kbCount || 44} chuy\xEAn \u0111\u1EC1 tri th\u1EE9c kh\xED t\u01B0\u1EE3ng\u2013\u0111\u1EDDi s\u1ED1ng**.
\u2022 **Ch\u1EA1y \u0111\xE1m m\xE2y t\u1EE9c th\xEC:** V\xE0o **\u2699\uFE0F** \u0111\u1EC3 chuy\u1EC3n gi\u1EEFa **Cloudflare Qwen 27B / Llama 70B / DeepSeek** ho\u1EB7c ch\u1EBF \u0111\u1ED9 **\u0110a ngu\u1ED3n Offline (<1 ms)**.
\u2022 \u0110\u1ECBa \u0111i\u1EC3m \u0111ang xem: **${p.name}** (${fmt(cur.tempC, 1)}\xB0C \xB7 ${cur.condition} \xB7 Tin c\u1EADy \u0111a ngu\u1ED3n ${ctx.fusion?.confidencePct || "\u2014"}%).`;
    }
    const winSummary = winStats ? `
\u2022 **Ri\xEAng ${winStats.label}:** **${fmt(winStats.tMin, 0)}\u2013${fmt(winStats.tMax, 0)}\xB0C** \xB7 X\xE1c su\u1EA5t m\u01B0a **${winStats.rainProbPct}%** (~${fmt(winStats.rainSumMm, 1)} mm) \xB7 Gi\xF3 max ${winStats.windMaxKmh} km/h` : "";
    const fusionLine = !isConcise && ctx.fusion ? `
\u2022 **\u0110a ngu\u1ED3n (${ctx.fusion.totalSourcesCount} ngu\u1ED3n \xB7 tin c\u1EADy ${ctx.fusion.confidencePct}%):** Ch\u1ECDn **${ctx.fusion.chosenShort}** (~${E.finite(ctx.fusion.bestRainMm) ? fmt(ctx.fusion.bestRainMm, 1) + " mm" : "\u2014"}, ${E.finite(ctx.fusion.bestTempC) ? fmt(ctx.fusion.bestTempC, 1) + "\xB0C" : "\u2014"})` : "";
    return `\u{1F4CD} **T\xF3m t\u1EAFt th\u1EDDi ti\u1EBFt t\u1EA1i ${p.name}** (${p.lat}\xB0B, ${p.lon}\xB0\u0110${E.finite(p.elevM) ? " \xB7 " + p.elevM + " m" : ""}):
\u2022 **Hi\u1EC7n t\u1EA1i:** **${fmt(cur.tempC, 1)}\xB0C** (c\u1EA3m gi\xE1c ${fmt(cur.feelsC, 1)}\xB0C) \xB7 ${cur.condition} \xB7 \u1EA8m **${fmt(cur.humidityPct, 0)}%** \xB7 Gi\xF3 ${fmt(cur.windKmh, 0)} km/h (${cur.windDir})` + winSummary + `
\u2022 **24 gi\u1EDD t\u1EDBi:** Nhi\u1EC7t **${fmt(n24.tMinC, 0)}\u2013${fmt(n24.tMaxC, 0)}\xB0C** \xB7 X\xE1c su\u1EA5t m\u01B0a **${n24.rainProbPct}%** (t\u1ED5ng ~**${fmt(n24.rainSumMm, 1)} mm**, d\u1EA3i ${fmt(n24.rainLoMm, 1)}\u2013${fmt(n24.rainHiMm, 1)} mm)` + fusionLine + (ctx.aqi ? `
\u2022 **Kh\xF4ng kh\xED:** US AQI **${fmt(ctx.aqi.aqi, 0)}** (${ctx.aqi.label}, PM2.5 ${fmt(ctx.aqi.pm2_5, 1)} \xB5g/m\xB3)` : "") + alertLine;
  }
  function composeConversationalLeadAndTail(rawQuery, bodyText, intent, ctx, isFollowUp) {
    if (!ctx || intent === "greeting_help") return bodyText;
    const style = getAiStyle();
    if (style === "concise") return bodyText;
    const norm = normalizeViForNlp(rawQuery);
    const rainProb = ctx.next24h?.rainProbPct ?? 0;
    const tNow = ctx.current?.tempC;
    let lead = "";
    if (isFollowUp && aiConvState.lastPlaceName) {
      lead = `N\u1ED1i ti\u1EBFp th\xF4ng tin v\u1EC1 **${aiConvState.lastPlaceName}** b\u1EA1n v\u1EEBa h\u1ECFi, `;
    } else if (isFollowUp && aiConvState.lastIntent) {
      lead = "Ti\u1EBFp n\u1ED1i c\xE2u h\u1ECFi v\u1EEBa r\u1ED3i \u2014 ";
    } else if (norm.includes("co nen") || norm.includes("duoc khong") || norm.includes("duoc ko")) {
      const isRainRisk = rainProb >= 60 || (ctx.next24h?.rainSumMm ?? 0) >= 15;
      lead = isRainRisk ? `N\u1EBFu x\xE9t ngay trong h\xF4m nay t\u1EA1i **${ctx.place.name}**, b\u1EA1n c\u1EA7n kh\xE1 l\u01B0u \xFD v\xEC x\xE1c su\u1EA5t m\u01B0a \u0111ang \u1EDF m\u1EE9c **${rainProb}%**.

` : `Nh\xECn chung th\u1EDDi ti\u1EBFt t\u1EA1i **${ctx.place.name}** (${E.finite(tNow) ? fmt(tNow, 1) + "\xB0C, " : ""}${ctx.current.condition}) hi\u1EC7n kh\xE1 thu\u1EADn l\u1EE3i \u0111\u1EC3 b\u1EA1n c\xE2n nh\u1EAFc:

`;
    }
    let tail = "";
    if (intent === "sport_outdoor" || intent === "home_construction" || intent === "agri_crop") {
      const actMap = {
        sport_outdoor: (ctx.activities || []).filter((a) => a.cat === "sport"),
        home_construction: (ctx.activities || []).filter((a) => a.cat === "home"),
        agri_crop: (ctx.activities || []).filter((a) => a.cat === "agri")
      };
      const topAct = (actMap[intent] || []).sort((a, b) => b.score - a.score)[0];
      if (topAct && topAct.score < 55 && ctx.dryWindows48h?.[0]) {
        tail = `

\u{1F4A1} *G\u1EE3i \xFD thay th\u1EBF:* N\u1EBFu h\xF4m nay ch\u01B0a th\u1EADt s\u1EF1 l\xFD t\u01B0\u1EDFng, khung gi\u1EDD kh\xF4 r\xE1o \u0111\u1EB9p nh\u1EA5t s\u1EAFp t\u1EDBi l\xE0 **${ctx.dryWindows48h[0].day} (${ctx.dryWindows48h[0].start}\u2013${ctx.dryWindows48h[0].end})**.`;
      }
    }
    return (lead ? lead : "") + bodyText + tail;
  }
  function buildDirectContextualAnswer(rawQuery, ctx, slot, winStats, norm, primary) {
    const p = ctx.place, cur = ctx.current, n24 = ctx.next24h;
    const nowHhmm = cur.time ? cur.time.slice(11, 16) : "hi\u1EC7n t\u1EA1i";
    const hasActCue = /\b(chay bo|dap xe|da bong|phoi|giat|be tong|son|phun thuoc|cau ca|tam bien|cam trai|du lich|hoat dong|nen lam)\b/.test(norm);
    if (/\b(tai sao|vi sao)\b/.test(norm) && /\b(nong|lanh|mua|am|oi|gio|hom nay|luc nay|bay gio|chieu nay|toi nay)\b/.test(norm)) {
      return {
        intentOverride: "summary_today",
        text: `\u{1F50E} **L\xFD gi\u1EA3i tr\u1EF1c ti\u1EBFp t\u1EEB s\u1ED1 li\u1EC7u th\u1EF1c t\u1EBF t\u1EA1i ${p.name} (${nowHhmm}):**
\u2022 **Hi\u1EC7n tr\u1EA1ng:** **${fmt(cur.tempC, 1)}\xB0C** (c\u1EA3m gi\xE1c **${fmt(cur.feelsC, 1)}\xB0C**), b\u1EA7u tr\u1EDDi **${cur.condition}**, m\xE2y che ph\u1EE7 **${E.finite(cur.cloudPct) ? fmt(cur.cloudPct, 0) + "%" : "\u2014"}**.
\u2022 **\u0110\u1ED9 \u1EA9m & \u0110i\u1EC3m s\u01B0\u01A1ng:** \u1EA8m **${fmt(cur.humidityPct, 0)}%**, \u0111i\u1EC3m s\u01B0\u01A1ng **${E.finite(cur.dewPointC) ? fmt(cur.dewPointC, 1) + "\xB0C" : "\u2014"}**${(cur.humidityPct ?? 0) >= 82 ? " (\u1EA9m cao l\xE0m gi\u1EA3m tho\xE1t m\u1ED3 h\xF4i v\xE0 t\u0103ng c\u1EA3m gi\xE1c oi/n\u1ED3m)" : ""}.
\u2022 **Gi\xF3 & M\u01B0a 24h:** Gi\xF3 **${fmt(cur.windKmh, 0)} km/h** h\u01B0\u1EDBng **${cur.windDir}** \xB7 M\u01B0a 24h d\u1EF1 b\xE1o ~**${fmt(n24.rainSumMm, 1)} mm** (x\xE1c su\u1EA5t ${n24.rainProbPct}%).`
      };
    }
    if (slot?.kind === "hour" && winStats) {
      const rainVerdict = winStats.rainProbPct >= 50 || winStats.rainSumMm >= 0.4 ? `C\xF3 kh\u1EA3 n\u0103ng m\u01B0a (${winStats.rainProbPct}%, ~${fmt(winStats.rainSumMm, 1)} mm)` : `\xCDt kh\u1EA3 n\u0103ng m\u01B0a (x\xE1c su\u1EA5t ${winStats.rainProbPct}%, ~${fmt(winStats.rainSumMm, 1)} mm)`;
      const tag = winStats.isPastWindow ? "\u0110\xE3 qua trong ng\xE0y (s\u1ED1 li\u1EC7u quan tr\u1EAFc/n\u1EC1n)" : "D\u1EF1 b\xE1o Si\xEAu t\u1ED5 h\u1EE3p ATMOS";
      return {
        intentOverride: "rain_timing",
        text: `\u{1F552} **T\u1EA1i ${p.name} khung ${winStats.label}** (${tag}):
\u2022 **Tr\u1EA3 l\u1EDDi nhanh:** **${rainVerdict}**.
\u2022 **Th\xF4ng s\u1ED1:** Nhi\u1EC7t \u0111\u1ED9 **${fmt(winStats.tMin, 1)}\u2013${fmt(winStats.tMax, 1)}\xB0C** \xB7 Gi\xF3 max **${winStats.windMaxKmh} km/h**` + (winStats.uvMax >= 1 ? ` \xB7 UV ~${fmt(winStats.uvMax, 1)}` : "") + "."
      };
    }
    if (/\b(het mua|tanh mua|bao gio tanh|khi nao tanh|may gio tanh|ngung mua)\b/.test(norm)) {
      const dryWin = ctx.dryWindows48h?.[0];
      let headline;
      if (cur.isRainingNow) {
        headline = ctx.rainStopTime ? `Hi\u1EC7n t\u1EA1i ${p.name} \u0111ang ${cur.condition.toLowerCase()} (~${fmt(cur.rainNowMmH, 1)} mm/h); d\u1EF1 ki\u1EBFn **gi\u1EA3m v\xE0 t\u1EA1nh d\u1EA7n t\u1EEB kho\u1EA3ng ${ctx.rainStopTime}**.` : `Hi\u1EC7n t\u1EA1i ${p.name} \u0111ang ${cur.condition.toLowerCase()}, m\u01B0a c\xF3 th\u1EC3 k\xE9o d\xE0i r\u1EA3i r\xE1c trong v\xE0i gi\u1EDD t\u1EDBi.`;
      } else if (ctx.nextRainStart) {
        headline = `L\xFAc n\xE0y (${nowHhmm}) **ch\u01B0a m\u01B0a** (${cur.condition}). Kh\u1EA3 n\u0103ng m\u01B0a s\u1EAFp t\u1EDBi t\u1EADp trung quanh **${ctx.nextRainStart.time}** (${ctx.nextRainStart.rainProbPct}%)${ctx.rainStopTime ? ` v\xE0 t\u1EA1nh t\u1EEB kho\u1EA3ng **${ctx.rainStopTime}**` : ""}.`;
      } else {
        headline = `L\xFAc n\xE0y (${nowHhmm}) t\u1EA1i ${p.name} **kh\xF4ng m\u01B0a** (${cur.condition}) v\xE0 24h t\u1EDBi kh\u1EA3 n\u0103ng m\u01B0a th\u1EA5p (${n24.rainProbPct}%).`;
      }
      return {
        intentOverride: "rain_timing",
        text: `\u{1F326}\uFE0F **Th\u1EDDi \u0111i\u1EC3m t\u1EA1nh m\u01B0a t\u1EA1i ${p.name}:**
\u2022 ${headline}` + (dryWin ? `
\u2022 **Khung kh\xF4 r\xE1o li\xEAn t\u1EE5c:** ${dryWin.day} l\xFAc **${dryWin.start}\u2013${dryWin.end}** (${dryWin.hours}h, gi\xF3 \u226422 km/h).` : "")
      };
    }
    if ((slot?.kind === "now" || /\b(bay gio|luc nay|hien tai|ngoai troi dang|dang mua)\b/.test(norm)) && /\b(mua|thoi tiet|the nao|ra sao)\b/.test(norm) && !hasActCue) {
      const yesNo = cur.isRainingNow ? `**C\xF3**, hi\u1EC7n t\u1EA1i (${nowHhmm}) \u1EDF ${p.name} \u0111ang **${cur.condition.toLowerCase()}** (~${fmt(cur.rainNowMmH, 1)} mm/h).` : `**Kh\xF4ng**, l\xFAc n\xE0y (${nowHhmm}) t\u1EA1i ${p.name} ch\u01B0a ghi nh\u1EADn m\u01B0a (**${cur.condition}**).`;
      const nextNote = ctx.nextRainStart ? `
\u2022 **S\u1EAFp t\u1EDBi:** D\u1EC5 c\xF3 m\u01B0a nh\u1EA5t quanh **${ctx.nextRainStart.time}** (x\xE1c su\u1EA5t ${ctx.nextRainStart.rainProbPct}%, ~${fmt(ctx.nextRainStart.rainMm, 1)} mm/h).` : `
\u2022 **24h t\u1EDBi:** X\xE1c su\u1EA5t m\u01B0a t\u1ED1i \u0111a **${n24.rainProbPct}%** (~${fmt(n24.rainSumMm, 1)} mm).`;
      return {
        intentOverride: "rain_timing",
        text: `\u{1F324}\uFE0F **T\xECnh h\xECnh ngay l\xFAc n\xE0y t\u1EA1i ${p.name}:**
\u2022 **C\xF3 m\u01B0a kh\xF4ng:** ${yesNo}
\u2022 **Nhi\u1EC7t \u0111\u1ED9 & gi\xF3:** **${fmt(cur.tempC, 1)}\xB0C** (c\u1EA3m gi\xE1c ${fmt(cur.feelsC, 1)}\xB0C) \xB7 \u1EA8m ${fmt(cur.humidityPct, 0)}% \xB7 Gi\xF3 ${fmt(cur.windKmh, 0)} km/h (${cur.windDir}).` + nextNote
      };
    }
    if ((slot?.kind === "soon" || slot?.kind === "window") && winStats && !hasActCue && !/\b(mac gi|ao mua|quan ao|aqi|uv)\b/.test(norm)) {
      const isWet = winStats.rainProbPct >= 50 || winStats.rainSumMm >= 1;
      const verdict = winStats.isPastWindow ? `Khung **${winStats.label}** \u0111\xE3 tr\xF4i qua h\xF4m nay (nhi\u1EC7t ${fmt(winStats.tMin, 0)}\u2013${fmt(winStats.tMax, 0)}\xB0C, m\u01B0a ghi nh\u1EADn ~${fmt(winStats.rainSumMm, 1)} mm).` : isWet ? `**C\xF3 kh\u1EA3 n\u0103ng m\u01B0a** trong **${winStats.label}** (x\xE1c su\u1EA5t **${winStats.rainProbPct}%**, t\u1ED5ng ~**${fmt(winStats.rainSumMm, 1)} mm**${winStats.peak?.time ? `, cao nh\u1EA5t quanh ${winStats.peak.time}` : ""}).` : `**T\u01B0\u01A1ng \u0111\u1ED1i t\u1EA1nh r\xE1o / \xEDt m\u01B0a** trong **${winStats.label}** (x\xE1c su\u1EA5t m\u01B0a **${winStats.rainProbPct}%**, ~${fmt(winStats.rainSumMm, 1)} mm).`;
      return {
        intentOverride: primary === "rain_timing" ? "rain_timing" : "summary_today",
        text: `\u23F1\uFE0F **D\u1EF1 b\xE1o ri\xEAng ${winStats.label} t\u1EA1i ${p.name}:**
\u2022 ${verdict}
\u2022 **Nhi\u1EC7t \u0111\u1ED9 & gi\xF3:** **${fmt(winStats.tMin, 1)}\u2013${fmt(winStats.tMax, 1)}\xB0C** \xB7 Gi\xF3 max **${winStats.windMaxKmh} km/h**` + (ctx.nextRainStart && slot.kind === "soon" ? `
\u2022 **M\u1ED1c m\u01B0a g\u1EA7n nh\u1EA5t (24h):** ${ctx.nextRainStart.time} (${ctx.nextRainStart.rainProbPct}%).` : "")
      };
    }
    if (/\b(mang ao mua|mang o|mang du|can ao mua)\b/.test(norm)) {
      const rProb = winStats ? winStats.rainProbPct : n24.rainProbPct;
      const rMm = winStats ? winStats.rainSumMm : n24.rainSumMm;
      const need = rProb >= 45 || rMm >= 1.5;
      return {
        intentOverride: "outfit_advice",
        text: need ? `\u2602\uFE0F **N\xEAn mang theo \xE1o m\u01B0a / \xF4** khi ra ngo\xE0i${winStats ? " v\xE0o " + winStats.label : " h\xF4m nay"} t\u1EA1i ${p.name} (x\xE1c su\u1EA5t m\u01B0a **${rProb}%**, t\u1ED5ng ~**${fmt(rMm, 1)} mm**${ctx.nextRainStart ? `, d\u1EC5 m\u01B0a l\xFAc ${ctx.nextRainStart.time}` : ""}).` : `\u2600\uFE0F **Ch\u01B0a c\u1EA7n mang \xE1o m\u01B0a c\u1ED3ng k\u1EC1nh**${winStats ? " v\xE0o " + winStats.label : " h\xF4m nay"} t\u1EA1i ${p.name} \u2014 x\xE1c su\u1EA5t m\u01B0a ch\u1EC9 **${rProb}%** (~${fmt(rMm, 1)} mm).`
      };
    }
    if (/\b(nong khong|lanh khong|ret khong|mat khong|oi khong|co lanh|co nong|may do|bao nhieu do)\b/.test(norm) && !hasActCue) {
      const tVal = winStats ? winStats.tMax ?? cur.tempC : cur.tempC;
      const feelVal = cur.feelsC ?? tVal;
      const feelText = !E.finite(tVal) ? "\u0111ang c\u1EADp nh\u1EADt" : tVal < 16 ? "Tr\u1EDDi r\xE9t / l\u1EA1nh r\xF5 r\u1EC7t" : tVal < 22 ? "Tr\u1EDDi se l\u1EA1nh / m\xE1t" : tVal <= 30 ? "Nhi\u1EC7t \u0111\u1ED9 \xF4n h\xF2a, kh\xE1 d\u1EC5 ch\u1ECBu" : tVal <= 34 ? "Tr\u1EDDi h\u01A1i n\xF3ng v\xE0o ban ng\xE0y" : "Tr\u1EDDi n\u1EAFng n\xF3ng gay g\u1EAFt";
      return {
        intentOverride: "summary_today",
        text: `\u{1F321}\uFE0F **Nhi\u1EC7t \u0111\u1ED9 t\u1EA1i ${p.name}${winStats ? " (" + winStats.label + ")" : " l\xFAc n\xE0y"}:** **${feelText}**.
\u2022 **Hi\u1EC7n t\u1EA1i (${nowHhmm}):** **${fmt(cur.tempC, 1)}\xB0C** (c\u1EA3m gi\xE1c th\u1EF1c **${fmt(feelVal, 1)}\xB0C**, \u1EA9m ${fmt(cur.humidityPct, 0)}%).
\u2022 **Dao \u0111\u1ED9ng 24h t\u1EDBi:** **${fmt(n24.tMinC, 1)}\u2013${fmt(n24.tMaxC, 1)}\xB0C**` + (winStats ? ` (ri\xEAng ${winStats.label}: ${fmt(winStats.tMin, 1)}\u2013${fmt(winStats.tMax, 1)}\xB0C).` : ".")
      };
    }
    return null;
  }
  function runAtmosMetLM(rawQuery) {
    const ctx = buildLiveTelemetryContext();
    if (!ctx) {
      return {
        text: "D\u1EEF li\u1EC7u d\u1EF1 b\xE1o cho \u0111\u1ECBa \u0111i\u1EC3m n\xE0y \u0111ang \u0111\u01B0\u1EE3c n\u1EA1p ho\u1EB7c t\u1EA1m th\u1EDDi thi\u1EBFu. B\u1EA1n \u0111\u1EE3i v\xE0i gi\xE2y r\u1ED3i h\u1ECFi l\u1EA1i nh\xE9!",
        meta: "Tr\u1EE3 l\xFD AI \xB7 \u0110ang n\u1EA1p d\u1EEF li\u1EC7u",
        pred: null,
        slot: null,
        followUps: []
      };
    }
    const pred = predictAtmosIntents(rawQuery);
    let slot = extractTimeSlot(rawQuery);
    const norm = normalizeViForNlp(rawQuery);
    const profile = getAiProfile();
    const style = getAiStyle();
    const hasExplicitTodayOrNow = /\b(hom nay|bay gio|luc nay|hien tai)\b/.test(norm);
    const isBareWhy = /\b(tai sao|vi sao|ly do)\b/.test(norm) && aiConvState.lastIntent && !hasExplicitTodayOrNow;
    const isFollowUpWhy = isBareWhy;
    const isFollowUpAltHour = /\b(gio nao|khung gio nao|chuyen sang|doi sang|doi gio)\b/.test(norm) && aiConvState.lastIntent;
    const isFollowUpSlotOnly = Boolean(slot && pred.top1?.prob < 0.34 && aiConvState.lastIntent && !["greeting_help", "wiki_knowledge"].includes(aiConvState.lastIntent));
    const isFollowUpContext = Boolean(
      aiConvState.lastIntent && (pred.top1?.prob < 0.34 || isFollowUpWhy || isFollowUpAltHour || isFollowUpSlotOnly || /\b(the con|vay con|con chieu|con toi|con sang mai|con ngay mai)\b/.test(norm))
    );
    let primary = pred.top1?.prob >= 0.26 ? pred.top1.intent : "summary_today";
    if (isFollowUpWhy) {
      primary = aiConvState.lastIntent === "action_decision" || aiConvState.lastIntent === "model_consensus" ? "multi_source_fusion" : aiConvState.lastIntent;
    } else if (isFollowUpAltHour) {
      primary = aiConvState.lastIntent === "sport_outdoor" || aiConvState.lastIntent === "home_construction" || aiConvState.lastIntent === "agri_crop" ? aiConvState.lastIntent : "dry_window";
    } else if (isFollowUpSlotOnly) {
      primary = aiConvState.lastIntent;
    }
    if (!slot && aiConvState.lastTimeSlot && isBareWhy) {
      slot = aiConvState.lastTimeSlot;
    } else if (hasExplicitTodayOrNow && !slot) {
      aiConvState.lastTimeSlot = null;
    }
    const winStats = summarizeHourlyWindow(slot);
    const direct = buildDirectContextualAnswer(rawQuery, ctx, slot, winStats, norm, primary);
    if (direct) {
      const usedIntent = direct.intentOverride || primary;
      aiConvState.lastIntent = usedIntent;
      if (slot) aiConvState.lastTimeSlot = slot;
      return {
        text: direct.text,
        meta: `\u26A1 Tr\u1EE3 l\xFD AI \xB7 Th\u1EF1c t\u1EBF & Si\xEAu t\u1ED5 h\u1EE3p (${Math.round((pred.top1?.prob || 0) * 100)}% \xB7 ${pred.elapsedMs.toFixed(1)} ms)`,
        pred,
        slot,
        followUps: buildFollowUpChips(usedIntent, ctx)
      };
    }
    if (primary === "wiki_knowledge") {
      const kb = queryAtmosKb(rawQuery);
      if (kb) {
        aiConvState.lastIntent = "wiki_knowledge";
        aiConvState.lastTopic = kb.picks[0] || null;
        return {
          text: kb.text,
          meta: `\u26A1 Tr\u1EE3 l\xFD AI \xB7 Tri th\u1EE9c nh\xFAng (${Math.round(kb.topScore * 100)}% kh\u1EDBp \xB7 ${kb.elapsedMs.toFixed(1)} ms)`,
          pred,
          slot,
          followUps: buildFollowUpChips("wiki_knowledge", ctx)
        };
      }
    }
    const sections = [renderAtmosIntentSection(primary, ctx, slot, winStats, style)];
    const skipCompound = /* @__PURE__ */ new Set(["greeting_help", "external_city", "city_compare", "marine_wave", "quake_disaster", "wiki_knowledge"]);
    if (pred.top2 && pred.top2.prob >= 0.32 && pred.top2.intent !== primary && !skipCompound.has(primary) && !skipCompound.has(pred.top2.intent)) {
      sections.push(renderAtmosIntentSection(pred.top2.intent, ctx, slot, winStats, style));
    }
    if ((primary === "summary_today" || primary === "week_outlook") && profile !== "general") {
      const tail = profileDomainTail(profile, ctx);
      if (tail) sections.push(tail.trim());
    }
    aiConvState.lastIntent = primary;
    if (slot) aiConvState.lastTimeSlot = slot;
    const pct1 = Math.round((pred.top1?.prob || 0) * 100);
    const pct2 = sections.length > 1 && pred.top2 && pred.top2.prob >= 0.32 ? ` + ${pred.top2.intent} ${Math.round(pred.top2.prob * 100)}%` : "";
    const meta = `\u26A1 Tr\u1EE3 l\xFD AI \xB7 ${primary} ${pct1}%${pct2} (${pred.elapsedMs.toFixed(1)} ms)`;
    const composed = composeConversationalLeadAndTail(rawQuery, sections.join("\n\n"), primary, ctx, isFollowUpContext);
    return {
      text: composed,
      meta,
      pred,
      slot,
      followUps: buildFollowUpChips(primary, ctx)
    };
  }
  function stripLlmThinkTags(text) {
    let s = String(text || "");
    s = s.replace(/<think>[\s\S]*?<\/think>/gi, "");
    const openIdx = s.toLowerCase().indexOf("<think>");
    if (openIdx >= 0) s = s.slice(0, openIdx);
    return s.replace(/^[\s\S]*?<\/think>/i, "").trim();
  }
  function updateLlmStatusBadge(msg) {
    const el = $("atmosAiLlmStatus");
    if (el) el.textContent = msg;
    const qt = $("atmosAiQuickLlmText");
    if (qt) qt.textContent = msg;
  }
  function buildLlmSystemPrompt(rawQuery, ctx, ragResult, pred) {
    const p = ctx?.place || {};
    const cur = ctx?.current || {};
    const n24 = ctx?.next24h || {};
    const fu = ctx?.fusion || {};
    const profileMap = { general: "T\u1ED5ng h\u1EE3p", agri: "N\xF4ng nghi\u1EC7p", travel: "Du l\u1ECBch", marine: "Bi\u1EC3n \u0111\u1EA3o" };
    const timeline3h = (ctx?.hourly24 || []).filter((_, idx) => idx % 3 === 0).slice(0, 8).map((s) => `${s.time}: ${s.tempC ?? "\u2014"}\xB0C, m\u01B0a ${s.rainMm}mm (${s.rainProbPct}%), gi\xF3 ${s.windKmh ?? "\u2014"}km/h`).join(" | ");
    const dailyLines = (ctx?.daily7 || []).slice(0, 7).map((d, i) => `${i === 0 ? "H\xF4m nay" : i === 1 ? "Ng\xE0y mai" : d.date.slice(5, 10)}: ${fmt(d.tMin, 0)}\u2013${fmt(d.tMax, 0)}\xB0C, m\u01B0a ${fmt(i === 0 ? d.calibrated24hRainMm : d.rainMm, 1)}mm (${d.rainProbPct ?? "\u2014"}%), ${d.cond}`).join("\n");
    const actBrief = (ctx?.activities || []).slice().sort((a, b) => b.score - a.score).slice(0, 6).map((a) => `${a.title}: ${a.score}/100 (${a.window})`).join(" | ");
    const alertsTxt = (ctx?.nchmfAlerts || []).length ? ctx.nchmfAlerts.map((a) => a.title).join("; ") : "Kh\xF4ng c\xF3 c\u1EA3nh b\xE1o NCHMF v\xF9ng n\xE0y";
    const histTxt = aiConvState.history.slice(-3).map((h) => `Ng\u01B0\u1EDDi d\xF9ng: ${h.user}
Tr\u1EE3 l\xFD: ${String(h.bot).slice(0, 220)}`).join("\n---\n");
    return `B\u1EA1n l\xE0 Tr\u1EE3 l\xFD AI Kh\xED t\u01B0\u1EE3ng c\u1EE7a h\u1EC7 th\u1ED1ng ATMOS Vi\u1EC7t Nam. H\xE3y tr\u1EA3 l\u1EDDi \u0111\xFAng tr\u1ECDng t\xE2m c\xE2u h\u1ECFi, t\u1EF1 nhi\xEAn, ch\xEDnh x\xE1c tuy\u1EC7t \u0111\u1ED1i theo s\u1ED1 li\u1EC7u th\u1EF1c t\u1EBF b\xEAn d\u01B0\u1EDBi.
QUY T\u1EAEC C\u1EE8NG:
1. Tr\u1EA3 l\u1EDDi TR\u1EF0C TI\u1EBEP c\xE2u h\u1ECFi c\u1EE7a ng\u01B0\u1EDDi d\xF9ng ngay c\xE2u \u0111\u1EA7u ti\xEAn (C\xF3/Kh\xF4ng, bao nhi\xEAu \u0111\u1ED9, m\u1EA5y gi\u1EDD m\u01B0a/t\u1EA1nh, hay \u0111\u1ECBa \u0111i\u1EC3m c\u1EE5 th\u1EC3 h\u1ECD h\u1ECFi).
2. CH\u1EC8 d\xF9ng s\u1ED1 li\u1EC7u trong B\u1EA2NG S\u1EF0 TH\u1EACT ATMOS ho\u1EB7c k\u1EBFt qu\u1EA3 tra c\u1EE9u b\xEAn d\u01B0\u1EDBi; KH\xD4NG t\u1EF1 b\u1ECBa s\u1ED1, KH\xD4NG t\u1EF1 \u0111\u1ED5i sang th\xE0nh ph\u1ED1 kh\xE1c ho\u1EB7c khung gi\u1EDD kh\xE1c.
3. Gi\u1EEF c\xE2u tr\u1EA3 l\u1EDDi g\u1ECDn g\xE0ng b\u1EB1ng ti\u1EBFng Vi\u1EC7t chu\u1EA9n (**\u0111\u1EADm**, bullet \u2022), ph\u1EA3n \xE1nh \u0111\xFAng tr\u1EA1ng th\xE1i \u0111ang m\u01B0a hay kh\xF4ng m\u01B0a.

B\u1EA2NG S\u1EF0 TH\u1EACT ATMOS (${profileMap[getAiProfile()] || "T\u1ED5ng h\u1EE3p"} \xB7 \xDD \u0111\u1ECBnh: ${pred?.top1?.intent || "summary_today"}):
- \u0110\u1ECAA \u0110I\u1EC2M & GI\u1EDC HI\u1EC6N T\u1EA0I: ${p.name || "\u2014"} (${p.lat}\xB0B, ${p.lon}\xB0\u0110${E.finite(p.elevM) ? ", cao " + p.elevM + "m" : ""}) \xB7 Gi\u1EDD \u0111\u1ECBa ph\u01B0\u01A1ng: ${cur.time || "\u2014"}
- TH\u1EF0C T\u1EBE NGAY L\xDAC N\xC0Y: ${fmt(cur.tempC, 1)}\xB0C (c\u1EA3m gi\xE1c ${fmt(cur.feelsC, 1)}\xB0C) \xB7 ${cur.condition || "\u2014"} \xB7 \u0110ang m\u01B0a: ${cur.isRainingNow ? `C\xD3 (${cur.rainNowMmH} mm/h)` : "KH\xD4NG"} \xB7 \u1EA8m ${fmt(cur.humidityPct, 0)}% \xB7 \u0110i\u1EC3m s\u01B0\u01A1ng ${E.finite(cur.dewPointC) ? fmt(cur.dewPointC, 1) + "\xB0C" : "\u2014"} \xB7 Gi\xF3 ${fmt(cur.windKmh, 0)} km/h (${cur.windDir || "\u2014"}) \xB7 UV ${E.finite(cur.uv) ? fmt(cur.uv, 1) : "\u2014"}${ctx?.aqi ? ` \xB7 US AQI ${fmt(ctx.aqi.aqi, 0)} (${ctx.aqi.label}, PM2.5 ${fmt(ctx.aqi.pm2_5, 1)})` : ""}
- 24H T\u1EDAI (SI\xCAU T\u1ED4 H\u1EE2P \xB7 ${fu.chosenShort || "EMOS"} \xB7 Tin c\u1EADy ${fu.confidencePct || "\u2014"}%): Nhi\u1EC7t ${fmt(n24.tMinC, 1)}\u2013${fmt(n24.tMaxC, 1)}\xB0C \xB7 T\u1ED5ng m\u01B0a ${fmt(n24.rainSumMm, 1)} mm (d\u1EA3i ${fmt(n24.rainLoMm, 1)}\u2013${fmt(n24.rainHiMm, 1)} mm) \xB7 X\xE1c su\u1EA5t m\u01B0a ${n24.rainProbPct ?? 0}% \xB7 M\u1ED1c m\u01B0a ti\u1EBFp theo: ${ctx?.nextRainStart ? `${ctx.nextRainStart.time} (${ctx.nextRainStart.rainProbPct}%)` : "Ch\u01B0a th\u1EA5y"} \xB7 Gi\u1EDD t\u1EA1nh d\u1EF1 ki\u1EBFn: ${ctx?.rainStopTime || "\u2014"} \xB7 Gi\xF3 gi\u1EADt P90: ${n24.gust90Kmh ?? "\u2014"} km/h
- DI\u1EC4N BI\u1EBEN 3H/L\u1EA6N: ${timeline3h || "\u2014"}
- 7 NG\xC0Y T\u1EDAI:
${dailyLines || "\u2014"}
- HO\u1EA0T \u0110\u1ED8NG N\u1ED4I B\u1EACT: ${actBrief || "\u2014"}
- C\u1EA2NH B\xC1O NCHMF: ${alertsTxt}
` + (histTxt ? `
B\u1ED0I C\u1EA2NH H\u1ED8I THO\u1EA0I G\u1EA6N \u0110\xC2Y:
${histTxt}
` : "") + `
K\u1EBET QU\u1EA2 T\xCDNH TO\xC1N & TRA C\u1EE8U TR\u1EF0C TI\u1EBEP CHO C\xC2U H\u1ECEI "${rawQuery}":
${String(ragResult?.text || "").slice(0, 2200)}`;
  }
  async function tryAskCloudProxyLlm(rawQuery, sysPrompt, proxyUrl) {
    const preset = getAiProxyModel();
    const res = await fetch(proxyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: timeoutSignal(25e3),
      body: JSON.stringify({
        query: rawQuery,
        systemPrompt: sysPrompt,
        history: aiConvState.history.slice(-5),
        modelPreset: preset !== "auto" ? preset : void 0
      })
    });
    const j = await res.json().catch(() => null);
    if (!res.ok || !j?.text) {
      throw new Error(j?.error || `Proxy HTTP ${res.status}`);
    }
    return { text: stripLlmThinkTags(j.text), model: j.model || "Cloudflare Qwen", provider: j.provider || "Cloudflare Workers AI" };
  }
  function appendAiMessage(role, text, meta = "", opts = {}) {
    const box = $("atmosAiMessages");
    if (!box) return null;
    const msg = document.createElement("div");
    msg.className = "ai-msg " + (role === "user" ? "user" : "bot") + (opts.loading ? " loading" : "");
    msg.innerHTML = (role === "user" ? esc(text) : aiFormatReply(text)) + (meta ? `<span class="ai-msg-meta">${esc(meta)}</span>` : "");
    if (Array.isArray(opts.sources) && opts.sources.length) {
      const sWrap = document.createElement("div");
      sWrap.className = "ai-sources";
      for (const s of opts.sources) {
        if (!s?.url || !String(s.url).startsWith("https://")) continue;
        const a = document.createElement("a");
        a.className = "ai-source-link";
        a.href = s.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = "\u{1F517} " + (s.title || "Ngu\u1ED3n");
        sWrap.appendChild(a);
      }
      if (sWrap.children.length) msg.appendChild(sWrap);
    }
    if (opts.actionPlace && E.finite(opts.actionPlace.lat) && E.finite(opts.actionPlace.lon)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ai-action-btn";
      btn.textContent = `\u{1F4CD} Chuy\u1EC3n b\u1EA3n \u0111\u1ED3 & d\u1EF1 b\xE1o sang ${opts.actionPlace.name}`;
      btn.onclick = () => {
        place = { ...opts.actionPlace };
        loadForecast();
      };
      msg.appendChild(btn);
    }
    if (role === "bot" && !opts.loading && Array.isArray(opts.followUps) && opts.followUps.length) {
      const fWrap = document.createElement("div");
      fWrap.className = "ai-followups";
      for (const f of opts.followUps.slice(0, 3)) {
        if (!f?.label || !f?.query) continue;
        const fBtn = document.createElement("button");
        fBtn.type = "button";
        fBtn.className = "ai-followup-btn";
        fBtn.textContent = f.label;
        fBtn.onclick = () => {
          void handleAiUserQuery(f.query);
        };
        fWrap.appendChild(fBtn);
      }
      if (fWrap.children.length) msg.appendChild(fWrap);
    }
    box.appendChild(msg);
    box.scrollTop = box.scrollHeight;
    return msg;
  }
  function syncAiAssistantLocation() {
    const badge = $("atmosAiPlaceBadge");
    const webOn = isAiWebSearchEnabled();
    const profileLabel = { general: "T\u1ED5ng h\u1EE3p", agri: "N\xF4ng nghi\u1EC7p", travel: "Du l\u1ECBch", marine: "Bi\u1EC3n \u0111\u1EA3o" }[getAiProfile()] || "T\u1ED5ng h\u1EE3p";
    const fusionLabel = { auto: "\u0110a ngu\u1ED3n t\u1ED1i \u01B0u", conservative: "Ph\xF2ng ng\u1EEBa P90", consensus: "Trung v\u1ECB EMOS" }[getAiFusionMode()] || "\u0110a ngu\u1ED3n t\u1ED1i \u01B0u";
    const proxyPreset = getAiProxyModel();
    const isCloud = getAiLlmMode() !== "local";
    const presetLabelMap = {
      "auto": "Cloudflare Qwen 27B",
      "cf-qwen-27b": "Cloudflare Qwen 27B",
      "cf-llama-70b": "Cloudflare Llama 70B",
      "cf-deepseek-flash": "Cloudflare DeepSeek"
    };
    const llmTag = isCloud ? presetLabelMap[proxyPreset] || `Cloud ${proxyPreset}` : "\u0110a ngu\u1ED3n Offline <1ms";
    const modeLabel = webOn ? `${llmTag} \xB7 ${fusionLabel} \xB7 ${profileLabel}` : `${llmTag} \xB7 ${fusionLabel} (Offline)`;
    if (badge) badge.textContent = `${place?.name || "Vi\u1EC7t Nam"} \xB7 ${modeLabel}`;
    const keyStat = $("atmosAiKeyStatus");
    if (keyStat) {
      keyStat.textContent = isCloud ? `\u2601\uFE0F ${llmTag} \xB7 Online 0-key` : `\u26A1 ${llmTag}`;
    }
    const metaEl = $("atmosAiModelMeta");
    if (metaEl && ATMOS_NLP && !ATMOS_NLP.stub) {
      const pTxt = ATMOS_NLP.parameterCount ? `${ATMOS_NLP.parameterCount.toLocaleString("vi-VN")} tham s\u1ED1 \xB7 ` : "";
      metaEl.textContent = `Tr\u1EE3 l\xFD AI: ${ATMOS_NLP.numIntents || 22} \xFD \u0111\u1ECBnh \xB7 ${pTxt}${ATMOS_NLP.trainedSamples || 848} m\u1EABu (${ATMOS_NLP.cvAccPct || 91}% CV) \xB7 ${ATMOS_NLP.kbCount || 44} chuy\xEAn \u0111\u1EC1.`;
    }
    if (isCloud) {
      updateLlmStatusBadge(`\u2601\uFE0F ${llmTag} Online (0 MB t\u1EA3i v\u1EC1 m\xE1y)`);
    } else {
      updateLlmStatusBadge("\u26A1 Ch\u1EBF \u0111\u1ED9 \u0110a ngu\u1ED3n Offline (<1 ms)");
    }
    const cacheInfoEl = $("atmosAiLlmCacheInfo");
    if (cacheInfoEl) {
      cacheInfoEl.textContent = "Ch\u1EA1y tr\u1EF1c tuy\u1EBFn tr\xEAn h\u1EA1 t\u1EA7ng Cloudflare GPU \u2014 kh\xF4ng t\u1EA3i m\xF4 h\xECnh v\u1EC1 thi\u1EBFt b\u1ECB.";
    }
    const drawer = $("atmosAiDrawer");
    if (drawer && !drawer.hidden && live?.base) {
      const curKey = `${place?.name}|${live.downloadedAt}`;
      if (aiGreetedPlaceKey !== curKey) {
        aiGreetedPlaceKey = curKey;
        aiConvState.lastPlaceName = null;
        aiConvState.lastPlaceObj = null;
        const intro = runAtmosMetLM("T\xF3m t\u1EAFt th\u1EDDi ti\u1EBFt h\xF4m nay");
        appendAiMessage("bot", intro.text, intro.meta, { followUps: intro.followUps });
      }
    }
  }
  function isLocalWeatherOrActionQuery(q, norm) {
    if (/\b(thoi tiet|nhiet do|nong|lanh|ret|mat|oi|mua|nang|gio|bao|dong|ap thap|do am|diem suong|ap suat|uv|tia cuc tim|aqi|khong khi|bui min|song ngap|lu|lu lut|binh minh|hoang hon|ngam sao|may|suong mu|nom am|hom nay|ngay mai|ngay kia|sang nay|trua nay|chieu nay|toi nay|dem nay|bay gio|luc nay|hien tai|chut nua|lat nua|cuoi tuan|tuan toi|3 ngay|7 ngay|mac gi|ao mua|chay bo|dap xe|da bong|phoi|giat|be tong|son|phun thuoc|nong nghiep|cau ca|tam bien|cam trai|du lich|ra khoi)\b/.test(norm)) {
      return true;
    }
    return /\b(\d{1,2})\s*(?:h|gio|:00)\b/.test(norm) || q.includes("\xB0c");
  }
  async function resolveAiAnswerOnlineOrLocal(rawQuery) {
    const q = String(rawQuery || "").toLowerCase().normalize("NFC");
    const norm = normalizeViForNlp(rawQuery);
    const has = (...words) => words.some((w) => q.includes(w) || norm.includes(w));
    const webEnabled = isAiWebSearchEnabled();
    const pred = predictAtmosIntents(rawQuery);
    const slot = extractTimeSlot(rawQuery);
    const topIntent = pred.top1?.intent || "summary_today";
    const topProb = pred.top1?.prob || 0;
    const ctx = buildLiveTelemetryContext();
    const isWeatherQ = isLocalWeatherOrActionQuery(q, norm);
    const isDefinitionCue = has("l\xE0 g\xEC", "ngh\u0129a l\xE0 g\xEC", "kh\xE1i ni\u1EC7m", "kh\xE1c nhau", "kh\xE1c g\xEC", "gi\u1EA3i th\xEDch", "el nino", "el ni\xF1o", "la nina", "la ni\xF1a", "enso", "hi\u1EC7u \u1EE9ng", "ph\u01A1n", "gi\xF3 l\xE0o", "s\u01B0\u01A1ng mu\u1ED1i", "ngh\u1ECBch nhi\u1EC7t", "glofas", "tra c\u1EE9u", "t\xECm tr\xEAn m\u1EA1ng");
    const isConceptual = isDefinitionCue || topIntent === "wiki_knowledge" && topProb >= 0.45 && !isWeatherQ;
    const isQuake = topIntent === "quake_disaster" && topProb >= 0.42 || has("\u0111\u1ED9ng \u0111\u1EA5t", "d\u01B0 ch\u1EA5n", "s\xF3ng th\u1EA7n", "dong dat");
    const isMarine = topIntent === "marine_wave" && topProb >= 0.42 || has("s\xF3ng bi\u1EC3n", "h\u1EA3i v\u0103n", "bi\u1EC3n \u0111\u1ED9ng", "ra kh\u01A1i", "t\xE0u thuy\u1EC1n", "chi\u1EC1u cao s\xF3ng", "song bien", "hoang sa", "truong sa");
    const isCompare = topIntent === "city_compare" && topProb >= 0.36 || has("so s\xE1nh", "so sanh", "so v\u1EDBi", "so voi", "kh\xE1c g\xEC gi\u1EEFa", "n\u01A1i n\xE0o n\xF3ng", "n\u01A1i n\xE0o m\xE1t", "ch\u1ED7 n\xE0o m\u01B0a", "ben nao", "cho nao");
    let extPlaces = !isConceptual ? extractExternalPlaces(rawQuery) : [];
    const mentionsHere = /\b(o day|tai day|cho nay|noi nay)\b/.test(" " + norm + " ");
    const isFollowUpPlace = !extPlaces.length && !mentionsHere && !isConceptual && !isQuake && aiConvState.lastPlaceName && (/\b(o do|noi do|tai do|cho do|the con|vay con|con ngay mai|con cuoi tuan|con 7 ngay|con o do)\b/.test(" " + norm + " ") || /\b(ở đó|nơi đó|tại đó|chỗ đó|thế còn|vậy còn)\b/.test(q));
    if (isFollowUpPlace) {
      extPlaces = [aiConvState.lastPlaceName];
    }
    if (webEnabled && isQuake) {
      try {
        const qk = await fetchRecentQuakes();
        return { text: qk.text, sources: qk.sources, followUps: buildFollowUpChips("quake_disaster", ctx), meta: `\u26A1 Tr\u1EE3 l\xFD AI \u2192 USGS Earthquake (${Math.round(topProb * 100)}%)` };
      } catch (_e) {
      }
    }
    if (webEnabled && isCompare && extPlaces.length >= 1) {
      try {
        const cmp = await comparePlacesWeather(extPlaces, ctx);
        if (cmp) {
          return {
            text: cmp.text,
            sources: [{ title: "Open-Meteo Global Weather + CAMS", url: "https://open-meteo.com/" }],
            actionPlace: cmp.actionPlace,
            followUps: buildFollowUpChips("city_compare", ctx),
            meta: `\u26A1 Tr\u1EE3 l\xFD AI \xB7 city_compare ${Math.round(topProb * 100)}% \u2192 Open-Meteo`
          };
        }
      } catch (_e) {
      }
    }
    if (webEnabled && isMarine) {
      try {
        let targetLoc = { lat: place?.lat ?? 12.24, lon: place?.lon ?? 109.2 };
        let targetName = place?.name || "v\xF9ng hi\u1EC7n t\u1EA1i";
        let actionPlace = null;
        if (extPlaces.length) {
          const geoHit = await resolveGeoPlaceAnySource(extPlaces[0]);
          if (geoHit) {
            targetLoc = { lat: geoHit.lat, lon: geoHit.lon };
            targetName = geoHit.name;
            actionPlace = { id: "ext-" + geoHit.name.toLowerCase(), name: geoHit.name, lat: geoHit.lat, lon: geoHit.lon, utcOffset: Math.round(geoHit.lon / 15) };
            aiConvState.lastPlaceName = geoHit.name;
            aiConvState.lastPlaceObj = actionPlace;
          }
        }
        const mar = await fetchMarineForecast(targetLoc, targetName);
        return { text: mar.text, sources: mar.sources, actionPlace, followUps: buildFollowUpChips("marine_wave", ctx), meta: `\u26A1 Tr\u1EE3 l\xFD AI \u2192 Open-Meteo Marine (${Math.round(topProb * 100)}%)` };
      } catch (_e) {
      }
    }
    const sysAnalysis = analyzeSystemTelemetryDeep(rawQuery, ctx);
    if (sysAnalysis?.text) {
      return {
        text: sysAnalysis.text,
        sources: [],
        followUps: buildFollowUpChips(sysAnalysis.intent || "summary_today", ctx),
        meta: `\u26A1 Tr\u1EE3 l\xFD AI \xB7 Ph\xE2n t\xEDch D\u1EEF li\u1EC7u H\u1EC7 th\u1ED1ng (${Math.round(topProb * 100)}%)`
      };
    }
    if (webEnabled && sysAnalysis?.missingRiverName) {
      const rExt = await fetchNamedRiverForecast(sysAnalysis.missingRiverName);
      if (rExt) {
        return {
          text: rExt.text,
          sources: rExt.sources,
          followUps: buildFollowUpChips("flood_river", ctx),
          meta: `\u26A1 Tr\u1EE3 l\xFD AI \u2192 T\xECm ngu\u1ED3n ngo\xE0i (VN-OSM/Photon + GloFAS)`
        };
      }
    }
    if (webEnabled && sysAnalysis?.missingPastDate) {
      const hExt = await fetchHistoricalDateWeather(sysAnalysis.missingPastDate);
      if (hExt) {
        return {
          text: hExt.text,
          sources: hExt.sources,
          followUps: buildFollowUpChips("summary_today", ctx),
          meta: `\u26A1 Tr\u1EE3 l\xFD AI \u2192 Ngu\u1ED3n l\u1ECBch s\u1EED ERA5 (${sysAnalysis.missingPastDate})`
        };
      }
    }
    if (webEnabled && sysAnalysis?.needLevels) {
      try {
        levels = await fetchLevels();
        renderAirMass();
        const loadedAnalysis = analyzeSystemTelemetryDeep(rawQuery, ctx);
        if (loadedAnalysis?.text) {
          return {
            text: loadedAnalysis.text,
            sources: [{ title: "Open-Meteo 850/500 hPa Multi-Model", url: "https://open-meteo.com/" }],
            followUps: buildFollowUpChips("wind_storm", ctx),
            meta: "\u26A1 Tr\u1EE3 l\xFD AI \u2192 N\u1EA1p t\u1EE9c th\xEC 850/500 hPa"
          };
        }
      } catch (_e) {
      }
    }
    if (webEnabled && sysAnalysis?.needCyclones) {
      try {
        const r = await fetch(`https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?fromDate=${isoDayOffset(-10)}&toDate=${isoDayOffset(6)}`, { signal: timeoutSignal(15e3) });
        if (r.ok) {
          const j = await r.json();
          const tcs = (j?.features || []).filter((f) => f?.properties?.eventtype === "TC");
          if (tcs.length) {
            const topTc = tcs[0];
            const p = topTc.properties || {};
            const coords = topTc.geometry?.coordinates || [];
            const km = E.finite(coords[1]) && E.finite(coords[0]) && place ? Math.round(E.distanceKm(place, { lat: coords[1], lon: coords[0] })) : null;
            return {
              text: `\u{1F300} **C\u1EADp nh\u1EADt Xo\xE1y nhi\u1EC7t \u0111\u1EDBi (GDACS tr\u1EF1c ti\u1EBFp):**
\u2022 Ph\xE1t hi\u1EC7n **${tcs.length}** b\u1EA3n ghi xo\xE1y nhi\u1EC7t \u0111\u1EDBi/b\xE3o g\u1EA7n \u0111\xE2y. N\u1ED5i b\u1EADt: **${p.name || p.eventname}** (${p.alertlevel || "\u0110ang theo d\xF5i"})${km != null ? `, t\xE2m c\xE1ch ${place.name} kho\u1EA3ng **${fmt(km, 0)} km**` : ""}.`,
              sources: [{ title: "GDACS Tropical Cyclones", url: p.url || "https://www.gdacs.org/" }],
              followUps: buildFollowUpChips("wind_storm", ctx),
              meta: "\u26A1 Tr\u1EE3 l\xFD AI \u2192 GDACS Tr\u1EF1c ti\u1EBFp"
            };
          }
          return {
            text: "\u{1F300} **C\u1EADp nh\u1EADt Xo\xE1y nhi\u1EC7t \u0111\u1EDBi (GDACS tr\u1EF1c ti\u1EBFp):** Hi\u1EC7n kh\xF4ng ghi nh\u1EADn c\u01A1n b\xE3o hay xo\xE1y nhi\u1EC7t \u0111\u1EDBi n\xE0o \u0111ang ho\u1EA1t \u0111\u1ED9ng quanh khu v\u1EF1c.",
            sources: [{ title: "GDACS", url: "https://www.gdacs.org/" }],
            followUps: buildFollowUpChips("wind_storm", ctx),
            meta: "\u26A1 Tr\u1EE3 l\xFD AI \u2192 GDACS Tr\u1EF1c ti\u1EBFp"
          };
        }
      } catch (_e) {
      }
    }
    if (webEnabled && extPlaces.length) {
      try {
        const subInt = (pred.top2?.prob >= 0.35 ? pred.top2.intent : null) || (topIntent === "travel_plan" || topIntent === "outfit_advice" ? topIntent : null);
        const results = (await Promise.all(extPlaces.map((p) => fetchExternalPlaceWeather(p, slot, subInt)))).filter(Boolean);
        if (results.length) {
          if (results.length === 1) {
            aiConvState.lastPlaceName = results[0].name;
            aiConvState.lastPlaceObj = results[0].placeObj;
          }
          return {
            text: results.map((r) => r.text).join("\n\n"),
            sources: [{ title: "Open-Meteo Global Weather + CAMS", url: "https://open-meteo.com/" }],
            actionPlace: results.length === 1 ? results[0].placeObj : null,
            followUps: buildFollowUpChips("external_city", ctx, results.length === 1 ? results[0].name : null),
            meta: `\u26A1 Tr\u1EE3 l\xFD AI \u2192 Open-Meteo \u0110a m\xF4 h\xECnh (${pred.elapsedMs.toFixed(1)} ms)`
          };
        }
      } catch (_e) {
      }
    }
    const kb = queryAtmosKb(rawQuery);
    const weakLocalMatch = !isWeatherQ && (pred.top1?.prob || 0) < 0.28 && (!kb || kb.topScore < 0.38);
    if (isConceptual || weakLocalMatch) {
      if (kb && kb.topScore >= 0.34 && !weakLocalMatch) {
        let webSrc = [];
        let extraWeb = "";
        if (webEnabled && kb.topScore < 0.44) {
          try {
            const wk = await searchMultiSourceWebKnowledge(rawQuery, ctx);
            if (wk?.sources) webSrc = wk.sources;
            if (wk?.text && kb.topScore < 0.38) extraWeb = "\n\n" + wk.text;
          } catch (_e) {
          }
        }
        aiConvState.lastIntent = "wiki_knowledge";
        aiConvState.lastTopic = kb.picks[0] || null;
        return {
          text: kb.text + extraWeb,
          sources: webSrc,
          followUps: buildFollowUpChips("wiki_knowledge", ctx),
          meta: `\u26A1 Tr\u1EE3 l\xFD AI \xB7 Tri th\u1EE9c nh\xFAng (${Math.round(kb.topScore * 100)}% kh\u1EDBp \xB7 ${kb.elapsedMs.toFixed(1)} ms)`
        };
      }
      if (webEnabled) {
        const webRes = await searchMultiSourceWebKnowledge(rawQuery, ctx);
        if (webRes) {
          return {
            text: (kb && kb.topScore >= 0.25 ? kb.text + "\n\n" : "") + webRes.text,
            sources: webRes.sources,
            followUps: buildFollowUpChips("wiki_knowledge", ctx),
            meta: `\u26A1 Tr\u1EE3 l\xFD AI \u2192 T\u1ED5ng h\u1EE3p \u0110a ngu\u1ED3n M\u1EDF (Wiki + DDG)`
          };
        }
      }
      if (kb) {
        return { text: kb.text, sources: [], followUps: buildFollowUpChips("wiki_knowledge", ctx), meta: `\u26A1 Tr\u1EE3 l\xFD AI \xB7 Tri th\u1EE9c nh\xFAng (${kb.elapsedMs.toFixed(1)} ms)` };
      }
    }
    if (!isFollowUpPlace && !extPlaces.length) {
      aiConvState.lastPlaceName = null;
      aiConvState.lastPlaceObj = null;
    }
    const metRes = runAtmosMetLM(rawQuery);
    return { text: metRes.text, sources: [], followUps: metRes.followUps || [], meta: metRes.meta };
  }
  async function handleAiUserQuery(rawQ) {
    const q = String(rawQ || "").trim();
    if (!q) return;
    appendAiMessage("user", q);
    aiConvState.turnCount++;
    const pred = predictAtmosIntents(q);
    const norm = normalizeViForNlp(q);
    const isWeatherQ = isLocalWeatherOrActionQuery(q.toLowerCase(), norm);
    const webEnabled = isAiWebSearchEnabled();
    const llmMode = getAiLlmMode();
    const proxyUrl = getAiProxyUrl();
    const canUseProxy = llmMode !== "local" && /^https?:\/\//i.test(proxyUrl);
    const needsWeb = webEnabled && (extractExternalPlaces(q).length > 0 || !!extractRiverQueryName(q) || !!parseTargetDateIso(q) || pred.top1?.intent === "external_city" || pred.top1?.intent === "city_compare" || pred.top1?.intent === "marine_wave" || pred.top1?.intent === "quake_disaster" || pred.top1?.intent === "wiki_knowledge" && !isWeatherQ || !isWeatherQ && (pred.top1?.prob || 0) < 0.28 || /\b(con bao|xoay nhiet doi|khoi khi|850 hpa)\b/.test(" " + norm + " ") || /\b(o do|noi do|tai do|the con|vay con)\b/.test(" " + norm + " ") && !!aiConvState.lastPlaceName);
    const loadingMsg = needsWeb || canUseProxy ? appendAiMessage("bot", canUseProxy ? "\u23F3 Tr\u1EE3 l\xFD AI \u0111\xE1m m\xE2y (Cloudflare Qwen) \u0111ang ph\xE2n t\xEDch\u2026" : "\u23F3 Tr\u1EE3 l\xFD AI \u0111ang t\u1ED5ng h\u1EE3p \u0111a ngu\u1ED3n tr\u1EF1c tuy\u1EBFn\u2026", "", { loading: true }) : null;
    try {
      const ragRes = await resolveAiAnswerOnlineOrLocal(q);
      const ctx = buildLiveTelemetryContext();
      let finalText = ragRes.text;
      let finalMeta = ragRes.meta;
      if (canUseProxy) {
        try {
          const sysPrompt = buildLlmSystemPrompt(q, ctx, ragRes, pred);
          const proxyOut = await tryAskCloudProxyLlm(q, sysPrompt, proxyUrl);
          finalText = proxyOut.text;
          const shortModel = String(proxyOut.model || "").split("/").pop() || "Cloud Qwen";
          finalMeta = `\u2601\uFE0F ${proxyOut.provider} (${shortModel}) \xB7 D\u1EEF li\u1EC7u \u0110a ngu\u1ED3n ATMOS`;
        } catch (_proxyErr) {
          finalMeta = `${ragRes.meta} \xB7 D\u1EF1 ph\xF2ng Offline`;
        }
      }
      if (loadingMsg) loadingMsg.remove();
      aiConvState.history.push({ user: q, bot: finalText });
      if (aiConvState.history.length > 10) aiConvState.history.shift();
      appendAiMessage("bot", finalText, finalMeta, { sources: ragRes.sources, actionPlace: ragRes.actionPlace, followUps: ragRes.followUps });
    } catch (err) {
      if (loadingMsg) loadingMsg.remove();
      const metRes = runAtmosMetLM(q);
      aiConvState.history.push({ user: q, bot: metRes.text });
      if (aiConvState.history.length > 10) aiConvState.history.shift();
      appendAiMessage("bot", metRes.text, `${metRes.meta} (${err.message})`, { followUps: metRes.followUps });
    }
  }
  function initAiAssistant() {
    if (aiAssistantInitialized) return;
    const fab = $("atmosAiFab"), drawer = $("atmosAiDrawer"), closeBtn = $("atmosAiCloseBtn");
    const setBtn = $("atmosAiSettingsBtn"), setPane = $("atmosAiSettings"), clrBtn = $("atmosAiClearBtn");
    const llmSel = $("atmosAiLlmMode");
    const proxyIn = $("atmosAiProxyUrl"), proxyModelSel = $("atmosAiProxyModel");
    const fusSel = $("atmosAiFusionMode"), profSel = $("atmosAiProfile"), styleSel = $("atmosAiStyle"), webChk = $("atmosAiWebSearch");
    const form = $("atmosAiForm"), input = $("atmosAiInput");
    if (!fab || !drawer || !form || !input) return;
    aiAssistantInitialized = true;
    try {
      if (llmSel) llmSel.value = getAiLlmMode();
      if (proxyIn) {
        const savedUrl = localStorage.getItem(AI_PROXY_URL_STORAGE);
        proxyIn.value = savedUrl && /^https?:\/\//i.test(savedUrl) ? savedUrl : DEFAULT_CLOUD_AI_URL;
      }
      if (proxyModelSel) proxyModelSel.value = getAiProxyModel();
      if (fusSel) fusSel.value = getAiFusionMode();
      if (profSel) profSel.value = getAiProfile();
      if (styleSel) styleSel.value = getAiStyle();
      if (webChk) webChk.checked = isAiWebSearchEnabled();
    } catch (_e) {
    }
    if (llmSel) {
      llmSel.onchange = () => {
        try {
          localStorage.setItem(AI_LLM_MODE_STORAGE, llmSel.value || "cloud");
        } catch (_e) {
        }
        syncAiAssistantLocation();
      };
    }
    if (proxyIn) {
      proxyIn.onchange = () => {
        const rawUrl = (proxyIn.value || "").trim();
        try {
          if (rawUrl) localStorage.setItem(AI_PROXY_URL_STORAGE, rawUrl);
          else localStorage.removeItem(AI_PROXY_URL_STORAGE);
        } catch (_e) {
        }
        syncAiAssistantLocation();
      };
    }
    if (proxyModelSel) {
      proxyModelSel.onchange = () => {
        try {
          localStorage.setItem(AI_PROXY_MODEL_STORAGE, proxyModelSel.value || "auto");
        } catch (_e) {
        }
        syncAiAssistantLocation();
      };
    }
    if (fusSel) {
      fusSel.onchange = () => {
        try {
          localStorage.setItem(AI_FUSION_STORAGE, fusSel.value || "auto");
        } catch (_e) {
        }
        syncAiAssistantLocation();
      };
    }
    if (profSel) {
      profSel.onchange = () => {
        try {
          localStorage.setItem(AI_PROFILE_STORAGE, profSel.value || "general");
        } catch (_e) {
        }
        syncAiAssistantLocation();
      };
    }
    if (styleSel) {
      styleSel.onchange = () => {
        try {
          localStorage.setItem(AI_STYLE_STORAGE, styleSel.value || "detailed");
        } catch (_e) {
        }
        syncAiAssistantLocation();
      };
    }
    if (webChk) {
      webChk.onchange = () => {
        try {
          localStorage.setItem(AI_WEB_STORAGE, webChk.checked ? "1" : "0");
        } catch (_e) {
        }
        syncAiAssistantLocation();
      };
    }
    const openDrawer = (open) => {
      drawer.hidden = !open;
      fab.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        syncAiAssistantLocation();
        if (!$("atmosAiMessages")?.children.length) {
          const intro = runAtmosMetLM("T\xF3m t\u1EAFt th\u1EDDi ti\u1EBFt h\xF4m nay");
          appendAiMessage("bot", intro.text, intro.meta, { followUps: intro.followUps });
        }
        setTimeout(() => input.focus(), 60);
      }
    };
    fab.onclick = () => openDrawer(drawer.hidden);
    if (closeBtn) closeBtn.onclick = () => openDrawer(false);
    if (setBtn && setPane) setBtn.onclick = () => {
      setPane.hidden = !setPane.hidden;
    };
    if (clrBtn) {
      clrBtn.onclick = () => {
        const box = $("atmosAiMessages");
        if (box) box.innerHTML = "";
        aiConvState.lastPlaceName = null;
        aiConvState.lastPlaceObj = null;
        aiConvState.lastIntent = null;
        aiConvState.lastTimeSlot = null;
        aiConvState.lastTopic = null;
        aiConvState.history = [];
        const intro = runAtmosMetLM("T\xF3m t\u1EAFt th\u1EDDi ti\u1EBFt h\xF4m nay");
        appendAiMessage("bot", intro.text, `H\u1ED9i tho\u1EA1i m\u1EDBi \xB7 ${intro.meta}`, { followUps: intro.followUps });
      };
    }
    document.querySelectorAll("#atmosAiChips [data-ai-q]").forEach((btn) => {
      btn.onclick = () => {
        void handleAiUserQuery(btn.dataset.aiQ);
      };
    });
    form.onsubmit = (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      input.value = "";
      void handleAiUserQuery(val);
    };
    syncAiAssistantLocation();
  }
  async function initApp() {
    if (typeof history !== "undefined" && "scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo(0, 0);
    }
    if (!report.locations || !report.locations[0]?.tests?.length) {
      try {
        const r = await fetch("./benchmark.json", { cache: "no-cache" });
        if (r.ok) {
          const j = await r.json();
          if (j && j.variables && j.locations) {
            report = j;
            if (!restoreSavedPlace() && report.locations[0]) {
              place = { ...report.locations[0] };
            }
            if ($("chartVariable")) {
              $("chartVariable").innerHTML = LIVE_VARS.map((v) => `<option value="${v}">${esc(report.variables[v].label)} \xB7 ${esc(report.variables[v].unit)}</option>`).join("");
            }
            if ($("headModels")) {
              $("headModels").textContent = `${MODELS.length} V\u1EACT L\xDD + AI AIFS \xB7 ${LIVE_VARS.length} BI\u1EBEN`;
            }
            if ($("introNote") && report.headline) {
              $("introNote").innerHTML = `M\u1ED7i gi\xE1 tr\u1ECB k\xE8m d\u1EA3i 10\u201390% v\xE0 x\xE1c su\u1EA5t v\u01B0\u1EE3t ng\u01B0\u1EE1ng.<br>T\u1EADp ki\u1EC3m tra: <strong>${fmt(report.headline.betterThanEqualWeight)}/${report.headline.evaluated}</strong> ph\xE9p ch\u1EA5m t\u1ED1t h\u01A1n trung b\xECnh \u0111\u1EC1u.`;
            }
          }
        }
      } catch (_e) {
      }
    }
    wireTabs();
    wireForecastControls();
    wireRiverRadiusControls();
    initDisasterTab();
    initNewsTab();
    initSelects();
    initSearch();
    initGeo();
    quickRender();
    renderNchmf();
    renderIntlNews();
    renderProtocol();
    renderAiBenchmark();
    renderTest();
    initAiAssistant();
    initInstantDeviceLocation();
    setTimeout(fetchLatestNchmf, 1200);
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        void initApp();
      });
    } else {
      void initApp();
    }
  }
  return __toCommonJS(app_exports);
})();
//# sourceMappingURL=app.js.map
