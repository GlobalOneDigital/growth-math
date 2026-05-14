/* Growth Math by Global One Digital — popup logic
 *
 * Architecture:
 *   - i18n: chrome.i18n.getMessage with manual fallback for live language switch
 *     (extensions can't dynamically swap UI locale, so we keep both messages.json
 *      bundled and copy strings into a small JS dictionary on init)
 *   - Tabs: hash-driven panel switching
 *   - Calculators: each <form data-calc="..."> dispatches to CALCS[type](inputs)
 *   - Results: shown inside <div data-results="..."> with [data-result="key"] slots
 */

// ── chrome.* shim (lets popup.html render outside extension context for
//    preview / screenshot rendering — Playwright iframe, etc.) ───────────────

const _chrome = (typeof chrome !== 'undefined' && chrome.runtime) ? chrome : {
  runtime: {
    getURL: (path) => path.replace(/^\//, ''),
  },
  storage: {
    local: {
      get: async (_key) => ({}),
      set: async (_obj) => {},
    },
  },
};

// ── i18n ─────────────────────────────────────────────────────────────────────

// Embedded fallback messages — kept in sync with _locales/{en,ru}/messages.json.
// chrome.i18n.getMessage() can only read the locale matching browser settings,
// so we ship both languages and switch in-app.
const I18N = {
  en: null,  // loaded from _locales/en/messages.json at runtime
  ru: null,
};

async function loadLocale(lang) {
  if (I18N[lang]) return I18N[lang];
  const url = _chrome.runtime.getURL(`_locales/${lang}/messages.json`);
  const resp = await fetch(url);
  I18N[lang] = await resp.json();
  return I18N[lang];
}

function t(key, lang) {
  const dict = I18N[lang] || {};
  return (dict[key] && dict[key].message) || key;
}

function applyI18n(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const msg = t(key, lang);
    if (el.tagName === 'INPUT' && el.type === 'placeholder') {
      el.placeholder = msg;
    } else {
      el.textContent = msg;
    }
  });
  // Preserve current calculate button visibility — copy buttons too
  document.title = t('app_title', lang);
}

// ── Tab switching ────────────────────────────────────────────────────────────

function switchTab(tabName) {
  let activeBtn = null;
  document.querySelectorAll('.tab').forEach(t => {
    const active = t.dataset.tab === tabName;
    t.classList.toggle('tab--active', active);
    t.setAttribute('aria-selected', active ? 'true' : 'false');
    if (active) activeBtn = t;
  });
  document.querySelectorAll('.panel').forEach(p => {
    p.classList.toggle('panel--active', p.id === `panel-${tabName}`);
  });
  // Scroll active tab into the visible part of the tab bar (popup width is
  // 460px so tabs 5+ overflow off-screen by default)
  if (activeBtn && activeBtn.scrollIntoView) {
    try {
      activeBtn.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
    } catch (e) { /* ignore */ }
  }
}

// ── Formatting ───────────────────────────────────────────────────────────────

function fmtMoney(n, lang) {
  if (!isFinite(n)) return '—';
  const opts = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 };
  return n.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US', opts);
}

function fmtInt(n, lang) {
  if (!isFinite(n)) return '—';
  return Math.round(n).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US');
}

function fmtFloat(n, digits, lang) {
  if (!isFinite(n)) return '—';
  return n.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US', {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
}

function fmtPct(n, lang, digits = 1) {
  if (!isFinite(n)) return '—';
  return `${fmtFloat(n, digits, lang)}%`;
}

// ── Calculators ──────────────────────────────────────────────────────────────

// CTR by SERP position (Advanced Web Ranking 2024 study averages — rounded).
const CTR_BY_POSITION = {
  1: 0.317, 2: 0.157, 3: 0.094, 4: 0.063, 5: 0.049,
  6: 0.039, 7: 0.032, 8: 0.027, 9: 0.024, 10: 0.022,
  11: 0.018, 12: 0.016, 13: 0.013, 14: 0.011, 15: 0.010,
  16: 0.009, 17: 0.008, 18: 0.007, 19: 0.006, 20: 0.005,
};

function ctrFor(position) {
  const p = Math.max(1, Math.min(20, Math.round(position)));
  return CTR_BY_POSITION[p] ?? 0.005;
}

