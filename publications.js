(() => {
  'use strict';
  async function load() {
    const response = await fetch('publications.json', {cache:'no-store'});
    if (!response.ok) throw new Error('Content unavailable');
    const data = await response.json();
    data.publications = data.publications.filter(p => p.isPublic === true);
    return data;
  }
  const groupForRole = role => role === 'unspecified' ? 'unspecified' : role === 'coauthor' ? 'collaborator' : 'lead';
  const list = document.querySelector('.publication-list');
  if (!list) return;
  let catalog = null;
  let refreshSequence = 0;
  const status = document.querySelector('#publications .catalog-status');
  const labels = {
    zh: { paper: '论文', na: '不适用', jcr: 'JCR', empty: '暂无公开论文。', error: '未能加载论文列表，请刷新页面。' },
    en: { paper: 'Paper', na: 'N/A', jcr: 'JCR', empty: 'No public papers yet.', error: 'Could not load publications. Please refresh the page.' },
  };
  const groupTitles = { zh: { lead: '第一作者 / 通讯作者', collaborator: '合作作者', unspecified: '作者身份待确认' }, en: { lead: 'First / corresponding author', collaborator: 'Coauthored publications', unspecified: 'Authorship to confirm' } };
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  const icon = name => window.HomepageIcons.create(name);
  // Credit follows the asset, so replacing a figure cannot keep the old licence.
  const figurePanels = new Map([
    ['figures/ssra-mda-framework.webp', 'A'],
    ['figures/elife-112072-fig1-cc-by-4.0.jpg', 'A–B'],
    ['figures/jtm-1481-fig1-cc-by-nc-nd-4.0.webp', 'A'],
  ]);
  function figureCredit(item, lang) {
    if (item.image === 'figures/ssra-mda-framework.webp') {
      const credit = node('div', 'figure-credit');
      const link = node('a', '', lang === 'zh' ? '图 A · GitHub' : 'Panel A · GitHub');
      link.href = 'https://github.com/kelio-byte/SSRA-MDA#framework';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      credit.append(link);
      return credit;
    }
    const match = item.image.match(/-fig(\d+)-cc-(by(?:-nc-nd)?)-4\.0\.(?:png|jpg|webp)$/i);
    if (!match) return null;
    const [, number, license] = match;
    const credit = node('div', 'figure-credit');
    const source = node(item.paperUrl ? 'a' : 'span', '', (lang === 'zh' ? '图 ' : 'Fig. ') + number + (figurePanels.get(item.image) || ''));
    if (item.paperUrl) source.href = item.paperUrl;
    const terms = node('a', '', `CC ${license.toUpperCase()} 4.0`);
    terms.href = `https://creativecommons.org/licenses/${license.toLowerCase()}/4.0/`;
    credit.append(source, ' · ', terms);
    for (const link of credit.querySelectorAll('a')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    return credit;
  }
  function appendAuthors(line, item, authors) {
    const ownNames = ['Hengchuang Yin', '尹衡闯'];
    const names = raw => raw.split(/[,，;；\n]+/).map(name => name.trim()).filter(Boolean);
    const first = new Set(names(item.firstAuthors));
    const corresponding = new Set(names(item.correspondingAuthors));
    if (['first', 'co-first', 'first-corresponding'].includes(item.authorRole)) ownNames.forEach(name => first.add(name));
    if (['corresponding', 'co-corresponding', 'first-corresponding'].includes(item.authorRole)) ownNames.forEach(name => corresponding.add(name));
    const markedNames = new Set([...ownNames, ...first, ...corresponding]);
    for (const part of authors.split(/([,，;；·\n]+)/)) {
      const name = part.trim();
      if (!markedNames.has(name)) { line.append(document.createTextNode(part)); continue; }
      const author = node(ownNames.includes(name) ? 'strong' : 'span', '', name);
      const marks = `${first.has(name) ? '#' : ''}${corresponding.has(name) ? '*' : ''}`;
      if (marks) { const mark = node('sup', 'author-mark', marks); mark.title = [first.has(name) ? '#: first author' : '', corresponding.has(name) ? '*: corresponding author' : ''].filter(Boolean).join('; '); author.append(mark); }
      line.append(document.createTextNode(part.slice(0, part.indexOf(name))), author, document.createTextNode(part.slice(part.indexOf(name) + name.length)));
    }
  }
  function render() {
    const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
    const t = labels[lang];
    if (!catalog) { if (!status.hidden) status.textContent = t.error; return; }
    const localized = (item, key) => item[`${key}${lang === 'zh' ? 'Zh' : 'En'}`] || item[`${key}${lang === 'zh' ? 'En' : 'Zh'}`];
    const fragment = document.createDocumentFragment();
    if (catalog.publications.length) {
      const legend = node('p', 'publication-author-legend');
      legend.append(node('sup', 'author-mark', '#'), document.createTextNode(lang === 'zh' ? ' 第一作者　' : ' First author · '), node('sup', 'author-mark', '*'), document.createTextNode(lang === 'zh' ? ' 通讯作者' : ' Corresponding author'));
      fragment.append(legend);
    }
    for (const groupKey of ['lead', 'collaborator', 'unspecified']) {
      const items = catalog.publications.filter(item => groupForRole(item.authorRole) === groupKey);
      if (!items.length) continue;
      const group = node('section', 'publication-group');
      group.dataset.authorGroup = groupKey;
      const heading = node('h3', 'publication-group-title', groupTitles[lang][groupKey]);
      heading.id = `publications-${groupKey}-title`;
      group.setAttribute('aria-labelledby', heading.id);
      group.append(heading);
      const groupList = node('div', 'publication-group-list');
      for (const item of items) {
      const article = node('article', 'publication');
      const visual = node('div', 'publication-visual');
      const imageBox = node('div', 'publication-art publication-image-wrap');
      if (item.image) {
        const image = node('img', 'publication-image');
        image.src = item.image; image.alt = localized(item, 'title'); image.loading = 'lazy';
        const fullImage = node('a'); fullImage.href = item.image; fullImage.target = '_blank'; fullImage.rel = 'noopener noreferrer';
        if (figurePanels.has(item.image)) {
          fullImage.className = 'figure-detail';
          fullImage.dataset.panels = figurePanels.get(item.image);
          fullImage.title = lang === 'zh' ? '点击查看完整配图' : 'Open full figure';
        }
        fullImage.setAttribute('aria-label', `${lang === 'zh' ? '查看完整配图' : 'Open full figure'}: ${localized(item, 'title')}`);
        fullImage.append(image); imageBox.append(fullImage);
        const credit = figureCredit(item, lang);
        if (credit) imageBox.append(credit);
      } else {
        imageBox.classList.add('publication-figure-empty');
      }
      imageBox.append(node('span', 'publication-flag', item.type === 'journal' ? 'Article' : 'Conference'));
      visual.append(imageBox); article.append(visual);
      const body = node('div', 'publication-body');
      const title = node('h4', 'publication-title');
      if (item.paperUrl) {
        const link = node('a', '', localized(item, 'title'));
        link.href = item.paperUrl; link.target = '_blank'; link.rel = 'noopener noreferrer';
        title.append(link);
      } else title.textContent = localized(item, 'title');
      body.append(title);
      const authors = localized(item, 'authors');
      if (authors) {
        const authorLine = node('p', 'publication-authors');
        appendAuthors(authorLine, item, authors);
        body.append(authorLine);
      }
      const venue = localized(item, 'venue');
      if (venue || item.year) body.append(node('p', 'publication-venue', [venue, item.year].filter(Boolean).join(', ')));
      const summary = localized(item, 'summary');
      if (summary) body.append(node('p', 'publication-summary', summary));
      const metrics = node('p', 'publication-metrics');
      const value = raw => raw === 'N/A' ? t.na : raw;
      const impact = node('span'); impact.append(icon('impact'), document.createTextNode(`IF: ${value(item.impactFactor)}`));
      const jcr = node('span'); jcr.append(icon('quartile'), document.createTextNode(`${t.jcr}: ${value(item.jcr)}`));
      if (item.impactFactor) metrics.append(impact);
      if (item.jcr) metrics.append(jcr);
      if (item.paperUrl) {
        const link = node('a', 'resource-link', t.paper); link.append(icon('external'));
        link.href = item.paperUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; metrics.append(link);
      }
      if (metrics.childElementCount) body.append(metrics);
      article.append(body); groupList.append(article);
      }
      group.append(groupList); fragment.append(group);
    }
    if (!catalog.publications.length) fragment.append(node('p', 'publication-empty', t.empty));
    list.replaceChildren(fragment);
    document.dispatchEvent(new Event('publications-rendered'));
    if (typeof requestNavigationUpdate === 'function') requestNavigationUpdate();
  }
  async function refresh() {
    const sequence = ++refreshSequence;
    try { const data = await load(); if (sequence !== refreshSequence) return; catalog = data; status.hidden = true; render(); }
    catch { if (sequence !== refreshSequence) return; status.textContent = labels[document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'].error; status.hidden = false; }
  }
  document.addEventListener('homepage-language-change', render);
  window.addEventListener('storage', event => { if (event.key === 'homepage-publications-updated') refresh(); });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  refresh();
})();
