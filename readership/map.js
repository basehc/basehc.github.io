(async () => {
  // Natural Earth 1:110m land polygons, public domain. Snapshot contains only region aggregates.
  const snapshot = await (await import('./merge.js')).load(); const response = snapshot.response;
    const {regions,unassigned,start,end,recentStart} = snapshot;
  const { features } = await response.json();
  const project = ([lon,lat]) => [360 + 2 * lon * Math.cos(lat * Math.PI / 360), 174 - 2 * lat];
  const land = features.flatMap(f => f.geometry.coordinates)
    .filter(ring => ring.some(p => p[1] > -60))
    .map(ring => 'M' + ring.map(p => project(p).map(x => x.toFixed(1)).join(',')).join('L') + 'Z').join('');
  const open = document.createElement('button');
  open.type = 'button';
  open.id = 'vm-open';
  open.setAttribute('aria-haspopup','dialog');
  document.querySelector('.profile').append(open);
  const dialog = document.createElement('dialog');
  dialog.id = 'vm-dialog';
  dialog.setAttribute('aria-labelledby','vm-title');
  document.body.append(dialog);
  let period = 3;
  function display() {
    const zh = document.documentElement.lang.startsWith('zh');
    const t = (en,cn) => zh ? cn : en;
    const title = t('Global readership','全球访问');
    const date = end.replaceAll('-', '.');
    const region = new Intl.DisplayNames([zh ? 'zh-CN' : 'en'],{type:'region'});
    const list = field => regions.map(([code,x,y],i) => ({
      name:region.of(code),point:Number.isFinite(x)&&Number.isFinite(y)?project([x,y]):null,n:regions[i][field]
    })).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    const stats = (items,field) => {
      const total = items.reduce((sum,x)=>sum+x.n,unassigned[field-3]).toLocaleString('en-US');
      return t(total+' views · '+items.length+' regions',total+' 次浏览 · '+items.length+' 个国家和地区');
    };
    const label = x => x.name + ' · ' + x.n + t(' views',' 次浏览');
    function map(items,small) {
      const marks = items.map((x,i) => {
        const r = (small ? 3.1 : 2.7) + 10 * Math.sqrt(x.n/items[0].n);
      if (!x.point) return '';
              const [cx,cy] = x.point;
        return '<circle data-i="'+i+'" cx="'+cx+'" cy="'+cy+'" r="'+r+'"><title>'+label(x)+'</title></circle>';
      });
      return '<svg class="vm-map" viewBox="0 0 720 294" aria-hidden="true"><path class="vm-land" d="'+land+'"/><g class="vm-points">'+marks.join('')+'</g></svg>';
    }
    const whole = list(3);
    open.innerHTML = '<span class="vm-line vm-head">'+title+'<small class="vm-date">'+date+'</small></span>'+
      map(whole,true)+'<span class="vm-line vm-stat">'+stats(whole,3)+'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M2 6V2h4m4 0h4v4m0 4v4h-4m-4 0H2v-4"/></svg></span>';
    const items = list(period);
    const missing = unassigned[period-3];
    const hint = t('Page views by country or region.', '圆点大小表示各国家和地区的浏览量。') +
      (missing ? t(' Includes '+missing+' views with unknown location.', '总数含 '+missing+' 次地区未知的浏览。') : '') + (period===4 && snapshot.partialRecent ? t(' Recent total excludes unavailable historical daily detail.',' 近30天不含无法分日的历史数据。') : '') + (snapshot.source==='backup' ? t(' Last backup.',' 最近备份。') : snapshot.source==='history' ? t(' Historical snapshot.',' 历史快照。') : '');
    const range = (period===3 ? start : recentStart)+' – '+end;
    dialog.innerHTML = '<div class="vm-line"><h2 id="vm-title">'+title+'</h2><button id="vm-close" aria-label="'+t('Close','关闭')+'">×</button></div>'+
      '<div class="vm-date">'+'Anonymous aggregates · '+range+'</div>'+
      '<div class="vm-line vm-filters"><span>'+stats(items,period)+'</span><div><button data-period="3" aria-pressed="'+(period===3)+'">'+t('All time','累计')+'</button> <button data-period="4" aria-pressed="'+(period===4)+'">'+t('30 days','30 天')+'</button></div></div>'+
      map(items,false)+'<div class="vm-caption" aria-live="polite">'+hint+'</div><div id="vm-rank">'+
      items.map((x,i)=>'<button class="vm-row" data-i="'+i+'"><span>'+x.name+'</span><i style="--width:'+100*x.n/items[0].n+'%"></i><span>'+x.n.toLocaleString('en-US')+'</span></button>').join('')+'</div>';
    const caption = dialog.querySelector('.vm-caption');
    function highlight(i) {
      dialog.querySelectorAll('[data-i]').forEach(el => el.classList.toggle('vm-active',el.dataset.i===i));
      caption.textContent = i==null ? hint : label(items[i]);
    }
    dialog.querySelectorAll('[data-i]').forEach(el => {
      const show = () => highlight(el.dataset.i);
      el.onpointerenter = el.onfocus = el.onclick = show;
      el.onpointerleave = el.onblur = () => highlight(null);
    });
    dialog.querySelector('#vm-close').onclick = () => dialog.close();
    dialog.querySelectorAll('[data-period]').forEach(b => b.onclick = () => {
      period = Number(b.dataset.period);
      display();
      dialog.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    });
  }
  open.onclick = () => {dialog.showModal(); dialog.scrollTop=0;};
  dialog.onclick = e => {
    const b = dialog.getBoundingClientRect();
    if (e.target===dialog && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)) dialog.close();
  };
  display();
  document.addEventListener('homepage-language-change',display);
})().catch(() => { /* Keep the profile usable if the snapshot is unavailable. */ });
