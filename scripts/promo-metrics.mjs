#!/usr/bin/env node
/**
 * ColaMD Themes — promotion metrics collector / dashboard generator.
 *
 * Zero dependencies. Node >= 18 (global fetch).
 *
 * Usage:
 *   node scripts/promo-metrics.mjs baseline [--force] [--no-scrape] [--json]
 *   node scripts/promo-metrics.mjs collect  [--date YYYY-MM-DD] [--token <ghp_...>] [--no-scrape] [--json]
 *   node scripts/promo-metrics.mjs report
 *
 * Data sources:
 *   - GitHub REST API (repo metadata, latest release, optional traffic)
 *   - npm downloads API + registry metadata
 *   - dsh.so artifact page (third-party directory; best-effort HTML scrape)
 *
 * The dsh.so "downloads" numbers are directory display values reconstructed from
 * npm data. They overlap with npm downloads — do not add them together.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'docs', 'promo', 'data');
const BASELINE_FILE = path.join(DATA_DIR, 'baseline.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.jsonl');
const LATEST_FILE = path.join(DATA_DIR, 'latest.json');
const TARGETS_FILE = path.join(ROOT, 'docs', 'promo', 'targets.json');
const STATUS_FILE = path.join(ROOT, 'docs', 'promo', 'STATUS.md');
const DASHBOARD_FILE = path.join(ROOT, 'docs', 'promo', 'DASHBOARD.html');

const OWNER = 'byteuser1977';
const REPO = 'ColaMD-themes';
const NPM_PKG = '@bytechain.cn/colamd-themes';
const DSH_URL = 'https://www.dsh.so/artifact/colamd-themes/';
const UA = 'colamd-themes-promo-metrics/1.0';
const CAMPAIGN = 'colamd-launch-2026-12';

const args = process.argv.slice(2);
const command = ['baseline', 'collect', 'report'].includes(args[0]) ? args[0] : 'collect';
const has = (name) => args.includes(name);
const getOpt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const token = getOpt('--token') || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const dateArg = getOpt('--date');
const noScrape = has('--no-scrape');
const jsonOut = has('--json');

const DEFAULT_TARGETS = {
  campaign: CAMPAIGN,
  start_date: '2026-12-09',
  horizons: [
    { id: 'd14', label: 'D+14 首轮投放', days: 14, stars_total: 11, npm_month: 6600, npm_total: 9300, dsh_cumulative: 8700, dsh_weekly: 1750 },
    { id: 'd45', label: 'D+45 内容期', days: 45, stars_total: 41, npm_month: 8600, npm_total: 15000, dsh_cumulative: 11900, dsh_weekly: 2400 },
    { id: 'd90', label: 'D+90 复利期', days: 90, stars_total: 101, npm_month: 12700, npm_total: 30000, dsh_cumulative: 17400, dsh_weekly: 3500 },
  ],
  verdict: { pass: 0.8, neutral: 0.5 },
};

function shanghaiToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function nowIso() {
  return new Date().toISOString();
}

async function request(url, { headers = {}, as = 'json', timeout = 25000 } = {}) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, ...headers },
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`);
  return as === 'text' ? await res.text() : await res.json();
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseCompact(value) {
  if (value == null) return null;
  const m = String(value).trim().match(/^([\d.,]+)\s*([kKmMbB]?)/);
  if (!m) return null;
  let n = Number.parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  const suffix = m[2].toLowerCase();
  if (suffix === 'k') n *= 1e3;
  if (suffix === 'm') n *= 1e6;
  if (suffix === 'b') n *= 1e9;
  return Math.round(n);
}

async function safe(errors, source, fn) {
  try {
    return await fn();
  } catch (err) {
    errors.push({ source, error: err.message });
    return null;
  }
}

function ghHeaders() {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function collectGitHub(errors) {
  const repo = await safe(errors, 'github.repo', () =>
    request(`https://api.github.com/repos/${OWNER}/${REPO}`, { headers: ghHeaders() }),
  );
  const release = await safe(errors, 'github.release', () =>
    request(`https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`, { headers: ghHeaders() }),
  );

  const traffic = {
    available: Boolean(token),
    note: token ? 'token available (env or --token)' : 'set GITHUB_TOKEN or pass --token to collect traffic/referrers',
  };
  if (token) {
    const endpoints = [
      ['views', 'views'],
      ['clones', 'clones'],
      ['referrers', 'popular/referrers'],
      ['paths', 'popular/paths'],
    ];
    for (const [key, endpoint] of endpoints) {
      traffic[key] = await safe(errors, `github.traffic.${key}`, () =>
        request(`https://api.github.com/repos/${OWNER}/${REPO}/traffic/${endpoint}`, { headers: ghHeaders() }),
      );
    }
  }

  return {
    stars: repo?.stargazers_count ?? null,
    forks: repo?.forks_count ?? null,
    watchers: repo?.watchers_count ?? null,
    subscribers: repo?.subscribers_count ?? null,
    open_issues: repo?.open_issues_count ?? null,
    topics: repo?.topics ?? [],
    license: repo?.license?.spdx_id ?? null,
    description: repo?.description ?? null,
    homepage: repo?.homepage ?? null,
    created_at: repo?.created_at ?? null,
    pushed_at: repo?.pushed_at ?? null,
    latest_release: release
      ? {
          tag: release.tag_name ?? null,
          published_at: release.published_at ?? null,
          assets: (release.assets ?? []).map((a) => ({
            name: a.name,
            size: a.size,
            download_count: a.download_count,
          })),
          asset_downloads: (release.assets ?? []).reduce((sum, a) => sum + (a.download_count ?? 0), 0),
        }
      : null,
    traffic,
  };
}

async function collectNpm(errors, date) {
  const registry = await safe(errors, 'npm.registry', () =>
    request(`https://registry.npmjs.org/${NPM_PKG}`),
  );
  const point = async (period) =>
    safe(errors, `npm.downloads.${period}`, () =>
      request(`https://api.npmjs.org/downloads/point/${period}/${NPM_PKG}`),
    );

  const [day, week, month] = await Promise.all([
    point('last-day'),
    point('last-week'),
    point('last-month'),
  ]);

  const created = registry?.time?.created ? registry.time.created.slice(0, 10) : '2026-05-22';
  const total = await point(`${created}:${date}`);

  return {
    latest_version: registry?.['dist-tags']?.latest ?? null,
    published_at: registry?.time?.[registry?.['dist-tags']?.latest] ?? null,
    version_count: registry ? Object.keys(registry.versions ?? {}).length : null,
    license: registry?.license ?? null,
    homepage: registry?.homepage ?? null,
    keywords: registry?.keywords ?? [],
    created_at: registry?.time?.created ?? null,
    downloads_day: day?.downloads ?? null,
    downloads_week: week?.downloads ?? null,
    downloads_month: month?.downloads ?? null,
    downloads_total: total?.downloads ?? null,
    downloads_total_since: created,
    downloads_month_window: month ? `${month.start} → ${month.end}` : null,
    downloads_week_window: week ? `${week.start} → ${week.end}` : null,
  };
}

async function collectDsh(errors) {
  if (noScrape) {
    return { ok: false, skipped: true, url: DSH_URL, note: 'skipped (--no-scrape)' };
  }

  const html = await safe(errors, 'dsh.page', () =>
    request(DSH_URL, { as: 'text', headers: { 'User-Agent': 'Mozilla/5.0' } }),
  );
  if (!html) return { ok: false, url: DSH_URL };

  const text = stripHtml(html);
  const pick = (re) => {
    const m = text.match(re);
    return m ? parseCompact(m[1]) : null;
  };
  const verification = text.match(/\bL([1-5])\s*·\s*(Install tested|Install verified|Run tested|Static scan|Found|Structured)/i);
  const trust = text.match(/\b(Bronze|Silver|Gold)\b/);

  return {
    ok: true,
    url: DSH_URL,
    stars: pick(/GitHub stars\s+([\d.,]+\s*[kKmM]?)\s*★/),
    cumulative_downloads: pick(/Cumulative downloads\s+([\d.,]+\s*[kKmM]?)/),
    weekly_downloads: pick(/Weekly downloads\s+([\d.,]+\s*[kKmM]?)/),
    verification: verification ? `L${verification[1]} ${verification[2]}` : null,
    trust: trust ? trust[1] : null,
    page_updated: text.match(/Data as of\s+(\d{4}-\d{2}-\d{2})/)?.[1] ?? null,
  };
}

async function collectSnapshot(date) {
  const errors = [];
  const [github, npm, dsh] = await Promise.all([
    collectGitHub(errors),
    collectNpm(errors, date),
    collectDsh(errors),
  ]);
  return {
    collected_at: nowIso(),
    date,
    campaign: CAMPAIGN,
    github,
    npm,
    dsh,
    errors,
  };
}

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function readHistory() {
  if (!fs.existsSync(HISTORY_FILE)) return [];
  return fs
    .readFileSync(HISTORY_FILE, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function upsertHistory(snapshot) {
  ensureDataDir();
  const rows = readHistory().filter((row) => row.date !== snapshot.date);
  rows.push(snapshot);
  rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  fs.writeFileSync(HISTORY_FILE, `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`, 'utf8');
  return rows;
}

function readBaseline() {
  if (!fs.existsSync(BASELINE_FILE)) {
    throw new Error(`baseline not found: ${path.relative(ROOT, BASELINE_FILE)} — run "node scripts/promo-metrics.mjs baseline" first`);
  }
  return readJson(BASELINE_FILE);
}

function readTargets() {
  if (!fs.existsSync(TARGETS_FILE)) return DEFAULT_TARGETS;
  try {
    return readJson(TARGETS_FILE);
  } catch {
    return DEFAULT_TARGETS;
  }
}

function diffDays(a, b) {
  const ms = Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

function fmt(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return Number(n).toLocaleString('en-US');
}

function fmtDelta(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  const v = Number(n);
  return `${v >= 0 ? '+' : ''}${v.toLocaleString('en-US')}`;
}

function fmtPct(n) {
  if (n == null || !Number.isFinite(Number(n))) return '—';
  const v = Number(n);
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
}

function delta(current, base) {
  if (current == null || base == null) return null;
  return {
    absolute: current - base,
    percent: base === 0 ? null : Number((((current - base) / base) * 100).toFixed(1)),
  };
}

function progress(current, base, target) {
  if (current == null || base == null || target == null) return null;
  if (target <= base) return current >= target ? 1 : 0;
  return Math.max(0, Math.min(1, (current - base) / (target - base)));
}

function verdictFor(value, thresholds) {
  if (value == null) return '—';
  if (value >= thresholds.pass) return '有效';
  if (value >= thresholds.neutral) return '中性';
  return '无效';
}

function metricRows(baselineSnap, latestSnap) {
  return [
    {
      key: 'stars',
      label: 'GitHub Star',
      base: baselineSnap.github?.stars ?? null,
      current: latestSnap.github?.stars ?? null,
      targetKey: 'stars_total',
      kind: 'int',
    },
    {
      key: 'npm_month',
      label: 'npm 30 天下载',
      base: baselineSnap.npm?.downloads_month ?? null,
      current: latestSnap.npm?.downloads_month ?? null,
      targetKey: 'npm_month',
      kind: 'int',
    },
    {
      key: 'npm_total',
      label: 'npm 累计下载',
      base: baselineSnap.npm?.downloads_total ?? null,
      current: latestSnap.npm?.downloads_total ?? null,
      targetKey: 'npm_total',
      kind: 'int',
    },
    {
      key: 'dsh_cumulative',
      label: 'dsh 累计下载*',
      base: baselineSnap.dsh?.cumulative_downloads ?? null,
      current: latestSnap.dsh?.cumulative_downloads ?? null,
      targetKey: 'dsh_cumulative',
      kind: 'int',
    },
    {
      key: 'dsh_weekly',
      label: 'dsh 周下载*',
      base: baselineSnap.dsh?.weekly_downloads ?? null,
      current: latestSnap.dsh?.weekly_downloads ?? null,
      targetKey: 'dsh_weekly',
      kind: 'int',
    },
  ];
}

function generateStatus(baselineDoc, history) {
  const targets = readTargets();
  const thresholds = targets.verdict ?? DEFAULT_TARGETS.verdict;
  const baselineSnap = baselineDoc.snapshot;
  const rows = history.length ? history : [baselineSnap];
  const latest = rows[rows.length - 1];
  const startDate = baselineDoc.baseline_date ?? baselineSnap.date ?? targets.start_date;
  const elapsed = diffDays(latest.date, startDate);
  const isBaselineDay = elapsed <= 0;
  const metrics = metricRows(baselineSnap, latest);
  const currentHorizon =
    [...(targets.horizons ?? [])].reverse().find((h) => (h.days ?? 0) <= elapsed) ??
    (targets.horizons ?? [])[0] ??
    DEFAULT_TARGETS.horizons[0];

  const lines = [];
  lines.push('# ColaMD Themes 推广数据看板');
  lines.push('');
  lines.push(`> 生成时间：${latest.collected_at} · 推广起点：${startDate} · 已运行：**${elapsed} 天** · 当前版本：**${latest.npm?.latest_version ?? '—'}**`);
  lines.push('>');
  lines.push('> 数据源：GitHub REST API / npm downloads API / dsh.so 目录页。');
  lines.push('> `*` dsh 数据是第三方目录展示值，按 npm 官方 + npmmirror 数据重构，与 npm 下载量重叠，**不要相加**。');
  lines.push('');
  lines.push('## 核心指标');
  lines.push('');
  lines.push('| 指标 | 基线 | 当前 | 变化 | 变化率 |');
  lines.push('|---|---:|---:|---:|---:|');
  for (const m of metrics) {
    const d = delta(m.current, m.base);
    lines.push(`| ${m.label} | ${fmt(m.base)} | ${fmt(m.current)} | ${fmtDelta(d?.absolute)} | ${fmtPct(d?.percent)} |`);
  }
  lines.push('');

  lines.push(`## 阶段进度（当前参考：${currentHorizon.label}${isBaselineDay ? ' · 基线日' : ''}）`);
  lines.push('');
  lines.push('| 指标 | 目标 | 当前 | 完成率 | 判定 |');
  lines.push('|---|---:|---:|---:|---|');
  for (const m of metrics) {
    const target = currentHorizon?.[m.targetKey] ?? null;
    const p = progress(m.current, m.base, target);
    const verdict = isBaselineDay ? '基线日' : verdictFor(p, thresholds);
    lines.push(`| ${m.label} | ${fmt(target)} | ${fmt(m.current)} | ${p == null ? '—' : `${(p * 100).toFixed(0)}%`} | ${verdict} |`);
  }
  lines.push('');

  lines.push('## 全部窗口目标');
  lines.push('');
  lines.push('| 窗口 | 日期 | Star | npm 30d | npm 累计 | dsh 累计* | dsh 周* |');
  lines.push('|---|---|---:|---:|---:|---:|---:|');
  for (const h of targets.horizons ?? []) {
    const date = new Date(Date.parse(`${startDate}T00:00:00Z`) + (h.days ?? 0) * 86400000)
      .toISOString()
      .slice(0, 10);
    lines.push(`| ${h.label} | ${date} | ${fmt(h.stars_total)} | ${fmt(h.npm_month)} | ${fmt(h.npm_total)} | ${fmt(h.dsh_cumulative)} | ${fmt(h.dsh_weekly)} |`);
  }
  lines.push('');

  if (latest.github?.traffic?.available) {
    lines.push('## GitHub 流量（Token 已启用）');
    lines.push('');
    const views = latest.github.traffic.views;
    const clones = latest.github.traffic.clones;
    lines.push(`- Views：${fmt(views?.count)} 次 / ${fmt(views?.uniques)} 人`);
    lines.push(`- Clones：${fmt(clones?.count)} 次 / ${fmt(clones?.uniques)} 人`);
    const referrers = latest.github.traffic.referrers;
    if (Array.isArray(referrers) && referrers.length) {
      lines.push('');
      lines.push('| 来源 | 访问 | 独立访客 |');
      lines.push('|---|---:|---:|');
      for (const r of referrers.slice(0, 10)) {
        lines.push(`| ${r.referrer ?? '—'} | ${fmt(r.count)} | ${fmt(r.uniques)} |`);
      }
    } else {
      lines.push('- Referrers：暂无数据（或 token 权限不足）');
    }
    lines.push('');
  } else {
    lines.push('## GitHub 流量（未采集）');
    lines.push('');
    lines.push('未采集。运行 `node scripts/promo-metrics.mjs collect --token <GitHub Token>` 后可获得 views / clones / referrers。');
    lines.push('');
  }

  lines.push('## 历史记录');
  lines.push('');
  lines.push('| 日期 | Star | npm 30d | npm 累计 | dsh 累计* | dsh 周* | 错误 |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|');
  for (const row of rows.slice(-30)) {
    lines.push(
      `| ${row.date} | ${fmt(row.github?.stars)} | ${fmt(row.npm?.downloads_month)} | ${fmt(row.npm?.downloads_total)} | ${fmt(row.dsh?.cumulative_downloads)} | ${fmt(row.dsh?.weekly_downloads)} | ${(row.errors ?? []).length} |`,
    );
  }
  lines.push('');

  if ((latest.errors ?? []).length) {
    lines.push('## 本次采集失败项');
    lines.push('');
    for (const e of latest.errors) {
      lines.push(`- \`${e.source}\`：${e.error}`);
    }
    lines.push('');
  }

  lines.push('## 判定规则');
  lines.push('');
  lines.push(`- 有效：达到目标增量的 ≥${Math.round((thresholds.pass ?? 0.8) * 100)}%`);
  lines.push(`- 中性：达到 ${Math.round((thresholds.neutral ?? 0.5) * 100)}%–${Math.round((thresholds.pass ?? 0.8) * 100) - 1}%`);
  lines.push(`- 无效：低于 ${Math.round((thresholds.neutral ?? 0.5) * 100)}%`);
  lines.push('');
  lines.push('> 修改目标：编辑 `docs/promo/targets.json`，然后运行 `node scripts/promo-metrics.mjs report`。');
  lines.push('');

  return lines.join('\n');
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sparkline(values, color = '#2563eb', width = 520, height = 120) {
  const nums = values.map((v) => (v == null || Number.isNaN(Number(v)) ? null : Number(v))).filter((v) => v != null);
  if (nums.length < 2) {
    return '<p class="muted">需要至少 2 次采集才能画趋势。</p>';
  }
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const pad = 10;
  const pts = nums
    .map((v, i) => {
      const x = pad + i * ((width - pad * 2) / (nums.length - 1));
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return `
    <svg viewBox="0 0 ${width} ${height}" class="spark" role="img" aria-label="趋势图">
      <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#e5e7eb" stroke-width="1"/>
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <text x="${pad}" y="14" class="spark-label">${esc(fmt(max))}</text>
      <text x="${pad}" y="${height - 2}" class="spark-label">${esc(fmt(min))}</text>
    </svg>`;
}

function generateDashboard(baselineDoc, history) {
  const targets = readTargets();
  const thresholds = targets.verdict ?? DEFAULT_TARGETS.verdict;
  const baselineSnap = baselineDoc.snapshot;
  const rows = history.length ? history : [baselineSnap];
  const latest = rows[rows.length - 1];
  const startDate = baselineDoc.baseline_date ?? baselineSnap.date ?? targets.start_date;
  const elapsed = diffDays(latest.date, startDate);
  const isBaselineDay = elapsed <= 0;
  const metrics = metricRows(baselineSnap, latest);
  const currentHorizon =
    [...(targets.horizons ?? [])].reverse().find((h) => (h.days ?? 0) <= elapsed) ??
    (targets.horizons ?? [])[0] ??
    DEFAULT_TARGETS.horizons[0];

  const cards = metrics
    .slice(0, 5)
    .map((m) => {
      const d = delta(m.current, m.base);
      const cls = d?.absolute > 0 ? 'up' : d?.absolute < 0 ? 'down' : 'flat';
      return `
        <div class="card">
          <div class="card-label">${esc(m.label)}</div>
          <div class="card-value">${esc(fmt(m.current))}</div>
          <div class="card-delta ${cls}">${esc(fmtDelta(d?.absolute))} · ${esc(fmtPct(d?.percent))} vs 基线</div>
        </div>`;
    })
    .join('');

  const horizonRows = (targets.horizons ?? [])
    .map((h) => {
      const date = new Date(Date.parse(`${startDate}T00:00:00Z`) + (h.days ?? 0) * 86400000)
        .toISOString()
        .slice(0, 10);
      const cells = metrics
        .map((m) => {
          const target = h[m.targetKey];
          const p = progress(m.current, m.base, target);
          return `<td>
            <div class="bar"><span style="width:${p == null ? 0 : Math.round(p * 100)}%"></span></div>
            <div class="bar-meta">${esc(fmt(m.current))} / ${esc(fmt(target))} · ${p == null ? '—' : `${Math.round(p * 100)}%`}</div>
          </td>`;
        })
        .join('');
      return `<tr><th><div>${esc(h.label)}</div><div class="muted">${esc(date)}</div></th>${cells}</tr>`;
    })
    .join('');

  const historyRows = rows
    .slice(-20)
    .reverse()
    .map(
      (r) => `<tr>
        <td>${esc(r.date)}</td>
        <td>${esc(fmt(r.github?.stars))}</td>
        <td>${esc(fmt(r.npm?.downloads_month))}</td>
        <td>${esc(fmt(r.npm?.downloads_total))}</td>
        <td>${esc(fmt(r.dsh?.cumulative_downloads))}</td>
        <td>${esc(fmt(r.dsh?.weekly_downloads))}</td>
        <td>${esc((r.errors ?? []).length)}</td>
      </tr>`,
    )
    .join('');

  const errors = (latest.errors ?? []).length
    ? `<div class="error"><strong>本次采集失败项</strong><ul>${latest.errors
        .map((e) => `<li><code>${esc(e.source)}</code>：${esc(e.error)}</li>`)
        .join('')}</ul></div>`
    : '';

  const npmSeries = rows.map((r) => r.npm?.downloads_month ?? null);
  const starSeries = rows.map((r) => r.github?.stars ?? null);
  const dshSeries = rows.map((r) => r.dsh?.cumulative_downloads ?? null);

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ColaMD Themes 推广看板</title>
<style>
  :root {
    --bg: #f6f7f9;
    --panel: #ffffff;
    --text: #111827;
    --muted: #6b7280;
    --line: #e5e7eb;
    --blue: #2563eb;
    --green: #059669;
    --red: #dc2626;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    line-height: 1.5;
  }
  .wrap { max-width: 1180px; margin: 0 auto; padding: 28px 20px 56px; }
  header { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; justify-content: space-between; margin-bottom: 20px; }
  h1 { font-size: 24px; margin: 0; letter-spacing: -0.02em; }
  h2 { font-size: 16px; margin: 28px 0 10px; }
  .sub { color: var(--muted); font-size: 13px; }
  .pill { display: inline-block; padding: 3px 9px; border-radius: 999px; background: #eef2ff; color: #3730a3; font-size: 12px; }
  .grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 900px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; }
  .card-label { color: var(--muted); font-size: 12px; }
  .card-value { font-size: 26px; font-weight: 650; letter-spacing: -0.03em; margin: 2px 0; }
  .card-delta { font-size: 12px; }
  .up { color: var(--green); }
  .down { color: var(--red); }
  .flat { color: var(--muted); }
  .panel { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
  th { font-weight: 600; color: #374151; }
  td:first-child, th:first-child { padding-left: 2px; }
  .muted { color: var(--muted); font-size: 12px; }
  .bar { height: 8px; background: #eef2f7; border-radius: 999px; overflow: hidden; min-width: 90px; }
  .bar span { display: block; height: 100%; background: linear-gradient(90deg, #60a5fa, #2563eb); border-radius: 999px; }
  .bar-meta { font-size: 11px; color: var(--muted); margin-top: 3px; white-space: nowrap; }
  .charts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 900px) { .charts { grid-template-columns: 1fr; } }
  .chart { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; }
  .chart h3 { font-size: 13px; margin: 0 0 4px; color: #374151; font-weight: 600; }
  .spark { width: 100%; height: auto; display: block; }
  .spark-label { fill: #9ca3af; font-size: 10px; }
  .error { margin-top: 16px; background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412; border-radius: 12px; padding: 12px 16px; font-size: 13px; }
  .error ul { margin: 6px 0 0; padding-left: 18px; }
  footer { margin-top: 28px; color: var(--muted); font-size: 12px; }
  code { background: #f3f4f6; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>ColaMD Themes 推广看板</h1>
      <div class="sub">推广起点 ${esc(startDate)} · 已运行 <strong>${esc(elapsed)}</strong> 天 · 当前版本 <strong>${esc(latest.npm?.latest_version ?? '—')}</strong></div>
      ${isBaselineDay ? '<div class="sub"><span class="pill">基线日 · 进度从 0 开始</span></div>' : ''}
    </div>
    <div class="sub">生成于 ${esc(latest.collected_at)}</div>
  </header>

  <div class="grid">${cards}</div>

  <h2>三个窗口的完成度（当前参考：${esc(currentHorizon?.label ?? '—')}${isBaselineDay ? ' · 基线日' : ''}）</h2>
  <div class="panel">
    <table>
      <thead><tr><th>窗口</th>${metrics.map((m) => `<th>${esc(m.label)}</th>`).join('')}</tr></thead>
      <tbody>${horizonRows}</tbody>
    </table>
  </div>

  <h2>趋势</h2>
  <div class="charts">
    <div class="chart"><h3>npm 30 天下载</h3>${sparkline(npmSeries, '#2563eb')}</div>
    <div class="chart"><h3>GitHub Star</h3>${sparkline(starSeries, '#059669')}</div>
    <div class="chart"><h3>dsh 累计下载（目录展示值）</h3>${sparkline(dshSeries, '#d97706')}</div>
  </div>

  <h2>历史记录（最近 20 次）</h2>
  <div class="panel">
    <table>
      <thead><tr><th>日期</th><th>Star</th><th>npm 30d</th><th>npm 累计</th><th>dsh 累计*</th><th>dsh 周*</th><th>错误</th></tr></thead>
      <tbody>${historyRows}</tbody>
    </table>
  </div>

  ${errors}

  <footer>
    <p>判定规则：有效 ≥ ${Math.round((thresholds.pass ?? 0.8) * 100)}% · 中性 ${Math.round((thresholds.neutral ?? 0.5) * 100)}%–${Math.round((thresholds.pass ?? 0.8) * 100) - 1}% · 无效 &lt; ${Math.round((thresholds.neutral ?? 0.5) * 100)}%。目标文件：<code>docs/promo/targets.json</code>。</p>
    <p>* dsh 数据来自 dsh.so 第三方目录页，按 npm 官方 + npmmirror 数据重构，与 npm 下载量重叠，<strong>不要相加</strong>。DSH 插件安装走 npm；本看板用 npm 下载量作为 dsh 安装量的统一代理指标。</p>
    <p>刷新：<code>node scripts/promo-metrics.mjs collect</code> · 只重算报告：<code>node scripts/promo-metrics.mjs report</code></p>
  </footer>
</div>
</body>
</html>
`;
}

function writeReport(baselineDoc, history) {
  const status = generateStatus(baselineDoc, history);
  const dashboard = generateDashboard(baselineDoc, history);
  fs.writeFileSync(STATUS_FILE, status, 'utf8');
  fs.writeFileSync(DASHBOARD_FILE, dashboard, 'utf8');
}

function summarize(snapshot, baselineSnap = null) {
  const d = (cur, base) => (base == null ? null : delta(cur, base));
  return {
    date: snapshot.date,
    stars: snapshot.github?.stars ?? null,
    stars_delta: baselineSnap ? d(snapshot.github?.stars, baselineSnap.github?.stars)?.absolute ?? null : null,
    npm_month: snapshot.npm?.downloads_month ?? null,
    npm_month_delta: baselineSnap ? d(snapshot.npm?.downloads_month, baselineSnap.npm?.downloads_month)?.absolute ?? null : null,
    npm_total: snapshot.npm?.downloads_total ?? null,
    dsh_cumulative: snapshot.dsh?.cumulative_downloads ?? null,
    dsh_weekly: snapshot.dsh?.weekly_downloads ?? null,
    errors: snapshot.errors?.length ?? 0,
  };
}

function printSummary(snapshot, baselineSnap = null) {
  const s = summarize(snapshot, baselineSnap);
  console.log(`[${command}] ${s.date}`);
  console.log(`  GitHub   ★ ${fmt(s.stars)}${s.stars_delta == null ? '' : ` (Δ ${fmtDelta(s.stars_delta)})`}`);
  console.log(`  npm      30d ${fmt(s.npm_month)}${s.npm_month_delta == null ? '' : ` (Δ ${fmtDelta(s.npm_month_delta)})`} · total ${fmt(s.npm_total)}`);
  console.log(`  dsh.so   cumulative ${fmt(s.dsh_cumulative)} · weekly ${fmt(s.dsh_weekly)}${snapshot.dsh?.verification ? ` · ${snapshot.dsh.verification}` : ''}`);
  if (s.errors) console.log(`  errors   ${s.errors} item(s) — see data/latest.json`);
  console.log(`  wrote    docs/promo/data/history.jsonl`);
  console.log(`  report   docs/promo/STATUS.md · docs/promo/DASHBOARD.html`);
}

async function runBaseline() {
  ensureDataDir();
  if (fs.existsSync(BASELINE_FILE) && !has('--force')) {
    const existing = readJson(BASELINE_FILE);
    console.log(`[baseline] already exists: ${existing.baseline_date} — use --force to overwrite`);
    return;
  }
  const date = dateArg || shanghaiToday();
  const snapshot = await collectSnapshot(date);
  const doc = {
    campaign: CAMPAIGN,
    baseline_date: snapshot.date,
    created_at: snapshot.collected_at,
    snapshot,
  };
  fs.writeFileSync(BASELINE_FILE, `${JSON.stringify(doc, null, 2)}\n`, 'utf8');
  const history = upsertHistory(snapshot);
  fs.writeFileSync(LATEST_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  writeReport(doc, history);

  if (jsonOut) {
    console.log(JSON.stringify({ ok: true, command: 'baseline', date, snapshot: summarize(snapshot), files: [BASELINE_FILE, HISTORY_FILE, LATEST_FILE, STATUS_FILE, DASHBOARD_FILE] }));
  } else {
    printSummary(snapshot);
  }
}

async function runCollect() {
  const baselineDoc = readBaseline();
  const date = dateArg || shanghaiToday();
  const snapshot = await collectSnapshot(date);
  const history = upsertHistory(snapshot);
  fs.writeFileSync(LATEST_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  writeReport(baselineDoc, history);

  if (jsonOut) {
    console.log(JSON.stringify({ ok: true, command: 'collect', date, snapshot: summarize(snapshot, baselineDoc.snapshot), files: [HISTORY_FILE, LATEST_FILE, STATUS_FILE, DASHBOARD_FILE] }));
  } else {
    printSummary(snapshot, baselineDoc.snapshot);
  }
}

function runReport() {
  const baselineDoc = readBaseline();
  const history = readHistory();
  if (!history.length) {
    throw new Error(`history is empty: ${path.relative(ROOT, HISTORY_FILE)} — run collect first`);
  }
  writeReport(baselineDoc, history);
  console.log(`[report] docs/promo/STATUS.md · docs/promo/DASHBOARD.html (${history.length} snapshot(s))`);
}

function printHelp() {
  console.log(`ColaMD Themes — promotion metrics

Usage:
  node scripts/promo-metrics.mjs baseline [--force] [--no-scrape] [--json]
  node scripts/promo-metrics.mjs collect  [--date YYYY-MM-DD] [--token <ghp_...>] [--no-scrape] [--json]
  node scripts/promo-metrics.mjs report

Sources:
  GitHub REST API            repo stats, latest release, optional traffic
  api.npmjs.org              daily / weekly / monthly / total downloads
  registry.npmjs.org         latest version, publish time, keywords
  dsh.so artifact page       stars / cumulative downloads / weekly downloads (third-party)

Notes:
  dsh.so numbers overlap with npm downloads; do not add them together.
  Traffic endpoints require a token with push access to the repository.
  --date only labels the snapshot; npm last-week/last-month are rolling windows
  relative to the day the script runs.
`);
}

async function main() {
  if (has('--help') || has('-h')) {
    printHelp();
    return;
  }
  if (command === 'baseline') return runBaseline();
  if (command === 'collect') return runCollect();
  if (command === 'report') return runReport();
  printHelp();
}

main().catch((err) => {
  console.error(`[promo-metrics] ${err.message}`);
  process.exitCode = 1;
});
