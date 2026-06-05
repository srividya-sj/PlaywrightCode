import type {
  Reporter,
  TestCase,
  TestResult,
  FullConfig,
  FullResult,
} from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';

interface TestRecord {
  index: number;
  title: string;
  fullTitle: string;
  file: string;
  suite: string;
  status: string;
  duration: number;
  errorMessage: string;
  retry: number;
}

const STATUS_META: Record<string, { bg: string; text: string; border: string; dot: string; label: string }> = {
  passed:      { bg: '#dcfce7', text: '#166534', border: '#86efac', dot: '#22c55e', label: 'PASSED' },
  failed:      { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5', dot: '#ef4444', label: 'FAILED' },
  skipped:     { bg: '#fef9c3', text: '#854d0e', border: '#fde047', dot: '#eab308', label: 'SKIPPED' },
  timedOut:    { bg: '#ffedd5', text: '#9a3412', border: '#fdba74', dot: '#f97316', label: 'TIMED OUT' },
  interrupted: { bg: '#f3e8ff', text: '#6b21a8', border: '#d8b4fe', dot: '#a855f7', label: 'INTERRUPTED' },
};

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function stripAnsi(s: string): string {
  return s.replace(/\x1b\[[0-9;]*m/g, '');
}

function formatDuration(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

class DashboardReporter implements Reporter {
  private tests: TestRecord[] = [];
  private startTime: Date = new Date();

  onBegin(_config: FullConfig): void {
    this.startTime = new Date();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const rawError = result.errors?.[0]?.message ?? '';
    this.tests.push({
      index: this.tests.length + 1,
      title: test.title,
      fullTitle: test.titlePath().filter(Boolean).join(' › '),
      file: path.relative(process.cwd(), test.location.file).replace(/\\/g, '/'),
      suite: test.parent?.title ?? '',
      status: result.status,
      duration: result.duration,
      errorMessage: stripAnsi(rawError).slice(0, 600),
      retry: result.retry,
    });
  }

  onEnd(result: FullResult): void {
    const outDir = path.join(process.cwd(), 'dashboard');
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, 'index.html');
    fs.writeFileSync(outFile, this.buildHTML(result), 'utf-8');
    console.log(`\n  Dashboard → ${outFile}\n`);
  }

  // ─────────────────────────────────────────────────────────────
  private buildHTML(result: FullResult): string {
    const total     = this.tests.length;
    const passed    = this.tests.filter(t => t.status === 'passed').length;
    const failed    = this.tests.filter(t => t.status === 'failed').length;
    const skipped   = this.tests.filter(t => t.status === 'skipped').length;
    const timedOut  = this.tests.filter(t => t.status === 'timedOut').length;
    const passRate  = total > 0 ? Math.round((passed / total) * 100) : 0;
    const runDur    = formatDuration(result.duration);
    const runDate   = this.startTime.toLocaleString('en-GB', {
      dateStyle: 'medium', timeStyle: 'medium',
    });
    const overallOK = result.status === 'passed';

    // ── inline data for JS filtering ──
    const jsonData = JSON.stringify(this.tests.map(t => ({
      i: t.index, s: t.status, q: t.fullTitle.toLowerCase(),
    })));

    // ── summary cards ──
    const cards = [
      { label: 'Total',    value: total,    bg: '#f1f5f9', text: '#0f172a', icon: '◎' },
      { label: 'Passed',   value: passed,   bg: '#dcfce7', text: '#166534', icon: '✓' },
      { label: 'Failed',   value: failed,   bg: '#fee2e2', text: '#991b1b', icon: '✗' },
      { label: 'Skipped',  value: skipped,  bg: '#fef9c3', text: '#854d0e', icon: '⊘' },
      { label: 'Timed Out',value: timedOut, bg: '#ffedd5', text: '#9a3412', icon: '⏱' },
    ].map(c => `
      <div class="card" style="background:${c.bg}">
        <div class="card-icon" style="color:${c.text}">${c.icon}</div>
        <div class="card-value" style="color:${c.text}">${c.value}</div>
        <div class="card-label" style="color:${c.text}">${c.label}</div>
      </div>`).join('');

    // ── test rows ──
    const rows = this.tests.map(t => {
      const m = STATUS_META[t.status] ?? { bg: '#f3f4f6', text: '#374151', border: '#d1d5db', dot: '#9ca3af', label: t.status.toUpperCase() };
      const errorBlock = t.errorMessage
        ? `<div class="err-block" id="e${t.index}" style="display:none"><pre>${esc(t.errorMessage)}${t.errorMessage.length >= 600 ? '\n… (truncated)' : ''}</pre></div>`
        : '';
      const expandBtn = t.errorMessage
        ? `<button class="expand" onclick="toggleErr(${t.index})" title="Show error">▾</button>`
        : '';
      const retryTag = t.retry > 0 ? `<span class="retry">↺${t.retry}</span>` : '';

      return `
      <tr class="row" data-s="${t.status}" data-q="${esc(t.fullTitle.toLowerCase())}">
        <td class="td-num">${t.index}</td>
        <td class="td-title">
          <span class="ttl">${esc(t.title)}</span>${retryTag}
          <span class="suite">${esc(t.suite)}</span>
          ${errorBlock}
        </td>
        <td class="td-file">${esc(t.file)}</td>
        <td class="td-status">
          <span class="badge" style="background:${m.bg};color:${m.text};border-color:${m.border}">
            <span class="dot" style="background:${m.dot}"></span>${m.label}
          </span>
        </td>
        <td class="td-dur">${formatDuration(t.duration)}</td>
        <td class="td-act">${expandBtn}</td>
      </tr>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>InsureCo — Test Report Dashboard</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: #f1f5f9;
    color: #1e293b;
    min-height: 100vh;
  }

  /* ── header ── */
  .header {
    background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #1e40af 100%);
    color: #fff;
    padding: 28px 40px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 16px;
    box-shadow: 0 4px 20px rgba(0,0,0,.3);
  }
  .header-left h1 {
    font-size: 1.55rem;
    font-weight: 700;
    letter-spacing: -.3px;
  }
  .header-left h1 span { color: #93c5fd; }
  .header-meta {
    margin-top: 4px;
    font-size: .8rem;
    opacity: .75;
    display: flex;
    gap: 18px;
  }
  .header-meta span::before { content: '● '; }
  .run-badge {
    padding: 8px 20px;
    border-radius: 999px;
    font-weight: 700;
    font-size: .85rem;
    letter-spacing: .05em;
    text-transform: uppercase;
  }
  .run-badge.ok  { background: #22c55e; color: #052e16; }
  .run-badge.fail{ background: #ef4444; color: #450a0a; }

  /* ── main layout ── */
  .main { max-width: 1280px; margin: 0 auto; padding: 32px 24px; }

  /* ── summary cards ── */
  .cards { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 24px; }
  .card {
    flex: 1 1 140px;
    border-radius: 12px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    box-shadow: 0 1px 6px rgba(0,0,0,.08);
    min-width: 120px;
  }
  .card-icon { font-size: 1.4rem; }
  .card-value { font-size: 2rem; font-weight: 800; line-height: 1; }
  .card-label { font-size: .72rem; font-weight: 600; text-transform: uppercase; letter-spacing: .07em; opacity: .8; }

  /* ── pass-rate bar ── */
  .pass-rate-wrap {
    background: #fff;
    border-radius: 12px;
    padding: 18px 22px;
    margin-bottom: 24px;
    box-shadow: 0 1px 6px rgba(0,0,0,.07);
  }
  .pass-rate-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }
  .pass-rate-header span:first-child {
    font-size: .78rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: .07em;
    color: #64748b;
  }
  .pass-rate-pct {
    font-size: 1.15rem;
    font-weight: 800;
    color: ${passRate >= 80 ? '#166534' : passRate >= 50 ? '#854d0e' : '#991b1b'};
  }
  .bar-bg {
    height: 14px;
    border-radius: 999px;
    background: #e2e8f0;
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    border-radius: 999px;
    width: ${passRate}%;
    background: ${passRate >= 80 ? 'linear-gradient(90deg,#22c55e,#4ade80)' : passRate >= 50 ? 'linear-gradient(90deg,#eab308,#facc15)' : 'linear-gradient(90deg,#ef4444,#f87171)'};
    transition: width .6s ease;
  }
  .bar-segments {
    display: flex;
    gap: 18px;
    margin-top: 10px;
    flex-wrap: wrap;
  }
  .seg {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: .75rem;
    color: #475569;
  }
  .seg-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }

  /* ── controls ── */
  .controls {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }
  .filter-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
  .tab {
    padding: 6px 14px;
    border-radius: 999px;
    border: 1.5px solid #e2e8f0;
    background: #fff;
    font-size: .8rem;
    font-weight: 600;
    cursor: pointer;
    transition: all .15s;
    color: #475569;
  }
  .tab:hover { border-color: #94a3b8; }
  .tab.active { background: #1e40af; color: #fff; border-color: #1e40af; }
  .search-wrap { margin-left: auto; position: relative; }
  .search-wrap input {
    padding: 7px 14px 7px 34px;
    border-radius: 999px;
    border: 1.5px solid #e2e8f0;
    font-size: .82rem;
    outline: none;
    width: 240px;
    transition: border-color .15s;
    background: #fff;
    color: #1e293b;
  }
  .search-wrap input:focus { border-color: #1e40af; }
  .search-icon {
    position: absolute;
    left: 11px;
    top: 50%;
    transform: translateY(-50%);
    font-size: .82rem;
    color: #94a3b8;
    pointer-events: none;
  }

  /* ── table ── */
  .table-wrap {
    background: #fff;
    border-radius: 14px;
    box-shadow: 0 1px 8px rgba(0,0,0,.08);
    overflow: hidden;
  }
  table { width: 100%; border-collapse: collapse; }
  thead tr { background: #1e293b; }
  thead th {
    padding: 12px 14px;
    text-align: left;
    font-size: .72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .07em;
    color: #94a3b8;
    white-space: nowrap;
  }
  .row { border-bottom: 1px solid #f1f5f9; transition: background .1s; }
  .row:last-child { border-bottom: none; }
  .row:hover { background: #f8faff; }
  .row[data-s="failed"]   { background: #fff5f5; }
  .row[data-s="failed"]:hover { background: #fee2e2; }
  .row[data-s="skipped"]  { background: #fffdf0; }
  .row[data-s="timedOut"] { background: #fff8f0; }

  td { padding: 12px 14px; vertical-align: top; }
  .td-num { color: #94a3b8; font-size: .78rem; font-weight: 600; white-space: nowrap; }
  .td-title { max-width: 420px; }
  .ttl { font-size: .88rem; font-weight: 600; color: #1e293b; display: block; margin-bottom: 2px; }
  .suite {
    font-size: .72rem;
    color: #64748b;
    background: #f1f5f9;
    border-radius: 4px;
    padding: 1px 6px;
    display: inline-block;
    margin-top: 2px;
  }
  .retry {
    font-size: .7rem;
    font-weight: 700;
    color: #b45309;
    background: #fef3c7;
    border-radius: 4px;
    padding: 1px 5px;
    margin-left: 6px;
  }
  .td-file {
    font-size: .74rem;
    color: #64748b;
    font-family: 'Menlo', 'Consolas', monospace;
    max-width: 260px;
    word-break: break-all;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1.5px solid;
    font-size: .72rem;
    font-weight: 700;
    letter-spacing: .05em;
    white-space: nowrap;
  }
  .dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .td-dur { font-size: .78rem; color: #64748b; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .td-act { width: 36px; }
  .expand {
    background: none;
    border: 1.5px solid #e2e8f0;
    border-radius: 6px;
    cursor: pointer;
    font-size: .9rem;
    color: #64748b;
    padding: 2px 7px;
    transition: all .1s;
  }
  .expand:hover { background: #fee2e2; border-color: #fca5a5; color: #991b1b; }

  /* ── error block ── */
  .err-block {
    margin-top: 8px;
    border-left: 3px solid #fca5a5;
    background: #fff5f5;
    border-radius: 0 6px 6px 0;
    padding: 10px 12px;
  }
  .err-block pre {
    font-size: .73rem;
    font-family: 'Menlo', 'Consolas', monospace;
    color: #991b1b;
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.5;
  }

  /* ── empty state ── */
  .no-results {
    text-align: center;
    padding: 48px 24px;
    color: #94a3b8;
    font-size: .9rem;
    display: none;
  }

  /* ── footer ── */
  .footer {
    text-align: center;
    padding: 20px;
    font-size: .72rem;
    color: #94a3b8;
  }
</style>
</head>
<body>

<header class="header">
  <div class="header-left">
    <h1>InsureCo <span>Test Report Dashboard</span></h1>
    <div class="header-meta">
      <span>Run: ${esc(runDate)}</span>
      <span>Duration: ${runDur}</span>
      <span>Browser: Chromium</span>
    </div>
  </div>
  <div class="run-badge ${overallOK ? 'ok' : 'fail'}">${overallOK ? '✓ All Tests Passed' : '✗ Tests Failed'}</div>
</header>

<main class="main">

  <!-- Summary cards -->
  <div class="cards">${cards}</div>

  <!-- Pass-rate bar -->
  <div class="pass-rate-wrap">
    <div class="pass-rate-header">
      <span>Pass Rate</span>
      <span class="pass-rate-pct">${passRate}%</span>
    </div>
    <div class="bar-bg"><div class="bar-fill"></div></div>
    <div class="bar-segments">
      <div class="seg"><div class="seg-dot" style="background:#22c55e"></div>${passed} passed</div>
      <div class="seg"><div class="seg-dot" style="background:#ef4444"></div>${failed} failed</div>
      <div class="seg"><div class="seg-dot" style="background:#eab308"></div>${skipped} skipped</div>
      <div class="seg"><div class="seg-dot" style="background:#f97316"></div>${timedOut} timed out</div>
    </div>
  </div>

  <!-- Controls -->
  <div class="controls">
    <div class="filter-tabs">
      <button class="tab active" onclick="filter('all',this)">All <strong>${total}</strong></button>
      <button class="tab" onclick="filter('passed',this)" style="--ac:#22c55e">Passed <strong>${passed}</strong></button>
      <button class="tab" onclick="filter('failed',this)" style="--ac:#ef4444">Failed <strong>${failed}</strong></button>
      <button class="tab" onclick="filter('skipped',this)" style="--ac:#eab308">Skipped <strong>${skipped}</strong></button>
      ${timedOut > 0 ? `<button class="tab" onclick="filter('timedOut',this)">Timed Out <strong>${timedOut}</strong></button>` : ''}
    </div>
    <div class="search-wrap">
      <span class="search-icon">🔍</span>
      <input id="search" type="text" placeholder="Search tests…" oninput="applyFilters()">
    </div>
  </div>

  <!-- Results table -->
  <div class="table-wrap">
    <table id="results-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Test</th>
          <th>File</th>
          <th>Status</th>
          <th>Duration</th>
          <th></th>
        </tr>
      </thead>
      <tbody id="tbody">${rows}</tbody>
    </table>
    <div class="no-results" id="no-results">No tests match the current filter.</div>
  </div>

</main>

<footer class="footer">Generated by DashboardReporter · InsureCo Policy Dashboard · ${esc(runDate)}</footer>

<script>
  const DATA = ${jsonData};
  let currentStatus = 'all';

  function filter(status, btn) {
    currentStatus = status;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    applyFilters();
  }

  function applyFilters() {
    const q = document.getElementById('search').value.toLowerCase().trim();
    const rows = document.querySelectorAll('#tbody .row');
    let visible = 0;

    rows.forEach(row => {
      const s = row.dataset.s;
      const title = row.dataset.q;
      const statusOk = currentStatus === 'all' || s === currentStatus;
      const searchOk = !q || title.includes(q);
      const show = statusOk && searchOk;
      row.style.display = show ? '' : 'none';
      if (show) visible++;
    });

    document.getElementById('no-results').style.display = visible === 0 ? 'block' : 'none';
  }

  function toggleErr(id) {
    const el = document.getElementById('e' + id);
    const btn = el.previousElementSibling;
    const open = el.style.display === 'none';
    el.style.display = open ? 'block' : 'none';
    btn.textContent = open ? '▴' : '▾';
  }
</script>

</body>
</html>`;
  }
}

export default DashboardReporter;