const CALCS = {
  'seo-roi': (input) => {
    const keywords = Math.max(0, input.keywords);
    const volume = Math.max(0, input.volume);
    const position = Math.max(1, Math.min(20, input.position));
    const convVisitor = Math.max(0, input.convVisitor) / 100;
    const convLead = Math.max(0, input.convLead) / 100;
    const dealSize = Math.max(0, input.dealSize);
    const spend = Math.max(1, input.spend);

    // Realistic ramp: SEO contribution scales up over 6 months, not instant
    const ctr = ctrFor(position);
    const trafficSteadyState = keywords * volume * ctr;
    const leadsSteady = trafficSteadyState * convVisitor;
    const dealsSteady = leadsSteady * convLead;
    const revenueSteady = dealsSteady * dealSize;

    // Cumulative revenue over 12 months with a realistic ramp curve
    const RAMP = [0.05, 0.10, 0.20, 0.35, 0.50, 0.65, 0.75, 0.85, 0.90, 0.95, 0.98, 1.00];
    let cumulativeRevenue = 0;
    let cumulativeSpend = 0;
    let breakEvenMonth = null;
    for (let m = 0; m < 12; m++) {
      cumulativeRevenue += revenueSteady * RAMP[m];
      cumulativeSpend += spend;
      if (breakEvenMonth === null && cumulativeRevenue >= cumulativeSpend) {
        breakEvenMonth = m + 1;
      }
    }
    const roi = cumulativeSpend > 0
      ? ((cumulativeRevenue - cumulativeSpend) / cumulativeSpend) * 100
      : 0;

    return {
      traffic: trafficSteadyState,
      leads: leadsSteady,
      deals: dealsSteady,
      revenue: revenueSteady,
      breakeven: breakEvenMonth,
      roi: roi,
    };
  },

  'automation': (input) => {
    const tasksPerWeek = Math.max(0, input.tasksPerWeek);
    const minutesPerTask = Math.max(0, input.minutesPerTask);
    const hourlyRate = Math.max(0, input.hourlyRate);
    const errorRate = Math.max(0, input.errorRate) / 100;
    const errorCost = Math.max(0, input.errorCost);
    const buildCost = Math.max(0, input.buildCost);

    const tasksPerMonth = tasksPerWeek * 4.33;
    const hoursPerMonth = (tasksPerMonth * minutesPerTask) / 60;
    const laborSavings = hoursPerMonth * hourlyRate * 0.95;  // assume 95% automated
    const errorSavings = tasksPerMonth * errorRate * errorCost * 0.92;  // 92% error reduction
    const totalSavings = laborSavings + errorSavings;
    const payback = totalSavings > 0 ? buildCost / totalSavings : Infinity;
    const threeYearNet = totalSavings * 36 - buildCost;

    return {
      hours: hoursPerMonth * 0.95,
      labor: laborSavings,
      errorSavings: errorSavings,
      total: totalSavings,
      payback: payback,
      threeYear: threeYearNet,
    };
  },

  'cac-ltv': (input) => {
    const spend = Math.max(0, input.spend);
    const customers = Math.max(1, input.customers);
    const mrr = Math.max(0, input.mrr);
    const margin = Math.max(0, Math.min(100, input.margin)) / 100;
    const churn = Math.max(0.1, input.churn) / 100;

    const cac = spend / customers;
    const avgCustomerLifetimeMonths = 1 / churn;
    const ltv = mrr * margin * avgCustomerLifetimeMonths;
    const ratio = cac > 0 ? ltv / cac : 0;
    const paybackMonths = (mrr * margin) > 0 ? cac / (mrr * margin) : Infinity;

    // Grading by SaaS best practice (LTV:CAC > 3 is healthy, > 5 is excellent)
    let grade, gradeClass;
    if (ratio >= 5) { grade = 'A'; gradeClass = 'a'; }
    else if (ratio >= 3) { grade = 'B'; gradeClass = 'b'; }
    else if (ratio >= 1.5) { grade = 'C'; gradeClass = 'c'; }
    else { grade = 'D'; gradeClass = 'd'; }

    return {
      cac, ltv, ratio, paybackMonths, grade, gradeClass,
    };
  },

  'ab-test': (input) => {
    const baseline = Math.max(0.0001, input.baseline) / 100;
    const mde = Math.max(0.0001, input.mde) / 100;
    const confidence = Math.max(80, Math.min(99, input.confidence)) / 100;
    const power = Math.max(50, Math.min(99, input.power)) / 100;
    const daily = Math.max(1, input.daily);

    // z-scores for common confidence + power
    const Z_ALPHA = { 0.90: 1.645, 0.95: 1.960, 0.99: 2.576 };
    const Z_BETA  = { 0.80: 0.842, 0.85: 1.036, 0.90: 1.282 };
    const zA = Z_ALPHA[Math.round(confidence * 100) / 100] ?? 1.96;
    const zB = Z_BETA[Math.round(power * 100) / 100] ?? 0.842;

    const p1 = baseline;
    const p2 = baseline * (1 + mde);
    const pBar = (p1 + p2) / 2;

    // Two-proportion sample size formula
    const numerator = Math.pow(zA * Math.sqrt(2 * pBar * (1 - pBar)) + zB * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2);
    const denominator = Math.pow(p2 - p1, 2);
    const samplePerVariant = denominator > 0 ? numerator / denominator : Infinity;

    const totalSample = samplePerVariant * 2;
    const days = daily > 0 ? samplePerVariant / daily : Infinity;
    const weeks = days / 7;

    return {
      sample: samplePerVariant,
      total: totalSample,
      days: days,
      weeks: weeks,
    };
  },

  'saas-pricing': (input) => {
    const starterPrice = Math.max(0, input.starterPrice);
    const growthPrice = Math.max(0, input.growthPrice);
    const enterprisePrice = Math.max(0, input.enterprisePrice);
    const starterPct = Math.max(0, input.starterPct);
    const growthPct = Math.max(0, input.growthPct);
    const enterprisePct = Math.max(0, input.enterprisePct);
    const customers = Math.max(0, input.customers);
    const churn = Math.max(0, input.churn) / 100;

    const totalPct = starterPct + growthPct + enterprisePct || 1;
    const sNorm = starterPct / totalPct;
    const gNorm = growthPct / totalPct;
    const eNorm = enterprisePct / totalPct;

    const arpu = sNorm * starterPrice + gNorm * growthPrice + eNorm * enterprisePrice;
    const newMrrPerMonth = customers * arpu;

    // Simulate MRR with monthly churn (exponential retention)
    let mrr = 0;
    for (let m = 1; m <= 12; m++) {
      mrr = mrr * (1 - churn) + newMrrPerMonth;
    }
    const mrrY1 = mrr;
    const arrY1 = mrrY1 * 12;

    for (let m = 13; m <= 36; m++) {
      mrr = mrr * (1 - churn) + newMrrPerMonth;
    }
    const arrY3 = mrr * 12;

    return {
      arpu,
      mrrY1,
      arrY1,
      arrY3,
    };
  },
};

