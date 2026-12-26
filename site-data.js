(() => {
  'use strict';
  async function load() {
    const response = await fetch('site.json', {cache:'no-store'});
    if (!response.ok) throw new Error('Content unavailable');
    return response.json();
  }
  const wechat = document.querySelector('#wechat-dialog');
  const triggers = document.querySelectorAll('[data-wechat]');
  const qr = wechat.querySelector('img');
  const hint = wechat.querySelector('#wechat-hint');
  const error = wechat.querySelector('.wechat-error');
  function showCode(path) {
    error.hidden = true;
    hint.hidden = qr.hidden = false;
    qr.src = path;
  }
  qr.addEventListener('error', () => {
    hint.hidden = qr.hidden = true;
    error.hidden = false;
  });
  for (const button of triggers) {
    button.addEventListener('click', () => {
      showCode(content.contact.wechatImage);
      wechat.showModal();
    });
  }
  wechat.querySelector('.wechat-close').addEventListener('click', () => wechat.close());
  wechat.addEventListener('click', event => {
    if (event.target !== wechat) return;
    const box = wechat.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) wechat.close();
  });
  let content = null;
  let sequence = 0;
  const localized = (item, key, lang) => item[`${key}${lang === 'zh' ? 'Zh' : 'En'}`] || item[`${key}${lang === 'zh' ? 'En' : 'Zh'}`] || '';
  const node = (tag, cls, text) => { const element = document.createElement(tag); if (cls) element.className = cls; if (text !== undefined) element.textContent = text; return element; };
  function text(key, language, fallback) {
    if (!content) return fallback;
    const profileKeys = { name: 'name', position: 'position', cas: 'institution', location: 'location' };
    if (profileKeys[key]) return localized(content.profile, profileKeys[key], language);
    if (key === 'alternateName') return localized(content.profile, 'name', language === 'zh' ? 'en' : 'zh');
    if (key === 'portraitAlt') return localized(content.profile, 'name', language);
    if (Object.hasOwn(content.headings, `${key}En`)) return localized(content.headings, key, language);
    return fallback;
  }
  function render(language) {
    if (!content) return;
    const local = (item, key) => localized(item, key, language);
    const portrait = document.querySelector('.portrait'); portrait.hidden = !content.profile.portrait; if (content.profile.portrait) portrait.src = content.profile.portrait;
    portrait.style.objectPosition = '50% ' + content.profile.portraitPosition + '%';
    const more = document.querySelector('.publication-more');
    more.hidden = !content.profile.researchGateUrl || !local(content.headings, 'researchGatePublications');
    more.querySelector('a').href = content.profile.researchGateUrl || '#';
    document.querySelector('.research-intro').hidden = !local(content.headings, 'researchIntro');
    for (const field of ['scholarUrl', 'githubUrl', 'orcidUrl', 'linkedinUrl']) {
      const link = document.querySelector(`[data-profile-link="${field}"]`); link.hidden = !content.profile[field]; if (content.profile[field]) link.href = content.profile[field];
    }
    const paragraphs = local(content.contact, 'note').trim().split(/\r?\n\s*\r?\n/).filter(Boolean);
    document.querySelector('.contact-note').replaceChildren(...paragraphs.map(text => node('p', '', text)));
    document.querySelector('.contact-email').textContent = content.contact.emailDisplay;
    document.querySelector('.profile-actions a[href="#contact"]').hidden = !content.contact.emailDisplay;
    const path = content.contact.wechatImage;
    for (const button of triggers) button.hidden = !path;
    if (wechat.open && !path) wechat.close();
    if (wechat.open && qr.getAttribute('src') !== path) showCode(path);
    const research = document.querySelector('.research-grid'); research.replaceChildren();
    for (const item of content.research) { const article = node('article', 'research-item'); article.append(node('h3', '', local(item, 'title')), node('p', '', local(item, 'description'))); research.append(article); }
    const datedRow = item => { const row = node('li'); const body = node('div'); body.append(node('span', '', local(item, 'title'))); if (local(item, 'context')) body.append(node('span', 'list-context', local(item, 'context'))); row.append(node('span', 'list-year', item.date), body); return row; };
    document.querySelector('.talks-list').replaceChildren(...content.talks.filter(item => item.isPublic).map(datedRow));
    const education = document.querySelector('.timeline'); education.replaceChildren();
    for (const item of content.education) {
      const row = node('article', 'timeline-row'); const body = node('div', 'timeline-content');
      body.append(node('h3', '', local(item, 'institution')));
      for (const [key, cls] of [['degree', 'degree'], ['department', '']]) if (local(item, key)) body.append(node('p', cls, local(item, key)));
      const detail = node('p', 'timeline-detail', local(item, 'detail'));
      if (local(item, 'advisor')) { if (detail.textContent) detail.append(document.createTextNode(/[:：]$/.test(detail.textContent.trim()) ? ' ' : ' · ')); const advisor = node(item.advisorUrl ? 'a' : 'span', '', local(item, 'advisor')); if (item.advisorUrl) { advisor.href = item.advisorUrl; advisor.target = '_blank'; advisor.rel = 'noopener noreferrer'; } detail.append(advisor); }
      if (detail.textContent) body.append(detail); row.append(node('p', 'timeline-date', item.date), body); education.append(row);
    }
    document.querySelector('#awards > .dated-list').replaceChildren(...content.awards.filter(item => !item.earlier).map(datedRow));
    document.querySelector('.earlier-awards .dated-list').replaceChildren(...content.awards.filter(item => item.earlier).map(datedRow));
    document.querySelector('.earlier-awards').hidden = !content.awards.some(item => item.earlier);
    document.dispatchEvent(new CustomEvent('homepage-settings', { detail: content }));
  }
  window.HomepageContent = { text, render };
  async function refresh() {
    const current = ++sequence;
    try { const next = await load(); if (current !== sequence) return; content = next; window.HomepageI18n?.apply(document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'); document.querySelector('.content-status').hidden = true; }
    catch { if (current !== sequence) return; const status = document.querySelector('.content-status'); status.hidden = false; status.textContent = document.documentElement.lang.startsWith('zh') ? '主页数据未加载，请刷新重试。' : 'Homepage data could not be loaded. Please reload.'; }
  }
  window.addEventListener('storage', event => { if (event.key === 'homepage-content-updated') refresh(); });
  window.addEventListener('pageshow', refresh); window.addEventListener('focus', refresh); refresh();
})();
