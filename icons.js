(() => {
  'use strict';
  const paths = {
    external: ['M7 17 17 7', 'M7 7h10v10'],
    down: ['M12 5v14', 'm7 14 5 5 5-5'],
    impact: ['M4 4v16h16', 'm7 14 4-4 4 2 5-6'],
    quartile: ['M4 20h16', 'M7 16v-4', 'M12 16V8', 'M17 16V4'],
    journal: ['M6 3h9l4 4v14H6Z', 'M14 3v5h5', 'M9 12h7', 'M9 16h5'],
    conference: ['M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0Z', 'M6 10v1a6 6 0 0 0 12 0v-1', 'M12 17v4', 'M9 21h6'],
  };
  function create(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    for (const d of paths[name] || []) { const path = document.createElementNS(svg.namespaceURI, 'path'); path.setAttribute('d', d); svg.append(path); }
    return svg;
  }
  window.HomepageIcons = { create };
  for (const container of document.querySelectorAll('[data-icon]')) container.replaceChildren(create(container.dataset.icon));
})();
