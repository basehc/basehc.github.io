'use strict';
const $ = selector => document.querySelector(selector);
const escapeHtml = window.markdownit().utils.escapeHtml;
const md = window.markdownit({html:false,breaks:true});
md.disable('image');
function math(tex, display) {
  try {
    return katex.renderToString(tex,{displayMode:display,throwOnError:true,trust:false,maxSize:30,maxExpand:600});
  } catch {
    return '<span class="math-error">请检查公式　'+escapeHtml(tex)+'</span>';
  }
}
md.inline.ruler.before('escape','formula',(state,silent)=>{
  const pos=state.pos,src=state.src;
  if(src[pos]!=='$') return false;
  const delim=src[pos+1]==='$'?'$$':'$';
  const begin=pos+delim.length;
  let end=src.indexOf(delim,begin);
  while(end>0 && src[end-1]==='\\') end=src.indexOf(delim,end+delim.length);
  if(end<=begin) return false;
  if(!silent){
    const token=state.push('formula','',0);
    token.content=src.slice(begin,end);
    token.blockMath=delim.length===2;
  }
  state.pos=end+delim.length;
  return true;
});
md.renderer.rules.formula=(tokens,i)=>{
  const {content,blockMath}=tokens[i];
  return blockMath?'<span class="formula" style="display:block">'+math(content,true)+'</span>':'<span class="inline-formula">'+math(content,false)+'</span>';
};
md.block.ruler.before('fence','equation',(state,start,end,silent)=>{
  const lines=state.getLines(start,start+1,0,false).trim();
  if(!lines.startsWith('$$')) return false;
  let stop=start;
  if(lines.length<4 || !lines.endsWith('$$')){
    for(stop=start+1;stop<end;stop++) if(state.getLines(stop,stop+1,0,false).trim().endsWith('$$')) break;
    if(stop>=end) return false;
  }
  if(silent) return true;
  const token=state.push('equation','',0);
  token.content=state.getLines(start,stop+1,0,false).trim().slice(2,-2);
  state.line=stop+1;
  return true;
},{alt:['paragraph']});
md.renderer.rules.equation=(tokens,i)=>'<div tabindex="0" class="formula">'+math(tokens[i].content,true)+'</div>';
drawTerrain($('#terrain'));
function experiment(box){
  const scores=[.8,.6,.1];
  box.innerHTML='<label class="exper-head">温度 τ = <output></output><input type="range" min="0.05" max="2" step="0.05" value="0.25" aria-label="温度参数"></label>'+
    scores.map(s=>'<div class="bar"><span>得分 '+s+'</span><i></i><span></span></div>').join('');
  const slider=box.querySelector('input');
  function change(){
    const t=Number(slider.value);
    box.querySelector('output').textContent=t.toFixed(2);
    const v=scores.map(s=>Math.exp(s/t));
    const sum=v.reduce((a,b)=>a+b);
    box.querySelectorAll('.bar').forEach((bar,i)=>{
      const pct=100*v[i]/sum;
      bar.querySelector('i').style.width=pct+'%';
      bar.lastElementChild.textContent=pct<.05?'<0.1%':pct.toFixed(1)+'%';
    });
  }
  slider.oninput=change;
  change();
}

const zh=new URLSearchParams(location.search).get('lang')==='zh';
const tr=(cn,en)=>zh?cn:en;
const heading=tr('研究笔记','Research Notes');
const topics={'全部':'All','公式推导':'Derivations','研究随笔':'Reflections','阅读札记':'Reading'};
const topic=name=>zh?name:topics[name];
document.documentElement.lang=zh?'zh-CN':'en';
for(const link of document.querySelectorAll('.home-link,.name')){
  link.href=zh?'../?lang=zh':'../';
  if(link.classList.contains('home-link'))link.textContent=tr('学术主页','Homepage');
}
$('#language').textContent=tr('English','中文');
$('#index-link').textContent=tr('文章索引','All notes');
$('.eyebrow').textContent=tr('Research Notes','Hengchuang Yin');
$('.hero h1').textContent=heading;
$('.hero p').textContent=tr('记录生物信息学研究中的公式推导、阅读与思考。','Derivations, reading notes and reflections on bioinformatics.');
$('#query').placeholder=tr('搜索笔记','Search notes');
$('#query').setAttribute('aria-label',$('#query').placeholder);
$('#tabs').setAttribute('aria-label',tr('按主题筛选','Topics'));