// ── Result rendering ─────────────────────────────────────────────────────────

const RENDERERS = {
  'seo-roi': (r, lang) => ({
    traffic: fmtInt(r.traffic, lang),
    leads: fmtInt(r.leads, lang),
    deals: fmtFloat(r.deals, 1, lang),
    revenue: fmtMoney(r.revenue, lang),
    breakeven: r.breakeven == null ? '> 12' : `${r.breakeven}`,
    roi: r.roi > 9999 ? '> 10,000%' : fmtPct(r.roi, lang, 0),
  }),
  'automation': (r, lang) => ({
    hours: fmtInt(r.hours, lang),
    labor: fmtMoney(r.labor, lang),
    errorSavings: fmtMoney(r.errorSavings, lang),
    total: fmtMoney(r.total, lang),
    payback: isFinite(r.payback) ? fmtFloat(r.payback, 1, lang) : '> 36',
    threeYear: fmtMoney(r.threeYear, lang),
  }),
  'cac-ltv': (r, lang) => ({
    cac: fmtMoney(r.cac, lang),
    ltv: fmtMoney(r.ltv, lang),
    ratio: `${fmtFloat(r.ratio, 2, lang)} : 1`,
    payback: isFinite(r.paybackMonths) ? fmtFloat(r.paybackMonths, 1, lang) : '∞',
    grade: r.grade,
    _gradeClass: r.gradeClass,
  }),
  'ab-test': (r, lang) => ({
    sample: fmtInt(r.sample, lang),
    total: fmtInt(r.total, lang),
    days: isFinite(r.days) ? fmtInt(r.days, lang) : '∞',
    weeks: isFinite(r.weeks) ? fmtFloat(r.weeks, 1, lang) : '∞',
  }),
  'saas-pricing': (r, lang) => ({
    arpu: fmtMoney(r.arpu, lang),
    mrrY1: fmtMoney(r.mrrY1, lang),
    arrY1: fmtMoney(r.arrY1, lang),
    arrY3: fmtMoney(r.arrY3, lang),
  }),
};

function runCalc(form, lang) {
  const calcType = form.dataset.calc;
  const data = {};
  new FormData(form).forEach((v, k) => {
    data[k] = parseFloat(v) || 0;
  });
  const result = CALCS[calcType](data);
  const rendered = RENDERERS[calcType](result, lang);
  const resultsEl = document.querySelector(`[data-results="${calcType}"]`);
  resultsEl.hidden = false;
  Object.entries(rendered).forEach(([key, val]) => {
    if (key.startsWith('_')) return;
    const slot = resultsEl.querySelector(`[data-result="${key}"]`);
    if (slot) slot.textContent = val;
  });
  // Grade colour class for CAC/LTV
  if (rendered._gradeClass) {
    const gradeSlot = resultsEl.querySelector('[data-result="grade"]');
    if (gradeSlot) {
      gradeSlot.className = `results__value results__value--grade-${rendered._gradeClass}`;
    }
  }
  return { calcType, data, result, rendered };
}

