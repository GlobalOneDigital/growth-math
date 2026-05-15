# Growth Math

> Five free marketing calculators for B2B SaaS founders, packaged as a
> cross-browser extension. SEO ROI, Automation Savings, CAC + LTV, A/B
> sample size, SaaS pricing → ARR forecast. No sign-up, no telemetry, EN+RU.

[![Chrome Web Store](https://img.shields.io/badge/Chrome-Web%20Store-4285F4?logo=googlechrome&logoColor=white&style=flat-square)](https://chromewebstore.google.com/detail/growth-math-%E2%80%94-b2b-marketi/iclmoijbocolfklfopinlbcbogagopfb)
[![Firefox AMO](https://img.shields.io/badge/Firefox-AMO-FF7139?logo=firefox&logoColor=white&style=flat-square)](https://addons.mozilla.org/firefox/addon/growth-math/)
[![Edge Add-ons](https://img.shields.io/badge/Edge-Add--ons-0078D4?logo=microsoftedge&logoColor=white&style=flat-square)](https://microsoftedge.microsoft.com/addons/)
[![Opera Add-ons](https://img.shields.io/badge/Opera-Add--ons-FF1B2D?logo=opera&logoColor=white&style=flat-square)](https://addons.opera.com/extensions/)
[![YouTube Tutorials](https://img.shields.io/badge/YouTube-25%20Tutorials-FF0000?logo=youtube&logoColor=white&style=flat-square)](https://www.youtube.com/playlist?list=PL43f4bQAcSGPPftRksnpxNqCQkONmtWf6)

[**Website**](https://development-web.com/) ·
[**All 25 calculators**](https://development-web.com/tools/) ·
[**Video tutorials**](https://www.youtube.com/channel/UChWaHfC8nZD7Cq7UwHsQBhA) ·
[**B2B SaaS SEO**](https://development-web.com/seo/) ·
[**Workflow Automation**](https://development-web.com/business-process-automation/) ·
[**Free SEO Audit**](https://development-web.com/website-audit/)

---

## What's inside

Five calculators built from spreadsheets our team kept rebuilding for client
engagements at [Global One Digital](https://development-web.com/). Packaging
them into a browser extension made the work reusable.

### 🔍 SEO ROI Calculator

Project monthly organic visits, leads, deals, revenue, break-even month,
and 12-month ROI from your B2B SEO investment. Uses Advanced Web Ranking
2024 click-through-rate data per position with a realistic 12-month ramp
curve — month 1 delivers ~5% of steady state, rising to 100% by month 12.

Useful before signing an [SEO retainer](https://development-web.com/seo/)
or building an internal SEO program.

### ⚡ Automation Savings Calculator

Calculate hours freed per month, monthly labor + error-cost savings,
payback period, and 3-year net savings from automating a workflow.
Conservatively models 95% labor automation and 92% error reduction.

Useful when scoping [n8n](https://development-web.com/n8n-consulting/),
Make, Zapier, or [custom automation builds](https://development-web.com/business-process-automation/).

### 💸 CAC + LTV Calculator

Customer acquisition cost, lifetime value, LTV:CAC ratio, payback months,
plus a letter grade (A through D) based on standard SaaS health benchmarks.
A = ratio ≥ 5, B = 3-5, C = 1.5-3, D = under 1.5.

### 🧪 A/B Sample Size Calculator

Two-proportion z-test sample size based on baseline conversion rate,
minimum detectable effect, confidence level, and statistical power.
Same math used by Optimizely, VWO, and Convert. Outputs sample size per
variant and days/weeks to significance at your current traffic.

### 💰 SaaS Pricing → ARR Forecast

Set Starter / Growth / Enterprise tier prices and customer mix, then
project ARPU, MRR after 12 months, ARR after 12 and 36 months with
month-by-month churn modeling. Exponential retention math — not the
lazy "annual revenue × growth multiplier" approximation.

---

## Install

Choose your browser:

| Browser | Store |
|---|---|
| Chrome / Brave / Arc / Vivaldi | [Chrome Web Store](https://chromewebstore.google.com/detail/growth-math-%E2%80%94-b2b-marketi/iclmoijbocolfklfopinlbcbogagopfb) |
| Firefox / Tor Browser | [Firefox AMO](https://addons.mozilla.org/firefox/addon/growth-math/) |
| Microsoft Edge | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/) |
| Opera | [Opera Add-ons](https://addons.opera.com/extensions/) |

Or sideload locally:

```bash
git clone https://github.com/GlobalOneDigital/growth-math.git
cd growth-math
# Chrome / Edge / Opera:
#   1. Navigate to chrome://extensions, opera://extensions, or edge://extensions
#   2. Toggle Developer Mode
#   3. Click "Load unpacked", select the cloned directory
# Firefox:
#   1. Navigate to about:debugging#/runtime/this-firefox
#   2. Click "Load Temporary Add-on..." → select manifest.json
```

---

## Why this exists

Three reasons:

1. **Our team kept rebuilding the same five spreadsheets** across client
   engagements at Global One Digital. Packaging them as a browser
   extension made the work reusable and gave clients a tool they could
   check anytime without contacting us.

2. **B2B SaaS founders need quick math, not full apps.** A popup that
   opens in one click is faster than a tab, doesn't need an account, and
   doesn't put sensitive revenue numbers into a third-party SaaS.

3. **As a free open-source-style asset** it lets us share methodology
   without paywalls. The math formulas are commented inline in `popup.js`.

---

## Privacy

No data leaves your browser. No analytics. No telemetry. No tracking
pixels. No third-party requests at runtime. We do not collect, store,
or transmit any input data.

The only thing we save locally (via `chrome.storage.local`) is your
language preference — one string, either `"en"` or `"ru"`. Inputs are
not saved; close the popup, the numbers are gone.

Permissions requested:
- `storage` — only for saving your EN/RU language preference

No remote code, no API calls, no content scripts. Verify in
`chrome://extensions` with developer mode on.

See full [privacy policy](https://development-web.com/privacy/).

---

## Languages

**English** (primary) and **Russian** — auto-detected from browser locale
and switchable in the popup. Result number formatting also follows the
selected locale (US `1,234` vs RU `1 234`).

---

## Methodology

Each calculator uses well-known industry formulas, commented inline in
`popup.js`:

- **SEO ROI** — CTR-by-position from Advanced Web Ranking 2024 study,
  12-month ramp curve based on observed SaaS organic growth patterns
- **A/B Sample Size** — standard two-proportion z-test formula, same
  math used by Optimizely / VWO / Convert
- **CAC / LTV** — classic SaaS health benchmarks
  (LTV:CAC > 3 = healthy, payback < 12 mo = healthy)
- **Automation** — conservative 95% labor + 92% error reduction
  (full elimination is rare in real engagements)
- **SaaS Pricing** — month-by-month MRR simulation with exponential
  retention (`mrr = mrr × (1 - churn) + new_mrr_per_month`)

---

## Built by Global One Digital

We are a B2B SEO and automation agency working with Series A through
Series C SaaS companies in the US and EU.

- [development-web.com](https://development-web.com/) — Homepage
- [B2B SaaS SEO services](https://development-web.com/seo/)
- [Business process automation](https://development-web.com/business-process-automation/)
- [n8n consulting](https://development-web.com/n8n-consulting/)
- [LLM integration agency](https://development-web.com/llm-integration/)
- [Free B2B SEO audit](https://development-web.com/website-audit/)
- [Blog](https://development-web.com/blog/)
- [Contact](https://development-web.com/contacts/)

---

## Roadmap

Planned for future versions:

- [ ] Sales velocity calculator
  (deal size × opportunities × win rate / sales cycle)
- [ ] Content production budget planner
- [ ] Public-data keyword volume estimator (Wordstat-style)
- [ ] Browser-action quick-input (no popup, direct keyboard input)
- [ ] Export to Notion / Slack one-click integrations

Have a calculator you keep rebuilding in spreadsheets that fits this B2B
SaaS toolkit theme? [Open an issue](https://github.com/GlobalOneDigital/growth-math/issues/new)
or [contact us](https://development-web.com/contacts/) — that's exactly
how this extension started.

---

## License

Proprietary © Global One Digital. The source code is provided for
inspection and self-installation only. Redistribution, modification for
commercial purposes, or rebranding without permission is not licensed.

See [LICENSE](./LICENSE) for full text.

---

## Tags

`browser-extension` `chrome-extension` `firefox-addon` `marketing-calculator`
`b2b-saas` `saas-metrics` `cac-ltv` `seo-roi` `ab-testing` `automation-savings`
`pricing-strategy` `arr-forecast` `growth-marketing` `revops` `growth-tools`