function renderBody(target,text){
  target.innerHTML=text.split(/^\{\{experiment\}\}\s*$/m).map(chunk=>md.render(chunk))
    .join('<div class="experiment"></div>');
  target.querySelectorAll('.experiment').forEach(experiment);
}
let current='全部',posts=[];
for(const key of Object.keys(topics)){
  const btn=document.createElement('button');
  btn.textContent=topic(key);
  btn.dataset.topic=key;
  btn.onclick=()=>{current=key;list();};
  $('#tabs').append(btn);
}
function list(){
  for(const b of $('#tabs').children)b.setAttribute('aria-pressed',String(current===b.dataset.topic));
  $('.filters').hidden=!posts.length;
  const q=$('#query').value.trim().toLowerCase();
  const matches=posts.filter(e=>(current==='全部'||current===e.category)&&
    [e.title,e.category,topic(e.category),e.text,e.intro].join(' ').toLowerCase().includes(q));
  $('#results').innerHTML=matches.map(e=>
    '<a class="entry" href="#post/'+encodeURIComponent(e.id)+'"><div class="by"><time>'+escapeHtml(e.date.replaceAll('-','.'))+
    '</time><span class="category">'+escapeHtml(topic(e.category))+'</span>'+(e.example?'<small>'+tr('本地示例','Local example')+'</small>':'')+
    '</div><div><h2>'+escapeHtml(e.title)+'</h2>'+(e.intro?'<p>'+escapeHtml(e.intro)+'</p>':'')+'</div>'+thumbnail(e.art)+'</a>').join('');
  if(!posts.length){
    $('#results').innerHTML='<div class="empty">'+tr('暂时还没有公开笔记。','No notes have been published yet.')+' <a class="text-link" href="'+(zh?'../?lang=zh':'../')+'#publications">'+tr('查看代表论文','Browse publications')+' →</a>'+'</div>';
  }else if(!matches.length){
    $('#results').innerHTML='<div class="empty">'+tr('没有匹配的笔记。','No matching notes.')+' <button class="text-link">'+tr('重置筛选','Clear filters')+'</button></div>';
    $('#results button').onclick=()=>{current='全部';$('#query').value='';list();};
  }
}
$('#query').oninput=list;

function read(e,privateView=false){
  const back=privateView?'<a href="#drafts">← 管理笔记</a>':'<a href="#index">← '+tr('文章索引','All notes')+'</a>';
  const edit=window.noteEditor?.editLink(e)||'';
  const next=posts[(posts.indexOf(e)+1)%posts.length];
  const onward=privateView||posts.length<2?'':'<a href="#post/'+encodeURIComponent(next.id)+'">'+tr('下一篇 · ','Next · ')+escapeHtml(next.title)+' →</a>';
  $('#reading').innerHTML='<div class="read-nav">'+back+edit+'</div><div class="tags"><span class="category">'+
    escapeHtml(topic(e.category))+'</span><time>'+escapeHtml(e.date.replaceAll('-','.'))+'</time>'+
    (e.example?tr('本地示例','Local example'):privateView?(e.isPublic?'公开':'草稿'):'')+'</div><h1>'+
    escapeHtml(e.title)+'</h1><article class="prose"></article><div class="read-nav end">'+back+onward+'</div>';
  renderBody($('#reading article'),e.text);
  document.title=e.title+' · '+heading;
}

let request=0,activeHash='';
async function route(){
  const editor=window.noteEditor;
  if(editor&&!editor.allowLeave()){
    history.replaceState(null,'',activeHash);return;
  }
  const ticket=++request;
  activeHash=location.hash;
  $('#language').href=(zh?'?lang=en':'?lang=zh')+activeHash;
  const [view,id]=activeHash.slice(1).split('/');
  document.title=heading+' · Hengchuang Yin';
  $('#error').hidden=true;
  const managing=editor&&['draft','drafts','write'].includes(view);
  for(const link of document.querySelectorAll('nav a')){
    if(link.getAttribute('href')===(managing?(view==='write'?'#write':'#drafts'):'#index'))link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  try{
    const response=await fetch(managing?editor.source:'posts.json',{cache:'no-store'});
    if(!response.ok)throw new Error();
    const data=await response.json();
    if(ticket!==request)return;
    let section='home';
    if(managing){
      section=editor.open(view,id,data);
    }else{
      posts=data.length?data:(editor?.samples||[]);
      const item=view==='post'&&posts.find(e=>e.id===id);
      if(item){section='reading';read(item);}
      else list();
    }
    document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==section);
    window.scrollTo(0,0);
  }catch{
    if(ticket!==request)return;
    $('#error').hidden=false;
    $('#error').textContent=tr('笔记加载失败，请刷新重试。','Unable to load notes. Please refresh.');
  }
}
window.addEventListener('hashchange',route);
window.addEventListener('DOMContentLoaded',route);
