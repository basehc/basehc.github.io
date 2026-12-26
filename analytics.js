(() => {
  'use strict';
  // Only the public homepage and notes. Never run on previews, exports or management pages.
  if (location.origin !== 'https://basehc.github.io' ||
      !/^\/(?:notes\/)?(?:index\.html)?$/.test(location.pathname)) return;
  const id = 'G-ZM13D9XFQJ';
  const key = 'basehc.analytics.v1';
  const disableKey = 'ga-disable-' + id;
  const labels = {
    en: ['Analytics settings', 'Allow Google Analytics cookies to measure page views and approximate visitor regions?', 'Allow', 'Decline', 'Analytics is on.', 'Analytics is off.', 'Close'],
    zh: ['访问统计设置', '是否允许使用 Google Analytics Cookie 统计网页浏览量及访客所在的大致地区？', '允许', '拒绝', '已允许统计。', '已关闭统计。', '关闭']
  };
  function saved() {
    try {
      const choice = localStorage.getItem(key);
      return ['yes', 'no'].includes(choice) ? choice : '';
    } catch { return ''; }
  }
  let choice = saved();
  let loaded = false;
  function updateTag() {
    window[disableKey] = choice !== 'yes';
    if (choice !== 'yes') {
      if (choice === 'no') {
        for (const name of ['_ga', '_ga_' + id.slice(2)]) {
          document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
        }
      }
      return;
    }
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    const page = location.origin + location.pathname.replace(/index\.html$/, '');
    gtag('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_flags: 'SameSite=Lax;Secure',
      page_location: page, page_referrer: document.referrer.split(/[?#]/)[0]
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  const mount = document.createElement('div');
  const ui = mount.attachShadow({mode:'open'});
  ui.innerHTML = `
    <style>
      :host {display:block;text-align:center;font:12px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;color:#334553}
      button {font:inherit;color:#254c6b;cursor:pointer;background:white;border:1px solid #b5c4cf;border-radius:4px;padding:5px 12px}
      button:hover {background:#f2f6f9}
      .settings {color:#505a63;border:0;margin:0 auto 14px;text-decoration:underline;text-underline-offset:3px}
      section {position:fixed;z-index:50;left:50%;bottom:12px;transform:translateX(-50%);background:#fff;
        border:1px solid #d3dce0;box-shadow:0 3px 18px #1a344817;border-radius:6px;
        display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 16px;
        text-align:left;box-sizing:border-box;width:min(710px,calc(100vw - 24px));font-size:13px}
      div {display:flex;gap:8px}
      [hidden] {display:none}
      @media(max-width:630px){section {align-items:flex-start;flex-direction:column;gap:8px} div{flex-wrap:wrap}}
      @media print {:host {display:none}}
    </style>
    <button class="settings" type="button"></button>
    <section role="region" aria-labelledby="info"><span id="info"></span><div>
      <button type="button"></button><button type="button"></button><button type="button"></button>
    </div></section>`;
  const [settings, allow, decline, close] = ui.querySelectorAll('button');
  const panel = ui.querySelector('section');
  function render() {
    const l = labels[document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'];
    settings.textContent = l[0];
    ui.querySelector('#info').textContent = (choice ? l[choice === 'yes' ? 4 : 5] + ' ' : '') + l[1];
    allow.textContent = l[2];
    decline.textContent = l[3];
    close.textContent = l[6];
    close.hidden = !choice;
  }
  function choose(value) {
    choice = value;
    try { localStorage.setItem(key, value); } catch { /* Keep only this page's choice. */ }
    panel.hidden = true;
    render();
    updateTag();
  }
  settings.onclick = () => { panel.hidden = false; allow.focus({preventScroll:true}); };
  allow.onclick = () => choose('yes');
  decline.onclick = () => choose('no');
  close.onclick = () => { panel.hidden = true; settings.focus({preventScroll:true}); };
  panel.hidden = !!choice;
  document.addEventListener('homepage-language-change', render);
  window.addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return;
    choice = saved();
    panel.hidden = !!choice;
    render();
    updateTag();
  });
  render();
  document.body.append(mount);
  updateTag();
})();
