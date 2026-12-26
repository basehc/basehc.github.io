// The page remains fully readable and navigable without JavaScript.
const navigation = [...document.querySelectorAll('.main-nav a')];
// The browser may jump to the anchor before the publication list has its final height.
const initialAnchor = location.hash;
if (['#talks', '#education', '#awards'].includes(initialAnchor)) {
  const ready = event => new Promise(resolve => document.addEventListener(event, resolve, {once: true}));
  Promise.all([ready('homepage-settings'), ready('publications-rendered')]).then(() => {
    requestAnimationFrame(() => {
      if (location.hash !== initialAnchor) return;
      const target = initialAnchor === '#talks' && document.querySelector('.talks-list:empty')
        ? '#education' : initialAnchor;
      document.querySelector(target).scrollIntoView({behavior: 'instant'});
    });
  });
}
let sectionMap = [
  ['research', '#research'],
  ['contact', '#contact'],
  ['publications', '#publications'],
  ['talks', '#talks'],
  ['education', '#talks'],
  ['awards', '#talks'],
  ['deadlines', '#deadlines'],
];

let updatePending = false;
function updateNavigation() {
  const header = document.querySelector('.site-header');
  const threshold = header.getBoundingClientRect().bottom + 110;
  let active = sectionMap[0][1];
  for (const [id, link] of sectionMap) {
    if (document.getElementById(id)?.getBoundingClientRect().top <= threshold) active = link;
  }
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8) active = sectionMap[sectionMap.length - 1][1];
  for (const link of navigation) {
    if (link.getAttribute('href') === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  updatePending = false;
}
function requestNavigationUpdate() {
  if (!updatePending) {
    updatePending = true;
    window.requestAnimationFrame(updateNavigation);
  }
}
window.addEventListener('scroll', requestNavigationUpdate, { passive: true });
window.addEventListener('resize', requestNavigationUpdate);

// English source text lives in the HTML; Chinese translations are kept here.
// Only leaf text and labelled attributes change, preserving links and icons.
const chineseMessages = {
  pageTitle: '尹衡闯 · 学术主页',
  description: '尹衡闯的研究方向、论文和学术经历。',
  skip: '跳转到正文',
  name: '尹衡闯',
  alternateName: 'Hengchuang Yin',
  navigationLabel: '主导航',
  languageLabel: '语言',
  researchNav: '研究方向',
  publicationsNav: '论文',
  notesNav: '研究笔记',
  backgroundNav: '学术经历',
  deadlinesNav: '投稿截止',
  deadlinesTitle: '投稿截止',
  deadlineAbstract: '摘要',
  deadlinePaper: '全文',
  deadlineArr: 'ARR',
  deadlineKddPending: '2027 年 2 月 · 待定',
  deadlineTba: '待定',
  deadlineNarNew: '数据库新稿',
  deadlineNarUpdate: '数据库更新',
  deadlineNarWindowWeb: 'Web Server · 获批后 2 个月',
  contact: '联系',
  profileLabel: '个人资料',
  portraitAlt: '尹衡闯的头像',
  position: '助理研究员',
  cas: '中国科学院',
  pku: '北京大学',
  location: '中国',
  email: '邮箱',
  wechat: '微信',
  wechatAlt: '微信二维码',
  wechatHint: '用微信扫一扫，添加我为好友。',
  wechatError: '二维码暂时无法加载，请通过邮箱联系。',
  close: '关闭',
  scholar: '谷歌学术',
  advisor: '朱怀球教授',
  researchTitle: '研究方向',
  researchIntro: '我做生物信息学研究，主要关注三个方向。',
  medicalTitle: '医学数据挖掘',
  medicalDescription: '结合临床指标与多组学数据，研究人体对高原低氧的适应。',
  genomicsTitle: '基因组与微生物组',
  genomicsDescription: '从测序数据中识别病毒序列，研究微生物群落与宿主的关系。',
  networkTitle: '复杂网络与药物发现',
  networkDescription: '用网络模型分析微生物、药物与疾病之间的关联。',
  publicationsTitle: '代表论文',
  researchGatePublications: '在 ResearchGate 查看全部已接收及已发表论文',
  educationTitle: '教育经历',
  phd: '综合科学（物理学）博士',
  cqb: '定量生物学中心',
  phdField: '生物信息学 · 导师：',
  xtu: '湘潭大学',
  bachelor: '物理学学士 · 韶峰班',
  physicsSchool: '物理与光电工程学院',
  bachelorField: '计算物理 · 课题组：',
  bachelorAdvisor: '钟建新教授',
  awardsTitle: '荣誉与奖励',
  graduateScholarship: '定量生物学研究生奖学金',
  posterAward: '定量生物学海报奖',
  presidentScholarship: '博士研究生校长奖学金',
  youthAward: '五四青年科学奖',
  challengeCup: '北京大学“挑战杯”',
  earlierAwards: '更早的奖励',
  outstandingGraduate: '湘潭市优秀毕业生',
  shaofengScholarship: '韶峰基金基础科学奖学金',
  nationalScholarship: '国家奖学金',
  physicsAward: '物理竞赛奖',
  talksTitle: '学术报告',
  backToTop: '返回顶部',
};

const translationTargets = [];
for (const attribute of ['text', 'aria-label', 'alt', 'content']) {
  const selector = attribute === 'text' ? 'data-i18n' : `data-i18n-${attribute}`;
  for (const element of document.querySelectorAll(`[${selector}]`)) {
    translationTargets.push({
      element,
      attribute,
      key: element.getAttribute(selector),
      english: attribute === 'text' ? element.textContent : element.getAttribute(attribute),
    });
  }
}

const languageSwitch = document.querySelector('.language-switch');
const languageButtons = [...languageSwitch.querySelectorAll('button')];

function applyLanguage(language) {
  if (language !== 'en' && language !== 'zh') return;
  for (const { element, attribute, key, english } of translationTargets) {
    const fallback = language === 'zh' ? (chineseMessages[key] ?? english) : english;
    const text = window.HomepageContent?.text(key, language, fallback) ?? fallback;
    if (attribute === 'text') element.textContent = text;
    else element.setAttribute(attribute, text);
  }
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.querySelector('.notes-link').href = language === 'zh' ? 'notes/?lang=zh' : 'notes/';
  document.querySelector('.chinese-name').lang = language === 'zh' ? 'en' : 'zh-CN';
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
  window.HomepageContent?.render(language);
  document.dispatchEvent(new CustomEvent('homepage-language-change', { detail: { language } }));
  requestNavigationUpdate();
}

// Each new page load opens in English; the toggle applies to this visit.
window.HomepageI18n = { apply: applyLanguage };
applyLanguage(new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en');
for (const button of languageButtons) {
  button.addEventListener('click', () => applyLanguage(button.dataset.language));
}
languageSwitch.hidden = false;
updateNavigation();

// Static dates remain usable when the conference feed is unavailable.
let conferenceRows = [...document.querySelectorAll('[data-conference]')].map(row => ({
  row,
  dates: row.querySelector('.deadline-dates'),
  source: row.querySelector('a').href,
  current: null,
  live: null,
}));
const defaults = new Map(conferenceRows.map(({ row }) => [row.dataset.conference, {...row.dataset}]));
let editions = new Map();
const deadlineLabels = {
  abstract: ['Abstract', '摘要'],
  paper: ['Full paper', '全文'],
  arr: ['ARR', 'ARR'],
  commitment: ['Commitment', '提交会议'],
  closed: ['Closed', '已截止'],
};

function sortDeadlineRows(now = Date.now()) {
  const list = document.querySelector('#deadlines .deadline-list');
  if (!list) return;
  const rows = [...list.children];
  const beijingYear = new Date(now + 8 * 60 * 60 * 1000).getUTCFullYear();
  const ranked = rows.map(row => {
    const times = [...row.querySelectorAll('.deadline-dates:not([hidden]) time')].map(time => {
      const date = time.dateTime;
      if (!/^\d{2}-\d{2}$/.test(date)) return Date.parse(date);
      // Keep the journal's annual dates in order without assigning a submission hour.
      const thisYear = Date.parse(beijingYear + '-' + date + 'T23:59:59.999+08:00');
      return thisYear >= now ? thisYear : Date.parse((beijingYear + 1) + '-' + date + 'T23:59:59.999+08:00');
    }).filter(Number.isFinite);
    const upcoming = times.filter(time => time >= now);
    if (upcoming.length) return { row, group: 0, date: Math.min(...upcoming) };
    if (times.length) return { row, group: 2, date: -Math.max(...times) };
    return { row, group: 1, date: 0 };
  });
  ranked.sort((a, b) => a.group - b.group || a.date - b.date);
  for (const [index, { row }] of ranked.entries()) {
    if (list.children[index] !== row) list.insertBefore(row, list.children[index]);
  }
}

function feedTimezone(value) {
  if (/^(?:AoE|UTC-12(?::00)?)$/i.test(value)) return { offset: '-12:00', label: 'AoE' };
  const match = /^UTC([+-])(\d{1,2})(?::([0-5]\d))?$/.exec(value);
  if (!match || Number(match[2]) > 14) return null;
  const offset = match[1] + match[2].padStart(2, '0') + ':' + (match[3] ?? '00');
  return { offset, label: 'UTC' + offset };
}

function feedDate(value, zone) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) return null;
  const iso = value.replace(' ', 'T') + zone.offset;
  const timestamp = Date.parse(iso);
  return Number.isFinite(timestamp) ? { iso, timestamp, date: value.slice(0, 10), time: value.slice(11, 16) } : null;
}