function buildCopyText(state, lang) {
  const { calcType, data, rendered } = state;
  const lines = [];
  const labels = {
    'seo-roi': 'SEO ROI',
    'automation': lang === 'ru' ? 'Экономия от автоматизации' : 'Automation Savings',
    'cac-ltv': 'CAC + LTV',
    'ab-test': lang === 'ru' ? 'A/B-тест: размер выборки' : 'A/B Sample Size',
    'saas-pricing': lang === 'ru' ? 'Прайсинг SaaS' : 'SaaS Pricing',
  };
  lines.push(`${labels[calcType]} — Growth Math by Global One Digital`);
  lines.push('-'.repeat(60));
  const resultsEl = document.querySelector(`[data-results="${calcType}"]`);
  resultsEl.querySelectorAll('.results__row').forEach(row => {
    const label = row.querySelector('.results__label')?.textContent?.trim();
    const value = row.querySelector('.results__value')?.textContent?.trim();
    if (label && value) lines.push(`${label}: ${value}`);
  });
  lines.push('-'.repeat(60));
  lines.push(`https://development-web.com/?utm_source=growth-math&utm_medium=extension`);
  return lines.join('\n');
}

// ── Init ─────────────────────────────────────────────────────────────────────

const STATE = {
  lang: 'en',
  lastCalc: {},
};

async function init() {
  // Detect language: try saved preference → browser locale → en
  const stored = await _chrome.storage?.local?.get?.('lang');
  const browserLang = (navigator.language || 'en').slice(0, 2);
  STATE.lang = (stored && stored.lang) || (['en', 'ru'].includes(browserLang) ? browserLang : 'en');

  await Promise.all([loadLocale('en'), loadLocale('ru')]);
  applyI18n(STATE.lang);

  const langSelect = document.getElementById('lang-select');
  langSelect.value = STATE.lang;
  langSelect.addEventListener('change', async () => {
    STATE.lang = langSelect.value;
    applyI18n(STATE.lang);
    _chrome.storage?.local?.set?.({ lang: STATE.lang });
    // Re-render any visible results in new lang
    Object.values(STATE.lastCalc).forEach(state => {
      const rendered = RENDERERS[state.calcType](state.result, STATE.lang);
      Object.entries(rendered).forEach(([key, val]) => {
        if (key.startsWith('_')) return;
        const slot = document.querySelector(`[data-results="${state.calcType}"] [data-result="${key}"]`);
        if (slot) slot.textContent = val;
      });
    });
  });

  // Tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Optional: respond to URL hash (#seo-roi, #glossary, etc.) for preview /
  // screenshot rendering. Lets a parent iframe set tab via src=popup.html#about
  const hashTab = (location.hash || '').replace(/^#/, '');
  if (hashTab && document.querySelector(`[data-tab="${hashTab}"]`)) {
    switchTab(hashTab);
  }
  window.addEventListener('hashchange', () => {
    const t = (location.hash || '').replace(/^#/, '');
    if (t && document.querySelector(`[data-tab="${t}"]`)) switchTab(t);
  });

  // Calculator forms
  document.querySelectorAll('.calc').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const state = runCalc(form, STATE.lang);
      STATE.lastCalc[state.calcType] = state;
    });
    form.addEventListener('reset', () => {
      const calcType = form.dataset.calc;
      const resultsEl = document.querySelector(`[data-results="${calcType}"]`);
      if (resultsEl) resultsEl.hidden = true;
      delete STATE.lastCalc[calcType];
    });
  });

  // Copy buttons
  document.querySelectorAll('.btn--copy').forEach(btn => {
    btn.addEventListener('click', async () => {
      const calcType = btn.dataset.copy;
      const state = STATE.lastCalc[calcType];
      if (!state) return;
      const text = buildCopyText(state, STATE.lang);
      try {
        await navigator.clipboard.writeText(text);
        const original = btn.textContent;
        btn.classList.add('is-copied');
        btn.textContent = t('copied', STATE.lang);
        setTimeout(() => {
          btn.classList.remove('is-copied');
          btn.textContent = t('btn_copy_result', STATE.lang);
        }, 1500);
      } catch (e) {
        console.warn('Clipboard write failed', e);
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', init);
