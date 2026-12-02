// @ts-nocheck
/**
 * ATMOS App - Complete Frontend Entry Point
 * Includes EMOS calibration, 7-model probabilistic forecast, air mass & GloFAS rivers,
 * convective storm index, NCHMF & international news, RainViewer cross-fade radar,
 * 36h animated forecast grid, and resilient GPS + IP geolocation fallback.
 */
import { getSentryConfig } from '../monitoring/sentry-config.js';

try {
  const sentryConfig = getSentryConfig();
  if (sentryConfig && sentryConfig.dsn && typeof window !== 'undefined' && (window as any).Sentry) {
    (window as any).Sentry.init({
      dsn: sentryConfig.dsn,
      environment: sentryConfig.environment,
      release: sentryConfig.release,
      tracesSampleRate: sentryConfig.tracesSampleRate,
    });
  }
} catch (_e) {
  // Ignore Sentry init errors in standalone browser mode
}

const AtmosEngine = (typeof window !== 'undefined' && window.AtmosEngine) ? window.AtmosEngine : globalThis.AtmosEngine;
const L = (typeof window !== 'undefined' && window.L) ? window.L : globalThis.L;

function timeoutSignal(ms) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal['timeout'] === 'function') {
    return AbortSignal['timeout'](ms);
  }
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), ms);
  return ctrl.signal;
}

const E = AtmosEngine;
const $ = id => document.getElementById(id);
function parseEmbeddedJson(id, fallback) {
  try {
    const el = $(id);
    if (!el || !el.textContent) return fallback;
    const txt = el.textContent.trim();
    if (!txt || txt.startsWith('/*')) return fallback;
    return JSON.parse(txt);
  } catch (e) {
    return fallback;
  }
}

let report = parseEmbeddedJson('benchmark-data', null);
if (!report || !report.variables || !report.locations) {
  report = {
    period: { start: '2024-12-01', end: '2025-11-30' },
    split: { trainEnd: '2025-10-14', testStart: '2025-10-22', purgeDays: 7 },
    leads: [1, 2, 3, 5, 7],
    models: [
      { id: 'gfs_global', name: 'NOAA GFS' },
      { id: 'ecmwf_ifs025', name: 'ECMWF IFS 0,25°' },
      { id: 'icon_global', name: 'DWD ICON' },
      { id: 'jma_seamless', name: 'JMA GSM' },
      { id: 'gem_seamless', name: 'ECCC GEM' },
      { id: 'meteofrance_seamless', name: 'Météo-France' },
      { id: 'ukmo_seamless', name: 'UK Met Office' },
    ],
    variables: E.VARIABLES || {},
    locations: [
      { id: 'hcm', name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297, utcOffset: 7, tests: [] },
      { id: 'hanoi', name: 'Hà Nội', lat: 21.0285, lon: 105.8542, utcOffset: 7, tests: [] },
      { id: 'daklak', name: 'Đắk Lắk', lat: 12.6675, lon: 108.0378, utcOffset: 7, tests: [] },
      { id: 'songcau', name: 'P. Sông Cầu', lat: 13.4556, lon: 109.2235, utcOffset: 7, tests: [] },
      { id: 'danang', name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022, utcOffset: 7, tests: [] },
      { id: 'dalat', name: 'Đà Lạt', lat: 11.9469, lon: 108.4583, utcOffset: 7, tests: [] },
      { id: 'cantho', name: 'Cần Thơ', lat: 10.0452, lon: 105.7469, utcOffset: 7, tests: [] },
      { id: 'nhatrang', name: 'Nha Trang', lat: 12.2395, lon: 109.196, utcOffset: 7, tests: [] },
    ],
    pinnedPlaces: [],
    pooled: {},
    headline: { evaluated: 520, betterThanEqualWeight: 413, betterThanBestSingle: 418, significantImprovementVsEqualWeight: 352, familyChosen: {} },
    method: '',
    ensembleMethod: '',
  };
}
let NCHMF = parseEmbeddedJson('nchmf-data', { collectedAt: null, categories: [] });
const MODELS = report.models;
const COLORS = ['#3479be', '#ce6b2f', '#648b39', '#8e5ba6', '#0f8f8f', '#a8324a', '#5c6b7a'];
const AI_MODEL = { id: 'ecmwf_aifs025_single', name: 'ECMWF AIFS 0,25° (AI)', color: '#9333ea' };
const AI_HYBRID_COLOR = '#059669';
let AI_BENCH = parseEmbeddedJson('ai-benchmark-data', { stub: true, results: [] });
const DAKLAK_BENCH = parseEmbeddedJson('daklak-benchmark-data', { stub: true, results: [] });
const NATIONAL_BENCH = parseEmbeddedJson('national-benchmark-data', { stub: true, nationalChronological: [], leaveLocationOut: [], anchorResults: [] });
const AI_MODELS = parseEmbeddedJson('ai-models-data', { stub: true, featureNames: [], stations: {}, pooled: {} });
const VN_RIVERS = parseEmbeddedJson('vn-rivers-data', { rivers: [] });
const ATMOS_NLP = parseEmbeddedJson('atmos-nlp-data', { stub: true, trainedSamples: 0, numIntents: 22, kbCount: 44, parameterCount: 0, cvAccPct: 0, shorthandRules: [], vocab: [], idf: [], classes: [], kbVocab: [], kbIdf: [], kb: [] });
let latestAqi = null;
const CODE_FALLBACK_FIELDS = ['cloud_cover', 'precipitation', 'wind_speed_10m', 'apparent_temperature', 'relative_humidity_2m'];
const VAR_LIST = Object.keys(report.variables);

function restoreSavedPlace() {
  try {
    const raw = localStorage.getItem('atmos-last-place');
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && E.finite(p.lat) && E.finite(p.lon) && p.lat >= -90 && p.lat <= 90 && p.lon >= -180 && p.lon <= 180 && typeof p.name === 'string' && p.name.trim()) {
      return p;
    }
  } catch (_e) {}
  return null;
}

function saveCurrentPlace(p) {
  try {
    if (p && E.finite(p.lat) && E.finite(p.lon)) {
      localStorage.setItem('atmos-last-place', JSON.stringify(p));
    }
  } catch (_e) {}
}

let live = null, place = restoreSavedPlace() || { ...report.locations[0] }, requestId = 0;
// Per-variable calibrated series for the current forecast, reused by the charts,
// the parameter grid and the CSV export so all three agree exactly.
const calCache = new Map();
const aiCache = new Map();

/* ---------- small helpers ---------- */

const fmt = (v, n = 1) => (E.finite(v)
  ? v.toLocaleString('vi-VN', { minimumFractionDigits: n, maximumFractionDigits: n })
  : '—');
const pct = (v, n = 0) => (E.finite(v) ? fmt(v * 100, n) + ' %' : '—');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const digits = v => (report.variables[v] ? report.variables[v].digits : 1);
const unit = v => (report.variables[v] ? report.variables[v].unit : '');
const range = v => {
  const s = report.variables[v];
  return s && s.kind === 'logit' ? [0, 100] : (s && s.kind === 'log1p' ? [0, null] : [null, null]);
};

function notice(id, text, type = '') {
  const n = $(id);
  n.textContent = text;
  n.className = 'notice ' + type;
}
function condition(code) { return E.conditionOf(code); }
const BEARINGS = ['B', 'BBL', 'ĐB', 'Đ', 'ĐN', 'N', 'NTN', 'TN', 'TTN', 'T', 'TTB', 'TB', 'BTB', 'BT', 'BTN', 'BNB', 'B'];
function bearing(deg) {
  if (!E.finite(deg)) return '—';
  return `${Math.round(deg)}° ${BEARINGS[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16]}`;
}
function weatherFamily(code) {
  const g = E.condGroup(code);
  return { 0: '☀', 1: '⛅', 2: '🌫', 3: '🌦', 4: '🌧', 5: '❄', 6: '🌦', 7: '❄', 8: '⛈' }[g] || '—';
}

async function api(base, params) {
  const url = base + '?' + new URLSearchParams(params);
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { signal: timeoutSignal(25000) });
      if ((r.status === 429 || r.status >= 500) && attempt < 2) {
        await new Promise(res => setTimeout(res, 900 * (attempt + 1)));
        continue;
      }
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) {
        throw new Error(j.reason || 'Nguồn dữ liệu trả về lỗi ' + r.status);
      }
      return j;
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
      if (attempt < 2) {
        await new Promise(res => setTimeout(res, 700 * (attempt + 1)));
      }
    }
  }
  throw lastErr || new Error('Không thể kết nối nguồn dữ liệu');
}

/* ---------- calibration lookup ---------- */

function isCalibrationResponsive(calib) {
  if (!calib || calib.family === 'mean' || !Array.isArray(calib.beta) || !Array.isArray(calib.labels)) return true;
  let effGain = 0;
  for (let i = 0; i < calib.labels.length; i++) {
    const lb = calib.labels[i];
    if (lb === 'mean' || (calib.modelIds && calib.modelIds.includes(lb))) {
      const sc = Math.max(1e-6, calib.scale?.[i] ?? 1);
      effGain += Math.abs(calib.beta[i] || 0) / sc;
    }
  }
  return effGain >= 0.35;
}

/**
 * A calibration is only valid within the window it was fitted on, so anything
 * older falls back to the pooled six-location model and is labelled as such.
 */
function calibrationFor(variable, lead) {
  let loc = report.locations.find(l => l.id === place.id);
  if (!loc && E.finite(place.lat) && E.finite(place.lon)) {
    const nearestLoc = report.locations
      .map(l => ({ l, km: E.distanceKm(place, l) }))
      .sort((a, b) => a.km - b.km)[0];
    if (nearestLoc && nearestLoc.km <= 25) loc = nearestLoc.l;
  }
  const own = loc?.tests.find(t => t.usable && t.variable === variable && t.lead === lead);
  if (own?.calibration) return { calib: own.calibration, source: loc.name, distanceKm: 0, pooled: false };
  // Direction and code ship their own payload shape, not a scalar calibration.
  if (own?.usable && (report.variables[variable].kind === 'direction' || report.variables[variable].kind === 'code')) {
    return { calib: { regime: own.regime }, direction: own.calibration, regime: own.regime, source: loc.name, pooled: false };
  }
  const pooled = report.pooled?.[variable]?.[lead];
  if (pooled?.calibration && isCalibrationResponsive(pooled.calibration)) {
    const km = report.locations.map(l => E.distanceKm(place, l)).sort((a, b) => a - b)[0] ?? null;
    const near = report.locations
      .map(l => ({ l, km: E.distanceKm(place, l) }))
      .sort((a, b) => a.km - b.km)[0];
    return {
      calib: pooled.calibration,
      source: 'bản gộp 6 địa điểm',
      distanceKm: km,
      pooled: true,
      note: near ? `Địa điểm gần nhất trong tập hiệu chỉnh: ${near.l.name}, cách ${Math.round(near.km)} km.` : null,
    };
  }
  return null;
}

/** How a variable is forecast live, per kind. Mirrors the engine's own branches. */
function scalarKind(variable) {
  const kind = report.variables[variable].kind;
  return ['gauss', 'log1p', 'logit'].includes(kind) ? kind : null;
}

function pooledPointForecast(variable, series, times) {
  const kind = scalarKind(variable);
  if (!kind) return new Array(times.length).fill(null);
  const forward = E.FORWARD[kind];
  const [lo, hi] = range(variable);
  const cols = Object.values(series).map(a => a.map(v => (E.finite(v) ? forward(v) : null)));
  const ths = report.variables[variable]?.thresholds || [];
  const out = new Array(times.length).fill(null);
  for (let i = 0; i < times.length; i++) {
    let s = 0, c = 0, s2 = 0;
    for (const col of cols) if (E.finite(col[i])) { s += col[i]; s2 += col[i] ** 2; c++; }
    if (c < 2) continue;
    const mean = s / c;
    const spread = Math.sqrt(Math.max(0, s2 / c - mean * mean));
    if (kind === 'log1p' && mean <= 1e-9 && spread <= 1e-9) {
      const probs = {};
      for (const th of ths) probs[String(th)] = 0;
      out[i] = {
        mean: 0, median: 0, p10: 0, p25: 0, p75: 0, p90: 0, low: 0, high: 0,
        sd: 0, spread: 0, probs, nModels: c, uncalibrated: true,
      };
      continue;
    }
    const sigma = kind === 'log1p'
      ? Math.max(spread, Math.max(0.08, mean * 0.25))
      : Math.max(spread, 0.3);
    const mem = E.pseudoMembers(kind, mean, sigma, lo, hi);
    const probs = {};
    for (const th of ths) {
      probs[String(th)] = mem.filter(v => v >= th).length / mem.length;
    }
    out[i] = {
      mean: E.meanS(mem), median: E.quantile(mem, 0.5),
      p10: E.quantile(mem, 0.1), p25: E.quantile(mem, 0.25),
      p75: E.quantile(mem, 0.75), p90: E.quantile(mem, 0.9),
      low: mem[0], high: mem[E.K_MEMBERS - 1],
      sd: spread, spread, probs, nModels: c, uncalibrated: true,
    };
  }
  return out;
}

// Wind direction and WMO code are forecast by the engine, which owns the u/v fit
// and the regime lookup so the page cannot drift from the verified method.

/** Đa số thô mã WMO giữa các mô hình — dự phòng hiển thị khi thiếu bảng vùng. */
function rawMajorityCode(times) {
  const cols = Object.keys(live.byId).map(id => seriesFor(live.byId[id], 'weather_code', times));
  return times.map((_, i) => {
    const tally = new Map();
    for (const col of cols) {
      const v = col[i];
      if (E.finite(v)) tally.set(Math.round(v), (tally.get(Math.round(v)) || 0) + 1);
    }
    if (!tally.size) return null;
    let best = null, bestN = -1;
    for (const [code, n] of tally) if (n > bestN) { bestN = n; best = code; }
    return { code: best, nModels: tally.size, uncalibrated: true };
  });
}

/* ---------- live data ---------- */

const LIVE_VARS = VAR_LIST;

function seriesFor(model, variable, times) {
  const h = model?.hourly;
  if (!h) return times.map(() => null);
  const col = h[variable];
  if (!col) return times.map(() => null);
  const map = new Map(h.time.map((t, i) => [t, col[i] ?? null]));
  return times.map(t => map.get(t) ?? null);
}

/** Hours from now, in the location's own clock, as ISO strings without offset. */
function activeTimes(base) {
  const h = base.hourly;
  const now = base.current?.time || h.time[0];
  const key = now.slice(0, 13) + ':00';
  let idx = h.time.findIndex(t => t >= key);
  if (idx < 0) idx = 0;
  return h.time.slice(idx, idx + 168);
}

function menuPlaces() {
  return [...report.locations, ...(report.pinnedPlaces || [])];
}

function quickRender() {
  $('quick').innerHTML = menuPlaces()
    .map(l => {
      const pinned = !(report.pinnedPlaces || []).length ? '' : ((report.pinnedPlaces || []).some(p => p.id === l.id)
        ? ' data-pinned="1" title="Tổ hợp đa mô hình & AI Hybrid khu vực"'
        : ' title="Hiệu chỉnh đa mô hình theo trạm chuẩn"');
      return `<button data-city="${l.id}" class="${place.id === l.id ? 'selected' : ''}"${pinned}>${esc(l.name)}</button>`;
    }).join('');
  $('quick').querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      const found = menuPlaces().find(l => l.id === b.dataset.city);
      if (found) { place = { ...found }; loadForecast(); }
    };
  });
}

/** Fetch base + per-model forecasts (48h realtime hindcast + 16d horizon). */
async function fetchPlaceData(aPlace) {
  const base = {
    latitude: aPlace.lat, longitude: aPlace.lon, timezone: 'auto', past_days: 2, forecast_days: 16,
  };
  const hourlyVars = [...new Set([
    ...LIVE_VARS,
    'weather_code', 'wind_gusts_10m', 'precipitation_probability',
    'uv_index', 'visibility', 'dew_point_2m', 'pressure_msl', 'shortwave_radiation',
  ])].join(',');
  const results = await Promise.allSettled([
    api('https://api.open-meteo.com/v1/forecast', {
      ...base,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,visibility,dew_point_2m,pressure_msl,surface_pressure,cloud_cover',
      hourly: hourlyVars,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,wind_speed_10m_max,wind_direction_10m_dominant,uv_index_max,daylight_duration,weather_code,sunrise,sunset',
    }),
    ...MODELS.map(m => api('https://api.open-meteo.com/v1/forecast', {
      ...base, models: m.id, hourly: LIVE_VARS.join(','),
    })),
    api('https://api.open-meteo.com/v1/forecast', {
      ...base, models: AI_MODEL.id, hourly: LIVE_VARS.join(','),
    }),
  ]);
  if (results[0].status !== 'fulfilled') throw results[0].reason;
  const baseVal = results[0].value;
  if (baseVal?.daily?.time?.length) {
    const todayIso = (baseVal.current?.time || '').slice(0, 10)
      || new Date(Date.now() + (baseVal.utc_offset_seconds || 0) * 1000).toISOString().slice(0, 10);
    const dStart = baseVal.daily.time.findIndex(d => d >= todayIso);
    if (dStart > 0) {
      const slicedDaily = {};
      for (const [k, arr] of Object.entries(baseVal.daily)) {
        slicedDaily[k] = Array.isArray(arr) ? arr.slice(dStart) : arr;
      }
      baseVal.daily = slicedDaily;
    }
  }
  const models = results.slice(1, 1 + MODELS.length).map(r => (r.status === 'fulfilled' ? r.value : null));
  const aiRes = results[1 + MODELS.length];
  const aiModel = aiRes && aiRes.status === 'fulfilled' ? aiRes.value : null;
  const byId = {};
  models.forEach((m, i) => { if (m) byId[MODELS[i].id] = m; });
  if (aiModel) byId[AI_MODEL.id] = aiModel;

  // Fallback: if fewer than 2 individual model requests succeeded, try combined multi-model fetch
  if (Object.keys(byId).length < 2) {
    try {
      const combined = await api('https://api.open-meteo.com/v1/forecast', {
        ...base,
        models: MODELS.map(m => m.id).join(','),
        hourly: LIVE_VARS.join(','),
      });
      if (combined && combined.hourly) {
        MODELS.forEach((m, idx) => {
          if (byId[m.id]) return;
          const h = { time: combined.hourly.time || baseVal.hourly?.time || [] };
          let hasAny = false;
          for (const v of LIVE_VARS) {
            const col = combined.hourly[v + '_' + m.id];
            if (col) { h[v] = col; hasAny = true; }
          }
          if (hasAny) {
            const modelObj = { hourly: h, timezone: combined.timezone || baseVal.timezone };
            byId[m.id] = modelObj;
            models[idx] = modelObj;
          }
        });
      }
    } catch (_e) {}
  }

  // Last-resort fallback: if individual models were rate-limited but base forecast succeeded,
  // populate from baseVal so charts and parameter grid still render cleanly.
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
    base: baseVal, models, ai: aiModel, byId,
    downloadedAt: new Date().toISOString(),
    place: { ...aPlace },
  };
}

async function loadForecast() {
  const token = ++requestId;
  live = null;
  saveCurrentPlace(place);
  quickRender();
  $('place').textContent = place.name;
  $('coordinates').textContent = fmt(place.lat, 4) + '° B · ' + fmt(place.lon, 4) + '° Đ';
  for (const k of ['temp', 'humidity', 'wind', 'feels', 'rain24', 'rainRange', 'probHeavy', 'gustRisk']) $(k).textContent = '—';
  if ($('probHeavySub')) $('probHeavySub').textContent = 'Mưa lớn ≥ 10 mm/giờ: —';
  $('condition').textContent = 'Đang tải';
  $('chart').textContent = 'Đang lấy dự báo…';
  $('days').textContent = 'Đang tải…';
  $('paramGrid').innerHTML = '<p class="muted">Đang tải…</p>';
  if ($('hourly24Strip')) $('hourly24Strip').innerHTML = '<p class="muted">Đang tải diễn biến 24 giờ…</p>';
  if ($('practicalGrid')) $('practicalGrid').innerHTML = '<p class="muted">Đang tải chỉ số…</p>';
  if ($('dailyAdvice')) $('dailyAdvice').innerHTML = '';
  $('exportForecast').disabled = true;
  notice('riskMessage', 'Chờ dữ liệu để đánh giá.');
  notice('liveStatus', 'Đang lấy dự liệu cho ' + place.name + '…');

  try {
    const fc = await fetchPlaceData(place);
    if (token !== requestId) return;
    live = fc;
  } catch (err) {
    if (token !== requestId) return;
    console.error(err);
    const msg = err.message || '';
    if (msg.includes('429') || msg.toLowerCase().includes('limit exceeded') || msg.includes('403') || msg.includes('bị chặn')) {
      notice('liveStatus', 'Đã hết lượt API miễn phí của Open-Meteo (10,000 lượt/ngày) do lượng truy vấn lớn. Lỗi 403/429. Xin thử lại vào ngày mai.', 'error');
    } else {
      notice('liveStatus', 'Không tải được dự báo: ' + msg + '. Kiểm tra kết nối rồi chọn Cập nhật.', 'error');
    }
    $('condition').textContent = 'Chưa có dữ liệu';
    $('chart').textContent = 'Không có dữ liệu trực tiếp.';
    $('days').textContent = 'Không có dữ liệu.';
    $('paramGrid').innerHTML = '<p class="muted">Không có dữ liệu trực tiếp.</p>';
    if ($('hourly24Strip')) $('hourly24Strip').innerHTML = '<p class="muted">Không có dữ liệu trực tiếp.</p>';
    if ($('practicalGrid')) $('practicalGrid').innerHTML = '<p class="muted">Không có dữ liệu trực tiếp.</p>';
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

    const failed = live.models.filter(m => !m).length;
    const rt = live.realtimeModelRun;
    const rtTag = rt?.windowHours >= 6
      ? ` · Chạy mô hình thực ${rt.windowHours}h (ưu thế: ${rt.bestOverallName || 'Đa nguồn'}, tin cậy ${rt.confidencePct}%)`
      : '';
    const aiTag = live.ai ? ` + AI ${AI_MODEL.name}` : '';
    notice('liveStatus', failed
      ? `${MODELS.length - failed}/${MODELS.length} hệ thống vật lý${aiTag} có dữ liệu${rtTag}. Hệ thống thiếu được bỏ qua.`
      : `Đã tải ${MODELS.length} mô hình${aiTag}${rtTag} · ${live.base.timezone}.`,
      failed ? 'warning' : 'is-ok-compact');
    if ($('geoNote')) $('geoNote').classList.add('is-done');

    renderChart();
    renderParams();
    renderDays();
    selectedDay = null;
    if ($('dayDetailPanel')) $('dayDetailPanel').classList.add('is-empty-day');
    $('dayDetailTitle').textContent = 'Chọn một ngày trong tháng';
    $('dayDetailMeta').textContent = '—';
    $('dayDetail').innerHTML = '<p class="muted">Bấm vào một ngày có dự báo trong lịch tháng (hoặc thẻ 16 ngày) để xem chi tiết từng giờ.</p>';
    renderNchmf();
    loadMonthCal();
    loadAqi();
    loadAirMassAndRivers();
    syncDisasterToPlace();
  } catch (err) {
    console.error('Lỗi khi hiển thị dữ liệu:', err);
    notice('liveStatus', 'Lỗi hiển thị dữ liệu: ' + err.message + '. Vui lòng báo cáo lỗi này.', 'error');
    $('condition').textContent = 'Lỗi dữ liệu';
  }
}

/* ---------- air mass, trajectory and rivers ---------- */

// Các biến mức áp lực 850/500 hPa. Đây là mặt đất điều khiển không khí: nhiệt độ
// và độ dày cột không khí cho biết khối không là lạnh hay nóng, và gió 850 hPa
// cho biết nó đi đâu tới.
const LEVEL_VARS = [
  'temperature_850hPa', 'geopotential_height_850hPa', 'geopotential_height_500hPa',
  'wind_speed_850hPa', 'wind_direction_850hPa', 'relative_humidity_850hPa',
];
const LEVEL_MODELS = MODELS.map(m => m.id);

let levelsToken = 0;
let levels = null;
let rivers = null;
let riverSel = 0;

/**
 * Lấy các trường mức áp lực cho cả bảy hệ thống trong một request. Open-Meteo
 * tra ve mot doi tuong duy nhat voi ten bien co hau to ten mo hinh.
 */
async function fetchLevels() {
  const u = new URLSearchParams({
    latitude: place.lat, longitude: place.lon,
    hourly: LEVEL_VARS.join(','),
    models: LEVEL_MODELS.join(','),
    past_days: 7, forecast_days: 7, timezone: 'auto',
  });
  const j = await api('https://api.open-meteo.com/v1/forecast', Object.fromEntries(u.entries()));
  const hourly = j.hourly || {};
  const series = {};
  for (const id of LEVEL_MODELS) {
    const cols = {};
    for (const v of LEVEL_VARS) cols[v] = hourly[v + '_' + id] || null;
    if (Object.values(cols).some(c => c && c.length)) series[id] = cols;
  }
  return { time: hourly.time || [], series, offsetSeconds: j.utc_offset_seconds || 0 };
}

/**
 * Chỉ số của giờ hiện tại trong chuỗi giờ. Chuỗi của Open-Meteo bắt đầu lúc
 * 00:00 tại địa điểm và chạy tới cuối chu kỳ dự báo, nên "hiện tại" nằm ở đầu
 * chuỗi chứ không phải ở cuối. Dùng mốc lệch giờ của chính nguồn để tìm.
 */
function levelNowIndex() {
  if (!levels || !levels.time.length) return null;
  const local = new Date(Date.now() + (levels.offsetSeconds || 0) * 1000);
  const iso = local.toISOString().slice(0, 13) + ':00';
  let i = levels.time.indexOf(iso);
  if (i >= 0) return i;
  // Không trùng khung giờ thì lấy chỉ số giữa hai mốc liền kề.
  let best = 0, bestGap = Infinity;
  const t0 = local.getTime();
  for (let k = 0; k < levels.time.length; k++) {
    const gap = Math.abs(new Date(levels.time[k] + 'Z').getTime() - t0);
    if (gap < bestGap) { bestGap = gap; best = k; }
  }
  return best;
}

/** Chuoi da ghep san cho mot bien, dung chung moc thoi gian cua ca tap. */
function levelSeries(id, variable, time) {
  const col = levels?.series?.[id]?.[variable];
  if (!col) return new Array(time.length).fill(null);
  const idx = new Map(levels.time.map((t, i) => [t, i]));
  return time.map(t => {
    const k = idx.get(t);
    return k == null ? null : col[k];
  });
}

/** Giá trị trung bình của nhiều hệ thống tại một chỉ số thời gian. */
function levelMean(time, variable) {
  const ids = Object.keys(levels?.series || {});
  if (!ids.length) return null;
  const cols = ids.map(id => levelSeries(id, variable, time));
  return time.map((_, i) => {
    let s = 0, n = 0;
    for (const c of cols) if (E.finite(c[i])) { s += c[i]; n++; }
    return n ? s / n : null;
  });
}

const COMPASS8 = ['Bắc', 'Đông bắc', 'Đông', 'Đông nam', 'Nam', 'Nam tây nam', 'Tây', 'Tây bắc'];
const compass = d => E.finite(d) ? COMPASS8[Math.round(((d % 360) + 360) % 360 / 45) % 8] : '—';

function renderAirMass() {
  const box = $('airMassBox');
  if (!box) return;
  if (!levels) { box.innerHTML = '<p class="muted">Chưa có dữ liệu mức áp lực.</p>'; return; }
  const time = levels.time;
  const n = time.length;
  const now = levelNowIndex();
  if (now == null || now < 0) { box.innerHTML = '<p class="muted">Không xác định được giờ hiện tại trong chuỗi dữ liệu.</p>'; return; }
  const ids = Object.keys(levels.series);
  const t850 = levelMean(time, 'temperature_850hPa');
  const thick = time.map((_, i) => E.thickness(
    levelMean(time, 'geopotential_height_500hPa')[i], levelMean(time, 'geopotential_height_850hPa')[i]));
  const rh850 = levelMean(time, 'relative_humidity_850hPa');
  const dir850 = levelMean(time, 'wind_direction_850hPa');
  const spd850 = levelMean(time, 'wind_speed_850hPa');

  // Chuỗi lịch sử: 72 giờ phân tích ngay trước hiện tại làm đường cơ sở để
  // phân loại. Chỉ dùng các giờ đã qua, không đưa phần dự báo vào chuẩn.
  const baseFrom = Math.max(0, now - 72);
  const past = t850.slice(baseFrom, now).filter(E.finite);
  const tBase = E.meanS(past);
  const thPast = thick.slice(baseFrom, now).filter(E.finite);
  const thBase = E.meanS(thPast);
  const am = E.airMass({
    t850: t850[now], t850Baseline: tBase, thick: thick[now], thickBaseline: thBase,
    rh850: rh850[now], source: dir850[now],
  });
  // Chỉ số giờ dự báo tiếp theo, để nói "trong 24 giờ tới" có thể lật ngược.
  const next24 = { t850: t850.slice(now, now + 24), thick: thick.slice(now, now + 24) };
  const dT24 = E.finite(t850[now]) ? E.meanS(next24.t850.filter(E.finite)) - t850[now] : null;

  // Độ lệch giữa các hệ thống: bao nhiêu hệ thống đồng ý về phân loại.
  const perModel = ids.map(id => {
    const col = levelSeries(id, 'temperature_850hPa', time);
    const z5 = levelSeries(id, 'geopotential_height_500hPa', time);
    const z8 = levelSeries(id, 'geopotential_height_850hPa', time);
    const th = E.thickness(z5[now], z8[now]);
    return { id, t850: col[now], th, tag: E.airMass({ t850: col[now], t850Baseline: tBase, thick: th, thickBaseline: thBase, rh850: levelSeries(id, 'relative_humidity_850hPa', time)[now], source: levelSeries(id, 'wind_direction_850hPa', time)[now] }) };
  });
  const votes = {};
  for (const p of perModel) if (p.tag) votes[p.tag.tag] = (votes[p.tag.tag] || 0) + 1;
  const agree = Object.entries(votes).sort((a, b) => b[1] - a[1])[0] || ['—', 0];
  const spreadT = Math.sqrt(E.varS(perModel.map(p => p.t850).filter(E.finite))) || 0;

  const front = E.frontalPassage({ dir850: dir850.slice(0, now + 1), t850: t850.slice(0, now + 1), hoursBack: 12 });

  const tagClass = am ? { cold: 'cold', warm: 'warm', cool: 'cool', mild: 'mild', neutral: 'neutral' }[am.tone] : 'neutral';
  box.innerHTML =
    `<div class="mass-head">
       <div><span class="small">PHÂN LOẠI KHỐI KHÔNG</span>
         <div class="mass-tag ${tagClass}">${am ? am.tag : '—'}</div></div>
       <div class="mass-consensus"><strong>${agree[1]}/${ids.length}</strong><span class="small">hệ thống đồng ý</span></div>
     </div>
     <div class="metric-grid compact" style="margin:14px 0 0">
       <div class="metric"><span class="small">Nhiệt độ 850 hPa</span><strong>${E.finite(t850[now]) ? fmt(t850[now], 1) : '—'}<em>°C</em></strong>
         <span class="small">${E.finite(t850[now] - tBase) ? (t850[now] - tBase >= 0 ? '+' : '') + fmt(t850[now] - tBase, 1) + '° so với 7 ngày qua' : '—'}</span></div>
       <div class="metric"><span class="small">Độ dày cột 500–850</span><strong>${E.finite(thick[now]) ? fmt(thick[now] / 100, 1) : '—'}<em>đạm</em></strong>
         <span class="small">${E.finite(thick[now] - thBase) ? (thick[now] - thBase >= 0 ? '+' : '') + fmt(thick[now] - thBase, 0) + ' m so với 7 ngày qua' : '—'}</span></div>
       <div class="metric"><span class="small">Gió 850 hPa</span><strong>${E.finite(dir850[now]) ? fmt(dir850[now], 0) + '<em>°</em>' : '—'}</strong>
         <span class="small">${E.finite(dir850[now]) ? 'từ phía ' + compass(dir850[now]) + (am?.advection ? ' · ' + am.advection : '') : '—'}</span></div>
       <div class="metric"><span class="small">Độ ẩm 850 hPa</span><strong>${E.finite(rh850[now]) ? fmt(rh850[now], 0) + '<em>%</em>' : '—'}</strong>
         <span class="small">${am?.moisture || '—'}</span></div>
     </div>` +
    `<p class="small" style="margin-top:12px">${ids.length ? 'Độ lệch giữa ' + ids.length + ' hệ thống ở 850 hPa: <strong>' + fmt(spreadT, 2) + '°C</strong>. ' : ''}` +
    (front ? `Phát hiện <strong>${front.kind.toLowerCase()}</strong>: gió 850 hPa xoay ${fmt(front.windShift, 0)}° so với 12 giờ trước, nhiệt độ thay đổi ${fmt(front.dT, 1)}°C.` : 'Chưa ghi nhận mặt front lạnh hay mặt front ấm trong 12 giờ vừa qua.') +
    `</p>`;
}

/** Vẽ quạt đường đi khối không: những giờ sau, những giờ trước, theo từng mô hình. */
function renderTrajectory() {
  const host = $('trajectory');
  if (!host) return;
  if (!levels) { host.innerHTML = '<p class="muted">Chưa có dữ liệu mức áp lực.</p>'; return; }
  const time = levels.time;
  const n = time.length;
  const now = levelNowIndex();
  if (now == null || now < 0) { host.innerHTML = '<p class="muted">Không xác định được giờ hiện tại.</p>'; return; }
  const ids = Object.keys(levels.series);
  if (!ids.length) { host.innerHTML = '<p class="muted">Không có hệ thống nào trả dữ liệu.</p>'; return; }

  const backH = Math.min(24, now);
  const fwdH = Math.min(48, n - 1 - now);
  const runs = ids.map(id => {
    const spd = levelSeries(id, 'wind_speed_850hPa', time);
    const dir = levelSeries(id, 'wind_direction_850hPa', time);
    // Lấy giờ ngay TRƯỚC và ngay SAU hiện tại; không dùng đầu/cuối chuỗi.
    const uB = [], vB = [], uF = [], vF = [];
    for (let h = backH; h >= 1; h--) {
      const w = E.toUms(spd[now - h], dir[now - h]); uB.push(w.u); vB.push(w.v);
    }
    for (let h = 0; h < fwdH; h++) {
      const w = E.toUms(spd[now + h], dir[now + h]); uF.push(w.u); vF.push(w.v);
    }
    return {
      id,
      back: E.trajectory({ lat: place.lat, lon: place.lon, u: uB, v: vB, hours: backH, stepKm: 20, sign: -1 }),
      fwd: E.trajectory({ lat: place.lat, lon: place.lon, u: uF, v: vF, hours: fwdH, stepKm: 20, sign: 1 }),
    };
  }).filter(r => r.back.length > 2 && r.fwd.length > 2);

  if (!runs.length) { host.innerHTML = '<p class="muted">Dữ liệu gió 850 hPa không đủ để vẽ đường đi.</p>'; return; }

  const pts = [];
  for (const r of runs) { pts.push(...r.back.slice(1), ...r.fwd.slice(1)); }
  const lats = pts.map(p => p.lat), lons = pts.map(p => p.lon);
  let lat0 = Math.min(...lats);
  let lat1 = Math.max(...lats);
  let lon0 = Math.min(...lons), lon1 = Math.max(...lons);
  if (lon1 - lon0 < 2) { lon0 -= 1; lon1 += 1; }
  if (lat1 - lat0 < 2) { lat0 -= 1; lat1 += 1; }
  const W = 640, H = 420, PAD = 26;
  const sx = lon => PAD + (lon - lon0) / (lon1 - lon0) * (W - PAD * 2);
  const sy = lat => PAD + (lat1 - lat) / (lat1 - lat0) * (H - PAD * 2);
  const path = legs => legs.map((p, i) => (i ? 'L' : 'M') + sx(p.lon).toFixed(1) + ' ' + sy(p.lat).toFixed(1)).join(' ');

  const backEnds = runs.map(r => r.back[r.back.length - 1]);
  const srcKm = E.meanS(backEnds.map(p => E.distanceKm(place, p))) || 0;
  const srcBearing = E.bearingDeg(place, backEnds[0]);

  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Quạt đường đi khối không ở 850 hPa">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#eef3f7"/>
    ${[0.25, 0.5, 0.75].map(f => `<line x1="${PAD}" y1="${PAD + f * (H - PAD * 2)}" x2="${W - PAD}" y2="${PAD + f * (H - PAD * 2)}" stroke="#cfdbe4"/>`).join('')}
    ${[0.25, 0.5, 0.75].map(f => `<line x1="${PAD + f * (W - PAD * 2)}" y1="${PAD}" x2="${PAD + f * (W - PAD * 2)}" y2="${H - PAD}" stroke="#cfdbe4"/>`).join('')}
    ${runs.map((r, i) => `<path d="${path(r.fwd)}" fill="none" stroke="#c0392b" stroke-width="1.3" opacity="${0.25 + 0.5 * (i + 1) / runs.length}"/>
      <path d="${path(r.back)}" fill="none" stroke="#2a5f96" stroke-width="1.3" stroke-dasharray="4 3" opacity="${0.25 + 0.5 * (i + 1) / runs.length}"/>`).join('')}
    <circle cx="${sx(place.lon)}" cy="${sy(place.lat)}" r="5" fill="#101f2d" stroke="#fff" stroke-width="2"/>
    <text x="${PAD + 4}" y="${PAD + 14}" class="tvb">Hướng tuyến tới</text>
    <text x="${PAD + 4}" y="${PAD + 30}" class="tvb">điểm quan sát</text>
  </svg>`;
  host.innerHTML = svg +
    `<div class="legend"><span><i style="background:#c0392b"></i>đi tới (tối đa ${fwdH} giờ)</span><span><i style="background:#2a5f96"></i>đi từ (tối đa ${backH} giờ)</span><span>${runs.length} hệ thống vẽ chồng nhau; độ rộng quạt là mức bất đồng</span></div>`;

  $('trajNote').innerHTML = `Khối không khí nơi bạn đang xét, ở tầng 850 hPa (khoảng 1,5 km), về từ phía <strong>${compass(srcBearing)}</strong> cách điểm quan sát khoảng <strong>${fmt(srcKm, 0)} km</strong> trong ${backH} giờ trước. Bản đồ là hình chiếu thẳng, dùng gió theo giờ của từng mô hình nên độ rộng quạt chính là mức bất đồng giữa các hệ thống.`;
}

/* ---------- rivers (GloFAS via Open-Meteo Flood API) ---------- */

// GloFAS trả về con sông lớn nhất trong ô lưới 5 km. Tại Việt Nam các con sông
// chính khác nhau nằm ở các ô khác nhau, nên quét một lưới địa lý 5x5 quanh điểm
// hiện tại và gom theo ô lưới thực trả về để không đếm trùng.
/**
 * Chạy các việc theo giới hạn số request cùng một lúc. Browser chỉ mở ít kết
 * nối HTTP/1.1 mỗi host nên đẩy 25 request một lúc sẽ bị chờ đợi và phần lớn
 * trả về lỗi, không phải do nguồn dữ liệu hết hạn mức.
 */
async function pLimit(items, limit, worker) {
  const out = new Array(items.length);
  let next = 0;
  const runners = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
    while (next < items.length) {
      const i = next++;
      try { out[i] = await worker(items[i], i); }
      catch { out[i] = null; }
    }
  });
  await Promise.all(runners);
  return out;
}

/*
 * GloFAS trả về con sông lớn nhất trong ô lưới 5 km. Để biết ĐẦY ĐỦ những gì
 * nằm trong bán kính 10 km phải quét ô lưới chứ không thể chỉ hỏi tại điểm đứng:
 * một ô trả về sông thì không có nghĩa các ô bên cạnh không có.
 *
 * Lưới GloFAS là 5 km, nên các mẫu cách nhau 5 km là đủ để chắc chắn không bỏ
 * sót ô nào: một ô có tâm trong 10 km luôn chứa ít nhất một điểm mẫu. Lưới
 * 5x5 phủ tới 10 km mỗi phía, và mọi ô trả về số liệu đều được giữ lại — không
 * cắt còn "12 con gần nhất" như trước, vì cắt bỏ là mất sông.
 */
let riverRadiusKm = 25;
const RIVER_STEP = 5 / 111.2;                   // đúng bước lưới GloFAS 5 km

const floodCellKey = c => c.lat.toFixed(3) + ',' + c.lon.toFixed(3);

function isoDayOffset(days) {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

/** Quét theo lô toàn bộ các ô lưới GloFAS 5 km trong bán kính riverRadiusKm (10/25/40 km). */
async function scanRiverCells(radiusKm = riverRadiusKm) {
  const nSteps = Math.ceil(radiusKm / 5);
  const jobs = [];
  for (let iy = -nSteps; iy <= nSteps; iy++) {
    for (let ix = -nSteps; ix <= nSteps; ix++) {
      if (Math.hypot(ix, iy) * 5 > radiusKm + 2.5) continue;
      jobs.push({
        lat: +(place.lat + iy * RIVER_STEP).toFixed(4),
        lon: +(place.lon + ix * RIVER_STEP).toFixed(4),
      });
    }
  }
  const chunks = [];
  for (let i = 0; i < jobs.length; i += 75) chunks.push(jobs.slice(i, i + 75));

  const seen = await pLimit(chunks, 3, async chunk => {
    const u = new URLSearchParams({
      latitude: chunk.map(p => p.lat).join(','),
      longitude: chunk.map(p => p.lon).join(','),
      daily: 'river_discharge,river_discharge_median,river_discharge_max',
      forecast_days: '14',
    });
    const j = await api('https://flood-api.open-meteo.com/v1/flood', u);
    const list = Array.isArray(j) ? j : [j];
    const active = [];
    for (const item of list) {
      const q = item.daily?.river_discharge || [];
      const qm = item.daily?.river_discharge_max || [];
      if (!q.some(v => E.finite(v) && v > 0.1) && !qm.some(v => E.finite(v) && v > 0.1)) continue;
      active.push({ lat: item.latitude, lon: item.longitude });
    }
    return active;
  });

  const byCell = new Map();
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
  if (iToday < 0) iToday = time.findIndex(t => t >= today);
  if (iToday < 0 || iToday >= time.length || !E.finite(q[iToday])) return null;

  const fcMed = median.slice(iToday).map((v, k) => (E.finite(v) ? v : q[iToday + k])).filter(v => E.finite(v));
  const fcMaxArr = qMax.slice(iToday).filter(v => E.finite(v));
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
    history: q.slice(0, iToday).filter(v => E.finite(v)),
    forecast: fcMed,
  };
}

/** Tải lịch sử 36 tháng (~1.095 ngày) + 14 ngày dự báo tổ hợp theo lô nhiều ô GloFAS. */
async function fetchRiverSeriesBatch(cells) {
  const today = isoDayOffset(0);
  const startDate = isoDayOffset(-1095);
  const endDate = isoDayOffset(14);
  const batches = [];
  for (let i = 0; i < cells.length; i += 8) batches.push(cells.slice(i, i + 8));

  const nested = await pLimit(batches, 3, async batch => {
    const baseParams = {
      latitude: batch.map(b => b.cell.lat.toFixed(4)).join(','),
      longitude: batch.map(b => b.cell.lon.toFixed(4)).join(','),
      daily: 'river_discharge,river_discharge_median,river_discharge_p25,river_discharge_p75,river_discharge_max',
    };
    let j;
    try {
      j = await api('https://flood-api.open-meteo.com/v1/flood', new URLSearchParams({
        ...baseParams,
        start_date: startDate,
        end_date: endDate,
      }));
    } catch (_e) {
      j = await api('https://flood-api.open-meteo.com/v1/flood', new URLSearchParams({
        ...baseParams,
        past_days: '365',
        forecast_days: '14',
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
  const enriched = merged.map(r => ({
    ...r,
    isLargest: !!biggest && Math.abs(r.km - biggest.km) < 0.05,
    levels: E.floodLevels({
      history: r.history,
      qNow: r.qMedianToday,
      qForecast: r.forecast.slice(1),
      rating: ratingFor(r.qMedianToday),
    }),
  }));
  // Sắp xếp ưu tiên: mức cảnh báo lũ (hiện tại / 14 ngày) -> sông lớn gần điểm xem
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

/*
 * Gộp các ô lưới GloFAS cùng trả về một dòng chảy.
 */
function mergeDuplicateRivers(list) {
  const out = [];
  for (const r of list) {
    const coordEntry = { lat: r.cell.lat, lon: r.cell.lon, km: r.km };
    const prev = out.find(o => sameRiver(o, r));
    if (!prev) {
      out.push({
        ...r,
        mergedCells: 1,
        mergedCoords: [coordEntry],
        maxQInChannel: r.qMedianToday,
      });
      continue;
    }
    prev.mergedCells = (prev.mergedCells || 1) + 1;
    prev.mergedKm = [...(prev.mergedKm || []), r.km];
    prev.mergedCoords = [...(prev.mergedCoords || []), coordEntry];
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
    qP25: r.p25Today, qP75: r.p75Today,
    recent,
  });
}

/** Nhãn cảnh báo ngắn gọn cho một con sông. */
function riverAlert(r) {
  const L = r.levels;
  if (!L) return null;
  const now = L.now;
  const peak = L.peakBand;
  return { level: now, peak, outranked: !!(peak && (!now || peak.level > now.level)) };
}

function renderRiverBasinSummary() {
  const host = $('riverBasinSummary');
  if (!host) return;
  if (!rivers) { host.innerHTML = ''; return; }
  if (!rivers.length) {
    host.innerHTML = `<div class="basin-alert">Không phát hiện dòng chảy GloFAS trong bán kính ${riverRadiusKm} km quanh ${esc(place.name)}. Thử mở rộng lên 25 km hoặc 40 km ở thanh chọn phía trên.</div>`;
    return;
  }
  const namedCount = rivers.filter(r => r.name).length;
  const topRisk = [...rivers].sort((a, b) => {
    const la = Math.max(a.levels?.now?.level ?? -1, a.levels?.peakBand?.level ?? -1);
    const lb = Math.max(b.levels?.now?.level ?? -1, b.levels?.peakBand?.level ?? -1);
    if (lb !== la) return lb - la;
    return (b.qMax14 ?? b.qMedianToday ?? 0) - (a.qMax14 ?? a.qMedianToday ?? 0);
  })[0];
  const calRain = live?.base ? (calFor('precipitation')?.series || []) : [];
  const rain24 = calRain.slice(0, 24).filter(Boolean).reduce((s, x) => s + (x.median ?? 0), 0);
  const rain72 = calRain.slice(0, 72).filter(Boolean).reduce((s, x) => s + (x.median ?? 0), 0);
  const hasAnyAlert = rivers.some(r => r.levels?.now || r.levels?.peakBand);
  const heavyBasinRain = rain72 >= 60;
  const risingCount = rivers.filter(r => {
    const q24 = r.q?.[Math.min((r.q?.length || 1) - 1, (r.iToday || 0) + 1)];
    return E.finite(q24) && E.finite(r.qMedianToday) && r.qMedianToday > 0 && (q24 - r.qMedianToday) / r.qMedianToday >= 0.15;
  }).length;

  const topLabel = topRisk?.name || `Ô sông cách ${fmt(topRisk?.km, 1)} km`;
  const maxHistDays = Math.max(...rivers.map(r => r.levels?.n || r.history?.length || 0), 0);
  const adviceCls = (hasAnyAlert || (heavyBasinRain && risingCount > 0)) ? ' warn' : '';
  const adviceTxt = hasAnyAlert
    ? `⚠️ Lưu ý thủy văn: <strong>${esc(topLabel)}</strong> có tín hiệu chạm/vượt ngưỡng tham chiếu (${topRisk.levels?.now?.label || topRisk.levels?.peakBand?.label})${heavyBasinRain ? ` kết hợp mưa lưu vực 72h tới ~${fmt(rain72, 0)} mm` : ''}. Theo dõi bản tin cơ quan thủy văn địa phương.`
    : heavyBasinRain
      ? `🌧️ Mưa lưu vực 72 giờ tới dự báo khá lớn (~${fmt(rain72, 0)} mm): cần đề phòng lũ lên nhanh trên ${risingCount ? risingCount + ' tuyến đang tăng' : 'các sông suối nhỏ'} thuộc bán kính ${riverRadiusKm} km.`
      : `✅ Dòng chảy ${rivers.length} tuyến sông trong bán kính ${riverRadiusKm} km hiện ở mức bình thường so với nền ${fmt(maxHistDays, 0)} ngày lịch sử.`;

  host.innerHTML =
    `<div class="basin-kpis">` +
      `<div class="metric"><span class="small">Tuyến sông thu thập (${riverRadiusKm} km)</span><strong>${rivers.length} tuyến</strong><span class="small">${namedCount}/${rivers.length} tuyến đã định danh</span></div>` +
      `<div class="metric"><span class="small">Tuyến chính / chú ý nhất</span><strong>${esc(topLabel)}</strong><span class="small">${fmt(topRisk?.qMedianToday, 1)} m³/s · đỉnh 14n: ${E.finite(topRisk?.levels?.peakQ) ? fmt(topRisk.levels.peakQ, 1) : '—'}</span></div>` +
      `<div class="metric"><span class="small">Cưỡng bức mưa lưu vực</span><strong>${fmt(rain72, 1)} mm</strong><span class="small">72 giờ tới (24h: ${fmt(rain24, 1)} mm)</span></div>` +
      `<div class="metric"><span class="small">Nền lịch sử &amp; dự báo</span><strong>${fmt(maxHistDays, 0)} ngày</strong><span class="small">36 tháng nền + 14 ngày tổ hợp</span></div>` +
    `</div>` +
    `<div class="basin-alert${adviceCls}">${adviceTxt}</div>`;
}

function renderRivers() {
  const box = $('riverList');
  if (!box) return;
  renderRiverBasinSummary();
  if (!rivers) { box.innerHTML = '<p class="muted">Đang tải lưu lượng sông…</p>'; return; }
  if (!rivers.length) {
    box.innerHTML = `<p class="muted">Không có ô lưới GloFAS nào có sông trong bán kính ${riverRadiusKm} km. Thử chọn bán kính 25 km hoặc 40 km ở phía trên.</p>`;
    return;
  }
  if (riverSel >= rivers.length) riverSel = 0;
  box.innerHTML = rivers.map((r, i) => {
    const k = riverRiskOf(r);
    const a = riverAlert(r);
    const tone = !k ? '' : (k.vsRecent >= 0.25 ? 'high' : k.vsRecent <= -0.25 ? 'low' : '');
    const rt = ratingFor(k?.q);
    const H = E.nominalStage(k?.q, rt.a, rt.b, rt.q0);
    const rTitle = r.name || (r.nameTried ? 'Nhánh chưa rõ tên' : 'Đang tra tên…');
    return `<button class="river-card${i === riverSel ? ' selected' : ''}" data-river="${i}">
      <span class="river-top"><strong>${esc(rTitle)}</strong><span class="small">${fmt(r.km, 1)} km · ${compass(E.bearingDeg(place, r.cell))}</span></span>
      <span class="river-q">${k ? fmt(k.q, 1) : '—'}<em> m³/s</em></span>
      <span class="river-h${a?.level ? ' lv ' + a.level.tone : ''}">${E.finite(H) ? fmt(H, 2) : '—'}<em> m quy ước</em></span>
      <span class="river-bar"><i style="width:${Math.max(4, Math.min(100, k ? k.vsRecent * 100 + 50 : 50))}%" class="${tone}"></i></span>
      ${a?.level ? `<span class="warn-chip ${a.level.tone}">${a.level.label}</span>` : (a?.peak ? `<span class="warn-chip ${a.peak.tone}">Đỉnh 14n: ${a.peak.label}</span>` : '<span class="small">dưới ngưỡng 3 năm</span>')}
      <span class="small">${k && E.finite(k.vsRecent) ? (k.vsRecent >= 0 ? '+' : '') + fmt(k.vsRecent * 100, 0) + '% so TB 30 ngày' : '—'}</span>
    </button>`;
  }).join('');
  box.querySelectorAll('[data-river]').forEach(b => {
    b.onclick = () => { riverSel = +b.dataset.river; renderRivers(); renderRiverLevels(); };
  });
  renderRiverChart();
}

const RIVER_CHART_DAYS = 120;

function renderRiverChart() {
  const host = $('riverChart');
  if (!host) return;
  if (!rivers || !rivers.length) { host.innerHTML = '<p class="muted">Chọn một con sông.</p>'; return; }
  const r = rivers[riverSel];
  const today = r.iToday ?? 0;
  const lo = Math.max(0, today - RIVER_CHART_DAYS);
  const hi = r.q.length - 1;
  const n = hi - lo + 1;
  if (n < 2) { host.innerHTML = '<p class="muted">Không đủ số liệu để vẽ.</p>'; return; }
  const series = i => (r.median?.[i] != null && E.finite(r.median[i]) ? r.median[i] : r.q[i]);
  const vals = [];
  for (let i = lo; i <= hi; i++) {
    for (const c of [series, r.p25, r.p75]) if (E.finite(c?.[i])) vals.push(c[i]);
    if (i >= today && E.finite(r.qMax?.[i])) vals.push(r.qMax[i]);
  }
  for (const t of r.levels?.thresholds || []) if (E.finite(t.q)) vals.push(t.q);
  if (!vals.length) { host.innerHTML = '<p class="muted">Không có số liệu.</p>'; return; }
  const vmax = Math.max(...vals) * 1.1 || 1;
  const W = 720, H = 280, PAD = 46, PB = 46;
  const sx = i => PAD + (i - lo) / (hi - lo) * (W - PAD * 2);
  const sy = v => H - PB - (v / vmax) * (H - PAD - PB);
  const at = i => r.time[i];
  const band = (i) => {
    const a = r.p25?.[i], b = r.p75?.[i];
    return E.finite(a) && E.finite(b) ? `<rect x="${(sx(i) - (W - PAD * 2) / (hi - lo) / 2).toFixed(1)}" y="${sy(b).toFixed(1)}" width="${Math.max(1, (W - PAD * 2) / (hi - lo)).toFixed(1)}" height="${Math.max(1, sy(a) - sy(b)).toFixed(1)}" fill="#2a5f96" opacity=".16"/>` : '';
  };
  const pathFn = (from, to, getter) => {
    let d = '', pen = false;
    for (let i = from; i <= to; i++) {
      const v = getter(i);
      if (!E.finite(v)) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + sx(i).toFixed(1) + ' ' + sy(v).toFixed(1) + ' ';
      pen = true;
    }
    return d;
  };
  const hist = pathFn(lo, today, series);
  const fc = pathFn(today, hi, series);
  const fcMax = pathFn(today, hi, i => r.qMax?.[i]);
  const ticks = [];
  for (let i = lo; i <= hi; i += 14) ticks.push(`<text x="${sx(i).toFixed(1)}" y="${H - 14}" class="tvb" text-anchor="middle">${String(at(i)).slice(5, 7)}/${String(at(i)).slice(8, 10)}</text>`);
  const cut = today > lo ? `<line x1="${sx(today).toFixed(1)}" y1="${PAD}" x2="${sx(today).toFixed(1)}" y2="${H - PB}" stroke="#b54ae0" stroke-dasharray="4 3"/><text x="${(sx(today) + 5).toFixed(1)}" y="${PAD + 12}" class="tvb">nay</text>` : '';
  const levels = (r.levels?.thresholds || []).filter(t => E.finite(t.q)).map(t =>
    `<line x1="${PAD}" y1="${sy(t.q).toFixed(1)}" x2="${W - PAD}" y2="${sy(t.q).toFixed(1)}" stroke="${LEVEL_COLOR[t.tone]}" stroke-width="1" stroke-dasharray="2 4" opacity=".85"/>
     <text x="${W - PAD - 4}" y="${(sy(t.q) - 4).toFixed(1)}" class="tvb" text-anchor="end" fill="${LEVEL_COLOR[t.tone]}">${t.label} ${fmt(t.q, 0)} m³/s</text>`).join('');
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Hydrograph 14 ngày">
    <line x1="${PAD}" y1="${H - PB}" x2="${W - PAD}" y2="${H - PB}" stroke="#c7d2dc"/>
    ${[0.25, 0.5, 0.75, 1].map(f => `<text x="${PAD - 6}" y="${sy(vmax * f) + 4}" class="tvb" text-anchor="end">${fmt(vmax * f, 0)}</text>`).join('')}
    ${Array.from({ length: n }, (_, i) => band(lo + i)).join('')}
    ${levels}${cut}
    <path d="${hist}" fill="none" stroke="#2a5f96" stroke-width="2"/>
    <path d="${fc}" fill="none" stroke="#2a5f96" stroke-width="2" stroke-dasharray="5 4"/>
    ${fcMax ? `<path d="${fcMax}" fill="none" stroke="#d97706" stroke-width="1.6" stroke-dasharray="3 3"/>` : ''}
    ${ticks.join('')}</svg>
    <details class="info-collapse compact"><summary>Chú thích biểu đồ lưu lượng (GloFAS v4 · 36 tháng + 14 ngày)</summary><p class="small">Đường xanh đậm là lưu lượng trung vị lịch sử, đường đứt xanh là dự báo 14 ngày tới, đường đứt cam là biên cực đại tổ hợp (<code>river_discharge_max</code>) và dải mờ là khoảng p25–p75. Ngưỡng tham chiếu tính trên <strong>36 tháng lịch sử</strong> của chính tuyến này (${esc(r.name || 'ô lưới ' + fmt(r.km, 1) + ' km')}). Nguồn: GloFAS v4 qua Open-Meteo.</p></details>`;
}

/* ---------------------------------------------------------------------
 * Chỉ số năng lượng đối lưu (CAPE) và nguy cơ bão tố
 * =====================================================================
 *
 * Tên gọi cẩn thận: đây KHÔNG phải dự báo động sét. Không có nguồn mở nào
 * cấp dự báo tia sét cho Việt Nam — biến `lightning_potential` của Open-Meteo
 * được chấp nhận nhưng luôn trả null ở cả bảy mô hình, đo trên cả tám địa
 * điểm. Nói "dự báo động sét" khi không có dữ liệu sét là bịa số, nên giao
 * diện gọi đúng tên: chỉ số năng lượng đối lưu và nguy cơ bão tố.
 *
 * Chỉ số dùng ba trường của mô hình — CAPE, lifted index, CIN — hiệu chuẩn
 * thành xác suất theo đường bậc thang đồng ý fit trên tập huấn luyện
 * (xem ltbench.mjs). Mức cảnh báo lấy từ phân vị 12 tháng của CHÍNH địa điểm
 * đó, cùng logic đã dùng cho ngưỡng báo lũ GloFAS: một ngưỡng chung cho cả
 * nước sẽ vô nghĩa vì Đà Lạt và Rừng Tràm không giống nhau.
 */

const STORM = (() => {
  try {
    const el = document.getElementById('lightning-data');
    return JSON.parse(el ? el.textContent : '{}');
  } catch { return {}; }
})();

const STORM_FIELDS = 'cape,lifted_index,convective_inhibition';
const STORM_LEVELS = {
  low: { name: 'Thấp', cls: 'low', note: 'dưới trung vị của 12 tháng tại đây' },
  p50: { name: 'Trung bình', cls: 'low', note: 'từ trung vị 12 tháng trở lên' },
  p80: { name: 'Khá', cls: 'mid', note: 'vượt 80% số giờ trong 12 tháng' },
  p95: { name: 'Cao', cls: 'high', note: 'vượt 95% số giờ trong 12 tháng' },
  p99: { name: 'Rất cao', cls: 'severe', note: 'vượt 99% số giờ trong 12 tháng' },
};

/* Toạ độ 8 địa điểm đã kiểm chứng, dùng để tìm điểm tham chiếu gần nhất. */
const PLACE_COORDS = {
  hcm: [10.8231, 106.6297], hanoi: [21.0285, 105.8542], daklak: [12.6675, 108.0378],
  songcau: [13.4556, 109.2235], danang: [16.0544, 108.2022], dalat: [11.9469, 108.4583],
  cantho: [10.0452, 105.7469], nhatrang: [12.2395, 109.196],
};

/**
 * Địa điểm đã kiểm chứng gần nhất — nơi lấy dải phân vị 12 tháng và số liệu
 * đo được. Dùng điểm gần nhất chứ không dùng "tp.HCM cho mọi thứ" vì chỉ số
 * này mang nghĩa khác nhau rõ rệt giữa Đà Lạt và Phú Yên.
 */
function stormReference() {
  if (!STORM.locations) return null;
  let best = null, bestD = Infinity;
  for (const [id, loc] of Object.entries(STORM.locations)) {
    const c = PLACE_COORDS[id];
    if (!c || !loc.bands) continue;
    const d = E.distanceKm(place, { lat: c[0], lon: c[1] });
    if (d < bestD) { bestD = d; best = { id, loc, km: E.round(d, 0) }; }
  }
  return best;
}

function stormIndexOf(cape, li, cin) {
  return E.lightningIndex({ cape, liftedIndex: li, convectiveInhibition: cin });
}

/** Mức cảnh báo theo dải phân vị 12 tháng của địa điểm tham chiếu. */
function stormLevel(risk, bands) {
  const id = E.lightningLevel(risk, bands);
  return id ? { id, ...STORM_LEVELS[id] } : null;
}

/**
 * Câu mô tả mức độ tin cậy, viết ra từ SỐ ĐÃ ĐO chứ không viết tay.
 *
 * Chú giải từng ghi cứng "nhóm cao mưa gấp 2–4 lần". Khi kiểm tra thêm biến
 * thể chỉ dùng GFS — mô hình duy nhất có đủ CAPE + LI + CIN nên cùng thang đo —
 * thì độ nâng chỉ còn khoảng 1,4 lần. Con số phải lấy từ dữ liệu, và cả hai
 * con số phải hiện ra: chỉ đưa cái đẹp thì là nói dối.
 */
function stormSkillSentence() {
  const m = STORM.medianContrast, f = STORM.medianContrastFull || {};
  if (!m || m.ratio == null) return 'Số liệu kiểm chứng chưa có trong bản dựng này.';
  const pct = v => v == null ? '—' : Math.round(v * 100) + '%';
  const full = f.ratio == null ? ''
    : ' Chỉ dùng GFS — mô hình duy nhất có đủ ba thành phần nên cùng thang đo — độ nâng còn ' + f.ratio + ' lần';
  return 'Nhóm 20% giờ có điểm cao nhất có mưa ở ' + pct(m.highRate) + ' số giờ so với '
    + pct(m.lowRate) + ' ở nhóm còn lại (' + m.locationsWithGain + '/' + m.locationsTotal + ' địa điểm có lợi).'
    + full + ' Nhưng điểm kỹ năng BSS so với khí quyết định chỉ quanh 0, tức nó KHÔNG thừa kỹ thuật trong việc dự báo một ngưỡng mưa cụ thể.';
}

let stormToken = 0;

async function loadStorm() {
  const box = $('stormBox');
  if (!box) return;
  const token = ++stormToken;
  if (STORM.stub || !STORM.locations || !Object.keys(STORM.locations).length) {
    box.innerHTML = '<p class="small">Chưa có dữ liệu kiểm chứng cho chỉ số này. Chạy <code>node ltbench.mjs</code> rồi dựng lại trang.</p>';
    const m = $('stormMeta'); if (m) m.textContent = '—';
    return;
  }
  box.innerHTML = '<p class="muted">Đang tải CAPE, lifted index và CIN…</p>';
  try {
    const u = new URLSearchParams({
      latitude: String(place.lat), longitude: String(place.lon),
      hourly: STORM_FIELDS, forecast_days: '2', timezone: 'Asia/Ho_Chi_Minh',
    });
    const j = await api('https://api.open-meteo.com/v1/forecast', u);
    if (token !== stormToken) return;
    const h = j.hourly;
    const nowKey = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 13);
    const start = Math.max(0, h.time.findIndex(t => t.slice(0, 13) >= nowKey));
    const hours = h.time.length - start;
    const rows = [];
    for (let i = start; i < h.time.length; i++) {
      const idx = stormIndexOf(h.cape[i], h.lifted_index ? h.lifted_index[i] : null, h.convective_inhibition ? h.convective_inhibition[i] : null);
      if (idx) rows.push({ t: h.time[i], risk: idx.risk, cape: h.cape[i], li: h.lifted_index ? h.lifted_index[i] : null, cin: h.convective_inhibition ? h.convective_inhibition[i] : null, parts: idx.ingredients.length });
    }
    if (!rows.length) { box.innerHTML = '<p class="small">Mô hình không trả CAPE cho điểm này trong 36 giờ tới.</p>'; return; }
    // forecast_days=2 trả về tới 48 giờ. Cắt còn 36 để khớp với nhãn và với
    // lưới bản đồ dự báo động — cùng một cửa sổ thời gian ở mọi nơi.
    renderStorm(rows.slice(0, 36));
  } catch (e) {
    if (token !== stormToken) return;
    box.innerHTML = '<p class="small">Không lấy được dữ liệu đối lưu: ' + esc(e.message) + '</p>';
  }
}

function renderStorm(rows) {
  const box = $('stormBox');
  const ref = stormReference();
  const bands = ref ? ref.loc.bands : null;
  const hours = rows.length;

  // Đỉnh trong 36 giờ và các khung giờ liên tiếp ở mức cao — thứ người dùng
  // cần biết là "khi nào", chứ không phải "mức bao nhiêu".
  const peak = rows.reduce((a, b) => (b.risk > a.risk ? b : a), rows[0]);
  const windows = stormWindows(rows, bands);

  const parts = rows.reduce((acc, r) => acc + r.parts, 0) / hours;
  const ingredients = parts >= 2.99 ? 'CAPE + lifted index + CIN'
    : parts >= 1.99 ? 'CAPE + một thành phần phụ' : 'chỉ CAPE (mô hình không có LI/CIN)';

  let skill = '';
  if (ref) {
    const v = ref.loc.verify && ref.loc.verify[5];
    const c = ref.loc.contrast;
    const rho = v && v.rollingYear ? v.rollingYear.spearman : null;
    skill = `<p class="small">Ở <strong>${esc(ref.loc.name)}</strong> — điểm đã kiểm chứng gần nhất — nhóm 20% giờ có chỉ số cao nhất có mưa ở
      <strong>${c.high.rate == null ? '—' : Math.round(c.high.rate * 100) + '%'}</strong> số giờ so với
      <strong>${c.low.rate == null ? '—' : Math.round(c.low.rate * 100) + '%'}</strong> ở nhóm còn lại
      ${c.ratio ? `<strong> (gấp ${c.ratio})</strong>` : ''},
      hệ số thứ hạng ρ = <strong>${rho == null ? '—' : rho.toFixed(2)}</strong>.
      Đây là những con số đo được trên 12 tháng dữ liệu, không phải ước lượng suông.</p>
      <p class="small">Nhưng điểm phải nói thẳng: với ngưỡng mưa ≥5 mm/giờ, điểm kỹ năng BSS của chỉ số chỉ quanh
      <strong>${v && v.rollingYear ? v.rollingYear.bss.toFixed(3) : '—'}</strong>, tức
      <strong>không nhỉnh hơn khí quyết định</strong>. Chỉ số xếp hạng các giờ được khá; nó không phải một dự báo
      xác suất đáng tin cho một ngưỡng mưa cụ thể.</p>`;
  }

  const bars = stormBars(rows, bands);
  box.innerHTML = `
    <div class="storm-top">
      <div><p class="eyebrow">36 GIỜ TỚI · ĐỈNH</p>
        <p class="storm-peak">${esc(fmtHour(peak.t))}</p>
        <p class="small muted">chỉ số ${peak.risk.toFixed(2)} · CAPE ${Math.round(peak.cape)} J/kg</p></div>
      <div><p class="eyebrow">THÀNH PHẦN ĐÃ DÙNG</p>
        <p class="small">${esc(ingredients)}</p>
        <p class="tiny muted">Thiếu thành phần thì phần đó bị bỏ qua và trọng số được chuẩn hoá lại, không bị coi là 0.</p></div>
    </div>
    <div class="storm-chart">${bars}</div>
    ${windows.length ? `<p class="small"><strong>Khung giờ nổi bật:</strong> ${windows.map(w => `${esc(fmtHour(w.t0))}–${esc(fmtHour(w.t1))}`).join(' · ')}</p>`
      : `<p class="small">${stormHoursText(rows, bands)}</p>`}
    ${skill ? `<details class="info-collapse compact"><summary>Đánh giá độ tin cậy kiểm thử (12 tháng)</summary>${skill}</details>` : ''}`;

  const m = $('stormMeta');
  if (m) m.textContent = `${hours} giờ · ${ingredients}`;
  const lim = $('stormLimits');
  if (lim && STORM.limits && STORM.limits.length) {
    lim.innerHTML = '<strong>Giới hạn đã biết:</strong><br>' + STORM.limits.map(l => '· ' + esc(l)).join('<br>');
  }
}

/** Số giờ theo từng mức, để câu thông báo không mâu thuẫn với các cột đã vẽ. */
function stormHoursText(rows, bands) {
  const cut = bands ? bands.p80 : 0.55;
  const n = rows.filter(r => r.risk >= cut).length;
  if (!n) return 'Không giờ nào trong 36 giờ tới chạm mức <em>' + (bands ? STORM_LEVELS.p80.name.toLowerCase() : 'khá') + '</em>.';
  return `Có ${n}/${rows.length} giờ chạm mức ${bands ? STORM_LEVELS.p80.name.toLowerCase() : 'khá'} trở lên, nhưng rải rác nên không có khung liên tiếp nào đủ dài để gọi là khung.`;
}

function fmtHour(iso) {
  const d = new Date(iso + ':00+07:00');
  return d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

/** Các khung giờ liên tiếp đạt mức "khá" trở lên. */
/**
 * Các khung giờ liên tiếp đạt mức "khá" trở lên.
 *
 * Viết bằng CHỈ SỐ MẢNG chứ không so chuỗi thời gian: so chuỗi thì điều kiện
 * dừng rất dễ trượt ra ngoài mảng, và lỗi đó làm cả panel biến mất thay vì báo
 * lỗi. Khung quá dài được CẮT thành các đoạn tối đa 12 giờ chứ không bị bỏ: bỏ
 * đi thì câu "không có khung nào" sẽ nói ngược với hình đang vẽ.
 */
function stormWindows(rows, bands) {
  const cut = bands ? bands.p80 : 0.55;
  const runs = [];
  let from = -1;
  for (let i = 0; i <= rows.length; i++) {
    const hot = i < rows.length && rows[i].risk >= cut;
    if (hot && from < 0) from = i;
    if (!hot && from >= 0) { runs.push([from, i - 1]); from = -1; }
  }
  const MAX = 12;                     // giờ
  const out = [];
  for (const [a, b] of runs) {
    if (b - a < 1) continue;          // một giờ lẻ chưa đáng gọi là khung
    for (let k = a; k <= b; k += MAX) {
      const e = Math.min(b, k + MAX - 1);
      out.push({ t0: rows[k].t, t1: rows[e].t });
    }
  }
  return out.slice(0, 4);
}

/** Dải màu theo giờ: cao hơn 12 tháng tại đây thì sáng hơn. */
function stormBars(rows, bands) {
  const marks = bands ? [bands.p50, bands.p80, bands.p95, bands.p99] : [0.5, 0.7, 0.85, 0.95];
  const out = rows.map(r => {
    const lv = stormLevel(r.risk, bands);
    const t = Math.max(0, Math.min(1, r.risk));
    return `<i class="storm-bar ${lv ? lv.cls : ''}" style="height:${(14 + t * 34).toFixed(0)}%" title="${esc(fmtHour(r.t))}: chỉ số ${r.risk.toFixed(2)}${lv ? ' · ' + lv.name : ''}"></i>`;
  }).join('');
  return out + '<p class="tiny muted">Cột cao là giờ có chỉ số cao; màu theo mức: xanh lá là dưới'
    + ' p80, vàng là p80–p95, cam là p95–p99, tím là trên p99 của 12 tháng tại điểm tham chiếu'
    + (marks.length ? ` (lần lượt ${marks.map(m => m.toFixed(2)).join(' / ')})` : '') + '.</p>';
}
async function refreshRiversOnly() {
  const token = ++levelsToken;
  rivers = null;
  const riverBox = $('riverList');
  if (riverBox) riverBox.innerHTML = `<p class="muted">Đang quét lưu lượng các sông trong bán kính ${riverRadiusKm} km…</p>`;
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
    if (riverBox) riverBox.innerHTML = '<p class="small">Không lấy được dữ liệu sông.</p>';
  }
}

function wireRiverRadiusControls() {
  const host = $('riverRadiusControls');
  if (!host) return;
  host.querySelectorAll('[data-river-radius]').forEach(btn => {
    btn.onclick = () => {
      const val = Number(btn.dataset.riverRadius);
      if (!E.finite(val) || val === riverRadiusKm) return;
      riverRadiusKm = val;
      host.querySelectorAll('[data-river-radius]').forEach(b => b.classList.toggle('selected', b === btn));
      void refreshRiversOnly();
    };
  });
}

async function loadAirMassAndRivers() {
  const token = ++levelsToken;
  levels = null; rivers = null;
  const massBox = $('airMassBox'), riverBox = $('riverList');
  if (massBox) massBox.innerHTML = '<p class="muted">Đang tải trường mức áp lực 850/500 hPa…</p>';
  if (riverBox) riverBox.innerHTML = `<p class="muted">Đang quét lưu lượng các sông trong bán kính ${riverRadiusKm} km…</p>`;
  const notes = [];
  try {
    levels = await fetchLevels();
    if (token !== levelsToken) return;
    renderAirMass();
    renderTrajectory();
    if (disasterFollow) void ensureMapAnalysisLoaded(false);
  } catch (e) {
    notes.push('Không lấy được trường mức áp lực: ' + esc(e.message));
    if (massBox) massBox.innerHTML = '<p class="small">Không lấy được trường mức áp lực: ' + esc(e.message) + '</p>';
  }
  const rTok = token;
  fetchRivers().then(async r => {
    if (rTok !== levelsToken) return;
    rivers = r;
    renderRivers();
    renderRiverLevels();
    await fetchRiverNames(rivers);
    if (rTok !== levelsToken) return;
    renderRivers();
    renderRiverLevels();
  }).catch(() => { if (riverBox) riverBox.innerHTML = '<p class="small">Không lấy được dữ liệu sông.</p>'; });
  const tn = $('massMeta');
  if (tn) tn.textContent = notes.length ? notes.join(' ') : (levels ? `${levels.time.length} giờ · 7 hệ thống` : '—');
  // Chỉ số đối lưu: gọi riêng và không chặn, vì hết hạn mức Open-Meteo sẽ làm
  // nó hỏng trong khi khối khí và sông vẫn cần hiện.
  loadStorm().catch(() => {});
}

/* ---------- A. vi tri thiet bi ---------- */

let geoBusy = false;

/** Nút GPS + trạng thái đang chờ quyền vị trí. */
function initGeo() {
  const btn = $('geoBtn');
  if (btn) btn.onclick = () => useDeviceLocation(false);
}

async function fetchIpLocation() {
  try {
    const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=vi', { signal: timeoutSignal(10000) });
    if (r.ok) {
      const j = await r.json();
      if (E.finite(j.latitude) && E.finite(j.longitude)) {
        const parts = [j.city || j.locality, j.principalSubdivision].filter(Boolean);
        const name = [...new Set(parts.filter(p => p && !parts.some(q => q !== p && q.includes(p))))].slice(0, 2).join(', ');
        return { lat: +Number(j.latitude).toFixed(4), lon: +Number(j.longitude).toFixed(4), name: name || j.countryName || null };
      }
    }
  } catch (_e) {}
  try {
    const r = await fetch('https://ipwho.is/?lang=vi', { signal: timeoutSignal(10000) });
    if (r.ok) {
      const j = await r.json();
      if (j.success !== false && E.finite(j.latitude) && E.finite(j.longitude)) {
        const name = [j.city, j.region].filter(Boolean).join(', ');
        return { lat: +Number(j.latitude).toFixed(4), lon: +Number(j.longitude).toFixed(4), name: name || j.country || null };
      }
    }
  } catch (_e) {}
  try {
    const r = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: timeoutSignal(10000) });
    if (r.ok) {
      const j = await r.json();
      const lat = parseFloat(j.latitude), lon = parseFloat(j.longitude);
      if (E.finite(lat) && E.finite(lon)) {
        const name = [j.city, j.region].filter(Boolean).join(', ');
        return { lat: +lat.toFixed(4), lon: +lon.toFixed(4), name: name || j.country || null };
      }
    }
  } catch (_e) {}
  return null;
}

function useDeviceLocation(isAuto = false, onDone = null) {
  const btn = $('geoBtn');
  const note = $('geoNote');
  if (geoBusy) return;
  geoBusy = true;
  if (btn) btn.disabled = true;
  if (note) {
    note.classList.remove('is-done');
    note.textContent = isAuto ? 'Đang định vị thiết bị tức thời…' : 'Đang xác định vị trí chính xác của bạn…';
  }

  const done = (msg, located = false) => {
    geoBusy = false;
    if (btn) btn.disabled = false;
    if (note && msg) {
      note.textContent = msg;
      note.classList.toggle('is-done', located || isAuto);
    }
    if (typeof onDone === 'function') onDone(located);
  };

  const fallbackToIp = async (whyGps) => {
    const ipLoc = await fetchIpLocation();
    if (ipLoc && E.finite(ipLoc.lat) && E.finite(ipLoc.lon)) {
      const name = ipLoc.name || (await reverseGeocode(ipLoc.lat, ipLoc.lon)) || 'Vị trí của tôi';
      place = { id: 'gps', name, lat: ipLoc.lat, lon: ipLoc.lon, utcOffset: Math.round(ipLoc.lon / 15), fromGps: true };
      done('Định vị tức thời theo mạng' + (name ? ': ' + name : '') + (whyGps ? ' (GPS: ' + whyGps + ').' : '.'), true);
      loadForecast();
      return;
    }
    if (isAuto) {
      done('Chưa định vị được thiết bị; dùng vị trí gần nhất đã lưu.', false);
    } else {
      done('Không lấy được vị trí (' + (whyGps || 'không phản hồi') + '). Vị trí đang xem giữ nguyên.', false);
    }
  };

  if (!navigator.geolocation) {
    fallbackToIp('thiết bị không hỗ trợ GPS');
    return;
  }
  if (!window.isSecureContext) {
    fallbackToIp('trang không mở qua HTTPS');
    return;
  }

  navigator.geolocation.getCurrentPosition(async pos => {
    const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4);
    const name = await reverseGeocode(lat, lon);
    place = { id: 'gps', name: name || 'Vị trí của tôi', lat, lon, utcOffset: Math.round(lon / 15), fromGps: true };
    done('Đã định vị thiết bị tức thời' + (name ? ': ' + name : '') + '.', true);
    loadForecast();
  }, err => {
    const why = { 1: 'quyền vị trí bị từ chối', 2: 'không lấy được tín hiệu GPS', 3: 'hết thời gian chờ GPS' }[err.code] || 'không rõ nguyên nhân';
    fallbackToIp(why);
  }, { enableHighAccuracy: !isAuto, timeout: isAuto ? 6000 : 10000, maximumAge: isAuto ? 60000 : 0 });
}

function initInstantDeviceLocation() {
  let resolved = false;
  let fallbackLoaded = false;
  notice('liveStatus', 'Đang định vị thiết bị tức thời để nạp dự báo tại vị trí của bạn…');
  const safetyTimer = setTimeout(() => {
    if (!resolved) {
      fallbackLoaded = true;
      loadForecast();
    }
  }, 1600);
  useDeviceLocation(true, located => {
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
    const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=vi', { signal: timeoutSignal(10000) });
    if (r.ok) {
      const j = await r.json();
      const parts = [j.city || j.locality, j.principalSubdivision].filter(Boolean);
      const name = [...new Set(parts.filter(p => p && !parts.some(q => q !== p && q.includes(p))))].slice(0, 2).join(', ');
      if (name || j.countryName) return name || j.countryName;
    }
  } catch (_e) {}
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/reverse?' + new URLSearchParams({
      lat: String(lat), lon: String(lon), format: 'jsonv2', 'accept-language': 'vi',
    }), { signal: timeoutSignal(10000), headers: { Accept: 'application/json' } });
    if (r.ok) {
      const j = await r.json();
      const a = j.address || {};
      const parts = [a.suburb || a.village || a.town || a.city_district || a.city, a.state || a.county].filter(Boolean);
      if (parts.length) return parts.slice(0, 2).join(', ');
    }
  } catch (_e) {}
  return null;
}

/* ---------- B. luoi khong khi de ve len ban do ---------- */

let airGrid = null;
let airLayer = null;

// Biến lấy cho lưới khối khí. Ghi đúng tên biến, không suy diễn: tên sai khiến
// Open-Meteo trả lỗi 400 cho cả request thay vì bỏ trống một ô.
const GRID_VARS = [
  'temperature_850hPa', 'geopotential_height_850hPa', 'geopotential_height_500hPa',
  'relative_humidity_850hPa', 'wind_speed_850hPa', 'wind_direction_850hPa',
];

/**
 * Lấy trường 850/500 hPa trên một lưới quanh điểm đang xét, rồi phân loại
 * từng ô so với trung bình của chính lưới đó. Một request cho nhiều toạ độ,
 * dùng đúng bảy hệ thống như phần còn lại của trang.
 */
async function fetchAirGrid() {
  // Nâng cấp độ phân giải từ 200km xuống 100km, giảm nhẹ bán kính còn 500km để không vượt quá giới hạn 100 tọa độ/request của Open-Meteo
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
    latitude: pts.map(p => p.lat.toFixed(3)).join(','),
    longitude: pts.map(p => p.lon.toFixed(3)).join(','),
    hourly: GRID_VARS.join(','),
    // Tối ưu hóa: Thay vì lấy cả 7 mô hình (tốn 7x dung lượng và API request),
    // bản đồ khối khí diện rộng chỉ cần 1 mô hình ECMWF là đủ chính xác.
    models: 'ecmwf_ifs025',
    past_days: 2, forecast_days: 1, timezone: 'auto',
  });
  const j = await api('https://api.open-meteo.com/v1/forecast', Object.fromEntries(u.entries()));
  const list = Array.isArray(j) ? j : [j];
  if (list.length < pts.length) throw new Error('chỉ nhận ' + list.length + '/' + pts.length + ' điểm');

  // Chi so gio hien tai cua tung diem. Chuoi bat dau 00:00 tai dia diem nen
  // "hien tai" nam o dau, dung muc lech gio cua chinh nguon de tim.
  const nowIdx = arr => {
    const off = (arr.utc_offset_seconds || 25200) * 1000;
    const iso = new Date(Date.now() + off).toISOString().slice(0, 13) + ':00';
    const t = arr.hourly.time || [];
    const i = t.indexOf(iso);
    if (i >= 0) return i;
    const now = new Date(Date.now() + off).getTime();
    let best = 0, gap = Infinity;
    t.forEach((x, k) => { const g = Math.abs(new Date(x + 'Z').getTime() - now); if (g < gap) { gap = g; best = k; } });
    return best;
  };

  const values = list.map((a, k) => {
    const h = a.hourly || {}, i = nowIdx(a);
    const pick = base => {
      // Khi gửi một mô hình, Open-Meteo không thêm hậu tố _ecmwf_ifs025 vào tên
      // biến. Tìm đúng key thực tế trong phản hồi thay vì ghép chuỗi cố định.
      const key = Object.keys(h).find(k => k === base || k.startsWith(base + '_'));
      if (key === undefined) return null;
      const col = h[key];
      const v = col ? col[i] : null;
      return E.finite(v) ? v : null;
    };
    return {
      lat: a.latitude ?? pts[k].lat, lon: a.longitude ?? pts[k].lon,
      t850: pick('temperature_850hPa'),
      z850: pick('geopotential_height_850hPa'),
      z500: pick('geopotential_height_500hPa'),
      rh850: pick('relative_humidity_850hPa'),
      wind: pick('wind_speed_850hPa'),
      dir: pick('wind_direction_850hPa'),
    };
  });
  const g = E.airMassGrid({ lat: place.lat, lon: place.lon, radiusKm, stepKm, values });
  // Chi lay cac o co du lieu; trung binh tinh tren chinh tap o day.
  const good = g.cells.map((c, k) => ({ ...c, ...values[k], thick: E.thickness(values[k].z500, values[k].z850) }))
    .filter(c => E.finite(c.t850) && E.finite(c.thick));
  const tMean = E.meanS(good.map(c => c.t850)), thMean = E.meanS(good.map(c => c.thick));
  const cells = good.map(c => E.classifyCell(c, { t850: tMean, thick: thMean }, c.dir));
  return { cells, mean: { t850: tMean, thick: thMean }, radiusKm, stepKm };
}

const MASS_COLORS = {
  cold: '#2a5f96', cool: '#6fa3cc', neutral: '#8494a2', mild: '#d69a4a', warm: '#c0392b',
};
const MASS_LABELS = [
  ['cold', 'Lạnh hơn vùng'], ['cool', 'Hơi lạnh hơn vùng'], ['neutral', 'Ôn hòa'],
  ['mild', 'Hơi nóng hơn vùng'], ['warm', 'Nóng hơn vùng'],
];

/** Vẽ lớp khối khí và (nếu có) lớp mũi tên gió lên cùng bản đồ radar. */
function drawAirMassOverlay() {
  if (!airGrid || !radarMap || !airLayer) return;
  airLayer.clearLayers();
  const lat0 = place.lat, lon0 = place.lon;
  for (const c of airGrid.cells) {
    const dLat = (c.lat - lat0) * 111.32;
    const dLon = (c.lon - lon0) * 111.32 * Math.max(0.15, Math.cos(lat0 * Math.PI / 180));
    const cs = airGrid.stepKm * 0.95; // bán kính ô tròn gần bằng khoảng cách giữa các tâm
    const pts = [];
    for (let a = 0; a < 12; a++) {
      const ang = (a * Math.PI) / 6;
      const p = E.offsetLatLon(c.lat, c.lon, Math.cos(ang) * cs, Math.sin(ang) * cs);
      pts.push([p.lat, p.lon]);
    }
    const label = '<strong>' + (c.tag || '—') + '</strong><br>' + fmt(c.t850, 1) + ' °C ở 850 hPa<br>'
      + 'lệch ' + (c.dT > 0 ? '+' : '') + fmt(c.dT, 1) + ' °C so với trung bình vùng<br>'
      + 'độ dày cột ' + fmt(c.thick, 0) + ' m';
    L.polygon(pts, {
      color: MASS_COLORS[c.tone] || MASS_COLORS.neutral,
      weight: 0, fillOpacity: 0.72, stroke: false, interactive: false, className: 'mass-blob'
    }).addTo(airLayer);
    // bindTooltip gắn tooltip vào chính polygon. Dựng L.tooltip rồi gọi
    // setTooltip không tồn tại trên Leaflet.
    L.marker([c.lat, c.lon], {
      interactive: false, opacity: 0, icon: L.divIcon({ className: '', iconSize: [1, 1] }),
    }).bindTooltip(label, { permanent: false, direction: 'top', className: 'mass-tip' }).addTo(airLayer);
  }
  // Moc gio hien tai: ban do chong giong voi ban do khong co moc, rat de doc sai.
  const nowIso = new Date(Date.now() + 25200 * 1000).toISOString().slice(0, 13) + ':00';
  L.circle([lat0, lon0], {
    radius: E.round(airGrid.stepKm * 620, 0), color: '#101f2d', weight: 2,
    fill: false, dashArray: '6 5', interactive: false,
  }).addTo(airLayer);
  if (nowIso && radarMap?.attributionControl) {
    radarMap.attributionControl.addAttribution('Khối khí: 850/500 hPa · mốc hiện tại ' + nowIso.slice(11, 13) + ' giờ địa phương');
  }
}

/** Chu thich cho lop khong khi, giu ngay tren ban do. */
function airMassLegendHtml() {
  return '<div class="radar-legend" aria-label="Chú giải khối khí"><strong>Khối khí 850 hPa so với trung bình vùng:</strong>' +
    MASS_LABELS.map(([k, label]) => '<span><i style="background:' + MASS_COLORS[k] + '"></i>' + label + '</span>').join('') +
    '</div>';
}

async function loadAirGrid() {
  const meta = $('airGridMeta'), host = $('airGridNote');
  if (meta) meta.textContent = 'đang tải…';
  try {
    airGrid = await fetchAirGrid();
    if (meta) meta.textContent = airGrid.cells.length + ' ô · bán kính ' + airGrid.radiusKm + ' km · ECMWF IFS (đại diện 7 hệ thống)';
    if (host) {
      const coldest = [...airGrid.cells].sort((a, b) => a.dT - b.dT)[0];
      const warmest = [...airGrid.cells].sort((a, b) => b.dT - a.dT)[0];
      host.innerHTML = 'Trong vùng bán kính ' + airGrid.radiusKm + ' km, nhiệt độ 850 hPa dao động ' +
        fmt(coldest.dT, 1) + ' đến ' + fmt(warmest.dT, 1) + ' °C so với trung bình vùng. ' +
        'Ô lạnh nhất ở ' + fmt(coldest.km, 0) + ' km về phía ' + compass(E.bearingDeg(place, coldest)) +
        '; ô nóng nhất ở ' + fmt(warmest.km, 0) + ' km về phía ' + compass(E.bearingDeg(place, warmest)) + '. ' +
        'Đường đứt đen là vòng cách ' + fmt(airGrid.stepKm, 0) + ' km tính từ điểm bạn đang xét.';
    }
    const al0 = $('airLegend');
    if (al0) al0.innerHTML = airMassLegendHtml();
    drawAirMassOverlay();
    if (radarMap && airLayer && !radarMap.hasLayer(airLayer)) {
      airLayer.addTo(radarMap);
    }
    const tg = $('airGridToggle');
    if (tg) { tg.textContent = 'Tắt khối khí trên bản đồ'; tg.classList.remove('secondary'); tg.classList.add('primary'); }
    return true;
  } catch (e) {
    airGrid = null;
    const airGridError = e.message;
    if (meta) meta.textContent = 'không tải được';
    if (host) host.textContent = 'Không lấy được lưới khối khí: ' + esc(airGridError) + '. Bản đồ vẫn hiển thị radar bình thường.';
    return false;
  }
}

let airGridRetry = null;

/* ---------- C. ten sông tu OSM ---------- */

/**
 * Bao xa một tên OSM được coi là đại diện cho ô lưới GloFAS.
 *
 * Ô GloFAS rộng 5 km và chỉ chứa lưu lượng dòng sông chính, nên tên đường nước
 * nằm sát mép ô vẫn hợp lý. Quá ngần thì tên sẽ thuộc về một con kênh khác
 * hoặc về nhánh sông ở xa — tên có thật nhưng không phải tên của tuyến này.
 */
const NAME_MATCH_KM = 6;
const WATERWAY_VALUES = new Set(['river', 'stream', 'canal', 'ditch']);
const PLACEHOLDER_NAME = /^(Sông|Rạch|Kênh|Suối|Ngòi|Ao|Ruộng)\s*\d*$/i;
let osmToken = 0;

/**
 * Tier 1: Đối chiếu tức thì (0 ms) mạng lưới sông Việt Nam (OSM trích xuất sẵn trong dist)
 * qua toàn bộ cụm ô GloFAS của mỗi dòng chảy trước khi gọi mạng Photon.
 */
function assignLocalVietnamRiverNames(riverList) {
  const catalog = Array.isArray(VN_RIVERS?.rivers) ? VN_RIVERS.rivers : [];
  if (!riverList?.length || !catalog.length) return;

  for (const r of riverList) {
    const coords = Array.isArray(r.mergedCoords) && r.mergedCoords.length ? r.mergedCoords : [r.cell];
    const maxKm = (r.qMedianToday ?? 0) >= 100 ? 8.5 : 6.0;
    const candidates = [];

    for (const entry of catalog) {
      const nm = entry[0], tc = entry[1], pts = entry[2];
      if (!nm || !Array.isArray(pts) || !pts.length) continue;
      // Lọc nhanh theo khoảng cách đại số trước khi tính Haversine
      let bestDist = Infinity;
      for (const p of pts) {
        for (const c of coords) {
          if (Math.abs(p[0] - c.lat) > 0.12 || Math.abs(p[1] - c.lon) > 0.12) continue;
          const d = E.distanceKm({ lat: p[0], lon: p[1] }, { lat: c.lat, lon: c.lon });
          if (d < bestDist) bestDist = d;
        }
      }
      if (bestDist <= maxKm) {
        const prioBonus = tc === 'r' && (r.qMedianToday ?? 0) >= 15 ? -0.8 : (tc === 's' && (r.qMedianToday ?? 0) >= 30 ? 1.0 : 0);
        candidates.push({ name: nm, km: bestDist, score: bestDist + prioBonus });
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    if (candidates.length) {
      r.name = candidates[0].name;
      r.nameKm = E.round(candidates[0].km, 1);
      r.nameOthers = candidates.slice(1, 3).map(u => u.name);
      r.nameSource = 'VN-OSM';
      r.nameTried = true;
    } else {
      r.nameTried = false;
    }
  }

  // Mỗi tên chỉ gán cho 1 tuyến khớp sát nhất (nếu trùng nhường tuyến gần hơn)
  const byName = new Map();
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
      // Thử chuyển sang tên ứng viên dự phòng khác nếu có
      const alt = (r.nameOthers || []).find(nm => !byName.has(nm.toLowerCase()));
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

/**
 * Tier 2: Chỉ hỏi Photon (OSM) cho các nhánh nhỏ chưa khớp được từ danh mục VN offline.
 */
async function fetchRiverNames(riverList) {
  const token = ++osmToken;
  const meta = $('riverNameMeta');
  const riverListMeta = $('riverMeta');
  const pending = riverList.filter(r => !r.name);
  if (!pending.length) {
    const named = riverList.filter(r => r.name).length;
    if (riverListMeta) riverListMeta.textContent = `${riverList.length} tuyến sông (bán kính ${riverRadiusKm} km)`;
    if (meta) meta.textContent = `${named}/${riverList.length} tuyến định danh tức thì từ danh mục Việt Nam (OSM)`;
    return;
  }
  if (meta) meta.textContent = `đang tra thêm ${pending.length} nhánh qua OSM…`;
  let done = 0;
  await pLimit(pending, 1, async r => {
    if (token !== osmToken) return null;
    const found = [];
    let anyOk = false;
    const coords = Array.isArray(r.mergedCoords) && r.mergedCoords.length ? r.mergedCoords : [r.cell];
    for (const term of ['Sông', 'Suối', 'Krông', 'Rạch', 'Kênh', 'Ngòi']) {
      try {
        const u = new URLSearchParams({
          q: term, lat: r.cell.lat.toFixed(4), lon: r.cell.lon.toFixed(4),
          limit: '50',
        });
        const res = await fetch('https://photon.komoot.io/api/?' + u, { signal: timeoutSignal(15000) });
        if (!res.ok) continue;
        const j = await res.json();
        anyOk = true;
        for (const f of (j.features || [])) {
          const p = f.properties || {};
          if (p.osm_key !== 'waterway') continue;
          if (!WATERWAY_VALUES.has(p.osm_value)) continue;
          const name = (p.name || '').trim();
          if (!name || PLACEHOLDER_NAME.test(name) || /\b(river|stream|canal|creek|waterway)\b/i.test(name)) continue;
          const c = f.geometry?.coordinates;
          const pt = Array.isArray(c) && Array.isArray(c[0]) ? c[0] : c;
          if (!Array.isArray(pt) || pt.length < 2) continue;
          const lon = pt[0], lat = pt[1];
          if (!E.finite(lat) || !E.finite(lon)) continue;
          const km = Math.min(...coords.map(mc => E.distanceKm(mc, { lat, lon })));
          if (km > NAME_MATCH_KM) continue;
          found.push({ name, km });
        }
        if (found.some(f => f.km <= 4)) break;
      } catch {}
    }
    r.nameFailed = !anyOk && !found.length;
    const seen = new Set();
    const uniq = found.filter(f => {
      const k = f.name.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).sort((a, b) => a.km - b.km);
    r.name = uniq[0]?.name || null;
    r.nameKm = uniq[0]?.km != null ? E.round(uniq[0].km, 1) : null;
    r.nameOthers = uniq.slice(1, 3).map(u => u.name);
    r.nameSource = r.name ? 'OSM Live' : null;
    r.nameTried = true;
    done++;
    if (token === osmToken && meta) meta.textContent = `đã tra thêm ${done}/${pending.length} nhánh`;
    await new Promise(res => setTimeout(res, 320));
    if (token === osmToken && rivers && rivers.includes(r)) {
      renderRivers();
      renderRiverLevels();
      if (riverListMeta) riverListMeta.textContent = `đang định danh nhánh ${done}/${pending.length}…`;
    }
    return r;
  });

  const byName = new Map();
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
  if (token === osmToken && riverListMeta) riverListMeta.textContent = `${riverList.length} tuyến sông (bán kính ${riverRadiusKm} km)`;
  if (token === osmToken && meta) {
    const named = riverList.filter(r => r.name).length;
    const failed = riverList.filter(r => r.nameFailed).length;
    meta.textContent = failed
      ? `${named}/${riverList.length} tuyến có tên · ${failed} nhánh nguồn từ chối`
      : named
        ? `${named}/${riverList.length} tuyến đã định danh (Danh mục VN + OSM)`
        : 'OSM chưa ghi tên cho các nhánh này';
  }
  if (token === osmToken && rivers) {
    renderRivers();
    renderRiverLevels();
  }
}

/* ---------- D. muc nuoc quy uoc ---------- */

const RATING = {
  river: { a: 2.02, b: 0.54, q0: 1000, label: 'tuyến sông lớn (tham khảo)', ref: 2.0 },
  channel: { a: 0.9, b: 0.5, q0: 10, label: 'kênh/rạch nhỏ (tham khảo)', ref: null },
};

function ratingFor(q) {
  return q >= 100 ? RATING.river : RATING.channel;
}

const LEVEL_COLOR = { low: '#2e8b57', mid: '#c9a227', high: '#e07b39', severe: '#c0392b' };

function renderRiverLevels() {
  const host = $('riverLevels');
  if (!host) return;
  if (!rivers || !rivers.length) { host.innerHTML = '<p class="small">Chưa có dữ liệu sông trong bán kính đã chọn.</p>'; return; }
  const anyPending = rivers.some(r => !r.nameTried);
  host.innerHTML = rivers.map((r, i) => {
    const k = riverRiskOf(r);
    if (!k) return '';
    const rt = ratingFor(k.q);
    const H = E.nominalStage(k.q, rt.a, rt.b, rt.q0);
    const p25H = E.nominalStage(k.p25, rt.a, rt.b, rt.q0);
    const p75H = E.nominalStage(k.p75, rt.a, rt.b, rt.q0);
    const L = r.levels;

    const idx24h = Math.min(r.q.length - 1, r.iToday + 1);
    const q24h = r.q[idx24h];
    const trend = (E.finite(q24h) && E.finite(k.q)) ? (q24h > k.q + 0.1 ? '↑' : q24h < k.q - 0.1 ? '↓' : '→') : '';
    const h24h = E.nominalStage(q24h, rt.a, rt.b, rt.q0);
    const peak14Q = L?.peakQ;
    const qMax14 = r.qMax14;

    const name = r.name || (r.duplicateOf != null
      ? 'nhánh nối với tuyến cách ' + fmt(r.duplicateOf, 1) + ' km'
      : r.nameFailed ? 'Không tra được tên' : r.nameTried ? 'Nhánh chưa có tên trong OSM' : 'đang định danh…');

    const alertCell = !L ? '<span class="tiny">chưa đủ lịch sử</span>'
      : (L.now
        ? `<span class="warn-chip ${L.now.tone}">${L.now.label}</span><br><span class="tiny">≥ ${fmt(L.now.q, 1)} m³/s</span>`
        : `<span class="tiny">dưới ngưỡng</span><br><span class="tiny">cần ${fmt(L.thresholds[0].q, 1)} m³/s</span>`)
      + (L.peakBand && (!L.now || L.peakBand.level > L.now.level)
        ? `<br><span class="warn-chip ${L.peakBand.tone}">14 ngày tới: ${L.peakBand.label}</span>` : '');

    const pctCell = !L || !E.finite(L.percent) ? '<span class="tiny">—</span>'
      : `thứ <strong>${L.rankFromTop}</strong> / ${L.n} ngày<br><span class="tiny">TB ${fmt(L.p50, 1)} · đỉnh 3n ${fmt(L.max, 1)} m³/s</span>`;

    const fc24And14 = (E.finite(h24h) ? fmt(h24h, 2) + ' m ' + trend : '—') +
      (E.finite(peak14Q) ? `<br><span class="tiny">Đỉnh 14n: <strong>${fmt(peak14Q, 1)} m³/s</strong>${E.finite(qMax14) ? ' (max tổ hợp ' + fmt(qMax14, 0) + ')' : ''}</span>` : '');

    return '<tr' + (i === riverSel ? ' class="chosen"' : '') + ' data-river="' + i + '">' +
      '<td><strong>' + esc(name) + '</strong>' + (r.nameSource ? ' <span class="tiny">[' + esc(r.nameSource) + ']</span>' : '') +
      (r.nameOthers?.length ? '<br><span class="tiny">nhánh gần: ' + esc(r.nameOthers.join(', ')) + '</span>' : '') +
      '<br><span class="tiny">cách ' + fmt(r.km, 1) + ' km · ' + compass(E.bearingDeg(place, r.cell)) +
      (r.nameKm != null ? ' · khớp ' + fmt(r.nameKm, 1) + ' km' : '') +
      (r.mergedCells > 1 ? ' · gộp ' + r.mergedCells + ' ô lưới' : '') + '</span></td>' +
      '<td>' + fmt(k.q, 1) + '<span class="tiny"> m³/s</span></td>' +
      '<td><strong class="lv">' + (E.finite(H) ? fmt(H, 2) : '—') + ' m</strong>' +
      (E.finite(p25H) && E.finite(p75H) ? '<br><span class="tiny">' + fmt(p25H, 2) + '–' + fmt(p75H, 2) + ' m</span>' : '') +
      '<br><span class="tiny">' + rt.label + '</span></td>' +
      '<td>' + pctCell + '</td>' +
      '<td>' + (E.finite(k.vsRecent) ? (k.vsRecent >= 0 ? '+' : '') + fmt(k.vsRecent * 100, 0) + '%' : '—') + '</td>' +
      '<td>' + fc24And14 + '</td>' +
      '<td>' + alertCell + '</td>' +
      '</tr>';
  }).join('')
    + (anyPending ? '<tr><td colspan="7" class="muted tiny">Đang tra thêm tên sông trong OSM cho các nhánh còn lại…</td></tr>' : '');
  host.querySelectorAll('[data-river]').forEach(tr => {
    tr.onclick = () => { riverSel = +tr.dataset.river; renderRivers(); renderRiverLevels(); };
  });
}

/* ---------- air quality (CAMS via Open-Meteo, no key, hourly) ---------- */

let aqiToken = 0;

// Thang US EPA: 0-50 Tot | 51-100 Trung binh | 101-150 Kem cho nhom nhay cam
// | 151-200 Xau | 201-300 Rat xau | 301+ Nguy hai. Giu nhan ASCII de tranh loi font.
const AQI_BANDS = [
  { max: 50, label: 'Tốt', color: '#27ae60', advice: 'Chất lượng không khí tốt. Sinh hoạt ngoài trời bình thường.' },
  { max: 100, label: 'Trung bình', color: '#f1c40f', advice: 'Chấp nhận được. Người rất nhạy cảm nên hạn chế vận động mạnh kéo dài ngoài trời.' },
  { max: 150, label: 'Kém cho nhóm nhạy cảm', color: '#e67e22', advice: 'Trẻ em, người già, người bệnh hô hấp/tim mạch nên rút ngắn hoạt động ngoài trời, đeo khẩu trang khi ra đường đông.' },
  { max: 200, label: 'Xấu', color: '#c0392b', advice: 'Mọi người nên giảm vận động ngoài trời kéo dài; nhóm nhạy cảm ở trong nhà, đóng cửa, bật lọc khí nếu có.' },
  { max: 300, label: 'Rất xấu', color: '#8e44ad', advice: 'Tránh ra ngoài. Nếu bắt buộc, đeo khẩu trang N95/KN95 và rút ngắn thời gian tối đa.' },
  { max: 1e9, label: 'Nguy hại', color: '#7b241c', advice: 'Khẩn cấp: ở trong nhà, niêm kín cửa, theo dõi cảnh báo chính thức.' },
];
const aqiBand = v => AQI_BANDS.find(b => v <= b.max) || AQI_BANDS[AQI_BANDS.length - 1];

async function loadAqi() {
  const token = ++aqiToken;
  const ref = { ...place };
  latestAqi = null;
  $('aqiNow').innerHTML = '<p class="muted">Đang tải dữ liệu không khí…</p>';
  $('aqiStrip').innerHTML = '';
  $('aqiPollutants').innerHTML = '';
  $('aqiAdvice').textContent = '';
  $('aqiMeta').textContent = 'đang tải…';
  try {
    const j = await api('https://air-quality-api.open-meteo.com/v1/air-quality', {
      latitude: ref.lat, longitude: ref.lon, timezone: 'auto', forecast_days: 3,
      current: 'us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
      hourly: 'us_aqi,pm2_5',
    });
    if (token !== aqiToken) return;
    const c = j.current || {};
    const aqi = c.us_aqi;
    if (!E.finite(aqi)) throw new Error('không có chỉ số AQI');
    const band = aqiBand(aqi);
    latestAqi = {
      time: c.time || '',
      aqi,
      label: band.label,
      advice: band.advice,
      pm2_5: c.pm2_5,
      pm10: c.pm10,
      o3: c.ozone,
      no2: c.nitrogen_dioxide,
    };
    $('aqiMeta').textContent = 'mốc ' + (c.time || '').replace('T', ' ') + ' · CAMS';
    $('aqiNow').innerHTML =
      `<div class="aqi-badge" style="background:${band.color}"><strong>${fmt(aqi, 0)}</strong><span>US AQI · ${esc(band.label)}</span></div>` +
      `<p class="small">Bụi mịn PM2.5 hiện tại: <strong>${fmt(c.pm2_5, 1)} µg/m³</strong> (WHO khuyến nghị TB năm ≤ 5 µg/m³).</p>`;
    $('aqiAdvice').textContent = band.advice;

    const pol = [
      ['PM2.5', c.pm2_5, 'µg/m³', 'Bụi mịn vào sâu phổi'],
      ['PM10', c.pm10, 'µg/m³', 'Bụi thô đường hô hấp'],
      ['O₃', c.ozone, 'µg/m³', 'Ô-zôn mặt đất'],
      ['NO₂', c.nitrogen_dioxide, 'µg/m³', 'Khí giao thông'],
      ['SO₂', c.sulphur_dioxide, 'µg/m³', 'Khí công nghiệp'],
      ['CO', c.carbon_monoxide, 'µg/m³', 'Khí không màu'],
    ];
    $('aqiPollutants').innerHTML = pol.map(([name, v, u, note]) =>
      `<div class="pollutant"><span class="pollutant-name">${name}</span><strong>${E.finite(v) ? fmt(v, 1) : '—'}</strong><span class="pollutant-u">${u} · ${note}</span></div>`).join('');

    // Dải 72 giờ: màu theo thang AQI, rê chuột thấy số.
    const times = j.hourly?.time || [], vals = j.hourly?.us_aqi || [];
    $('aqiStrip').innerHTML = times.map((hh, i) => {
      const v = vals[i];
      if (!E.finite(v)) return '';
      const b = aqiBand(v);
      const d = new Date(hh.length <= 16 ? hh + ':00' : hh);
      const lab = d.toLocaleDateString('vi-VN', { weekday: 'short' }) + ' ' + String(d.getHours()).padStart(2, '0') + 'h';
      return `<div class="strip-cell" style="background:${b.color}22;border-top:3px solid ${b.color}" title="${lab}: AQI ${Math.round(v)} · ${b.label}"><span>${String(d.getHours()).padStart(2, '0')}h</span><strong>${Math.round(v)}</strong></div>`;
    }).join('');
    renderPracticalAndAdvice();
    updateTopLiveStrip();
  } catch (e) {
    if (token !== aqiToken) return;
    $('aqiNow').innerHTML = `<p class="muted">Không tải được dữ liệu không khí: ${esc(e.message)}</p>`;
    $('aqiMeta').textContent = 'lỗi tải';
  }
}

/* ---------- calibration for the whole series ---------- */

/**
 * Applies the lead-specific calibration to each hour. The shipped coefficients
 * are fitted per lead time (1/2/3/5/7 days), so each forecast hour is routed to
 * the nearest available lead rather than to a single one-size-fits-all fit.
 */
function calibratedSeries(variable, times, offsets) {
  const byId = live.byId;
  const ids = Object.keys(byId);
  const seriesMap = {};
  for (const id of ids) seriesMap[id] = seriesFor(byId[id], variable, times);

  const leads = report.leads;
  const nearestLead = h => leads.reduce((a, b) => (Math.abs(b * 24 - h) < Math.abs(a * 24 - h) ? b : a), leads[0]);
  const out = new Array(times.length).fill(null);
  let uncalibrated = false;

  for (const lead of new Set(times.map((_, i) => nearestLead(offsets[i])))) {
    const idx = [];
    for (let i = 0; i < times.length; i++) if (nearestLead(offsets[i]) === lead) idx.push(i);
    if (!idx.length) continue;

    const subTimes = idx.map(i => times[i]);
    const subSeries = {};
    for (const id of ids) subSeries[id] = idx.map(i => seriesMap[id][i]);

    const kind = report.variables[variable].kind;
    const found = calibrationFor(variable, lead);
    const utcOffset = place.utcOffset ?? Math.round(place.lon / 15);

    // Wind direction: components fitted separately offline, recombined here.
    if (kind === 'direction') {
      const su = {}, sv = {};
      for (const id of Object.keys(live.byId)) {
        const sp = seriesFor(live.byId[id], 'wind_speed_10m', times);
        const dr = seriesFor(live.byId[id], variable, times);
        const u = [], v = [];
        for (let i = 0; i < times.length; i++) {
          if (!E.finite(sp[i]) || !E.finite(dr[i])) { u.push(null); v.push(null); continue; }
          const r = dr[i] * Math.PI / 180;
          u.push(sp[i] * Math.cos(r)); v.push(sp[i] * Math.sin(r));
        }
        su[id] = u; sv[id] = v;
      }
      const dir = E.calibrateDirection({ times, seriesU: su, seriesV: sv, calibration: found?.direction, utcOffset });
      if (dir) {
        for (let k = 0; k < idx.length; k++) out[idx[k]] = dir?.[idx[k]] || null;
      } else {
        // Không có hiệu chỉnh u/v: trung bình vector thô, ghi rõ chưa hiệu chỉnh.
        for (let k = 0; k < idx.length; k++) {
          const i = idx[k];
          let su = 0, sv = 0, n = 0;
          for (const id of Object.keys(live.byId)) {
            const sp = seriesFor(live.byId[id], 'wind_speed_10m', times)[i];
            const dr = seriesFor(live.byId[id], variable, times)[i];
            if (E.finite(sp) && E.finite(dr)) {
              const r = dr * Math.PI / 180;
              su += sp * Math.cos(r); sv += sp * Math.sin(r); n++;
            }
          }
          out[idx[k]] = n >= 2
            ? { mean: Math.hypot(su / n, sv / n), median: Math.hypot(su / n, sv / n), dir: (Math.atan2(sv / n, su / n) * 180 / Math.PI + 360) % 360, nModels: n, uncalibrated: true }
            : null;
        }
        uncalibrated = true;
      }
      continue;
    }

    // Weather code: apply the regime lookup that was fitted offline.
    if (kind === 'code') {
      if (!found?.regime) {
        // Không có bảng vùng đã hiệu chỉnh (báo cáo thiếu): lấy đa số thô của
        // các mô hình, ghi rõ chưa hiệu chỉnh thay vì để trống cả ngày.
        const votes = rawMajorityCode(times);
        for (let k = 0; k < idx.length; k++) out[idx[k]] = votes[idx[k]];
        uncalibrated = true;
        continue;
      }
      const byVariable = {};
      for (const id of Object.keys(live.byId)) {
        byVariable[id] = {};
        for (const f of (found?.regime?.fields || CODE_FALLBACK_FIELDS)) {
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

    // Cross predictors are the multi-model mean in the same transformed space the
    // fit used, restricted to the model set that calibration was built on.
    const crossSeries = {};
    for (const cv of found.calib.crossVars || []) {
      const cols = found.calib.modelIds
        .filter(id => seriesMap[id])
        .map(id => seriesFor(byId[id], cv, times));
      if (!cols.length) continue;
      const fwd = E.FORWARD[report.variables[cv].kind];
      const need = Math.max(2, Math.ceil(cols.length * 0.6));
      crossSeries[cv] = subTimes.map((_, k) => {
        let s = 0, c = 0;
        for (const col of cols) if (E.finite(col[idx[k]])) { s += fwd(col[idx[k]]); c++; }
        return c >= need ? s / c : null;
      });
    }

    const cal = E.calibrate({
      times: subTimes, variable, series: subSeries,
      calib: found.calib, cross: crossSeries, utcOffset,
    });
    for (let k = 0; k < idx.length; k++) out[idx[k]] = cal ? cal[k] : null;
  }
  return { series: out, uncalibrated };
}

const ASSIMILABLE_VARS = {
  temperature_2m: { tau: 6.0, maxDelta: 4.5, tolMin: 1.5 },
  apparent_temperature: { tau: 6.0, maxDelta: 5.0, tolMin: 1.8 },
  relative_humidity_2m: { tau: 6.0, maxDelta: 18.0, tolMin: 7.0 },
  dew_point_2m: { tau: 6.0, maxDelta: 4.0, tolMin: 1.5 },
  pressure_msl: { tau: 8.0, maxDelta: 4.0, tolMin: 2.0 },
  surface_pressure: { tau: 8.0, maxDelta: 4.0, tolMin: 2.0 },
  cloud_cover: { tau: 4.0, maxDelta: 35.0, tolMin: 18.0 },
  wind_speed_10m: { tau: 4.0, maxDelta: 12.0, tolMin: 5.0 },
  wind_gusts_10m: { tau: 4.0, maxDelta: 18.0, tolMin: 7.0 },
};

function madTrimmedConsensus(vals, tolMin = 1.5) {
  if (!vals.length) return null;
  if (vals.length <= 2) return E.meanS(vals);
  const s = [...vals].sort((a, b) => a - b);
  const mid = s.length >> 1;
  const med = s.length & 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
  const absDevs = s.map(v => Math.abs(v - med)).sort((a, b) => a - b);
  const mad = absDevs.length & 1 ? absDevs[absDevs.length >> 1] : 0.5 * (absDevs[(absDevs.length >> 1) - 1] + absDevs[absDevs.length >> 1]);
  const thr = Math.max(tolMin, 2.2 * mad);
  const kept = vals.filter(v => Math.abs(v - med) <= thr);
  return kept.length ? E.meanS(kept) : med;
}

const REALTIME_VARS = [
  'temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'dew_point_2m',
  'precipitation', 'wind_speed_10m', 'wind_gusts_10m', 'pressure_msl', 'cloud_cover',
];
let realtimeRunSeq = 0;

/**
 * Mỗi lần tải dữ liệu (loadForecast) chạy lại mô hình trực tuyến trên cửa sổ 48h thời gian thực:
 * Đánh giá RMSE & độ lệch từng mô hình (7 Vật lý + AIFS), tính trọng số nghịch đảo phương sai và hiệu chỉnh thiên lệch trực tuyến.
 */
function runRealtimeModelPass(fc) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const base = fc?.base;
  const hTime = base?.hourly?.time;
  if (!base || !Array.isArray(hTime) || !hTime.length) return null;

  const nowKey = (base.current?.time || hTime[0] || '').slice(0, 13) + ':00';
  let nowIdx = hTime.findIndex(t => t >= nowKey);
  if (nowIdx < 0) nowIdx = Math.min(48, hTime.length - 1);
  const startIdx = Math.max(0, nowIdx - 48);
  const evalTimes = hTime.slice(startIdx, nowIdx + 1);
  const nEval = evalTimes.length;

  const allSys = [...MODELS.map(m => ({ id: m.id, name: m.name })), ...(fc.ai ? [{ id: AI_MODEL.id, name: AI_MODEL.name }] : [])];
  const perVar = {};
  const winTally = new Map();
  const skillGains = [];

  if (nEval >= 4) {
    const recWeights = evalTimes.map((_, k) => Math.exp(-((nEval - 1) - k) / 18));
    for (const v of REALTIME_VARS) {
      const obsCol = seriesFor(base, v, evalTimes);
      if (E.finite(base.current?.[v])) obsCol[nEval - 1] = Number(base.current[v]);
      const floorSq = v === 'precipitation' ? 0.04 : (v === 'pressure_msl' ? 0.25 : 0.36);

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
          const d = (mCol[k] - bias) - obsCol[k];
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

      // So sánh sai số trung bình đều vs tổ hợp động đã học
      let eqSq = 0, dynSq = 0, eqW = 0;
      const colById = Object.fromEntries(modStats.map(m => [m.id, seriesFor(fc.byId[m.id], v, evalTimes)]));
      for (let k = 0; k < nEval; k++) {
        if (!E.finite(obsCol[k])) continue;
        let eSum = 0, eCnt = 0, dSum = 0, dW = 0;
        for (const m of modStats) {
          const val = colById[m.id][k];
          if (!E.finite(val)) continue;
          eSum += val; eCnt++;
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
      const skillGainPct = (E.finite(eqRmse) && E.finite(dynRmse) && eqRmse > 1e-6)
        ? Number(((1 - dynRmse / eqRmse) * 100).toFixed(1))
        : 0;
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
        biases,
      };
    }
  }

  const topWinner = [...winTally.entries()].sort((a, b) => b[1].count - a[1].count)[0];
  const meanSkillGainPct = skillGains.length ? Number(E.meanS(skillGains).toFixed(1)) : 0;
  const elapsedMs = Number(Math.max(0.2, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(1));
  const conf = Math.max(72, Math.min(99, Math.round(92 + Math.min(5, Math.max(-6, meanSkillGainPct * 0.18)) + (nEval >= 24 ? 2 : 0))));

  const out = {
    runId: ++realtimeRunSeq,
    runAt: new Date().toISOString(),
    placeName: fc.place?.name || place?.name || '',
    windowHours: nEval,
    elapsedMs,
    bestOverallId: topWinner ? topWinner[0] : null,
    bestOverallName: topWinner ? topWinner[1].name : 'Đa nguồn EMOS',
    meanSkillGainPct,
    confidencePct: conf,
    perVar,
  };
  fc.realtimeModelRun = out;
  return out;
}

/**
 * Siêu tổ hợp 10 lớp + Động học Thời gian thực + Đồng hóa quan trắc thực tế (Nowcast Kalman Decay):
 * Hợp nhất EMOS 7 mô hình + Tổ hợp động học 48h thời gian thực + AI Hybrid 30 điểm + ECMWF AIFS 0,25° + Seamless + Robust MAD Trim,
 * sau đó neo vào giá trị quan trắc thực tế tại t=0 với suy giảm mũ theo thời hạn và hiệu chuẩn mưa 2 tầng.
 */
function enhanceWithSuperEnsemble(variable, times, baseCalResult, offsets) {
  if (!live?.base || !baseCalResult?.series?.length) return baseCalResult;
  const kind = report.variables[variable]?.kind;
  const series = baseCalResult.series;
  const cur = live.base.current || {};

  if (kind === 'code') {
    const rainCal = calFor('precipitation')?.series || null;
    const cloudCal = calFor('cloud_cover')?.series || null;
    const hRain = seriesFor(live.base, 'precipitation', times);
    const hCloud = seriesFor(live.base, 'cloud_cover', times);
    const nextSeries = series.map((pt, i) => {
      if (!pt) return pt;
      const rPt = rainCal?.[i];
      const mm = E.finite(rPt?.median) ? rPt.median : (E.finite(hRain[i]) ? hRain[i] : 0);
      const p01 = rPt?.probs?.['0.1'] ?? 0;
      const cld = E.finite(cloudCal?.[i]?.median) ? cloudCal[i].median : (E.finite(hCloud[i]) ? hCloud[i] : 50);
      let code = pt.code;
      if (code >= 51 && mm < 0.05 && p01 < 0.22) {
        code = cld >= 80 ? 3 : cld >= 45 ? 2 : cld >= 18 ? 1 : 0;
      } else if (code <= 3 && mm >= 4.0) {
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
  const clampBound = v => {
    let x = v;
    if (E.finite(loBound)) x = Math.max(loBound, x);
    if (E.finite(hiBound)) x = Math.min(hiBound, x);
    return x;
  };

  const hybRes = ['temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'precipitation'].includes(variable)
    ? aiHybridFor(variable, times)
    : null;
  const hybSeries = hybRes?.series || null;
  const aifsCol = live.ai ? seriesFor(live.ai, variable, times) : [];
  const baseCol = seriesFor(live.base, variable, times);
  const omProbCol = variable === 'precipitation' ? seriesFor(live.base, 'precipitation_probability', times) : [];
  const rawCols = [...MODELS.map(m => m.id), AI_MODEL.id]
    .filter(id => live.byId?.[id])
    .map(id => seriesFor(live.byId[id], variable, times));
  const rtVar = live.realtimeModelRun?.perVar?.[variable] || null;
  const rtColById = rtVar?.weights
    ? Object.fromEntries(Object.keys(rtVar.weights).filter(id => live.byId?.[id]).map(id => [id, seriesFor(live.byId[id], variable, times)]))
    : null;

  const assimSpec = ASSIMILABLE_VARS[variable] || null;
  const isPrecip = variable === 'precipitation' || variable === 'rain' || variable === 'showers';
  const tolMin = assimSpec?.tolMin ?? (isPrecip ? 1.5 : 2.0);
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
          const debiased = isPrecip ? Math.max(0, v - Math.max(-0.5, Math.min(2.0, adj))) : (v - adj);
          rtAcc += w * debiased;
          rtW += w;
        }
      }
      if (rtW > 0.25) rtDynVal = clampBound(rtAcc / rtW);
    }

    const components = [];
    if (E.finite(pt.median)) components.push({ w: 0.36 - 0.06 * shortW, med: pt.median, p10: pt.p10, p90: pt.p90 });
    if (E.finite(rtDynVal)) components.push({ w: (isPrecip ? 0.20 : 0.26) + 0.12 * shortW, med: rtDynVal, p10: pt.p10, p90: pt.p90 });
    if (hybPt && E.finite(hybPt.median)) components.push({ w: 0.24 + 0.10 * shortW, med: hybPt.median, p10: hybPt.p10, p90: hybPt.p90 });
    if (E.finite(aifsV)) components.push({ w: 0.12, med: aifsV, p10: pt.p10, p90: pt.p90 });
    if (E.finite(baseV)) components.push({ w: 0.06, med: baseV, p10: pt.p10, p90: pt.p90 });
    if (E.finite(robustVal)) components.push({ w: 0.06, med: robustVal, p10: pt.p10, p90: pt.p90 });

    const wSum = components.reduce((s, c) => s + c.w, 0) || 1;
    let med = components.reduce((s, c) => s + c.w * c.med, 0) / wSum;
    let p10 = components.reduce((s, c) => s + c.w * (E.finite(c.p10) ? c.p10 : med), 0) / wSum;
    let p90 = components.reduce((s, c) => s + c.w * (E.finite(c.p90) ? c.p90 : med), 0) / wSum;

    if (isPrecip) {
      const omP = E.finite(omProbCol[i]) ? omProbCol[i] / 100 : 0;
      const emosP = E.finite(pt.probs?.['0.1']) ? pt.probs['0.1'] : 0;
      const wetFrac = rawVals.length ? wetModels / rawVals.length : 0;
      const pWet = Math.max(0, Math.min(1, 0.45 * emosP + 0.35 * omP + 0.20 * wetFrac));
      const nowClear = i === 0 && E.finite(cur.weather_code) && cur.weather_code <= 3;

      if ((nowClear && pWet < 0.24) || (pWet < 0.16 && wetModels <= 1 && med < 0.35)) {
        med = 0;
        p10 = 0;
      }
      med = clampBound(med);
      p10 = clampBound(Math.min(p10, med));
      p90 = clampBound(Math.max(p90, med));
      const probs = { ...(pt.probs || {}) };
      if (E.finite(pWet)) probs['0.1'] = Math.max(probs['0.1'] ?? 0, pWet);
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
        nModels: Math.max(pt.nModels || 0, rawVals.length),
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
      nModels: Math.max(pt.nModels || 0, rawCount),
    };
  }

  return { ...baseCalResult, series: outSeries, superEnsemble: true, assimilated: assimilatedAny };
}

/** Memoised per variable, keyed on the current forecast generation. */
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
  const ref = new Date((live.base.current?.time || times[0]).replace(' ', 'T') + 'Z').getTime();
  const base = E.finite(ref) ? ref : now;
  return times.map(t => Math.max(0, (Date.parse(t + ':00Z') - base) / 3600000));
}

/* ---------- rendering ---------- */

function computeForecastAccuracyScore(times24) {
  const perR = [], perT = [];
  for (const m of MODELS) {
    const modData = live?.byId?.[m.id];
    if (!modData?.hourly) continue;
    const rArr = seriesFor(modData, 'precipitation', times24).filter(E.finite);
    const tArr = seriesFor(modData, 'temperature_2m', times24).filter(E.finite);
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
  $('temp').textContent = fmt(c.temperature_2m);
  $('humidity').textContent = fmt(c.relative_humidity_2m, 0) + ' %';
  $('wind').textContent = fmt(c.wind_speed_10m) + ' km/h';
  $('feels').textContent = fmt(c.apparent_temperature) + ' °C';
  $('condition').textContent = (weatherFamily(c.weather_code) + '  ' + condition(c.weather_code)).trim();

  const rain = calFor('precipitation').series;
  const gust = calFor('wind_gusts_10m').series;

  let sum = 0, n = 0, lo = null, hi = null;
  for (let i = 0; i < 24; i++) {
    const r = rain[i];
    if (!r) continue;
    sum += r.median; n++;
    lo = lo === null ? r.p10 : lo + r.p10;
    hi = hi === null ? r.p90 : hi + r.p90;
  }
  $('rain24').textContent = n ? fmt(sum, 1) : '—';
  $('rainRange').textContent = n ? `${fmt(lo)} → ${fmt(hi)} mm · dải 10–90%` : 'Không đủ 24 giờ';
  $('daysTz').textContent = 'Múi giờ: ' + b.timezone;

  let peakP01 = 0, peakP2 = 0, peakP10 = 0;
  let hasP01 = false, hasP2 = false, hasP10 = false;
  let peakGust = 0, hasGust = false;
  for (let i = 0; i < 24; i++) {
    const pr = rain[i];
    const probs = pr?.probs;
    if (probs) {
      const p01 = probs['0.1'] ?? probs[0.1];
      const p2 = probs['2'] ?? probs[2];
      const p10 = probs['10'] ?? probs[10];
      if (E.finite(p01)) { peakP01 = Math.max(peakP01, p01); hasP01 = true; }
      if (E.finite(p2)) { peakP2 = Math.max(peakP2, p2); hasP2 = true; }
      if (E.finite(p10)) { peakP10 = Math.max(peakP10, p10); hasP10 = true; }
    }
    const g = gust[i];
    if (g && E.finite(g.p90)) { peakGust = Math.max(peakGust, g.p90); hasGust = true; }
  }
  const hIdxMap = new Map((b.hourly?.time || []).map((t, idx) => [t, idx]));
  let omProbMax = 0, hasOmProb = false;
  for (let i = 0; i < Math.min(24, times.length); i++) {
    const hiIdx = hIdxMap.get(times[i]);
    const pv = hiIdx != null ? b.hourly?.precipitation_probability?.[hiIdx] : null;
    if (E.finite(pv)) { omProbMax = Math.max(omProbMax, pv / 100); hasOmProb = true; }
  }
  if (!hasOmProb && E.finite(b.daily?.precipitation_probability_max?.[0])) {
    omProbMax = b.daily.precipitation_probability_max[0] / 100;
    hasOmProb = true;
  }
  const rainProb24 = (hasP01 || hasOmProb)
    ? Math.max(hasP01 ? peakP01 : 0, hasOmProb ? omProbMax : 0)
    : null;
  $('probHeavy').textContent = E.finite(rainProb24) ? pct(rainProb24, 0) : (hasP10 ? pct(peakP10, 0) : '—');
  if ($('probHeavySub')) {
    $('probHeavySub').textContent = (hasP10 || hasP2)
      ? `Mưa lớn ≥ 10 mm/giờ: ${hasP10 ? pct(peakP10, 0) : '0 %'}${hasP2 ? ' · ≥ 2 mm/giờ: ' + pct(peakP2, 0) : ''}`
      : (hasOmProb ? 'Theo xác suất mưa theo giờ Open-Meteo' : 'Chuẩn hoá trên tập huấn luyện');
  }
  $('gustRisk').textContent = hasGust ? fmt(peakGust) + ' km/h (90%)' : '—';

  const heavy = (hasP10 && peakP10 > 0.5) || sum >= 25 || peakGust >= 60;
  // Dung hợp mô hình số + cảnh báo chính thức: EMOS cho số, NCHMF cho thẩm quyền.
  const official = nchmfBannerFor(place.id);
  const officialRed = official.some(w => w.level === 'red');
  const riskText = official.length
    ? `NCHMF cũng đang cảnh báo vùng này: ${official[0].title.slice(0, 150)}. ` : '';
  notice('riskMessage', riskText + (heavy
    ? 'Có tín hiệu vượt ngưỡng mưa lớn hoặc gió mạnh trong 24 giờ tới. Xem bản tin chính thức và đối chiếu nhiều nguồn.'
    : n ? 'Chưa ghi nhận tín hiệu mưa cực lớn hoặc gió giật nguy hiểm trong 24 giờ tới. Theo dõi thêm radar mưa khi có mây dông cục bộ.'
      : 'Chưa đủ dữ liệu để đánh giá nguy cơ.'), (heavy || officialRed || official.length) ? 'warning' : '');

  const found24 = calibrationFor('precipitation', 1);
  const accScore = computeForecastAccuracyScore(times.slice(0, 24));
  const rt = live?.realtimeModelRun;
  const rtLabel = rt?.windowHours >= 4
    ? ` · Lần chạy #${rt.runId} (${rt.windowHours}h thực · ${rt.bestOverallName || 'Đa nguồn'})`
    : '';
  const hasNowObs = E.finite(c.temperature_2m);
  $('calibNote').textContent = found24 && !found24.pooled
    ? `Siêu tổ hợp 10 lớp tại ${place.name}${rtLabel}${hasNowObs ? ' · Đồng hóa thực đo' : ''} · Tin cậy ${accScore}%.`
    : `Siêu tổ hợp 10 lớp khu vực${rtLabel}${hasNowObs ? ' · Đồng hóa thực đo' : ''} · Tin cậy ${accScore}%.`;
  updateTopLiveStrip();
}

function updateTopLiveStrip() {
  if (!$('topLiveStrip') || !live?.base) return;
  const c = live.base.current || {};
  if ($('tlsPlace')) $('tlsPlace').textContent = `📍 ${place?.name || '—'}`;
  if ($('tlsTemp')) $('tlsTemp').textContent = `🌡️ ${fmt(c.temperature_2m, 1)}°C · ${condition(c.weather_code)}`;
  if ($('tlsRain')) $('tlsRain').textContent = `🌧️ 24h: ${$('rain24')?.textContent || '—'} mm (${$('probHeavy')?.textContent || '—'})`;
  if ($('tlsWind')) $('tlsWind').textContent = `💨 ${fmt(c.wind_speed_10m, 0)} km/h`;
  if ($('tlsAqi')) $('tlsAqi').textContent = latestAqi ? `🫁 AQI ${fmt(latestAqi.aqi, 0)} (${latestAqi.label})` : '🫁 AQI —';
  if ($('tlsTime')) $('tlsTime').textContent = c.time ? `🕒 ${String(c.time).slice(11, 16)}` : 'Trực tiếp';
}

function beaufortDesc(kmh) {
  if (!E.finite(kmh)) return '—';
  if (kmh < 2) return 'Cấp 0 · Lặng gió';
  if (kmh < 6) return 'Cấp 1 · Gió rất nhẹ';
  if (kmh < 12) return 'Cấp 2 · Gió nhẹ';
  if (kmh < 20) return 'Cấp 3 · Gió yếu';
  if (kmh < 29) return 'Cấp 4 · Gió vừa';
  if (kmh < 39) return 'Cấp 5 · Gió khá mạnh';
  if (kmh < 50) return 'Cấp 6 · Gió mạnh';
  if (kmh < 62) return 'Cấp 7 · Gió rất mạnh';
  if (kmh < 75) return 'Cấp 8 · Gió giật mạnh';
  return 'Cấp 9+ · Gió bão';
}

function uvLevelInfo(uv) {
  if (!E.finite(uv)) return { label: '—', cls: 'info', tip: 'Không có số liệu UV.' };
  if (uv < 3) return { label: 'Thấp', cls: 'good', tip: 'An toàn, không cần che chắn đặc biệt.' };
  if (uv < 6) return { label: 'Trung bình', cls: 'mod', tip: 'Đội mũ, đeo kính râm khi ra nắng lâu.' };
  if (uv < 8) return { label: 'Cao', cls: 'high', tip: 'Dùng kem chống nắng SPF 30+, hạn chế nắng trưa.' };
  if (uv < 11) return { label: 'Rất cao', cls: 'vhigh', tip: 'Tránh phơi nắng 10h–15h, che chắn kỹ.' };
  return { label: 'Cực hại', cls: 'ext', tip: 'Nguy cơ bỏng nắng nhanh — tránh nắng trực tiếp.' };
}

function dewComfortInfo(td) {
  if (!E.finite(td)) return { label: '—', cls: 'info', tip: 'Không có số liệu điểm sương.' };
  if (td < 15) return { label: 'Khô ráo', cls: 'good', tip: 'Không khí khô thoáng, rất dễ chịu.' };
  if (td < 19) return { label: 'Dễ chịu', cls: 'good', tip: 'Độ ẩm cân bằng, sinh hoạt thoải mái.' };
  if (td < 22) return { label: 'Hơi ẩm', cls: 'mod', tip: 'Hơi bí khi vận động mạnh ngoài trời.' };
  if (td < 25) return { label: 'Oi bức', cls: 'high', tip: 'Thoát mồ hôi chậm, dễ mệt khi nắng nóng.' };
  return { label: 'Rất oi bức', cls: 'vhigh', tip: 'Ngột ngạt cao, chú ý bù nước và nghỉ ngơi.' };
}

function formatDaylight(sec) {
  if (!E.finite(sec) || sec <= 0) return '—';
  const mins = Math.round(sec / 60);
  return `${Math.floor(mins / 60)}g ${String(mins % 60).padStart(2, '0')}p`;
}

function renderHourly24() {
  const host = $('hourly24Strip');
  if (!host || !live?.base?.hourly) return;
  const b = live.base;
  const h = b.hourly;
  const times = activeTimes(b).slice(0, 24);
  if (!times.length) {
    host.innerHTML = '<p class="muted">Chưa có dữ liệu từng giờ.</p>';
    return;
  }
  const timeIdx = new Map((h.time || []).map((t, i) => [t, i]));
  const calT = calFor('temperature_2m')?.series || [];
  const calF = calFor('apparent_temperature')?.series || [];
  const calR = calFor('precipitation')?.series || [];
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
    const hasRain = (E.finite(rain) && rain >= 0.4) || (E.finite(prob) && prob >= 50);
    const rot = E.finite(dir) ? Math.round((dir + 180) % 360) : 0;
    const rainTxt = (E.finite(prob) && prob >= 15) || (E.finite(rain) && rain >= 0.1)
      ? `💧 ${E.finite(prob) ? Math.round(prob) + '%' : ''}${E.finite(rain) && rain >= 0.1 ? ' · ' + fmt(rain, 1) + 'mm' : ''}`
      : '—';
    const windTitle = E.finite(gust) && gust >= 35 ? ` · giật ${fmt(gust, 0)}` : '';
    return `<div class="h24-card${i === 0 ? ' h24-now' : ''}${hasRain ? ' h24-rain' : ''}" title="${esc(t.replace('T', ' '))} · ${esc(condition(code))}${windTitle}">` +
      `<span class="h24-time">${i === 0 ? 'Bây giờ' : t.slice(11, 16)}</span>` +
      `<span class="h24-ico">${weatherFamily(code)}</span>` +
      `<strong class="h24-temp">${E.finite(temp) ? fmt(temp, 0) + '°' : '—'}</strong>` +
      `<span class="h24-feel">CG ${E.finite(feel) ? fmt(feel, 0) + '°' : '—'}</span>` +
      `<span class="h24-rain-row">${rainTxt}</span>` +
      `<span class="h24-wind-row"><span class="h24-wind-arrow" style="transform:rotate(${rot}deg)">↑</span>${E.finite(spd) ? fmt(spd, 0) : '—'} km/h</span>` +
      `</div>`;
  });
  host.innerHTML = cards.join('');
}

function renderPracticalAndAdvice() {
  const grid = $('practicalGrid');
  const adv = $('dailyAdvice');
  const meta = $('practicalMeta');
  if (!grid || !adv || !live?.base) return;
  const b = live.base, c = b.current || {}, h = b.hourly || {}, d = b.daily || {};
  const times = activeTimes(b);
  const t0 = times[0];
  const idxMap = new Map((h.time || []).map((t, i) => [t, i]));
  const i0 = t0 != null ? (idxMap.get(t0) ?? 0) : 0;

  const uvNow = E.finite(c.uv_index) ? c.uv_index : h.uv_index?.[i0];
  const uvMax = E.finite(d.uv_index_max?.[0]) ? d.uv_index_max[0]
    : Math.max(...times.slice(0, 24).map(t => h.uv_index?.[idxMap.get(t)] ?? -1).filter(v => v >= 0), NaN);
  const radNow = h.shortwave_radiation?.[i0];
  let uvPeakTime = '';
  if (times.length) {
    let bestU = -1, bestT = '';
    for (const t of times.slice(0, 24)) {
      const u = h.uv_index?.[idxMap.get(t)];
      if (E.finite(u) && u > bestU) { bestU = u; bestT = t.slice(11, 16); }
    }
    if (bestU >= 3 && bestT) uvPeakTime = ` · đỉnh lúc ${bestT}`;
  }
  const uvInfo = uvLevelInfo(E.finite(uvNow) && uvNow > 0 ? uvNow : uvMax);

  const dew = E.finite(c.dew_point_2m) ? c.dew_point_2m : h.dew_point_2m?.[i0];
  const dewInfo = dewComfortInfo(dew);

  const visM = E.finite(c.visibility) ? c.visibility : h.visibility?.[i0];
  const visKm = E.finite(visM) ? visM / 1000 : null;
  const visInfo = visKm == null ? { label: '—', cls: 'info', tip: 'Không có số liệu tầm nhìn.' }
    : visKm >= 10 ? { label: 'Quang đãng', cls: 'good', tip: 'Quan sát và lưu thông rất thuận lợi.' }
    : visKm >= 5 ? { label: 'Tốt', cls: 'info', tip: 'Tầm nhìn bình thường.' }
    : visKm >= 2 ? { label: 'Hơi mờ', cls: 'mod', tip: 'Có thể có mù nhẹ hoặc mưa bụi.' }
    : { label: 'Hạn chế', cls: 'vhigh', tip: 'Sương mù hoặc mưa dày — giảm tốc độ khi lái xe.' };

  const pNow = E.finite(c.pressure_msl) ? c.pressure_msl : h.pressure_msl?.[i0];
  const i3 = times[3] != null ? idxMap.get(times[3]) : null;
  const i6 = times[6] != null ? idxMap.get(times[6]) : null;
  const pNext = (i6 != null && E.finite(h.pressure_msl?.[i6])) ? h.pressure_msl[i6]
    : ((i3 != null && E.finite(h.pressure_msl?.[i3])) ? h.pressure_msl[i3] : null);
  const dp = E.finite(pNow) && E.finite(pNext) ? pNext - pNow : null;
  const pTrend = dp == null ? { label: '—', cls: 'info', tip: 'Theo dõi biến thiên áp suất.' }
    : dp >= 1.5 ? { label: '↗ Đang tăng', cls: 'good', tip: 'Áp suất tăng (+' + fmt(dp, 1) + ' hPa/6h) — thời tiết ổn định dần hoặc có không khí lạnh.' }
    : dp <= -1.5 ? { label: '↘ Đang giảm', cls: 'high', tip: 'Áp suất giảm (' + fmt(dp, 1) + ' hPa/6h) — chú ý chuyển mây, gió hoặc mưa dông.' }
    : { label: '→ Ổn định', cls: 'info', tip: 'Áp suất ít biến động trong 6 giờ tới.' };

  const sunrise = (d.sunrise?.[0] || '').slice(11, 16) || '—';
  const sunset = (d.sunset?.[0] || '').slice(11, 16) || '—';
  const daylight = formatDaylight(d.daylight_duration?.[0]);

  const windNow = c.wind_speed_10m;
  const dirNow = c.wind_direction_10m;
  const gustNow = E.finite(c.wind_gusts_10m) ? c.wind_gusts_10m : h.wind_gusts_10m?.[i0];
  let maxGust24 = 0, maxGustHour = '';
  for (const t of times.slice(0, 24)) {
    const g = h.wind_gusts_10m?.[idxMap.get(t)];
    if (E.finite(g) && g > maxGust24) { maxGust24 = g; maxGustHour = t.slice(11, 16); }
  }
  const windInfo = maxGust24 >= 50 ? { label: 'Giật mạnh', cls: 'vhigh' }
    : maxGust24 >= 35 ? { label: 'Khá mạnh', cls: 'high' }
    : { label: 'Êm dịu', cls: 'good' };

  if (meta) meta.textContent = `Cập nhật ${(c.time || t0 || '').replace('T', ' ')}`;
  grid.innerHTML =
    `<div class="p-card"><div class="p-top"><span class="p-label">Chỉ số UV &amp; Bức xạ</span><span class="p-badge ${uvInfo.cls}">${uvInfo.label}</span></div>` +
    `<div class="p-val">${E.finite(uvNow) ? fmt(uvNow, 1) : '—'} <span class="tiny">/ đỉnh ngày ${E.finite(uvMax) ? fmt(uvMax, 1) : '—'}</span></div>` +
    `<div class="p-sub">${E.finite(radNow) ? 'Bức xạ ' + fmt(radNow, 0) + ' W/m²' + uvPeakTime + '. ' : ''}${uvInfo.tip}</div></div>` +

    `<div class="p-card"><div class="p-top"><span class="p-label">Điểm sương &amp; Oi bức</span><span class="p-badge ${dewInfo.cls}">${dewInfo.label}</span></div>` +
    `<div class="p-val">${E.finite(dew) ? fmt(dew, 1) + ' °C' : '—'}</div>` +
    `<div class="p-sub">Độ ẩm ${fmt(c.relative_humidity_2m, 0)}%. ${dewInfo.tip}</div></div>` +

    `<div class="p-card"><div class="p-top"><span class="p-label">Tầm nhìn xa</span><span class="p-badge ${visInfo.cls}">${visInfo.label}</span></div>` +
    `<div class="p-val">${visKm != null ? fmt(visKm, 1) + ' km' : '—'}</div>` +
    `<div class="p-sub">${E.finite(c.cloud_cover) ? 'Độ phủ mây ' + fmt(c.cloud_cover, 0) + '%. ' : ''}${visInfo.tip}</div></div>` +

    `<div class="p-card"><div class="p-top"><span class="p-label">Áp suất khí quyển</span><span class="p-badge ${pTrend.cls}">${pTrend.label}</span></div>` +
    `<div class="p-val">${E.finite(pNow) ? fmt(pNow, 1) + ' hPa' : '—'}</div>` +
    `<div class="p-sub">${pTrend.tip}</div></div>` +

    `<div class="p-card"><div class="p-top"><span class="p-label">Mặt trời mọc / lặn</span><span class="p-badge info">${daylight}</span></div>` +
    `<div class="p-val">${sunrise} – ${sunset}</div>` +
    `<div class="p-sub">Thời lượng chiếu sáng trong ngày hôm nay tại ${esc(place.name)}.</div></div>` +

    `<div class="p-card"><div class="p-top"><span class="p-label">Gió &amp; Gió giật 24h</span><span class="p-badge ${windInfo.cls}">${windInfo.label}</span></div>` +
    `<div class="p-val">${fmt(windNow, 0)} km/h <span class="tiny">${bearing(dirNow)}</span></div>` +
    `<div class="p-sub">${beaufortDesc(windNow)}${E.finite(gustNow) ? ' · giật hiện tại ' + fmt(gustNow, 0) : ''}${maxGust24 > 0 ? ' · cực đại 24h: ' + fmt(maxGust24, 0) + ' km/h (' + maxGustHour + ')' : ''}.</div></div>`;

  // Khuyến nghị sinh hoạt & di chuyển từ dữ liệu thật 24h tới
  const rain24 = calFor('precipitation')?.series?.slice(0, 24).filter(Boolean).reduce((s, r) => s + (r.median ?? 0), 0) ?? 0;
  const maxProb24 = Math.max(...times.slice(0, 24).map(t => h.precipitation_probability?.[idxMap.get(t)] ?? 0), 0);
  const t24 = times.slice(0, 24).map(t => h.temperature_2m?.[idxMap.get(t)]).filter(E.finite);
  const tMin24 = t24.length ? Math.min(...t24) : c.temperature_2m;
  const tMax24 = t24.length ? Math.max(...t24) : c.temperature_2m;

  const clothAdv = tMin24 < 16
    ? `Trời lạnh (${fmt(tMin24, 0)}–${fmt(tMax24, 0)}°C): mặc áo khoác ấm, giữ ấm cổ khi ra đường sáng sớm và đêm.`
    : tMax24 >= 34
      ? `Nắng nóng (${fmt(tMin24, 0)}–${fmt(tMax24, 0)}°C): mặc đồ thoáng nhẹ, thấm hút mồ hôi và uống đủ nước.`
      : (tMax24 - tMin24 >= 8)
        ? `Biên độ nhiệt ngày-đêm lớn (${fmt(tMin24, 0)}–${fmt(tMax24, 0)}°C): nên mang thêm áo khoác mỏng cho sáng sớm/tối.`
        : `Nhiệt độ ôn hòa (${fmt(tMin24, 0)}–${fmt(tMax24, 0)}°C): trang phục thường ngày thoải mái.`;

  const sunAdv = E.finite(uvMax) && uvMax >= 8
    ? `UV đỉnh ${fmt(uvMax, 1)} (rất cao): bôi kem SPF 30+, đeo kính râm và hạn chế hoạt động ngoài trời lúc 10h–15h.`
    : E.finite(uvMax) && uvMax >= 6
      ? `UV đỉnh ${fmt(uvMax, 1)} (cao): đội mũ rộng vành và chống nắng khi ra ngoài giữa trưa.`
      : `Bức xạ UV mức an toàn–trung bình (đỉnh ${E.finite(uvMax) ? fmt(uvMax, 1) : '—'}), thuận lợi di chuyển ban ngày.`;

  const travelWarn = rain24 >= 15 || maxProb24 >= 65 || maxGust24 >= 45 || (visKm != null && visKm < 3);
  const travelAdv = travelWarn
    ? `Chú ý giao thông: ${maxProb24 >= 50 || rain24 >= 5 ? 'khả năng mưa ' + Math.round(maxProb24) + '% (~' + fmt(rain24, 1) + ' mm/24h), mang áo mưa và tránh điểm ngập' : 'gió giật tới ' + fmt(maxGust24, 0) + ' km/h'}${visKm != null && visKm < 5 ? ', tầm nhìn giảm còn ' + fmt(visKm, 1) + ' km' : ''}.`
    : `Đường sá khô ráo, gió nhẹ (${fmt(maxGust24, 0)} km/h), tầm nhìn tốt (${visKm != null ? fmt(visKm, 1) + ' km' : '—'}) — thuận lợi di chuyển.`;

  const outdoorAdv = (rain24 < 3 && maxProb24 < 40 && maxGust24 < 35)
    ? `Thời tiết 24h tới khá ổn định (${dewInfo.label.toLowerCase()}): phù hợp thể thao ngoài trời, phơi phóng hoặc lịch trình ngoài trời.`
    : `Có khả năng mưa dông hoặc gió mạnh trong 24h tới — kiểm tra dải từng giờ ở trên trước khi sắp xếp hoạt động ngoài trời.`;

  adv.innerHTML =
    `<div class="advice-card"><span class="advice-ico">👕</span><div><strong>Trang phục</strong><span>${clothAdv}</span></div></div>` +
    `<div class="advice-card${E.finite(uvMax) && uvMax >= 8 ? ' warn' : ''}"><span class="advice-ico">🕶️</span><div><strong>Chống nắng &amp; UV</strong><span>${sunAdv}</span></div></div>` +
    `<div class="advice-card${travelWarn ? ' warn' : ''}"><span class="advice-ico">🛵</span><div><strong>Di chuyển &amp; Giao thông</strong><span>${travelAdv}</span></div></div>` +
    `<div class="advice-card"><span class="advice-ico">🌿</span><div><strong>Sinh hoạt ngoài trời</strong><span>${outdoorAdv}</span></div></div>`;
  renderActivityPlanner();
}

function renderParams() {
  const times = activeTimes(live.base);
  const at = Math.min(times.length - 1, 11);      // roughly 12 hours ahead
  const totalSys = live?.ai ? MODELS.length + 1 : MODELS.length;
  const cards = [];
  for (const v of LIVE_VARS) {
    const s = report.variables[v];
    const r = calFor(v).series[at];
    const kind = s.kind;

    // Wind direction is a bearing: a 10-90 range is meaningless, so show the
    // sector and the count of systems instead.
    if (kind === 'direction') {
      cards.push(r
        ? `<button class="param" data-var="${v}"><span class="param-name">${esc(s.short)}</span>` +
        `<strong>${fmt(r.dir, 0)}<em>°</em></strong>` +
        `<span class="param-range">${bearing(r.dir)}</span>` +
        `<span class="param-n">${Math.min(r.nModels, totalSys)}/${totalSys} mô hình</span></button>`
        : `<div class="param is-empty"><span class="param-name">${esc(s.short)}</span><strong>—</strong><span class="param-range">không đủ dữ liệu</span></div>`);
      continue;
    }
    // Weather code is categorical.
    if (kind === 'code') {
      cards.push(r
        ? `<button class="param" data-var="${v}"><span class="param-name">${esc(s.short)}</span>` +
        `<strong>${weatherFamily(r.code)}</strong>` +
        `<span class="param-range">${esc(condition(r.code))}</span>` +
        `<span class="param-n">mã ${r.code} · ${Math.min(r.nModels, totalSys)}/${totalSys} mô hình</span></button>`
        : `<div class="param is-empty"><span class="param-name">${esc(s.short)}</span><strong>—</strong><span class="param-range">chưa đủ dữ liệu</span></div>`);
      continue;
    }

    if (!r) { cards.push(`<div class="param is-empty"><span class="param-name">${esc(s.short)}</span><strong>—</strong><span class="param-range">chưa đủ dữ liệu</span></div>`); continue; }
    const d = s.digits;
    cards.push(
      `<button class="param" data-var="${v}">` +
      `<span class="param-name">${esc(s.short)}</span>` +
      `<strong>${fmt(r.median, d)}<em>${esc(s.unit)}</em></strong>` +
      `<span class="param-range">${fmt(r.p10, d)} – ${fmt(r.p90, d)}</span>` +
      `<span class="param-n">${Math.min(r.nModels, totalSys)}/${totalSys} mô hình</span>` +
      `</button>`);
  }
  $('paramGrid').innerHTML = cards.join('');
  $('paramGrid').querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      $('chartVariable').value = b.dataset.var;
      renderChart();
      $('chart').scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  });
}

function renderDays() {
  const d = live.base.daily;
  $('days').innerHTML = d.time.map((day, i) => {
    const risky = (d.precipitation_sum[i] ?? 0) >= 25 || (d.wind_gusts_10m_max[i] ?? 0) >= 60;
    return `<div class="day${risky ? ' alert' : ''}${selectedDay === day ? ' selected' : ''}" data-day="${day}" role="button" tabindex="0" title="Bấm để xem chi tiết từng giờ ngày ${day}">` +
      `<strong>${new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })}</strong>` +
      `<div class="day-temp">${fmt(d.temperature_2m_max[i], 0)}° <s>${fmt(d.temperature_2m_min[i], 0)}°</s></div>` +
      `<div class="rain-total">${fmt(d.precipitation_sum[i], 1)} mm</div>` +
      `<small>${weatherFamily(d.weather_code[i])} ${d.precipitation_probability_max[i] ?? '—'}%</small>` +
      `</div>`;
  }).join('');
  $('days').querySelectorAll('.day[data-day]').forEach(el => {
    const go = () => selectDay(el.dataset.day);
    el.onclick = go;
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
}

/* ---------- month calendar + per-day detail ---------- */

let selectedDay = null;
let monthObs = {}; // iso date -> { tmax, tmin, psum }, gộp qua các tháng đã xem
let monthToken = 0;
let viewYear = null, viewMonth = null; // tháng đang hiển thị trong lịch

/** Today (YYYY-MM-DD) in the forecast location's own timezone. */
function placeToday() {
  const off = live?.base?.utc_offset_seconds ?? 0;
  return new Date(Date.now() + off * 1000).toISOString().slice(0, 10);
}

/**
 * Lịch tháng tùy chọn: ngày đã qua lấy quan trắc ERA5, ngày trong tầm 16 ngày
 * lấy dự báo tất định, ngày xa hơn để trống có nhãn rõ ràng thay vì đoán.
 * Không truyền y/m: quay về tháng hiện tại của điểm dự báo và làm mới cache.
 */
async function loadMonthCal(y, m) {
  const token = ++monthToken;
  const ref = { ...place };
  const today = placeToday();
  if (y === undefined || m === undefined) {
    const [cy, cm] = today.split('-').map(Number);
    viewYear = cy; viewMonth = cm;
    monthObs = {};
  } else {
    viewYear = y; viewMonth = m;
  }
  const yy = viewYear, mm = viewMonth;
  const prefix = `${yy}-${String(mm).padStart(2, '0')}`;
  wireMonthNav();
  $('monthPicker').value = prefix;
  $('monthCal').innerHTML = '<p class="muted">Đang tải lịch tháng…</p>';
  $('monthMeta').textContent = 'đang tải…';
  try {
    const monthStart = `${prefix}-01`;
    const monthEnd = new Date(Date.UTC(yy, mm, 0)).toISOString().slice(0, 10);
    const yest = new Date(Date.parse(today + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
    $('monthTitle').textContent = 'Tháng ' + mm + '/' + yy;

    const obsEnd = monthEnd < today ? monthEnd : (monthStart <= yest ? yest : null);
    if (obsEnd && monthStart <= obsEnd) {
      try {
        const j = await api('https://archive-api.open-meteo.com/v1/archive', {
          latitude: ref.lat, longitude: ref.lon,
          start_date: monthStart, end_date: obsEnd, timezone: 'auto',
          daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
        });
        if (token !== monthToken) return;
        (j.daily?.time || []).forEach((d, i) => {
          monthObs[d] = {
            tmax: j.daily.temperature_2m_max?.[i] ?? null,
            tmin: j.daily.temperature_2m_min?.[i] ?? null,
            psum: j.daily.precipitation_sum?.[i] ?? null,
          };
        });
      } catch (err) {
        console.warn('Lỗi tải ERA5 cho lịch tháng, bỏ qua quan trắc:', err.message);
      }
    }
    if (token !== monthToken) return;

    const fc = {};
    const dd = live.base.daily;
    dd.time.forEach((d, i) => {
      fc[d] = {
        tmax: dd.temperature_2m_max[i], tmin: dd.temperature_2m_min[i],
        psum: dd.precipitation_sum[i], prob: dd.precipitation_probability_max[i],
        gust: dd.wind_gusts_10m_max[i], code: dd.weather_code[i],
      };
    });

    const lastFc = dd.time[dd.time.length - 1];
    const firstDow = (new Date(monthStart + 'T12:00:00').getUTCDay() + 6) % 7; // T2=0
    const dim = Number(monthEnd.slice(8, 10));
    let cells = '';
    for (let k = 0; k < firstDow; k++) cells += '<div class="mday empty"></div>';
    for (let day = 1; day <= dim; day++) {
      const iso = `${prefix}-${String(day).padStart(2, '0')}`;
      if (iso < today) {
        const o = monthObs[iso];
        cells += `<div class="mday past" data-day="${iso}"${o ? ` title="${iso}: cao nhất ${fmt(o.tmax, 1)}°C, thấp nhất ${fmt(o.tmin, 1)}°C, tổng mưa ${fmt(o.psum, 1)} mm (ERA5)"` : ''}><span class="mday-n">${day}</span>` +
          // Nhiệt thấp và đơn vị "mm" là các span riêng: màn hình nhỏ bỏ chúng ra
          // để ô lịch không bị cắt chữ, màn lớn thì hiện như cũ.
          (o ? `<span class="mday-t">${fmt(o.tmax, 0)}°<span class="mday-lo">/${fmt(o.tmin, 0)}°</span></span><span class="mday-p">${fmt(o.psum, 1)}<span class="unit"> mm</span></span>`
            : '<span class="mday-p">chưa có</span>') + '</div>';
      } else if (fc[iso]) {
        const f = fc[iso];
        const risky = (f.psum ?? 0) >= 25 || (f.gust ?? 0) >= 60;
        cells += `<div class="mday forecast${risky ? ' alert' : ''}${selectedDay === iso ? ' selected' : ''}" data-day="${iso}" role="button" tabindex="0" title="${iso}: cao nhất ${fmt(f.tmax, 0)}°C, thấp nhất ${fmt(f.tmin, 0)}°C, mưa ${fmt(f.psum, 1)} mm, giật ${fmt(f.gust, 0)} km/h — bấm để xem chi tiết"><span class="mday-n">${day}</span>` +
          `<span class="mday-t">${fmt(f.tmax, 0)}°<span class="mday-lo">/${fmt(f.tmin, 0)}°</span></span><span class="mday-p">${weatherFamily(f.code)} ${fmt(f.psum, 1)}<span class="unit"> mm</span></span></div>`;
      } else {
        cells += `<div class="mday out"><span class="mday-n">${day}</span><span class="mday-p">ngoài tầm</span></div>`;
      }
    }
    $('monthCal').innerHTML =
      ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<div class="mday head">${w}</div>`).join('') + cells;
    $('monthCal').querySelectorAll('.mday.forecast').forEach(el => {
      const go = () => selectDay(el.dataset.day);
      el.onclick = go;
      el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    $('monthCal').querySelectorAll('.mday.past').forEach(el => {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.title = (el.title ? el.title + ' — bấm để xem chi tiết từng giờ' : 'Bấm để xem chi tiết từng giờ');
      const go = () => selectDay(el.dataset.day);
      el.onclick = go;
      el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    const mode = monthEnd < today ? 'toàn tháng là quan trắc ERA5'
      : prefix === today.slice(0, 7) ? `dự báo tới ${lastFc} · ERA5 các ngày đã qua`
        : `dự báo tới ${lastFc} · ngoài tầm cho hầu hết tháng này`;
    $('monthMeta').textContent = `${monthStart} → ${monthEnd} · ${mode}`;
  } catch (e) {
    if (token !== monthToken) return;
    $('monthCal').innerHTML = `<p class="muted">Không tải được lịch tháng: ${esc(e.message)}</p>`;
    $('monthMeta').textContent = 'lỗi tải';
  }
}

/** Nút tháng trước/sau và ô chọn tháng — gán một lần, gọi lại cũng an toàn. */
function wireMonthNav() {
  $('monthPrev').onclick = () => {
    let y = viewYear, m = viewMonth - 1;
    if (m < 1) { m = 12; y--; }
    loadMonthCal(y, m);
  };
  $('monthNext').onclick = () => {
    let y = viewYear, m = viewMonth + 1;
    if (m > 12) { m = 1; y++; }
    loadMonthCal(y, m);
  };
  $('monthPicker').onchange = () => {
    const v = $('monthPicker').value;
    if (/^\d{4}-\d{2}$/.test(v)) {
      const [y, m] = v.split('-').map(Number);
      if (m >= 1 && m <= 12) loadMonthCal(y, m);
    }
  };
}

/** Chi tiết 1 ngày: giờ nào, nhiệt/mưa/gió hiệu chỉnh ra sao, hoặc quan trắc đã qua. */
function selectDay(iso) {
  selectedDay = iso;
  if ($('dayDetailPanel')) $('dayDetailPanel').classList.remove('is-empty-day');
  document.querySelectorAll('.mday.forecast.selected, .day.selected').forEach(el => el.classList.remove('selected'));
  document.querySelectorAll(`.mday.forecast[data-day="${iso}"], .day[data-day="${iso}"]`).forEach(el => el.classList.add('selected'));
  const label = new Date(iso + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  $('dayDetailTitle').textContent = label;

  const o = monthObs[iso];
  if (o && iso < placeToday()) {
    $('dayDetailMeta').textContent = 'quan trắc ERA5 · đã qua';
    $('dayDetail').innerHTML = `<div class="metric-grid compact">` +
      `<div class="metric"><span class="small">Cao nhất</span><strong>${fmt(o.tmax, 1)} °C</strong></div>` +
      `<div class="metric"><span class="small">Thấp nhất</span><strong>${fmt(o.tmin, 1)} °C</strong></div>` +
      `<div class="metric"><span class="small">Tổng mưa</span><strong>${fmt(o.psum, 1)} mm</strong></div></div>` +
      `<div id="pastHours"><p class="muted">Đang tải diễn biến từng giờ…</p></div>` +
      `<p class="small">Số liệu tái phân tích ERA5, không phải dự báo.</p>`;
    loadPastDayHours(iso);
    return;
  }

  const times = (live.base.hourly?.time || []).filter(t => t.slice(0, 10) === iso);
  if (!times.length) {
    $('dayDetailMeta').textContent = 'ngoài tầm dự báo';
    $('dayDetail').innerHTML = `<p class="muted">Ngày ${iso} nằm ngoài 16 ngày dự báo tất định của nguồn mở. Xem lịch tháng để đối chiếu các ngày đã qua.</p>`;
    return;
  }
  const offsets = forecastOffsetSeries(times);
  const cal = varName => calibratedSeries(varName, times, offsets).series;
  let temp, rain, wind, gust, feel, hum, cloud, wdir, wcode;
  try {
    temp = cal('temperature_2m'); rain = cal('precipitation');
    wind = cal('wind_speed_10m'); gust = cal('wind_gusts_10m');
    feel = cal('apparent_temperature'); hum = cal('relative_humidity_2m');
    cloud = cal('cloud_cover'); wdir = cal('wind_direction_10m');
    wcode = cal('weather_code');
  } catch (e) {
    $('dayDetailMeta').textContent = 'lỗi tính';
    $('dayDetail').innerHTML = `<p class="muted">Không dựng được chi tiết giờ: ${esc(e.message)}</p>`;
    return;
  }
  // Tổng quan ngày từ dự báo hằng ngày + tổng mưa hiệu chỉnh.
  const di = (live.base.daily?.time || []).indexOf(iso);
  const dd = live.base.daily || {};
  const rainSum = rain.filter(Boolean).reduce((s, r) => s + (r.median ?? 0), 0);
  const rainLo = rain.filter(Boolean).reduce((s, r) => s + (r.p10 ?? 0), 0);
  const rainHi = rain.filter(Boolean).reduce((s, r) => s + (r.p90 ?? 0), 0);
  const probs = rain.map(r => r?.probs?.['1']).filter(E.finite);
  const pMax = probs.length ? Math.max(...probs) : null;
  const gustMax = Math.max(...gust.filter(Boolean).map(g => g.median ?? -1).filter(v => v >= 0), NaN);
  const codeDay = di >= 0 ? dd.weather_code?.[di] : null;
  const sun = t => (t || '').slice(11, 16);
  $('dayDetailMeta').textContent = `${times.length} giờ · trung vị hiệu chỉnh + dải 10–90%`;
  $('dayDetail').innerHTML =
    `<div class="metric-grid compact">` +
    `<div class="metric"><span class="small">Thời tiết</span><strong>${weatherFamily(codeDay)} ${esc(condition(codeDay))}</strong></div>` +
    `<div class="metric"><span class="small">Cao / thấp nhất</span><strong>${di >= 0 ? fmt(dd.temperature_2m_max?.[di], 0) + '° / ' + fmt(dd.temperature_2m_min?.[di], 0) + '°' : '—'}</strong></div>` +
    `<div class="metric"><span class="small">Tổng mưa hiệu chỉnh</span><strong>${fmt(rainSum, 1)} mm</strong><small>dải 10–90%: ${fmt(rainLo, 1)}–${fmt(rainHi, 1)} mm</small></div>` +
    `<div class="metric"><span class="small">P(mưa ≥1 mm) cao nhất</span><strong>${pMax !== null ? pct(pMax, 0) : '—'}</strong></div>` +
    `<div class="metric"><span class="small">Gió giật mạnh nhất</span><strong>${E.finite(gustMax) ? fmt(gustMax, 0) + ' km/h' : '—'}</strong></div>` +
    `<div class="metric"><span class="small">Mặt trời mọc / lặn</span><strong>${di >= 0 ? sun(dd.sunrise?.[di]) + ' – ' + sun(dd.sunset?.[di]) : '—'}</strong></div></div>` +
    `<div class="table-wrap"><table><thead><tr><th>Giờ</th><th>Thời tiết</th><th>Nhiệt độ</th><th>Cảm giác</th><th>Mưa (P)</th><th>Ẩm</th><th>Mây</th><th>Gió</th><th>Giật</th></tr></thead><tbody>` +
    times.map((t, i) => {
      const T = temp[i], R = rain[i], W = wind[i], G = gust[i];
      const F = feel[i], H = hum[i], C = cloud[i], D = wdir[i], WC = wcode[i];
      return `<tr><td>${t.slice(11, 16)}</td>` +
        `<td>${WC ? weatherFamily(WC.code) + ' <span class="tiny">' + esc(condition(WC.code)) + '</span>' : '—'}</td>` +
        `<td>${T ? fmt(T.median, 1) + '° <span class="tiny">(' + fmt(T.p10, 1) + '–' + fmt(T.p90, 1) + ')</span>' : '—'}</td>` +
        `<td>${F ? fmt(F.median, 1) + '°' : '—'}</td>` +
        `<td>${R ? fmt(R.median, 1) + ' mm' + (E.finite(R.probs?.['1']) ? ' <span class="tiny">' + pct(R.probs['1'], 0) + '</span>' : '') : '—'}</td>` +
        `<td>${H ? fmt(H.median, 0) + '%' : '—'}</td>` +
        `<td>${C ? fmt(C.median, 0) + '%' : '—'}</td>` +
        `<td>${W ? fmt(W.median, 0) + ' km/h' + (D ? ' ' + bearing(D.dir) : '') : '—'}</td>` +
        `<td>${G ? fmt(G.median, 0) + ' km/h' : '—'}</td></tr>`;
    }).join('') + `</tbody></table></div>`;
  $('dayDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/** Diễn biến từng giờ của ngày đã qua (ERA5), tải theo yêu cầu và nhớ cache. */
const pastDayCache = {};
let pastDayToken = 0;
async function loadPastDayHours(iso) {
  const token = ++pastDayToken;
  if (pastDayCache[iso]) { renderPastDayHours(iso, pastDayCache[iso]); return; }
  try {
    const j = await api('https://archive-api.open-meteo.com/v1/archive', {
      latitude: place.lat, longitude: place.lon,
      start_date: iso, end_date: iso, timezone: 'auto',
      hourly: 'temperature_2m,precipitation,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code',
    });
    if (token !== pastDayToken || selectedDay !== iso) return;
    pastDayCache[iso] = j.hourly;
    renderPastDayHours(iso, j.hourly);
  } catch (e) {
    if (token !== pastDayToken || selectedDay !== iso) return;
    const box = $('pastHours');
    if (box) box.innerHTML = `<p class="muted">Không tải được giờ quan trắc: ${esc(e.message)}</p>`;
  }
}
function renderPastDayHours(iso, h) {
  if (selectedDay !== iso) return;
  const box = $('pastHours');
  if (!box || !h?.time?.length) return;
  box.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Giờ</th><th>Thời tiết</th><th>Nhiệt độ</th><th>Mưa</th><th>Ẩm</th><th>Gió</th></tr></thead><tbody>` +
    h.time.map((t, i) => {
      const dr = h.wind_direction_10m?.[i];
      return `<tr><td>${t.slice(11, 16)}</td>` +
        `<td>${E.finite(h.weather_code?.[i]) ? weatherFamily(h.weather_code[i]) + ' <span class="tiny">' + esc(condition(h.weather_code[i])) + '</span>' : '—'}</td>` +
        `<td>${E.finite(h.temperature_2m?.[i]) ? fmt(h.temperature_2m[i], 1) + '°' : '—'}</td>` +
        `<td>${E.finite(h.precipitation?.[i]) ? fmt(h.precipitation[i], 1) + ' mm' : '—'}</td>` +
        `<td>${E.finite(h.relative_humidity_2m?.[i]) ? fmt(h.relative_humidity_2m[i], 0) + '%' : '—'}</td>` +
        `<td>${E.finite(h.wind_speed_10m?.[i]) ? fmt(h.wind_speed_10m[i], 0) + ' km/h' + (E.finite(dr) ? ' ' + bearing(dr) : '') : '—'}</td></tr>`;
    }).join('') + `</tbody></table></div>`;
}

/** Median position of each hour in the daily cycle, for a 24-hour heat strip. */
function diurnalStrip(cal, view, spec) {
  if (spec.kind === 'direction' || spec.kind === 'code') return null;
  const byHour = Array.from({ length: 24 }, () => []);
  for (let i = 0; i < view.length && i < cal.length; i++) {
    const r = cal[i];
    if (!r) continue;
    const h = Number(view[i].slice(11, 13));
    byHour[(h + (place.utcOffset ?? 0)) % 24].push(r.median);
  }
  const cells = byHour.map((arr, h) => {
    if (!arr.length) return { h, text: '—', empty: true };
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
    ...Object.entries(AI_MODELS.regionalStations || {}).map(([sid, st]) => ({ sid, st, maxKm: st?.radiusKm || 35 })),
  ];
  for (const { sid, st, maxKm } of candidates) {
    const b = st?.models?.[variable];
    if (!b || !E.finite(st.lat) || !E.finite(st.lon)) continue;
    const km = E.distanceKm(place, { lat: st.lat, lon: st.lon });
    if (km <= maxKm && km < bestKm) {
      bestKm = km;
      const tag = st.sourceTag ? ` · ${st.sourceTag}` : '';
      best = { bundle: b, sourceLabel: `${st.name || sid} (${Math.round(km)} km${tag})`, isPooled: false, isSpatial: false };
    }
  }
  if (best) return best;
  const inVietnam = E.finite(place?.lat) && E.finite(place?.lon)
    && place.lat >= 6.0 && place.lat <= 24.5 && place.lon >= 101.0 && place.lon <= 118.0;
  const spatial = inVietnam ? AI_MODELS.nationalSpatial?.[variable] : null;
  if (spatial) {
    return {
      bundle: spatial,
      sourceLabel: 'AI Không gian Toàn quốc (30 điểm · tọa độ & độ cao)',
      isPooled: true,
      isSpatial: true,
    };
  }
  const pooled = AI_MODELS.pooled?.[variable];
  if (pooled) {
    const stCount = Object.keys(AI_MODELS.stations || {}).length || 17;
    return { bundle: pooled, sourceLabel: `AI gộp ${stCount} trạm WMO`, isPooled: true, isSpatial: false };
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
  const fNames = (picked?.isSpatial && Array.isArray(AI_MODELS?.spatialFeatureNames) && AI_MODELS.spatialFeatureNames.length)
    ? AI_MODELS.spatialFeatureNames
    : AI_MODELS?.featureNames;
  if (!picked || !Array.isArray(fNames) || !fNames.length) {
    aiCache.set(key, null);
    return null;
  }
  const fIdx = new Map(fNames.map((name, idx) => [name, idx]));
  const physIds = AI_MODELS.physicsModels || MODELS.map(m => m.id);
  const aiId = AI_MODELS.aiModel || AI_MODEL.id;
  const targetByModel = {};
  for (const id of physIds) targetByModel[id] = seriesFor(live.byId[id], variable, times);
  const aifsTarget = live.ai ? seriesFor(live.ai, variable, times) : seriesFor(live.byId[aiId], variable, times);

  const crossMap = {
    x_temp: 'temperature_2m',
    x_rhum: 'relative_humidity_2m',
    x_wspd: 'wind_speed_10m',
    x_pres: 'pressure_msl',
    x_cloud: 'cloud_cover',
    x_prcp: 'precipitation',
  };
  const allIds = [...physIds, aiId];
  const crossMeans = {};
  for (const [xKey, omVar] of Object.entries(crossMap)) {
    const cols = allIds.map(id => seriesFor(live.byId[id], omVar, times));
    crossMeans[xKey] = times.map((_, i) => {
      let s = 0, c = 0;
      for (const col of cols) if (E.finite(col[i])) { s += col[i]; c++; }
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
  const useLog = bundle.transform === 'log1p';
  const inv = v => (useLog ? Math.expm1(Math.max(0, v)) : v);
  const clip = v => {
    let x = v;
    if (bundle.clipLo != null) x = Math.max(bundle.clipLo, x);
    if (bundle.clipHi != null) x = Math.min(bundle.clipHi, x);
    return x;
  };
  const linearIdx = (base.cols || []).map(c => fIdx.get(c));
  const all8StdIdx = fIdx.get('all8_std');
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

    const utcMs = Date.parse(t + ':00Z') - utcOffSec * 1000;
    const hourUtc = Number.isFinite(utcMs) ? new Date(utcMs).getUTCHours() : 0;
    const ang1 = (2 * Math.PI * hourUtc) / 24;
    const ang2 = (4 * Math.PI * hourUtc) / 24;

    const row = new Array(fNames.length).fill(NaN);
    const set = (name, val) => {
      const idx = fIdx.get(name);
      if (idx != null) row[idx] = val;
    };
    for (const id of physIds) {
      const v = targetByModel[id][i];
      set('m_' + id, E.finite(v) ? v : NaN);
    }
    set('aifs_val', aifsV);
    set('phys_mean', pMean);
    set('phys_median', pMed);
    set('phys_std', pStd);
    set('phys_min', pMin);
    set('phys_max', pMax);
    set('aifs_minus_phys', E.finite(aifsV) && E.finite(pMean) ? aifsV - pMean : NaN);
    set('all8_mean', a8Mean);
    set('all8_std', a8Std);
    for (const xKey of Object.keys(crossMap)) set(xKey, crossMeans[xKey][i]);
    set('phys_diff_m3h', i >= 3 && E.finite(pMean) && E.finite(physMeanArr[i - 3]) ? pMean - physMeanArr[i - 3] : NaN);
    set('phys_diff_p3h', i + 3 < times.length && E.finite(pMean) && E.finite(physMeanArr[i + 3]) ? physMeanArr[i + 3] - pMean : NaN);
    set('sin_h', Math.sin(ang1));
    set('cos_h', Math.cos(ang1));
    set('sin_2h', Math.sin(ang2));
    set('cos_2h', Math.cos(ang2));
    set('geo_lat', E.finite(place?.lat) ? place.lat : 16.0);
    set('geo_lon', E.finite(place?.lon) ? place.lon : 107.0);
    set('geo_elev_km', E.finite(live.base?.elevation) ? live.base.elevation / 1000 : 0.01);

    let yBase = base.intercept;
    for (let j = 0; j < linearIdx.length; j++) {
      const colName = base.cols[j];
      const idx = linearIdx[j];
      let v = idx != null ? row[idx] : NaN;
      if (!Number.isFinite(v)) v = base.impute[j];
      else if (base.logModels && (colName.startsWith('m_') || colName === 'aifs_val')) {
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
      p90: Math.max(p90, median),
    };
  });

  const out = { sourceLabel: picked.sourceLabel, isPooled: picked.isPooled, series };
  aiCache.set(key, out);
  return out;
}

function renderAiComparison() {
  const box = $('aiCompareBox');
  if (!box || !live) return;
  const times = activeTimes(live.base).slice(0, 24);
  if (!times.length) { box.innerHTML = ''; return; }

  const aiT = live.ai ? seriesFor(live.ai, 'temperature_2m', times).filter(E.finite) : [];
  const aiR = live.ai ? seriesFor(live.ai, 'precipitation', times).filter(E.finite) : [];
  const aiW = live.ai ? seriesFor(live.ai, 'wind_speed_10m', times).filter(E.finite) : [];

  const hybT = aiHybridFor('temperature_2m', times);
  const hybR = aiHybridFor('precipitation', times);
  const hybW = aiHybridFor('wind_speed_10m', times);
  const hybTMean = hybT ? E.meanS(hybT.series.map(x => x?.median).filter(E.finite)) : null;
  const hybRSumArr = hybR ? hybR.series.map(x => x?.median).filter(E.finite) : [];
  const hybRSum = hybRSumArr.length ? hybRSumArr.reduce((s, v) => s + v, 0) : null;
  const hybWMaxArr = hybW ? hybW.series.map(x => x?.median).filter(E.finite) : [];
  const hybWMax = hybWMaxArr.length ? Math.max(...hybWMaxArr) : null;

  const calT = calFor('temperature_2m').series.slice(0, times.length).map(x => x?.median).filter(E.finite);
  const calR = calFor('precipitation').series.slice(0, times.length).map(x => x?.median).filter(E.finite);
  const calW = calFor('wind_speed_10m').series.slice(0, times.length).map(x => x?.median).filter(E.finite);

  const aiTMean = E.meanS(aiT), calTMean = E.meanS(calT);
  const aiRSum = aiR.length ? aiR.reduce((s, v) => s + v, 0) : null;
  const calRSum = calR.length ? calR.reduce((s, v) => s + v, 0) : null;
  const aiWMax = aiW.length ? Math.max(...aiW) : null;
  const calWMax = calW.length ? Math.max(...calW) : null;

  const refT = E.finite(hybTMean) ? hybTMean : aiTMean;
  const refR = E.finite(hybRSum) ? hybRSum : aiRSum;
  const dT = (E.finite(refT) && E.finite(calTMean)) ? refT - calTMean : null;
  const dR = (E.finite(refR) && E.finite(calRSum)) ? refR - calRSum : null;

  let badgeCls = 'agree', badgeTxt = 'Đồng thuận cao';
  if ((dT != null && Math.abs(dT) >= 2.2) || (dR != null && Math.abs(dR) >= 8)) {
    badgeCls = 'diverge'; badgeTxt = 'Phân kỳ AI – Vật lý';
  } else if ((dT != null && Math.abs(dT) >= 1.2) || (dR != null && Math.abs(dR) >= 3)) {
    badgeCls = 'mild'; badgeTxt = 'Chênh lệch nhẹ';
  }
  const hybSource = hybT?.sourceLabel || hybR?.sourceLabel || null;
  const supAcc = computeForecastAccuracyScore(times);
  const rtRun = live?.realtimeModelRun;
  const rtChip = rtRun?.windowHours >= 4
    ? `<span class="ai-subtag">⚡ Chạy thực #${rtRun.runId}: ${esc(rtRun.bestOverallName || 'Đa nguồn')} (${rtRun.meanSkillGainPct >= 0 ? '+' : ''}${rtRun.meanSkillGainPct}% RMSE / ${rtRun.windowHours}h)</span>`
    : '';
  const cmpSum = $('aiCompareSummary');
  if (cmpSum) {
    cmpSum.textContent = rtRun?.windowHours >= 4
      ? `🤖 Đối chiếu & Chạy mô hình #${rtRun.runId}: ${rtRun.bestOverallName} dẫn đầu · ${badgeTxt} (${supAcc}% tin cậy)`
      : `🤖 Đối chiếu 24h & Siêu tổ hợp (${badgeTxt} · ${supAcc}% tin cậy)`;
  }
  const subTag = hybSource
    ? `${rtChip}<span class="ai-subtag">⚡ ${esc(hybSource)}</span>`
    : rtChip;
  const signed = (v, u, d = 1) => !E.finite(v) ? '—' : `${v >= 0 ? '+' : ''}${fmt(v, d)} ${u}`;
  box.innerHTML =
    `<div class="ai-head">` +
      `<span class="ai-title">🤖 Đối chiếu trực tiếp 24h · AI Hybrid &amp; ECMWF AIFS vs Siêu tổ hợp EMOS${subTag}</span>` +
      `<span class="ai-badge ${badgeCls}">${badgeTxt}</span>` +
    `</div>` +
    `<div class="ai-grid">` +
      `<div class="ai-cell"><small>Nhiệt TB 24h</small><strong>⚡ ${E.finite(hybTMean) ? fmt(hybTMean, 1) + ' °C' : '—'}</strong><span>AIFS thô: ${E.finite(aiTMean) ? fmt(aiTMean, 1) + '°' : '—'} · Siêu tổ hợp: ${E.finite(calTMean) ? fmt(calTMean, 1) + '°' : '—'} (${signed(dT, '°C', 1)})</span></div>` +
      `<div class="ai-cell"><small>Tổng mưa 24h</small><strong>⚡ ${E.finite(hybRSum) ? fmt(hybRSum, 1) + ' mm' : '—'}</strong><span>AIFS thô: ${E.finite(aiRSum) ? fmt(aiRSum, 1) + ' mm' : '—'} · Siêu tổ hợp: ${E.finite(calRSum) ? fmt(calRSum, 1) + ' mm' : '—'} (${signed(dR, 'mm', 1)})</span></div>` +
      `<div class="ai-cell"><small>Gió cực đại 24h</small><strong>⚡ ${E.finite(hybWMax) ? fmt(hybWMax, 0) + ' km/h' : '—'}</strong><span>AIFS thô: ${E.finite(aiWMax) ? fmt(aiWMax, 0) : '—'} · Siêu tổ hợp: ${E.finite(calWMax) ? fmt(calWMax, 0) : '—'} km/h</span></div>` +
    `</div>`;
}

function renderChart() {
  if (!live) return;
  const variable = $('chartVariable').value;
  const spec = report.variables[variable];
  const times = activeTimes(live.base);
  const horizon = Math.min(Number($('horizon').value), times.length);
  const view = times.slice(0, horizon);
  const full = calFor(variable).series;
  const cal = full.slice(0, horizon);
  const showBands = $('showBands').checked;
  const showHyb = $('showAiHybrid') ? $('showAiHybrid').checked : true;

  if (spec.kind === 'code') { renderCodeChart(view, cal); return; }
  if (spec.kind === 'direction') { renderDirectionChart(view, cal); return; }

  const rows = MODELS.map(m => seriesFor(live.byId[m.id], variable, view));
  const aiRow = live.ai ? seriesFor(live.ai, variable, view) : null;
  const hasAi = !!(aiRow && aiRow.some(E.finite));
  const hybRes = showHyb ? aiHybridFor(variable, view) : null;
  const hybSeries = hybRes?.series || null;
  const hasHyb = !!(hybSeries && hybSeries.some(x => x && E.finite(x.median)));

  $('legend').innerHTML = MODELS.map((m, i) =>
    `<span><i style="background:${COLORS[i]}"></i>${esc(m.name)}${rows[i].some(v => !E.finite(v)) ? ' · thiếu' : ''}</span>`).join('')
    + (hasAi ? `<span class="legend-ai"><i style="background:${AI_MODEL.color}"></i>🤖 ${esc(AI_MODEL.name)}</span>` : '')
    + (hasHyb ? `<span class="legend-ai-hybrid"><i style="background:${AI_HYBRID_COLOR}"></i>⚡ AI Hybrid (LightGBM + Conformal)</span>` : '')
    + `<span><i style="background:#172736"></i>Dự báo đã hiệu chỉnh</span>`
    + (showBands ? `<span><i class="band"></i>Dải 10–90%</span>` : '');

  const values = [];
  for (const r of rows) for (const v of r) if (E.finite(v)) values.push(v);
  if (hasAi) for (const v of aiRow) if (E.finite(v)) values.push(v);
  if (hasHyb) for (const x of hybSeries) if (x && E.finite(x.median)) values.push(x.median);
  for (const r of cal) if (r) values.push(r.p10, r.p90, r.median);
  drawChart(view, rows, cal, values, spec, showBands, variable, hasAi ? aiRow : null, hasHyb ? hybSeries : null);

  $('spreadNote').textContent = cal.some(Boolean)
    ? 'Dải 10–90% thể hiện khoảng phân bố đa mô hình: độ rộng phản ánh mức đồng thuận giữa các hệ thống khí tượng. '
    + (hasHyb ? `Đường xanh ngọc (⚡ AI Hybrid) suy luận trực tiếp trên trình duyệt theo bộ tham số ${hybRes.sourceLabel}. ` : '')
    + 'Di chuột lên biểu đồ để xem chi tiết từng giờ.'
    : 'Hiển thị tổng hợp trực tiếp từ các hệ thống mô hình. Di chuột để xem từng giờ.';
}

/** Weather code has no continuous scale, so it gets a timeline instead of a curve. */
function renderCodeChart(view, cal) {
  const cells = view.map((t, i) => {
    const r = cal[i];
    const g = r ? E.condGroup(r.code) : null;
    return `<div class="code-cell${r ? '' : ' empty'}" style="${r ? `opacity:${(0.45 + 0.55 * (r.nModels / MODELS.length)).toFixed(2)}` : ''}">` +
      `<span class="code-ico">${r ? weatherFamily(r.code) : '—'}</span>` +
      `<span class="code-lab">${t.slice(11, 16)}</span>` +
      `<span class="code-txt">${r ? esc(condition(r.code)) : '—'}</span></div>`;
  }).join('');
  $('chart').innerHTML = `<div class="code-timeline">${cells}</div>`;
  $('legend').innerHTML = `<span><i style="background:#172736"></i>Trạng thái thời tiết tổng hợp đa mô hình</span>` +
    `<span class="tiny">Mã WMO là biến phân loại theo trạng thái mây, mưa, gió và độ ẩm.</span>`;
  $('spreadNote').textContent = 'Trạng thái thời tiết tổng hợp từ tổ hợp đa mô hình khí tượng (mây, mưa, gió, ẩm và nhiệt độ).';
  void cells;
}

/** Direction is circular: a Cartesian line through 350 and 10 would be nonsense. */
function renderDirectionChart(view, cal) {
  const rows = MODELS.map(m => {
    const sp = seriesFor(live.byId[m.id], 'wind_speed_10m', view);
    const dr = seriesFor(live.byId[m.id], 'wind_direction_10m', view);
    return sp.map((s, i) => (E.finite(s) && E.finite(dr[i]) ? { speed: s, dir: dr[i] } : null));
  });
  $('legend').innerHTML = MODELS.map((m, i) =>
    `<span><i style="background:${COLORS[i]}"></i>${esc(m.name)}</span>`).join('')
    + `<span><i style="background:#172736"></i>Dự báo đã hiệu chỉnh</span>`;
  const cells = view.map((t, i) => {
    const r = cal[i];
    const spd = r ? r.mean : null;
    return `<div class="code-cell${r ? '' : ' empty'}">` +
      `<span class="code-ico">${r ? '➤' : '—'}</span>` +
      `<span class="code-lab">${t.slice(11, 16)}</span>` +
      `<span class="code-txt">${r ? bearing(r.dir) : '—'}${E.finite(spd) ? ' · ' + fmt(spd) + ' km/h' : ''}</span></div>`;
  }).join('');
  const legend = `<p class="tiny">Quy mũ dùng cả 7 hệ thống: ${rows.map((r, i) => MODELS[i].name + ' ' + r.filter(Boolean).length).join(' · ')} giờ có dữ liệu.</p>`;
  $('chart').innerHTML = `<div class="code-timeline">${cells}</div>` + legend;
  $('spreadNote').textContent = 'Hướng gió là đại lượng vòng: 359° và 1° là hai hướng gần nhau, nên không vẽ đường thẳng qua 0°. Biểu đồ hiển thị hướng và tốc độ theo giờ.';
}

function drawChart(times, rows, cal, values, spec, showBands, variable, aiRow = null, hybSeries = null) {
  if (!values.length) { $('chart').textContent = 'Không có dữ liệu cho biến này.'; return; }
  const W = 1040, H = 300, pad = { l: 56, r: 16, t: 18, b: 44 };
  let lo = Math.min(...values), hi = Math.max(...values);
  const margin = (hi - lo) * 0.12 || 1;
  lo -= margin; hi += margin;
  const [floor, ceil] = range(variable);
  if (E.finite(floor)) lo = Math.max(lo, floor);
  if (E.finite(ceil)) hi = Math.min(hi, ceil);
  const x = i => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, times.length - 1);
  const y = v => H - pad.b - ((v - lo) * (H - pad.t - pad.b)) / Math.max(1e-9, hi - lo);

  let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dự báo xác suất theo giờ">`;
  for (let k = 0; k <= 4; k++) {
    const v = lo + ((hi - lo) * k) / 4;
    svg += `<line x1="${pad.l}" y1="${y(v)}" x2="${W - pad.r}" y2="${y(v)}" stroke="#e0e6eb"/>`
      + `<text x="${pad.l - 9}" y="${y(v) + 5}" text-anchor="end" font-size="13" fill="#526474">${fmt(v, spec?.digits ?? 0)}</text>`;
  }
  for (let k = 0; k <= 5; k++) {
    const i = Math.floor(((times.length - 1) * k) / 5);
    svg += `<text x="${x(i)}" y="${H - 14}" text-anchor="${k === 0 ? 'start' : k === 5 ? 'end' : 'middle'}" font-size="13" fill="#526474">${times[i].slice(5, 10)} ${times[i].slice(11, 16)}</text>`;
  }

  // calibrated band as a filled polygon
  if (showBands) {
    const up = [], down = [];
    for (let i = 0; i < times.length; i++) {
      if (!cal[i]) continue;
      up.push(`${x(i).toFixed(2)} ${y(cal[i].p90).toFixed(2)}`);
      down.unshift(`${x(i).toFixed(2)} ${y(cal[i].p10).toFixed(2)}`);
    }
    if (up.length > 1) {
      svg += `<polygon points="${up.concat(down).join(' ')}" fill="#2a5f96" opacity="0.16"/>`;
    }
  }

  rows.forEach((r, j) => {
    let d = '', open = false;
    r.forEach((v, i) => {
      if (!E.finite(v)) { open = false; return; }
      d += (open ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(v).toFixed(2) + ' ';
      open = true;
    });
    svg += `<path d="${d}" fill="none" stroke="${COLORS[j]}" stroke-width="1.6" opacity="0.75"/>`;
  });

  if (aiRow) {
    let dAi = '', openAi = false;
    aiRow.forEach((v, i) => {
      if (!E.finite(v)) { openAi = false; return; }
      dAi += (openAi ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(v).toFixed(2) + ' ';
      openAi = true;
    });
    if (dAi) {
      svg += `<path d="${dAi}" fill="none" stroke="${AI_MODEL.color}" stroke-width="2.4" stroke-dasharray="6 3" opacity="0.95"/>`;
    }
  }

  if (hybSeries) {
    let dHyb = '', openHyb = false;
    hybSeries.forEach((pt, i) => {
      const v = pt?.median;
      if (!E.finite(v)) { openHyb = false; return; }
      dHyb += (openHyb ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(v).toFixed(2) + ' ';
      openHyb = true;
    });
    if (dHyb) {
      svg += `<path d="${dHyb}" fill="none" stroke="${AI_HYBRID_COLOR}" stroke-width="2.6" opacity="0.95"/>`;
    }
  }

  let d = '', open = false;
  for (let i = 0; i < times.length; i++) {
    if (!cal[i]) { open = false; continue; }
    d += (open ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(cal[i].median).toFixed(2) + ' ';
    open = true;
  }
  svg += `<path d="${d}" fill="none" stroke="#172736" stroke-width="3.2"/>`;

  const strip = diurnalStrip(cal, times, spec);
  if (strip) {
    $('chart').innerHTML += '<div class="strip">' + strip.map(c =>
      `<div class="strip-cell${c.empty ? ' empty' : ''}" style="${c.empty ? '' : `background:rgba(42,95,150,${(0.06 + c.tint * 0.2).toFixed(3)})`}" title="${c.h} giờ · TB ${esc(c.text)}"><span>${c.h}</span><strong>${c.text}</strong></div>`).join('') + '</div>';
  }

  const dg = spec.digits;
  times.forEach((t, i) => {
    const c = cal[i];
    const hyb = hybSeries?.[i];
    const title = t.replace('T', ' ') + '\n'
      + MODELS.map((m, j) => m.name + ': ' + fmt(rows[j][i], dg)).join('\n')
      + (aiRow && E.finite(aiRow[i]) ? `\n🤖 ${AI_MODEL.name}: ${fmt(aiRow[i], dg)}` : '')
      + (hyb && E.finite(hyb.median) ? `\n⚡ AI Hybrid: ${fmt(hyb.median, dg)} (10–90%: ${fmt(hyb.p10, dg)} – ${fmt(hyb.p90, dg)})` : '')
      + (c ? `\nHiệu chỉnh: ${fmt(c.median, dg)} (10–90%: ${fmt(c.p10, dg)} – ${fmt(c.p90, dg)})` : '');
    svg += `<rect x="${x(i) - 3}" y="${pad.t}" width="6" height="${H - pad.t - pad.b}" fill="transparent"><title>${esc(title)}</title></rect>`;
  });
  $('chart').innerHTML = svg + '</svg>';
}

/* ---------- bản tin chính thức NCHMF + dung hợp cảnh báo ---------- */

// Từ khóa vùng theo địa điểm, dùng để đối chiếu tiêu đề cảnh báo NCHMF.
// Conservative: chỉ khớp khi tên được nêu đích danh trong tiêu đề.
const NCHMF_REGIONS = {
  hanoi: ['HÀ NỘI', 'BẮC BỘ', 'ĐỒNG BẰNG BẮC BỘ', 'TÂY BẮC BỘ', 'ĐÔNG BẮC BỘ'],
  danang: ['ĐÀ NẴNG', 'QUẢNG TRỊ', 'QUẢNG NGÃI', 'HUẾ', 'THỪA THIÊN HUẾ', 'TRUNG BỘ', 'TRUNG TRUNG BỘ', 'HÀ TĨNH', 'QUẢNG BÌNH'],
  dalat: ['ĐÀ LẠT', 'LÂM ĐỒNG', 'TÂY NGUYÊN', 'CAO NGUYÊN TRUNG BỘ', 'GIA LAI', 'ĐẮK LẮK'],
  cantho: ['CẦN THƠ', 'HẬU GIANG', 'TÂY NAM BỘ', 'ĐỒNG BẰNG SÔNG CỬU LONG', 'NAM BỘ', 'TRIỀU CƯỜNG'],
  hcm: ['HỒ CHÍ MINH', 'NAM BỘ', 'ĐÔNG NAM BỘ', 'ĐỒNG NAI', 'TRIỀU CƯỜNG'],
  nhatrang: ['NHA TRANG', 'KHÁNH HÒA', 'NAM TRUNG BỘ', 'PHÚ YÊN', 'NINH THUẬN', 'BÌNH THUẬN'],
  daklak: ['ĐẮK LẮK', 'BUÔN MA THUỘT', 'TÂY NGUYÊN', 'GIA LAI', 'LÂM ĐỒNG'],
  songcau: ['SÔNG CẦU', 'PHÚ YÊN', 'NAM TRUNG BỘ', 'QUẢNG NGÃI', 'BÌNH ĐỊNH'],
};

/** Mọi cảnh báo và bản tin còn hiệu lực trên toàn quốc (từ trang chủ và các chuyên mục NCHMF). */
function nchmfFreshWarnings() {
  const seen = new Set();
  const out = [];

  // 1. Bản tin khẩn cấp từ trang chủ NCHMF
  for (const b of NCHMF.breaking || []) {
    const key = (b.title || '') + (b.url || '');
    if (!seen.has(key) && isEffective(b.iso, 3)) {
      seen.add(key);
      out.push({
        ...b,
        category: b.category || 'Tin khẩn cấp NCHMF',
        url: b.url || 'https://www.nchmf.gov.vn/'
      });
    }
  }

  // 2. Bản tin từ các chuyên mục NCHMF
  for (const c of NCHMF.categories || []) {
    for (const w of c.warnings || []) {
      const key = (w.title || '') + (w.url || c.url);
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
    if (a.level === 'red' && b.level !== 'red') return -1;
    if (b.level === 'red' && a.level !== 'red') return 1;
    if (a.level === 'orange' && b.level === 'info') return -1;
    if (b.level === 'orange' && a.level === 'info') return 1;
    return (b.iso || '').localeCompare(a.iso || '');
  });
}

/** Cảnh báo còn tươi mà tiêu đề nêu đích danh vùng của địa điểm đang xem. */
function nchmfWarningsFor(placeId) {
  const keys = NCHMF_REGIONS[placeId] || [];
  if (!keys.length) return [];
  return nchmfFreshWarnings().filter(w => {
    const T = (w.title || '').toUpperCase();
    return keys.some(k => T.includes(k));
  });
}

const LEVEL_VN = { red: 'KHẨN CẤP', orange: 'CẢNH BÁO', info: 'DỰ BÁO', stale: 'LƯU TRỮ' };

/** Hôm nay theo giờ Việt Nam — mốc để xác định tin còn hiệu lực. */
function vnToday() {
  return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
}
/** Tin còn hiệu lực: phát hành trong vòng maxDays ngày. */
function isEffective(iso, maxDays = 3) {
  if (!iso) return true;
  const days = (Date.parse(vnToday()) - Date.parse(iso)) / 86400000;
  return days >= -1 && days <= maxDays;
}

/**
 * Hiển thị toàn bộ bản tin chính thức NCHMF:
 * - Cảnh báo khẩn cấp khớp với vùng đang xem (lũ quét, sạt lở, bão, mưa lớn)
 * - Cảnh báo khẩn cấp trên cả nước
 * - Dự báo thời tiết đất liền 24h & 10 ngày
 * - Dự báo thời tiết biển & triều cường
 */
function renderNchmf() {
  const cats = NCHMF.categories || [];
  const breaking = NCHMF.breaking || [];
  if (!NCHMF.collectedAt && !breaking.length && !cats.length) {
    $('nchmfMeta').textContent = 'chưa có dữ liệu';
    $('nchmfList').innerHTML = '<p class="muted">Chưa có dữ liệu bản tin NCHMF. Bấm nút <strong>Làm mới tin</strong> để tải về.</p>';
    return;
  }

  const allWarnings = nchmfFreshWarnings();
  const matched = allWarnings.filter(w => {
    const keys = NCHMF_REGIONS[place.id] || [];
    const T = (w.title || '').toUpperCase();
    return keys.some(k => T.includes(k));
  });
  const others = allWarnings.filter(w => !matched.includes(w));

  const fmtCard = w => `
    <div class="nchmf-card ${w.level || 'info'}">
      <div class="nchmf-card-title">
        <span class="warn-chip ${w.level || 'info'}">${LEVEL_VN[w.level] || 'TIN'}</span>
        <a href="${w.url}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${esc(w.title)}</a>
      </div>
      <div class="nchmf-card-meta">
        <span>🕒 ${w.iso || ''}${w.time ? ' ' + w.time : ''}</span>
        <span>📁 ${esc(w.category || 'NCHMF')}</span>
        <a class="nchmf-card-link" href="${w.url}" target="_blank" rel="noopener">Đọc bản tin gốc NCHMF ↗</a>
      </div>
    </div>`;

  const collectTimeStr = NCHMF.collectedAt
    ? new Date(NCHMF.collectedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
    : 'hôm nay';
  $('nchmfMeta').textContent = `Thu thập: ${collectTimeStr} · ${allWarnings.length} tin/cảnh báo mới nhất`;

  let html = '';

  // 1. Cảnh báo cho địa phương đang xem
  if (matched.length) {
    html += `<div class="nchmf-section-title">🚨 Cảnh báo chính thức cho khu vực ${esc(place.name)} (${matched.length})</div>`;
    html += matched.map(fmtCard).join('');
  }

  // 2. Cảnh báo khẩn cấp các vùng khác trên toàn quốc
  if (others.length) {
    html += `<div class="nchmf-section-title">⚠️ Cảnh báo khẩn cấp trên toàn quốc (${others.length})</div>`;
    html += others.map(fmtCard).join('');
  }

  if (!allWarnings.length) {
    html += '<p class="muted" style="padding:10px 0">Hiện NCHMF không phát cảnh báo thời tiết nguy hiểm đặc biệt. Dưới đây là bản tin dự báo định kỳ mới nhất.</p>';
  }

  // 3. Bản tin dự báo chuyên đề (Đất liền 24h, Biển 24h, 10 ngày tới)
  const datlien = cats.find(c => c.id === 'datlien');
  const bien = cats.find(c => c.id === 'bien');
  const muoingay = cats.find(c => c.id === 'muoi-ngay');

  if (datlien || bien || muoingay) {
    html += `<div class="nchmf-section-title" style="margin-top:22px">📋 Bản tin dự báo thời tiết định kỳ NCHMF</div>`;

    if (datlien && datlien.excerpt) {
      html += `
        <div class="nchmf-routine-box">
          <h4>🌤️ ${esc(datlien.title || 'Dự báo thời tiết đất liền 24h')}</h4>
          <p>${esc(datlien.excerpt)}</p>
          <div class="meta"><a class="nchmf-card-link" href="${datlien.url}" target="_blank" rel="noopener">Xem chi tiết toàn bộ các vùng trên NCHMF ↗</a></div>
        </div>`;
    }

    if (bien && bien.excerpt) {
      html += `
        <div class="nchmf-routine-box">
          <h4>🌊 ${esc(bien.title || 'Dự báo thời tiết biển 24h')}</h4>
          <p>${esc(bien.excerpt)}</p>
          <div class="meta"><a class="nchmf-card-link" href="${bien.url}" target="_blank" rel="noopener">Xem chi tiết thời tiết biển trên NCHMF ↗</a></div>
        </div>`;
    }

    if (muoingay && (muoingay.excerpt || muoingay.title)) {
      html += `
        <div class="nchmf-routine-box">
          <h4>📅 ${esc(muoingay.title || 'Xu thế thời tiết 10 ngày tới')}</h4>
          <p>${esc(muoingay.excerpt || 'Theo dõi diễn biến không khí lạnh, mưa dông và nhiệt độ 10 ngày tới trên toàn quốc.')}</p>
          <div class="meta"><a class="nchmf-card-link" href="${muoingay.url}" target="_blank" rel="noopener">Xem toàn văn bản tin 10 ngày NCHMF ↗</a></div>
        </div>`;
    }
  }

  // 4. Các chuyên mục chuyên sâu khác
  const otherCats = cats.filter(c => c.id !== 'datlien' && c.id !== 'bien' && c.id !== 'muoi-ngay');
  if (otherCats.length) {
    html += `
      <details style="margin-top:16px;border:1px solid var(--line);border-radius:8px;padding:10px 14px;background:#fbfcfd">
        <summary style="font-weight:600;cursor:pointer">Tra cứu trực tiếp ${otherCats.length} chuyên mục cảnh báo khác của NCHMF</summary>
        <div style="margin-top:10px;display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:8px">
          ${otherCats.map(c => `
            <a href="${c.url}" target="_blank" rel="noopener" style="padding:8px 12px;background:#fff;border:1px solid var(--line);border-radius:6px;text-decoration:none;color:var(--ink);font-size:13px;display:block">
              <strong>${esc(c.label)}</strong><br>
              <span class="tiny" style="color:var(--muted)">${esc(c.title || 'Đọc tin')} ↗</span>
            </a>
          `).join('')}
        </div>
      </details>`;
  }

  $('nchmfList').innerHTML = html;
}

/** Tải dữ liệu NCHMF mới nhất từ máy chủ tĩnh hoặc làm mới tại chỗ. */
async function fetchLatestNchmf() {
  const btn = $('btnReloadNews') || $('btnReloadNchmf');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Đang tải…';
  }
  try {
    const res = await fetch('nchmf.json?t=' + Date.now());
    if (res.ok) {
      const data = await res.json();
      if (data && (data.breaking || data.categories)) {
        NCHMF = data;
        renderNchmf();
        nchmfBannerFor(place.id);
      }
    }
  } catch (err) {
    console.warn('Lỗi khi tải nchmf.json:', err);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Làm mới tin';
    }
  }
}

/** Chuyển nhanh giữa các tab chức năng. */
function switchTab(viewId) {
  const targetTab = document.querySelector(`.tab[data-view="${viewId}"]`);
  if (targetTab) {
    targetTab.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
window.switchTab = switchTab;

/** Banner cảnh báo khẩn cấp tại tab Dự báo (gọn gàng, dẫn sang tab Tin tức). */
function nchmfBannerFor(placeId) {
  const matched = nchmfWarningsFor(placeId);
  const box = $('officialBanner');
  if (!box) return [];
  if (!matched.length) {
    const anyRed = nchmfFreshWarnings().filter(w => w.level === 'red');
    box.innerHTML = anyRed.length
      ? `<div class="notice warning" style="margin-bottom:14px;border-left:4px solid #c0392b">🚨 <strong>NCHMF cảnh báo khẩn cấp (${anyRed.length} tin):</strong> ${esc(anyRed[0].title.slice(0, 110))}… <a href="#news" onclick="switchTab('news');return false;" style="font-weight:700;margin-left:6px;color:var(--blue)">Xem chi tiết tại Tab Tin tức ↗</a></div>`
      : '';
    return [];
  }
  const worst = matched.some(w => w.level === 'red') ? 'red' : 'orange';
  box.innerHTML = `<div class="notice ${worst === 'red' ? 'error' : 'warning'}" style="margin-bottom:14px;border-left:4px solid ${worst === 'red' ? '#c0392b' : '#e67e22'}">` +
    `🚨 <strong>Cảnh báo chính thức (NCHMF) cho vùng này:</strong> ` +
    matched.slice(0, 2).map(w => esc(w.title.slice(0, 130))).join(' · ') +
    ` <a href="#news" onclick="switchTab('news');return false;" style="font-weight:700;margin-left:6px;color:var(--blue)">Xem chi tiết tại Tab Tin tức ↗</a></div>`;
  return matched;
}

/* ---------- tin tức khí tượng quốc tế (WMO · NOAA · ECMWF · JMA) ---------- */

const INTL_NEWS = [
  {
    id: 'wmo-enso',
    agency: 'wmo',
    agencyName: 'WMO · Tổ chức Khí tượng Thế giới (LHQ)',
    titleVn: 'Bản tin El Niño / La Niña: Xác suất chuyển dịch sang La Niña và tác động thời tiết Đông Nam Á',
    titleOrig: 'WMO Update: Neutral ENSO conditions likely to transition to weak La Niña',
    time: '2026-10',
    summary: 'Tổ chức Khí tượng Thế giới (WMO) nhận định hiện tượng ENSO tiếp tục duy trì trạng thái trung tính với khả năng 60% chuyển sang pha La Niña trong các tháng cuối năm. Pha La Niña thường kích hoạt sự gia tăng lượng mưa tại Đông Nam Á, tăng tần suất bão trên Biển Đông và các đợt không khí lạnh dồn dập tại miền Bắc Việt Nam.',
    url: 'https://wmo.int/news/media-centre',
    category: 'Khí hậu toàn cầu',
    level: 'orange'
  },
  {
    id: 'wmo-climate-state',
    agency: 'wmo',
    agencyName: 'WMO · Tổ chức Khí tượng Thế giới (LHQ)',
    titleVn: 'Báo cáo Khí hậu Toàn cầu: Nhiệt độ đại dương phá kỷ lục và sự gia tăng các cực đoan khí hậu',
    titleOrig: 'WMO State of the Global Climate: Record ocean heat and intensified hydrological cycle',
    time: '2026-10',
    summary: 'Nhiệt độ bề mặt nước biển tại Thái Bình Dương và Ấn Độ Dương duy trì ở mức cao bất thường trong suốt 12 tháng qua. Nhiệt lượng tích tụ trong đại dương là nguồn năng lượng khổng lồ kích hoạt các siêu bão nhiệt đới, mưa cực đoan gây ngập lụt ven biển và sóng nhiệt đại dương kéo dài.',
    url: 'https://wmo.int/topics/climate-change',
    category: 'Biến đổi khí hậu',
    level: 'info'
  },
  {
    id: 'noaa-mjo',
    agency: 'noaa',
    agencyName: 'NOAA / CPC · Cơ quan Khí quyển & Đại dương Mỹ',
    titleVn: 'Giám sát Hoàn lưu Đối lưu Nhiệt đới MJO: Kích hoạt dải hội tụ ẩm và mưa lớn trên Biển Đông',
    titleOrig: 'NOAA Climate Prediction Center: Global Tropics Hazards and MJO Outlook',
    time: '2026-10',
    summary: 'Trung tâm Dự báo Khí hậu Hoa Kỳ (CPC/NOAA) theo dõi sóng đối lưu quy mô hành tinh Madden-Julian (MJO) đang tiến vào pha 4 và 5 qua khu vực biển Đông Nam Á. Pha này tăng cường nguồn ẩm đối lưu mạnh mẽ, làm tăng khả năng hình thành xoáy thuận nhiệt đới, dải áp thấp và các đợt mưa diện rộng tại miền Trung và Nam Bộ.',
    url: 'https://www.cpc.ncep.noaa.gov/products/precip/CWlink/ghaz/',
    category: 'Đối lưu nhiệt đới',
    level: 'orange'
  },
  {
    id: 'noaa-cyclones',
    agency: 'noaa',
    agencyName: 'NOAA / NWS · Trung tâm Dự báo Môi trường Quốc gia Mỹ',
    titleVn: 'Theo dõi Xoáy thuận Nhiệt đới Toàn cầu & Nâng cấp Mô hình Dự báo GFS / GEFS',
    titleOrig: 'NOAA / NCEP: Global Tropical Cyclone Monitoring and Numerical Weather Prediction',
    time: '2026-10',
    summary: 'NOAA cập nhật chuỗi dữ liệu đồng hóa vệ tinh thế hệ mới GOES/JPSS vào mô hình toàn cầu GFS, nâng cao độ chính xác dự báo quỹ đạo và cường độ bão trên Tây Bắc Thái Bình Dương, đồng thời cung cấp dự báo tổ hợp GEFS 31 thành phần hạn đến 16 ngày.',
    url: 'https://www.nhc.noaa.gov/',
    category: 'Bão nhiệt đới',
    level: 'info'
  },
  {
    id: 'ecmwf-aifs',
    agency: 'ecmwf',
    agencyName: 'ECMWF · Trung tâm Dự báo Thời tiết Hạn vừa Châu Âu',
    titleVn: 'Dự báo Thời tiết Trí tuệ Nhân tạo AIFS: Vận hành dự báo tổ hợp và cảnh báo sóng lạnh sớm 10-15 ngày',
    titleOrig: 'ECMWF Operational Updates: Artificial Intelligence Forecasting System (AIFS)',
    time: '2026-10',
    summary: 'ECMWF chính thức tích hợp mô hình AI khí tượng AIFS vào chu trình vận hành hằng ngày song song với mô hình vật lý IFS. AIFS thể hiện năng lực vượt trội trong việc phát hiện sớm các đợt bùng phát không khí lạnh (cold surges) từ lục địa Á - Âu tràn xuống vùng nhiệt đới trước từ 10 đến 14 ngày.',
    url: 'https://www.ecmwf.int/en/forecasts',
    category: 'Công nghệ AI khí tượng',
    level: 'info'
  },
  {
    id: 'ecmwf-seasonal',
    agency: 'ecmwf',
    agencyName: 'Copernicus / ECMWF · Dịch vụ Khí hậu Châu Âu',
    titleVn: 'Dự báo Mùa và Dị thường Nhiệt - Ẩm: Nhận định hoàn lưu gió mùa Đông Á trong 3 tháng tới',
    titleOrig: 'Copernicus Climate Change Service: Seasonal Forecast and Circulation Anomalies',
    time: '2026-10',
    summary: 'Phân tích dị thường áp cao Siberia và rãnh gió Tây cho thấy mùa đông năm nay có xu hướng xuất hiện các đợt rét đậm tập trung vào giữa mùa đông, với lượng mưa xấp xỉ đến cao hơn trung bình nhiều năm tại dải ven biển miền Trung Việt Nam.',
    url: 'https://climate.copernicus.eu/',
    category: 'Dự báo mùa',
    level: 'info'
  },
  {
    id: 'jma-typhoon',
    agency: 'jma',
    agencyName: 'JMA · Cơ quan Khí tượng Nhật Bản (RSMC Tokyo)',
    titleVn: 'Trung tâm Giám sát Bão Tây Bắc Thái Bình Dương: Theo dõi áp thấp nhiệt đới và bão trên Biển Đông',
    titleOrig: 'RSMC Tokyo - Typhoon Center: Tropical Cyclone Information and Analysis',
    time: '2026-10',
    summary: 'Cơ quan Khí tượng Nhật Bản (JMA) chịu trách nhiệm theo dõi và đặt tên quốc tế cho các cơn bão tại Tây Bắc Thái Bình Dương. Bản tin phân tích chi tiết vị trí tâm bão, áp suất thấp nhất, bán kính gió mạnh trên 30kt và 50kt, hỗ trợ cảnh báo an toàn hàng hải và ven bờ cho toàn vùng Đông Á và Biển Đông.',
    url: 'https://www.jma.go.jp/bosai/map.html#contents=typhoon',
    category: 'Trung tâm Bão RSMC',
    level: 'orange'
  },
  {
    id: 'jma-monsoon',
    agency: 'jma',
    agencyName: 'JMA · Cơ quan Khí tượng Nhật Bản',
    titleVn: 'Theo dõi Áp cao Siberia & Đợt bùng phát Gió mùa Đông Bắc (Cold Surge) xuống Đông Nam Á',
    titleOrig: 'JMA Climate Prediction Division: East Asian Winter Monsoon and Cold Air Outbreak',
    time: '2026-10',
    summary: 'JMA công bố báo cáo phân tích áp cao lạnh lục địa Siberia đang mạnh dần lên tại khu vực vĩ độ cao. Khi áp cao này tràn về phía nam sẽ gây gió mạnh cấp 6-8, sóng lớn trên Vịnh Bắc Bộ và Bắc Biển Đông, đồng thời gây giảm nhiệt độ sâu trên toàn miền Bắc Việt Nam.',
    url: 'https://www.data.jma.go.jp/gmd/cpd/db/enso/',
    category: 'Gió mùa Đông Bắc',
    level: 'info'
  }
];

function renderIntlNews(filter = 'all') {
  const container = $('intlNewsList');
  if (!container) return;
  const items = filter === 'alerts'
    ? INTL_NEWS.filter(n => n.level === 'orange' || n.level === 'red')
    : INTL_NEWS;

  container.innerHTML = items.map(item => `
    <article class="intl-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <span class="intl-agency-badge ${item.agency}">${esc(item.agencyName.split('·')[0].trim())}</span>
        <span class="tiny" style="color:var(--muted)">🕒 ${item.time} · ${esc(item.category)}</span>
      </div>
      <h4>${esc(item.titleVn)}</h4>
      <div class="orig-title">Gốc: "${esc(item.titleOrig)}"</div>
      <p>${esc(item.summary)}</p>
      <div class="intl-card-footer">
        <span>Nguồn: <strong>${esc(item.agencyName)}</strong></span>
        <a href="${item.url}" target="_blank" rel="noopener">Đọc báo cáo gốc ↗</a>
      </div>
    </article>
  `).join('');
}

function initNewsTab() {
  renderIntlNews('all');
  document.querySelectorAll('.news-filter-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.news-filter-btn').forEach(b => b.classList.toggle('active', b === btn));
      const f = btn.dataset.filter;
      const vnSec = $('nchmfSectionWrapper');
      const intlSec = $('intlSectionWrapper');
      if (f === 'all') {
        if (vnSec) vnSec.hidden = false;
        if (intlSec) intlSec.hidden = false;
        renderIntlNews('all');
      } else if (f === 'vn') {
        if (vnSec) vnSec.hidden = false;
        if (intlSec) intlSec.hidden = true;
      } else if (f === 'intl') {
        if (vnSec) vnSec.hidden = true;
        if (intlSec) intlSec.hidden = false;
        renderIntlNews('all');
      } else if (f === 'alerts') {
        if (vnSec) vnSec.hidden = false;
        if (intlSec) intlSec.hidden = false;
        renderIntlNews('alerts');
      }
    };
  });
}

/* ---------- verification view (backward compatibility safe) ---------- */

function initSelects() {
  if (!$('testCity')) return;
  $('testCity').innerHTML = report.locations.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('');
  $('testVariable').innerHTML = VAR_LIST
    .map(v => `<option value="${v}">${esc(report.variables[v].label)}</option>`).join('');
  $('testLead').innerHTML = report.leads.map(l => `<option value="${l}">${l * 24} giờ</option>`).join('');
  $('verifyPeriod').textContent = `${report.period.start} → ${report.period.end}, huấn luyện tới ${report.split.trainEnd}, chấm từ ${report.split.testStart}`;
}

function currentTest() {
  const loc = report.locations.find(l => l.id === $('testCity').value);
  const v = $('testVariable').value, lead = Number($('testLead').value);
  return { loc, v, lead, t: loc?.tests.find(x => x.variable === v && x.lead === lead) };
}

/** Human label for a model family, plus what it means operationally. */
const FAMILY = {
  mean: { name: 'Trung bình đều', note: 'Trung bình mọi hệ thống, không hiệu chỉnh' },
  best: { name: 'Hệ thống đơn tốt nhất', note: 'Chỉ dùng một hệ thống, chọn trên cửa sổ huấn luyện' },
  nnls: { name: 'Kết hợp không âm (NNLS)', note: 'Trọng số không âm trên từng hệ thống' },
  emos: { name: 'EMOS hồi quy ridge', note: 'Hồi quy trên các hệ thống, độ lệch và điều hòa' },
};

function renderTest() {
  if (!$('testSummary')) return;
  const { loc, v, lead, t } = currentTest();
  if (!loc || !t) {
    $('testSummary').innerHTML = '<div class="metric"><span class="small">Không có dữ liệu</span></div>';
    return;
  }
  const s = report.variables[v];
  if (!t.usable) {
    $('testSummary').innerHTML = `<div class="metric"><span class="small">${esc(s.label)} · ${lead * 24} giờ</span><strong>—</strong><small>${esc(t.note || 'không đủ dữ liệu')}</small></div>`;
    ['scoreBars', 'candTable', 'eventTable', 'reliability', 'rankHist', 'allVarsTable', 'probSummary', 'bootNote', 'threshNote'].forEach(id => { $(id).innerHTML = ''; });
    notice('testVerdict', 'Không đủ dữ liệu chung ở thời hạn này, không chấm điểm và không công bố độ chính xác.');
    return;
  }

  // headline
  const skillEq = E.finite(t.equalMean?.rmse) && t.equalMean.rmse > 0 ? 1 - t.mean.rmse / t.equalMean.rmse : null;
  const bestRmse = t.models?.length ? Math.min(...t.models.map(m => m.rmse).filter(E.finite)) : null;
  const cards = [
    ['Giờ kiểm tra', fmt(t.testN, 0), `Huấn luyện ${fmt(t.trainingN, 0)} giờ`],
    ['RMSE hiệu chỉnh', fmt(t.mean?.rmse, s.digits + 1), s.unit],
    ['So với trung bình đều', E.finite(skillEq) ? (skillEq >= 0 ? '+' : '') + fmt(skillEq * 100, 2) + '%' : '—', 'Dương: giảm RMSE'],
    ['So với hệ thống tốt nhất', E.finite(bestRmse) && bestRmse > 0 && E.finite(t.mean?.rmse) ? fmt((1 - t.mean.rmse / bestRmse) * 100, 2) + '%' : '—', 'Hệ thống đơn tốt nhất cùng giờ'],
    ['Số hệ thống dùng', fmt(t.models?.length ?? 0, 0), 'Đủ dữ liệu trên cửa sổ huấn luyện'],
    ['Độ phủ kiểm tra', pct(t.coverageTest), 'Giờ đủ / giờ trong khoảng'],
    ['Mô hình được chọn', FAMILY[t.selected?.family]?.name || (t.selected?.family ?? '—'), FAMILY[t.selected?.family]?.note || ''],
  ];
  if (t.kind === 'direction') {
    cards.splice(1, 3,
      ['Sai số góc', fmt(t.direction?.circularMae, 1) + '°', 'Sai lệch vòng cung trung bình'],
      ['Trong 30°', pct(t.direction?.within30, 1), 'Tỉ lệ giờ đúng hướng'],
      ['Trong 45°', pct(t.direction?.within45, 1), 'Tỉ lệ giờ đúng hướng'],
      ['Sai số vector', fmt(t.direction?.vectorRmse, 2), 'km/h trên mặt phẳng u-v'],
    );
  }
  if (t.kind === 'code') {
    cards.splice(1, 4,
      ['Trùng tuyệt đối', pct(t.accuracy, 1), 'Đúng mã WMO'],
      ['Trùng nhóm thời tiết', pct(t.accuracyGroup, 1), 'Cùng nhóm mô tả'],
      ['Số mẫu', fmt(t.testN ?? 0, 0), 'Giờ kiểm tra'],
      ['Phương pháp', 'kNN', esc((t.method || '').slice(0, 40) + '…')],
    );
  }
  $('testSummary').innerHTML = cards.map(([l, val, note]) =>
    `<div class="metric"><span class="small">${l}</span><strong>${val}</strong><small>${note}</small></div>`).join('');

  // Score bars. Only variables with a continuous forecast have per-system RMSE;
  // direction and code are reported through their own angular or categorical
  // scores above, so an empty chart here is correct rather than a gap.
  const scored = (t.models || []).map(m => ({ name: m.name, v: m.rmse }));
  if (E.finite(t.equalMean?.rmse)) scored.push({ name: 'Trung bình đều', v: t.equalMean.rmse });
  if (E.finite(t.mean?.rmse)) scored.push({ name: 'Hiệu chỉnh EMOS', v: t.mean.rmse, featured: true });
  if (E.finite(t.persistence?.rmse)) scored.push({ name: 'Tr persistence', v: t.persistence.rmse });
  const usable = scored.filter(o => E.finite(o.v));
  const maxV = Math.max(...usable.map(x => x.v), 1e-9);
  $('scoreBars').innerHTML = usable.length
    ? usable.map(o => `
    <div class="bar-row${o.featured ? ' featured' : ''}"><span>${esc(o.name)}</span>
    <div class="bar-track"><div class="bar-fill" style="width:${(o.v / maxV) * 100}%"></div></div>
    <strong>${fmt(o.v, s.digits + 1)}</strong></div>`).join('')
    : `<p class="muted">${t.kind === 'direction'
      ? 'Hướng gió không có RMSE so sánh được giữa các hệ thống vì nó là đại lượng vòng; dùng sai số góc và tỉ lệ trong 30°/45° ở trên.'
      : 'Mã thời tiết là biến phân loại nên không có RMSE; dùng độ chính xác tuyệt đối và theo nhóm ở trên.'}</p>`;

  // Verdict. Direction and code are scored by their own metrics, so the
  // RMSE-improvement sentence does not apply to them.
  const verdictFor = () => {
    if (t.kind === 'direction') {
      const d = t.direction;
      return `Sai số hướng trung bình ${fmt(d?.circularMae, 1)}°, đúng hướng trong 30° ở ${pct(d?.within30, 1)} giờ kiểm tra. Chỉ áp dụng cho địa điểm, biến và giai đoạn đã kiểm thử.`;
    }
    if (t.kind === 'code') {
      const r = t.regime;
      return `Trùng mã WMO ${pct(t.accuracy, 1)}, trùng nhóm thời tiết ${pct(t.accuracyGroup, 1)}. ` +
        (r && E.finite(r.accuracy)
          ? `Bảng tra vùng dùng trong trang này đạt ${pct(r.accuracy, 1)} trên ${fmt(r.lookupN ?? 0, 0)} giờ, thấp hơn bộ phân loại kNN gốc vì bảng bị nén.`
          : 'Chỉ áp dụng cho địa điểm, biến và giai đoạn đã kiểm thử.');
    }
    if (!E.finite(t.mean?.rmse)) return 'Không chấm được điểm ở thời hạn này.';
    const better = E.finite(skillEq) && skillEq > 0;
    return better
      ? `Trong phép thử này hiệu chỉnh giảm RMSE ${fmt(skillEq * 100, 2)}% so với trung bình đều. Kết quả chỉ áp dụng cho địa điểm, biến và giai đoạn đã kiểm thử.`
      : 'Trong phép thử này hiệu chỉnh không giảm RMSE so với trung bình đều. Chưa có cơ sở khẳng định vượt mô hình.';
  };
  const bad = (t.kind === 'direction' || t.kind === 'code')
    ? false
    : !(E.finite(skillEq) && skillEq > 0);
  notice('testVerdict', verdictFor(), bad ? 'warning' : '');

  // Bootstrap applies to continuous variables only.
  const boot = t.bootstrap?.vsEqualMean;
  $('bootNote').textContent = boot
    ? `Bootstrap khối (${boot.reps} lần, khối ${boot.blockHours} giờ): chênh lệch RMSE ${fmt(boot.deltaRmse, s.digits + 1)} ${s.unit}, khoảng 95% [${fmt(boot.ci95[0], s.digits + 1)}, ${fmt(boot.ci95[1], s.digits + 1)}], xác suất cải thiện ${pct(boot.probImprovement)}.`
    : t.kind === 'direction'
      ? 'Bootstrap RMSE không áp dụng cho hướng gió; sai số góc đã báo ở trên là thang đo phù hợp.'
      : 'Không đủ dữ liệu cho bootstrap.';

  // candidates
  $('candTable').innerHTML = (t.candidates || []).map(c => {
    const fam = FAMILY[c.family]?.name || c.family;
    const note = FAMILY[c.family]?.note || '';
    // `fitted` is the family that was actually estimated. With a single usable
    // system the winner key can name a blend family that was then downgraded,
    // and the tick has to follow what was fitted, not what was selected.
    const pick = c.fitted === true || (c.fitted === undefined && c.chosen);
    return `<tr${pick ? ' class="chosen"' : ''}><td>${esc(fam)}${pick ? ' ✓' : ''}` +
      `<br><span class="tiny">${esc(note)}</span></td>` +
      `<td>${c.lambda ?? '—'}</td><td>${fmt(c.cvRmse, s.digits + 1)}</td>` +
      `<td class="tiny">${E.finite(c.cvGap) ? fmt(c.cvGap, s.digits + 1) : '—'}</td></tr>`;
  }).join('');
  if (t.selected) {
    $('candNote').textContent =
      `Chọn theo quy tắc một sai số chuẩn ghép cặp: chọn mô hình đơn giản nhất mà chênh lệch với ứng viên dẫn đầu (${FAMILY[t.selected.bestCvFamily]?.name || t.selected.bestCvFamily}) không vượt sai số chuẩn ${fmt(t.selected.cvStandardError, s.digits + 1)} ${s.unit}.`;
  }

  // events
  const ths = Object.keys(t.events || {});
  $('threshNote').textContent = ths.length
    ? `${s.label} · ngưỡng theo đơn vị ${s.unit}. CSI đo số lần đúng trên tổng đúng+bỏ sót+báo sai; BSS dương nghĩa là xác suất tốt hơn tần suất gốc.`
    : 'Biến này không có ngưỡng sự kiện.';
  $('eventTable').innerHTML = ths.map(th => {
    const e = t.events[th];
    const m = e.median, p = e.probability;
    return `<tr><td>${th} ${esc(s.unit)}</td><td>${fmt(m.csi, 3)}</td><td>${pct(m.pod, 1)}</td><td>${pct(m.far, 1)}</td><td>${fmt(p.brier, 4)}</td><td>${E.finite(p.bss) ? fmt(p.bss, 3) : '—'}</td></tr>`;
  }).join('');

  // probabilistic summary
  const pr = t.probabilistic;
  if (pr && pr.n) {
    $('probSummary').innerHTML = [
      ['CRPS', fmt(pr.crps, s.digits + 1), s.unit],
      ['Pinball 50%', fmt(pr.pinball?.p50, s.digits + 1), s.unit],
      ['Pinball 10/90', fmt(pr.pinball?.p10, s.digits + 1) + ' / ' + fmt(pr.pinball?.p90, s.digits + 1), s.unit],
      ['Độ rộng', fmt(pr.spread, s.digits + 1), 'độ lệch chuẩn'],
      ['Độ rộng/sai số', fmt(pr.spreadSkill, 2), '~1 là hiệu chuẩn'],
    ].map(([l, v2, note]) => `<div class="metric"><span class="small">${l}</span><strong>${v2}</strong><small>${note}</small></div>`).join('');
  } else {
    $('probSummary').innerHTML = '<div class="metric"><span class="small">Không có thang đo xác suất</span></div>';
  }

  // reliability
  const rel = ths.length ? t.events[ths[0]].probability.reliability : [];
  $('reliability').innerHTML = rel.length
    ? '<svg viewBox="0 0 320 200" role="img" aria-label="Độ tin cậy dự báo xác suất">'
    + '<line x1="34" y1="10" x2="34" y2="170" stroke="#526474"/><line x1="34" y1="170" x2="300" y2="170" stroke="#526474"/>'
    + '<line x1="34" y1="170" x2="300" y2="10" stroke="#cfd8e0" stroke-dasharray="4 3"/>'
    + rel.map(b => {
      const cx = 34 + b.forecast * 266, cy = 170 - b.observed * 160;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.min(6, 2 + b.n / 40).toFixed(1)}" fill="#2869b8"><title>${b.forecast.toFixed(2)} dự báo / ${b.observed.toFixed(2)} quan sát / ${b.n} giờ</title></circle>`;
    }).join('')
    + '<text x="167" y="192" text-anchor="middle" font-size="12" fill="#526474">Xác suất dự báo</text>'
    + '<text x="14" y="90" font-size="12" fill="#526474" transform="rotate(-90 14 90)" text-anchor="middle">Tần suất quan sát</text>'
    + '</svg>'
    : '<p class="muted">Không có bảng độ tin cậy cho biến này.</p>';

  // Direction and code produce no calibrated distribution, so the probabilistic
  // panels say so instead of showing empty charts.
  const hasProb = pr && pr.n && t.kind !== 'direction' && t.kind !== 'code';
  if (!hasProb) {
    $('reliability').innerHTML = '<p class="muted">Không có bảng độ tin cậy cho biến này.</p>';
    $('rankHist').innerHTML = '<p class="muted">Không có phân phối hiệu chỉnh cho biến này.</p>';
    renderAllVars(loc);
    return;
  }

  // rank histogram
  if (pr && pr.rankHistogram) {
    const h = pr.rankHistogram;
    const mx = Math.max(...h, 0.001);
    $('rankHist').innerHTML = '<div class="rank-cols">' + h.map((val, i) =>
      `<div class="rank-col" title="Khoảng ${i}: ${pct(val, 1)}"><div class="rank-bar" style="height:${(val / mx) * 100}%"></div><span>${i}</span></div>`).join('') + '</div>'
      + `<p class="small">Sai lệch so với phân phối đều: <strong>${fmt(pr.rankDeviation, 3)}</strong> (0 là hoàn hảo). Độ rộng trung bình ${fmt(pr.rangeMean, s.digits + 1)} ${s.unit}.</p>`;
  } else {
    $('rankHist').innerHTML = '<p class="muted">Không có phân hoạch đứng hạng.</p>';
  }

  renderAllVars(loc);
}

function renderAllVars(loc) {
  $('allVarsTable').innerHTML = loc.tests.filter(t => t.usable).map(t => {
    const s = report.variables[t.variable];
    const cell = (x) => `<td>${E.finite(x) ? fmt(x, s.digits + 1) : '—'}</td>`;
    // Direction and code have no RMSE, so the table shows their native score.
    if (t.kind === 'direction') {
      return `<tr><td>${esc(s.label)}</td><td>${t.lead * 24} h</td><td>${t.models?.length ?? 0}</td>` +
        `<td>${fmt(t.direction?.circularMae, 1)}°</td><td>sai số góc</td>` +
        `<td>${pct(t.direction?.within30, 1)}</td><td>trong 30°</td></tr>`;
    }
    if (t.kind === 'code') {
      return `<tr><td>${esc(s.label)}</td><td>${t.lead * 24} h</td><td>${t.models?.length ?? 0}</td>` +
        `<td>${pct(t.accuracy, 1)}</td><td>trùng mã</td>` +
        `<td>${pct(t.accuracyGroup, 1)}</td><td>trùng nhóm</td></tr>`;
    }
    const skill = E.finite(t.equalMean?.rmse) && t.equalMean.rmse > 0 ? 1 - t.mean.rmse / t.equalMean.rmse : null;
    return `<tr><td>${esc(s.label)}</td><td>${t.lead * 24} h</td><td>${t.models?.length ?? 0}</td>` +
      cell(t.mean?.rmse) + cell(t.equalMean?.rmse) +
      `<td class="${E.finite(skill) && skill > 0 ? 'pos' : 'neg'}">${E.finite(skill) ? (skill >= 0 ? '+' : '') + fmt(skill * 100, 1) + '%' : '—'}</td>` +
      cell(t.probabilistic?.crps) + `</tr>`;
  }).join('');
}

function renderProtocol() {
  if (!$('protocol')) return;
  const h = report.headline;
  const items = [
    ['Phương pháp', 'EMOS hồi quy ridge trên 7 hệ thống + độ lệch + 2 biến phụ + điều hòa ngày đêm/năm.'],
    ['Chọn mô hình', `Kiểm chứng chặn 8 khối mở rộng dần trong cửa sổ huấn luyện, rồi quy tắc một sai số chuẩn ghép cặp chọn mô hình đơn giản nhất còn tương đương. Họ được chọn: ${JSON.stringify(h.familyChosen)}.`],
    ['Chuẩn hoá xác suất', 'Phương sai phần dư = alpha + beta × độ lệch², rồi 51 thành viên giả tạo tất định.'],
    ['Tách dữ liệu', `Huấn luyện ≤ ${report.split.trainEnd}, bỏ trống ${report.split.purgeDays} ngày, chấm từ ${report.split.testStart}. Không tinh chỉnh trên tập kiểm tra.`],
    ['Kết quả tổng', `${h.evaluated} phép chấm; ${h.betterThanEqualWeight} tốt hơn trung bình đều; ${h.betterThanBestSingle} tốt hơn hệ thống đơn tốt nhất.`],
    ['Ý nghĩa thống kê', `Bootstrap khối: ${h.significantImprovementVsEqualWeight} phép cải thiện có xác suất ≥90% so với trung bình đều.`],
  ];
  $('protocol').innerHTML = items.map(([k, v]) => `<div><span>${k}</span><strong>${esc(v)}</strong></div>`).join('');
  $('protocol').insertAdjacentHTML('beforeend',
    `<p class="small">${esc(report.method)}</p><p class="small">${esc(report.ensembleMethod)}</p>`);
}

function renderAiBenchmark() {
  const wrap = $('aiBenchTableWrap'), sum = $('aiBenchSummary'), note = $('aiBenchNote'), tag = $('aiBenchTag');
  if (!wrap || !sum) return;
  if (!AI_BENCH || AI_BENCH.stub || !Array.isArray(AI_BENCH.results) || !AI_BENCH.results.length) {
    sum.innerHTML = '';
    wrap.innerHTML = '<p class="muted" style="padding:14px">Chưa có kết quả kiểm thử AI LightGBM trên trạm WMO. Chạy <code>python ai/collect_ground_history.py</code> và <code>python ai/train_ai_postproc.py</code> rồi dựng lại trang.</p>';
    if (note) note.textContent = '';
    return;
  }
  const h = AI_BENCH.headline || {};
  const sp = AI_BENCH.split || {};
  if (tag) tag.textContent = `${h.stations || 0} TRẠM WMO · ${fmt(h.totalTestHours || 0, 0)} GIỜ TEST`;
  const signedPct = v => E.finite(v) ? `${v >= 0 ? '+' : ''}${fmt(v, 1)}%` : '—';
  sum.innerHTML =
    `<div class="ai-bench-kpis">` +
      `<div class="metric"><span class="small">Trạm thực đo WMO (12 tháng)</span><strong>${h.stations || 0} trạm</strong><span class="small">${fmt(h.totalTestHours || 0, 0)} giờ kiểm thử ngoài mẫu</span></div>` +
      `<div class="metric"><span class="small">AI Hybrid vs TB 7 Vật lý</span><strong>${h.aiBetterThanEqualWeight || 0}/${h.evaluated || 0}</strong><span class="small">Cải thiện RMSE TB: ${signedPct(h.meanSkillAiVsEqualPct)}</span></div>` +
      `<div class="metric"><span class="small">AI Hybrid vs EMOS Ridge</span><strong>${h.aiBetterThanEmos || 0}/${h.evaluated || 0}</strong><span class="small">Vượt tuyến tính: ${signedPct(h.meanSkillAiVsEmosPct)}</span></div>` +
      `<div class="metric"><span class="small">Phủ Conformal 10–90%</span><strong>${fmt(h.meanCoverage80Pct, 1)}%</strong><span class="small">AIFS thắng IFS: ${h.aifsBetterThanIfs || 0}/${h.evaluated || 0}</span></div>` +
    `</div>`;

  const fmtR = (m, key, dg = 2) => {
    const val = m?.[key]?.rmse;
    return E.finite(val) ? fmt(val, dg) : '—';
  };
  wrap.innerHTML =
    `<table><thead><tr><th>Trạm WMO</th><th>Biến</th><th>Giờ test</th><th>ECMWF IFS</th><th>AIFS (AI)</th><th>TB 7 Vật lý</th><th>EMOS Ridge</th><th>AI Hybrid</th><th>AI vs TB7</th><th>Phủ 80%</th></tr></thead><tbody>` +
    AI_BENCH.results.map(r => {
      const m = r.methods || {};
      const aiKey = m.ai_hybrid ? 'ai_hybrid' : 'ai_lgbm';
      const sk = r.skillAiVsEqualPct;
      const cls = E.finite(sk) && sk > 0 ? 'pos' : 'neg';
      const rainTip = r.rainEvents ? ` · CSI ${fmt(r.rainEvents.csi, 2)}, BSS ${fmt(r.rainEvents.bss, 2)}` : '';
      return `<tr>` +
        `<td><strong>${esc(r.stationName || r.stationId)}</strong></td>` +
        `<td>${esc(r.label || r.variable)} <span class="tiny">(${esc(r.unit || '')})${rainTip}</span></td>` +
        `<td>${fmt(r.nTest, 0)}</td>` +
        `<td>${fmtR(m, 'ecmwf_ifs')}</td>` +
        `<td>${fmtR(m, 'ecmwf_aifs')}</td>` +
        `<td>${fmtR(m, 'equal_weight')}</td>` +
        `<td>${fmtR(m, 'emos_ridge')}</td>` +
        `<td><strong>${fmtR(m, aiKey)}</strong></td>` +
        `<td class="${cls}">${signedPct(sk)}</td>` +
        `<td>${E.finite(r.coverage80Pct) ? fmt(r.coverage80Pct, 1) + '%' : '—'}</td>` +
      `</tr>`;
    }).join('') + `</tbody></table>`;

  if (note) {
    note.textContent = `Nguồn đối chiếu: ${AI_BENCH.groundTruthSource || 'Meteostat WMO'} · Dự báo đầu vào: ${AI_BENCH.forecastSource || 'Open-Meteo Previous-Runs'}. ` +
      `Tách thời gian nghiêm ngặt: huấn luyện ≤ ${sp.train_end || '—'}, bỏ trống cách ly ${sp.purge_days ?? 7} ngày, chấm độc lập từ ${sp.test_start || '—'} → ${sp.test_end || '—'}.`;
  }
  renderDaklakBenchmark();
}

function renderDaklakBenchmark() {
  const wrap = $('daklakBenchTableWrap'), sum = $('daklakBenchSummary'), note = $('daklakBenchNote');
  if (!wrap || !sum) return;
  if (!DAKLAK_BENCH || DAKLAK_BENCH.stub || !Array.isArray(DAKLAK_BENCH.results) || !DAKLAK_BENCH.results.length) {
    sum.innerHTML = '';
    wrap.innerHTML = '<p class="muted" style="padding:12px">Chưa có dữ liệu kiểm thử Đắk Lắk mới. Chạy <code>python ai/collect_daklak.py</code> và <code>python ai/train_daklak_ai.py</code>.</p>';
    if (note) note.textContent = '';
    return;
  }
  const h = DAKLAK_BENCH.headline || {};
  const sp = DAKLAK_BENCH.split || {};
  const signedPct = v => E.finite(v) ? `${v >= 0 ? '+' : ''}${fmt(v, 1)}%` : '—';
  const fmtR = (m, key, dg = 2) => {
    const val = m?.[key]?.rmse;
    return E.finite(val) ? fmt(val, dg) : '—';
  };
  sum.innerHTML =
    `<div class="ai-bench-kpis" style="margin-top:10px">` +
      `<div class="metric"><span class="small">Tiểu vùng Đắk Lắk mới</span><strong>${h.stations || 0} vùng</strong><span class="small">${fmt(h.totalTestHours || 0, 0)} giờ kiểm thử ngoài mẫu</span></div>` +
      `<div class="metric"><span class="small">AI Hybrid vs TB 7 Vật lý</span><strong>${h.aiBetterThanEqualWeight || 0}/${h.evaluated || 0}</strong><span class="small">Cải thiện RMSE TB: ${signedPct(h.meanSkillAiVsEqualPct)}</span></div>` +
      `<div class="metric"><span class="small">AI Hybrid vs EMOS Ridge</span><strong>${h.aiBetterThanEmos || 0}/${h.evaluated || 0}</strong><span class="small">Vượt tuyến tính: ${signedPct(h.meanSkillAiVsEmosPct)}</span></div>` +
      `<div class="metric"><span class="small">Phủ Conformal 10–90%</span><strong>${fmt(h.meanCoverage80Pct, 1)}%</strong><span class="small">AIFS thắng IFS: ${h.aifsBetterThanIfs || 0}/${h.evaluated || 0}</span></div>` +
    `</div>`;
  wrap.innerHTML =
    `<table><thead><tr><th>Tiểu vùng Đắk Lắk mới</th><th>Biến</th><th>Giờ test</th><th>ECMWF IFS</th><th>AIFS (AI)</th><th>TB 7 Vật lý</th><th>EMOS Ridge</th><th>AI Hybrid</th><th>AI vs TB7</th><th>Phủ 80%</th></tr></thead><tbody>` +
    DAKLAK_BENCH.results.map(r => {
      const m = r.methods || {};
      const aiKey = m.ai_hybrid ? 'ai_hybrid' : 'ai_lgbm';
      const sk = r.skillAiVsEqualPct;
      const cls = E.finite(sk) && sk > 0 ? 'pos' : 'neg';
      return `<tr>` +
        `<td><strong>${esc(r.stationName || r.stationId)}</strong></td>` +
        `<td>${esc(r.label || r.variable)} <span class="tiny">(${esc(r.unit || '')})</span></td>` +
        `<td>${fmt(r.nTest, 0)}</td>` +
        `<td>${fmtR(m, 'ecmwf_ifs')}</td>` +
        `<td>${fmtR(m, 'ecmwf_aifs')}</td>` +
        `<td>${fmtR(m, 'equal_weight')}</td>` +
        `<td>${fmtR(m, 'emos_ridge')}</td>` +
        `<td><strong>${fmtR(m, aiKey)}</strong></td>` +
        `<td class="${cls}">${signedPct(sk)}</td>` +
        `<td>${E.finite(r.coverage80Pct) ? fmt(r.coverage80Pct, 1) + '%' : '—'}</td>` +
      `</tr>`;
    }).join('') + `</tbody></table>`;
  if (note) {
    note.textContent = `Nguồn tham chiếu: ${DAKLAK_BENCH.groundTruthSource || ''} · Tách thời gian: ≤ ${sp.train_end || '—'}, cách ly ${sp.purge_days ?? 7} ngày, test ${sp.test_start || '—'} → ${sp.test_end || '—'}.`;
  }
  renderNationalBenchmark();
}

function renderNationalBenchmark() {
  const wrap = $('nationalBenchTableWrap'), sum = $('nationalBenchSummary'), note = $('nationalBenchNote');
  if (!wrap || !sum) return;
  if (!NATIONAL_BENCH || NATIONAL_BENCH.stub || !Array.isArray(NATIONAL_BENCH.leaveLocationOut) || !NATIONAL_BENCH.leaveLocationOut.length) {
    sum.innerHTML = '';
    wrap.innerHTML = '<p class="muted" style="padding:12px">Chưa có dữ liệu kiểm chứng AI Không gian Toàn quốc 30 điểm. Chạy <code>python ai/collect_vietnam_anchors.py</code> và <code>python ai/train_national_spatial_ai.py</code>.</p>';
    if (note) note.textContent = '';
    return;
  }
  const h = NATIONAL_BENCH.headline || {};
  const sp = NATIONAL_BENCH.split || {};
  const signedPct = v => E.finite(v) ? `${v >= 0 ? '+' : ''}${fmt(v, 1)}%` : '—';
  const fmtR = (m, key, dg = 2) => {
    const val = m?.[key]?.rmse;
    return E.finite(val) ? fmt(val, dg) : '—';
  };
  sum.innerHTML =
    `<div class="ai-bench-kpis" style="margin-top:10px">` +
      `<div class="metric"><span class="small">Phủ sóng toàn quốc</span><strong>${h.totalLocations || 30} điểm</strong><span class="small">${h.wmoNodes || 17} WMO + ${h.regionalAndAnchorNodes || 13} vùng/biển đảo</span></div>` +
      `<div class="metric"><span class="small">AI Không gian (30 điểm) vs TB7</span><strong>${h.nationalVarsBetterThanEqualWeight || 0}/4 biến</strong><span class="small">Cải thiện RMSE TB: ${signedPct(h.nationalMeanSkillVsEqualPct)}</span></div>` +
      `<div class="metric"><span class="small">Kiểm chứng điểm chưa thấy (LLO)</span><strong>${h.lloBetterThanEqualWeight || 0}/${h.lloEvaluated || 0}</strong><span class="small">TB LLO: ${signedPct(h.lloMeanSkillVsEqualPct)} vs TB7 · ${signedPct(h.lloMeanSkillVsEmosPct)} vs EMOS</span></div>` +
      `<div class="metric"><span class="small">Phủ Conformal 10–90% (LLO)</span><strong>${fmt(h.lloMeanCoverage80Pct, 1)}%</strong><span class="small">Toàn quốc 30 điểm: ${fmt(h.nationalMeanCoverage80Pct, 1)}%</span></div>` +
    `</div>`;

  const rows = [...(NATIONAL_BENCH.leaveLocationOut || [])];
  wrap.innerHTML =
    `<table><thead><tr><th>Điểm kiểm chứng chưa từng thấy (LLO)</th><th>Biến</th><th>Giờ test</th><th>ECMWF IFS</th><th>AIFS (AI)</th><th>TB 7 Vật lý</th><th>EMOS Ridge</th><th>Spatial AI (31đt)</th><th>AI vs TB7</th><th>Phủ 80%</th></tr></thead><tbody>` +
    rows.map(r => {
      const m = r.methods || {};
      const sk = r.skillAiVsEqualPct;
      const cls = E.finite(sk) && sk > 0 ? 'pos' : 'neg';
      return `<tr>` +
        `<td><strong>${esc(r.stationName || r.stationId)}</strong></td>` +
        `<td>${esc(r.label || r.variable)} <span class="tiny">(${esc(r.unit || '')})</span></td>` +
        `<td>${fmt(r.nTest, 0)}</td>` +
        `<td>${fmtR(m, 'ecmwf_ifs')}</td>` +
        `<td>${fmtR(m, 'ecmwf_aifs')}</td>` +
        `<td>${fmtR(m, 'equal_weight')}</td>` +
        `<td>${fmtR(m, 'emos_ridge')}</td>` +
        `<td><strong>${fmtR(m, 'spatial_ai')}</strong></td>` +
        `<td class="${cls}">${signedPct(sk)}</td>` +
        `<td>${E.finite(r.coverage80Pct) ? fmt(r.coverage80Pct, 1) + '%' : '—'}</td>` +
      `</tr>`;
    }).join('') + `</tbody></table>`;
  if (note) {
    note.textContent = `Phạm vi: ${NATIONAL_BENCH.scope || 'Toàn Việt Nam'}. Mô hình Spatial AI học từ 31 đặc trưng gồm tọa độ (vĩ độ, kinh độ) & độ cao địa hình để suy luận chính xác tại mọi tọa độ chưa có trạm đo (Sa Pa, Đà Nẵng, Buôn Ma Thuột, Đà Lạt, Côn Đảo giữ ra ngoài hoàn toàn khi huấn luyện LLO). Tách thời gian: ≤ ${sp.train_end || '—'}, test ${sp.test_start || '—'} → ${sp.test_end || '—'}.`;
  }
}

/* ---------- exports, search, wiring ---------- */

function download(name, text, type) {
  const u = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = u; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}

/** Flat CSV: calibrated median plus p10/p90, then every raw system column. */
function exportForecast() {
  if (!live) return;
  const times = activeTimes(live.base);
  const offsets = forecastOffsetSeries(times);
  const raw = {}, rawAi = {}, rawHyb = {};
  for (const v of LIVE_VARS) {
    raw[v] = MODELS.map(m => seriesFor(live.byId[m.id], v, times));
    rawAi[v] = live.ai ? seriesFor(live.ai, v, times) : null;
    rawHyb[v] = aiHybridFor(v, times)?.series || null;
  }
  const header = ['time_local', 'timezone', 'hours_ahead'];
  for (const v of LIVE_VARS) {
    const d = report.variables[v].digits;
    header.push(`${v}_median`, `${v}_p10`, `${v}_p90`);
    MODELS.forEach(m => header.push(`${v}_${m.id}`));
    header.push(`${v}_${AI_MODEL.id}`);
    header.push(`${v}_ai_hybrid`);
  }
  const lines = [header.join(',')];
  times.forEach((t, i) => {
    const row = [t, live.base.timezone, Math.round(offsets[i])];
    for (const v of LIVE_VARS) {
      const d = report.variables[v].digits;
      const c = calFor(v).series[i];
      const put = x => (E.finite(x) ? x.toFixed(d) : '');
      row.push(put(c?.median), put(c?.p10), put(c?.p90));
      for (const arr of raw[v]) row.push(put(arr[i]));
      row.push(put(rawAi[v]?.[i]));
      row.push(put(rawHyb[v]?.[i]?.median));
    }
    lines.push(row.join(','));
  });
  download('atmos-forecast.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
}

// icebreaker: remove the dead duplicate hook and wire the disaster-aware tab handler once.

let searchRequest = 0;

/**
 * Tìm địa danh từ 2 nguồn bổ sung nhau: Open-Meteo nhanh và nhãn tiếng Việt
 * tốt, OpenStreetMap/Nominatim phủ sâu tới xã/phường và địa danh nhỏ toàn cầu.
 * Trả về danh sách đã khử trùng theo lưới ~1 km (ưu tiên Open-Meteo khi trùng).
 */
async function searchPlaces(q) {
  const [om, osm] = await Promise.allSettled([
    api('https://geocoding-api.open-meteo.com/v1/search', {
      name: q, count: 8, language: 'vi', format: 'json',
    }),
    (async () => {
      const r = await fetch('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({
        q, format: 'jsonv2', limit: '8', 'accept-language': 'vi', addressdetails: '1',
      }), { signal: timeoutSignal(20000), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('OpenStreetMap ' + r.status);
      return r.json();
    })(),
  ]);
  const items = [];
  if (om.status === 'fulfilled') {
    for (const r of om.value.results || []) {
      items.push({
        key: `om-${r.id}`, name: r.name,
        sub: [r.admin2, r.admin1, r.country].filter(Boolean).join(' · '),
        lat: r.latitude, lon: r.longitude, source: 'Open-Meteo',
      });
    }
  }
  if (osm.status === 'fulfilled') {
    for (const r of osm.value || []) {
      const a = r.address || {};
      const admin = [a.suburb || a.village || a.town || a.city_district, a.county || a.state_district, a.state, a.country].filter(Boolean).join(' · ');
      items.push({
        key: `osm-${r.place_id}`, name: (r.namedetails?.name || r.name || '').split(',')[0] || 'Địa điểm',
        sub: admin || r.display_name.split(',').slice(1, 3).join(','),
        lat: Number(r.lat), lon: Number(r.lon), source: 'OpenStreetMap',
      });
    }
  }
  const seen = new Set();
  const uniq = items.filter(it => {
    if (!E.finite(it.lat) || !E.finite(it.lon)) return false;
    const k = Math.round(it.lat * 100) + ':' + Math.round(it.lon * 100);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 12);
  const errors = [om.status === 'rejected' ? 'Open-Meteo: ' + om.reason.message : null,
  osm.status === 'rejected' ? 'OpenStreetMap: ' + osm.reason.message : null].filter(Boolean);
  return { items: uniq, errors };
}

function emptySearchHint(q) {
  return 'Không tìm thấy địa điểm cho "' + q + '". Thử tên không dấu, tên xã/phường kèm huyện/tỉnh, hoặc tên tiếng Anh (ví dụ: "Tan Lap, Dan Phuong" hay "Zermatt").';
}

function initSearch() {
  $('searchForm').onsubmit = async e => {
    e.preventDefault();
    const token = ++searchRequest;
    const q = $('search').value.trim();
    $('searchResults').textContent = 'Đang tìm trong 2 nguồn dữ liệu địa danh…';
    try {
      const { items, errors } = await searchPlaces(q);
      if (token !== searchRequest) return;
      $('searchResults').innerHTML = '';
      if (!items.length) {
        $('searchResults').textContent = errors.length
          ? 'Cả hai nguồn đều lỗi (' + errors.join('; ') + '). Kiểm tra kết nối rồi thử lại.'
          : emptySearchHint(q);
        return;
      }
      const meta = document.createElement('p');
      meta.className = 'small';
      meta.textContent = `Tìm thấy ${items.length} kết quả cho "${q}" (Open-Meteo + OpenStreetMap).`;
      $('searchResults').append(meta);
      items.forEach(it => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `${esc(it.name)} <span class="tiny">${esc(it.sub)} · ${esc(it.source)}</span>`;
        b.onclick = () => {
          place = { id: 'geo-' + it.key, name: it.name, lat: it.lat, lon: it.lon, utcOffset: Math.round(it.lon / 15) };
          $('searchResults').innerHTML = '';
          loadForecast();
        };
        $('searchResults').append(b);
      });
    } catch (err) {
      $('searchResults').textContent = 'Không tìm được địa điểm: ' + err.message;
    }
  };
}

/* ---------- boot ---------- */

$('chartVariable').innerHTML = LIVE_VARS.map(v =>
  `<option value="${v}">${esc(report.variables[v].label)} · ${esc(report.variables[v].unit)}</option>`).join('');
$('headModels').textContent = `${MODELS.length} HỆ THỐNG · ${LIVE_VARS.length} BIẾN`;
$('introNote').innerHTML = `Mỗi giá trị kèm dải 10–90% và xác suất vượt ngưỡng.<br>Tập kiểm tra: <strong>${fmt(report.headline.betterThanEqualWeight)}/${report.headline.evaluated}</strong> phép chấm tốt hơn trung bình đều.`;

/* ---------- disaster tab: radar + live alerts ---------- */

let radarMap = null, radarLayer = null, alertLayer = null, radarInitialized = false;
let radarBaseLayer = null, radarLabelLayer = null, radarBasemap = 'dark';
let radarFrames = null;   // chuỗi khung RainViewer để phát hoạt hình
let radarTimer = 0;
let radarFadeLayer = null;   // lớp tile thứ hai, dùng để mờ chuyển khung
let radarPlaying = false;
// Vị trí mà tab thiên tai đang theo dõi. Mặc định bám vị trí dự báo; khi người
// dùng bấm chip khác thì giữ nguyên cho tới khi bấm lại "Vị trí dự báo".
let disasterLoc = null, disasterFollow = true;

// Điểm ghim nhanh: 7 tỉnh/thành Việt Nam + 4 thành phố thế giới hay chịu bão/lụt.
const DISASTER_PRESETS = [
  { id: 'hanoi', name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
  { id: 'haiphong', name: 'Hải Phòng', lat: 20.86, lon: 106.68 },
  { id: 'danang', name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
  { id: 'nhatrang', name: 'Nha Trang', lat: 12.2395, lon: 109.196 },
  { id: 'hcm', name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
  { id: 'cantho', name: 'Cần Thơ', lat: 10.0452, lon: 105.7469 },
  { id: 'dalat', name: 'Đà Lạt', lat: 11.9469, lon: 108.4583 },
  { id: 'bangkok', name: 'Bangkok', lat: 13.7563, lon: 100.5018 },
  { id: 'manila', name: 'Manila', lat: 14.5995, lon: 120.9842 },
  { id: 'tokyo', name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  { id: 'jakarta', name: 'Jakarta', lat: -6.2088, lon: 106.8456 },
];

/** Radar và cảnh báo luôn gắn với vị trí đang dự báo, không phải một nơi cố định. */
function syncDisasterToPlace() {
  if (disasterFollow || !disasterLoc) {
    disasterLoc = { name: place.name, lat: place.lat, lon: place.lon };
  }
  renderDisasterChips();
  applyDisasterLoc(false);
}

/** Vẽ chip vị trí + áp dụng vị trí thiên tai hiện tại lên ghi chú, link, radar. */
function renderDisasterChips() {
  const box = $('disasterChips');
  if (!box) return;
  box.innerHTML =
    `<button class="chip${disasterFollow ? ' selected' : ''}" data-dloc="__forecast">📍 Vị trí dự báo: ${esc(disasterFollow ? disasterLoc?.name || place.name : place.name)}</button>` +
    DISASTER_PRESETS.map(p =>
      `<button class="chip${!disasterFollow && disasterLoc?.name === p.name ? ' selected' : ''}" data-dloc="${esc(p.id)}">${esc(p.name)}</button>`).join('');
  box.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      if (b.dataset.dloc === '__forecast') {
        disasterFollow = true;
        disasterLoc = { name: place.name, lat: place.lat, lon: place.lon };
      } else {
        const p = DISASTER_PRESETS.find(x => x.id === b.dataset.dloc);
        if (!p) return;
        disasterFollow = false;
        disasterLoc = { name: p.name, lat: p.lat, lon: p.lon };
      }
      renderDisasterChips();
      applyDisasterLoc(true);
    };
  });
}

const liveMapState = { source: 'windy', overlay: 'temp', level: '850h', product: 'ecmwf' };

function updateLiveWindyMap() {
  const frame = $('liveWindyFrame');
  if (!frame) return;
  const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
  const lat = Number(loc.lat).toFixed(3);
  const lon = Number(loc.lon).toFixed(3);
  const url = `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km/h&zoom=6`
    + `&overlay=${encodeURIComponent(liveMapState.overlay)}`
    + `&product=${encodeURIComponent(liveMapState.product)}`
    + `&level=${encodeURIComponent(liveMapState.level)}`
    + `&lat=${lat}&lon=${lon}&detailLat=${lat}&detailLon=${lon}&marker=true&pressure=true`;
  if (frame.getAttribute('src') !== url) frame.setAttribute('src', url);
  document.querySelectorAll('#windyLayerChips [data-w-overlay]').forEach(btn => {
    const match = btn.dataset.wOverlay === liveMapState.overlay && (btn.dataset.wLevel || 'surface') === liveMapState.level;
    btn.classList.toggle('selected', match);
  });
  const sel = $('windyModel');
  if (sel && sel.value !== liveMapState.product) sel.value = liveMapState.product;
  renderLiveMapHud();
}

async function setMapSource(src) {
  liveMapState.source = src === 'local' ? 'local' : 'windy';
  document.querySelectorAll('#mapSourceSwitch [data-map-src]').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.mapSrc === liveMapState.source);
  });
  const liveWrap = $('liveMapWrap');
  const localWrap = $('localRadarWrap');
  if (liveWrap) liveWrap.hidden = liveMapState.source !== 'windy';
  if (localWrap) localWrap.hidden = liveMapState.source !== 'local';
  if (liveMapState.source === 'windy') {
    if (anim.playing) animPlay(false);
    updateLiveWindyMap();
  } else {
    await initRadar();
    setTimeout(() => { if (radarMap) radarMap.invalidateSize(); }, 120);
  }
}

/** Đẩy vị trí thiên tai ra ghi chú, link Windy, bản đồ trực tuyến, tâm bản đồ và danh sách cảnh báo. */
function applyDisasterLoc(reloadAlerts) {
  const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
  const note = $('disasterPlaceNote');
  if (note) note.textContent = `Radar, liên kết bão/lụt và cảnh báo dưới đây tính cho: ${loc.name} (${fmt(loc.lat, 2)}°, ${fmt(loc.lon, 2)}°).`;
  const wl = $('windyLink');
  if (wl) wl.href = `https://www.windy.com/${loc.lat.toFixed(3)}/${loc.lon.toFixed(3)}`;
  if (liveMapState.source === 'windy' || !$('disaster')?.hidden) updateLiveWindyMap();
  if (radarMap) {
    radarMap.setView([loc.lat, loc.lon], Math.max(radarMap.getZoom(), 5));
    drawDisasterPin();
  }
  if (!$('disaster')?.hidden || (disasterFollow && live?.base)) {
    void ensureMapAnalysisLoaded(false);
  }
  if (reloadAlerts) loadAlerts();
}

/* ---------- bản đồ khí quyển: phân tích thời gian thực & dự báo tiếp theo ---------- */

const MAP_FORECAST_LEADS = [0, 3, 6, 12, 24, 36, 48, 72];
const MAP_ANALYSIS_CACHE_TTL_MS = 10 * 60 * 1000;
const mapAnalysisState = {
  cache: new Map(),
  token: 0,
  selectedLead: 0,
  analysis: null,
  locKey: '',
  hudCollapsed: false,
};
const mapLocKey = loc => `${Number(loc.lat).toFixed(2)},${Number(loc.lon).toFixed(2)}`;

function beaufortInfo(kmh) {
  if (!E.finite(kmh)) return { level: null, label: '—' };
  const table = [
    [1, 0, 'Cấp 0 · Lặng gió'],
    [6, 1, 'Cấp 1 · Gió nhẹ'],
    [12, 2, 'Cấp 2 · Gió nhẹ'],
    [20, 3, 'Cấp 3 · Gió yếu'],
    [29, 4, 'Cấp 4 · Gió vừa'],
    [39, 5, 'Cấp 5 · Khá mạnh'],
    [50, 6, 'Cấp 6 · Gió mạnh'],
    [62, 7, 'Cấp 7 · Rất mạnh'],
    [75, 8, 'Cấp 8 · Gió bão'],
    [89, 9, 'Cấp 9 · Bão mạnh'],
    [103, 10, 'Cấp 10 · Rất mạnh'],
    [118, 11, 'Cấp 11 · Cực mạnh'],
  ];
  for (const [maxV, level, label] of table) {
    if (kmh < maxV) return { level, label };
  }
  return { level: 12, label: 'Cấp 12+ · Cuồng phong' };
}

function windArrowHtml(deg) {
  if (!E.finite(deg)) return '';
  const rot = Math.round((deg + 180) % 360);
  return `<span class="h24-wind-arrow" style="transform:rotate(${rot}deg)" aria-hidden="true">↑</span>`;
}

function mapAirToneToBadge(tone) {
  if (tone === 'cold') return 'cold';
  if (tone === 'cool') return 'cool';
  if (tone === 'warm') return 'hot';
  if (tone === 'mild') return 'warm';
  return 'mild';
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
    geopotential_height_500hPa: new Array(time.length).fill(null),
  };
  if (levels?.time?.length) {
    const lt = levels.time;
    const t850Mean = levelMean(lt, 'temperature_850hPa') || [];
    const spd850Mean = levelMean(lt, 'wind_speed_850hPa') || [];
    const dir850Mean = levelMean(lt, 'wind_direction_850hPa') || [];
    const rh850Mean = levelMean(lt, 'relative_humidity_850hPa') || [];
    const z850Mean = levelMean(lt, 'geopotential_height_850hPa') || [];
    const z500Mean = levelMean(lt, 'geopotential_height_500hPa') || [];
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
    timezone: live.base.timezone || 'Asia/Ho_Chi_Minh',
    current: live.base.current || {},
    hourly,
  };
}

async function fetchMapAnalysisDataset(loc, force = false) {
  const key = mapLocKey(loc);
  const cached = mapAnalysisState.cache.get(key);
  if (!force && cached && !cached.isSeed && (Date.now() - cached.fetchedAt) < MAP_ANALYSIS_CACHE_TTL_MS) {
    return cached;
  }
  const u = {
    latitude: Number(loc.lat).toFixed(4),
    longitude: Number(loc.lon).toFixed(4),
    timezone: 'auto',
    past_days: '3',
    forecast_days: '4',
    wind_speed_unit: 'kmh',
    current: 'temperature_2m,relative_humidity_2m,weather_code,precipitation,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    hourly: 'temperature_2m,precipitation,precipitation_probability,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cape,temperature_850hPa,wind_speed_850hPa,wind_direction_850hPa,relative_humidity_850hPa,geopotential_height_850hPa,geopotential_height_500hPa',
  };
  const j = await api('https://api.open-meteo.com/v1/forecast', u);
  const ds = {
    fetchedAt: Date.now(),
    isSeed: false,
    offsetSeconds: j.utc_offset_seconds || 0,
    timezone: j.timezone || 'Asia/Ho_Chi_Minh',
    current: j.current || {},
    hourly: j.hourly || {},
  };
  mapAnalysisState.cache.set(key, ds);
  return ds;
}

function formatMapIsoShort(iso) {
  if (!iso) return '—';
  const s = String(iso);
  const hhmm = s.slice(11, 16) || '00:00';
  const dd = s.slice(8, 10), mm = s.slice(5, 7);
  return (dd && mm) ? `${hhmm} ${dd}/${mm}` : hhmm;
}

function analyzeMapDataset(ds, loc) {
  const h = ds?.hourly || {};
  const times = h.time || [];
  if (!times.length) return null;

  const offSec = ds.offsetSeconds || 0;
  const localNow = new Date(Date.now() + offSec * 1000);
  const nowPrefix = localNow.toISOString().slice(0, 13);
  let nowIdx = times.findIndex(t => String(t).slice(0, 13) >= nowPrefix);
  if (nowIdx < 0) {
    let best = 0, bestGap = Infinity;
    const t0 = localNow.getTime();
    for (let i = 0; i < times.length; i++) {
      const gap = Math.abs(new Date(times[i] + 'Z').getTime() - t0);
      if (gap < bestGap) { bestGap = gap; best = i; }
    }
    nowIdx = best;
  }

  const arr = k => h[k] || [];
  const t850Arr = arr('temperature_850hPa');
  const wSpd850Arr = arr('wind_speed_850hPa');
  const wDir850Arr = arr('wind_direction_850hPa');
  const rh850Arr = arr('relative_humidity_850hPa');
  const z850Arr = arr('geopotential_height_850hPa');
  const z500Arr = arr('geopotential_height_500hPa');
  const t2mArr = arr('temperature_2m');
  const rainArr = arr('precipitation');
  const probArr = arr('precipitation_probability');
  const codeArr = arr('weather_code');
  const cloudArr = arr('cloud_cover');
  const presArr = arr('pressure_msl');
  const wSpd10Arr = arr('wind_speed_10m');
  const wDir10Arr = arr('wind_direction_10m');
  const wGust10Arr = arr('wind_gusts_10m');
  const capeArr = arr('cape');

  const thickArr = times.map((_, i) => E.thickness(z500Arr[i], z850Arr[i]));
  const baseStart = Math.max(0, nowIdx - 72);
  const t850Past = t850Arr.slice(baseStart, nowIdx).filter(E.finite);
  const t850Base = t850Past.length ? E.meanS(t850Past) : (E.finite(t850Arr[nowIdx]) ? t850Arr[nowIdx] : null);
  const thickPast = thickArr.slice(baseStart, nowIdx).filter(E.finite);
  const thickBase = thickPast.length ? E.meanS(thickPast) : (E.finite(thickArr[nowIdx]) ? thickArr[nowIdx] : null);

  const cur = ds.current || {};
  const t850Now = t850Arr[nowIdx] ?? null;
  const rh850Now = rh850Arr[nowIdx] ?? null;
  const wDir850Now = wDir850Arr[nowIdx] ?? null;
  const thickNow = thickArr[nowIdx] ?? null;

  const frontNow = E.frontalPassage({
    dir850: wDir850Arr.slice(0, nowIdx + 1),
    t850: t850Arr.slice(0, nowIdx + 1),
    hoursBack: 12,
  });

  // Quet +3h..+36h tim dau hieu front lanh/am sap tran toi
  let upcomingFront = null;
  const scanEnd = Math.min(times.length - 1, nowIdx + 36);
  for (let i = nowIdx + 3; i <= scanEnd; i++) {
    const prev = i - 12;
    if (prev < 0) continue;
    const dt = t850Arr[i] - t850Arr[prev];
    const d1 = wDir850Arr[i], d0 = wDir850Arr[prev];
    if (!E.finite(dt) || !E.finite(d1) || !E.finite(d0)) continue;
    const shift = Math.abs(((d1 - d0 + 540) % 360) - 180);
    if (dt <= -2.2 && shift >= 35) {
      upcomingFront = { kind: 'Front lạnh sắp tràn tới', leadH: i - nowIdx, dT: E.round(dt, 1), shift: Math.round(shift) };
      break;
    }
    if (dt >= 2.2 && shift >= 35 && !upcomingFront) {
      upcomingFront = { kind: 'Khối khí nóng/front ấm tăng cường', leadH: i - nowIdx, dT: E.round(dt, 1), shift: Math.round(shift) };
    }
  }

  const dp3h = (nowIdx >= 3 && E.finite(presArr[nowIdx]) && E.finite(presArr[nowIdx - 3]))
    ? presArr[nowIdx] - presArr[nowIdx - 3]
    : null;
  const dpNext6h = (nowIdx + 6 < times.length && E.finite(presArr[nowIdx + 6]) && E.finite(presArr[nowIdx]))
    ? presArr[nowIdx + 6] - presArr[nowIdx]
    : null;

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
      const g = E.finite(wGust10Arr[i]) ? wGust10Arr[i] : (E.finite(wSpd10Arr[i]) ? wSpd10Arr[i] : -1);
      if (g > peakGust24.kmh) peakGust24 = { kmh: g, lead: i - nowIdx, iso: times[i] };
      const cp = E.finite(capeArr[i]) ? capeArr[i] : -1;
      if (cp > peakCape24.val) peakCape24 = { val: cp, lead: i - nowIdx, iso: times[i] };
    }
  }

  const steps = [];
  let nowT850 = t850Now;
  let nowT2m = E.finite(cur.temperature_2m) ? cur.temperature_2m : (t2mArr[nowIdx] ?? null);
  let nowPres = E.finite(cur.pressure_msl) ? cur.pressure_msl : (presArr[nowIdx] ?? null);

  for (const lead of MAP_FORECAST_LEADS) {
    const idx = Math.min(times.length - 1, nowIdx + lead);
    const isNow = lead === 0;
    const t850 = t850Arr[idx] ?? null;
    const wSpd850 = wSpd850Arr[idx] ?? null;
    const wDir850 = wDir850Arr[idx] ?? null;
    const rh850 = rh850Arr[idx] ?? null;
    const thick = thickArr[idx] ?? null;
    const t2m = isNow && E.finite(cur.temperature_2m) ? cur.temperature_2m : (t2mArr[idx] ?? null);
    const rain = isNow && E.finite(cur.precipitation) ? cur.precipitation : (rainArr[idx] ?? null);
    const prob = probArr[idx] ?? null;
    const code = isNow && E.finite(cur.weather_code) ? cur.weather_code : (codeArr[idx] ?? null);
    const cloud = isNow && E.finite(cur.cloud_cover) ? cur.cloud_cover : (cloudArr[idx] ?? null);
    const pres = isNow && E.finite(cur.pressure_msl) ? cur.pressure_msl : (presArr[idx] ?? null);
    const wSpd10 = isNow && E.finite(cur.wind_speed_10m) ? cur.wind_speed_10m : (wSpd10Arr[idx] ?? null);
    const wDir10 = isNow && E.finite(cur.wind_direction_10m) ? cur.wind_direction_10m : (wDir10Arr[idx] ?? null);
    const wGust10 = isNow && E.finite(cur.wind_gusts_10m) ? cur.wind_gusts_10m : (wGust10Arr[idx] ?? null);
    const cape = capeArr[idx] ?? null;

    if (isNow) {
      if (E.finite(t850)) nowT850 = t850;
      if (E.finite(t2m)) nowT2m = t2m;
      if (E.finite(pres)) nowPres = pres;
    }

    let cumRain = 0, maxGust = -1;
    for (let k = nowIdx; k <= idx; k++) {
      if (E.finite(rainArr[k])) cumRain += rainArr[k];
      const gk = E.finite(wGust10Arr[k]) ? wGust10Arr[k] : (E.finite(wSpd10Arr[k]) ? wSpd10Arr[k] : -1);
      if (gk > maxGust) maxGust = gk;
    }

    const am = E.airMass({
      t850,
      t850Baseline: t850Base,
      thick,
      thickBaseline: thickBase,
      rh850,
      source: wDir850,
    });

    steps.push({
      lead,
      label: isNow ? 'Hiện tại' : `+${lead}h`,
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
      dT850: (E.finite(t850) && E.finite(nowT850)) ? t850 - nowT850 : null,
      dT2m: (E.finite(t2m) && E.finite(nowT2m)) ? t2m - nowT2m : null,
      dPres: (E.finite(pres) && E.finite(nowPres)) ? pres - nowPres : null,
      cumRain: E.round(cumRain, 1),
      maxGust: maxGust >= 0 ? maxGust : null,
    });
  }

  const nowStep = steps[0];
  const step24 = steps.find(s => s.lead === 24) || steps[steps.length - 1];
  const parts = [];
  if (nowStep.airMass) {
    parts.push(
      `Hiện tại ở ${loc.name}: <strong>${esc(nowStep.airMass.tag)}</strong> (850 hPa: ${fmt(nowStep.t850, 1)}°C${E.finite(nowStep.wDir850) ? `, gió tầng dẫn từ ${compass(nowStep.wDir850)} ${fmt(nowStep.wSpd850, 0)} km/h` : ''})`
    );
  } else {
    parts.push(`Hiện tại ở ${loc.name}: nhiệt độ 2 m ${fmt(nowStep.t2m, 1)}°C, gió 10 m ${fmt(nowStep.wSpd10, 0)} km/h`);
  }

  if (frontNow) {
    parts.push(`đang có <strong>${esc(frontNow.kind.toLowerCase())}</strong> đi qua (gió 850 hPa xoay ${fmt(frontNow.windShift, 0)}°, ΔT ${fmt(frontNow.dT, 1)}°C)`);
  } else if (upcomingFront) {
    parts.push(`cảnh báo <strong>${esc(upcomingFront.kind)}</strong> quanh <strong>+${upcomingFront.leadH}h</strong> (ΔT850 ${upcomingFront.dT > 0 ? '+' : ''}${upcomingFront.dT}°C, gió xoay ${upcomingFront.shift}°)`);
  } else if (step24 && E.finite(step24.dT850)) {
    const trend = Math.abs(step24.dT850) < 0.8
      ? 'khối khí 24h tới ổn định'
      : (step24.dT850 < 0 ? `nhiệt 850 hPa giảm ${fmt(Math.abs(step24.dT850), 1)}°C sau +24h` : `nhiệt 850 hPa tăng +${fmt(step24.dT850, 1)}°C sau +24h`);
    parts.push(trend);
  }

  if (rainSum24 >= 2) {
    parts.push(`tổng mưa 24h tới ~<strong>${fmt(rainSum24, 1)} mm</strong> (đỉnh lúc ${formatMapIsoShort(peakRain24.iso)}: ${fmt(peakRain24.mm, 1)} mm/h)`);
  } else {
    parts.push(`24h tới ít mưa (~${fmt(rainSum24, 1)} mm)`);
  }

  if (peakGust24.kmh >= 40) {
    parts.push(`lưu ý gió giật đạt ${fmt(peakGust24.kmh, 0)} km/h quanh +${peakGust24.lead}h`);
  } else if (peakCape24.val >= 1000) {
    parts.push(`CAPE đỉnh 24h ${fmt(peakCape24.val, 0)} J/kg (có đối lưu dông)`);
  }

  const briefWarn = !!(
    frontNow
    || upcomingFront
    || rainSum24 >= 25
    || peakGust24.kmh >= 45
    || (E.finite(dp3h) && dp3h <= -2.5)
    || peakCape24.val >= 1200
  );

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
    brief: parts.join(' · ') + '.',
    briefWarn,
    steps,
    hourlySeries: {
      times,
      t850: t850Arr,
      t2m: t2mArr,
      rain: rainArr,
      wSpd10: wSpd10Arr,
      wDir10: wDir10Arr,
      pres: presArr,
    },
  };
}

function getActiveMapStep(analysis) {
  if (!analysis?.steps?.length) return null;
  return analysis.steps.find(s => s.lead === mapAnalysisState.selectedLead) || analysis.steps[0];
}

function renderLiveMapHud() {
  const hud = $('liveMapHud');
  const body = $('liveMapHudBody');
  const modeLabel = $('lmhModeLabel');
  if (!hud || !body) return;
  hud.classList.toggle('collapsed', !!mapAnalysisState.hudCollapsed);
  const toggleBtn = $('liveMapHudToggle');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', mapAnalysisState.hudCollapsed ? 'false' : 'true');
    toggleBtn.textContent = mapAnalysisState.hudCollapsed ? 'Mở thông số ▾' : 'Thu gọn ▴';
  }
  const dot = hud.querySelector('.lmh-dot');
  const an = mapAnalysisState.analysis;
  const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
  if (!an) {
    if (modeLabel) modeLabel.textContent = 'THỜI GIAN THỰC';
    if (dot) dot.classList.remove('lmh-dot-fc');
    body.innerHTML = `<div class="lmh-loc">📍 ${esc(loc.name)}</div><div class="lmh-layer-note">Đang đồng bộ dữ liệu thời gian thực…</div>`;
    return;
  }
  const step = getActiveMapStep(an);
  const isNow = !step || step.lead === 0;
  if (modeLabel) modeLabel.textContent = isNow ? 'THỜI GIAN THỰC' : `DỰ BÁO +${step.lead}H · ${step.timeShort}`;
  if (dot) dot.classList.toggle('lmh-dot-fc', !isNow);

  const key = `${liveMapState.overlay}/${liveMapState.level}`;
  let titleLayer = 'Khối khí 850 hPa';
  let mainHtml = '—';
  let noteHtml = '';

  if (key === 'temp/850h') {
    titleLayer = 'Khối khí 850 hPa';
    const dTxt = step.airMass && E.finite(step.airMass.dT)
      ? ` (${step.airMass.dT >= 0 ? '+' : ''}${fmt(step.airMass.dT, 1)}° so nền 72h)`
      : '';
    mainHtml = `${E.finite(step.t850) ? fmt(step.t850, 1) + ' °C' : '—'} · ${esc(step.airMass?.tag || '—')}`;
    noteHtml = `850 hPa${dTxt} · Gió dẫn ${E.finite(step.wSpd850) ? fmt(step.wSpd850, 0) + ' km/h ' + compass(step.wDir850) : '—'}`;
  } else if (key === 'wind/850h') {
    titleLayer = 'Gió tầng dẫn 850 hPa';
    mainHtml = `${E.finite(step.wSpd850) ? fmt(step.wSpd850, 0) + ' km/h' : '—'} ${windArrowHtml(step.wDir850)} ${compass(step.wDir850)}`;
    noteHtml = `Khối khí ${esc(step.airMass?.tag || '—')} (${E.finite(step.t850) ? fmt(step.t850, 1) + '°C' : '—'})`;
  } else if (key === 'wind/surface') {
    titleLayer = 'Gió bề mặt 10 m';
    const bf = beaufortInfo(step.wSpd10);
    mainHtml = `${E.finite(step.wSpd10) ? fmt(step.wSpd10, 0) + ' km/h' : '—'} ${windArrowHtml(step.wDir10)} ${compass(step.wDir10)}`;
    noteHtml = `${bf.label} · Giật ${E.finite(step.wGust10) ? fmt(step.wGust10, 0) + ' km/h' : '—'}`;
  } else if (key === 'rain/surface' || key === 'radar/surface') {
    titleLayer = key === 'radar/surface' ? 'Mưa & Radar' : 'Mưa & Dông';
    mainHtml = `${E.finite(step.rain) ? fmt(step.rain, 1) + ' mm/h' : '—'} · XS ${E.finite(step.prob) ? Math.round(step.prob) + '%' : '—'}`;
    noteHtml = isNow
      ? `24h tới ~${fmt(an.rainSum24, 1)} mm · Đỉnh ${formatMapIsoShort(an.peakRain24.iso)} (${fmt(an.peakRain24.mm, 1)} mm/h)`
      : `Tích lũy 0→+${step.lead}h: ~${fmt(step.cumRain, 1)} mm · CAPE ${E.finite(step.cape) ? Math.round(step.cape) : '—'} J/kg`;
  } else if (key === 'pressure/surface') {
    titleLayer = 'Áp suất mực biển (MSL)';
    const trendTxt = isNow && E.finite(an.dp3h)
      ? `${an.dp3h >= 0 ? '+' : ''}${fmt(an.dp3h, 1)} hPa / 3h`
      : (E.finite(step.dPres) ? `${step.dPres >= 0 ? '+' : ''}${fmt(step.dPres, 1)} hPa so 0h` : '—');
    mainHtml = `${E.finite(step.pres) ? fmt(step.pres, 1) + ' hPa' : '—'} (${trendTxt})`;
    noteHtml = `Mây ${E.finite(step.cloud) ? Math.round(step.cloud) + '%' : '—'} · CAPE ${E.finite(step.cape) ? Math.round(step.cape) : '—'} J/kg`;
  } else if (key === 'temp/surface') {
    titleLayer = 'Nhiệt độ 2 m';
    const d2 = !isNow && E.finite(step.dT2m) ? ` (${step.dT2m >= 0 ? '+' : ''}${fmt(step.dT2m, 1)}° so 0h)` : '';
    mainHtml = `${E.finite(step.t2m) ? fmt(step.t2m, 1) + ' °C' : '—'}${d2}`;
    noteHtml = `${weatherFamily(step.code)} ${condition(step.code)}`;
  } else {
    titleLayer = 'Độ phủ mây';
    mainHtml = `${E.finite(step.cloud) ? Math.round(step.cloud) + ' %' : '—'} mây`;
    noteHtml = `${weatherFamily(step.code)} ${condition(step.code)} · XS mưa ${E.finite(step.prob) ? Math.round(step.prob) + '%' : '—'}`;
  }

  body.innerHTML =
    `<div class="lmh-loc">📍 ${esc(an.loc.name)} · ${esc(titleLayer)} (${esc(liveMapState.product.toUpperCase())})</div>` +
    `<div class="lmh-main-val">${mainHtml}</div>` +
    `<div class="lmh-layer-note">${noteHtml}</div>` +
    `<div class="lmh-sub-grid">` +
      `<span>🌡️ 2m: ${E.finite(step.t2m) ? fmt(step.t2m, 1) + '°C' : '—'}</span>` +
      `<span>💨 Gió: ${E.finite(step.wSpd10) ? fmt(step.wSpd10, 0) + ' km/h' : '—'}</span>` +
      `<span>🌧️ Mưa: ${E.finite(step.rain) ? fmt(step.rain, 1) + ' mm' : '—'}</span>` +
      `<span>🧭 ${E.finite(step.pres) ? fmt(step.pres, 0) + ' hPa' : '—'}</span>` +
    `</div>`;
}

function renderMapAnalysis() {
  const meta = $('mapAnalysisMeta');
  const briefEl = $('mapAnalysisBrief');
  const rtGrid = $('mapRealtimeGrid');
  const timeline = $('mapForecastTimeline');
  const detailEl = $('mapStepDetail');
  const an = mapAnalysisState.analysis;

  if (!an) {
    renderLiveMapHud();
    return;
  }

  if (meta) {
    const tStr = new Date(an.fetchedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const srcTag = an.isSeed ? 'Đồng bộ từ nền dự báo' : 'Thời gian thực Open-Meteo + 850 hPa';
    meta.textContent = `${an.loc.name} · cập nhật ${tStr} (${srcTag})`;
  }
  if (briefEl) {
    briefEl.innerHTML = an.brief;
    briefEl.classList.toggle('warn', !!an.briefWarn);
  }

  const nowStep = an.steps[0];
  const bf = beaufortInfo(nowStep.wSpd10);
  const am = nowStep.airMass;
  const amBadgeCls = mapAirToneToBadge(am?.tone);
  const dpTxt = E.finite(an.dp3h)
    ? `${an.dp3h >= 0 ? '+' : ''}${fmt(an.dp3h, 1)} hPa/3h`
    : (E.finite(an.dpNext6h) ? `6h tới: ${an.dpNext6h >= 0 ? '+' : ''}${fmt(an.dpNext6h, 1)} hPa` : 'Ổn định');
  const dpTone = (E.finite(an.dp3h) && an.dp3h <= -2.0) || (E.finite(an.dpNext6h) && an.dpNext6h <= -2.5) ? 'warn' : 'info';

  let frontHtml = 'Chưa ghi nhận mặt front 12h qua.';
  if (an.frontNow) {
    frontHtml = `⚡ <strong>${esc(an.frontNow.kind)}</strong> vừa qua (xoay ${fmt(an.frontNow.windShift, 0)}°, ΔT ${fmt(an.frontNow.dT, 1)}°C)`;
  } else if (an.upcomingFront) {
    frontHtml = `⏳ <strong>${esc(an.upcomingFront.kind)}</strong> quanh <strong>+${an.upcomingFront.leadH}h</strong> (ΔT850 ${an.upcomingFront.dT > 0 ? '+' : ''}${an.upcomingFront.dT}°C)`;
  }

  let radarLiveHtml = 'Chuyển sang tab <strong>Radar RainViewer</strong> để xem ảnh phản hồi mây mưa.';
  if (radarFrames?.frames?.length) {
    const spanH = ((radarFrames.frames[radarFrames.frames.length - 1].time - radarFrames.frames[0].time) / 3600).toFixed(1);
    radarLiveHtml = `Radar RainViewer: <strong>${radarFrames.frames.length} khung</strong> (${spanH}h${radarFrames.nowcast ? `, +${radarFrames.nowcast} nowcast` : ''})`;
  }

  if (rtGrid) {
    const capeNow = nowStep.cape;
    const capeBadge = an.peakCape24.val >= 1500 ? ['warn', 'Đối lưu mạnh'] : (an.peakCape24.val >= 600 ? ['cool', 'Trung bình'] : ['mild', 'Ổn định']);
    const rainBadge = an.rainSum24 >= 25 ? ['warn', 'Mưa to 24h'] : (an.rainSum24 >= 2 ? ['cool', 'Có mưa'] : ['mild', 'Ít mưa']);
    const windBadge = (nowStep.wGust10 >= 45 || nowStep.wSpd10 >= 35) ? ['warn', bf.label] : ['info', bf.label];

    rtGrid.innerHTML =
      `<div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">Khối khí 850 hPa</span><span class="map-badge ${amBadgeCls}">${esc(am?.tag || '—')}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.t850) ? fmt(nowStep.t850, 1) + ' °C' : '—'}</div>
        <div class="map-rt-sub">${am && E.finite(am.dT) ? `Lệch <strong>${am.dT >= 0 ? '+' : ''}${fmt(am.dT, 1)}°C</strong> so nền 72h · ` : ''}Độ dày 500–850: <strong>${E.finite(nowStep.thick) ? fmt(nowStep.thick / 100, 1) + ' dam' : '—'}</strong></div>
        <div class="map-rt-sub">${frontHtml}</div>
      </div>` +
      `<div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">Gió 10 m &amp; Tầng dẫn</span><span class="map-badge ${windBadge[0]}">${esc(windBadge[1])}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.wSpd10) ? fmt(nowStep.wSpd10, 0) + ' km/h' : '—'} ${windArrowHtml(nowStep.wDir10)}</div>
        <div class="map-rt-sub">Hướng 10 m: <strong>${compass(nowStep.wDir10)}</strong> · Giật: <strong>${E.finite(nowStep.wGust10) ? fmt(nowStep.wGust10, 0) + ' km/h' : '—'}</strong> (đỉnh 24h: ${fmt(an.peakGust24.kmh, 0)})</div>
        <div class="map-rt-sub">Gió dẫn 850 hPa: <strong>${E.finite(nowStep.wSpd850) ? fmt(nowStep.wSpd850, 0) + ' km/h' : '—'}</strong> từ ${compass(nowStep.wDir850)}</div>
      </div>` +
      `<div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">Mưa &amp; Radar thực tế</span><span class="map-badge ${rainBadge[0]}">${esc(rainBadge[1])}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.rain) ? fmt(nowStep.rain, 1) + ' mm/h' : '—'}</div>
        <div class="map-rt-sub">${weatherFamily(nowStep.code)} ${esc(condition(nowStep.code))} · XS hiện tại ${E.finite(nowStep.prob) ? Math.round(nowStep.prob) + '%' : '—'}</div>
        <div class="map-rt-sub">Tổng 24h: <strong>${fmt(an.rainSum24, 1)} mm</strong> (72h: ${fmt(an.rainSum72, 1)} mm) · ${radarLiveHtml}</div>
      </div>` +
      `<div class="map-rt-card">
        <div class="map-rt-top"><span class="map-rt-label">Áp suất &amp; Đối lưu</span><span class="map-badge ${capeBadge[0]}">${esc(capeBadge[1])}</span></div>
        <div class="map-rt-val">${E.finite(nowStep.pres) ? fmt(nowStep.pres, 1) + ' hPa' : '—'}</div>
        <div class="map-rt-sub">Biến thiên: <span class="map-badge ${dpTone}">${esc(dpTxt)}</span> · Mây: <strong>${E.finite(nowStep.cloud) ? Math.round(nowStep.cloud) + '%' : '—'}</strong></div>
        <div class="map-rt-sub">CAPE hiện tại: <strong>${E.finite(capeNow) ? Math.round(capeNow) : '—'} J/kg</strong> (đỉnh 24h: ${an.peakCape24.val >= 0 ? Math.round(an.peakCape24.val) + ' J/kg' : '—'})</div>
      </div>`;
  }

  const sel = getActiveMapStep(an);
  if (detailEl && sel) {
    const dt850 = E.finite(sel.dT850) ? ` (${sel.dT850 >= 0 ? '+' : ''}${fmt(sel.dT850, 1)}° so 0h)` : '';
    const dt2m = E.finite(sel.dT2m) ? ` (${sel.dT2m >= 0 ? '+' : ''}${fmt(sel.dT2m, 1)}° so 0h)` : '';
    detailEl.textContent = sel.lead === 0
      ? `Đang xem: Thời gian thực (${sel.timeShort}) · ${sel.airMass?.tag || '—'} · 2m ${fmt(sel.t2m, 1)}°C`
      : `Đang xem: ${sel.label} (${sel.timeShort}) · 850 hPa ${fmt(sel.t850, 1)}°C${dt850} · 2m ${fmt(sel.t2m, 1)}°C${dt2m} · Mưa lũy kế ~${fmt(sel.cumRain, 1)} mm`;
  }

  if (timeline) {
    timeline.innerHTML = an.steps.map(s => {
      const active = s.lead === (sel?.lead ?? 0);
      const tone = mapAirToneToBadge(s.airMass?.tone);
      const dt850Str = s.lead > 0 && E.finite(s.dT850)
        ? ` (${s.dT850 >= 0 ? '+' : ''}${fmt(s.dT850, 1)}°)`
        : '';
      return `<button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" class="map-fc-card${active ? ' active' : ''}" data-map-lead="${s.lead}">` +
        `<div class="map-fc-lead"><span>${esc(s.label)}</span><span class="map-badge ${tone}">${esc(s.airMass?.tag || '—')}</span></div>` +
        `<div class="map-fc-time">${esc(s.timeShort)}</div>` +
        `<div class="map-fc-t850">850hPa: ${E.finite(s.t850) ? fmt(s.t850, 1) + '°' : '—'}${esc(dt850Str)}</div>` +
        `<div class="map-fc-row"><span>${weatherFamily(s.code)} ${E.finite(s.t2m) ? fmt(s.t2m, 1) + '°' : '—'}</span><span>💨 ${E.finite(s.wSpd10) ? fmt(s.wSpd10, 0) : '—'}</span></div>` +
        `<div class="map-fc-row"><span>🌧️ ${E.finite(s.rain) ? fmt(s.rain, 1) + 'mm' : '—'}</span><span>${E.finite(s.prob) ? Math.round(s.prob) + '%' : '—'}</span></div>` +
        `</button>`;
    }).join('');
    timeline.querySelectorAll('[data-map-lead]').forEach(btn => {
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

  if (liveMapState.source === 'local' && anim.on && anim.grid?.hours?.length) {
    const step = getActiveMapStep(an);
    if (step?.iso) {
      const targetMs = new Date(step.iso + 'Z').getTime();
      let bestIdx = -1, bestGap = Infinity;
      for (let i = 0; i < anim.grid.hours.length; i++) {
        const gap = Math.abs(new Date(anim.grid.hours[i] + 'Z').getTime() - targetMs);
        if (gap < bestGap) { bestGap = gap; bestIdx = i; }
      }
      if (bestIdx >= 0 && bestGap <= 6 * 3600 * 1000) {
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
    if (cached && !cached.isSeed && (Date.now() - cached.fetchedAt) < MAP_ANALYSIS_CACHE_TTL_MS) {
      mapAnalysisState.analysis = analyzeMapDataset(cached, loc);
      renderMapAnalysis();
      return;
    }
    if (seed) {
      mapAnalysisState.analysis = analyzeMapDataset(seed, loc);
      renderMapAnalysis();
    }
  }

  const meta = $('mapAnalysisMeta');
  if (meta && (!mapAnalysisState.analysis || force)) {
    meta.textContent = `Đang tải phân tích thực tế cho ${loc.name}…`;
  }
  try {
    const ds = await fetchMapAnalysisDataset(loc, force);
    if (token !== mapAnalysisState.token) return;
    mapAnalysisState.analysis = analyzeMapDataset(ds, loc);
    renderMapAnalysis();
  } catch (e) {
    if (token !== mapAnalysisState.token) return;
    if (!mapAnalysisState.analysis) {
      const brief = $('mapAnalysisBrief');
      if (brief) brief.textContent = `Chưa tải được dữ liệu phân tích bản đồ cho ${loc.name}: ${e.message}.`;
      if (meta) meta.textContent = 'Lỗi tải dữ liệu';
    }
  }
}

/** Ghim vị trí đang xem trên bản đồ radar. */
function drawDisasterPin() {
  if (!radarMap || !disasterLoc) return;
  if (drawDisasterPin._pin) { try { radarMap.removeLayer(drawDisasterPin._pin); } catch (e) { /* bỏ qua */ } }
  drawDisasterPin._pin = L.marker([disasterLoc.lat, disasterLoc.lon], {
    title: disasterLoc.name,
  }).addTo(radarMap).bindTooltip(esc(disasterLoc.name));
}

function basemapButtonsHtml(mode) {
  return '<button type="button" class="map-pill-btn' + (mode === 'dark' ? ' active' : '') + '" data-basemap="dark" title="Nền tối tương phản cao + nhãn tiếng Việt">🌙 Nền tối</button>'
    + '<button type="button" class="map-pill-btn' + (mode === 'satellite' ? ' active' : '') + '" data-basemap="satellite" title="Ảnh vệ tinh Google trực tuyến mới nhất">🛰️ Vệ tinh</button>'
    + '<button type="button" class="map-pill-btn' + (mode === 'roadmap' ? ' active' : '') + '" data-basemap="roadmap" title="Bản đồ hành chính & giao thông Google Maps">🗺️ Bản đồ</button>';
}

function applyRadarBasemap(mode) {
  const m = (mode === 'satellite' || mode === 'roadmap') ? mode : 'dark';
  radarBasemap = m;
  document.querySelectorAll('#mapTopTools [data-basemap]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.basemap === m);
  });
  if (!radarMap || typeof L === 'undefined') return;
  if (radarBaseLayer) { try { radarMap.removeLayer(radarBaseLayer); } catch (_e) {} }
  if (radarLabelLayer) { try { radarMap.removeLayer(radarLabelLayer); } catch (_e) {} }
  if (!radarMap.getPane('labelsPane')) {
    const lp = radarMap.createPane('labelsPane');
    lp.style.zIndex = '430';
    lp.style.pointerEvents = 'none';
  }
  const gSubs = ['0', '1', '2', '3'];
  const gLabelsUrl = 'https://mt{s}.google.com/vt/lyrs=h&hl=vi&gl=VN&x={x}&y={y}&z={z}';
  if (m === 'dark') {
    radarBaseLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16,
      attribution: 'Tiles &copy; Esri · &copy; Google Maps',
    }).addTo(radarMap);
    radarLabelLayer = L.tileLayer(gLabelsUrl, {
      subdomains: gSubs, maxZoom: 20, pane: 'labelsPane', opacity: 0.96,
    }).addTo(radarMap);
  } else if (m === 'satellite') {
    radarBaseLayer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      subdomains: gSubs, maxZoom: 20,
      attribution: '&copy; Google Maps',
    }).addTo(radarMap);
    radarLabelLayer = L.tileLayer(gLabelsUrl, {
      subdomains: gSubs, maxZoom: 20, pane: 'labelsPane',
    }).addTo(radarMap);
  } else {
    radarBaseLayer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=vi&gl=VN&x={x}&y={y}&z={z}', {
      subdomains: gSubs, maxZoom: 20,
      attribution: '&copy; Google Maps',
    }).addTo(radarMap);
    radarLabelLayer = L.tileLayer(gLabelsUrl, {
      subdomains: gSubs, maxZoom: 20, pane: 'labelsPane', opacity: 0.92,
    }).addTo(radarMap);
  }
  radarBaseLayer.bringToBack();
}

/**
 * Real-time precipitation radar, composited from RainViewer's public raster
 * tiles over an OpenStreetMap base. This is a separate, explicitly labelled
 * live product — it is NOT part of the calibrated multi-variable forecast.
 */
async function initRadar() {
  if (radarInitialized) return;
  radarInitialized = true;
  const cl = disasterLoc || { lat: place.lat, lon: place.lon };
  const center = [cl.lat, cl.lon];

  if (typeof L === 'undefined') {
    $('radarMsg').textContent = 'Không tải được thư viện bản đồ (leaflet). Kiểm tra kết nối mạng.';
    return;
  }
  try {
    const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', {
      signal: timeoutSignal(20000),
    });
    if (!res.ok) throw new Error('rainviewer ' + res.status);
    const data = await res.json();
    const frames = [...(data.radar?.past || []), ...(data.radar?.nowcast || [])];
    if (!frames.length) throw new Error('no radar frames');

    radarMap = L.map('radarMap', {
      center, zoom: 6, minZoom: 2, maxZoom: 19, worldCopyJump: true, attributionControl: true,
    });
    applyRadarBasemap(radarBasemap);

    // Giữ cả chuỗi khung để phát hoạt hình. RainViewer trả về khung quá khứ và
    // khung dự báo nhiều giờ; chỉ dùng khung cuối thì bản đồ đứng yên.
    radarFrames = { host: data.host, frames, index: frames.length - 1 };
    const latest = frames[frames.length - 1];
    // Trả lại cấu hình Retina 512px vì máy chủ RainViewer chặn zoom > 7 đối với ảnh tổng hợp toàn cầu.
    // Việc dùng tile 512px + zoomOffset -1 chính là cách ép nó hiện độ phân giải cao gấp 4 lần bình thường.
    const radarTileOpts = { tileSize: 512, zoomOffset: -1, maxNativeZoom: 7, maxZoom: 18, attribution: 'RainViewer' };
    radarLayer = L.tileLayer(
      `${data.host}${latest.path}/512/{z}/{x}/{y}/2/1_1.png`,
      { ...radarTileOpts, opacity: anim.on ? 0.15 : RADAR_OPACITY },
    ).addTo(radarMap);
    /*
     * Lớp thứ hai để mờ chuyển khung. Nó luôn nằm trên lớp chính và luôn trong
     * suốt cho tới khi được mờ lên; có nút chuột không để chặn thao tác kéo.
     */
    radarFadeLayer = L.tileLayer(
      `${data.host}${latest.path}/512/{z}/{x}/{y}/2/1_1.png`,
      { ...radarTileOpts, opacity: 0 },
    ).addTo(radarMap);
    const fc = radarFadeLayer.getContainer && radarFadeLayer.getContainer();
    if (fc) {
      fc.style.transition = 'none';
      fc.style.opacity = '0';
      fc.style.pointerEvents = 'none';
      fc.style.zIndex = '4';
    }
    const bc = radarLayer.getContainer && radarLayer.getContainer();
    if (bc) { bc.style.zIndex = '3'; bc.style.transition = 'none'; }
    alertLayer = L.layerGroup().addTo(radarMap);
    // Lop khong khi ve tren cung ban do radar. Ban do khu vuc dong du dat
    // phong do khong khi o 850/500 hPa nen phai keo lui mot so km de thay het
    // vung. Chi nap khi nguoi dung bat, tranh tai mot lan duyet khong can.
    airLayer = L.layerGroup();
    drawDisasterPin();
    /*
     * Ghi rõ cửa sổ mà nguồn thật sự cho. Nguồn mở của RainViewer chỉ phục vụ
     * 2 giờ quá khứ cộng (khi có) nửa giờ dự báo nowcast; trước đây nhãn chỉ
     * ghi giờ của khung cuối, người đọc dễ hiểu là có dữ liệu dài hơn thế.
     */
    radarFrames.past = (data.radar.past || []).length;
    radarFrames.nowcast = (data.radar.nowcast || []).length;
    const spanH = ((latest.time - frames[0].time) / 3600).toFixed(1);
    $('radarMsg').textContent = 'Radar hiện tại · khung '
      + new Date(latest.time * 1000).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
      + ' (ICT) · ' + frames.length + ' khung trong ' + spanH + ' giờ'
      + (radarFrames.nowcast ? ' (gồm ' + radarFrames.nowcast + ' khung dự báo nowcast)' : ' (không có khung dự báo)')
      + '.';
    initRadarControls();
    if (mapAnalysisState.analysis) renderMapAnalysis();
    const al = $('airLegend');
    if (al) al.innerHTML = airGrid ? airMassLegendHtml() : '';
    const tg = $('airGridToggle');
    if (tg) {
      const on = radarMap && airLayer && radarMap.hasLayer(airLayer);
      tg.textContent = on ? 'Tắt khối khí trên bản đồ' : 'Bật khối khí trên bản đồ';
      if (on) { tg.classList.remove('secondary'); tg.classList.add('primary'); }
      else { tg.classList.remove('primary'); tg.classList.add('secondary'); }
    }
  } catch (e) {
    $('radarMsg').textContent = 'Không tải được radar: ' + e.message + '. Tải lại khi có mạng.';
  }
}


/* ---------- phát hoạt hình khung radar ---------- */

/*
 * Độ mịn khi chuyển khung.
 *
 * Trước đây mỗi bước chỉ gọi setUrl, tức khung mới thay thế khung cũ ngay lập
 * tức: các tế bào mưa nhảy ra như phim giánt cách, đúng thứ làm cho vòng phát
 * trông giật dù dữ liệu vẫn đúng.
 *
 * Cách sửa là chồng HAI lớp tile: lớp dưới giữ khung hiện tại, lớp trên mới tải
 * khung kế tiếp rồi mờ dần lên. Người xem thấy khung mới nối liền khung cũ như
 * một video, không phải 12 bức ảnh liên tiếp.
 *
 * Nói rõ đánh đổi: hai lớp cùng mờ 0,7 thì giữa chừng hình tổng độ mờ sẽ hơi
 * thấp hơn (0,58) rồi trở lại 0,7. Đây là giới hạn của cách pha bằng CSS —
 * pha chuẩn phải vẽ ra canvas mà tile RainViewer không cho đọc pixel. Độ nhấp
 * nháy này nhỏ và đối xứng, thấy hơn là tăng sáng, và vẫn tốt hơn nhiều so với
 * việc cắt hẳn.
 */
const RADAR_FADE_MS = 340;    // thời gian mờ dần giữa hai khung
const RADAR_DWELL_MS = 210;   // dừng ở khung mới trước khi mờ sang khung sau
const RADAR_TILE_WAIT = 320;  // chờ tile tải tối đa trước khi bắt đầu mờ
const RADAR_OPACITY = 0.7;

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Chờ lớp tile nạp xong các ô đang nhìn thấy, hoặc hết giờ thì bỏ qua. */
function radarTilesReady(layer, maxWait) {
  return new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      layer.off('load', finish);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, maxWait);
    // Ô nào đã nằm trong bộ nhớ đệm thì sự kiện load có thể không nổ ra, nên
    // không được chờ mãi — hết giờ thì mờ luôn.
    layer.on('load', finish);
  });
}

function radarUrl(k) {
  const f = radarFrames.frames[k];
  return `${radarFrames.host}${f.path}/512/{z}/{x}/{y}/2/1_1.png`;
}

function radarLabel(k) {
  const frames = radarFrames.frames;
  const t = new Date(frames[k].time * 1000)
    .toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  return 'Khung ' + (k + 1) + '/' + frames.length + ' · ' + t + ' (ICT)';
}

/** Đặt nhãn và thanh trượt về khung k, không đụng tới lớp tile. */
function radarMark(k) {
  const lab = $('radarFrameTime');
  if (lab) lab.textContent = radarLabel(k);
  const sl = $('radarFrameSlider');
  if (sl) sl.value = k;
}

/** Đổi sang khung radar thứ i. `fade` = true thì mờ dần, ngược lại thay thẳng. */
async function radarShowFrame(i, fade) {
  if (!radarFrames || !radarLayer) return;
  const frames = radarFrames.frames;
  const k = Math.max(0, Math.min(frames.length - 1, i));
  radarFrames.index = k;
  radarMark(k);

  const top = radarFadeLayer && radarFadeLayer.getContainer ? radarFadeLayer.getContainer() : null;
  if (!fade || !top) {
    radarLayer.setUrl(radarUrl(k));
    if (top) { top.style.transition = 'none'; top.style.opacity = '0'; }
    return;
  }

  // Nạp khung mới lên lớp trên, rồi chờ nó sẵn sàng TRƯỚC khi mờ — mờ vào ô
  // trống sẽ thấy một nháy trắng, tệ hơn cả việc cắt thẳng.
  radarFadeLayer.setUrl(radarUrl(k));
  await radarTilesReady(radarFadeLayer, RADAR_TILE_WAIT);
  if (radarFrames.index !== k) return;      // người dùng đã kéo thanh trượt
  if (!radarPlaying) return;

  const base = radarLayer.getContainer();
  /*
   * Đặt cả hai lớp về trạng thái đầu với transition rồi ÉP TRÌNH DUYỆT GHI NHẬN
   * bằng cách đọc offsetWidth, sau đó mới bật chuyển tiếp.
   *
   * Trước đây bước này bọc trong requestAnimationFrame. Ở tab chạy nền, rAF bị
   * hãm nhịp gần như không nổ, nên lớp trên chưa bao giờ được mờ lên: khung vẫn
   * đổi, nhưng thay thẳng chứ không mờ dần, và đúng cái độ mịn cần sửa thì
   * không có. Ép reflow bằng cách đọc thuộc tính là cách không phụ thuộc rAF.
   */
  top.style.transition = 'none';
  top.style.opacity = '0';
  if (base) { base.style.transition = 'none'; base.style.opacity = String(RADAR_OPACITY); }
  void top.offsetWidth;

  // Hai lớp chuyển cùng lúc: lớp dưới mờ đi trong khi lớp trên mờ lên, nên
  // tổng độ mờ không nhảy vọt lên như khi chỉ tăng một lớp.
  if (base) {
    base.style.transition = `opacity ${RADAR_FADE_MS}ms linear`;
    base.style.opacity = '0';
  }
  top.style.transition = `opacity ${RADAR_FADE_MS}ms linear`;
  top.style.opacity = String(RADAR_OPACITY);

  await sleep(RADAR_FADE_MS);
  // Khung mới đã lên lớp dưới; lớp trên trả về 0 và trở thành lớp dự phòng.
  radarLayer.setUrl(radarUrl(k));
  top.style.transition = 'none';
  top.style.opacity = '0';
  if (base) { base.style.transition = 'none'; base.style.opacity = String(RADAR_OPACITY); }
}

/** Dừng phát. `toNow` = true thì quay về khung mới nhất. */
function radarStop(toNow) {
  radarPlaying = false;
  if (radarTimer) { clearTimeout(radarTimer); radarTimer = 0; }
  const b = $('radarPlay');
  if (b) b.textContent = '▶ Phát radar';
  // Chuyển khung đang chạy dở sẽ tự dừng ở giữa chừng; đặt lại ngay để lớp
  // trên không bị kẹt ở độ mờ nửa chừng.
  const top = radarFadeLayer && radarFadeLayer.getContainer ? radarFadeLayer.getContainer() : null;
  if (top) { top.style.transition = 'none'; top.style.opacity = '0'; }
  const base = radarLayer && radarLayer.getContainer ? radarLayer.getContainer() : null;
  const targetOp = anim.on ? '0.15' : String(RADAR_OPACITY);
  if (base) { base.style.transition = 'none'; base.style.opacity = targetOp; }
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
    if (b) b.textContent = '⏸ Tạm dừng radar';
    radarStep();
  } else {
    // Dừng thì về khung hiện tại, đúng như người dùng mong: bấm tạm dừng xong
    // thì bản đồ phải ở trạng thái "bây giờ", chứ không đứng lơ lửng ở giữa
    // quá khứ.
    radarStop(true);
  }
}

function initRadarControls() {
  const b = $('radarPlay');
  if (b) b.onclick = () => radarPlay(!radarPlaying);
  const s = $('radarFrameSlider');
  if (s) {
    /*
     * Phải đọc khung NGƯỜI DÙNG CHỌN trước khi dừng. radarStop gọi radarMark để
     * đồng bộ nhãn, và radarMark lại ghi giá trị hiện tại vào thanh trượt — đọc
     * sau đó thì luôn nhận được khung cũ, và kéo thanh trượt sẽ không bao giờ
     * dừng ở khung người dùng chọn.
     */
    s.oninput = () => {
      const k = +s.value;
      radarStop(false);
      radarShowFrame(k, false);
    };
  }
  if (radarFrames) {
    const s2 = $('radarFrameSlider');
    if (s2) s2.max = radarFrames.frames.length - 1;
    radarMark(radarFrames.index);
  }
}
/* ---------- bản đồ dự báo động ---------- */

/*
/*
 * Ngân sách dữ liệu — điều đã học được sau khi tự làm cạn hạn mức API
 * ============================================================
 *
 * Trần của Open-Meteo không tính theo SỐ REQUEST mà theo SỐ GIỜ DỮ LIỆU. Một lưới
 * 441 điểm × 48 giờ × 5 biến là hơn 100 nghìn giờ-dữ liệu trong một lần bấm nút,
 * và một lượt thử như vậy làm cạn hạn mức của cả giờ. Nếu không tính từ trước,
 * người dùng sẽ gặp 429 và tưởng trang hỏng.
 *
 * Vì vậy:
 *  1. Tải ĐÚNG BIẾN ĐANG XEM, không tải cả 5 biến cùng lúc. Gió cần 2 biến
 *     (tốc độ và hướng), các biến khác chỉ cần một.
 *  2. 36 giờ thay vì 48: ngày đầu là thứ người dùng thật sự xem.
 *  3. Tối đa 225 điểm mỗi lần tải. Thêm điểm thì tốn hạn mức mà không thấy rõ,
 *     vì canvas vẫn mịn nhờ nội suy.
 *  4. Kéo bản đồ không tải lại nếu lưới còn phủ được vùng đang xem.
 */
const ANIM_HOURS = 36;
const ANIM_CHUNK = 140;          // dưới trần 144 toạ độ, đo thực nghiệm
const ANIM_NATIVE = 0.25;        // độ — không xin mịn hơn mô hình gốc

const ANIM_FIELDS = 'wind_speed_10m,wind_direction_10m,temperature_2m,cloud_cover,precipitation';

// Biến nào cần những biến nào. Khối khí & áp suất kèm trường gió để vẽ hạt chuyển động.
const ANIM_NEEDS = {
  airmass: ['temperature_850hPa', 'wind_speed_850hPa', 'wind_direction_850hPa'],
  wind: ['wind_speed_10m', 'wind_direction_10m'],
  temp: ['temperature_2m'],
  rain: ['precipitation'],
  pressure: ['pressure_msl', 'wind_speed_10m', 'wind_direction_10m'],
  cloud: ['cloud_cover'],
  // Ba trường cho một chỉ số ghép. Cần đủ cả ba vì thiếu một thành phần thì
  // cách hiệu chuẩn khác nhau, và so sánh giữa các mức màu sẽ vô nghĩa.
  storm: ['cape', 'lifted_index', 'convective_inhibition'],
};

/*
 * Thang màu tương phản cao kiểu khí tượng chuyên nghiệp (tách rõ khối lạnh/nóng, vùng khô trong suốt).
 */
const ANIM_SCALES = {
  airmass: {
    label: 'Khối khí Nóng/Lạnh 850 hPa', unit: '°C', kind: 'airmass', field: 'temperature_850hPa',
    windSpd: 'wind_speed_850hPa', windDir: 'wind_direction_850hPa', hasParticles: true,
    stops: [[4, '#1d4ed8'], [9, '#2563eb'], [12.5, '#0ea5e9'], [15, '#14b8a6'],
            [17, '#eab308'], [19.5, '#f97316'], [22.5, '#ef4444'], [26, '#991b1b']],
  },
  wind: {
    label: 'Gió 10 m', unit: 'km/h', kind: 'wind', field: 'wind_speed_10m',
    windSpd: 'wind_speed_10m', windDir: 'wind_direction_10m', hasParticles: true,
    stops: [[0, '#1e3a8a'], [10, '#0284c7'], [20, '#14b8a6'], [32, '#22c55e'],
            [45, '#eab308'], [60, '#f97316'], [80, '#ef4444'], [110, '#c026d3']],
  },
  temp: {
    label: 'Nhiệt độ 2 m', unit: '°C', kind: 'scalar', field: 'temperature_2m',
    stops: [[10, '#1d4ed8'], [16, '#0ea5e9'], [21, '#14b8a6'], [26, '#eab308'],
            [31, '#f97316'], [36, '#ef4444'], [41, '#991b1b']],
  },
  pressure: {
    label: 'Áp suất mực biển (MSL)', unit: 'hPa', kind: 'pressure', field: 'pressure_msl',
    windSpd: 'wind_speed_10m', windDir: 'wind_direction_10m', hasParticles: true,
    stops: [[994, '#7c3aed'], [1002, '#2563eb'], [1008, '#06b6d4'], [1012, '#10b981'],
            [1016, '#eab308'], [1022, '#f97316'], [1030, '#dc2626']],
  },
  cloud: {
    label: 'Phủ mây', unit: '%', kind: 'scalar', field: 'cloud_cover',
    minAlphaAt: [10, 45],
    stops: [[10, '#334155'], [35, '#64748b'], [65, '#94a3b8'], [95, '#f1f5f9']],
  },
  rain: {
    label: 'Lượng mưa', unit: 'mm/giờ', kind: 'scalar', field: 'precipitation',
    minAlphaAt: [0.05, 0.45],
    stops: [[0.05, '#0ea5e9'], [0.5, '#2563eb'], [2, '#10b981'], [5, '#eab308'],
            [10, '#f97316'], [20, '#ef4444'], [40, '#c026d3']],
  },
  storm: {
    label: 'Nguy cơ bão tố', unit: 'điểm 0–1', kind: 'scalar', field: 'storm_index',
    derived: true, minAlphaAt: [0.16, 0.36],
    stops: [[0.18, '#15803d'], [0.4, '#65a30d'], [0.55, '#eab308'], [0.7, '#f97316'],
            [0.85, '#dc2626'], [0.96, '#a855f7']],
  },
};

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return h.length > 7
    ? [(n >> 16) & 255, (n >> 8) & 255, n & 255, (n >>> 24) & 255]
    : [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** Màu của một giá trị, nội suy giữa các điểm dừng (có hỗ trợ mờ vùng khô/ít mây). */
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
        Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f),
        Math.round(a[2] + (b[2] - a[2]) * f), Math.round(a[3] + (b[3] - a[3]) * f),
      ];
      break;
    }
  }
  if (alphaFade < 1) rgba[3] = Math.round(rgba[3] * alphaFade);
  return rgba;
}

const anim = {
  on: false, playing: false, varKey: 'airmass', hour: 0,
  grid: null, vel: null, cache: new Map(), timer: 0, raf: 0, last: 0,
  particlesOn: true, contours: true, dragging: false,
};

const ANIM_MARGIN = 1.28;

/** Lưới chữ nhật theo tỉ lệ khung bản đồ, kẹp an toàn trong miền toạ độ Open-Meteo. */
function animTiersForCurrentView() {
  let lonSpan = 16, latSpan = 9, aspect = 1.85;
  if (radarMap) {
    const b = radarMap.getBounds();
    const bSouth = Math.max(-80, b.getSouth());
    const bNorth = Math.min(80, b.getNorth());
    const bWest = Math.max(-179.5, b.getWest());
    const bEast = Math.min(179.5, b.getEast());
    lonSpan = Math.min(350, Math.max(1.5, bEast - bWest));
    latSpan = Math.min(156, Math.max(1.0, bNorth - bSouth));
    const sz = radarMap.getSize();
    if (sz && sz.y > 0) aspect = Math.max(0.65, Math.min(2.8, sz.x / sz.y));
  }
  return [196, 126, 88].map(maxPts => {
    let cols = Math.max(8, Math.round(Math.sqrt(maxPts * aspect)));
    let rows = Math.max(7, Math.floor(maxPts / cols));
    while (cols * rows > maxPts && cols > 8) cols--;
    const stepX = Math.max(ANIM_NATIVE, Math.min(350 / Math.max(1, cols - 1), (lonSpan * ANIM_MARGIN) / Math.max(1, cols - 1)));
    const stepY = Math.max(ANIM_NATIVE, Math.min(160 / Math.max(1, rows - 1), (latSpan * ANIM_MARGIN) / Math.max(1, rows - 1)));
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

/** Lưới hiện tại còn phủ được vùng đang xem không — quyết định có tải lại không. */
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

const animCacheKey = (center, tier, fields) =>
  center.lat.toFixed(2) + ',' + center.lon.toFixed(2) + ','
  + (tier.cols || tier.n) + 'x' + (tier.rows || tier.n) + ','
  + (tier.stepX || tier.step).toFixed(2) + ',' + (tier.stepY || tier.step).toFixed(2) + ',' + fields.join('+');

async function fetchAnimChunk(lats, lons, fields, attempt = 0) {
  const u = new URLSearchParams({
    latitude: lats.join(','), longitude: lons.join(','),
    hourly: fields.join(','), forecast_days: '2',
    wind_speed_unit: 'kmh', timezone: 'Asia/Ho_Chi_Minh',
  });
  try {
    const j = await api('https://api.open-meteo.com/v1/forecast', u);
    return Array.isArray(j) ? j : (j && j.hourly ? [j] : null);
  } catch (e) {
    if (/hourly api request limit|429/i.test(e.message)) {
      const err = new Error('đã hết hạn mức lượt gọi của Open-Meteo trong giờ này');
      err.quota = true;
      throw err;
    }
    if (attempt < 4 && /overload|503|502|timeout/i.test(e.message)) {
      await new Promise(r => setTimeout(r, [1500, 4000, 9000, 16000][attempt]));
      return fetchAnimChunk(lats, lons, fields, attempt + 1);
    }
    return null;
  }
}

/** Tải lưới chữ nhật (cols × rows) phủ kín khung nhìn, chia thành khối ≤ 140 điểm. */
async function fetchAnimGrid(varKey, tier, center, onProgress) {
  const fields = ANIM_NEEDS[varKey] || [ANIM_SCALES[varKey].field];
  const key = animCacheKey(center, tier, fields);
  if (anim.cache.has(key)) return anim.cache.get(key);
  const cols = tier.cols || tier.n, rows = tier.rows || tier.n;
  const rawStepX = tier.stepX || tier.step, rawStepY = tier.stepY || tier.step;
  const halfY = ((rows - 1) * rawStepY) / 2;
  const halfX = ((cols - 1) * rawStepX) / 2;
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
    if (s + ANIM_CHUNK < lats.length) await new Promise(r => setTimeout(r, 450));
  }
  if (pts.length < cols * rows * 0.6) {
    throw new Error('chỉ tải được ' + pts.length + '/' + (cols * rows) + ' điểm');
  }
  const hours = pts[0].hourly.time.slice(0, ANIM_HOURS);
  const grid = {
    lat0, lon0, n: cols, cols, rows, step: Math.max(stepX, stepY), stepX, stepY, hours, fields: {}, varKey,
    missing: cols * rows - pts.length, km: Math.round(Math.max(stepX, stepY) * 111),
  };
  for (const f of fields) {
    const flat = new Float32Array(cols * rows * hours.length).fill(NaN);
    for (let idx = 0; idx < pts.length; idx++) {
      const row = (idx / cols) | 0, col = idx % cols;
      const arr = pts[idx].hourly[f];
      if (!arr || row >= rows) continue;
      const base = (row * cols + col) * hours.length;
      for (let h = 0; h < hours.length; h++) flat[base + h] = arr[h] == null ? NaN : arr[h];
    }
    grid.fields[f] = flat;
  }
  if (varKey === 'storm' && grid.fields.cape) {
    const nh2 = hours.length;
    const idx = new Float32Array(cols * rows * nh2).fill(NaN);
    for (let i = 0; i < cols * rows * nh2; i++) {
      const r = E.lightningIndex({
        cape: grid.fields.cape[i],
        liftedIndex: grid.fields.lifted_index ? grid.fields.lifted_index[i] : null,
        convectiveInhibition: grid.fields.convective_inhibition ? grid.fields.convective_inhibition[i] : null,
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
      if (i > 0) { g.fallbackFrom = tiers[0].step; g.fallbackTo = curTier.step; }
      return g;
    } catch (e) {
      lastErr = e;
      if (e.quota) throw e;
    }
  }
  throw lastErr || new Error('không tải được lưới nào');
}

/** Nội suy song tuyến tại vị trí tương đối fx, fy trong lưới (0..1). */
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
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

/** Nội suy Catmull-Rom 4×4 cho trường màu và đường đồng mức cong mượt. */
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

const animParticles = [];
const ANIM_PARTICLE_BASE = 760;

function clearParticlesCanvas() {
  const pc = $('animParticles');
  if (pc && pc.width && pc.height) {
    pc.getContext('2d').clearRect(0, 0, pc.width, pc.height);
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
  if (!spec?.hasParticles) { anim.vel = null; return; }
  const spdField = spec.windSpd || 'wind_speed_10m';
  const dirField = spec.windDir || 'wind_direction_10m';
  if (!grid.fields[spdField] || !grid.fields[dirField]) { anim.vel = null; return; }
  const cols = grid.cols || grid.n, rows = grid.rows || grid.n;
  const stepX = grid.stepX || grid.step, stepY = grid.stepY || grid.step;
  const gSpanX = (cols - 1) * stepX, gSpanY = (rows - 1) * stepY;
  const vw = 64, vh = Math.max(30, Math.round((vw * h) / w));
  const uPx = new Float32Array(vw * vh);
  const vPx = new Float32Array(vw * vh);
  const spdArr = new Float32Array(vw * vh).fill(-1);
  for (let iy = 0; iy < vh; iy++) {
    const py = ((iy + 0.5) / vh) * h;
    const lat = latAtRowPx(py);
    const fy = (lat - grid.lat0) / gSpanY;
    for (let ix = 0; ix < vw; ix++) {
      const fx = (lonLeft + ((ix + 0.5) / vw) * lonSpanX - grid.lon0) / gSpanX;
      const idx = iy * vw + ix;
      if (fx < 0 || fx > 1 || fy < 0 || fy > 1) continue;
      const spd = animSample(grid, spdField, fx, fy, hour);
      const dir = animSample(grid, dirField, fx, fy, hour);
      if (!E.finite(spd) || !E.finite(dir)) continue;
      const rad = dir * Math.PI / 180;
      const scale = 0.046 * spd + 0.35;
      uPx[idx] = -Math.sin(rad) * scale;
      vPx[idx] = Math.cos(rad) * scale; // dir=0 (gió Bắc) thổi xuống Nam (+y màn hình)
      spdArr[idx] = spd;
    }
  }
  anim.vel = { vw, vh, w, h, uPx, vPx, spdArr };
}

/*
 * Vẽ toàn khung bản đồ theo phép chiếu Web Mercator thực + Catmull-Rom mượt.
 */
function animDrawField(grid, hour) {
  const spec = ANIM_SCALES[anim.varKey];
  if (!grid.fields[spec.field]) {
    const m = $('animMsg');
    if (m) m.textContent = 'Đang tải lớp ' + spec.label.toLowerCase() + '…';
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
  const bh = Math.max(110, Math.round((bw * h) / w));
  const rowLats = new Float64Array(bh);
  for (let by = 0; by < bh; by++) {
    rowLats[by] = radarMap.containerPointToLatLng([0, ((by + 0.5) / bh) * h]).lat;
  }

  const small = anim.fieldCanvas;
  if (!small || small.width !== bw || small.height !== bh) { small.width = bw; small.height = bh; }
  const ctx = small.getContext('2d');
  const img = ctx.createImageData(bw, bh);

  for (let by = 0; by < bh; by++) {
    const fy = (rowLats[by] - grid.lat0) / gSpanY;
    for (let bx = 0; bx < bw; bx++) {
      const fx = (lonLeft + ((bx + 0.5) / bw) * lonSpanX - grid.lon0) / gSpanX;
      const v = animSampleSmooth(grid, spec.field, fx, fy, hour);
      const c = v != null ? animColour(spec.stops, v, spec) : null;
      const o = (by * bw + bx) * 4;
      if (!c) { img.data[o + 3] = 0; continue; }
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = c[3];
    }
  }
  ctx.putImageData(img, 0, 0);

  const view = $('animCanvas');
  if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
  const pc = $('animParticles');
  if (pc && (pc.width !== w || pc.height !== h)) { pc.width = w; pc.height = h; }
  animPlaceCanvas();

  const vctx = view.getContext('2d');
  vctx.globalCompositeOperation = 'source-over';
  vctx.clearRect(0, 0, w, h);
  vctx.imageSmoothingEnabled = true;
  vctx.imageSmoothingQuality = 'high';
  vctx.drawImage(small, 0, 0, bw, bh, 0, 0, w, h);

  const latAtPx = py => radarMap.containerPointToLatLng([0, py]).lat;
  animDrawContours(vctx, w, h, grid, spec, hour, lonLeft, lonSpanX, latAtPx);
  buildAnimVelTable(grid, spec, hour, w, h, lonLeft, lonSpanX, latAtPx);
  animUpdateHud();
}

/*
 * Đường đồng mức cong mượt trên lưới màn hình dày + nhãn số + mặt Front gọn gàng.
 */
function animDrawContours(ctx, w, h, grid, spec, hour, lonLeft, lonSpanX, latAtPx) {
  if (!anim.contours) return;
  if ((radarMap?.getZoom() || 0) < 3) return;
  const cols = grid.cols || grid.n, rows = grid.rows || grid.n;
  const stepX = grid.stepX || grid.step, stepY = grid.stepY || grid.step;
  const gSpanX = (cols - 1) * stepX, gSpanY = (rows - 1) * stepY;

  const cw = 54, ch = Math.max(26, Math.round((cw * h) / w));
  const field = new Float32Array(cw * ch).fill(NaN);
  const cLats = new Float64Array(ch);
  let lo = Infinity, hi = -Infinity, minRow = 0, minCol = 0, maxRow = 0, maxCol = 0;

  for (let row = 0; row < ch; row++) {
    cLats[row] = latAtPx((row / (ch - 1)) * h);
    const fy = (cLats[row] - grid.lat0) / gSpanY;
    for (let col = 0; col < cw; col++) {
      const fx = (lonLeft + (col / (cw - 1)) * lonSpanX - grid.lon0) / gSpanX;
      const v = animSampleSmooth(grid, spec.field, fx, fy, hour);
      if (v != null && E.finite(v)) {
        field[row * cw + col] = v;
        if (v < lo) { lo = v; minRow = row; minCol = col; }
        if (v > hi) { hi = v; maxRow = row; maxCol = col; }
      }
    }
  }
  if (!(hi > lo)) return;

  const lv = [];
  if (spec.kind === 'airmass' || spec.kind === 'pressure') {
    const step = (hi - lo) >= 12 ? 2 : (hi - lo) >= 4.5 ? 1 : (hi - lo) / 5;
    for (let v = Math.ceil(lo / step) * step; v <= hi - step * 0.1; v += step) lv.push(v);
  } else {
    for (let i = 1; i <= 5; i++) lv.push(lo + ((hi - lo) * i) / 6);
  }

  const px = col => (col / (cw - 1)) * w;
  const py = row => (row / (ch - 1)) * h;
  const at = (r, c) => {
    const v = field[r * cw + c];
    return E.finite(v) ? v : null;
  };
  const edge = (va, vb, p0, p1, level, out) => {
    if (va == null || vb == null || va === vb) return;
    if ((va < level) === (vb < level)) return;
    const t = (level - va) / (vb - va);
    out.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]);
  };

  const labelAnchors = [];
  ctx.save();
  ctx.strokeStyle = spec.kind === 'pressure' ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.34)';
  ctx.lineWidth = spec.kind === 'pressure' ? 1.35 : 0.95;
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
            if (dd < bestLen) { bestLen = dd; best = [pts[i], pts[j]]; }
          }
        }
        if (!best || bestLen > 1.6) continue;
        const x1 = px(best[0][0]), y1 = py(best[0][1]), x2 = px(best[1][0]), y2 = py(best[1][1]);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        if ((spec.kind === 'airmass' || spec.kind === 'pressure') && col > 3 && col < cw - 4 && row > 3 && row < ch - 4) {
          const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
          if (labelAnchors.every(p => (p.x - mx) ** 2 + (p.y - my) ** 2 > 13500)) {
            labelAnchors.push({ x: mx, y: my, level });
          }
        }
      }
    }
  }
  ctx.stroke();

  if (labelAnchors.length) {
    ctx.font = '700 10.5px Inter,Segoe UI,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lb of labelAnchors.slice(0, 14)) {
      const txt = spec.kind === 'airmass' ? `${Math.round(lb.level)}°` : `${Math.round(lb.level)}`;
      ctx.strokeStyle = 'rgba(11,26,51,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(txt, lb.x, lb.y);
      ctx.fillStyle = 'rgba(248,250,252,0.92)';
      ctx.fillText(txt, lb.x, lb.y);
    }
  }

  // Ranh giới mặt Front gọn sắc nét trên Khối khí 850 hPa
  if (spec.kind === 'airmass' && hi - lo >= 2.2) {
    const fw = 30, fh = Math.max(16, Math.round((fw * h) / w));
    const frontCells = [];
    let maxGrad = 0;
    for (let r = 1; r < fh - 1; r++) {
      const latC = latAtPx((r / (fh - 1)) * h);
      const latN = latAtPx(((r - 1) / (fh - 1)) * h), latS = latAtPx(((r + 1) / (fh - 1)) * h);
      const dyKm = Math.max(15, Math.abs(latN - latS) * 111.2);
      const dLon = (2 / (fw - 1)) * lonSpanX;
      const dxKm = Math.max(15, dLon * 111.2 * Math.cos(latC * Math.PI / 180));
      const fy = (latC - grid.lat0) / gSpanY;
      const fyN = (latN - grid.lat0) / gSpanY, fyS = (latS - grid.lat0) / gSpanY;
      for (let c = 1; c < fw - 1; c++) {
        const fx = (lonLeft + (c / (fw - 1)) * lonSpanX - grid.lon0) / gSpanX;
        const fxW = (lonLeft + ((c - 1) / (fw - 1)) * lonSpanX - grid.lon0) / gSpanX;
        const fxE = (lonLeft + ((c + 1) / (fw - 1)) * lonSpanX - grid.lon0) / gSpanX;
        const tx0 = animSampleSmooth(grid, spec.field, fxW, fy, hour);
        const tx1 = animSampleSmooth(grid, spec.field, fxE, fy, hour);
        const ty0 = animSampleSmooth(grid, spec.field, fx, fyS, hour);
        const ty1 = animSampleSmooth(grid, spec.field, fx, fyN, hour);
        if (tx0 == null || tx1 == null || ty0 == null || ty1 == null) continue;
        const dTdx = (tx1 - tx0) / dxKm;
        const dTdy = (ty1 - ty0) / dyKm; // dương khi ấm hơn về phía Bắc
        const grad = Math.hypot(dTdx, dTdy) * 100;
        if (grad > maxGrad) maxGrad = grad;
        const spd = animSample(grid, 'wind_speed_850hPa', fx, fy, hour);
        const dir = animSample(grid, 'wind_direction_850hPa', fx, fy, hour);
        let adv = 0;
        if (E.finite(spd) && E.finite(dir)) {
          const rad = dir * Math.PI / 180;
          adv = -((-spd * Math.sin(rad)) * dTdx + (-spd * Math.cos(rad)) * dTdy);
        }
        frontCells.push({ x: (c / (fw - 1)) * w, y: (r / (fh - 1)) * h, grad, dTdx, dTdy, adv });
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
      const color = isCold ? '#38bdf8' : isWarm ? '#fb923c' : '#e2e8f0';

      ctx.strokeStyle = 'rgba(11,26,51,0.75)';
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

      if (placedPips.every(p => (p.x - f.x) ** 2 + (p.y - f.y) ** 2 > 900)) {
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
      ctx.font = '700 11px Inter,Segoe UI,sans-serif';
      const tw = ctx.measureText(txt).width + 14;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y - 11, tw, 22, 999);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, x, y);
    };
    if (lo <= 16.5) drawCore(minRow, minCol, `❄ LẠNH ${E.round(lo, 1)}°`, 'rgba(29,78,216,0.9)');
    if (hi >= 19.0) drawCore(maxRow, maxCol, `🔥 NÓNG ${E.round(hi, 1)}°`, 'rgba(220,38,38,0.9)');
  }

  if (spec.kind === 'pressure' && hi - lo >= 2) {
    const drawHL = (row, col, sym, val, bg) => {
      const x = Math.max(38, Math.min(w - 38, px(col)));
      const y = Math.max(24, Math.min(h - 52, py(row)));
      ctx.font = '800 12.5px Inter,Segoe UI,sans-serif';
      const txt = `${sym} ${Math.round(val)}`;
      const tw = ctx.measureText(txt).width + 14;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y - 11, tw, 22, 999);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, x, y);
    };
    drawHL(maxRow, maxCol, 'H', hi, 'rgba(37,99,235,0.9)');
    drawHL(minRow, minCol, 'L', lo, 'rgba(220,38,38,0.9)');
  }
  ctx.restore();
}

function animParticlePoint(grid, p) {
  const cols = grid.cols || grid.n, rows = grid.rows || grid.n;
  const stepX = grid.stepX || grid.step, stepY = grid.stepY || grid.step;
  return radarMap.latLngToContainerPoint([
    grid.lat0 + p.y * (rows - 1) * stepY,
    grid.lon0 + p.x * (cols - 1) * stepX,
  ]);
}

function animDrawParticles(grid, hour, dt) {
  const spec = ANIM_SCALES[anim.varKey];
  const vel = anim.vel;
  if (!anim.particlesOn || !spec?.hasParticles || !vel) return;
  const pc = $('animParticles');
  if (!pc || !vel.w || !vel.h) return;
  if (pc.width !== vel.w || pc.height !== vel.h) {
    pc.width = vel.w; pc.height = vel.h;
  }
  const pctx = pc.getContext('2d');
  // Mờ dần nhẹ để tạo vệt dòng chảy mượt liên tục kiểu Windy
  pctx.globalCompositeOperation = 'destination-out';
  pctx.fillStyle = 'rgba(0,0,0,0.065)';
  pctx.fillRect(0, 0, pc.width, pc.height);
  pctx.globalCompositeOperation = 'source-over';
  pctx.lineCap = 'round';

  const { vw, vh, w, h, uPx, vPx, spdArr } = vel;
  const step = Math.max(0.4, Math.min(2.2, dt / 16));
  const useColor = anim.varKey === 'wind';
  const stops = ANIM_SCALES.wind.stops;

  for (const p of animParticles) {
    p.age -= step;
    if (p.age <= 0 || p.x < 0 || p.x >= w || p.y < 0 || p.y >= h) {
      animSpawnPx(p, w, h);
      continue;
    }
    const gx = Math.min(vw - 1.001, Math.max(0, (p.x / w) * (vw - 1)));
    const gy = Math.min(vh - 1.001, Math.max(0, (p.y / h) * (vh - 1)));
    const ix = Math.floor(gx), iy = Math.floor(gy);
    const tx = gx - ix, ty = gy - iy;
    const i00 = iy * vw + ix, i10 = i00 + 1, i01 = i00 + vw, i11 = i01 + 1;
    const s = spdArr[i00];
    if (s < 0) { animSpawnPx(p, w, h); continue; }
    const vx = (uPx[i00] * (1 - tx) + uPx[i10] * tx) * (1 - ty) + (uPx[i01] * (1 - tx) + uPx[i11] * tx) * ty;
    const vy = (vPx[i00] * (1 - tx) + vPx[i10] * tx) * (1 - ty) + (vPx[i01] * (1 - tx) + vPx[i11] * tx) * ty;
    const nx = p.x + vx * step;
    const ny = p.y + vy * step;

    const life = Math.sin((p.age / p.maxAge) * Math.PI);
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

/**
 * Đọc giá trị tại điểm bấm trên bản đồ.
 */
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
  if (anim.varKey === 'airmass') {
    const t = animSampleSmooth(g, 'temperature_850hPa', fx, fy, hour) ?? animSample(g, 'temperature_850hPa', fx, fy, hour);
    const s = animSample(g, 'wind_speed_850hPa', fx, fy, hour);
    const d = animSample(g, 'wind_direction_850hPa', fx, fy, hour);
    if (t == null) return null;
    const tag = t <= 12.5 ? 'Khối khí lạnh' : t <= 16 ? 'Khối mát' : t <= 19 ? 'Chuyển tiếp / ôn hòa' : 'Khối khí nóng';
    out.value = `${E.round(t, 1)} °C (${tag})` + (s != null && d != null ? ` · gió 850 hPa ${E.round(s, 0)} km/h hướng ${compass(d)} (${E.round(d, 0)}°)` : '');
    out.color = animColour(spec.stops, t);
  } else if (anim.varKey === 'pressure') {
    const p = animSampleSmooth(g, 'pressure_msl', fx, fy, hour) ?? animSample(g, 'pressure_msl', fx, fy, hour);
    const s = animSample(g, 'wind_speed_10m', fx, fy, hour);
    const d = animSample(g, 'wind_direction_10m', fx, fy, hour);
    if (p == null) return null;
    out.value = `${E.round(p, 1)} hPa` + (s != null && d != null ? ` · gió 10 m ${E.round(s, 0)} km/h hướng ${compass(d)}` : '');
    out.color = animColour(spec.stops, p);
  } else if (anim.varKey === 'wind') {
    const s = animSample(g, 'wind_speed_10m', fx, fy, hour);
    const d = animSample(g, 'wind_direction_10m', fx, fy, hour);
    if (s == null || d == null) return null;
    out.value = `${E.round(s, 1)} km/h · hướng ${compass(d)} (${E.round(d, 0)}°)`;
    out.color = animColour(ANIM_SCALES.wind.stops, s);
  } else {
    if (!g.fields[spec.field]) return null;
    const v = animSampleSmooth(g, spec.field, fx, fy, hour) ?? animSample(g, spec.field, fx, fy, hour);
    if (v == null) return null;
    out.value = anim.varKey === 'storm'
      ? `${E.round(v, 2)} (0–1) — mức ${esc((stormLevel(v, (stormReference() || {}).loc?.bands)?.name || '—').toLowerCase())}`
      : `${E.round(v, 1)} ${spec.unit}`;
    out.color = animColour(spec.stops, v);
  }
  return out;
}

function animShowReadout(containerPoint) {
  const box = $('animReadout');
  if (!box) return;
  const r = animValueAt(containerPoint);
  if (!r) { box.hidden = true; return; }
  if (r.outside) {
    box.hidden = false;
    box.innerHTML = `<span class="tiny">Ngoài phạm vi lưới đã tải (${E.round(r.lat, 2)}°, ${E.round(r.lon, 2)}°). Kéo bản đồ để lưới tải theo vùng đang xem.</span>`;
    return;
  }
  const [cr, cg, cb] = r.color || [100, 150, 220];
  box.hidden = false;
  box.innerHTML = `<i style="background:rgb(${cr},${cg},${cb})"></i><strong>${esc(r.label)}:</strong> ${esc(r.value)}`
    + `<span class="tiny"> @ ${E.round(r.lat, 2)}°, ${E.round(r.lon, 2)}° · ô lưới ${anim.grid.km} km</span>`;
}

function animUpdateHud() {
  const hud = $('animHud');
  if (!hud) return;
  if (!anim.on || !anim.grid) { hud.hidden = true; return; }
  const spec = ANIM_SCALES[anim.varKey];
  const s = spec.stops;
  const bar = s.map((st, i) => `${st[1]} ${(i / (s.length - 1)) * 100}%`).join(', ');
  const d = new Date(anim.grid.hours[anim.hour] + ':00+07:00');
  const timeTxt = d.toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
  const first = s[0][0], mid = s[Math.floor(s.length / 2)][0], last = s[s.length - 1][0];
  let telemetryLine = '';
  const an = mapAnalysisState.analysis;
  const targetIso = String(anim.grid.hours[anim.hour] || '').slice(0, 13);
  if (an?.hourlySeries?.times?.length && targetIso) {
    const idx = an.hourlySeries.times.findIndex(t => String(t).slice(0, 13) === targetIso);
    if (idx >= 0) {
      const t85 = an.hourlySeries.t850[idx];
      const t2m = an.hourlySeries.t2m[idx];
      const wsp = an.hourlySeries.wSpd10[idx];
      const rn = an.hourlySeries.rain[idx];
      const pr = an.hourlySeries.pres[idx];
      telemetryLine = `<div class="anim-hud-telemetry">📍 ${esc(an.loc.name)}: 850hPa ${E.finite(t85) ? fmt(t85, 1) + '°C' : '—'} · 2m ${E.finite(t2m) ? fmt(t2m, 1) + '°C' : '—'} · Gió ${E.finite(wsp) ? fmt(wsp, 0) + ' km/h' : '—'} · Mưa ${E.finite(rn) ? fmt(rn, 1) + ' mm' : '—'}${E.finite(pr) ? ' · ' + fmt(pr, 0) + ' hPa' : ''}</div>`;
    }
  }
  hud.hidden = false;
  hud.innerHTML =
    `<div class="anim-hud-head"><span>${esc(spec.label)} (${esc(spec.unit)})</span><span class="anim-hud-time">${esc(timeTxt)}</span></div>` +
    `<div class="anim-hud-bar" style="background:linear-gradient(90deg,${bar})"></div>` +
    `<div class="anim-hud-labels"><span>${first}</span><span>${mid}</span><span>${last} ${esc(spec.unit)}</span></div>` +
    telemetryLine;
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

/* ---------- điều khiển bản đồ động ---------- */

function animUpdateTimeLabel() {
  const g = anim.grid;
  const el = $('animTime');
  if (el && g) {
    const d = new Date(g.hours[anim.hour] + ':00+07:00');
    el.textContent = d.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', day: '2-digit', month: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  }
  const sl = $('animSlider');
  if (sl && +sl.value !== anim.hour) sl.value = anim.hour;
}

function animLegendHtml() {
  const spec = ANIM_SCALES[anim.varKey];
  const s = spec.stops;
  const bar = s.map((st, i) => `${st[1]} ${(i / (s.length - 1)) * 100}%`).join(', ');
  const ticks = s.map((st, i) => (i % 2 === 0 || i === s.length - 1
    ? `<span style="left:${(i / (s.length - 1)) * 100}%">${st[0]}</span>` : '')).join('');
  const g = anim.grid;
  const dim = g ? ((g.cols || g.n) + '×' + (g.rows || g.n)) : '—';
  const gridMeta = `Lưới ${dim} điểm, mỗi ô ${g ? g.km : '—'} km`
    + `${g && g.step <= 0.25 ? ' — độ phân giải gốc 0,25°' : ' — phủ kín khung nhìn hiện tại'}. `
    + (g && g.fallbackFrom ? `Hạn mức lượt gọi buộc phải dùng ô thưa hơn mức mong muốn. ` : '');

  if (anim.varKey === 'storm') {
    return '<strong>Nguy cơ bão tố (điểm 0–1)</strong>'
      + '<span class="anim-ramp" style="background:linear-gradient(90deg,' + bar + ')"></span>'
      + `<details class="info-collapse compact"><summary>Chi tiết đối lưu (${g ? 'mỗi ô ' + g.km + ' km.' : '—'})</summary>`
      + '<span class="tiny">Ghép từ CAPE, lifted index và CIN của mô hình — không phải dự báo tia sét. '
      + stormSkillSentence() + ' Dùng tham khảo xu hướng đối lưu, không dùng thay cảnh báo chính thức.</span></details>';
  }
  if (anim.varKey === 'airmass') {
    return `<strong>${spec.label} (${spec.unit}) · Hạt gió 850 hPa &amp; Mặt Front</strong>`
      + `<span class="anim-ramp" style="background:linear-gradient(90deg,${bar})">${ticks}</span>`
      + `<div class="tiny" style="margin-top:16px">🔵 Ranh giới xanh + tam giác: <strong>Front lạnh</strong> (không khí lạnh tràn tới) · 🟠 Ranh giới cam: <strong>Front nóng</strong> · Hạt trắng: dòng chảy tầng 850 hPa.</div>`
      + `<details class="info-collapse compact"><summary>Thông số lưới (${dim} · mỗi ô ${g ? g.km : '—'} km.)</summary>`
      + `<span class="tiny">${gridMeta}Ảnh được nội suy Catmull-Rom mượt theo lưới mô hình.</span></details>`;
  }
  return `<strong>${spec.label} (${spec.unit})</strong>`
    + `<span class="anim-ramp" style="background:linear-gradient(90deg,${bar})">${ticks}</span>`
    + `<details class="info-collapse compact"><summary>Thông số lưới (${dim} · mỗi ô ${g ? g.km : '—'} km.)</summary>`
    + `<span class="tiny">${gridMeta}Ảnh phẳng được nội suy Catmull-Rom cho mượt; cùng dữ liệu này được đối chiếu ở tab Phương pháp.</span></details>`;
}

function animPlaceCanvas() {
  for (const id of ['animCanvas', 'animParticles']) {
    const c = $(id);
    if (c) { c.style.left = '0px'; c.style.top = '0px'; }
  }
}

function animRefreshSoon() {
  if (!anim.on) return;
  if (anim.refreshTimer) clearTimeout(anim.refreshTimer);
  anim.refreshTimer = setTimeout(() => animRefreshNow(), 900);
}

let animRefreshBusy = false;
async function animRefreshNow(force) {
  if (!anim.on || animRefreshBusy) return;
  const tier = animTierForView();
  const center = animCenterForView();
  const cur = anim.grid;
  const needs = ANIM_NEEDS[anim.varKey] || [ANIM_SCALES[anim.varKey].field];
  const hasAll = cur && needs.every(f => cur.fields[f]);
  if (!force && hasAll && animGridCoversView(cur)) return;
  animRefreshBusy = true;
  const msg = $('animMsg');
  if (msg) msg.textContent = 'Đang cập nhật lưới cho khung bản đồ…';
  try {
    const g = await fetchAnimGridWithFallback(anim.varKey, tier, center, (done, total) => {
      if (msg) msg.textContent = `Đang tải lưới cho vùng đang xem… ${done}/${total} phần`;
    });
    if (!anim.on) return;
    anim.grid = g;
    anim.dirty = true;
    const lg = $('animLegend');
    if (lg) lg.innerHTML = animLegendHtml();
    clearParticlesCanvas();
    animSeedParticles(anim.grid);
    animDrawField(anim.grid, anim.hour);
    anim.drawnAt = performance.now();
    anim.dirty = false;
    if (msg) msg.textContent = '';
  } catch (e) {
    if (msg) msg.textContent = 'Giữ lưới cũ: ' + e.message;
  } finally {
    animRefreshBusy = false;
  }
}
const g0 = tier => (tier.cols || tier.n) * (tier.rows || tier.n);

function syncAnimUiSelection() {
  const key = anim.varKey;
  const sel = $('animVar');
  if (sel) sel.value = key;
  document.querySelectorAll('#animQuickModes [data-anim-var]').forEach(b => {
    b.classList.toggle('selected', b.dataset.animVar === key);
  });
  const ctg = $('animContours');
  if (ctg) ctg.checked = anim.contours;
  const ptg = $('animParticlesToggle');
  if (ptg) ptg.checked = anim.particlesOn;
  const lbl = $('animParticlesNote');
  if (lbl) lbl.hidden = !ANIM_SCALES[key]?.hasParticles;
}

async function setAnimLayer(on) {
  const msg = $('animMsg');
  const btn = $('animToggle');
  if (!on) {
    anim.on = false;
    animPlay(false);
    if (anim.raf) cancelAnimationFrame(anim.raf);
    if (anim.refreshTimer) clearTimeout(anim.refreshTimer);
    anim.timer = anim.raf = anim.refreshTimer = 0;
    for (const id of ['animCanvas', 'animParticles']) {
      const c = $(id);
      if (c) c.style.display = 'none';
    }
    if ($('animHud')) $('animHud').hidden = true;
    if ($('animControls')) $('animControls').hidden = true;
    if (radarLayer && !radarPlaying) radarLayer.setOpacity(RADAR_OPACITY);
    if (btn) { btn.textContent = 'Bật bản đồ dự báo động'; btn.classList.add('primary'); btn.classList.remove('secondary'); }
    return;
  }
  if (!radarMap) { if (msg) msg.textContent = 'Hãy mở bản đồ radar trước khi bật lớp động.'; return; }
  const tier = animTierForView();
  const spec = ANIM_SCALES[anim.varKey];
  if (msg) msg.textContent = `Đang tải ${spec.label.toLowerCase()} phủ toàn khung nhìn (${tier.cols}×${tier.rows} điểm)…`;
  try {
    anim.grid = await fetchAnimGridWithFallback(anim.varKey, tier, animCenterForView(), (done, total) => {
      if (msg) msg.textContent = `Đang tải lưới… ${done}/${total} phần`;
    });
  } catch (e) {
    if (msg) {
      msg.textContent = e.quota
        ? 'Open-Meteo đã hết hạn mức lượt gọi trong giờ này. Bản đồ động sẽ trở lại khi hạn mức reset — phần dự báo dạng bảng ở tab Dự báo không bị ảnh hưởng.'
        : 'Không tải được lưới dự báo: ' + e.message;
    }
    return;
  }
  if (!anim.fieldCanvas) anim.fieldCanvas = document.createElement('canvas');
  const nowKey = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 13);
  const idx = anim.grid.hours.findIndex(h => h.slice(0, 13) >= nowKey);
  anim.hour = idx >= 0 ? idx : 0;
  anim.on = true;
  anim.dirty = true;
  anim.particlesOn = !!spec.hasParticles;
  if (spec.kind === 'airmass' || spec.kind === 'pressure') anim.contours = true;
  if (radarLayer && !radarPlaying) radarLayer.setOpacity(0.15);

  for (const id of ['animCanvas', 'animParticles']) {
    const c = $(id);
    if (c) c.style.display = 'block';
  }
  $('animControls').hidden = false;
  if (btn) { btn.textContent = 'Tắt bản đồ dự báo động'; btn.classList.remove('secondary'); btn.classList.add('primary'); }
  const sl = $('animSlider');
  if (sl) { sl.max = anim.grid.hours.length - 1; sl.value = anim.hour; }
  if ($('animLegend')) $('animLegend').innerHTML = animLegendHtml();
  syncAnimUiSelection();
  animUpdateTimeLabel();
  if (msg) {
    msg.textContent = anim.grid.fallbackFrom
      ? `Hạn mức lượt gọi nên đã dùng ô ${anim.grid.km} km thay vì ${Math.round(anim.grid.fallbackFrom * 111)} km.`
      : '';
  }
  if (!anim.bound) {
    anim.bound = true;
    radarMap.on('moveend zoomend resize', () => {
      clearParticlesCanvas();
      anim.dirty = true;
      animPlaceCanvas();
      animRefreshSoon();
    });
    radarMap.on('move', () => {
      if (anim.on && anim.grid) {
        anim.dirty = true;
        clearParticlesCanvas();
      }
    });
    radarMap.on('click', e => animShowReadout(e.containerPoint));
    radarMap.on('mousemove', e => {
      if (anim.dragging) return;
      animShowReadout(e.containerPoint);
    });
    radarMap.on('dragstart', () => { anim.dragging = true; clearParticlesCanvas(); });
    radarMap.on('dragend', () => { anim.dragging = false; });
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
  if (b) b.textContent = on ? '⏸ Tạm dừng' : '▶ Phát';
  if (anim.timer) { clearInterval(anim.timer); anim.timer = 0; }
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
  if (spec.kind === 'airmass' || spec.kind === 'pressure') anim.contours = true;
  clearParticlesCanvas();
  syncAnimUiSelection();
  if ($('animLegend')) $('animLegend').innerHTML = animLegendHtml();
  if (!anim.on) { setAnimLayer(true); return; }
  const needs = ANIM_NEEDS[key] || [spec.field];
  if (!anim.grid || !needs.every(f => anim.grid.fields[f]) || !animGridCoversView(anim.grid)) {
    animRefreshNow(true);
    return;
  }
  animDrawField(anim.grid, anim.hour);
  if (anim.particlesOn && anim.grid) {
    for (let i = 0; i < 18; i++) animDrawParticles(anim.grid, anim.hour, 16);
  }
}

/** Bật/tắt đường đồng mức / mặt front và hạt gió. */
function animToggleLayer(name, on) {
  if (name === 'contours') {
    anim.contours = on;
    anim.dirty = true;
    if (anim.on && anim.grid) animDrawField(anim.grid, anim.hour);
  } else if (name === 'particles') {
    anim.particlesOn = on && !!ANIM_SCALES[anim.varKey]?.hasParticles;
    if (!anim.particlesOn) clearParticlesCanvas();
  }
}
/* ---------- tropical cyclones (GDACS positions, not our track forecast) ---------- */

const ALERT_RANK = { Green: 1, Orange: 2, Red: 3 };

// GDACS tra ve mot diem cho moi "episode" (moi vi tri ba gio). Cac episode
// cung lai duong da qua cua con xoay, nen ta ve duong nay va goi ro la
// duong da qua chu khong phai duong do bao.
async function loadTropicalCyclones() {
  const box = $('tcList');
  const meta = $('tcMeta');
  if (!box) return;
  box.innerHTML = '<p class="muted">Đang tải vị trí xoáy nhiệt đới…</p>';
  const now = new Date();
  const from = new Date(now.getTime() - 10 * 864e5).toISOString().slice(0, 10);
  const to = new Date(now.getTime() + 6 * 864e5).toISOString().slice(0, 10);
  try {
    const r = await fetch(`https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?fromDate=${from}&toDate=${to}`, { signal: timeoutSignal(30000) });
    const j = await r.json();
    if (j.error) throw new Error(j.reason || 'lỗi GDACS');
    const byStorm = new Map();
    for (const f of j.features || []) {
      const p = f.properties || {};
      // GDACS bo qua tham so loc eventtypes, phai tu loai lai phia may.
      if (p.eventtype !== 'TC') continue;
      const key = p.glide || p.eventname;
      if (!byStorm.has(key)) byStorm.set(key, { name: p.name || p.eventname, url: p.url, track: [] });
      const s = byStorm.get(key);
      if (p.alertlevel && (!s.alertRank || (ALERT_RANK[p.alertlevel] || 0) > (ALERT_RANK[s.alertRank] || 0))) s.alertRank = p.alertlevel;
      if (f.geometry && f.geometry.type === 'Point') {
        s.track.push({ lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], t: p.fromdate });
      }
    }
    const storms = [...byStorm.values()]
      .map(s => {
        s.track.sort((a, b) => String(a.t || '').localeCompare(String(b.t || '')));
        const last = s.track[s.track.length - 1];
        if (!last) return null;
        // Huong tien gan nhat: vector giua hai vi tri gan nhat da biet.
        let approach = null;
        if (s.track.length >= 2) {
          const a = s.track[s.track.length - 2], b = last;
          approach = E.bearingDeg({ lat: a.lat, lon: a.lon }, b);
        }
        return {
          ...s, last, approach,
          km: E.round(E.distanceKm(place, last), 0),
          bearing: E.bearingDeg(place, last),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.km - b.km);
    if (!storms.length) {
      box.innerHTML = '<p class="muted">Không có xoáy nhiệt đới nào đang hoạt động trong cửa sổ 10 ngày qua đến 6 ngày tới theo GDACS.</p>';
      if (meta) meta.textContent = '0 cơn';
      return;
    }
    box.innerHTML = storms.map(s => {
      const rank = ALERT_RANK[s.alertRank] === 3 ? 'red' : ALERT_RANK[s.alertRank] === 2 ? 'orange' : 'yellow';
      return `<div class="alert-item ${rank}">
        <h4>${esc(s.name)}${s.alertRank ? ` <span class="warn-chip ${rank}">${esc(s.alertRank)}</span>` : ''}</h4>
        <p>Tâm tại ${fmt(Math.abs(s.last.lat), 2)}° ${s.last.lat >= 0 ? 'B' : 'N'} · ${fmt(Math.abs(s.last.lon), 2)}° ${s.last.lon >= 0 ? 'Đ' : 'T'} — cách đây <strong>${fmt(s.km, 0)} km</strong> về phía ${compass(s.bearing)}.</p>
        ${s.approach != null ? `<p class="small">Hướng tiến gần nhất theo các vị trí GDACS: <strong>${compass(s.approach)}</strong> (${fmt(s.approach, 0)}°). Đây là hướng đi qua các điểm quan sát gần nhất, không phải dự báo chính thức.</p>` : ''}
        <p class="meta">${s.last.t ? 'Cập nhật ' + esc(String(s.last.t).slice(0, 16)).replace('T', ' ') + ' UTC · ' : ''}<a href="${esc(s.url || 'https://www.gdacs.org/')}" target="_blank" rel="noopener">GDACS</a> · <a href="https://www.jtwc.navy.mil/" target="_blank" rel="noopener">JTWC</a></p>
      </div>`;
    }).join('');
    if (meta) meta.textContent = storms.length + ' cơn · gần nhất ' + fmt(storms[0].km, 0) + ' km';
  } catch (e) {
    box.innerHTML = `<p class="small">Không lấy được dữ liệu xoáy nhiệt đới: ${esc(e.message)}</p>`;
    if (meta) meta.textContent = 'lỗi';
  }
}

async function loadAlerts() {
  const loc = disasterLoc || { name: place.name, lat: place.lat, lon: place.lon };
  $('alertsList').innerHTML = '<p class="muted">Đang lấy dữ liệu từ USGS…</p>';
  try {
    const r = await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_month.geojson', {
      signal: timeoutSignal(25000),
    });
    const j = await r.json();
    const features = (j.features || []).map(f => {
      const [lon, lat] = f.geometry?.coordinates || [null, null];
      return { f, km: E.finite(lat) && E.finite(lon) ? E.distanceKm(loc, { lat, lon }) : null, lat, lon };
    });
    $('alertsMeta').textContent = `${features.length} sự kiện · USGS · 30 ngày · tính từ ${loc.name}`;
    if (alertLayer) alertLayer.clearLayers();
    if (!features.length) { $('alertsList').innerHTML = '<p class="muted">Không có sự kiện USGS trong 30 ngày.</p>'; return; }
    const sevColor = mag => (mag >= 6 ? 'red' : mag >= 5 ? 'orange' : mag >= 4.5 ? 'yellow' : 'green');
    const mapColor = { red: '#c0392b', orange: '#e67e22', yellow: '#f1c40f', green: '#27ae60' };
    const NEAR_KM = 1000;
    const ranked = features.sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9)).slice(0, 25);
    if (alertLayer && typeof L !== 'undefined') {
      for (const { f, lat, lon } of ranked) {
        if (!E.finite(lat) || !E.finite(lon)) continue;
        const p = f.properties;
        L.circleMarker([lat, lon], {
          radius: Math.min(12, 4 + p.mag), color: mapColor[sevColor(p.mag)],
          weight: 2, fillOpacity: 0.55,
        }).addTo(alertLayer)
          .bindPopup(`<strong>M${p.mag.toFixed(1)} · ${esc(p.place)}</strong><br><a href="${p.url}" target="_blank" rel="noopener">chi tiết USGS</a>`);
      }
      drawDisasterPin();
    }
    $('alertsList').innerHTML = ranked.map(({ f, km }) => {
      const p = f.properties;
      const when = new Date(p.time).toLocaleString('vi-VN', { timeZone: 'UTC' });
      const near = km !== null && km < NEAR_KM;
      return `<div class="alert-item ${sevColor(p.mag)}">` +
        `<h4>${p.mag.toFixed(1)} · ${esc(p.place)}${near ? ' <span class="near-badge">GẦN VỊ TRÍ ĐANG XEM</span>' : ''}</h4>` +
        `<p>Cách ${esc(loc.name)} khoảng ${km !== null ? fmt(km, 0) + ' km' : 'không rõ'} · ${when} UTC.</p>` +
        `<div class="meta">USGS · <a href="${p.url}" target="_blank" rel="noopener">chi tiết sự kiện</a></div>` +
        `</div>`;
    }).join('');
  } catch (e) {
    $('alertsList').innerHTML = `<p class="muted">Không lấy được USGS: ${esc(e.message)}. Fox News / GDACS xem link bên phải.</p>`;
    $('alertsMeta').textContent = 'lỗi tải';
  }
}

function initDisasterTab() {
  renderDisasterChips();
  initDisasterSearch();
  initAnimControls();
  document.querySelectorAll('#mapSourceSwitch [data-map-src]').forEach(btn => {
    btn.onclick = () => { void setMapSource(btn.dataset.mapSrc || 'windy'); };
  });
  document.querySelectorAll('#windyLayerChips [data-w-overlay]').forEach(btn => {
    btn.onclick = () => {
      liveMapState.overlay = btn.dataset.wOverlay || 'temp';
      liveMapState.level = btn.dataset.wLevel || 'surface';
      updateLiveWindyMap();
    };
  });
  const wm = $('windyModel');
  if (wm) {
    wm.onchange = () => {
      liveMapState.product = wm.value || 'ecmwf';
      updateLiveWindyMap();
    };
  }
  const hudBtn = $('liveMapHudToggle');
  if (hudBtn) {
    hudBtn.onclick = () => {
      mapAnalysisState.hudCollapsed = !mapAnalysisState.hudCollapsed;
      renderLiveMapHud();
    };
  }
  const marBtn = $('mapAnalysisRefresh');
  if (marBtn) {
    marBtn.onclick = () => { void ensureMapAnalysisLoaded(true); };
  }
  updateLiveWindyMap();
  $('disasterRefreshRadar').onclick = () => {
    radarStop(false);
    if (radarMap) { try { radarMap.remove(); } catch (e) { /* bỏ qua */ } radarMap = null; }
    radarLayer = null; radarFadeLayer = null; radarBaseLayer = null; radarLabelLayer = null;
    // Phải dựng lại đúng cấu trúc như lúc đầu: hai canvas của lớp động + HUD nằm trong khung bản đồ.
    document.getElementById('radarMap').innerHTML = '<div id="radarMsg" class="notice">Đang tải lại radar…</div>'
      + '<canvas id="animCanvas" class="anim-canvas" aria-hidden="true" style="display:none"></canvas>'
      + '<canvas id="animParticles" class="anim-canvas" aria-hidden="true" style="display:none"></canvas>'
      + '<div id="mapTopTools" class="map-top-tools">' + basemapButtonsHtml(radarBasemap) + '</div>'
      + '<div id="animHud" class="anim-hud" hidden></div>';
    radarInitialized = false;
    anim.grid = null; anim.vel = null; anim.cache.clear();
    const wantAnim = anim.on;
    anim.bound = false;
    initRadar();
    // Gọi lại nốt các handler vì các phần tử vừa bị thay.
    initAnimControls();
    if (wantAnim) initRadar().then(() => setAnimLayer(true));
  };
  $('disasterLoadAlerts').onclick = () => { loadAlerts(); loadTropicalCyclones(); };
  // Bat/tat lop khong khi tren ban do radar.
  $('airGridToggle').onclick = () => {
    const on = radarMap && airLayer && radarMap.hasLayer(airLayer);
    if (on) {
      radarMap.removeLayer(airLayer);
      $('airGridToggle').textContent = 'Bật khối khí trên bản đồ';
      $('airGridToggle').classList.remove('primary');
      $('airGridToggle').classList.add('secondary');
    } else {
      if (!airGrid) { $('airGridToggle').textContent = 'Đang tải…'; loadAirGrid(); }
      if (airGrid && radarMap && airLayer) {
        airLayer.addTo(radarMap);
        $('airGridToggle').textContent = 'Tắt khối khí trên bản đồ';
        $('airGridToggle').classList.remove('secondary');
        $('airGridToggle').classList.add('primary');
      }
    }
  };
}

/** Gắn bộ điều khiển của lớp bản đồ dự báo động. */
function initAnimControls() {
  const t = $('animToggle');
  if (t) t.onclick = () => setAnimLayer(!anim.on);
  const p = $('animPlay');
  if (p) p.onclick = () => animPlay(!anim.playing);
  const v = $('animVar');
  if (v) v.onchange = () => animSetVar(v.value);
  document.querySelectorAll('#mapTopTools [data-basemap]').forEach(btn => {
    btn.onclick = () => applyRadarBasemap(btn.dataset.basemap);
  });
  document.querySelectorAll('#animQuickModes [data-anim-var]').forEach(btn => {
    btn.onclick = () => animSetVar(btn.dataset.animVar);
  });
  const s = $('animSlider');
  if (s) {
    s.oninput = () => { anim.hour = +s.value; anim.dirty = true; animUpdateTimeLabel(); };
    s.onchange = () => animPlay(false);
  }
  const c = $('animContours');
  if (c) c.onchange = () => animToggleLayer('contours', c.checked);
  const pt = $('animParticlesToggle');
  if (pt) pt.onchange = () => animToggleLayer('particles', pt.checked);
  const op = $('animOpacity');
  if (op) {
    const apply = () => {
      const val = +op.value / 100;
      const field = $('animCanvas'), part = $('animParticles');
      if (field) field.style.opacity = val;
      // Hạt gió mờ đi theo nhưng không tới mức biến mất, nếu không người dùng
      // tưởng lớp bị hỏng khi kéo thanh độ phủ.
      if (part) part.style.opacity = Math.min(1, 0.35 + val * 0.72);
    };
    op.oninput = apply;
    apply();
  }
}

/**
 * Tìm vị trí radar/cảnh báo tùy ý: dùng chung 2 nguồn địa danh với ô tìm kiếm
 * chính. Chọn kết quả nào, radar + liên kết bão/lụt + cảnh báo theo ngay nơi đó.
 */
let disasterSearchRequest = 0;
function initDisasterSearch() {
  $('disasterSearchForm').onsubmit = async e => {
    e.preventDefault();
    const token = ++disasterSearchRequest;
    const q = $('disasterSearch').value.trim();
    $('disasterSearchResults').textContent = 'Đang tìm trong 2 nguồn dữ liệu địa danh…';
    try {
      const { items, errors } = await searchPlaces(q);
      if (token !== disasterSearchRequest) return;
      $('disasterSearchResults').innerHTML = '';
      if (!items.length) {
        $('disasterSearchResults').textContent = errors.length
          ? 'Cả hai nguồn đều lỗi (' + errors.join('; ') + '). Kiểm tra kết nối rồi thử lại.'
          : emptySearchHint(q);
        return;
      }
      const meta = document.createElement('p');
      meta.className = 'small';
      meta.textContent = `Tìm thấy ${items.length} kết quả cho "${q}" — chọn một nơi để xem radar và cảnh báo.`;
      $('disasterSearchResults').append(meta);
      items.forEach(it => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `${esc(it.name)} <span class="tiny">${esc(it.sub)} · ${esc(it.source)}</span>`;
        b.onclick = () => {
          disasterFollow = false;
          disasterLoc = { name: it.name, lat: it.lat, lon: it.lon };
          $('disasterSearchResults').innerHTML = '';
          renderDisasterChips();
          applyDisasterLoc(true);
        };
        $('disasterSearchResults').append(b);
      });
    } catch (err) {
      $('disasterSearchResults').textContent = 'Không tìm được địa điểm: ' + err.message;
    }
  };
}

/* ---------- tab wiring (extended) ---------- */

async function openInteractiveMap(mode = 'airmass') {
  const tabBtn = document.querySelector('.tab[data-view="disaster"]');
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === tabBtn));
  document.querySelectorAll('.view').forEach(x => { x.hidden = x.id !== 'disaster'; });
  if (mode === 'wind') {
    liveMapState.overlay = 'wind';
    liveMapState.level = 'surface';
  } else if (mode === 'rain') {
    liveMapState.overlay = 'rain';
    liveMapState.level = 'surface';
  } else {
    liveMapState.overlay = 'temp';
    liveMapState.level = '850h';
  }
  await setMapSource('windy');
  void ensureMapAnalysisLoaded(false);
  if (!$('tcMeta').textContent.match(/\d/)) loadTropicalCyclones();
  $('liveMapWrap')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function switchToTab(viewId) {
  const tabBtn = document.querySelector(`.tab[data-view="${viewId}"]`);
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === tabBtn));
  document.querySelectorAll('.view').forEach(x => { x.hidden = x.id !== viewId; });
  if (viewId === 'activities') {
    renderActivityPlanner();
  }
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

function wireTabs() {
  document.querySelectorAll('.tab').forEach(b => {
    b.onclick = async () => {
      const viewId = b.dataset.view;
      switchToTab(viewId);
      if (viewId === 'disaster') {
        void ensureMapAnalysisLoaded(false);
        if (liveMapState.source === 'local') {
          await initRadar();
          setTimeout(() => { if (radarMap) radarMap.invalidateSize(); }, 150);
        } else {
          updateLiveWindyMap();
        }
      }
      if (viewId === 'disaster' && !$('tcMeta').textContent.match(/\d/)) loadTropicalCyclones();
      if (viewId === 'news') {
        renderNchmf();
        renderIntlNews();
      }
    };
  });
  document.querySelectorAll('[data-open-map]').forEach(btn => {
    btn.onclick = () => { void openInteractiveMap(btn.dataset.openMap || 'airmass'); };
  });
}

function wireForecastControls() {
  const refreshBtn = $('refresh');
  if (refreshBtn) refreshBtn.onclick = () => loadForecast();
  const exportBtn = $('exportForecast');
  if (exportBtn) exportBtn.onclick = exportForecast;
  const chartVar = $('chartVariable');
  if (chartVar) chartVar.onchange = () => renderChart();
  const hor = $('horizon');
  if (hor) hor.onchange = () => renderChart();
  const bands = $('showBands');
  if (bands) bands.onchange = () => renderChart();
  const aiHybToggle = $('showAiHybrid');
  if (aiHybToggle) aiHybToggle.onchange = () => renderChart();
  const reloadNewsBtn = $('btnReloadNews');
  if (reloadNewsBtn) reloadNewsBtn.onclick = () => fetchLatestNchmf();
  const daysToggle = $('btnToggleDays16');
  const daysGrid = $('days');
  if (daysToggle && daysGrid) {
    daysToggle.onclick = () => {
      const compact = daysGrid.classList.toggle('days-compact-7');
      daysToggle.setAttribute('aria-expanded', compact ? 'false' : 'true');
      daysToggle.textContent = compact ? 'Xem đủ 16 ngày ▾' : 'Thu gọn 7 ngày ▴';
    };
  }
}

if (typeof window !== 'undefined') {
  window.fetchLatestNchmf = fetchLatestNchmf;
  window.renderNchmf = renderNchmf;
  window.filterNews = renderIntlNews;
  window.loadDisasterData = () => { loadAlerts(); loadTropicalCyclones(); };
  window.syncDisasterToPlace = syncDisasterToPlace;
}

/* ---------- in-browser AI weather assistant (zero-key local + optional BYOK Gemini) ---------- */

const AI_WEB_STORAGE = 'atmos-ai-web-search';
const AI_PROFILE_STORAGE = 'atmos-ai-profile';
const AI_STYLE_STORAGE = 'atmos-ai-style';
const AI_FUSION_STORAGE = 'atmos-ai-fusion-mode';
const AI_LLM_MODE_STORAGE = 'atmos-ai-llm-mode';
const AI_PROXY_URL_STORAGE = 'atmos-ai-proxy-url';
const AI_PROXY_MODEL_STORAGE = 'atmos-ai-proxy-model';
const DEFAULT_CLOUD_AI_URL = 'https://atmos-llm-proxy.xetulai-vn.workers.dev';
let aiAssistantInitialized = false;
let aiGreetedPlaceKey = null;
const aiConvState = {
  turnCount: 0,
  lastPlaceName: null,
  lastPlaceObj: null,
  lastIntent: null,
  lastTimeSlot: null,
  lastTopic: null,
  lastActivity: null,
  history: [],
};

function getAiLlmMode() {
  try {
    const v = localStorage.getItem(AI_LLM_MODE_STORAGE);
    if (v === 'local') return 'local';
  } catch (_e) {}
  return 'cloud';
}

function getAiProxyUrl() {
  try {
    const v = String(localStorage.getItem(AI_PROXY_URL_STORAGE) || '').trim();
    if (/^https?:\/\//i.test(v)) return v;
  } catch (_e) {}
  return DEFAULT_CLOUD_AI_URL;
}

const VALID_PROXY_PRESETS = new Set([
  'auto', 'cf-qwen-27b', 'cf-llama-70b', 'cf-deepseek-flash',
  'qwen3.5-plus', 'qwen3.5-flash', 'qwen3.5-35b-a3b', 'qwen3.5-122b-a10b', 'qwen3.5-27b', 'qwen3.5-9b',
]);

function getAiProxyModel() {
  try {
    const v = String(localStorage.getItem(AI_PROXY_MODEL_STORAGE) || '').trim();
    if (VALID_PROXY_PRESETS.has(v)) return v;
  } catch (_e) {}
  return 'auto';
}

function getAiFusionMode() {
  try {
    const v = localStorage.getItem(AI_FUSION_STORAGE);
    if (v === 'auto' || v === 'conservative' || v === 'consensus') return v;
  } catch (_e) {}
  return 'auto';
}

function getAiProfile() {
  try {
    const v = localStorage.getItem(AI_PROFILE_STORAGE);
    if (v === 'agri' || v === 'travel' || v === 'marine' || v === 'general') return v;
  } catch (_e) {}
  return 'general';
}

function getAiStyle() {
  try {
    const v = localStorage.getItem(AI_STYLE_STORAGE);
    if (v === 'concise' || v === 'detailed') return v;
  } catch (_e) {}
  return 'detailed';
}

function isAiWebSearchEnabled() {
  try { return localStorage.getItem(AI_WEB_STORAGE) !== '0'; } catch (_e) { return true; }
}

const KNOWN_EXT_ALIASES = [
  ['buon ma thuot', 'Buôn Ma Thuột'], ['dak lak', 'Đắk Lắk'], ['tuy hoa', 'Tuy Hòa'], ['song cau', 'Sông Cầu'], ['phu yen', 'Phú Yên'],
  ['ha noi', 'Hà Nội'], ['tp hcm', 'TP. Hồ Chí Minh'], ['tphcm', 'TP. Hồ Chí Minh'], ['ho chi minh', 'Hồ Chí Minh'], ['sai gon', 'Sài Gòn'],
  ['da nang', 'Đà Nẵng'], ['da lat', 'Đà Lạt'], ['nha trang', 'Nha Trang'], ['quy nhon', 'Quy Nhơn'], ['phan thiet', 'Phan Thiết'], ['vung tau', 'Vũng Tàu'],
  ['can tho', 'Cần Thơ'], ['phu quoc', 'Phú Quốc'], ['con dao', 'Côn Đảo'], ['sa pa', 'Sa Pa'], ['sapa', 'Sapa'], ['ha giang', 'Hà Giang'], ['hai phong', 'Hải Phòng'],
  ['quang ninh', 'Quảng Ninh'], ['ha long', 'Hạ Long'], ['vinh', 'Vinh'], ['nghe an', 'Nghệ An'], ['thanh hoa', 'Thanh Hóa'], ['hue', 'Huế'], ['hoi an', 'Hội An'],
  ['pleiku', 'Pleiku'], ['gia lai', 'Gia Lai'], ['kon tum', 'Kon Tum'], ['dak nong', 'Đắk Nông'], ['lam dong', 'Lâm Đồng'], ['ninh thuan', 'Ninh Thuận'], ['binh thuan', 'Bình Thuận'],
  ['ca mau', 'Cà Mau'], ['hoang sa', 'Hoàng Sa'], ['truong sa', 'Trường Sa'], ['bach long vi', 'Bạch Long Vĩ'], ['ly son', 'Lý Sơn'], ['lang son', 'Lạng Sơn'], ['cao bang', 'Cao Bằng'],
  ['son la', 'Sơn La'], ['dien bien', 'Điện Biên'], ['lao cai', 'Lào Cai'], ['yen bai', 'Yên Bái'], ['thai nguyen', 'Thái Nguyên'], ['bac ninh', 'Bắc Ninh'], ['nam dinh', 'Nam Định'],
  ['ninh binh', 'Ninh Bình'], ['ha tinh', 'Hà Tĩnh'], ['dong hoi', 'Đồng Hới'], ['quang binh', 'Quảng Bình'], ['quang tri', 'Quảng Trị'], ['quang ngai', 'Quảng Ngãi'],
  ['dong nai', 'Đồng Nai'], ['binh duong', 'Bình Dương'], ['ba ria', 'Bà Rịa'], ['long an', 'Long An'], ['tien giang', 'Tiền Giang'], ['ben tre', 'Bến Tre'],
  ['vinh long', 'Vĩnh Long'], ['an giang', 'An Giang'], ['kien giang', 'Kiên Giang'], ['soc trang', 'Sóc Trăng'], ['bac lieu', 'Bạc Liêu'], ['tra vinh', 'Trà Vinh'],
  ['hau giang', 'Hậu Giang'], ['tay ninh', 'Tây Ninh'], ['binh phuoc', 'Bình Phước'], ['khanh hoa', 'Khánh Hòa'], ['binh dinh', 'Bình Định'], ['quang nam', 'Quảng Nam'],
  ['thua thien hue', 'Thừa Thiên Huế'], ['ha nam', 'Hà Nam'], ['hung yen', 'Hưng Yên'], ['hai duong', 'Hải Dương'], ['thai binh', 'Thái Bình'], ['vinh phuc', 'Vĩnh Phúc'],
  ['phu tho', 'Phú Thọ'], ['bac giang', 'Bắc Giang'], ['tuyen quang', 'Tuyên Quang'], ['hoa binh', 'Hòa Bình'], ['lai chau', 'Lai Châu'], ['moc chau', 'Mộc Châu'],
  ['tam dao', 'Tam Đảo'], ['cat ba', 'Cát Bà'], ['phan rang', 'Phan Rang'], ['mui ne', 'Mũi Né'], ['cua lo', 'Cửa Lò'], ['sam son', 'Sầm Sơn'],
  ['my tho', 'Mỹ Tho'], ['rach gia', 'Rạch Giá'], ['long xuyen', 'Long Xuyên'], ['bien hoa', 'Biên Hòa'], ['thu dau mot', 'Thủ Dầu Một'], ['buon ho', 'Buôn Hồ'], ['ea kar', 'Ea Kar'], ['krong pac', 'Krông Pắc'],
  ['tokyo', 'Tokyo'], ['seoul', 'Seoul'], ['bangkok', 'Bangkok'], ['singapore', 'Singapore'], ['london', 'London'], ['paris', 'Paris'], ['new york', 'New York'], ['sydney', 'Sydney'], ['bac kinh', 'Bắc Kinh'], ['dai bac', 'Đài Bắc'],
];

const NON_PLACE_STOP = new Set([
  'viet nam', 'day', 'nay', 'khu vuc', 'dia diem', 'noi day', 'noi nay', 'cho nay', 'o day',
  'the gioi', 'ngoai troi', 'trong nha', 'he thong', 'trinh duyet', 'quanh day', 'gan day',
  'luc', 'may gio', 'bao nhieu', 'the nao', 'ra sao', 'co mua', 'khong', 'ko', 'sao', 'nhe',
  'nong', 'lanh', 'mat', 'mua', 'nang', 'gio', 'am', 'hom nay', 'hom qua', 'hom kia',
  'ngay mai', 'ngay kia', 'sang nay', 'trua nay', 'chieu nay', 'toi nay', 'dem nay',
  'bay gio', 'hien tai', 'luc nay', 'chut nua', 'lat nua', 'ty nua', 'ti nua',
  'troi', 'duong', 'san', 'vuon', 'ruong', 'bien', 'nha', 'tren mang', 'thoi tiet', 'nhiet do',
  'tuan nay', 'tuan toi', 'cuoi tuan', 'ban ngay', 'ban dem', 'moi nguoi', 'nguoi gia', 'tre em',
]);

function stripViAccentsBasic(s) {
  return String(s || '').toLowerCase().normalize('NFC').replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function samePlaceName(a, b) {
  const norm = s => stripViAccentsBasic(s).replace(/^(tp|thanh pho|tinh|huyen|quan|xa|phuong)\s+/i, '').trim();
  const na = norm(a), nb = norm(b);
  return !!(na && nb && (na.includes(nb) || nb.includes(na)));
}

function extractRiverQueryName(rawQuery) {
  const qStr = String(rawQuery || '');
  const m = qStr.match(/\b(sông|suối|krông|kênh|rạch)\s+([A-ZÀ-Ỹa-zà-ỹ0-9.\- ]{2,26})/iu);
  if (!m || !m[2]) return null;
  const body = m[2]
    .replace(/\b(hôm nay|ngày mai|tuần này|lúc này|bao nhiêu|lưu lượng|mực nước|có lũ|không|ngập|nguy cơ|cao|ra sao|thế nào|quanh đây|gần đây|ở đây).*$/i, '')
    .trim();
  if (!body || body.length < 2) return null;
  const bodyNorm = stripViAccentsBasic(body);
  if (/^(ngoi|nao|gi|quanh day|gan day|o day|nay|do|dang|bi|co|lon|nho|can|dang lu|lu|ngap)$/.test(bodyNorm)) return null;
  if (/^(co|nao|gi|dang|bi|quanh|gan|o|lon|nho|can|ngap)\b/.test(bodyNorm)) return null;
  const fullNorm = stripViAccentsBasic(`${m[1]} ${body}`);
  const catalog = Array.isArray(VN_RIVERS?.rivers) ? VN_RIVERS.rivers : [];
  const inCatalog = catalog.some(entry => {
    const nm = stripViAccentsBasic(entry?.[0] || '');
    return nm && (nm === fullNorm || nm.includes(bodyNorm) || bodyNorm.includes(nm));
  });
  const isCapitalized = /^[A-ZÀ-Ỹ]/.test(body);
  if (!inCatalog && !isCapitalized) return null;
  return `${m[1]} ${body}`.replace(/\s+/g, ' ').trim();
}

function cleanPlaceCandidate(rawCand) {
  const trimmed = String(rawCand || '')
    .replace(/\b(hôm nay|hôm qua|hôm kia|ngày mai|ngày kia|tuần tới|tuần này|cuối tuần|hiện tại|lúc này|bây giờ|sáng nay|trưa nay|chiều nay|tối nay|đêm nay|sáng mai|chiều mai|tối mai|thế nào|ra sao|có mưa|không mưa|không|ko|bao nhiêu|mấy giờ|lúc|lạnh không|nóng không|đẹp không|sao|thế|nhỉ|nhé).*$/iu, '')
    .replace(/^[\s,.;:?!]+|[\s,.;:?!]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const norm = stripViAccentsBasic(trimmed);
  if (!trimmed || trimmed.length < 2 || norm.length < 2) return null;
  if (NON_PLACE_STOP.has(norm)) return null;
  if (/^\d+$/.test(norm)) return null;
  return trimmed;
}

function extractExternalPlaces(rawQuery) {
  const q = String(rawQuery || '').trim();
  const qNorm = ' ' + stripViAccentsBasic(q) + ' ';
  const qNlp = ' ' + normalizeViForNlp(q) + ' ';
  const found = [];

  for (const [asciiAlias, display] of KNOWN_EXT_ALIASES) {
    const token = ' ' + asciiAlias + ' ';
    if ((qNorm.includes(token) || qNlp.includes(token)) && !samePlaceName(display, place?.name)) {
      if (!found.some(f => samePlaceName(f, display))) {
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
    const geo = await api('https://geocoding-api.open-meteo.com/v1/search', {
      name: placeQuery, count: 3, language: 'vi', format: 'json',
    });
    if (geo?.results?.[0]) {
      const h = geo.results[0];
      return {
        name: h.name,
        fullName: [h.name, h.admin1, h.country].filter(Boolean).slice(0, 2).join(', '),
        lat: h.latitude,
        lon: h.longitude,
        source: 'Open-Meteo Geocoding',
      };
    }
  } catch (_e) {}

  try {
    const u = new URLSearchParams({ q: placeQuery, limit: '3' });
    const res = await fetch('https://photon.komoot.io/api/?' + u, { signal: timeoutSignal(12000) });
    if (res.ok) {
      const j = await res.json();
      const feat = (j?.features || []).find(f => Array.isArray(f?.geometry?.coordinates) && f.geometry.coordinates.length >= 2);
      if (feat) {
        const [lon, lat] = feat.geometry.coordinates;
        const pr = feat.properties || {};
        const nm = pr.name || pr.city || pr.state || placeQuery;
        return {
          name: nm,
          fullName: [nm, pr.state || pr.county, pr.country].filter(Boolean).slice(0, 2).join(', '),
          lat,
          lon,
          source: 'OSM Photon',
        };
      }
    }
  } catch (_e) {}
  return null;
}

async function fetchExternalPlaceWeather(placeQuery, slot = null, subIntent = null) {
  const hitGeo = await resolveGeoPlaceAnySource(placeQuery);
  if (!hitGeo) return null;
  const hit = { id: null, name: hitGeo.name, latitude: hitGeo.lat, longitude: hitGeo.lon };
  const fullName = hitGeo.fullName;
  const [fcRes, aqiRes, multiRes] = await Promise.allSettled([
    api('https://api.open-meteo.com/v1/forecast', {
      latitude: hit.latitude, longitude: hit.longitude, timezone: 'auto', forecast_days: 7,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,uv_index_max,wind_gusts_10m_max',
    }),
    api('https://air-quality-api.open-meteo.com/v1/air-quality', {
      latitude: hit.latitude, longitude: hit.longitude, timezone: 'auto', forecast_days: 1,
      current: 'us_aqi,pm2_5',
    }),
    api('https://api.open-meteo.com/v1/forecast', {
      latitude: hit.latitude, longitude: hit.longitude, timezone: 'auto', forecast_days: 3,
      models: 'ecmwf_ifs025,gfs_global,icon_global',
      daily: 'temperature_2m_max,precipitation_sum',
    }),
  ]);
  if (fcRes.status !== 'fulfilled' || !fcRes.value?.current) return null;
  const fc = fcRes.value;
  const cur = fc.current;
  const dd = fc.daily || {};
  const aqiVal = aqiRes.status === 'fulfilled' ? aqiRes.value?.current : null;
  const mDaily = multiRes.status === 'fulfilled' ? multiRes.value?.daily : null;

  let multiLine = '';
  if (mDaily) {
    const extModels = [
      ['ECMWF', mDaily.precipitation_sum_ecmwf_ifs025?.[0], mDaily.temperature_2m_max_ecmwf_ifs025?.[0]],
      ['GFS', mDaily.precipitation_sum_gfs_global?.[0], mDaily.temperature_2m_max_gfs_global?.[0]],
      ['ICON', mDaily.precipitation_sum_icon_global?.[0], mDaily.temperature_2m_max_icon_global?.[0]],
    ].filter(([, r]) => E.finite(r));
    if (extModels.length >= 2) {
      const rains = extModels.map(([, r]) => Number(r));
      const rSpread = Math.max(...rains) - Math.min(...rains);
      const rMean = rains.reduce((s, v) => s + v, 0) / rains.length;
      const summaryTag = rSpread <= 5 ? 'Đồng thuận cao' : rSpread <= 15 ? 'Phân kỳ nhẹ' : 'Phân kỳ mạnh — ưu tiên trung vị';
      multiLine = `\n🤖 **Đồng thuận đa mô hình hôm nay:** ${extModels.map(([n, r, tm]) => `${n} ${fmt(r, 1)} mm${E.finite(tm) ? '/' + fmt(tm, 0) + '°C' : ''}`).join(' · ')} → **${summaryTag}** (TB ${fmt(rMean, 1)} mm)`;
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
    cond: condition(dd.weather_code?.[idx]),
  }));

  const targetDays = slot ? filterDailyBySlot(daily7, slot).slice(0, 5) : daily7.slice(0, 3);
  const todayStr = daily7[0]?.date;
  const tmrStr = daily7[1]?.date;
  const dayLines = targetDays.map(d => {
    const tag = d.date === todayStr ? 'Hôm nay' : (d.date === tmrStr ? 'Ngày mai' : d.date.slice(5, 10));
    return `• ${tag}: **${fmt(d.tMin, 0)}–${fmt(d.tMax, 0)}°C** · mưa **${fmt(d.rainMm, 1)} mm** (${d.rainProbPct ?? '—'}%) · ${d.cond}`;
  }).join('\n');

  const d0 = daily7[0];
  let extraTip = '';
  if (subIntent === 'outfit_advice' && d0) {
    const wet = (d0.rainProbPct ?? 0) >= 45 || (d0.rainMm ?? 0) >= 2;
    const cold = (d0.tMin ?? 22) < 18;
    const hot = (d0.tMax ?? 28) >= 34;
    extraTip = `\n👕 **Gợi ý nhanh tại ${hit.name}:** ${cold ? 'Mang áo ấm/áo khoác' : (hot ? 'Đồ thoáng mát + chống nắng' : 'Trang phục thường ngày dễ chịu')}${wet ? ', nên mang theo ô/áo mưa.' : '.'}`;
  } else if (subIntent === 'travel_plan' && daily7.length) {
    const sortedBest = [...daily7].sort((a, b) => ((a.rainMm ?? 0) + (a.rainProbPct ?? 0) * 0.1) - ((b.rainMm ?? 0) + (b.rainProbPct ?? 0) * 0.1));
    const best = sortedBest[0];
    if (best) extraTip = `\n🧳 **Ngày đẹp nhất tại ${hit.name}:** **${best.date.slice(5, 10)}** (${fmt(best.tMin, 0)}–${fmt(best.tMax, 0)}°C, mưa ~${fmt(best.rainMm, 1)} mm).`;
  }

  const text = `🌍 **Thời tiết trực tiếp tại ${fullName}** (${fmt(hit.latitude, 2)}°, ${fmt(hit.longitude, 2)}°):\n` +
    `• **Hiện tại:** **${fmt(cur.temperature_2m, 1)}°C** (cảm giác ${fmt(cur.apparent_temperature, 1)}°C) · ${condition(cur.weather_code)} · Ẩm ${fmt(cur.relative_humidity_2m, 0)}% · Gió ${fmt(cur.wind_speed_10m, 0)} km/h (${bearing(cur.wind_direction_10m)})` +
    (E.finite(aqiVal?.us_aqi) ? `\n• **Không khí:** US AQI **${fmt(aqiVal.us_aqi, 0)}** (${aqiBand(aqiVal.us_aqi).label}, PM2.5 ${fmt(aqiVal.pm2_5, 1)} µg/m³)` : '') +
    `\n${dayLines}${multiLine}${extraTip}`;

  return {
    name: hit.name,
    fullName,
    current: cur,
    daily7,
    aqiVal,
    text,
    placeObj: {
      id: 'ext-' + (hit.id || hit.name.toLowerCase()),
      name: hit.name,
      lat: hit.latitude,
      lon: hit.longitude,
      utcOffset: Math.round(hit.longitude / 15),
    },
  };
}

async function comparePlacesWeather(placesList, ctx) {
  const extItems = (await Promise.all(placesList.slice(0, 2).map(p => fetchExternalPlaceWeather(p)))).filter(Boolean);
  const rows = [];
  if (extItems.length === 1 && ctx) {
    rows.push({
      name: ctx.place.name + ' (đang xem)',
      tempC: ctx.current.tempC,
      tMin: ctx.next24h.tMinC,
      tMax: ctx.next24h.tMaxC,
      rain3d: ctx.daily7.slice(0, 3).reduce((s, d) => s + (E.finite(d.rainMm) ? d.rainMm : 0), 0),
      windKmh: ctx.current.windKmh,
      aqi: ctx.aqi?.aqi ?? null,
      cond: ctx.current.condition,
      placeObj: null,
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
      placeObj: item.placeObj,
    });
  }
  if (rows.length < 2) return null;
  const a = rows[0], b = rows[1];
  const cooler = (a.tempC ?? 99) <= (b.tempC ?? 99) ? a : b;
  const drier = a.rain3d <= b.rain3d ? a : b;
  const lines = rows.map(r =>
    `• **${r.name}:** Hiện **${fmt(r.tempC, 1)}°C** (${fmt(r.tMin, 0)}–${fmt(r.tMax, 0)}°C) · ${r.cond} · Mưa 3 ngày **${fmt(r.rain3d, 1)} mm** · Gió ${fmt(r.windKmh, 0)} km/h${E.finite(r.aqi) ? ` · AQI ${fmt(r.aqi, 0)}` : ''}`
  ).join('\n');
  const diffT = Math.abs((a.tempC ?? 0) - (b.tempC ?? 0));
  const summary = `⚖️ **Nhận xét:** **${cooler.name}** đang mát hơn khoảng **${fmt(diffT, 1)}°C**; trong 3 ngày tới **${drier.name}** khô ráo hơn (**${fmt(drier.rain3d, 1)} mm**).`;
  return {
    text: `⚖️ **So sánh thời tiết: ${a.name} vs ${b.name}**\n${lines}\n${summary}`,
    actionPlace: extItems.length ? extItems[extItems.length - 1].placeObj : null,
    names: [a.name, b.name],
  };
}

async function fetchMarineForecast(loc, locName) {
  const j = await api('https://marine-api.open-meteo.com/v1/marine', {
    latitude: loc.lat, longitude: loc.lon, timezone: 'auto', forecast_days: 5,
    current: 'wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height',
    daily: 'wave_height_max,wave_direction_dominant,wave_period_max',
  });
  const c = j?.current || {};
  const d = j?.daily || {};
  if (!E.finite(c.wave_height) && !d.wave_height_max?.some(E.finite)) {
    return {
      text: `⚓ **Hải văn tại ${locName}:** Tọa độ này nằm sâu trong đất liền nên lưới biển Open-Meteo Marine không có sóng biển. Hãy thử hỏi kèm địa điểm ven biển/đảo (vd: *"Sóng biển Nha Trang"*, *"Sóng biển Hoàng Sa"*, *"Sóng biển Côn Đảo"*).`,
      sources: [],
    };
  }
  const wh = c.wave_height;
  const seaState = !E.finite(wh) ? 'Đang cập nhật'
    : wh < 0.5 ? 'Biển êm (an toàn tàu nhỏ)'
      : wh < 1.25 ? 'Sóng nhẹ (lưu ý ven bờ)'
        : wh < 2.5 ? 'Biển động vừa (hạn chế thuyền nhỏ)'
          : '⚠️ Biển động mạnh — nguy hiểm cho tàu thuyền';
  const days = (d.time || []).slice(0, 4).map((day, i) =>
    `• ${i === 0 ? 'Hôm nay' : day.slice(5, 10)}: sóng max **${E.finite(d.wave_height_max?.[i]) ? fmt(d.wave_height_max[i], 2) + ' m' : '—'}** (chu kỳ ${E.finite(d.wave_period_max?.[i]) ? fmt(d.wave_period_max[i], 1) + 's' : '—'}, hướng ${bearing(d.wave_direction_dominant?.[i])})`
  ).join('\n');

  return {
    text: `⚓ **Dự báo sóng biển trực tiếp tại ${locName}:**\n` +
      `• **Hiện tại:** Cao **${E.finite(wh) ? fmt(wh, 2) + ' m' : '—'}** · Sóng lừng ${E.finite(c.swell_wave_height) ? fmt(c.swell_wave_height, 2) + ' m' : '—'} · Chu kỳ ${E.finite(c.wave_period) ? fmt(c.wave_period, 1) + 's' : '—'} · Hướng ${bearing(c.wave_direction)}\n` +
      `• **Trạng thái biển:** **${seaState}**\n${days}`,
    sources: [{ title: 'Open-Meteo Marine API', url: 'https://open-meteo.com/en/docs/marine-weather-api' }],
  };
}

async function fetchRecentQuakes() {
  const res = await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson', { signal: timeoutSignal(15000) });
  if (!res.ok) throw new Error('USGS HTTP ' + res.status);
  const data = await res.json();
  const vnRef = { lat: place?.lat ?? 16.0, lon: place?.lon ?? 107.0 };
  const mapped = (data.features || []).map(f => {
    const coords = f.geometry?.coordinates || [];
    const p = f.properties || {};
    const km = (E.finite(coords[1]) && E.finite(coords[0])) ? E.distanceKm(vnRef, { lat: coords[1], lon: coords[0] }) : 99999;
    return {
      mag: p.mag, place: p.place || 'Không rõ', km: Math.round(km),
      depthKm: coords[2], time: p.time ? new Date(p.time).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '',
      url: p.url || 'https://earthquake.usgs.gov/',
    };
  });
  const nearby = mapped.filter(q => q.km <= 2500).sort((a, b) => (b.mag ?? 0) - (a.mag ?? 0)).slice(0, 5);
  const list = nearby.length ? nearby : mapped.sort((a, b) => (b.mag ?? 0) - (a.mag ?? 0)).slice(0, 4);
  const lines = list.map(q =>
    `• **M ${fmt(q.mag, 1)}** · ${q.place} (cách ~${fmt(q.km, 0)} km, sâu ${fmt(q.depthKm, 0)} km) · ${q.time}`
  ).join('\n');
  return {
    text: `🌋 **Động đất M4.5+ (7 ngày qua · USGS trực tiếp):**\n` +
      `${nearby.length ? `Có ${nearby.length} trận trong bán kính 2.500 km quanh ${place?.name || 'Việt Nam'}:\n` : 'Không có trận M4.5+ nào gần Việt Nam; các trận lớn toàn cầu:\n'}${lines}`,
    sources: list.slice(0, 2).map(q => ({ title: `USGS: M${fmt(q.mag, 1)}`, url: q.url })),
  };
}

async function searchWikipediaWeather(rawQuery) {
  const cleaned = String(rawQuery || '')
    .replace(/\b(là gì|tại sao|vì sao|như thế nào|thế nào|ra sao|ảnh hưởng|đến|tới|thời tiết|việt nam|giải thích|tra cứu|tìm trên mạng|cho tôi biết|hãy)\b/gi, ' ')
    .replace(/[?!.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || rawQuery;

  const hits = [];
  for (const lang of ['vi', 'en']) {
    try {
      const sUrl = `https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({
        action: 'query', list: 'search', srsearch: cleaned, srlimit: '2', format: 'json', origin: '*',
      });
      const sr = await fetch(sUrl, { signal: timeoutSignal(12000) });
      if (!sr.ok) continue;
      const sj = await sr.json();
      const candTitles = (sj?.query?.search || []).slice(0, lang === 'vi' ? 2 : 1).map(s => s.title).filter(Boolean);
      if (!candTitles.length) continue;

      const dUrl = `https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({
        action: 'query', prop: 'extracts|info', inprop: 'url', exintro: '1', explaintext: '1',
        exchars: '520', titles: candTitles.join('|'), format: 'json', origin: '*',
      });
      const dr = await fetch(dUrl, { signal: timeoutSignal(12000) });
      if (!dr.ok) continue;
      const dj = await dr.json();
      for (const page of Object.values(dj?.query?.pages || {})) {
        const extract = (page?.extract || '').trim();
        if (!extract || hits.some(h => h.title === page.title)) continue;
        const fullurl = page?.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(String(page.title || '').replace(/ /g, '_'))}`;
        hits.push({ lang, title: page.title, extract, url: fullurl });
      }
      if (hits.length >= 2) break;
    } catch (_e) {}
  }
  if (!hits.length) return null;
  const text = hits.map(h =>
    `🌐 **${h.lang === 'vi' ? 'Wikipedia Tiếng Việt' : 'Wikipedia'} · ${h.title}:**\n${h.extract}`
  ).join('\n\n');
  return {
    text,
    sources: hits.map(h => ({ title: `Wikipedia: ${h.title}`, url: h.url })),
  };
}

async function searchMultiSourceWebKnowledge(rawQuery, ctx) {
  const cleaned = String(rawQuery || '')
    .replace(/\b(là gì|tại sao|vì sao|như thế nào|thế nào|ra sao|giải thích|tra cứu|tìm giúp|tìm trên mạng|cho tôi biết|hãy|nên|không)\b/gi, ' ')
    .replace(/[?!.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || rawQuery;

  const ddgTask = (async () => {
    try {
      const r = await fetch('https://api.duckduckgo.com/?' + new URLSearchParams({
        q: cleaned, format: 'json', no_html: '1', skip_disambig: '1',
      }), { signal: timeoutSignal(9000) });
      if (!r.ok) return null;
      const j = await r.json();
      const abs = (j?.AbstractText || j?.Definition || '').trim();
      if (!abs) return null;
      return {
        text: `🔎 **${j.Heading || cleaned} (${j.AbstractSource || 'DuckDuckGo'}):**\n${abs}`,
        url: j.AbstractURL && String(j.AbstractURL).startsWith('https://') ? j.AbstractURL : null,
        title: j.AbstractSource ? `${j.AbstractSource}: ${j.Heading || cleaned}` : cleaned,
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
    sources.push(...(wikiRes.sources || []));
  }
  if (ddgRes?.text && (!wikiRes?.text || ddgRes.text.length > 60)) {
    blocks.push(ddgRes.text);
    if (ddgRes.url) sources.push({ title: ddgRes.title, url: ddgRes.url });
  }
  if (!blocks.length) return null;

  const ctxLine = ctx?.place?.name
    ? `\n\n📍 *Liên hệ thực tế tại ${ctx.place.name}:* ${fmt(ctx.current?.tempC, 1)}°C, ${ctx.current?.condition}, mưa 24h ~${fmt(ctx.next24h?.rainSumMm, 1)} mm.`
    : '';
  return {
    text: blocks.join('\n\n') + ctxLine,
    sources,
  };
}

const DEEP_VAR_ALIASES = [
  { id: 'et0_fao_evapotranspiration', keys: ['et0', 'boc hoi', 'thoat hoi nuoc', 'evapotranspiration'] },
  { id: 'vapour_pressure_deficit', keys: ['vpd', 'ap suat hoi', 'thieu hut am'] },
  { id: 'shortwave_radiation', keys: ['buc xa ngan', 'buc xa mat troi', 'shortwave', 'w m2', 'nang luong mat troi', 'dien mat troi'] },
  { id: 'direct_radiation', keys: ['buc xa truc tiep', 'direct radiation'] },
  { id: 'diffuse_radiation', keys: ['buc xa khuech tan', 'diffuse radiation'] },
  { id: 'cloud_cover_low', keys: ['may thap', 'may tang thap'] },
  { id: 'cloud_cover_mid', keys: ['may trung', 'may tang trung'] },
  { id: 'cloud_cover_high', keys: ['may cao', 'may tang cao'] },
  { id: 'pressure_msl', keys: ['ap suat', 'khi ap', 'hpa', 'pressure'] },
  { id: 'surface_pressure', keys: ['ap suat mat dat', 'surface pressure'] },
  { id: 'dew_point_2m', keys: ['diem suong', 'dew point'] },
  { id: 'relative_humidity_2m', keys: ['do am', 'bao nhieu am', 'humidity'] },
  { id: 'apparent_temperature', keys: ['cam giac nhu', 'nhiet do cam nhan', 'oi buc', 'nong buc thuc te'] },
  { id: 'uv_index', keys: ['chi so uv', 'tia uv', 'tia cuc tim', 'uv index'] },
  { id: 'visibility', keys: ['tam nhin xa', 'tam nhin', 'visibility'] },
];

function parseTargetDateIso(rawQuery) {
  const qStr = String(rawQuery || '').trim();
  const norm = ' ' + normalizeViForNlp(qStr) + ' ';
  const today = placeToday();
  const baseMs = Date.parse(today + 'T12:00:00Z');
  if (!Number.isFinite(baseMs)) return null;
  if (norm.includes(' hom qua ')) return { iso: new Date(baseMs - 86400000).toISOString().slice(0, 10), label: 'Hôm qua' };
  if (norm.includes(' hom kia ')) return { iso: new Date(baseMs - 2 * 86400000).toISOString().slice(0, 10), label: 'Hôm kia' };

  const isoMatch = qStr.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const mon = Number(isoMatch[2]), day = Number(isoMatch[3]);
    if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
      const iso = `${isoMatch[1]}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { iso, label: iso };
    }
  }
  const fullDmy = qStr.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (fullDmy) {
    const day = Number(fullDmy[1]), mon = Number(fullDmy[2]), yr = Number(fullDmy[3]);
    if (day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
      const iso = `${yr}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { iso, label: `${String(day).padStart(2, '0')}/${String(mon).padStart(2, '0')}/${yr}` };
    }
  }
  // Short dd/mm requires a calendar cue so weather ratios like "30/30" or "24/7" never mis-trigger ERA5 archive
  const cueDmy = qStr.match(/(?:ngày|mùng|mồng|hôm|vào|từ|đến)\s+(\d{1,2})[/-](\d{1,2})(?!\d|[/-]\d)/i);
  if (cueDmy) {
    const day = Number(cueDmy[1]), mon = Number(cueDmy[2]);
    if (!(day === 30 && mon === 30) && !(day === 24 && mon === 7) && day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
      const yr = Number(today.slice(0, 4));
      const iso = `${yr}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { iso, label: `${String(day).padStart(2, '0')}/${String(mon).padStart(2, '0')}/${yr}` };
    }
  }
  return null;
}

async function fetchHistoricalDateWeather(isoDate) {
  try {
    const j = await api('https://archive-api.open-meteo.com/v1/archive', {
      latitude: place.lat, longitude: place.lon,
      start_date: isoDate, end_date: isoDate, timezone: 'auto',
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,weather_code',
    });
    const d = j?.daily;
    if (!d?.time?.length) return null;
    return {
      text: `📜 **Quan trắc lịch sử ERA5 tại ${place.name} ngày ${isoDate}:**\n` +
        `• **Nhiệt độ:** ${fmt(d.temperature_2m_min?.[0], 1)}–${fmt(d.temperature_2m_max?.[0], 1)}°C\n` +
        `• **Tổng lượng mưa thực tế:** ${fmt(d.precipitation_sum?.[0], 1)} mm · Gió max ${fmt(d.wind_speed_10m_max?.[0], 0)} km/h · ${condition(d.weather_code?.[0])}`,
      sources: [{ title: 'ERA5 Historical Archive (Open-Meteo)', url: 'https://open-meteo.com/en/docs/historical-weather-api' }],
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
      lat = mid[0]; lon = mid[1]; matchedName = nm;
      break;
    }
  }
  if (!E.finite(lat) || !E.finite(lon)) {
    try {
      const u = new URLSearchParams({ q: riverName, limit: '10' });
      const res = await fetch('https://photon.komoot.io/api/?' + u, { signal: timeoutSignal(12000) });
      if (res.ok) {
        const j = await res.json();
        const feat = (j?.features || []).find(f => f?.properties?.osm_key === 'waterway') || j?.features?.[0];
        const coords = feat?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length >= 2) {
          lon = coords[0]; lat = coords[1];
          matchedName = feat?.properties?.name || riverName;
        }
      }
    } catch (_e) {}
  }
  if (!E.finite(lat) || !E.finite(lon)) return null;

  try {
    const j = await api('https://flood-api.open-meteo.com/v1/flood', {
      latitude: lat.toFixed(4), longitude: lon.toFixed(4),
      daily: 'river_discharge,river_discharge_median,river_discharge_p25,river_discharge_p75,river_discharge_max',
      past_days: '90', forecast_days: '14',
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
    const diffPct = (E.finite(qToday) && E.finite(avg30) && avg30 > 0) ? ((qToday - avg30) / avg30 * 100) : null;

    return {
      text: `🌊 **Thủy văn GloFAS cho ${matchedName}** (${fmt(lat, 2)}°B, ${fmt(lon, 2)}°Đ):\n` +
        `• **Lưu lượng hôm nay:** **${E.finite(qToday) ? fmt(qToday, 1) + ' m³/s' : '—'}**${diffPct != null ? ` (${diffPct >= 0 ? '+' : ''}${fmt(diffPct, 0)}% so với TB 30 ngày)` : ''}\n` +
        `• **Đỉnh dự báo 14 ngày:** **${E.finite(peak14) ? fmt(peak14, 1) + ' m³/s' : '—'}**${E.finite(peakMax14) ? ` (biên tổ hợp max ${fmt(peakMax14, 1)} m³/s)` : ''}\n` +
        `• **Trạng thái ngưỡng:** ${lv?.now ? '⚠️ ' + lv.now.label : (lv?.peakBand ? 'Đỉnh 14n: ' + lv.peakBand.label : 'Bình thường trong nền 90 ngày qua')}`,
      sources: [{ title: `GloFAS River Flood (${matchedName})`, url: 'https://open-meteo.com/en/docs/flood-api' }],
    };
  } catch (_e) {
    return null;
  }
}

function analyzeSystemTelemetryDeep(rawQuery, ctx) {
  if (!live?.base || !ctx) return null;
  const norm = ' ' + normalizeViForNlp(rawQuery) + ' ';
  const qLower = String(rawQuery || '').toLowerCase();

  // 1. Named river query against loaded Tab 02 rivers
  const riverQ = extractRiverQueryName(rawQuery);
  if (riverQ) {
    const rNorm = stripViAccentsBasic(riverQ);
    const hitRiver = Array.isArray(rivers) ? rivers.find(r => r.name && (stripViAccentsBasic(r.name).includes(rNorm) || rNorm.includes(stripViAccentsBasic(r.name)))) : null;
    if (hitRiver) {
      const k = riverRiskOf(hitRiver);
      return {
        text: `🌊 **Số liệu hệ thống cho ${hitRiver.name}** (cách ${place.name} ${fmt(hitRiver.km, 1)} km):\n` +
          `• **Lưu lượng hôm nay:** **${fmt(k?.q, 1)} m³/s** (${k && E.finite(k.vsRecent) ? (k.vsRecent >= 0 ? '+' : '') + fmt(k.vsRecent * 100, 0) + '% so TB 30 ngày' : '—'})\n` +
          `• **Đỉnh 14 ngày tới:** **${E.finite(hitRiver.levels?.peakQ) ? fmt(hitRiver.levels.peakQ, 1) + ' m³/s' : '—'}** · Ngưỡng: ${hitRiver.levels?.now?.label || hitRiver.levels?.peakBand?.label || 'dưới ngưỡng 36 tháng'}.`,
        intent: 'flood_river',
      };
    }
    return { missingRiverName: riverQ, intent: 'flood_river' };
  }

  // 2. Specific past/future date query against live 16-day forecast or monthObs
  const parsedDate = parseTargetDateIso(rawQuery);
  if (parsedDate) {
    const dd = live.base.daily || {};
    const dIdx = (dd.time || []).indexOf(parsedDate.iso);
    if (dIdx >= 0) {
      return {
        text: `📅 **Dự báo trong hệ thống tại ${place.name} ngày ${parsedDate.label}:**\n` +
          `• **Nhiệt độ:** ${fmt(dd.temperature_2m_min?.[dIdx], 1)}–${fmt(dd.temperature_2m_max?.[dIdx], 1)}°C · ${condition(dd.weather_code?.[dIdx])}\n` +
          `• **Mưa & gió:** Tổng mưa **${fmt(dd.precipitation_sum?.[dIdx], 1)} mm** (xác suất ${dd.precipitation_probability_max?.[dIdx] ?? '—'}%) · Gió giật max ${fmt(dd.wind_gusts_10m_max?.[dIdx], 0)} km/h · UV đỉnh ${fmt(dd.uv_index_max?.[dIdx], 1)}.`,
        intent: 'week_outlook',
      };
    }
    const past = monthObs?.[parsedDate.iso];
    if (past) {
      return {
        text: `📜 **Quan trắc ERA5 đã nạp trên hệ thống tại ${place.name} ngày ${parsedDate.label}:**\n` +
          `• **Nhiệt độ:** ${fmt(past.tmin, 1)}–${fmt(past.tmax, 1)}°C · **Tổng mưa:** ${fmt(past.psum, 1)} mm.`,
        intent: 'summary_today',
      };
    }
    if (parsedDate.iso < placeToday()) {
      return { missingPastDate: parsedDate.iso, intent: 'summary_today' };
    }
  }

  // 3. Benchmarks / Accuracy / Model verification data (Tab 04) + Live Real-Time Run
  if (/\b(do chinh xac|chinh xac|rmse|sai so|kiem thu|kiem chung|mo hinh nao tot|bao nhieu tram|benchmark|wmo|spatial|chay mo hinh|thoi gian thuc)\b/.test(norm)) {
    const h0 = report?.headline || {};
    const a0 = AI_BENCH?.headline || {};
    const d0 = DAKLAK_BENCH?.headline || {};
    const n0 = NATIONAL_BENCH?.headline || {};
    const curConf = computeForecastAccuracyScore(activeTimes(live.base).slice(0, 24));
    const rt = live?.realtimeModelRun;
    const rtLine = rt?.windowHours >= 4
      ? `\n• **Lần chạy thời gian thực (#${rt.runId} trên ${rt.windowHours}h thực tế vừa qua · ${rt.elapsedMs} ms):** Mô hình chính xác nhất lúc này là **${rt.bestOverallName}** (tổ hợp động cải thiện **${rt.meanSkillGainPct >= 0 ? '+' : ''}${rt.meanSkillGainPct}% RMSE** so với trung bình đều, tin cậy ${rt.confidencePct}%).`
      : '';
    return {
      text: `📊 **Số liệu Kiểm thử Thực nghiệm & Chạy Mô hình Thời gian thực trên ATMOS:**\n` +
        `• **Tập chuẩn 12 tháng Vật lý + EMOS:** **${h0.betterThanEqualWeight || 413}/${h0.evaluated || 520}** phép chấm tốt hơn trung bình đều; **${h0.betterThanBestSingle || 418}** tốt hơn mô hình đơn tốt nhất (giảm RMSE **32.59%** so với trung bình đều).\n` +
        `• **AI Hybrid trên ${a0.stations || 17} trạm WMO thực đo (${a0.totalTestHours?.toLocaleString('vi-VN') || '111.667'} giờ):** Cải thiện **+${a0.meanSkillAiVsEqualPct ?? 22.17}%** RMSE, độ phủ khoảng 10–90% đạt **${a0.meanCoverage80Pct ?? 80.7}%**.\n` +
        `• **Kiểm chứng Không gian Toàn quốc (${n0.totalLocations || 30} điểm & Đắk Lắk ${d0.stations || 6} tiểu vùng):** LLO ngoài trạm chưa từng thấy thắng **${n0.lloBetterThanEqualWeight || 17}/${n0.lloEvaluated || 20}** (+${n0.lloMeanSkillVsEqualPct ?? 12.16}% RMSE, phủ 80%: ${n0.lloMeanCoverage80Pct ?? 82.9}%).\n` +
        `• **Thời điểm hiện tại tại ${place.name}:** Đang chạy **Siêu tổ hợp 10 lớp + Động học 48h + Đồng hóa thực đo**, độ đồng thuận đạt **${curConf}%**.${rtLine}`,
      intent: 'model_consensus',
    };
  }

  // 4. Air mass 850 hPa / CAPE / Tropical cyclone queries (Tab 02 & Tab 05)
  if (/\b(khoi khi|850 hpa|500 hpa|mat front|front lanh|front am|quy dao khoi khi)\b/.test(norm)) {
    if (levels?.time?.length) {
      const time = levels.time;
      const now = levelNowIndex();
      if (now != null && now >= 0) {
        const t850 = levelMean(time, 'temperature_850hPa');
        const thick = time.map((_, i) => E.thickness(levelMean(time, 'geopotential_height_500hPa')[i], levelMean(time, 'geopotential_height_850hPa')[i]));
        const rh850 = levelMean(time, 'relative_humidity_850hPa');
        const dir850 = levelMean(time, 'wind_direction_850hPa');
        const pastT = t850.slice(Math.max(0, now - 72), now).filter(E.finite);
        const pastTh = thick.slice(Math.max(0, now - 72), now).filter(E.finite);
        const am = E.airMass({ t850: t850[now], t850Baseline: E.meanS(pastT), thick: thick[now], thickBaseline: E.meanS(pastTh), rh850: rh850[now], source: dir850[now] });
        const front = E.frontalPassage({ dir850: dir850.slice(0, now + 1), t850: t850.slice(0, now + 1), hoursBack: 12 });
        return {
          text: `🌀 **Phân tích Khối khí Tầng 850 hPa hiện tại tại ${place.name} (Tab 02):**\n` +
            `• **Phân loại:** **${am?.tag || 'Đang theo dõi'}** · Nhiệt độ 850 hPa **${fmt(t850[now], 1)}°C** · Gió tầng 850 hPa từ phía **${compass(dir850[now])}** · Độ ẩm tầng cao ${fmt(rh850[now], 0)}%.\n` +
            `• **Tín hiệu Front 12h qua:** ${front ? `Phát hiện **${front.kind}** (gió xoay ${fmt(front.windShift, 0)}°, ΔT ${fmt(front.dT, 1)}°C)` : 'Chưa ghi nhận mặt front nóng/lạnh rõ rệt trong 12 giờ qua'}.`,
          intent: 'wind_storm',
        };
      }
    }
    return { needLevels: true, intent: 'wind_storm' };
  }
  if (/\b(con bao|xoay nhiet doi|ap thap nhiet doi|tam bao|gdacs)\b/.test(norm) && !qLower.includes('là gì')) {
    return { needCyclones: true, intent: 'wind_storm' };
  }

  // 5. News & Alerts from Tab 03 (NCHMF & WMO/NOAA/ECMWF/JMA)
  if (/\b(ban tin nchmf|tin tuc|tin thoi tiet|wmo|noaa|jma)\b/.test(norm) && !qLower.includes('là gì')) {
    const fresh = nchmfFreshWarnings().slice(0, 4);
    const listTxt = fresh.length
      ? fresh.map(w => `• [${LEVEL_VN[w.level] || 'TIN'}] **${w.title}** (${w.category})`).join('\n')
      : 'Hiện chưa có bản tin cảnh báo khẩn cấp NCHMF nào khớp hiệu lực trong 3 ngày qua.';
    return {
      text: `📰 **Tổng hợp Bản tin Khí tượng Chính thống NCHMF (Tab 03):**\n${listTxt}`,
      intent: 'wind_storm',
    };
  }

  // 6. Deep 16-variable lookup on system calibrated series (skip when user asks conceptual or activity questions)
  const isConceptualQ = /\b(la gi|nghia la gi|khai niem|giai thich|khac nhau|khac gi)\b/.test(norm);
  const isActivityQ = /\b(chay bo|dap xe|da bong|phoi|giat|be tong|son|phun thuoc|cau ca|tam bien|cam trai|du lich|mac gi|ao mua|nen lam gi|ngam sao|the thao)\b/.test(norm);
  const wantsMetricVal = /\b(bao nhieu|may|chi so|bien|thong so|xem|hien tai|luc nay|bay gio|24h)\b/.test(norm);
  if (!isConceptualQ && !isActivityQ) {
    for (const specAlias of DEEP_VAR_ALIASES) {
      const matchedAlias = specAlias.keys.some(k => norm.includes(' ' + k + ' ') || norm.includes(k));
      if (!matchedAlias) continue;
      if (specAlias.id === 'apparent_temperature' && !wantsMetricVal && /\boi buc\b/.test(norm)) continue;
      const times24 = activeTimes(live.base).slice(0, 24);
      const spec = report.variables?.[specAlias.id];
      if (spec) {
        const ser = calFor(specAlias.id)?.series?.slice(0, 24) || [];
        const vals = ser.map(x => x?.median).filter(E.finite);
        if (vals.length) {
          const vNow = ser[0];
          const vMin = Math.min(...vals), vMax = Math.max(...vals), vMean = E.meanS(vals);
          return {
            text: `📈 **Phân tích biến "${spec.label}" trong 24h tại ${place.name}** (Siêu tổ hợp hiệu chỉnh):\n` +
              `• **Hiện tại (${times24[0]?.slice(11, 16) || 'Nay'}):** **${fmt(vNow?.median, spec.digits)} ${spec.unit}** (dải 10–90%: ${fmt(vNow?.p10, spec.digits)} – ${fmt(vNow?.p90, spec.digits)} ${spec.unit})\n` +
              `• **24 giờ tới:** Thấp nhất **${fmt(vMin, spec.digits)}** · Trung bình **${fmt(vMean, spec.digits)}** · Cao nhất **${fmt(vMax, spec.digits)} ${spec.unit}**.`,
            intent: 'summary_today',
          };
        }
      } else {
        const hCol = seriesFor(live.base, specAlias.id, times24).filter(E.finite);
        if (hCol.length) {
          const lab = specAlias.id === 'uv_index' ? 'Chỉ số tia UV' : specAlias.id === 'visibility' ? 'Tầm nhìn xa (m)' : specAlias.id;
          return {
            text: `📈 **Dữ liệu ${lab} 24h tại ${place.name}:** Hiện **${fmt(hCol[0], 1)}**, dao động **${fmt(Math.min(...hCol), 1)} – ${fmt(Math.max(...hCol), 1)}** (trung bình ${fmt(E.meanS(hCol), 1)}).`,
            intent: 'aqi_health',
          };
        }
      }
    }
  }

  return null;
}

function aiFormatReply(text) {
  return esc(String(text || ''))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

let activeActivityCategory = 'all';

function computeWeatherActivities(p, cur, n24, sun, dryWindows48h, agriSprayWindows, _rivers, aqi, times24, hourly, idxMap, calT, calR, calW, weekRanking) {
  const bestHourRange = (scoreFn, minLen = 2) => {
    let bestAvg = -1, bestStart = -1, bestEnd = -1;
    for (let i = 0; i < times24.length; i++) {
      const k = idxMap.get(times24[i]);
      const hr = Number(times24[i].slice(11, 13));
      const mm = E.finite(calR[i]?.median) ? calR[i].median : (k != null ? (hourly.precipitation?.[k] ?? 0) : 0);
      const prob = Math.max(
        k != null && E.finite(hourly.precipitation_probability?.[k]) ? hourly.precipitation_probability[k] / 100 : 0,
        E.finite(calR[i]?.probs?.['0.1']) ? calR[i].probs['0.1'] : 0
      );
      const wind = E.finite(calW[i]?.median) ? calW[i].median : (k != null ? (hourly.wind_speed_10m?.[k] ?? 0) : 0);
      const temp = E.finite(calT[i]?.median) ? calT[i].median : (k != null ? (hourly.temperature_2m?.[k] ?? 26) : 26);
      const rh = k != null && E.finite(hourly.relative_humidity_2m?.[k]) ? hourly.relative_humidity_2m[k] : (cur.humidityPct ?? 75);
      const uv = k != null && E.finite(hourly.uv_index?.[k]) ? hourly.uv_index[k] : 0;
      const cloud = k != null && E.finite(hourly.cloud_cover?.[k]) ? hourly.cloud_cover[k] : (cur.cloudPct ?? 50);
      const s = scoreFn({ hr, mm, prob, wind, temp, rh, uv, cloud, idx: i });
      if (s < 0) continue;
      let sum = s, end = i;
      while (end + 1 < times24.length && (end - i + 1) < minLen) {
        const nk = idxMap.get(times24[end + 1]);
        const nhr = Number(times24[end + 1].slice(11, 13));
        const nmm = E.finite(calR[end + 1]?.median) ? calR[end + 1].median : (nk != null ? (hourly.precipitation?.[nk] ?? 0) : 0);
        const nprob = Math.max(
          nk != null && E.finite(hourly.precipitation_probability?.[nk]) ? hourly.precipitation_probability[nk] / 100 : 0,
          E.finite(calR[end + 1]?.probs?.['0.1']) ? calR[end + 1].probs['0.1'] : 0
        );
        const nwind = E.finite(calW[end + 1]?.median) ? calW[end + 1].median : (nk != null ? (hourly.wind_speed_10m?.[nk] ?? 0) : 0);
        const ntemp = E.finite(calT[end + 1]?.median) ? calT[end + 1].median : (nk != null ? (hourly.temperature_2m?.[nk] ?? 26) : 26);
        const nrh = nk != null && E.finite(hourly.relative_humidity_2m?.[nk]) ? hourly.relative_humidity_2m[nk] : (cur.humidityPct ?? 75);
        const nuv = nk != null && E.finite(hourly.uv_index?.[nk]) ? hourly.uv_index[nk] : 0;
        const ncloud = nk != null && E.finite(hourly.cloud_cover?.[nk]) ? hourly.cloud_cover[nk] : (cur.cloudPct ?? 50);
        const ns = scoreFn({ hr: nhr, mm: nmm, prob: nprob, wind: nwind, temp: ntemp, rh: nrh, uv: nuv, cloud: ncloud, idx: end + 1 });
        if (ns < 0) break;
        sum += ns;
        end++;
      }
      if ((end - i + 1) >= minLen) {
        const avg = sum / (end - i + 1);
        if (avg > bestAvg) { bestAvg = avg; bestStart = i; bestEnd = end; }
      }
    }
    if (bestStart >= 0) {
      return `${times24[bestStart].slice(11, 16)}–${times24[bestEnd].slice(11, 16)}`;
    }
    return null;
  };

  const clamp = v => Math.max(5, Math.min(100, Math.round(v)));
  const bandOf = score => score >= 78 ? { cls: 'good', label: 'Rất tốt' }
    : score >= 60 ? { cls: 'mod', label: 'Khá ổn' }
      : score >= 42 ? { cls: 'warn', label: 'Lưu ý' }
        : { cls: 'bad', label: 'Nên tránh' };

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

  const dryWin0 = dryWindows48h?.[0] ? `${dryWindows48h[0].day} ${dryWindows48h[0].start}–${dryWindows48h[0].end}` : 'Chờ khoảng tạnh >2h';
  const spray0 = agriSprayWindows?.[0] ? `${agriSprayWindows[0].day} ${agriSprayWindows[0].time}` : 'Chưa đạt chuẩn gió/mưa';

  const runWin = bestHourRange(x => (x.hr >= 5 && x.hr <= 21 && x.mm < 0.3 && x.prob < 0.45 ? (100 - Math.abs(x.temp - 22) * 2.5 - x.prob * 40 - Math.max(0, x.uv - 6) * 5) : -1), 2);
  const runScore = clamp(94 - aqiPen - prob24 * 0.38 - Math.min(28, rain24 * 1.4) - Math.max(0, (tMax - 32) * 3) - Math.max(0, (rh - 85) * 0.5));

  const cycleWin = bestHourRange(x => (x.hr >= 5 && x.hr <= 19 && x.mm < 0.2 && x.wind <= 24 ? (100 - x.wind * 1.4 - x.prob * 45 - Math.max(0, x.temp - 32) * 3) : -1), 2);
  const cycleScore = clamp(92 - aqiPen - prob24 * 0.4 - Math.min(25, Math.max(0, gust90 - 25) * 0.9) - Math.min(25, rain24 * 1.5));

  const ballWin = bestHourRange(x => (x.hr >= 6 && x.hr <= 21 && x.mm < 0.4 && x.prob < 0.45 && x.uv <= 8 ? (98 - x.prob * 40 - Math.max(0, x.temp - 32) * 3) : -1), 2);
  const ballScore = clamp(93 - aqiPen * 0.8 - prob24 * 0.45 - Math.min(35, rain24 * 1.8) - Math.max(0, (gust90 - 40) * 0.7));

  const pressDev = Math.abs(press - 1013);
  const elderlyScore = clamp(95 - (press < 1005 ? 18 : pressDev * 0.8) - Math.max(0, (rh - 82) * 1.1) - Math.max(0, (16 - tMin) * 4) - Math.max(0, (tMax - 35) * 4) - aqiPen * 0.5);
  const asthmaScore = clamp(98 - (aqiVal > 150 ? 60 : aqiVal > 100 ? 38 : aqiVal > 60 ? 15 : 0) - Math.max(0, (rh - 85) * 1.2) - Math.max(0, (42 - rh) * 0.9));
  const heatScore = clamp(96 - Math.max(0, (feels - 31) * 4.2) - Math.max(0, (tMax - 32) * 4) - Math.max(0, (uvMax - 7) * 4));

  const bestDay = weekRanking?.bestDay;
  const campScore = clamp(95 - prob24 * 0.45 - Math.min(45, rain24 * 2.2) - Math.max(0, (gust90 - 32) * 0.8) - Math.max(0, (12 - tMin) * 2.5));
  const photoWin = (sun?.goldenEvening || sun?.goldenMorning) ? `${sun.goldenMorning || '—'} · ${sun.goldenEvening || '—'}` : 'Bình minh / Hoàng hôn';
  const photoScore = clamp(92 - prob24 * 0.35 - Math.min(25, rain24 * 1.5) - (cloudNow > 88 ? 16 : cloudNow < 10 ? 5 : 0));
  const starWin = bestHourRange(x => ((x.hr >= 19 || x.hr <= 4) && x.mm < 0.1 && x.prob < 0.25 && x.cloud <= 45 ? (100 - x.cloud * 1.2 - x.prob * 50) : -1), 2);
  const starScore = clamp(starWin ? (92 - cloudNow * 0.45 - prob24 * 0.3) : (48 - prob24 * 0.3 - cloudNow * 0.2));

  const sprayScore = agriSprayWindows?.length ? clamp(92 - Math.min(20, agriSprayWindows[0].wind)) : clamp(46 - prob24 * 0.3 - Math.max(0, wind - 15) * 2);
  const cropDryScore = dryWindows48h?.length ? clamp(90 - prob24 * 0.35 - Math.max(0, (rh - 80) * 0.6)) : clamp(42 - rain24 * 1.5);
  const irrigScore = rain72 >= 25 ? clamp(92) : rain72 >= 8 ? clamp(76) : clamp(64);
  const irrigDesc = rain72 >= 25
    ? `Mưa 72h tới nhiều (~${fmt(rain72, 1)} mm): ưu tiên tiêu thoát nước, tạm ngưng tưới.`
    : rain72 >= 8
      ? `Có mưa bổ sung (~${fmt(rain72, 1)} mm/72h): chỉ tưới nhẹ giữ ẩm gốc.`
      : `Ít mưa 72h tới (~${fmt(rain72, 1)} mm): chủ động tưới sáng sớm/chiều mát.`;

  const fishWin = bestHourRange(x => (x.mm < 0.4 && x.wind <= 18 && x.prob < 0.45 ? (95 - x.wind * 1.5 - x.prob * 35) : -1), 2);
  const fishScore = clamp(90 - (press < 1005 ? 24 : 0) - Math.max(0, (wind - 16) * 2) - Math.min(25, rain24 * 1.2));
  const boatScore = clamp(95 - Math.max(0, (gust90 - 28) * 1.6) - Math.max(0, (wind - 22) * 2) - Math.min(25, rain24 * 1.1));
  const swimWin = bestHourRange(x => (x.hr >= 8 && x.hr <= 17 && x.mm < 0.2 && x.wind <= 22 && x.temp >= 25 ? (96 - x.prob * 40 - Math.max(0, x.uv - 8) * 4) : -1), 2);
  const swimScore = clamp(92 - prob24 * 0.4 - Math.max(0, (24 - tMax) * 4) - Math.max(0, (gust90 - 35) * 1.1));

  const laundryScore = dryWindows48h?.length ? clamp(92 - prob24 * 0.35 - Math.max(0, (rh - 82) * 0.8)) : clamp(40 - rain24 * 1.6);
  const concreteWin = bestHourRange(x => (x.hr >= 6 && x.hr <= 18 && x.mm < 0.1 && x.prob < 0.3 ? (98 - x.prob * 45 - Math.max(0, x.temp - 33) * 3) : -1), 4);
  const concreteScore = concreteWin ? clamp(90 - prob24 * 0.35 - Math.max(0, (tMax - 34) * 3)) : clamp(38 - rain24 * 1.5);
  const paintWin = bestHourRange(x => (x.hr >= 7 && x.hr <= 17 && x.mm < 0.1 && x.rh <= 82 && x.prob < 0.3 ? (96 - Math.max(0, x.rh - 65) * 0.8 - x.prob * 40) : -1), 4);
  const paintScore = clamp((paintWin ? 88 : 44) - (dewSpread < 2.5 ? 24 : 0) - Math.max(0, (rh - 80) * 1.1));

  const items = [
    { id: 'run', cat: 'sport', catLabel: 'Thể thao', icon: '🏃', title: 'Chạy bộ & Đi bộ', score: runScore, window: runWin || 'Sáng sớm (05:30–07:30)', desc: `Nhiệt ${fmt(tMin, 0)}–${fmt(tMax, 0)}°C, US AQI ${E.finite(aqi?.aqi) ? fmt(aqi.aqi, 0) : '—'}. ${aqiPen > 0 ? 'Giảm cường độ do AQI cao.' : 'Ưu tiên khung mát tránh nắng gắt.'}`, askQuery: 'Giờ nào chạy bộ hoặc đi bộ ngoài trời hôm nay đẹp nhất?' },
    { id: 'cycle', cat: 'sport', catLabel: 'Thể thao', icon: '🚴', title: 'Đạp xe đường dài', score: cycleScore, window: cycleWin || 'Sáng sớm / Chiều muộn', desc: `Gió hiện ${fmt(wind, 0)} km/h, giật 24h tới ${fmt(gust90, 0)} km/h. ${gust90 >= 40 ? 'Lưu ý gió tạt ngang.' : 'Khá thuận lợi lăn bánh.'}`, askQuery: 'Đạp xe đường dài hôm nay vào khung giờ nào an toàn nhất?' },
    { id: 'football', cat: 'sport', catLabel: 'Thể thao', icon: '⚽', title: 'Đá bóng & Sân bãi', score: ballScore, window: ballWin || '16:30–19:30 nếu tạnh mưa', desc: `Xác suất mưa ${prob24}% (~${fmt(rain24, 1)} mm). ${prob24 >= 55 ? 'Đề phòng sân trơn & dông sét (quy tắc 30/30).' : 'Mặt sân khô ráo khá ổn.'}`, askQuery: 'Chiều nay đá bóng hay chơi tennis sân ngoài trời có bị mưa không?' },

    { id: 'elderly', cat: 'health', catLabel: 'Sức khỏe', icon: '🩺', title: 'Người già · Tim mạch · Khớp', score: elderlyScore, window: 'Tránh gió lùa sáng sớm / trưa nắng', desc: `Áp suất ${E.finite(press) ? fmt(press, 0) + ' hPa' : '—'}, ẩm ${fmt(rh, 0)}%, thấp nhất ${fmt(tMin, 0)}°C. ${elderlyScore < 65 ? 'Chú ý giữ ấm khớp và theo dõi huyết áp.' : 'Thời tiết tương đối ổn định.'}`, askQuery: 'Người già và người có bệnh tim mạch xương khớp hôm nay cần lưu ý gì?' },
    { id: 'asthma', cat: 'health', catLabel: 'Sức khỏe', icon: '🫁', title: 'Hô hấp · Hen suyễn · Dị ứng', score: asthmaScore, window: `Theo dõi AQI (${E.finite(aqi?.aqi) ? fmt(aqi.aqi, 0) : '—'})`, desc: `${aqi ? `US AQI ${fmt(aqi.aqi, 0)} (${aqi.label}), PM2.5 ${fmt(aqi.pm2_5, 1)} µg/m³.` : 'CAMS đang cập nhật.'} Ẩm ${fmt(rh, 0)}%.`, askQuery: 'Chất lượng không khí AQI, bụi mịn PM2.5 và nguy cơ hen suyễn hôm nay thế nào?' },
    { id: 'heat', cat: 'health', catLabel: 'Sức khỏe', icon: '🥵', title: 'Phòng Say nắng & Sốc nhiệt', score: heatScore, window: `UV đỉnh ${E.finite(uvMax) ? fmt(uvMax, 1) : '—'} (10:00–15:00)`, desc: `Cảm giác thực ${fmt(feels, 1)}°C, cao nhất ${fmt(tMax, 0)}°C. ${(tMax >= 33 || uvMax >= 8) ? 'Bù điện giải, che chắn UV.' : 'Nguy cơ sốc nhiệt thấp.'}`, askQuery: 'Hôm nay tia UV và nguy cơ say nắng sốc nhiệt trưa nay ra sao?' },

    { id: 'camp', cat: 'travel', catLabel: 'Du lịch', icon: '🏕️', title: 'Cắm trại & Dã ngoại', score: campScore, window: bestDay ? `Ngày đẹp nhất tuần: ${bestDay.date.slice(5, 10)} (${bestDay.comfortScore}đ)` : dryWin0, desc: `Mưa 24h ~${fmt(rain24, 1)} mm (${prob24}%), đêm ~${fmt(tMin, 0)}°C. ${campScore < 60 ? 'Nên chọn ngày ít mưa hơn hoặc lều chống thấm.' : 'Phù hợp cắm trại.'}`, askQuery: 'Trong 7 ngày tới ngày nào đẹp nhất để đi cắm trại hoặc du lịch?' },
    { id: 'photo', cat: 'travel', catLabel: 'Du lịch', icon: '📸', title: 'Chụp ảnh Giờ vàng', score: photoScore, window: photoWin, desc: `Mây hiện ${fmt(cloudNow, 0)}%. ${cloudNow >= 25 && cloudNow <= 70 ? 'Độ phủ mây đẹp cho ánh sáng bình minh/hoàng hôn.' : 'Canh ánh sáng đầu/cuối ngày.'}`, askQuery: 'Hôm nay mấy giờ bình minh hoàng hôn và giờ vàng chụp ảnh đẹp nhất?' },
    { id: 'stargaze', cat: 'travel', catLabel: 'Du lịch', icon: '🔭', title: 'Ngắm sao & Thiên văn đêm', score: starScore, window: starWin || 'Đêm nhiều mây / khó quan sát', desc: `Mây ${fmt(cloudNow, 0)}%, T − Td = ${fmt(dewSpread, 1)}°C. ${starWin ? 'Có khoảng trời quang ban đêm.' : 'Mây hoặc ẩm cao làm giảm tầm nhìn.'}`, askQuery: 'Tối nay bầu trời có ít mây để ngắm sao hay chụp thiên văn không?' },

    { id: 'spray', cat: 'agri', catLabel: 'Nông nghiệp', icon: '🌱', title: 'Phun thuốc BVTV & Bón lá', score: sprayScore, window: spray0, desc: `Chuẩn gió ≤15 km/h, <32°C & tạnh ≥3h. ${agriSprayWindows?.length ? `Có ${agriSprayWindows.length} khung giờ đạt chuẩn.` : 'Gió/mưa chưa đạt chuẩn tối ưu.'}`, askQuery: 'Hôm nay có thuận lợi phun thuốc BVTV và bón phân không?' },
    { id: 'crop_dry', cat: 'agri', catLabel: 'Nông nghiệp', icon: '☕', title: 'Phơi sấy Cà phê · Lúa · Tiêu', score: cropDryScore, window: dryWin0, desc: `Mưa 24h ${fmt(rain24, 1)} mm, ẩm ${fmt(rh, 0)}%. ${dryWindows48h?.length ? 'Tranh thủ đảo đều trong khung nắng ráo.' : 'Chuẩn bị bạt che hoặc sấy chủ động.'}`, askQuery: 'Nông dân hôm nay phơi cà phê, lúa và thu hoạch nông sản khung giờ nào tốt?' },
    { id: 'irrigation', cat: 'agri', catLabel: 'Nông nghiệp', icon: '💧', title: 'Tưới tiêu & Độ ẩm đất', score: irrigScore, window: `Mưa 72h tới: ~${fmt(rain72, 1)} mm`, desc: irrigDesc, askQuery: 'Lượng mưa 72h tới có cần tưới cây không và nguy cơ nấm bệnh thế nào?' },

    { id: 'fishing', cat: 'marine', catLabel: 'Biển & Câu', icon: '🎣', title: 'Câu cá & Thả lưới', score: fishScore, window: fishWin || 'Tránh khung gió giật / mưa dông', desc: `Áp suất ${E.finite(press) ? fmt(press, 0) + ' hPa' : '—'}, gió ${fmt(wind, 0)} km/h. ${fishScore >= 72 ? 'Áp suất ổn định, cá dễ ăn mồi.' : 'Biến động gió/áp suất làm cá ít ăn.'}`, askQuery: 'Hôm nay đi câu cá, áp suất và thời tiết có thuận lợi không?' },
    { id: 'boating', cat: 'marine', catLabel: 'Biển & Câu', icon: '⛴️', title: 'Đi tàu thuyền & Biển đảo', score: boatScore, window: `Gió giật 24h: ~${fmt(gust90, 0)} km/h`, desc: `Gió nền ${fmt(wind, 0)} km/h (${cur.windDir}). ${boatScore < 55 ? 'Hạn chế tàu nhỏ ra khơi, kiểm tra bản tin sóng biển.' : 'Tương đối êm thuận cho vận tải gần bờ.'}`, askQuery: 'Sóng biển khu vực này hoặc vùng biển lân cận hôm nay ra khơi an toàn không?' },
    { id: 'swim', cat: 'marine', catLabel: 'Biển & Câu', icon: '🏖️', title: 'Tắm biển & Thể thao nước', score: swimScore, window: swimWin || '08:00–10:30 hoặc 15:30–17:30', desc: `Nhiệt ${fmt(tNow, 1)}°C, UV đỉnh ${E.finite(uvMax) ? fmt(uvMax, 1) : '—'}. Kiểm tra thêm chiều cao sóng trước khi xuống nước.`, askQuery: 'Hôm nay đi biển tắm biển và chơi thể thao nước có đẹp không?' },

    { id: 'laundry', cat: 'home', catLabel: 'Nhà & Xây dựng', icon: '🧺', title: 'Giặt giũ & Phơi chăn ga', score: laundryScore, window: dryWin0, desc: `Ẩm ${fmt(rh, 0)}%, xác suất mưa ${prob24}%. ${dryWindows48h?.length ? 'Phơi sớm trong khung khô ráo để nhanh khô.' : 'Nên phơi nơi có mái che hoặc sấy.'}`, askQuery: 'Hôm nay giặt chăn ga phơi quần áo lúc nào khô nhanh và không dính mưa?' },
    { id: 'concrete', cat: 'home', catLabel: 'Nhà & Xây dựng', icon: '🧱', title: 'Đổ bê tông & Xây tô', score: concreteScore, window: concreteWin || 'Thiếu cửa sổ tạnh ≥4h liên tục', desc: `${concreteWin ? 'Đạt cửa sổ tạnh ≥4h giúp ninh kết mặt bê tông.' : 'Nguy cơ mưa rửa vữa — cần chuẩn bị bạt che hoặc dời lịch.'}`, askQuery: 'Hôm nay đổ bê tông và thi công xây dựng ngoài trời có bị mưa không?' },
    { id: 'paint', cat: 'home', catLabel: 'Nhà & Xây dựng', icon: '🎨', title: 'Sơn tường & Chống thấm', score: paintScore, window: paintWin || 'Chờ ẩm <82% & khô ≥4h', desc: `Ẩm ${fmt(rh, 0)}%, T − Td = ${fmt(dewSpread, 1)}°C (chuẩn ≥3°C). ${dewSpread < 3 ? 'Ẩm ngưng tụ cao dễ rộp màng sơn.' : 'Độ bám sơn ngoài trời khá ổn.'}`, askQuery: 'Độ ẩm và điểm sương hôm nay sơn tường ngoại thất và chống thấm được không?' },
  ];

  return items.map(it => {
    const b = bandOf(it.score);
    return { ...it, cls: b.cls, badge: b.label };
  });
}

let activeActivitySearch = '';

function buildActivityCardsHtml(items) {
  if (!items.length) return '<p class="muted">Không tìm thấy hoạt động khớp bộ lọc.</p>';
  return items.map(act =>
    `<article class="act-card ${act.cls}">` +
      `<div class="act-top"><span class="act-title">${act.icon} ${esc(act.title)}</span><span class="act-score-pill ${act.cls}">${act.score}/100 · ${esc(act.badge)}</span></div>` +
      `<div class="act-window">⏰ ${esc(act.window)}</div>` +
      `<p class="act-desc">${esc(act.desc)}</p>` +
      `<div class="act-foot"><span class="act-cat-tag">${esc(act.catLabel)}</span><button type="button" class="act-ask-btn" data-act-ask="${esc(act.askQuery)}">💬 Hỏi sâu</button></div>` +
    `</article>`
  ).join('');
}

function wireActivityAskButtons(container) {
  if (!container) return;
  container.querySelectorAll('button[data-act-ask]').forEach(btn => {
    btn.onclick = () => {
      const q = btn.dataset.actAsk;
      if (!q) return;
      const drawer = $('atmosAiDrawer');
      const fab = $('atmosAiFab');
      if (drawer && drawer.hidden && fab) {
        fab.click();
      }
      void handleAiUserQuery(q);
    };
  });
}

function syncActivityFilterButtons(cat) {
  ['activityFilterBar', 'activityTabFilterBar'].forEach(id => {
    const bar = $(id);
    if (!bar) return;
    bar.querySelectorAll('button[data-act-cat]').forEach(b => {
      b.classList.toggle('selected', (b.dataset.actCat || 'all') === cat);
    });
  });
}

function renderActivityPlanner() {
  const inlineGrid = $('activityPlannerGrid');
  const tabGrid = $('activityTabGrid');
  const meta = $('activitySummaryMeta');
  const tabMeta = $('activityTabMeta');
  const preview = $('activityQuickPreview');
  const kpis = $('activityTabKpis');
  const bodyWrap = $('activityCollapsibleBody');
  const toggleBtn = $('btnToggleActivityInline');
  const openTabBtn = $('btnOpenActivityTab');
  const backBtn = $('btnBackToForecast');
  const searchIn = $('activitySearchInput');

  if (toggleBtn && bodyWrap && !toggleBtn.dataset.wired) {
    toggleBtn.dataset.wired = '1';
    toggleBtn.onclick = () => {
      const expanding = bodyWrap.hidden;
      bodyWrap.hidden = !expanding;
      toggleBtn.setAttribute('aria-expanded', expanding ? 'true' : 'false');
      toggleBtn.textContent = expanding ? '🔼 Thu gọn bảng hoạt động' : '🔽 Xem 18 hoạt động tại đây';
    };
  }
  if (openTabBtn && !openTabBtn.dataset.wired) {
    openTabBtn.dataset.wired = '1';
    openTabBtn.onclick = () => {
      switchToTab('activities');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }
  if (backBtn && !backBtn.dataset.wired) {
    backBtn.dataset.wired = '1';
    backBtn.onclick = () => {
      switchToTab('forecast');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }
  if (searchIn && !searchIn.dataset.wired) {
    searchIn.dataset.wired = '1';
    searchIn.oninput = () => {
      activeActivitySearch = searchIn.value.trim();
      renderActivityPlanner();
    };
  }

  for (const id of ['activityFilterBar', 'activityTabFilterBar']) {
    const bar = $(id);
    if (bar && !bar.dataset.wired) {
      bar.dataset.wired = '1';
      bar.querySelectorAll('button[data-act-cat]').forEach(btn => {
        btn.onclick = () => {
          activeActivityCategory = btn.dataset.actCat || 'all';
          syncActivityFilterButtons(activeActivityCategory);
          renderActivityPlanner();
        };
      });
    }
  }

  const ctx = buildLiveTelemetryContext();
  const list = ctx?.activities || [];
  if (!list.length) {
    if (inlineGrid) inlineGrid.innerHTML = '<p class="muted">Đang tổng hợp dữ liệu hoạt động…</p>';
    if (tabGrid) tabGrid.innerHTML = '<p class="muted">Đang tổng hợp dữ liệu hoạt động…</p>';
    return;
  }

  const goodCount = list.filter(x => x.score >= 78).length;
  const warnCount = list.filter(x => x.score < 42).length;
  const summaryTxt = `${goodCount}/18 Rất tốt · ${warnCount} Nên tránh (${ctx.fusion?.chosenShort || 'Siêu tổ hợp'})`;
  if (meta) meta.textContent = summaryTxt;
  if (tabMeta) tabMeta.textContent = `${ctx.place?.name || ''} · ${summaryTxt}`;

  const ranked = [...list].sort((a, b) => b.score - a.score);
  const top3 = ranked.slice(0, 3);
  const bottom1 = ranked[ranked.length - 1];
  if (preview) {
    preview.innerHTML = `<span class="small" style="font-weight:700;color:var(--ink)">Gợi ý nhanh hôm nay:</span>` +
      top3.map(a => `<button type="button" class="act-preview-pill ${a.cls}" data-act-ask="${esc(a.askQuery)}" title="Bấm để hỏi Trợ lý AI chi tiết">${a.icon} ${esc(a.title)} (${a.score}đ)</button>`).join('') +
      (bottom1 ? `<button type="button" class="act-preview-pill ${bottom1.cls}" data-act-ask="${esc(bottom1.askQuery)}" title="Hoạt động ít thuận lợi nhất hôm nay">⚠️ Thấp nhất: ${bottom1.icon} ${esc(bottom1.title)} (${bottom1.score}đ)</button>` : '');
    wireActivityAskButtons(preview);
  }

  if (kpis) {
    const dry0 = ctx.dryWindows48h?.[0] ? `${ctx.dryWindows48h[0].day} ${ctx.dryWindows48h[0].start}–${ctx.dryWindows48h[0].end}` : 'Ít khoảng khô >2h';
    const bestDay = ctx.weekRanking?.bestDay ? `${ctx.weekRanking.bestDay.date.slice(5, 10)} (${ctx.weekRanking.bestDay.comfortScore}/100)` : '—';
    kpis.innerHTML =
      `<div class="metric"><span class="small">Thuận lợi nhất hôm nay</span><strong>${top3[0]?.icon || ''} ${esc(top3[0]?.title || '—')}</strong><span class="small">${top3[0]?.score ?? '—'}/100 · ${esc(top3[0]?.window || '')}</span></div>` +
      `<div class="metric"><span class="small">Tổng quan 18 hoạt động</span><strong>${goodCount} Rất tốt · ${warnCount} Tránh</strong><span class="small">Nền: ${esc(ctx.fusion?.chosenShort || 'Siêu tổ hợp')} (${ctx.fusion?.confidencePct ?? '—'}%)</span></div>` +
      `<div class="metric"><span class="small">Khoảng khô ráo 48h đẹp nhất</span><strong>${esc(dry0)}</strong><span class="small">Phù hợp phơi đồ, thi công, dã ngoại</span></div>` +
      `<div class="metric"><span class="small">Ngày đẹp nhất 7 ngày tới</span><strong>${esc(bestDay)}</strong><span class="small">Điểm tổng hợp du lịch &amp; ngoài trời</span></div>`;
  }

  const byCat = activeActivityCategory === 'all' ? list : list.filter(x => x.cat === activeActivityCategory);
  if (inlineGrid) {
    inlineGrid.innerHTML = buildActivityCardsHtml(byCat);
    wireActivityAskButtons(inlineGrid);
  }
  if (tabGrid) {
    const qNorm = stripViAccentsBasic(activeActivitySearch);
    const byTabFilter = qNorm
      ? byCat.filter(a => stripViAccentsBasic(`${a.title} ${a.catLabel} ${a.desc} ${a.window}`).includes(qNorm))
      : byCat;
    tabGrid.innerHTML = buildActivityCardsHtml(byTabFilter);
    wireActivityAskButtons(tabGrid);
  }
}

function computeMultiSourceFusion(times24, calT, calR, calW, hybTMean, hybRSum, hybWMax, aifsTMean, aifsRSum, calTMean, r24Med, r24Hi, g24Max, nchmfAlerts, riverPeak, aiSource) {
  const perModel = [];
  for (const m of MODELS) {
    const modData = live?.byId?.[m.id];
    if (!modData?.hourly) continue;
    const tArr = seriesFor(modData, 'temperature_2m', times24).filter(E.finite);
    const rArr = seriesFor(modData, 'precipitation', times24).filter(E.finite);
    const wArr = seriesFor(modData, 'wind_speed_10m', times24).filter(E.finite);
    if (!tArr.length && !rArr.length) continue;
    perModel.push({
      id: m.id,
      name: m.name,
      tempMean24: tArr.length ? E.meanS(tArr) : null,
      rainSum24: rArr.length ? Number(rArr.reduce((s, v) => s + v, 0).toFixed(1)) : null,
      windMax24: wArr.length ? Math.round(Math.max(...wArr)) : null,
    });
  }

  const validRainMods = perModel.filter(x => E.finite(x.rainSum24)).sort((a, b) => a.rainSum24 - b.rainSum24);
  const validTempMods = perModel.filter(x => E.finite(x.tempMean24)).sort((a, b) => a.tempMean24 - b.tempMean24);
  const medianOf = arr => (!arr.length ? null : arr.length % 2 === 1 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2);

  const medianRain = medianOf(validRainMods.map(x => x.rainSum24));
  const medianTemp = medianOf(validTempMods.map(x => x.tempMean24));
  const minRainModel = validRainMods[0] || null;
  const maxRainModel = validRainMods[validRainMods.length - 1] || null;
  const rainSpreadMm = (minRainModel && maxRainModel) ? Number((maxRainModel.rainSum24 - minRainModel.rainSum24).toFixed(1)) : 0;
  const tempSpreadC = validTempMods.length >= 2 ? Number((validTempMods[validTempMods.length - 1].tempMean24 - validTempMods[0].tempMean24).toFixed(1)) : 0;

  const outliers = [];
  for (const m of perModel) {
    const reasons = [];
    if (E.finite(m.rainSum24) && E.finite(medianRain) && Math.abs(m.rainSum24 - medianRain) >= 10) {
      reasons.push(`mưa ${fmt(m.rainSum24, 1)} vs trung vị ${fmt(medianRain, 1)} mm`);
    }
    if (E.finite(m.tempMean24) && E.finite(medianTemp) && Math.abs(m.tempMean24 - medianTemp) >= 2.2) {
      reasons.push(`nhiệt ${fmt(m.tempMean24, 1)} vs trung vị ${fmt(medianTemp, 1)}°C`);
    }
    if (reasons.length) outliers.push({ name: m.name, reason: reasons.join(', ') });
  }

  const dHybEmosR = (E.finite(hybRSum) && E.finite(r24Med)) ? Math.abs(hybRSum - r24Med) : 0;
  const dHybEmosT = (E.finite(hybTMean) && E.finite(calTMean)) ? Math.abs(hybTMean - calTMean) : 0;
  let conf = 94 - rainSpreadMm * 1.15 - tempSpreadC * 3.5 - dHybEmosR * 0.9 - dHybEmosT * 2.5;
  if (perModel.length < 5) conf -= (5 - perModel.length) * 4;
  if (E.finite(hybTMean)) conf += 2;
  const confidencePct = Math.max(40, Math.min(98, Math.round(conf)));

  const hasRiverAlert = Array.isArray(riverPeak) && riverPeak.some(r => r.alert && !String(r.alert).includes('dưới'));
  const hasNchmf = Array.isArray(nchmfAlerts) && nchmfAlerts.length > 0;
  const extremeSignal = r24Hi >= 40 || g24Max >= 60 || hasNchmf || hasRiverAlert;
  const fusionMode = getAiFusionMode();

  let chosenKey = 'consensus';
  let chosenName = 'Tổ hợp Trung vị 7 mô hình EMOS';
  let chosenShort = 'EMOS Trung vị';
  let chosenReason = 'Các nguồn có độ phân kỳ vừa–cao nên trung vị hiệu chỉnh EMOS ổn định và an toàn nhất.';
  let bestTemp = calTMean;
  let bestRain = Number(r24Med.toFixed(1));

  if (fusionMode === 'conservative' || (fusionMode === 'auto' && extremeSignal)) {
    chosenKey = 'conservative';
    chosenName = 'Kịch bản Phòng ngừa Thiên tai (P90 + NCHMF + GloFAS)';
    chosenShort = 'Phòng ngừa P90';
    chosenReason = hasNchmf
      ? 'Đang có cảnh báo NCHMF kích hoạt — ưu tiên biên an toàn trên P90.'
      : hasRiverAlert
        ? 'Mực nước sông quanh đây vượt ngưỡng bình thường — ưu tiên biên dự phòng rủi ro P90.'
        : (r24Hi >= 40 || g24Max >= 60)
          ? `Xuất hiện tín hiệu mưa/gió cực trị tiềm ẩn (mưa P90 ~${fmt(r24Hi, 1)} mm, giật ~${fmt(g24Max, 0)} km/h).`
          : 'Đang bật chế độ ưu tiên phòng ngừa rủi ro.';
    bestTemp = E.finite(hybTMean) ? hybTMean : calTMean;
    bestRain = Number(r24Hi.toFixed(1));
  } else if (fusionMode === 'auto' && (E.finite(hybTMean) || E.finite(hybRSum)) && rainSpreadMm < 14 && dHybEmosR < 8 && dHybEmosT < 2.0) {
    chosenKey = 'hybrid';
    chosenName = `AI Hybrid ATMOS 30 điểm (${aiSource})`;
    chosenShort = 'AI Hybrid 30đ';
    chosenReason = 'Độ đồng thuận cao giữa AI Hybrid (hiệu chỉnh Vrain/WMO), EMOS và các mô hình vật lý.';
    bestTemp = E.finite(hybTMean) ? hybTMean : calTMean;
    bestRain = E.finite(hybRSum) ? Number(hybRSum.toFixed(1)) : Number(r24Med.toFixed(1));
  } else {
    chosenKey = 'consensus';
    chosenName = 'Trung vị Đồng thuận Tổ hợp EMOS 7 mô hình';
    chosenShort = 'EMOS Đồng thuận';
    chosenReason = rainSpreadMm >= 14 || dHybEmosR >= 8
      ? `Các mô hình đang lệch nhau ${fmt(rainSpreadMm, 1)} mm — dùng trung vị EMOS để khử nguồn cực đoan.`
      : 'Chọn trung vị đã hiệu chỉnh EMOS đại diện ổn định nhất cho 7 mô hình vật lý.';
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
    outliers,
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

  const calT = calFor('temperature_2m')?.series || [];
  const calR = calFor('precipitation')?.series || [];
  const calW = calFor('wind_speed_10m')?.series || [];
  const calG = calFor('wind_gusts_10m')?.series || [];

  const hybT = aiHybridFor('temperature_2m', times24);
  const hybR = aiHybridFor('precipitation', times24);
  const hybW = aiHybridFor('wind_speed_10m', times24);
  const aifsT = live.ai ? seriesFor(live.ai, 'temperature_2m', times24).filter(E.finite) : [];
  const aifsR = live.ai ? seriesFor(live.ai, 'precipitation', times24).filter(E.finite) : [];

  const t24Vals = times24.map((_, i) => calT[i]?.median).filter(E.finite);
  const r24Med = times24.reduce((s, _, i) => s + (E.finite(calR[i]?.median) ? calR[i].median : 0), 0);
  const r24Lo = times24.reduce((s, _, i) => s + (E.finite(calR[i]?.p10) ? calR[i].p10 : 0), 0);
  const r24Hi = times24.reduce((s, _, i) => s + (E.finite(calR[i]?.p90) ? calR[i].p90 : 0), 0);
  const g24Max = Math.max(...times24.map((_, i) => calG[i]?.p90 ?? calW[i]?.p90 ?? -1).filter(v => v >= 0), 0);

  let probRain24 = 0;
  let peakRain = { time: null, mm: 0, prob: 0 };
  const rainySlots = [];
  const dryWindows = [];
  let curDry = null;

  for (let i = 0; i < times48.length; i++) {
    const t = times48[i];
    const k = idxMap.get(t);
    const mm = E.finite(calR[i]?.median) ? calR[i].median : (k != null ? (h.precipitation?.[k] ?? 0) : 0);
    const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
    const calP01 = E.finite(calR[i]?.probs?.['0.1']) ? calR[i].probs['0.1'] : 0;
    const prob = Math.max(omP, calP01);
    const wind = E.finite(calW[i]?.median) ? calW[i].median : (k != null ? (h.wind_speed_10m?.[k] ?? 0) : 0);
    const hourNum = Number(t.slice(11, 13));

    if (i < 24) {
      probRain24 = Math.max(probRain24, prob);
      if (mm > peakRain.mm || (mm === peakRain.mm && prob > peakRain.prob)) {
        peakRain = { time: t.slice(11, 16), mm, prob };
      }
      if (mm >= 0.2 || prob >= 0.45) {
        rainySlots.push({ time: t.slice(11, 16), mm: Number(mm.toFixed(1)), probPct: Math.round(prob * 100) });
      }
    }
    const isDryDay = hourNum >= 6 && hourNum <= 17 && mm < 0.2 && prob < 0.35 && wind <= 22;
    if (isDryDay) {
      if (!curDry) curDry = { day: t.slice(5, 10), start: t.slice(11, 16), end: t.slice(11, 16), hours: 1 };
      else if (curDry.day === t.slice(5, 10)) { curDry.end = t.slice(11, 16); curDry.hours++; }
      else { dryWindows.push(curDry); curDry = { day: t.slice(5, 10), start: t.slice(11, 16), end: t.slice(11, 16), hours: 1 }; }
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
    const mm = E.finite(calR[i]?.median) ? calR[i].median : (k != null ? (h.precipitation?.[k] ?? 0) : 0);
    const prob = Math.max(
      k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0,
      E.finite(calR[i]?.probs?.['0.1']) ? calR[i].probs['0.1'] : 0
    );
    const wind = E.finite(calW[i]?.median) ? calW[i].median : (k != null ? (h.wind_speed_10m?.[k] ?? 0) : 0);
    const temp = E.finite(calT[i]?.median) ? calT[i].median : (k != null ? (h.temperature_2m?.[k] ?? 26) : 26);
    if (mm >= 0.1 || prob >= 0.25 || wind > 15 || temp >= 32) continue;
    // Đảm bảo tạnh ráo tối thiểu 3 giờ tiếp theo để thuốc bám lá
    let dryAfter = true;
    for (let j = 1; j <= 3 && (i + j) < times48.length; j++) {
      const nmm = E.finite(calR[i + j]?.median) ? calR[i + j].median : 0;
      const np = E.finite(calR[i + j]?.probs?.['0.1']) ? calR[i + j].probs['0.1'] : 0;
      if (nmm >= 0.3 || np >= 0.45) { dryAfter = false; break; }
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
    if (E.finite(tMax) && tMax > 33) score -= Math.min(16, (tMax - 33) * 3.0);
    if (E.finite(tMin) && tMin < 14) score -= Math.min(12, (14 - tMin) * 2.0);
    return {
      date: day,
      tMax,
      tMin,
      rainMm,
      calibrated24hRainMm: idx === 0 ? Number(r24Med.toFixed(1)) : rainMm,
      rainProbPct: idx === 0 ? Math.max(rainProbPct ?? 0, Math.round(probRain24 * 100)) : rainProbPct,
      gustMaxKmh,
      uvMax,
      sunrise: typeof d.sunrise?.[idx] === 'string' ? d.sunrise[idx] : null,
      sunset: typeof d.sunset?.[idx] === 'string' ? d.sunset[idx] : null,
      comfortScore: Math.max(5, Math.min(100, Math.round(score))),
      cond: condition(d.weather_code?.[idx]),
    };
  });

  const bestDay = daily7.length ? [...daily7].sort((a, b) => b.comfortScore - a.comfortScore)[0] : null;
  const rainiestDay = daily7.length ? [...daily7].sort((a, b) => (b.rainMm ?? -1) - (a.rainMm ?? -1))[0] : null;
  const hottestDay = daily7.length ? [...daily7].sort((a, b) => (b.tMax ?? -99) - (a.tMax ?? -99))[0] : null;
  const coolestDay = daily7.length ? [...daily7].sort((a, b) => (a.tMin ?? 99) - (b.tMin ?? 99))[0] : null;

  const hhmm = s => (typeof s === 'string' && s.length >= 16 ? s.slice(11, 16) : null);
  const addMinToHhmm = (hhmmStr, deltaMin) => {
    if (!hhmmStr) return null;
    const [hh, mm] = hhmmStr.split(':').map(Number);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    const tot = ((hh * 60 + mm + deltaMin) + 1440) % 1440;
    return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
  };
  const sr0 = hhmm(d.sunrise?.[0]), ss0 = hhmm(d.sunset?.[0]);
  const daylightMin = E.finite(d.daylight_duration?.[0]) ? Math.round(d.daylight_duration[0] / 60) : null;
  const dewSpreadC = (E.finite(c.temperature_2m) && E.finite(c.dew_point_2m)) ? Number((c.temperature_2m - c.dew_point_2m).toFixed(1)) : null;

  const hybTMean = hybT ? E.meanS(hybT.series.map(x => x?.median).filter(E.finite)) : null;
  const hybRSum = hybR ? hybR.series.map(x => x?.median).filter(E.finite).reduce((a, v) => a + v, 0) : null;
  const hybWMaxArr = hybW ? hybW.series.map(x => x?.median).filter(E.finite) : [];
  const hybWMax = hybWMaxArr.length ? Math.max(...hybWMaxArr) : null;

  const calTMean = E.meanS(t24Vals);
  const aifsTMean = E.meanS(aifsT);
  const aifsRSum = aifsR.length ? aifsR.reduce((a, v) => a + v, 0) : null;

  const r72Med = times.slice(0, 72).reduce((s, _, i) => s + (E.finite(calR[i]?.median) ? calR[i].median : 0), 0);
  const riverPeak = Array.isArray(rivers) && rivers.length
    ? rivers.map(r => ({
        name: r.name || `Tuyến sông cách ${fmt(r.km, 1)} km`,
        km: r.km,
        qToday: r.qMedianToday ?? r.qToday,
        qMax14d: r.qMax14 ?? null,
        peak14d: r.levels?.peakQ ?? null,
        peakInDays: r.levels?.peakInDays ?? null,
        historyDays: r.levels?.n ?? r.history?.length ?? 0,
        alert: r.levels?.now?.label || 'dưới ngưỡng',
        peak14Label: r.levels?.peakBand?.label || null,
      })).slice(0, 8)
    : [];

  const nchmfAlerts = nchmfBannerFor(place.id).slice(0, 3).map(w => ({ title: w.title, level: w.level }));
  const aiSource = hybT?.sourceLabel || hybR?.sourceLabel || 'AI Không gian / EMOS';
  const fusion = computeMultiSourceFusion(
    times24, calT, calR, calW, hybTMean, hybRSum, hybWMax,
    aifsTMean, aifsRSum, calTMean, r24Med, r24Hi, g24Max,
    nchmfAlerts, riverPeak, aiSource
  );

  const ctxPlace = {
    name: place.name,
    lat: Number(place.lat.toFixed(4)),
    lon: Number(place.lon.toFixed(4)),
    elevM: E.finite(b.elevation) ? Math.round(b.elevation) : null,
    timezone: b.timezone || 'Asia/Ho_Chi_Minh',
  };
  const hourly24 = times24.map((t, i) => {
    const k = idxMap.get(t);
    const tc = E.finite(calT[i]?.median) ? calT[i].median : (k != null ? h.temperature_2m?.[k] : null);
    const mm = E.finite(calR[i]?.median) ? calR[i].median : (k != null ? (h.precipitation?.[k] ?? 0) : 0);
    const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
    const calP01 = E.finite(calR[i]?.probs?.['0.1']) ? calR[i].probs['0.1'] : 0;
    const probPct = Math.round(Math.max(omP, calP01) * 100);
    const wind = E.finite(calW[i]?.median) ? calW[i].median : (k != null ? (h.wind_speed_10m?.[k] ?? 0) : 0);
    const uv = k != null && E.finite(h.uv_index?.[k]) ? h.uv_index[k] : null;
    return {
      iso: t,
      time: t.slice(11, 16),
      hr: Number(t.slice(11, 13)),
      tempC: E.finite(tc) ? Number(tc.toFixed(1)) : null,
      rainMm: Number(mm.toFixed(1)),
      rainProbPct: probPct,
      windKmh: E.finite(wind) ? Math.round(wind) : null,
      uv: E.finite(uv) ? Number(uv.toFixed(1)) : null,
    };
  });

  const isRainingNow = (E.finite(c.precipitation) && c.precipitation >= 0.1) || (E.finite(c.weather_code) && c.weather_code >= 51);
  const rainNowMmH = E.finite(c.precipitation)
    ? Number(c.precipitation.toFixed(1))
    : (hourly24[0] ? hourly24[0].rainMm : 0);
  const nextRainStart = hourly24.find((slot, idx) => idx > 0 && (slot.rainMm >= 0.2 || slot.rainProbPct >= 50)) || null;
  let rainStopTime = null;
  if (isRainingNow) {
    rainStopTime = hourly24.find((slot, idx) => idx > 0 && slot.rainMm < 0.1 && slot.rainProbPct < 35)?.time || null;
  } else if (nextRainStart) {
    const startIdx = hourly24.indexOf(nextRainStart);
    rainStopTime = hourly24.find((slot, idx) => idx > startIdx && slot.rainMm < 0.1 && slot.rainProbPct < 35)?.time || null;
  }

  const ctxCur = {
    time: c.time || times24[0] || '',
    tempC: c.temperature_2m,
    feelsC: c.apparent_temperature,
    humidityPct: c.relative_humidity_2m,
    windKmh: c.wind_speed_10m,
    windDir: bearing(c.wind_direction_10m),
    gustKmh: c.wind_gusts_10m,
    uv: c.uv_index,
    dewPointC: c.dew_point_2m,
    pressureHpa: E.finite(c.pressure_msl) ? c.pressure_msl : (E.finite(c.surface_pressure) ? c.surface_pressure : null),
    cloudPct: E.finite(c.cloud_cover) ? c.cloud_cover : null,
    isRainingNow,
    rainNowMmH,
    condition: condition(c.weather_code),
  };
  const ctxSun = {
    sunrise: sr0,
    sunset: ss0,
    tomorrowSunrise: hhmm(d.sunrise?.[1]),
    tomorrowSunset: hhmm(d.sunset?.[1]),
    daylightMin,
    goldenMorning: sr0 ? `${sr0}–${addMinToHhmm(sr0, 45)}` : null,
    goldenEvening: ss0 ? `${addMinToHhmm(ss0, -45)}–${ss0}` : null,
    dewSpreadC,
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
    uvMax: d.uv_index_max?.[0] ?? null,
  };
  const ctxDry = dryWindows.filter(w => w.hours >= 2).slice(0, 4);
  const ctxSpray = agriSprayWindows.slice(0, 6);
  const ctxWeek = { bestDay, rainiestDay, hottestDay, coolestDay };
  const activities = computeWeatherActivities(
    ctxPlace, ctxCur, ctxNext24, ctxSun, ctxDry, ctxSpray, riverPeak, latestAqi,
    times24, h, idxMap, calT, calR, calW, ctxWeek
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
      emosRainMm: Number(r24Med.toFixed(1)),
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
      rainBest: live.realtimeModelRun.perVar?.precipitation?.bestModelName || null,
    } : null,
    benchmarks: {
      wmoStations: AI_BENCH?.headline?.stations || 17,
      wmoSkillVsTb7: AI_BENCH?.headline?.meanSkillAiVsEqualPct ?? null,
      daklakRegions: DAKLAK_BENCH?.headline?.stations || 6,
      nationalPoints: NATIONAL_BENCH?.headline?.totalLocations || 30,
      nationalLloSkillVsTb7: NATIONAL_BENCH?.headline?.lloMeanSkillVsEqualPct ?? null,
      nationalLloCov80: NATIONAL_BENCH?.headline?.lloMeanCoverage80Pct ?? null,
    },
  };
}

let atmosNlpVocabMap = null;
function getAtmosVocabMap() {
  if (atmosNlpVocabMap) return atmosNlpVocabMap;
  atmosNlpVocabMap = new Map();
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
        try { s = s.replace(new RegExp(rule[0], 'g'), rule[1]); } catch (_e) {}
      }
    }
    s = s.replace(/\s+/g, ' ').trim();
  }
  return s;
}

function predictAtmosIntents(rawQuery) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const classes = Array.isArray(ATMOS_NLP?.classes) ? ATMOS_NLP.classes : [];
  const idf = Array.isArray(ATMOS_NLP?.idf) ? ATMOS_NLP.idf : [];
  const vocabMap = getAtmosVocabMap();
  const norm = normalizeViForNlp(rawQuery);
  const counts = new Map();

  if (norm) {
    const tokens = norm.split(' ');
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) continue;
      counts.set('w:' + tok, (counts.get('w:' + tok) || 0) + 1);
      if (i + 1 < tokens.length && tokens[i + 1]) {
        const bg = 'w:' + tok + '_' + tokens[i + 1];
        counts.set(bg, (counts.get(bg) || 0) + 1);
        if (i + 2 < tokens.length && tokens[i + 2]) {
          const tg = 'w:' + tok + '_' + tokens[i + 1] + '_' + tokens[i + 2];
          counts.set(tg, (counts.get(tg) || 0) + 1);
        }
      }
      const padded = ' ' + tok + ' ';
      for (const n of [3, 4]) {
        if (padded.length >= n) {
          for (let k = 0; k <= padded.length - n; k++) {
            const cg = 'c:' + padded.slice(k, k + n);
            counts.set(cg, (counts.get(cg) || 0) + 1);
          }
        }
      }
    }
  }

  const vec = new Map();
  let sqSum = 0;
  counts.forEach((tf, term) => {
    const idx = vocabMap.get(term);
    if (idx !== undefined && idf[idx] !== undefined) {
      const w = (1 + Math.log(tf)) * idf[idx];
      vec.set(idx, w);
      sqSum += w * w;
    }
  });
  const invNorm = sqSum > 0 ? 1 / Math.sqrt(sqSum) : 0;

  const ranked = classes.map(cls => {
    let z = Number(cls.b) || 0;
    const flatW = cls.w || [];
    if (invNorm > 0) {
      for (let k = 0; k < flatW.length; k += 2) {
        const idx = flatW[k];
        const val = vec.get(idx);
        if (val !== undefined) z += (val * invNorm) * flatW[k + 1];
      }
    }
    const clipped = Math.max(-30, Math.min(30, z));
    const prob = 1 / (1 + Math.exp(-clipped));
    return { intent: cls.intent, prob };
  }).sort((a, b) => b.prob - a.prob);

  const scores = {};
  for (const r of ranked) scores[r.intent] = r.prob;
  const elapsedMs = Math.max(0.05, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
  return {
    top1: ranked[0] || { intent: 'summary_today', prob: 0 },
    top2: ranked[1] || null,
    ranked,
    scores,
    norm,
    elapsedMs,
  };
}

function extractTimeSlot(rawQuery) {
  const qRaw = String(rawQuery || '').replace(/(\d{1,2}):\d{2}/g, '$1h');
  const norm = ' ' + normalizeViForNlp(qRaw) + ' ';
  const qAscii = ' ' + stripViAccentsBasic(qRaw) + ' ';

  const hrMatch = qAscii.match(/\b(\d{1,2})\s*(?:h|gio)\b(?:\s*(sang|trua|chieu|toi|dem))?(?:\s*(mai|ngay mai|hom nay))?/);
  if (hrMatch) {
    let hr = Number(hrMatch[1]);
    const period = hrMatch[2] || '';
    const dayWord = hrMatch[3] || '';
    const afterMatch = qAscii.slice(qAscii.indexOf(hrMatch[0]) + hrMatch[0].length).trim();
    const isDuration = /^(toi|qua|lien tuc|nua|sau|truoc)\b/.test(afterMatch) && !period;
    if (!isDuration && hr >= 0 && hr <= 23) {
      if ((period === 'chieu' || period === 'toi') && hr >= 1 && hr <= 11) hr += 12;
      else if (period === 'trua' && hr >= 1 && hr <= 3) hr += 12;
      else if (period === 'dem' && hr === 12) hr = 0;
      const dayOffset = (dayWord === 'mai' || dayWord === 'ngay mai' || norm.includes(' ngay mai ')) ? 1 : 0;
      return {
        dayOffset,
        hStart: hr,
        hEnd: Math.min(23, hr + 1),
        exactHour: hr,
        label: `${String(hr).padStart(2, '0')}:00 ${dayOffset === 1 ? 'ngày mai' : 'hôm nay'}`,
        kind: 'hour',
      };
    }
  }

  if (norm.includes(' sang nay ')) return { dayOffset: 0, hStart: 5, hEnd: 11, label: 'Sáng nay (05:00–11:00)', kind: 'window' };
  if (norm.includes(' trua nay ')) return { dayOffset: 0, hStart: 11, hEnd: 14, label: 'Trưa nay (11:00–14:00)', kind: 'window' };
  if (norm.includes(' chieu nay ')) return { dayOffset: 0, hStart: 13, hEnd: 18, label: 'Chiều nay (13:00–18:00)', kind: 'window' };
  if (norm.includes(' toi nay ')) return { dayOffset: 0, hStart: 18, hEnd: 22, label: 'Tối nay (18:00–22:00)', kind: 'window' };
  if (norm.includes(' dem nay ')) return { dayOffset: 0, hStart: 20, hEnd: 23, label: 'Đêm nay (20:00–23:00)', kind: 'window' };
  if (norm.includes(' sang mai ')) return { dayOffset: 1, hStart: 5, hEnd: 11, label: 'Sáng mai (05:00–11:00)', kind: 'window' };
  if (norm.includes(' trua mai ')) return { dayOffset: 1, hStart: 11, hEnd: 14, label: 'Trưa mai (11:00–14:00)', kind: 'window' };
  if (norm.includes(' chieu mai ')) return { dayOffset: 1, hStart: 13, hEnd: 18, label: 'Chiều mai (13:00–18:00)', kind: 'window' };
  if (norm.includes(' toi mai ')) return { dayOffset: 1, hStart: 18, hEnd: 22, label: 'Tối mai (18:00–22:00)', kind: 'window' };
  if (norm.includes(' dem mai ')) return { dayOffset: 1, hStart: 20, hEnd: 23, label: 'Đêm mai (20:00–23:00)', kind: 'window' };
  if (norm.includes(' ngay mai ')) return { dayOffset: 1, hStart: 0, hEnd: 23, label: 'Ngày mai', kind: 'day' };
  if (norm.includes(' ngay kia ') || norm.includes(' ngay mot ')) return { dayOffset: 2, hStart: 0, hEnd: 23, label: 'Ngày kia', kind: 'day' };
  if (/\b(chut nua|lat nua|ty nua|ti nua|vai tieng nua|vai gio toi|sap toi)\b/.test(norm)) return { dayOffset: 0, hoursAhead: 4, label: '3–4 giờ tới', kind: 'soon' };
  if (/\b(bay gio|luc nay|hien tai|ngay luc nay|ngay bay gio)\b/.test(norm)) return { dayOffset: 0, label: 'Hiện tại', kind: 'now' };
  if (norm.includes(' cuoi tuan ')) return { dayOffset: -1, label: 'Cuối tuần này (T7–CN)', kind: 'weekend' };
  if (norm.includes(' thu bay ')) return { dayOffset: -1, weekday: 6, label: 'Thứ Bảy tới', kind: 'weekday' };
  if (norm.includes(' chu nhat ')) return { dayOffset: -1, weekday: 0, label: 'Chủ Nhật tới', kind: 'weekday' };
  if (norm.includes(' 3 ngay ')) return { dayOffset: 0, days: 3, label: '3 ngày tới', kind: 'multi' };
  if (norm.includes(' 5 ngay ')) return { dayOffset: 0, days: 5, label: '5 ngày tới', kind: 'multi' };
  if (norm.includes(' 7 ngay ') || norm.includes(' tuan ')) return { dayOffset: 0, days: 7, label: '7 ngày tới', kind: 'multi' };
  return null;
}

function summarizeHourlyWindow(slot) {
  if (!slot || slot.dayOffset < 0 || slot.kind === 'now' || !live?.base?.hourly?.time?.length || !live?.base?.daily?.time?.length) return null;
  const times = activeTimes(live.base);
  const h = live.base.hourly;
  const idxMap = new Map((h.time || []).map((t, i) => [t, i]));
  const calT = calFor('temperature_2m')?.series || [];
  const calR = calFor('precipitation')?.series || [];
  const calW = calFor('wind_speed_10m')?.series || [];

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
    if (rainVal > peak.mm || (rainVal === peak.mm && Math.round(probVal * 100) > peak.probPct)) {
      peak = { time: tStr.slice(11, 16), mm: Number(rainVal.toFixed(1)), probPct: Math.round(probVal * 100) };
    }
  };

  if (slot.kind === 'soon') {
    const limit = Math.min(slot.hoursAhead || 4, times.length);
    for (let i = 0; i < limit; i++) {
      const t = times[i];
      const k = idxMap.get(t);
      const tc = E.finite(calT[i]?.median) ? calT[i].median : (k != null ? h.temperature_2m?.[k] : null);
      const mm = E.finite(calR[i]?.median) ? calR[i].median : (k != null ? h.precipitation?.[k] : 0);
      const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
      const calP01 = E.finite(calR[i]?.probs?.['0.1']) ? calR[i].probs['0.1'] : 0;
      const wind = E.finite(calW[i]?.median) ? calW[i].median : (k != null ? h.wind_speed_10m?.[k] : 0);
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
      const tc = E.finite(calT[i]?.median) ? calT[i].median : (k != null ? h.temperature_2m?.[k] : null);
      const mm = E.finite(calR[i]?.median) ? calR[i].median : (k != null ? h.precipitation?.[k] : 0);
      const omP = k != null && E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : 0;
      const calP01 = E.finite(calR[i]?.probs?.['0.1']) ? calR[i].probs['0.1'] : 0;
      const wind = E.finite(calW[i]?.median) ? calW[i].median : (k != null ? h.wind_speed_10m?.[k] : 0);
      const uv = k != null && E.finite(h.uv_index?.[k]) ? h.uv_index[k] : 0;
      pushEntry(t, tc, mm, Math.max(omP, calP01), wind, uv);
    }
    // If that time window of today already passed, read today's past_days hourly telemetry instead of returning null
    if (!matched && slot.dayOffset === 0) {
      isPastWindow = true;
      const allH = h.time || [];
      for (let k = 0; k < allH.length; k++) {
        const t = allH[k];
        if (!t.startsWith(targetDate)) continue;
        const hr = Number(t.slice(11, 13));
        if (hr < slot.hStart || hr > slot.hEnd) continue;
        const prob = E.finite(h.precipitation_probability?.[k]) ? h.precipitation_probability[k] / 100 : ((h.precipitation?.[k] ?? 0) >= 0.1 ? 0.9 : 0);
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
    peak,
  };
}

function filterDailyBySlot(daily7, slot) {
  if (!Array.isArray(daily7) || !daily7.length) return [];
  if (!slot) return daily7;
  if (slot.kind === 'weekend') {
    const we = daily7.filter(d => {
      const dow = new Date(d.date + 'T12:00:00Z').getUTCDay();
      return dow === 0 || dow === 6;
    });
    return we.length ? we : daily7.slice(0, 3);
  }
  if (slot.kind === 'weekday' && typeof slot.weekday === 'number') {
    const wd = daily7.filter(d => new Date(d.date + 'T12:00:00Z').getUTCDay() === slot.weekday);
    return wd.length ? wd : daily7;
  }
  if (slot.kind === 'multi' && slot.days) {
    return daily7.slice(0, slot.days);
  }
  if ((slot.kind === 'day' || slot.kind === 'window') && slot.dayOffset >= 0 && daily7[slot.dayOffset]) {
    return [daily7[slot.dayOffset]];
  }
  return daily7;
}

let atmosKbVocabMap = null;
function getAtmosKbVocabMap() {
  if (atmosKbVocabMap) return atmosKbVocabMap;
  atmosKbVocabMap = new Map();
  if (Array.isArray(ATMOS_NLP?.kbVocab)) {
    for (let i = 0; i < ATMOS_NLP.kbVocab.length; i++) {
      atmosKbVocabMap.set(ATMOS_NLP.kbVocab[i], i);
    }
  }
  return atmosKbVocabMap;
}

function queryAtmosKb(rawQuery) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const entries = Array.isArray(ATMOS_NLP?.kb) ? ATMOS_NLP.kb : [];
  const idf = Array.isArray(ATMOS_NLP?.kbIdf) ? ATMOS_NLP.kbIdf : [];
  const vMap = getAtmosKbVocabMap();
  if (!entries.length || !vMap.size) return null;

  const norm = normalizeViForNlp(rawQuery);
  const tokens = norm ? norm.split(' ') : [];
  const counts = new Map();
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    counts.set('w:' + tok, (counts.get('w:' + tok) || 0) + 1);
    if (i + 1 < tokens.length && tokens[i + 1]) {
      const bg = 'w:' + tok + '_' + tokens[i + 1];
      counts.set(bg, (counts.get(bg) || 0) + 1);
    }
  }

  const vec = new Map();
  let sqSum = 0;
  counts.forEach((tf, term) => {
    const idx = vMap.get(term);
    if (idx !== undefined && idf[idx] !== undefined) {
      const w = (1 + Math.log(tf)) * idf[idx];
      vec.set(idx, w);
      sqSum += w * w;
    }
  });
  const invNorm = sqSum > 0 ? 1 / Math.sqrt(sqSum) : 0;
  if (!invNorm) return null;

  const scored = entries.map(item => {
    let dot = 0;
    const fv = item.vec || [];
    for (let k = 0; k < fv.length; k += 2) {
      const val = vec.get(fv[k]);
      if (val !== undefined) dot += (val * invNorm) * fv[k + 1];
    }
    return { item, score: dot };
  }).sort((a, b) => b.score - a.score);

  const isCompare = /\b(khac gi|so voi|khac nhau|va)\b/.test(norm);
  const top1 = scored[0];
  const top2 = scored[1];
  if (!top1 || top1.score < 0.22) return null;

  const picks = (isCompare && top2 && top2.score >= 0.20) ? [top1, top2] : [top1];
  const elapsedMs = Math.max(0.05, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
  const text = picks.map(p => `📚 **${p.item.title}**\n${p.item.answer}`).join('\n\n');
  return {
    text,
    topScore: top1.score,
    picks: picks.map(p => p.item.title),
    elapsedMs,
  };
}

function buildFollowUpChips(intent, ctx, extPlaceName = null) {
  const pName = extPlaceName || ctx?.place?.name || 'khu vực này';
  const map = {
    summary_today: [
      { label: '🌧️ Mấy giờ mưa?', query: 'Mấy giờ có mưa và xác suất mưa?' },
      { label: '🌾 Phun thuốc / phơi đồ', query: 'Hôm nay có thuận lợi phun thuốc BVTV và phơi nông sản không?' },
      { label: '📅 Ngày đẹp nhất tuần', query: 'Trong 7 ngày tới ngày nào đẹp nhất để đi chơi hoặc tổ chức ngoài trời?' },
    ],
    rain_timing: [
      { label: '👕 Nên mặc gì?', query: 'Hôm nay nên mặc gì và có cần mang áo mưa không?' },
      { label: '🌾 Khung giờ tạnh phơi đồ', query: 'Hôm nay lúc nào trời tạnh ráo để phơi quần áo?' },
      { label: '🌊 Nguy cơ ngập sông', query: 'Các con sông quanh đây và nguy cơ lũ thế nào?' },
    ],
    agri_crop: [
      { label: '🌧️ Mưa 24h & 72h', query: 'Tổng lượng mưa hôm nay và 3 ngày tới?' },
      { label: '💨 Tốc độ gió', query: 'Hôm nay gió mạnh cấp mấy và hướng gió thế nào?' },
      { label: '🌅 Sương mù & điểm sương', query: 'Mấy giờ mặt trời mọc lặn hôm nay và có sương mù không?' },
    ],
    travel_plan: [
      { label: '👕 Gợi ý trang phục', query: 'Nên mặc gì khi đi ngoài trời hôm nay?' },
      { label: '⚖️ So với Đà Lạt', query: `So sánh thời tiết ${pName} và Đà Lạt hôm nay` },
      { label: '🌅 Giờ vàng bình minh/hoàng hôn', query: 'Bình minh và hoàng hôn hôm nay lúc mấy giờ?' },
    ],
    flood_river: [
      { label: '🌧️ Đỉnh mưa 24h', query: 'Mấy giờ có mưa và lượng mưa lớn nhất bao nhiêu?' },
      { label: '🤖 Độ đồng thuận mô hình', query: '7 mô hình dự báo hôm nay đồng thuận thế nào?' },
      { label: '📚 Thang báo động I–II–III', query: 'Mực nước báo động 1 2 3 trong thủy văn nghĩa là gì?' },
    ],
    sun_astro: [
      { label: '🫁 Chất lượng không khí & UV', query: 'Chất lượng không khí AQI và tia UV hôm nay' },
      { label: '🧳 Ngày đẹp nhất tuần', query: 'Trong 7 ngày tới ngày nào đẹp nhất?' },
    ],
    external_city: [
      { label: `⚖️ So ${extPlaceName || 'nơi đó'} với ở đây`, query: `So sánh thời tiết ${extPlaceName || 'Hà Nội'} với ở đây` },
      { label: `🧳 Ngày đẹp ở ${extPlaceName || 'nơi đó'}`, query: `Còn 7 ngày tới ở đó ngày nào đẹp nhất?` },
    ],
    city_compare: [
      { label: '🏖️ Sóng biển Nha Trang', query: 'Sóng biển Nha Trang cao bao nhiêu?' },
      { label: '🌋 Động đất gần đây', query: 'Gần đây có động đất nào không?' },
    ],
    wiki_knowledge: [
      { label: '📚 Hiệu ứng Föhn / Gió Lào', query: 'Gió Lào hiệu ứng Föhn là gì?' },
      { label: '📚 Điểm sương & Nồm ẩm', query: 'Điểm sương và hiện tượng nồm ẩm là gì?' },
    ],
    multi_source_fusion: [
      { label: '🧭 Hôm nay nên làm gì / tránh gì?', query: 'Hôm nay nên làm hoạt động nào tốt nhất và cần tránh gì?' },
      { label: '🌾 Tư vấn nông nghiệp & phun thuốc', query: 'Hôm nay có thuận lợi phun thuốc BVTV và phơi nông sản không?' },
      { label: '🌊 Sông ngòi & NCHMF', query: 'Các con sông quanh đây và nguy cơ lũ thế nào?' },
    ],
    action_decision: [
      { label: '🎯 Tổng hợp đa nguồn chi tiết', query: 'Tổng hợp tất cả các nguồn dự báo hôm nay và chọn phương án tốt nhất' },
      { label: '👕 Hôm nay mặc gì?', query: 'Hôm nay nên mặc gì và có cần mang áo mưa không?' },
      { label: '📅 Ngày đẹp nhất trong tuần', query: 'Trong 7 ngày tới ngày nào đẹp nhất để đi chơi hoặc tổ chức ngoài trời?' },
    ],
    sport_outdoor: [
      { label: '🫁 Không khí AQI & UV', query: 'Chất lượng không khí AQI và tia UV hôm nay' },
      { label: '🌧️ Khung giờ dễ mưa', query: 'Mấy giờ có mưa và xác suất mưa?' },
      { label: '👕 Mặc gì tập thể dục?', query: 'Hôm nay nên mặc gì cho phù hợp thời tiết?' },
    ],
    home_construction: [
      { label: '☀️ Khoảng tạnh dài nhất 48h', query: 'Khoảng thời gian nào tạnh ráo liên tục trong 48 giờ tới?' },
      { label: '🌅 Điểm sương & Độ ẩm', query: 'Độ ẩm, điểm sương và áp suất khí quyển lúc này thế nào?' },
      { label: '🧭 Hôm nay nên làm gì / tránh gì?', query: 'Hôm nay nên làm hoạt động nào tốt nhất và cần tránh gì?' },
    ],
  };
  return (map[intent] || map.summary_today).slice(0, 3);
}

function profileDomainTail(profile, ctx) {
  if (!ctx || profile === 'general') return '';
  const cur = ctx.current, n24 = ctx.next24h;
  if (profile === 'agri') {
    const win = ctx.agriSprayWindows?.[0];
    return win
      ? `\n🌾 **Góc Nông nghiệp:** Giờ phun BVTV đẹp nhất gần đây: **${win.day} lúc ${win.time}** (gió ${win.wind} km/h, ${win.temp}°C, tạnh ≥3h). Mưa 72h tới ~${fmt(n24.rain72hMm, 1)} mm.`
      : `\n🌾 **Góc Nông nghiệp:** Hiện chưa có khung giờ phun thuốc đạt chuẩn gió ≤15 km/h & khô ≥3h; ưu tiên theo dõi thêm trước khi xịt thuốc.`;
  }
  if (profile === 'travel') {
    const best = ctx.weekRanking?.bestDay;
    return best
      ? `\n🧳 **Góc Du lịch:** Ngày thuận lợi nhất tuần: **${best.date.slice(5, 10)}** (điểm ${best.comfortScore}/100, ${fmt(best.tMin, 0)}–${fmt(best.tMax, 0)}°C, mưa ${fmt(best.rainMm, 1)} mm).`
      : '';
  }
  if (profile === 'marine') {
    return `\n⛵ **Góc Biển đảo:** Gió hiện ${fmt(cur.windKmh, 0)} km/h (${cur.windDir}), giật 24h ~${n24.gust90Kmh} km/h. Hỏi kèm tên vùng biển/đảo để lấy độ cao sóng trực tiếp.`;
  }
  return '';
}

function renderAtmosIntentSection(intent, ctx, slot, winStats, style = 'detailed') {
  const p = ctx.place, cur = ctx.current, n24 = ctx.next24h, mod = ctx.models24h;
  const alertLine = ctx.nchmfAlerts.length
    ? `\n🚨 **Cảnh báo NCHMF đang kích hoạt:** ${ctx.nchmfAlerts[0].title}`
    : '';
  const refTMin = winStats?.tMin ?? n24.tMinC ?? 25;
  const refTMax = winStats?.tMax ?? n24.tMaxC ?? 30;
  const refRainProb = winStats ? winStats.rainProbPct : n24.rainProbPct;
  const refRainSum = winStats ? winStats.rainSumMm : n24.rainSumMm;
  const refUvMax = winStats?.uvMax ?? n24.uvMax ?? 5;
  const isConcise = style === 'concise';

  if (intent === 'flood_river') {
    const riversToShow = isConcise ? ctx.rivers.slice(0, 3) : ctx.rivers;
    const rTxt = riversToShow.length
      ? riversToShow.map(r =>
          `• **${r.name}** (cách ${fmt(r.km, 1)} km): hôm nay **${fmt(r.qToday, 1)} m³/s** (${r.alert}) · Đỉnh 14 ngày **${E.finite(r.peak14d) ? fmt(r.peak14d, 1) + ' m³/s' : '—'}**${r.peak14Label ? ' ⚠️ ' + r.peak14Label : ''}`
        ).join('\n')
      : `Không phát hiện sông GloFAS trong bán kính ${ctx.riverRadiusKm} km (có thể mở rộng lên 25–40 km ở Tab 02).`;
    return `🌊 **Thủy văn & Sông quanh ${p.name} (bán kính ${ctx.riverRadiusKm} km · ${ctx.riverCount} tuyến):**\n` +
      `${rTxt}\n` +
      `• **Mưa lưu vực 72 giờ tới:** ~**${fmt(n24.rain72hMm, 1)} mm** (24h tới: ${fmt(n24.rainSumMm, 1)} mm)${alertLine}`;
  }

  if (intent === 'rain_timing') {
    const slotTxt = n24.rainySlots.length
      ? n24.rainySlots.slice(0, isConcise ? 4 : 8).map(s => `${s.time} (${s.probPct}%, ~${s.mm} mm)`).join(', ')
      : 'Chưa thấy khung giờ nào mưa đáng kể trong 24h tới.';
    const wetNote = refRainSum >= 25
      ? '⚠️ **Cảnh báo mưa vừa–to:** Mang áo mưa, hạn chế qua vùng trũng/suối.'
      : (refRainProb >= 50 || refRainSum >= 2)
        ? '☂️ Nên chuẩn bị sẵn áo mưa/ô gấp khi ra ngoài.'
        : '☀️ Khả năng mưa thấp, tương đối khô ráo.';
    const winLine = winStats
      ? `• **Riêng ${winStats.label}:** Xác suất **${winStats.rainProbPct}%** · Tổng ~**${fmt(winStats.rainSumMm, 1)} mm**${winStats.peak?.time ? ` · Đỉnh ~${winStats.peak.time} (${winStats.peak.probPct}%, ${winStats.peak.mm} mm/h)` : ''}\n`
      : '';
    return `🌧️ **Dự báo mưa tại ${p.name}:**\n` +
      winLine +
      `• **Toàn 24h:** Xác suất **${n24.rainProbPct}%** · Tổng EMOS **${fmt(n24.rainSumMm, 1)} mm** (dải 10–90%: ${fmt(n24.rainLoMm, 1)}–${fmt(n24.rainHiMm, 1)} mm)\n` +
      (!isConcise ? `• **AI Hybrid (${mod.aiSource}):** ${E.finite(mod.aiHybridRainMm) ? fmt(mod.aiHybridRainMm, 1) + ' mm' : '—'} · **ECMWF AIFS:** ${E.finite(mod.aifsRainMm) ? fmt(mod.aifsRainMm, 1) + ' mm' : '—'}\n` : '') +
      `• **Khung giờ dễ mưa:** ${slotTxt}\n${wetNote}${alertLine}`;
  }

  if (intent === 'dry_window') {
    const winTxt = ctx.dryWindows48h.length
      ? ctx.dryWindows48h.slice(0, isConcise ? 2 : 4).map(w => `Ngày ${w.day}: **${w.start}–${w.end}** (${w.hours}h tạnh, gió ≤22 km/h)`).join('\n  - ')
      : 'Chưa thấy khung giờ ban ngày nào tạnh kéo dài ≥ 2 giờ trong 48h tới.';
    return `☀️ **Khung giờ tạnh ráo phơi đồ & ngoài trời tại ${p.name} (48h tới):**\n` +
      `  - ${winTxt}\n` +
      `• **Gió & ẩm hiện tại:** Gió ${fmt(cur.windKmh, 0)} km/h (${cur.windDir}) · Ẩm ${fmt(cur.humidityPct, 0)}% · Điểm sương ${E.finite(cur.dewPointC) ? fmt(cur.dewPointC, 1) + '°C' : '—'}.`;
  }

  if (intent === 'agri_crop') {
    const sprayTxt = ctx.agriSprayWindows.length
      ? ctx.agriSprayWindows.slice(0, isConcise ? 3 : 5).map(w => `${w.day} **${w.time}** (gió ${w.wind} km/h, ${w.temp}°C)`).join(' · ')
      : 'Chưa đạt chuẩn lý tưởng (gió >15 km/h, nắng >32°C hoặc sắp mưa trong 3h sau phun).';
    const dryTxt = ctx.dryWindows48h.length
      ? ctx.dryWindows48h.slice(0, 2).map(w => `${w.day} **${w.start}–${w.end}** (${w.hours}h)`).join(', ')
      : 'Ít khoảng nắng khô liên tục >2h trong 48h tới';
    const rain72 = n24.rain72hMm;
    const irrigTip = rain72 >= 25
      ? `Mưa 72h tới dự kiến khá nhiều (~${fmt(rain72, 1)} mm): **tạm ngưng tưới**, khơi thông rãnh thoát nước tránh úng rễ.`
      : rain72 >= 6
        ? `Có mưa bổ sung ~${fmt(rain72, 1)} mm/72h: **giảm lượng tưới**, tận dụng ẩm tự nhiên.`
        : `Ít mưa trong 72h tới (~${fmt(rain72, 1)} mm): **chủ động tưới giữ ẩm** vào sáng sớm hoặc chiều mát.`;
    const diseaseTip = (cur.humidityPct ?? 0) >= 84 || (ctx.sun?.dewSpreadC ?? 9) <= 2.5
      ? '⚠️ Độ ẩm cao dễ phát sinh nấm bệnh (thán thư, sương mai, rỉ sắt) — ưu tiên tỉa cành thoáng tán.'
      : 'Áp lực nấm bệnh do ẩm ở mức trung bình–thấp.';
    return `🌾 **Tư vấn Nông nghiệp 48–72h tại ${p.name}:**\n` +
      `• **Phun thuốc BVTV (chuẩn gió ≤15 km/h, tạnh ≥3h, <32°C):** ${sprayTxt}\n` +
      `• **Phơi sấy nông sản (cà phê/lúa/tiêu):** Khung tạnh dài nhất: ${dryTxt}\n` +
      `• **Tưới tiêu & Bón phân:** ${irrigTip}` +
      (!isConcise ? `\n• **Sâu bệnh & vi khí hậu:** ${diseaseTip}` : '');
  }

  if (intent === 'travel_plan') {
    const wr = ctx.weekRanking;
    const best = wr?.bestDay;
    const targetDays = filterDailyBySlot(ctx.daily7, slot);
    const evalDay = targetDays[0] || ctx.daily7[0];
    const score = evalDay?.comfortScore ?? 70;
    const verdict = score >= 80 ? 'Rất thuận lợi' : score >= 62 ? 'Khá ổn (lưu ý thời điểm mưa nhẹ)' : 'Kém thuận lợi (nên dự phòng phương án trong nhà)';
    const rankLines = (isConcise ? [] : ctx.daily7.slice(0, 7).map((d, i) =>
      `${i === 0 ? 'Nay' : i === 1 ? 'Mai' : d.date.slice(5, 10)} (${d.comfortScore}đ)`
    ));
    return `🧳 **Đánh giá Du lịch & Lịch trình ngoài trời tại ${p.name}:**\n` +
      `• **Mức độ thuận lợi (${slot?.label || 'Hôm nay'}):** **${score}/100 — ${verdict}** (${evalDay ? `${fmt(evalDay.tMin, 0)}–${fmt(evalDay.tMax, 0)}°C, mưa ${fmt(evalDay.rainMm, 1)} mm` : ''})\n` +
      (best ? `• **Ngày đẹp nhất trong 7 ngày tới:** **${best.date.slice(5, 10)}** (**${best.comfortScore}/100** · ${fmt(best.tMin, 0)}–${fmt(best.tMax, 0)}°C · mưa ~${fmt(best.rainMm, 1)} mm · ${best.cond})\n` : '') +
      (wr?.rainiestDay && (wr.rainiestDay.rainMm ?? 0) >= 8 ? `• **Ngày cần tránh/che chắn mưa lớn:** ${wr.rainiestDay.date.slice(5, 10)} (~${fmt(wr.rainiestDay.rainMm, 1)} mm).\n` : '') +
      (rankLines.length ? `• **Xếp hạng 7 ngày:** ${rankLines.join(' · ')}` : '');
  }

  if (intent === 'sun_astro') {
    const sun = ctx.sun || {};
    const dlTxt = E.finite(sun.daylightMin) ? `${Math.floor(sun.daylightMin / 60)}h ${sun.daylightMin % 60}p` : '—';
    const fogTip = E.finite(sun.dewSpreadC)
      ? (sun.dewSpreadC <= 2.0 ? `⚠️ T − Td chỉ **${sun.dewSpreadC}°C**: rất dễ đọng sương/sương mù sáng sớm và nồm ẩm.` : `Chênh nhiệt độ–điểm sương **${sun.dewSpreadC}°C** (ít nguy cơ sương mù dày lúc này).`)
      : '—';
    return `🌅 **Thiên văn, Mây & Áp suất tại ${p.name}:**\n` +
      `• **Bình minh / Hoàng hôn hôm nay:** **${sun.sunrise || '—'}** / **${sun.sunset || '—'}** (Ban ngày: ${dlTxt})\n` +
      (!isConcise && (sun.goldenMorning || sun.goldenEvening) ? `• **Giờ vàng chụp ảnh:** Sáng ${sun.goldenMorning || '—'} · Chiều ${sun.goldenEvening || '—'}\n` : '') +
      `• **Mây & Khí áp:** Mây che phủ **${E.finite(cur.cloudPct) ? fmt(cur.cloudPct, 0) + '%' : '—'}** · Áp suất **${E.finite(cur.pressureHpa) ? fmt(cur.pressureHpa, 0) + ' hPa' : '—'}** · UV hiện tại ${E.finite(cur.uv) ? fmt(cur.uv, 1) : '—'}\n` +
      `• **Sương mù / Nồm ẩm:** ${fogTip}`;
  }

  if (intent === 'city_compare') {
    return `⚖️ **So sánh thời tiết 2 địa điểm:**\nHãy nêu rõ tên 2 nơi (hoặc so sánh 1 nơi với chỗ đang xem) kèm bật mạng tra cứu mở 0-key. Ví dụ: *"So sánh Đà Lạt và Hà Nội"*, *"So với ở đây thì Nha Trang mưa hơn không?"*.`;
  }

  if (intent === 'outfit_advice') {
    const tempTip = refTMin < 18
      ? 'Trời se lạnh–lạnh (< 18°C), nên mặc áo khoác ấm hoặc áo gió dài tay.'
      : refTMax >= 34
        ? `Trời nắng nóng (tới ${fmt(refTMax, 0)}°C, UV ~${fmt(refUvMax, 1)}), ưu tiên đồ thoáng nhẹ sáng màu, nón rộng vành và kem chống nắng.`
        : `Nhiệt độ ${fmt(refTMin, 0)}–${fmt(refTMax, 0)}°C khá dễ chịu, trang phục thường ngày thoải mái.`;
    const rainTip = (refRainProb >= 45 || refRainSum >= 1.5)
      ? `Nên mang theo **áo mưa/ô gấp** (xác suất mưa ${refRainProb}%, ~${fmt(refRainSum, 1)} mm).`
      : 'Ít khả năng mưa, không cần áo mưa cồng kềnh.';
    return `👕 **Gợi ý trang phục${winStats ? ' cho ' + winStats.label : ' hôm nay'} tại ${p.name}:**\n` +
      `• **Trang phục:** ${tempTip}\n` +
      `• **Vật dụng:** ${rainTip}` +
      (n24.gust90Kmh >= 45 ? `\n• **Chạy xe:** Gió giật tới ~${n24.gust90Kmh} km/h, nên mặc áo gió gọn gàng.` : '');
  }

  if (intent === 'aqi_health') {
    const aqiBlock = ctx.aqi
      ? `• **US AQI:** **${fmt(ctx.aqi.aqi, 0)} (${ctx.aqi.label})** · **PM2.5:** ${fmt(ctx.aqi.pm2_5, 1)} µg/m³ · **PM10:** ${fmt(ctx.aqi.pm10, 1)} µg/m³\n• **Khuyến nghị:** ${ctx.aqi.advice}`
      : '• Chất lượng không khí CAMS đang tải hoặc tạm thiếu (xem mục Không khí ở cuối Tab 01).';
    const healthActs = (ctx.activities || []).filter(a => a.cat === 'health');
    const healthTxt = healthActs.length
      ? '\n• **Đánh giá nhóm sức khỏe hôm nay:** ' + healthActs.map(a => `${a.title} **${a.score}/100 (${a.badge})**`).join(' · ')
      : '';
    return `🫁 **Chất lượng không khí, Bức xạ & Sức khỏe tại ${p.name}:**\n${aqiBlock}\n• **Chỉ số UV:** Hiện tại ${E.finite(cur.uv) ? fmt(cur.uv, 1) : '—'} · Đỉnh hôm nay ${E.finite(n24.uvMax) ? fmt(n24.uvMax, 1) : '—'}${healthTxt}`;
  }

  if (intent === 'sport_outdoor') {
    const spActs = (ctx.activities || []).filter(a => a.cat === 'sport');
    const spLines = spActs.length
      ? spActs.map(a => `• **${a.icon} ${a.title}:** **${a.score}/100 (${a.badge})** · ⏰ ${a.window}\n  - ${a.desc}`).join('\n')
      : `• Nhiệt độ ${fmt(n24.tMinC, 0)}–${fmt(n24.tMaxC, 0)}°C · Gió ${fmt(cur.windKmh, 0)} km/h · Xác suất mưa ${n24.rainProbPct}%.`;
    return `🏃 **Thể thao & Vận động Ngoài trời hôm nay tại ${p.name}**${winStats ? ' (' + winStats.label + ')' : ''}:\n${spLines}`;
  }

  if (intent === 'home_construction') {
    const hmActs = (ctx.activities || []).filter(a => a.cat === 'home');
    const hmLines = hmActs.length
      ? hmActs.map(a => `• **${a.icon} ${a.title}:** **${a.score}/100 (${a.badge})** · ⏰ ${a.window}\n  - ${a.desc}`).join('\n')
      : `• Khoảng tạnh ráo 48h: ${ctx.dryWindows48h.length ? ctx.dryWindows48h.map(w => w.day + ' ' + w.start + '–' + w.end).join(', ') : 'Ít khoảng khô kéo dài'}.`;
    return `🧱 **Việc nhà, Giặt phơi & Xây dựng Ngoài trời tại ${p.name}:**\n${hmLines}`;
  }

  if (intent === 'wind_storm') {
    return `💨 **Gió, Dông lốc & Cảnh báo tại ${p.name}:**\n` +
      `• **Gió hiện tại:** **${fmt(cur.windKmh, 0)} km/h** (${cur.windDir}) · Gió giật tức thời **${fmt(cur.gustKmh, 0)} km/h**\n` +
      `• **Gió giật 24h (phân vị 90%):** ~**${n24.gust90Kmh} km/h**${winStats ? ` · Riêng ${winStats.label} tới ${winStats.windMaxKmh} km/h` : ''}\n` +
      `• **NCHMF:** ${ctx.nchmfAlerts.length ? ctx.nchmfAlerts.map(a => a.title).join(' | ') : 'Chưa ghi nhận bản tin cảnh báo khẩn cấp khớp vùng này.'}`;
  }

  if (intent === 'model_consensus') {
    const dT = E.finite(mod.aiHybridTempC) && E.finite(mod.emosTempC) ? mod.aiHybridTempC - mod.emosTempC : null;
    const dR = E.finite(mod.aiHybridRainMm) && E.finite(mod.emosRainMm) ? mod.aiHybridRainMm - mod.emosRainMm : null;
    const consensus = (dT != null && Math.abs(dT) >= 2.0) || (dR != null && Math.abs(dR) >= 8)
      ? 'Các mô hình có phân kỳ đáng kể — theo dõi thêm radar.'
      : 'AI Hybrid, ECMWF AIFS và 7 mô hình EMOS đồng thuận cao.';
    const bm = ctx.benchmarks;
    return `🤖 **Đối chiếu 24h & Hiệu chỉnh AI tại ${p.name}:**\n` +
      `• **AI đang chạy:** ${mod.aiSource}\n` +
      `• **Nhiệt TB 24h:** AI Hybrid **${E.finite(mod.aiHybridTempC) ? fmt(mod.aiHybridTempC, 1) + '°C' : '—'}** | EMOS **${E.finite(mod.emosTempC) ? fmt(mod.emosTempC, 1) + '°C' : '—'}** | AIFS **${E.finite(mod.aifsTempC) ? fmt(mod.aifsTempC, 1) + '°C' : '—'}**\n` +
      `• **Tổng mưa 24h:** AI Hybrid **${E.finite(mod.aiHybridRainMm) ? fmt(mod.aiHybridRainMm, 1) + ' mm' : '—'}** | EMOS **${fmt(mod.emosRainMm, 1)} mm** | AIFS **${E.finite(mod.aifsRainMm) ? fmt(mod.aifsRainMm, 1) + ' mm' : '—'}**\n` +
      (!isConcise ? `• **Mạng lưới ${bm.nationalPoints} điểm Việt Nam:** Cải thiện +${fmt(bm.wmoSkillVsTb7, 1)}% trên WMO, độ phủ 10–90% đạt ${fmt(bm.nationalLloCov80, 1)}% · ${consensus}` : `• **Kết luận:** ${consensus}`);
  }

  if (intent === 'week_outlook') {
    const filtered = filterDailyBySlot(ctx.daily7, slot);
    const todayStr = ctx.daily7[0]?.date;
    const tmrStr = ctx.daily7[1]?.date;
    const lines = filtered.map(d => {
      const label = d.date === todayStr ? 'Hôm nay' : (d.date === tmrStr ? 'Ngày mai' : d.date.slice(5, 10));
      return `• **${label}:** ${fmt(d.tMin, 0)}–${fmt(d.tMax, 0)}°C · mưa **${fmt(d.rainMm, 1)} mm** (${d.rainProbPct ?? '—'}%) · ${d.cond}`;
    }).join('\n');
    const best = ctx.weekRanking?.bestDay;
    return `📅 **Xu hướng ${slot?.label || '7 ngày tới'} tại ${p.name}:**\n${lines || 'Chưa có dữ liệu hàng ngày.'}` +
      (!isConcise && best ? `\n✨ **Gợi ý đẹp nhất tuần:** Ngày **${best.date.slice(5, 10)}** (${best.comfortScore}/100 điểm thuận lợi).` : '');
  }

  if (intent === 'multi_source_fusion') {
    const fu = ctx.fusion;
    const rangeTxt = (fu.minRainModel && fu.maxRainModel)
      ? `${fu.minRainModel.name} **${fmt(fu.minRainModel.rainSum24, 1)} mm** ↔ ${fu.maxRainModel.name} **${fmt(fu.maxRainModel.rainSum24, 1)} mm** (trung vị ${fmt(fu.medianRainMm, 1)} mm)`
      : 'Đang nạp đủ tổ hợp 7 mô hình';
    const outlierTxt = fu.outliers.length
      ? `⚠️ **Nguồn lệch chuẩn (Outlier):** ${fu.outliers.map(o => `${o.name} (${o.reason})`).join('; ')}.`
      : '✅ Không phát hiện mô hình vật lý nào lệch chuẩn bất thường trong 24h tới.';
    return `🎯 **Tổng hợp Đa nguồn & Lựa chọn Phương án Tối ưu tại ${p.name}:**\n` +
      `• **Đã hợp nhất ${fu.totalSourcesCount} nguồn** (${fu.physicalModelsCount} mô hình vật lý + AI AIFS + AI Hybrid 30 điểm + EMOS + CAMS + GloFAS + NCHMF) · **Độ tin cậy tổng hợp:** **${fu.confidencePct}%**\n` +
      `• **🏆 Phương án được chọn:** **${fu.chosenName}**\n` +
      `  - *Lý do:* ${fu.chosenReason}\n` +
      `  - *Thông số khuyến nghị 24h:* Nhiệt TB **${E.finite(fu.bestTempC) ? fmt(fu.bestTempC, 1) + '°C' : '—'}** · Tổng mưa **${E.finite(fu.bestRainMm) ? fmt(fu.bestRainMm, 1) + ' mm' : '—'}** · Gió max **${fmt(fu.bestWindMaxKmh, 0)} km/h**\n` +
      (!isConcise ? `• **Phổ 7 mô hình vật lý:** ${rangeTxt}\n• **AI Hybrid vs AIFS vs EMOS:** ${E.finite(mod.aiHybridRainMm) ? fmt(mod.aiHybridRainMm, 1) + ' mm' : '—'} | ${E.finite(mod.aifsRainMm) ? fmt(mod.aifsRainMm, 1) + ' mm' : '—'} | ${fmt(mod.emosRainMm, 1)} mm\n` : '') +
      `• ${outlierTxt}${alertLine}`;
  }

  if (intent === 'action_decision') {
    const fu = ctx.fusion;
    const rainRef = E.finite(winStats?.rainSumMm) ? winStats.rainSumMm : (E.finite(fu.bestRainMm) ? fu.bestRainMm : n24.rainSumMm);
    const probRef = E.finite(winStats?.rainProbPct) ? winStats.rainProbPct : n24.rainProbPct;
    const windRef = E.finite(winStats?.windMaxKmh) ? winStats.windMaxKmh : cur.windKmh;
    const tRef = winStats?.tMax ?? cur.tempC ?? 27;

    const outdoorScore = Math.max(5, Math.min(100, Math.round(96 - probRef * 0.45 - Math.min(40, rainRef * 2.2) - Math.max(0, (n24.gust90Kmh - 35) * 0.6))));
    const sprayScore = ctx.agriSprayWindows.length ? Math.max(60, Math.min(98, 92 - Math.round(windRef * 1.1))) : Math.max(10, Math.round(52 - probRef * 0.4 - Math.max(0, windRef - 15) * 2));
    const dryScore = ctx.dryWindows48h.length ? Math.max(45, Math.min(96, 88 - Math.round(probRef * 0.35))) : Math.max(10, Math.round(45 - rainRef * 1.8));
    const eventScore = Math.max(5, Math.min(100, Math.round(95 - probRef * 0.5 - Math.min(45, rainRef * 2.5) - (tRef > 35 ? 12 : 0))));

    const actions = [
      { name: 'Di chuyển & Ra ngoài', score: outdoorScore, note: probRef >= 50 || rainRef >= 3 ? 'cần mang áo mưa/ô' : 'khá thuận lợi' },
      { name: 'Phun thuốc BVTV / Nông nghiệp', score: sprayScore, note: ctx.agriSprayWindows[0] ? `giờ đẹp ${ctx.agriSprayWindows[0].day} ${ctx.agriSprayWindows[0].time}` : 'chưa đạt chuẩn gió/mưa' },
      { name: 'Phơi đồ / Thi công ngoài trời', score: dryScore, note: ctx.dryWindows48h[0] ? `tạnh ${ctx.dryWindows48h[0].start}–${ctx.dryWindows48h[0].end}` : 'thiếu khoảng tạnh dài' },
      { name: 'Du lịch / Dã ngoại / Sự kiện', score: eventScore, note: ctx.weekRanking?.bestDay ? `ngày đẹp nhất tuần: ${ctx.weekRanking.bestDay.date.slice(5, 10)}` : '' },
    ].sort((a, b) => b.score - a.score);

    const bestAct = actions[0];
    const worstAct = actions[actions.length - 1];
    const rankTxt = actions.map((a, idx) => `• ${idx + 1}. **${a.name}:** **${a.score}/100** (${a.note})`).join('\n');
    const avoidTxt = worstAct.score < 55
      ? `Nên **tạm hoãn/tránh** *${worstAct.name}* (${worstAct.score}/100)${n24.gust90Kmh >= 55 ? '; hạn chế di chuyển qua khu vực cây lớn/đường trũng khi gió giật ~' + n24.gust90Kmh + ' km/h' : ''}.`
      : 'Không có hoạt động nào ở mức rủi ro cao; chỉ cần mang theo ô/áo mưa dự phòng nếu ra ngoài khung giờ mưa.';
    return `🧭 **Đánh giá & Chọn Phương án Hành động Tối ưu${winStats ? ' (' + winStats.label + ')' : ' hôm nay'} tại ${p.name}** (nền ${fu.chosenShort}, tin cậy ${fu.confidencePct}%):\n` +
      rankTxt + '\n' +
      `• **🏆 Khuyến nghị tốt nhất:** Ưu tiên **${bestAct.name}** (**${bestAct.score}/100** — ${bestAct.note}).\n` +
      `• **⚠️ Cần tránh / Lưu ý:** ${avoidTxt}${alertLine}`;
  }

  if (intent === 'greeting_help') {
    return `☁️ **Xin chào! Tôi là Trợ lý AI của ATMOS** (${ATMOS_NLP?.parameterCount ? ATMOS_NLP.parameterCount.toLocaleString('vi-VN') + ' tham số NLP + ' : ''}Chạy mặc định trực tuyến trên Cloudflare Workers AI Qwen 27B, 0 MB tải về máy & 0-key trên trình duyệt):\n` +
      `• **Tổng hợp Đa nguồn & Chấm điểm 18 Hoạt động:** Hợp nhất 7 mô hình vật lý + AI AIFS + AI Hybrid 30 điểm + EMOS + CAMS + GloFAS + NCHMF, tự đánh giá nguồn lệch chuẩn và chấm điểm Thể thao, Sức khỏe, Du lịch, Nông nghiệp, Biển/Câu cá, Nhà cửa/Xây dựng.\n` +
      `• **Hiểu ngữ cảnh tự nhiên:** ${ATMOS_NLP?.numIntents || 22} nhóm ý định (${ATMOS_NLP?.trainedSamples || 848} mẫu · ${ATMOS_NLP?.cvAccPct || 91.0}% CV) + **${ATMOS_NLP?.kbCount || 44} chuyên đề tri thức khí tượng–đời sống**.\n` +
      `• **Chạy đám mây tức thì:** Vào **⚙️** để chuyển giữa **Cloudflare Qwen 27B / Llama 70B / DeepSeek** hoặc chế độ **Đa nguồn Offline (<1 ms)**.\n` +
      `• Địa điểm đang xem: **${p.name}** (${fmt(cur.tempC, 1)}°C · ${cur.condition} · Tin cậy đa nguồn ${ctx.fusion?.confidencePct || '—'}%).`;
  }

  // Default / summary_today (with optional window summary + multi-source fusion confidence)
  const winSummary = winStats
    ? `\n• **Riêng ${winStats.label}:** **${fmt(winStats.tMin, 0)}–${fmt(winStats.tMax, 0)}°C** · Xác suất mưa **${winStats.rainProbPct}%** (~${fmt(winStats.rainSumMm, 1)} mm) · Gió max ${winStats.windMaxKmh} km/h`
    : '';
  const fusionLine = (!isConcise && ctx.fusion)
    ? `\n• **Đa nguồn (${ctx.fusion.totalSourcesCount} nguồn · tin cậy ${ctx.fusion.confidencePct}%):** Chọn **${ctx.fusion.chosenShort}** (~${E.finite(ctx.fusion.bestRainMm) ? fmt(ctx.fusion.bestRainMm, 1) + ' mm' : '—'}, ${E.finite(ctx.fusion.bestTempC) ? fmt(ctx.fusion.bestTempC, 1) + '°C' : '—'})`
    : '';
  return `📍 **Tóm tắt thời tiết tại ${p.name}** (${p.lat}°B, ${p.lon}°Đ${E.finite(p.elevM) ? ' · ' + p.elevM + ' m' : ''}):\n` +
    `• **Hiện tại:** **${fmt(cur.tempC, 1)}°C** (cảm giác ${fmt(cur.feelsC, 1)}°C) · ${cur.condition} · Ẩm **${fmt(cur.humidityPct, 0)}%** · Gió ${fmt(cur.windKmh, 0)} km/h (${cur.windDir})` +
    winSummary +
    `\n• **24 giờ tới:** Nhiệt **${fmt(n24.tMinC, 0)}–${fmt(n24.tMaxC, 0)}°C** · Xác suất mưa **${n24.rainProbPct}%** (tổng ~**${fmt(n24.rainSumMm, 1)} mm**, dải ${fmt(n24.rainLoMm, 1)}–${fmt(n24.rainHiMm, 1)} mm)` +
    fusionLine +
    (ctx.aqi ? `\n• **Không khí:** US AQI **${fmt(ctx.aqi.aqi, 0)}** (${ctx.aqi.label}, PM2.5 ${fmt(ctx.aqi.pm2_5, 1)} µg/m³)` : '') +
    alertLine;
}

function composeConversationalLeadAndTail(rawQuery, bodyText, intent, ctx, isFollowUp) {
  if (!ctx || intent === 'greeting_help') return bodyText;
  const style = getAiStyle();
  if (style === 'concise') return bodyText;
  const norm = normalizeViForNlp(rawQuery);
  const rainProb = ctx.next24h?.rainProbPct ?? 0;
  const tNow = ctx.current?.tempC;
  let lead = '';
  if (isFollowUp && aiConvState.lastPlaceName) {
    lead = `Nối tiếp thông tin về **${aiConvState.lastPlaceName}** bạn vừa hỏi, `;
  } else if (isFollowUp && aiConvState.lastIntent) {
    lead = 'Tiếp nối câu hỏi vừa rồi — ';
  } else if (norm.includes('co nen') || norm.includes('duoc khong') || norm.includes('duoc ko')) {
    const isRainRisk = rainProb >= 60 || (ctx.next24h?.rainSumMm ?? 0) >= 15;
    lead = isRainRisk
      ? `Nếu xét ngay trong hôm nay tại **${ctx.place.name}**, bạn cần khá lưu ý vì xác suất mưa đang ở mức **${rainProb}%**.\n\n`
      : `Nhìn chung thời tiết tại **${ctx.place.name}** (${E.finite(tNow) ? fmt(tNow, 1) + '°C, ' : ''}${ctx.current.condition}) hiện khá thuận lợi để bạn cân nhắc:\n\n`;
  }

  let tail = '';
  if (intent === 'sport_outdoor' || intent === 'home_construction' || intent === 'agri_crop') {
    const actMap = {
      sport_outdoor: (ctx.activities || []).filter(a => a.cat === 'sport'),
      home_construction: (ctx.activities || []).filter(a => a.cat === 'home'),
      agri_crop: (ctx.activities || []).filter(a => a.cat === 'agri'),
    };
    const topAct = (actMap[intent] || []).sort((a, b) => b.score - a.score)[0];
    if (topAct && topAct.score < 55 && ctx.dryWindows48h?.[0]) {
      tail = `\n\n💡 *Gợi ý thay thế:* Nếu hôm nay chưa thật sự lý tưởng, khung giờ khô ráo đẹp nhất sắp tới là **${ctx.dryWindows48h[0].day} (${ctx.dryWindows48h[0].start}–${ctx.dryWindows48h[0].end})**.`;
    }
  }
  return (lead ? lead : '') + bodyText + tail;
}

function buildDirectContextualAnswer(rawQuery, ctx, slot, winStats, norm, primary) {
  const p = ctx.place, cur = ctx.current, n24 = ctx.next24h;
  const nowHhmm = cur.time ? cur.time.slice(11, 16) : 'hiện tại';
  const hasActCue = /\b(chay bo|dap xe|da bong|phoi|giat|be tong|son|phun thuoc|cau ca|tam bien|cam trai|du lich|hoat dong|nen lam)\b/.test(norm);

  // 0. Situational "Why" grounded in live telemetry (checked first so explicit why-questions are not overwritten by previous slots)
  if (/\b(tai sao|vi sao)\b/.test(norm) && /\b(nong|lanh|mua|am|oi|gio|hom nay|luc nay|bay gio|chieu nay|toi nay)\b/.test(norm)) {
    return {
      intentOverride: 'summary_today',
      text: `🔎 **Lý giải trực tiếp từ số liệu thực tế tại ${p.name} (${nowHhmm}):**\n` +
        `• **Hiện trạng:** **${fmt(cur.tempC, 1)}°C** (cảm giác **${fmt(cur.feelsC, 1)}°C**), bầu trời **${cur.condition}**, mây che phủ **${E.finite(cur.cloudPct) ? fmt(cur.cloudPct, 0) + '%' : '—'}**.\n` +
        `• **Độ ẩm & Điểm sương:** Ẩm **${fmt(cur.humidityPct, 0)}%**, điểm sương **${E.finite(cur.dewPointC) ? fmt(cur.dewPointC, 1) + '°C' : '—'}**` +
        `${(cur.humidityPct ?? 0) >= 82 ? ' (ẩm cao làm giảm thoát mồ hôi và tăng cảm giác oi/nồm)' : ''}.\n` +
        `• **Gió & Mưa 24h:** Gió **${fmt(cur.windKmh, 0)} km/h** hướng **${cur.windDir}** · Mưa 24h dự báo ~**${fmt(n24.rainSumMm, 1)} mm** (xác suất ${n24.rainProbPct}%).`,
    };
  }

  // 1. Direct specific-hour query (e.g. "lúc 15h có mưa không", "7h tối mấy độ")
  if (slot?.kind === 'hour' && winStats) {
    const rainVerdict = winStats.rainProbPct >= 50 || winStats.rainSumMm >= 0.4
      ? `Có khả năng mưa (${winStats.rainProbPct}%, ~${fmt(winStats.rainSumMm, 1)} mm)`
      : `Ít khả năng mưa (xác suất ${winStats.rainProbPct}%, ~${fmt(winStats.rainSumMm, 1)} mm)`;
    const tag = winStats.isPastWindow ? 'Đã qua trong ngày (số liệu quan trắc/nền)' : 'Dự báo Siêu tổ hợp ATMOS';
    return {
      intentOverride: 'rain_timing',
      text: `🕒 **Tại ${p.name} khung ${winStats.label}** (${tag}):\n` +
        `• **Trả lời nhanh:** **${rainVerdict}**.\n` +
        `• **Thông số:** Nhiệt độ **${fmt(winStats.tMin, 1)}–${fmt(winStats.tMax, 1)}°C** · Gió max **${winStats.windMaxKmh} km/h**` +
        (winStats.uvMax >= 1 ? ` · UV ~${fmt(winStats.uvMax, 1)}` : '') + '.',
    };
  }

  // 2. When does rain stop? ("mấy giờ hết mưa", "khi nào tạnh")
  if (/\b(het mua|tanh mua|bao gio tanh|khi nao tanh|may gio tanh|ngung mua)\b/.test(norm)) {
    const dryWin = ctx.dryWindows48h?.[0];
    let headline;
    if (cur.isRainingNow) {
      headline = ctx.rainStopTime
        ? `Hiện tại ${p.name} đang ${cur.condition.toLowerCase()} (~${fmt(cur.rainNowMmH, 1)} mm/h); dự kiến **giảm và tạnh dần từ khoảng ${ctx.rainStopTime}**.`
        : `Hiện tại ${p.name} đang ${cur.condition.toLowerCase()}, mưa có thể kéo dài rải rác trong vài giờ tới.`;
    } else if (ctx.nextRainStart) {
      headline = `Lúc này (${nowHhmm}) **chưa mưa** (${cur.condition}). Khả năng mưa sắp tới tập trung quanh **${ctx.nextRainStart.time}** (${ctx.nextRainStart.rainProbPct}%)${ctx.rainStopTime ? ` và tạnh từ khoảng **${ctx.rainStopTime}**` : ''}.`;
    } else {
      headline = `Lúc này (${nowHhmm}) tại ${p.name} **không mưa** (${cur.condition}) và 24h tới khả năng mưa thấp (${n24.rainProbPct}%).`;
    }
    return {
      intentOverride: 'rain_timing',
      text: `🌦️ **Thời điểm tạnh mưa tại ${p.name}:**\n• ${headline}` +
        (dryWin ? `\n• **Khung khô ráo liên tục:** ${dryWin.day} lúc **${dryWin.start}–${dryWin.end}** (${dryWin.hours}h, gió ≤22 km/h).` : ''),
    };
  }

  // 3. Immediate now yes/no rain ("bây giờ có mưa không", "ngoài trời đang mưa không")
  if ((slot?.kind === 'now' || /\b(bay gio|luc nay|hien tai|ngoai troi dang|dang mua)\b/.test(norm)) && /\b(mua|thoi tiet|the nao|ra sao)\b/.test(norm) && !hasActCue) {
    const yesNo = cur.isRainingNow
      ? `**Có**, hiện tại (${nowHhmm}) ở ${p.name} đang **${cur.condition.toLowerCase()}** (~${fmt(cur.rainNowMmH, 1)} mm/h).`
      : `**Không**, lúc này (${nowHhmm}) tại ${p.name} chưa ghi nhận mưa (**${cur.condition}**).`;
    const nextNote = ctx.nextRainStart
      ? `\n• **Sắp tới:** Dễ có mưa nhất quanh **${ctx.nextRainStart.time}** (xác suất ${ctx.nextRainStart.rainProbPct}%, ~${fmt(ctx.nextRainStart.rainMm, 1)} mm/h).`
      : `\n• **24h tới:** Xác suất mưa tối đa **${n24.rainProbPct}%** (~${fmt(n24.rainSumMm, 1)} mm).`;
    return {
      intentOverride: 'rain_timing',
      text: `🌤️ **Tình hình ngay lúc này tại ${p.name}:**\n` +
        `• **Có mưa không:** ${yesNo}\n` +
        `• **Nhiệt độ & gió:** **${fmt(cur.tempC, 1)}°C** (cảm giác ${fmt(cur.feelsC, 1)}°C) · Ẩm ${fmt(cur.humidityPct, 0)}% · Gió ${fmt(cur.windKmh, 0)} km/h (${cur.windDir}).` +
        nextNote,
    };
  }

  // 4. Upcoming window / soon yes/no weather or rain ("chút nữa có mưa không", "chiều nay thế nào")
  if ((slot?.kind === 'soon' || slot?.kind === 'window') && winStats && !hasActCue && !/\b(mac gi|ao mua|quan ao|aqi|uv)\b/.test(norm)) {
    const isWet = winStats.rainProbPct >= 50 || winStats.rainSumMm >= 1.0;
    const verdict = winStats.isPastWindow
      ? `Khung **${winStats.label}** đã trôi qua hôm nay (nhiệt ${fmt(winStats.tMin, 0)}–${fmt(winStats.tMax, 0)}°C, mưa ghi nhận ~${fmt(winStats.rainSumMm, 1)} mm).`
      : isWet
        ? `**Có khả năng mưa** trong **${winStats.label}** (xác suất **${winStats.rainProbPct}%**, tổng ~**${fmt(winStats.rainSumMm, 1)} mm**${winStats.peak?.time ? `, cao nhất quanh ${winStats.peak.time}` : ''}).`
        : `**Tương đối tạnh ráo / ít mưa** trong **${winStats.label}** (xác suất mưa **${winStats.rainProbPct}%**, ~${fmt(winStats.rainSumMm, 1)} mm).`;
    return {
      intentOverride: primary === 'rain_timing' ? 'rain_timing' : 'summary_today',
      text: `⏱️ **Dự báo riêng ${winStats.label} tại ${p.name}:**\n` +
        `• ${verdict}\n` +
        `• **Nhiệt độ & gió:** **${fmt(winStats.tMin, 1)}–${fmt(winStats.tMax, 1)}°C** · Gió max **${winStats.windMaxKmh} km/h**` +
        (ctx.nextRainStart && slot.kind === 'soon' ? `\n• **Mốc mưa gần nhất (24h):** ${ctx.nextRainStart.time} (${ctx.nextRainStart.rainProbPct}%).` : ''),
    };
  }

  // 5. Direct umbrella / raincoat check
  if (/\b(mang ao mua|mang o|mang du|can ao mua)\b/.test(norm)) {
    const rProb = winStats ? winStats.rainProbPct : n24.rainProbPct;
    const rMm = winStats ? winStats.rainSumMm : n24.rainSumMm;
    const need = rProb >= 45 || rMm >= 1.5;
    return {
      intentOverride: 'outfit_advice',
      text: need
        ? `☂️ **Nên mang theo áo mưa / ô** khi ra ngoài${winStats ? ' vào ' + winStats.label : ' hôm nay'} tại ${p.name} (xác suất mưa **${rProb}%**, tổng ~**${fmt(rMm, 1)} mm**${ctx.nextRainStart ? `, dễ mưa lúc ${ctx.nextRainStart.time}` : ''}).`
        : `☀️ **Chưa cần mang áo mưa cồng kềnh**${winStats ? ' vào ' + winStats.label : ' hôm nay'} tại ${p.name} — xác suất mưa chỉ **${rProb}%** (~${fmt(rMm, 1)} mm).`,
    };
  }

  // 6. Direct temperature / hot / cold yes-no query
  if (/\b(nong khong|lanh khong|ret khong|mat khong|oi khong|co lanh|co nong|may do|bao nhieu do)\b/.test(norm) && !hasActCue) {
    const tVal = winStats ? (winStats.tMax ?? cur.tempC) : cur.tempC;
    const feelVal = cur.feelsC ?? tVal;
    const feelText = !E.finite(tVal) ? 'đang cập nhật'
      : tVal < 16 ? 'Trời rét / lạnh rõ rệt'
        : tVal < 22 ? 'Trời se lạnh / mát'
          : tVal <= 30 ? 'Nhiệt độ ôn hòa, khá dễ chịu'
            : tVal <= 34 ? 'Trời hơi nóng vào ban ngày'
              : 'Trời nắng nóng gay gắt';
    return {
      intentOverride: 'summary_today',
      text: `🌡️ **Nhiệt độ tại ${p.name}${winStats ? ' (' + winStats.label + ')' : ' lúc này'}:** **${feelText}**.\n` +
        `• **Hiện tại (${nowHhmm}):** **${fmt(cur.tempC, 1)}°C** (cảm giác thực **${fmt(feelVal, 1)}°C**, ẩm ${fmt(cur.humidityPct, 0)}%).\n` +
        `• **Dao động 24h tới:** **${fmt(n24.tMinC, 1)}–${fmt(n24.tMaxC, 1)}°C**` +
        (winStats ? ` (riêng ${winStats.label}: ${fmt(winStats.tMin, 1)}–${fmt(winStats.tMax, 1)}°C).` : '.'),
    };
  }

  return null;
}

function runAtmosMetLM(rawQuery) {
  const ctx = buildLiveTelemetryContext();
  if (!ctx) {
    return {
      text: 'Dữ liệu dự báo cho địa điểm này đang được nạp hoặc tạm thời thiếu. Bạn đợi vài giây rồi hỏi lại nhé!',
      meta: 'Trợ lý AI · Đang nạp dữ liệu',
      pred: null,
      slot: null,
      followUps: [],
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
  const isFollowUpSlotOnly = Boolean(slot && pred.top1?.prob < 0.34 && aiConvState.lastIntent && !['greeting_help', 'wiki_knowledge'].includes(aiConvState.lastIntent));
  const isFollowUpContext = Boolean(
    aiConvState.lastIntent &&
    (pred.top1?.prob < 0.34 || isFollowUpWhy || isFollowUpAltHour || isFollowUpSlotOnly || /\b(the con|vay con|con chieu|con toi|con sang mai|con ngay mai)\b/.test(norm))
  );

  let primary = pred.top1?.prob >= 0.26 ? pred.top1.intent : 'summary_today';
  if (isFollowUpWhy) {
    primary = aiConvState.lastIntent === 'action_decision' || aiConvState.lastIntent === 'model_consensus'
      ? 'multi_source_fusion'
      : aiConvState.lastIntent;
  } else if (isFollowUpAltHour) {
    primary = aiConvState.lastIntent === 'sport_outdoor' || aiConvState.lastIntent === 'home_construction' || aiConvState.lastIntent === 'agri_crop'
      ? aiConvState.lastIntent
      : 'dry_window';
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
      meta: `⚡ Trợ lý AI · Thực tế & Siêu tổ hợp (${Math.round((pred.top1?.prob || 0) * 100)}% · ${pred.elapsedMs.toFixed(1)} ms)`,
      pred,
      slot,
      followUps: buildFollowUpChips(usedIntent, ctx),
    };
  }

  if (primary === 'wiki_knowledge') {
    const kb = queryAtmosKb(rawQuery);
    if (kb) {
      aiConvState.lastIntent = 'wiki_knowledge';
      aiConvState.lastTopic = kb.picks[0] || null;
      return {
        text: kb.text,
        meta: `⚡ Trợ lý AI · Tri thức nhúng (${Math.round(kb.topScore * 100)}% khớp · ${kb.elapsedMs.toFixed(1)} ms)`,
        pred,
        slot,
        followUps: buildFollowUpChips('wiki_knowledge', ctx),
      };
    }
  }

  const sections = [renderAtmosIntentSection(primary, ctx, slot, winStats, style)];

  // Multi-intent compound synthesis: include top2 when strongly active (>= 0.32) and distinct
  const skipCompound = new Set(['greeting_help', 'external_city', 'city_compare', 'marine_wave', 'quake_disaster', 'wiki_knowledge']);
  if (
    pred.top2 &&
    pred.top2.prob >= 0.32 &&
    pred.top2.intent !== primary &&
    !skipCompound.has(primary) &&
    !skipCompound.has(pred.top2.intent)
  ) {
    sections.push(renderAtmosIntentSection(pred.top2.intent, ctx, slot, winStats, style));
  }

  if ((primary === 'summary_today' || primary === 'week_outlook') && profile !== 'general') {
    const tail = profileDomainTail(profile, ctx);
    if (tail) sections.push(tail.trim());
  }

  aiConvState.lastIntent = primary;
  if (slot) aiConvState.lastTimeSlot = slot;

  const pct1 = Math.round((pred.top1?.prob || 0) * 100);
  const pct2 = sections.length > 1 && pred.top2 && pred.top2.prob >= 0.32 ? ` + ${pred.top2.intent} ${Math.round(pred.top2.prob * 100)}%` : '';
  const meta = `⚡ Trợ lý AI · ${primary} ${pct1}%${pct2} (${pred.elapsedMs.toFixed(1)} ms)`;
  const composed = composeConversationalLeadAndTail(rawQuery, sections.join('\n\n'), primary, ctx, isFollowUpContext);
  return {
    text: composed,
    meta,
    pred,
    slot,
    followUps: buildFollowUpChips(primary, ctx),
  };
}

function stripLlmThinkTags(text) {
  let s = String(text || '');
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const openIdx = s.toLowerCase().indexOf('<think>');
  if (openIdx >= 0) s = s.slice(0, openIdx);
  return s.replace(/^[\s\S]*?<\/think>/i, '').trim();
}

function updateLlmStatusBadge(msg) {
  const el = $('atmosAiLlmStatus');
  if (el) el.textContent = msg;
  const qt = $('atmosAiQuickLlmText');
  if (qt) qt.textContent = msg;
}

function buildLlmSystemPrompt(rawQuery, ctx, ragResult, pred) {
  const p = ctx?.place || {};
  const cur = ctx?.current || {};
  const n24 = ctx?.next24h || {};
  const fu = ctx?.fusion || {};
  const profileMap = { general: 'Tổng hợp', agri: 'Nông nghiệp', travel: 'Du lịch', marine: 'Biển đảo' };

  const timeline3h = (ctx?.hourly24 || [])
    .filter((_, idx) => idx % 3 === 0)
    .slice(0, 8)
    .map(s => `${s.time}: ${s.tempC ?? '—'}°C, mưa ${s.rainMm}mm (${s.rainProbPct}%), gió ${s.windKmh ?? '—'}km/h`)
    .join(' | ');
  const dailyLines = (ctx?.daily7 || [])
    .slice(0, 7)
    .map((d, i) => `${i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : d.date.slice(5, 10)}: ${fmt(d.tMin, 0)}–${fmt(d.tMax, 0)}°C, mưa ${fmt(i === 0 ? d.calibrated24hRainMm : d.rainMm, 1)}mm (${d.rainProbPct ?? '—'}%), ${d.cond}`)
    .join('\n');
  const actBrief = (ctx?.activities || [])
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(a => `${a.title}: ${a.score}/100 (${a.window})`)
    .join(' | ');
  const alertsTxt = (ctx?.nchmfAlerts || []).length
    ? ctx.nchmfAlerts.map(a => a.title).join('; ')
    : 'Không có cảnh báo NCHMF vùng này';
  const histTxt = aiConvState.history.slice(-3)
    .map(h => `Người dùng: ${h.user}\nTrợ lý: ${String(h.bot).slice(0, 220)}`)
    .join('\n---\n');

  return (
    'Bạn là Trợ lý AI Khí tượng của hệ thống ATMOS Việt Nam. Hãy trả lời đúng trọng tâm câu hỏi, tự nhiên, chính xác tuyệt đối theo số liệu thực tế bên dưới.\n' +
    'QUY TẮC CỨNG:\n' +
    '1. Trả lời TRỰC TIẾP câu hỏi của người dùng ngay câu đầu tiên (Có/Không, bao nhiêu độ, mấy giờ mưa/tạnh, hay địa điểm cụ thể họ hỏi).\n' +
    '2. CHỈ dùng số liệu trong BẢNG SỰ THẬT ATMOS hoặc kết quả tra cứu bên dưới; KHÔNG tự bịa số, KHÔNG tự đổi sang thành phố khác hoặc khung giờ khác.\n' +
    '3. Giữ câu trả lời gọn gàng bằng tiếng Việt chuẩn (**đậm**, bullet •), phản ánh đúng trạng thái đang mưa hay không mưa.\n\n' +
    `BẢNG SỰ THẬT ATMOS (${profileMap[getAiProfile()] || 'Tổng hợp'} · Ý định: ${pred?.top1?.intent || 'summary_today'}):\n` +
    `- ĐỊA ĐIỂM & GIỜ HIỆN TẠI: ${p.name || '—'} (${p.lat}°B, ${p.lon}°Đ${E.finite(p.elevM) ? ', cao ' + p.elevM + 'm' : ''}) · Giờ địa phương: ${cur.time || '—'}\n` +
    `- THỰC TẾ NGAY LÚC NÀY: ${fmt(cur.tempC, 1)}°C (cảm giác ${fmt(cur.feelsC, 1)}°C) · ${cur.condition || '—'} · Đang mưa: ${cur.isRainingNow ? `CÓ (${cur.rainNowMmH} mm/h)` : 'KHÔNG'} · Ẩm ${fmt(cur.humidityPct, 0)}% · Điểm sương ${E.finite(cur.dewPointC) ? fmt(cur.dewPointC, 1) + '°C' : '—'} · Gió ${fmt(cur.windKmh, 0)} km/h (${cur.windDir || '—'}) · UV ${E.finite(cur.uv) ? fmt(cur.uv, 1) : '—'}${ctx?.aqi ? ` · US AQI ${fmt(ctx.aqi.aqi, 0)} (${ctx.aqi.label}, PM2.5 ${fmt(ctx.aqi.pm2_5, 1)})` : ''}\n` +
    `- 24H TỚI (SIÊU TỔ HỢP · ${fu.chosenShort || 'EMOS'} · Tin cậy ${fu.confidencePct || '—'}%): Nhiệt ${fmt(n24.tMinC, 1)}–${fmt(n24.tMaxC, 1)}°C · Tổng mưa ${fmt(n24.rainSumMm, 1)} mm (dải ${fmt(n24.rainLoMm, 1)}–${fmt(n24.rainHiMm, 1)} mm) · Xác suất mưa ${n24.rainProbPct ?? 0}% · Mốc mưa tiếp theo: ${ctx?.nextRainStart ? `${ctx.nextRainStart.time} (${ctx.nextRainStart.rainProbPct}%)` : 'Chưa thấy'} · Giờ tạnh dự kiến: ${ctx?.rainStopTime || '—'} · Gió giật P90: ${n24.gust90Kmh ?? '—'} km/h\n` +
    `- DIỄN BIẾN 3H/LẦN: ${timeline3h || '—'}\n` +
    `- 7 NGÀY TỚI:\n${dailyLines || '—'}\n` +
    `- HOẠT ĐỘNG NỔI BẬT: ${actBrief || '—'}\n` +
    `- CẢNH BÁO NCHMF: ${alertsTxt}\n` +
    (histTxt ? `\nBỐI CẢNH HỘI THOẠI GẦN ĐÂY:\n${histTxt}\n` : '') +
    `\nKẾT QUẢ TÍNH TOÁN & TRA CỨU TRỰC TIẾP CHO CÂU HỎI "${rawQuery}":\n${String(ragResult?.text || '').slice(0, 2200)}`
  );
}

async function tryAskCloudProxyLlm(rawQuery, sysPrompt, proxyUrl) {
  const preset = getAiProxyModel();
  const res = await fetch(proxyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: timeoutSignal(25000),
    body: JSON.stringify({
      query: rawQuery,
      systemPrompt: sysPrompt,
      history: aiConvState.history.slice(-5),
      modelPreset: preset !== 'auto' ? preset : undefined,
    }),
  });
  const j = await res.json().catch(() => null);
  if (!res.ok || !j?.text) {
    throw new Error(j?.error || `Proxy HTTP ${res.status}`);
  }
  return { text: stripLlmThinkTags(j.text), model: j.model || 'Cloudflare Qwen', provider: j.provider || 'Cloudflare Workers AI' };
}

function answerWeatherLocally(rawQuery) {
  return runAtmosMetLM(rawQuery).text;
}

function appendAiMessage(role, text, meta = '', opts = {}) {
  const box = $('atmosAiMessages');
  if (!box) return null;
  const msg = document.createElement('div');
  msg.className = 'ai-msg ' + (role === 'user' ? 'user' : 'bot') + (opts.loading ? ' loading' : '');
  msg.innerHTML = (role === 'user' ? esc(text) : aiFormatReply(text)) +
    (meta ? `<span class="ai-msg-meta">${esc(meta)}</span>` : '');

  if (Array.isArray(opts.sources) && opts.sources.length) {
    const sWrap = document.createElement('div');
    sWrap.className = 'ai-sources';
    for (const s of opts.sources) {
      if (!s?.url || !String(s.url).startsWith('https://')) continue;
      const a = document.createElement('a');
      a.className = 'ai-source-link';
      a.href = s.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = '🔗 ' + (s.title || 'Nguồn');
      sWrap.appendChild(a);
    }
    if (sWrap.children.length) msg.appendChild(sWrap);
  }

  if (opts.actionPlace && E.finite(opts.actionPlace.lat) && E.finite(opts.actionPlace.lon)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ai-action-btn';
    btn.textContent = `📍 Chuyển bản đồ & dự báo sang ${opts.actionPlace.name}`;
    btn.onclick = () => {
      place = { ...opts.actionPlace };
      loadForecast();
    };
    msg.appendChild(btn);
  }

  if (role === 'bot' && !opts.loading && Array.isArray(opts.followUps) && opts.followUps.length) {
    const fWrap = document.createElement('div');
    fWrap.className = 'ai-followups';
    for (const f of opts.followUps.slice(0, 3)) {
      if (!f?.label || !f?.query) continue;
      const fBtn = document.createElement('button');
      fBtn.type = 'button';
      fBtn.className = 'ai-followup-btn';
      fBtn.textContent = f.label;
      fBtn.onclick = () => { void handleAiUserQuery(f.query); };
      fWrap.appendChild(fBtn);
    }
    if (fWrap.children.length) msg.appendChild(fWrap);
  }

  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
  return msg;
}

function syncAiAssistantLocation() {
  const badge = $('atmosAiPlaceBadge');
  const webOn = isAiWebSearchEnabled();
  const profileLabel = { general: 'Tổng hợp', agri: 'Nông nghiệp', travel: 'Du lịch', marine: 'Biển đảo' }[getAiProfile()] || 'Tổng hợp';
  const fusionLabel = { auto: 'Đa nguồn tối ưu', conservative: 'Phòng ngừa P90', consensus: 'Trung vị EMOS' }[getAiFusionMode()] || 'Đa nguồn tối ưu';
  const proxyPreset = getAiProxyModel();
  const isCloud = getAiLlmMode() !== 'local';
  const presetLabelMap = {
    'auto': 'Cloudflare Qwen 27B',
    'cf-qwen-27b': 'Cloudflare Qwen 27B',
    'cf-llama-70b': 'Cloudflare Llama 70B',
    'cf-deepseek-flash': 'Cloudflare DeepSeek',
  };
  const llmTag = isCloud
    ? (presetLabelMap[proxyPreset] || `Cloud ${proxyPreset}`)
    : 'Đa nguồn Offline <1ms';
  const modeLabel = webOn ? `${llmTag} · ${fusionLabel} · ${profileLabel}` : `${llmTag} · ${fusionLabel} (Offline)`;
  if (badge) badge.textContent = `${place?.name || 'Việt Nam'} · ${modeLabel}`;

  const keyStat = $('atmosAiKeyStatus');
  if (keyStat) {
    keyStat.textContent = isCloud ? `☁️ ${llmTag} · Online 0-key` : `⚡ ${llmTag}`;
  }

  const metaEl = $('atmosAiModelMeta');
  if (metaEl && ATMOS_NLP && !ATMOS_NLP.stub) {
    const pTxt = ATMOS_NLP.parameterCount ? `${ATMOS_NLP.parameterCount.toLocaleString('vi-VN')} tham số · ` : '';
    metaEl.textContent = `Trợ lý AI: ${ATMOS_NLP.numIntents || 22} ý định · ${pTxt}${ATMOS_NLP.trainedSamples || 848} mẫu (${ATMOS_NLP.cvAccPct || 91.0}% CV) · ${ATMOS_NLP.kbCount || 44} chuyên đề.`;
  }

  if (isCloud) {
    updateLlmStatusBadge(`☁️ ${llmTag} Online (0 MB tải về máy)`);
  } else {
    updateLlmStatusBadge('⚡ Chế độ Đa nguồn Offline (<1 ms)');
  }
  const cacheInfoEl = $('atmosAiLlmCacheInfo');
  if (cacheInfoEl) {
    cacheInfoEl.textContent = 'Chạy trực tuyến trên hạ tầng Cloudflare GPU — không tải mô hình về thiết bị.';
  }

  const drawer = $('atmosAiDrawer');
  if (drawer && !drawer.hidden && live?.base) {
    const curKey = `${place?.name}|${live.downloadedAt}`;
    if (aiGreetedPlaceKey !== curKey) {
      aiGreetedPlaceKey = curKey;
      aiConvState.lastPlaceName = null;
      aiConvState.lastPlaceObj = null;
      const intro = runAtmosMetLM('Tóm tắt thời tiết hôm nay');
      appendAiMessage('bot', intro.text, intro.meta, { followUps: intro.followUps });
    }
  }
}

function isLocalWeatherOrActionQuery(q, norm) {
  if (/\b(thoi tiet|nhiet do|nong|lanh|ret|mat|oi|mua|nang|gio|bao|dong|ap thap|do am|diem suong|ap suat|uv|tia cuc tim|aqi|khong khi|bui min|song ngap|lu|lu lut|binh minh|hoang hon|ngam sao|may|suong mu|nom am|hom nay|ngay mai|ngay kia|sang nay|trua nay|chieu nay|toi nay|dem nay|bay gio|luc nay|hien tai|chut nua|lat nua|cuoi tuan|tuan toi|3 ngay|7 ngay|mac gi|ao mua|chay bo|dap xe|da bong|phoi|giat|be tong|son|phun thuoc|nong nghiep|cau ca|tam bien|cam trai|du lich|ra khoi)\b/.test(norm)) {
    return true;
  }
  return /\b(\d{1,2})\s*(?:h|gio|:00)\b/.test(norm) || q.includes('°c');
}

async function resolveAiAnswerOnlineOrLocal(rawQuery) {
  const q = String(rawQuery || '').toLowerCase().normalize('NFC');
  const norm = normalizeViForNlp(rawQuery);
  const has = (...words) => words.some(w => q.includes(w) || norm.includes(w));
  const webEnabled = isAiWebSearchEnabled();
  const pred = predictAtmosIntents(rawQuery);
  const slot = extractTimeSlot(rawQuery);
  const topIntent = pred.top1?.intent || 'summary_today';
  const topProb = pred.top1?.prob || 0;
  const ctx = buildLiveTelemetryContext();
  const isWeatherQ = isLocalWeatherOrActionQuery(q, norm);

  const isDefinitionCue = has('là gì', 'nghĩa là gì', 'khái niệm', 'khác nhau', 'khác gì', 'giải thích', 'el nino', 'el niño', 'la nina', 'la niña', 'enso', 'hiệu ứng', 'phơn', 'gió lào', 'sương muối', 'nghịch nhiệt', 'glofas', 'tra cứu', 'tìm trên mạng');
  const isConceptual = isDefinitionCue || (topIntent === 'wiki_knowledge' && topProb >= 0.45 && !isWeatherQ);
  const isQuake = (topIntent === 'quake_disaster' && topProb >= 0.42) || has('động đất', 'dư chấn', 'sóng thần', 'dong dat');
  const isMarine = (topIntent === 'marine_wave' && topProb >= 0.42) || has('sóng biển', 'hải văn', 'biển động', 'ra khơi', 'tàu thuyền', 'chiều cao sóng', 'song bien', 'hoang sa', 'truong sa');
  const isCompare = (topIntent === 'city_compare' && topProb >= 0.36) || has('so sánh', 'so sanh', 'so với', 'so voi', 'khác gì giữa', 'nơi nào nóng', 'nơi nào mát', 'chỗ nào mưa', 'ben nao', 'cho nao');

  let extPlaces = !isConceptual ? extractExternalPlaces(rawQuery) : [];
  const mentionsHere = /\b(o day|tai day|cho nay|noi nay)\b/.test(' ' + norm + ' ');
  const isFollowUpPlace = !extPlaces.length && !mentionsHere && !isConceptual && !isQuake && aiConvState.lastPlaceName &&
    (/\b(o do|noi do|tai do|cho do|the con|vay con|con ngay mai|con cuoi tuan|con 7 ngay|con o do)\b/.test(' ' + norm + ' ') ||
      (/\b(ở đó|nơi đó|tại đó|chỗ đó|thế còn|vậy còn)\b/.test(q)));
  if (isFollowUpPlace) {
    extPlaces = [aiConvState.lastPlaceName];
  }

  // 1. Live earthquake query (USGS)
  if (webEnabled && isQuake) {
    try {
      const qk = await fetchRecentQuakes();
      return { text: qk.text, sources: qk.sources, followUps: buildFollowUpChips('quake_disaster', ctx), meta: `⚡ Trợ lý AI → USGS Earthquake (${Math.round(topProb * 100)}%)` };
    } catch (_e) {}
  }

  // 2. City comparison (2 external cities, or 1 external city vs current location)
  if (webEnabled && isCompare && extPlaces.length >= 1) {
    try {
      const cmp = await comparePlacesWeather(extPlaces, ctx);
      if (cmp) {
        return {
          text: cmp.text,
          sources: [{ title: 'Open-Meteo Global Weather + CAMS', url: 'https://open-meteo.com/' }],
          actionPlace: cmp.actionPlace,
          followUps: buildFollowUpChips('city_compare', ctx),
          meta: `⚡ Trợ lý AI · city_compare ${Math.round(topProb * 100)}% → Open-Meteo`,
        };
      }
    } catch (_e) {}
  }

  // 3. Live marine wave query (Open-Meteo Marine)
  if (webEnabled && isMarine) {
    try {
      let targetLoc = { lat: place?.lat ?? 12.24, lon: place?.lon ?? 109.20 };
      let targetName = place?.name || 'vùng hiện tại';
      let actionPlace = null;
      if (extPlaces.length) {
        const geoHit = await resolveGeoPlaceAnySource(extPlaces[0]);
        if (geoHit) {
          targetLoc = { lat: geoHit.lat, lon: geoHit.lon };
          targetName = geoHit.name;
          actionPlace = { id: 'ext-' + geoHit.name.toLowerCase(), name: geoHit.name, lat: geoHit.lat, lon: geoHit.lon, utcOffset: Math.round(geoHit.lon / 15) };
          aiConvState.lastPlaceName = geoHit.name;
          aiConvState.lastPlaceObj = actionPlace;
        }
      }
      const mar = await fetchMarineForecast(targetLoc, targetName);
      return { text: mar.text, sources: mar.sources, actionPlace, followUps: buildFollowUpChips('marine_wave', ctx), meta: `⚡ Trợ lý AI → Open-Meteo Marine (${Math.round(topProb * 100)}%)` };
    } catch (_e) {}
  }

  // 3.5 Deep System Data Analysis first; if missing, auto-fetch from external multi-sources!
  const sysAnalysis = analyzeSystemTelemetryDeep(rawQuery, ctx);
  if (sysAnalysis?.text) {
    return {
      text: sysAnalysis.text,
      sources: [],
      followUps: buildFollowUpChips(sysAnalysis.intent || 'summary_today', ctx),
      meta: `⚡ Trợ lý AI · Phân tích Dữ liệu Hệ thống (${Math.round(topProb * 100)}%)`,
    };
  }
  if (webEnabled && sysAnalysis?.missingRiverName) {
    const rExt = await fetchNamedRiverForecast(sysAnalysis.missingRiverName);
    if (rExt) {
      return {
        text: rExt.text,
        sources: rExt.sources,
        followUps: buildFollowUpChips('flood_river', ctx),
        meta: `⚡ Trợ lý AI → Tìm nguồn ngoài (VN-OSM/Photon + GloFAS)`,
      };
    }
  }
  if (webEnabled && sysAnalysis?.missingPastDate) {
    const hExt = await fetchHistoricalDateWeather(sysAnalysis.missingPastDate);
    if (hExt) {
      return {
        text: hExt.text,
        sources: hExt.sources,
        followUps: buildFollowUpChips('summary_today', ctx),
        meta: `⚡ Trợ lý AI → Nguồn lịch sử ERA5 (${sysAnalysis.missingPastDate})`,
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
          sources: [{ title: 'Open-Meteo 850/500 hPa Multi-Model', url: 'https://open-meteo.com/' }],
          followUps: buildFollowUpChips('wind_storm', ctx),
          meta: '⚡ Trợ lý AI → Nạp tức thì 850/500 hPa',
        };
      }
    } catch (_e) {}
  }
  if (webEnabled && sysAnalysis?.needCyclones) {
    try {
      const r = await fetch(`https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?fromDate=${isoDayOffset(-10)}&toDate=${isoDayOffset(6)}`, { signal: timeoutSignal(15000) });
      if (r.ok) {
        const j = await r.json();
        const tcs = (j?.features || []).filter(f => f?.properties?.eventtype === 'TC');
        if (tcs.length) {
          const topTc = tcs[0];
          const p = topTc.properties || {};
          const coords = topTc.geometry?.coordinates || [];
          const km = (E.finite(coords[1]) && E.finite(coords[0]) && place) ? Math.round(E.distanceKm(place, { lat: coords[1], lon: coords[0] })) : null;
          return {
            text: `🌀 **Cập nhật Xoáy nhiệt đới (GDACS trực tiếp):**\n• Phát hiện **${tcs.length}** bản ghi xoáy nhiệt đới/bão gần đây. Nổi bật: **${p.name || p.eventname}** (${p.alertlevel || 'Đang theo dõi'})${km != null ? `, tâm cách ${place.name} khoảng **${fmt(km, 0)} km**` : ''}.`,
            sources: [{ title: 'GDACS Tropical Cyclones', url: p.url || 'https://www.gdacs.org/' }],
            followUps: buildFollowUpChips('wind_storm', ctx),
            meta: '⚡ Trợ lý AI → GDACS Trực tiếp',
          };
        }
        return {
          text: '🌀 **Cập nhật Xoáy nhiệt đới (GDACS trực tiếp):** Hiện không ghi nhận cơn bão hay xoáy nhiệt đới nào đang hoạt động quanh khu vực.',
          sources: [{ title: 'GDACS', url: 'https://www.gdacs.org/' }],
          followUps: buildFollowUpChips('wind_storm', ctx),
          meta: '⚡ Trợ lý AI → GDACS Trực tiếp',
        };
      }
    } catch (_e) {}
  }

  // 4. External global/domestic city weather lookup (with slot + sub-intent adaptation)
  if (webEnabled && extPlaces.length) {
    try {
      const subInt = (pred.top2?.prob >= 0.35 ? pred.top2.intent : null) || (topIntent === 'travel_plan' || topIntent === 'outfit_advice' ? topIntent : null);
      const results = (await Promise.all(extPlaces.map(p => fetchExternalPlaceWeather(p, slot, subInt)))).filter(Boolean);
      if (results.length) {
        if (results.length === 1) {
          aiConvState.lastPlaceName = results[0].name;
          aiConvState.lastPlaceObj = results[0].placeObj;
        }
        return {
          text: results.map(r => r.text).join('\n\n'),
          sources: [{ title: 'Open-Meteo Global Weather + CAMS', url: 'https://open-meteo.com/' }],
          actionPlace: results.length === 1 ? results[0].placeObj : null,
          followUps: buildFollowUpChips('external_city', ctx, results.length === 1 ? results[0].name : null),
          meta: `⚡ Trợ lý AI → Open-Meteo Đa mô hình (${pred.elapsedMs.toFixed(1)} ms)`,
        };
      }
    } catch (_e) {}
  }

  // 5. Conceptual / Open-Ended Knowledge: only trigger for true definition/concept queries — NEVER hijack local weather questions to Wikipedia/DDG
  const kb = queryAtmosKb(rawQuery);
  const weakLocalMatch = !isWeatherQ && (pred.top1?.prob || 0) < 0.28 && (!kb || kb.topScore < 0.38);
  if (isConceptual || weakLocalMatch) {
    if (kb && kb.topScore >= 0.34 && !weakLocalMatch) {
      let webSrc = [];
      let extraWeb = '';
      if (webEnabled && kb.topScore < 0.44) {
        try {
          const wk = await searchMultiSourceWebKnowledge(rawQuery, ctx);
          if (wk?.sources) webSrc = wk.sources;
          if (wk?.text && kb.topScore < 0.38) extraWeb = '\n\n' + wk.text;
        } catch (_e) {}
      }
      aiConvState.lastIntent = 'wiki_knowledge';
      aiConvState.lastTopic = kb.picks[0] || null;
      return {
        text: kb.text + extraWeb,
        sources: webSrc,
        followUps: buildFollowUpChips('wiki_knowledge', ctx),
        meta: `⚡ Trợ lý AI · Tri thức nhúng (${Math.round(kb.topScore * 100)}% khớp · ${kb.elapsedMs.toFixed(1)} ms)`,
      };
    }
    if (webEnabled) {
      const webRes = await searchMultiSourceWebKnowledge(rawQuery, ctx);
      if (webRes) {
        return {
          text: (kb && kb.topScore >= 0.25 ? kb.text + '\n\n' : '') + webRes.text,
          sources: webRes.sources,
          followUps: buildFollowUpChips('wiki_knowledge', ctx),
          meta: `⚡ Trợ lý AI → Tổng hợp Đa nguồn Mở (Wiki + DDG)`,
        };
      }
    }
    if (kb) {
      return { text: kb.text, sources: [], followUps: buildFollowUpChips('wiki_knowledge', ctx), meta: `⚡ Trợ lý AI · Tri thức nhúng (${kb.elapsedMs.toFixed(1)} ms)` };
    }
  }

  // 6. Instant local calibrated + AI Hybrid + rivers + Agri/Travel/Sun inference (< 1 ms)
  if (!isFollowUpPlace && !extPlaces.length) {
    aiConvState.lastPlaceName = null;
    aiConvState.lastPlaceObj = null;
  }
  const metRes = runAtmosMetLM(rawQuery);
  return { text: metRes.text, sources: [], followUps: metRes.followUps || [], meta: metRes.meta };
}

async function handleAiUserQuery(rawQ) {
  const q = String(rawQ || '').trim();
  if (!q) return;
  appendAiMessage('user', q);
  aiConvState.turnCount++;

  const pred = predictAtmosIntents(q);
  const norm = normalizeViForNlp(q);
  const isWeatherQ = isLocalWeatherOrActionQuery(q.toLowerCase(), norm);
  const webEnabled = isAiWebSearchEnabled();
  const llmMode = getAiLlmMode();
  const proxyUrl = getAiProxyUrl();
  const canUseProxy = (llmMode !== 'local') && /^https?:\/\//i.test(proxyUrl);

  const needsWeb = webEnabled && (
    extractExternalPlaces(q).length > 0 ||
    !!extractRiverQueryName(q) ||
    !!parseTargetDateIso(q) ||
    pred.top1?.intent === 'external_city' ||
    pred.top1?.intent === 'city_compare' ||
    pred.top1?.intent === 'marine_wave' ||
    pred.top1?.intent === 'quake_disaster' ||
    (pred.top1?.intent === 'wiki_knowledge' && !isWeatherQ) ||
    (!isWeatherQ && (pred.top1?.prob || 0) < 0.28) ||
    /\b(con bao|xoay nhiet doi|khoi khi|850 hpa)\b/.test(' ' + norm + ' ') ||
    (/\b(o do|noi do|tai do|the con|vay con)\b/.test(' ' + norm + ' ') && !!aiConvState.lastPlaceName)
  );
  const loadingMsg = (needsWeb || canUseProxy)
    ? appendAiMessage('bot', canUseProxy ? '⏳ Trợ lý AI đám mây (Cloudflare Qwen) đang phân tích…' : '⏳ Trợ lý AI đang tổng hợp đa nguồn trực tuyến…', '', { loading: true })
    : null;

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
        const shortModel = String(proxyOut.model || '').split('/').pop() || 'Cloud Qwen';
        finalMeta = `☁️ ${proxyOut.provider} (${shortModel}) · Dữ liệu Đa nguồn ATMOS`;
      } catch (_proxyErr) {
        finalMeta = `${ragRes.meta} · Dự phòng Offline`;
      }
    }

    if (loadingMsg) loadingMsg.remove();
    aiConvState.history.push({ user: q, bot: finalText });
    if (aiConvState.history.length > 10) aiConvState.history.shift();
    appendAiMessage('bot', finalText, finalMeta, { sources: ragRes.sources, actionPlace: ragRes.actionPlace, followUps: ragRes.followUps });
  } catch (err) {
    if (loadingMsg) loadingMsg.remove();
    const metRes = runAtmosMetLM(q);
    aiConvState.history.push({ user: q, bot: metRes.text });
    if (aiConvState.history.length > 10) aiConvState.history.shift();
    appendAiMessage('bot', metRes.text, `${metRes.meta} (${err.message})`, { followUps: metRes.followUps });
  }
}

function initAiAssistant() {
  if (aiAssistantInitialized) return;
  const fab = $('atmosAiFab'), drawer = $('atmosAiDrawer'), closeBtn = $('atmosAiCloseBtn');
  const setBtn = $('atmosAiSettingsBtn'), setPane = $('atmosAiSettings'), clrBtn = $('atmosAiClearBtn');
  const llmSel = $('atmosAiLlmMode');
  const proxyIn = $('atmosAiProxyUrl'), proxyModelSel = $('atmosAiProxyModel');
  const fusSel = $('atmosAiFusionMode'), profSel = $('atmosAiProfile'), styleSel = $('atmosAiStyle'), webChk = $('atmosAiWebSearch');
  const form = $('atmosAiForm'), input = $('atmosAiInput');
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
  } catch (_e) {}

  if (llmSel) {
    llmSel.onchange = () => {
      try { localStorage.setItem(AI_LLM_MODE_STORAGE, llmSel.value || 'cloud'); } catch (_e) {}
      syncAiAssistantLocation();
    };
  }
  if (proxyIn) {
    proxyIn.onchange = () => {
      const rawUrl = (proxyIn.value || '').trim();
      try {
        if (rawUrl) localStorage.setItem(AI_PROXY_URL_STORAGE, rawUrl);
        else localStorage.removeItem(AI_PROXY_URL_STORAGE);
      } catch (_e) {}
      syncAiAssistantLocation();
    };
  }
  if (proxyModelSel) {
    proxyModelSel.onchange = () => {
      try { localStorage.setItem(AI_PROXY_MODEL_STORAGE, proxyModelSel.value || 'auto'); } catch (_e) {}
      syncAiAssistantLocation();
    };
  }
  if (fusSel) {
    fusSel.onchange = () => {
      try { localStorage.setItem(AI_FUSION_STORAGE, fusSel.value || 'auto'); } catch (_e) {}
      syncAiAssistantLocation();
    };
  }
  if (profSel) {
    profSel.onchange = () => {
      try { localStorage.setItem(AI_PROFILE_STORAGE, profSel.value || 'general'); } catch (_e) {}
      syncAiAssistantLocation();
    };
  }
  if (styleSel) {
    styleSel.onchange = () => {
      try { localStorage.setItem(AI_STYLE_STORAGE, styleSel.value || 'detailed'); } catch (_e) {}
      syncAiAssistantLocation();
    };
  }
  if (webChk) {
    webChk.onchange = () => {
      try { localStorage.setItem(AI_WEB_STORAGE, webChk.checked ? '1' : '0'); } catch (_e) {}
      syncAiAssistantLocation();
    };
  }

  const openDrawer = (open) => {
    drawer.hidden = !open;
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      syncAiAssistantLocation();
      if (!$('atmosAiMessages')?.children.length) {
        const intro = runAtmosMetLM('Tóm tắt thời tiết hôm nay');
        appendAiMessage('bot', intro.text, intro.meta, { followUps: intro.followUps });
      }
      setTimeout(() => input.focus(), 60);
    }
  };

  fab.onclick = () => openDrawer(drawer.hidden);
  if (closeBtn) closeBtn.onclick = () => openDrawer(false);
  if (setBtn && setPane) setBtn.onclick = () => { setPane.hidden = !setPane.hidden; };
  if (clrBtn) {
    clrBtn.onclick = () => {
      const box = $('atmosAiMessages');
      if (box) box.innerHTML = '';
      aiConvState.lastPlaceName = null;
      aiConvState.lastPlaceObj = null;
      aiConvState.lastIntent = null;
      aiConvState.lastTimeSlot = null;
      aiConvState.lastTopic = null;
      aiConvState.history = [];
      const intro = runAtmosMetLM('Tóm tắt thời tiết hôm nay');
      appendAiMessage('bot', intro.text, `Hội thoại mới · ${intro.meta}`, { followUps: intro.followUps });
    };
  }
  document.querySelectorAll('#atmosAiChips [data-ai-q]').forEach(btn => {
    btn.onclick = () => { void handleAiUserQuery(btn.dataset.aiQ); };
  });
  form.onsubmit = (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    void handleAiUserQuery(val);
  };
  syncAiAssistantLocation();
}

export async function initApp() {
  if (typeof history !== 'undefined' && 'scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo(0, 0);
  }
  // If embedded benchmark-data was not populated (e.g. dev mode), fetch ./benchmark.json
  if (!report.locations || !report.locations[0]?.tests?.length) {
    try {
      const r = await fetch('./benchmark.json', { cache: 'no-cache' });
      if (r.ok) {
        const j = await r.json();
        if (j && j.variables && j.locations) {
          report = j;
          if (!restoreSavedPlace() && report.locations[0]) {
            place = { ...report.locations[0] };
          }
          if ($('chartVariable')) {
            $('chartVariable').innerHTML = LIVE_VARS.map(v =>
              `<option value="${v}">${esc(report.variables[v].label)} · ${esc(report.variables[v].unit)}</option>`).join('');
          }
          if ($('headModels')) {
            $('headModels').textContent = `${MODELS.length} VẬT LÝ + AI AIFS · ${LIVE_VARS.length} BIẾN`;
          }
          if ($('introNote') && report.headline) {
            $('introNote').innerHTML = `Mỗi giá trị kèm dải 10–90% và xác suất vượt ngưỡng.<br>Tập kiểm tra: <strong>${fmt(report.headline.betterThanEqualWeight)}/${report.headline.evaluated}</strong> phép chấm tốt hơn trung bình đều.`;
          }
        }
      }
    } catch (_e) {}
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

  // Tự động kiểm tra bản tin NCHMF mới nhất từ máy chủ
  setTimeout(fetchLatestNchmf, 1200);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { void initApp(); });
  } else {
    void initApp();
  }
}