function officialConferenceUrl(value, host) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password &&
        (url.hostname === host || url.hostname.endsWith('.' + host))) return url.href;
  } catch { /* Skip invalid URLs. */ }
  return null;
}

function conferenceSchedule(entry, editions, now) {
  const { edition, nextRound, officialHost } = entry.row.dataset;
  const firstYear = Number(edition);
  const papers = (Array.isArray(editions) ? editions : []).flatMap(item => {
    if (!Number.isInteger(item?.year) || item.year < firstYear || !Array.isArray(item.timeline)) return [];
    const zone = feedTimezone(item.timezone);
    const official = officialConferenceUrl(item.link, officialHost);
    if (!zone || !official) return [];
    return item.timeline.flatMap(point => {
      if (!point || /estimat|tentative|workshop|tutorial|special track|applied data science|datasets and benchmarks|ai for sciences/i.test(point.comment ?? '')) return [];
      const paper = feedDate(point.deadline, zone);
      if (!paper || (item.year === firstYear && nextRound && paper.date < nextRound)) return [];
      const role = /commitment/i.test(point.comment) ? 'commitment' : /\bARR\b/.test(point.comment) ? 'arr' : 'paper';
      const sameCall = item.year === firstYear && entry.dates.querySelector('time') && role !== 'commitment';
      const url = sameCall ? entry.source : official;
      return [{ year: item.year, paper, abstract: feedDate(point.abstract_deadline, zone), role, url, zone }];
    });
  });

  const latestYear = Math.max(...papers.map(item => item.year));
  const latest = papers.filter(item => item.year === latestYear).sort((a, b) => a.paper.timestamp - b.paper.timestamp);
  const regular = latest.filter(item => item.role !== 'commitment');
  const selected = regular.find(item => item.paper.timestamp >= now) ?? regular.at(-1);
  const commitment = latest.find(item => item.role === 'commitment' &&
    (!selected || item.paper.timestamp >= selected.paper.timestamp));
  const dates = [];
  if (selected) {
    if (selected.abstract) dates.push({ ...selected.abstract, role: 'abstract', url: selected.url, zone: selected.zone });
    dates.push({ ...selected.paper, role: selected.role, url: selected.url, zone: selected.zone });
  }
  if (commitment) dates.push({ ...commitment.paper, role: 'commitment', url: commitment.url, zone: commitment.zone });
  return dates.length ? { year: latestYear, dates } : null;
}

