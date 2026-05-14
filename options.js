/* Growth Math options page — language preference only.
 *
 * Firefox MV3 strict CSP forbids inline <script>, so this used to be
 * inline in options.html. Extracted here for AMO compliance.
 */
(async () => {
  const _chrome = (typeof chrome !== 'undefined' && chrome.runtime) ? chrome : {
    runtime: { getURL: (p) => p.replace(/^\//, '') },
    storage: { local: { get: async () => ({}), set: async () => {} } },
  };

  const en = await fetch(_chrome.runtime.getURL('_locales/en/messages.json')).then(r => r.json());
  const ru = await fetch(_chrome.runtime.getURL('_locales/ru/messages.json')).then(r => r.json());
  const I18N = { en, ru };

  const sel = document.getElementById('lang-select');
  const stored = await _chrome.storage.local.get('lang');
  sel.value = stored.lang || (navigator.language.startsWith('ru') ? 'ru' : 'en');

  function apply(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      const msg = (I18N[lang][k] && I18N[lang][k].message) || k;
      el.textContent = msg;
    });
  }

  apply(sel.value);

  sel.addEventListener('change', () => {
    _chrome.storage.local.set({ lang: sel.value });
    apply(sel.value);
  });
})();