function renderConferenceDates() {
  const language = document.documentElement.lang === 'zh-CN' ? 1 : 0;
  const now = Date.now();
  for (const entry of conferenceRows) {
    if (!entry.current) continue;
    if (!entry.live) {
      entry.live = document.createElement('div');
      entry.live.className = 'deadline-dates';
      entry.dates.after(entry.live);
      entry.dates.hidden = true;
    }
    const dates = entry.current.dates.map(({ iso, date, time, role, url, zone }) => {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const display = document.createElement('time');
      display.dateTime = iso;
      display.title = time + ' ' + zone.label;
      display.textContent = date;
      link.append(deadlineLabels[role][language] + ' ', display);
      return link;
    });
    const note = document.createElement('span');
    note.className = 'deadline-zone';
    const zones = new Set(entry.current.dates.map(date => date.zone.label));
    note.textContent = [...zones].join(' / ');
    if (entry.current.dates.every(date => date.timestamp < now)) {
      note.textContent += ' · ' + deadlineLabels.closed[language];
    }
    entry.live.replaceChildren(...dates, note);
  }
}

function applySchedules() {
  const now = Date.now();
  for (const entry of conferenceRows) {
    const schedule = conferenceSchedule(entry, editions.get(entry.row.dataset.conference), now);
    if (schedule && (!entry.current || schedule.year >= entry.current.year)) entry.current = schedule;
  }
  renderConferenceDates();
  sortDeadlineRows(now);
}

function buildDeadlines(items) {
  const list = document.querySelector('#deadlines .deadline-list');
  const rows = new Map();
  const zh = document.documentElement.lang.startsWith('zh');
  conferenceRows = [];
  for (const item of items) {
    let row = rows.get(item.name);
    if (!row) {
      row = document.createElement('li');
      row.className = 'deadline-row';
      row.innerHTML = '<div><strong></strong></div><div class="deadline-dates"></div>';
      row.querySelector('strong').textContent = item.name;
      rows.set(item.name, row);
    }
    const dates = row.querySelector('.deadline-dates');
    const zone = feedTimezone(item.zone);
    function addDate(value, label) {
      const link = document.createElement('a');
      link.href = item.linkUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = label || (value ? '' : zh ? '待定' : 'TBD');
      if (value) {
        const time = document.createElement('time');
        time.textContent = value;
        time.dateTime = value.length === 5 ? value : value + 'T23:59:00' + (zone?.offset || '+08:00');
        if (zone) time.title = '23:59 ' + zone.label;
        if (label) link.append(' ');
        link.append(time);
      }
      dates.append(link);
    }
    if (item.abstract) addDate(item.abstract, zh ? '摘要' : 'Abstract');
    addDate(item.date, (zh ? item.labelZh : item.labelEn) || item.labelEn || item.labelZh);
    if (zone && (item.date || item.abstract)) {
      const note = document.createElement('span');
      note.className = 'deadline-zone';
      note.textContent = zone.label;
      if (item.date.length === 10 && Date.parse(item.date + 'T23:59:00' + zone.offset) < Date.now()) {
        note.textContent += zh ? ' · 已截止' : ' · Closed';
      }
      dates.append(note);
    }
    if (defaults.has(item.feed)) {
      Object.assign(row.dataset, defaults.get(item.feed));
      conferenceRows.push({row, dates, source: item.linkUrl, current: null, live: null});
    }
  }
  list.replaceChildren(...rows.values());
  applySchedules();
}

document.addEventListener('homepage-settings', ({ detail }) => {
  const groups = detail.layout.map(item => item.section);
  const order = groups.flatMap(key => key === 'talks' ? ['talks', 'education', 'awards'] : [key]);
  if (sectionMap.map(([id]) => id).join() !== order.join()) {
    const main = document.querySelector('#main-content');
    const nav = document.querySelector('.main-nav');
    for (const key of groups) nav.append(nav.querySelector('a[href="#' + key + '"]'));
    nav.querySelector('a[href="#publications"]').after(nav.querySelector('.notes-link'));
    for (const key of order) main.append(document.getElementById(key));
    sectionMap = order.map(id => [id, ['education','awards'].includes(id) ? '#talks' : '#' + id]);
  }
  buildDeadlines(detail.deadlines);
  requestNavigationUpdate();
});

async function refreshConferenceDates() {
  sortDeadlineRows();
  try {
    const response = await fetch('https://ccfddl.com/conference/initial.json', {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return;
    const { conferences } = await response.json();
    if (!Array.isArray(conferences)) return;
    editions = new Map(conferences.filter(Boolean).map(conference => [conference.title, conference.confs]));
    applySchedules();
  } catch { /* Keep the last usable dates. */ }
}

if (conferenceRows.length) {
  document.addEventListener('homepage-language-change', renderConferenceDates);
  refreshConferenceDates();
  window.setInterval(() => {
    if (!document.hidden) refreshConferenceDates();
  }, 60 * 60 * 1000);
}
