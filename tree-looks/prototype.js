(() => {
'use strict';

// One directed catalog supports every rendering. Only the visible camera,
// selection, and the single return point for each map change while browsing.
const cover=n=>'art/'+n.id+'.webp';
const jacket=n=>"--jacket:url('"+cover(n)+"');";
const matte=n=>`<span class="art-mat" style="${jacket(n)}">${print(n)}</span>`;
function print(n,extra='') {
  return `<img class="print ${extra}" draggable="false" alt="" src="${cover(n)}">`;
}

const {nodes,edges}=catalog;
const byId=new Map(nodes.map((n,i)=>[n.id,Object.assign(n,{index:i,up:[],down:[]})]));
const item=id=>byId.get(id);
const shelves={music:'Music',games:'Games',books:'Books',movies:'Film',tv:'TV'};
const order=Object.keys(shelves);
const timeOrder=(a,b)=>Number(a.year)-Number(b.year)||a.title.localeCompare(b.title,'en');
const allTitles=[...nodes].sort((a,b)=>a.title.localeCompare(b.title,'en')||timeOrder(a,b));
const namedTwice=new Set(nodes.filter(n=>nodes.some(m=>m!==n && m.title===n.title)).map(n=>n.title));
for(const edge of edges){
  item(edge.from).down.push(item(edge.to));
  item(edge.to).up.push(item(edge.from));
}
nodes.forEach(n=>{n.up.sort(timeOrder);n.down.sort(timeOrder)});
const byYear=nodes.slice().sort(timeOrder);
const edgeBetween=(a,b)=>a&&b&&edges.find(e=>e.from===a.id&&e.to===b.id||e.from===b.id&&e.to===a.id);
const $=(s,el=document)=>el.querySelector(s);
const $$=(s,el=document)=>[...el.querySelectorAll(s)];
const body=document.body, world=$('#world'), plot=$('#plot'), layer=$('#layer'), shell=$('#shell'), device=$('#device');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clamp=(min,x,max)=>Math.min(max,Math.max(min,x));
const fixed=x=>Math.round(x*100)/100;
const px=x=>fixed(x)+'px';
const radians=d=>d*Math.PI/180;
const icons={
 shelf:'<path d="M3 4h4v16H3zM10 4h3v16h-3zM16 5l3-1 3 15-3 1z"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M8.8 9a3.2 3.2 0 1 1 5.2 2.6c-1.6 1-2 1.1-2 2.6M12 17h.01"/>',
 expand:'<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/>',
 external:'<path d="M14 4h6v6M20 4l-9 9M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"/>',
 lineage:'<path d="M7 6h2a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7m5-6h5"/><circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="2"/>',
 orbit:'<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="11" ry="6" transform="rotate(-42 12 12)"/><circle cx="5" cy="6" r="1" fill="currentColor"/><circle cx="19" cy="18" r="1" fill="currentColor"/>',
 switch:'<path d="M3 6h7l5 6h6M3 18h7l3-3M15 9l3-3h3M3 12h6"/><circle cx="4" cy="6" r="1"/><circle cx="20" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4m0-14.2l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
 moon:'<path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10.5 18.5h3"/>',
 desktop:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v3M8 21h8"/>',
 tree:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M12 8v3M5 15v-2q0-2 2-2h10q2 0 2 2v2"/>',
 web:'<path d="m6 9 5-4 7 4-2 8-8 1-2-9 10 8m-8 1L18 9M11 5l5 12"/><g fill="currentColor" stroke-width="1"><circle cx="6" cy="9" r="2.5"/><circle cx="11" cy="5" r="2.5"/><circle cx="18" cy="9" r="2.5"/><circle cx="16" cy="17" r="2.5"/><circle cx="8" cy="18" r="2.5"/></g>',
 search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
 fit:'<path d="M9 4H6a2 2 0 0 0-2 2v3m11-5h3a2 2 0 0 1 2 2v3M4 15v3a2 2 0 0 0 2 2h3m6 0h3a2 2 0 0 0 2-2v-3"/><circle cx="12" cy="12" r="2.5"/>',
 focus:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 left:'<path d="m14.5 6-6 6 6 6"/>',
 right:'<path d="m9.5 6 6 6-6 6"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 up:'<path d="M12 20V4M6 10l6-6 6 6"/>',
 down:'<path d="M12 4v16m-6-6 6 6 6-6"/>',
 caret:'<path d="m6 9.5 6 6 6-6"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',close:'<path d="M6 6l12 12M6 18 18 6"/>',
 more:'<path d="M5 12h.3m6.6 0h.3m6.6 0h.3" stroke-width="3.5"/>',
 music:'<path d="M9 18V6l11-3v12M9 10l11-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
 games:'<path d="M7 6h10q3 0 4 5l1 5q.5 4-3 3l-4-4H9l-4 4q-3.5 1-3-3l1-5q1-5 4-5Z"/><path d="M6 11h4m-2-2v4m8-3h.2m2 2h.2"/>',
 books:'<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
 movies:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4M7 12h10"/>',
 tv:'<rect x="2" y="6" width="20" height="14" rx="3"/><path d="m8 2 4 4 4-4"/>',
 signal:'<path d="M3 20v-2m5 2v-7m5 7V9m5 11V5" stroke-width="3.5"/>',
 wifi:'<path d="M2 8q10-8 20 0M5 12q7-6 14 0m-11 4q4-4 8 0m-4 3h.1"/>',
 battery:'<rect x="1" y="7" width="19" height="11" rx="3" stroke-width="1.1"/><rect x="3" y="9" width="15" height="7" rx="1.3" fill="currentColor" stroke="none"/><path d="M22.5 11v3" stroke-width="1.5"/>'
};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${icons[k]||''}</svg>`;
$$('i[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

const lookNames=['','Paper Trail','Orbit','Signal Lines','Media Shelf'];
const slugs=['','paper-trail','orbit','signal-lines','media-shelf'];
const params=new URLSearchParams(location.search);
const rawLook=params.get('look')||params.get('view');
const initialId=params.get('title');
const start=item(initialId)||nodes.find(n=>n.id.split('/')[1]===initialId)||item('movies/blade-runner');
const state={
  look:[1,2,3,4].includes(+rawLook)?+rawLook:Math.max(1,slugs.indexOf(rawLook)),
  mode:params.get('mode')==='mega'?'mega':'tree',
  theme:params.get('theme')==='light'?'light':'dark',frame:params.get('frame')==='1',
  filter:order.includes(params.get('filter'))?params.get('filter'):'all',
  selected:start.id,via:null,pages:[0,0],zoom:1,x:0,y:0
};
const mega=()=>state.mode==='mega';
const phone=()=>device.clientWidth<=700;
const active=()=>item(state.selected);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const matches=n=>state.filter==='all'||n.shelf===state.filter;
const neighbors=n=>[...n.up,...n.down];
const titleOf=n=>n.title+(namedTwice.has(n.title)?' ('+n.year+')':'');
const nameOf=n=>esc(n.title+', '+shelves[n.shelf]+', '+n.year+', '+n.creator);
const shelfOf=n=>'shelf-'+n.shelf;
const eyebrow=n=>`<span class="eyebrow ${shelfOf(n)}"><span class="spot"></span>${shelves[n.shelf]} · ${esc(n.year)}</span>`;
const loc=(x,y,w,h)=>`--x:${px(x)};--y:${px(y)};${w!=null?'--w:'+px(w)+';':''}${h!=null?'--h:'+px(h)+';':''}`;
const svg=content=>`<svg class="map-svg" aria-hidden="true">${content}</svg>`;
const place=(cls,x,y,w,h,content)=>`<div class="placed ${cls}" style="${loc(x,y,w,h)}">${content}</div>`;
function nodeButton(n,cls,style,content,tip=false){
  const a=active(), selected=a===n;
  const where=selected?'Selected. Open details. ':a.up.includes(n)?'Source. ':a.down.includes(n)?'Inspired work. ':'';
  const rank=selected?'selected':where?'linked':'context';
  return `<button data-id="${n.id}" aria-pressed="${selected}" ${tip?'data-tip="1"':''} aria-label="${where}${nameOf(n)}" class="node ${shelfOf(n)} ${rank} ${cls}" style="${style}">${content}</button>`;
}
const pageCount=(list,limit)=>Math.ceil(list.length/limit);
function paged(list,limit,side){
  const num=pageCount(list,limit);
  state.pages[side]=clamp(0,state.pages[side],Math.max(0,num-1));
  const start=state.pages[side]*limit;
  return list.slice(start,start+limit);
}
function pager(side,count,limit,compact=false){
  if(count<=limit)return '';
  const p=state.pages[side],last=Math.ceil(count/limit)-1,start=p*limit;
  const what=side?'influenced titles':'influences';
  return `<span class="pager"><button aria-label="Previous ${what}" data-page="${side}" data-step="-1" ${p===0?'disabled':''}>${icon('left')}</button><span>${compact?(p+1)+' / '+(last+1):(start+1)+'–'+Math.min(count,start+limit)+' of '+count}</span><button aria-label="Next ${what}" data-page="${side}" data-step="1" ${p===last?'disabled':''}>${icon('right')}</button></span>`;
}
function say(message){$('#live').textContent=message}
// A stack always opens the entire filtered branch, including its other pages.
function branchButton(list,side,n){
  const label=side?'Inspired works':'Sources';
  const context=side?'Works influenced by '+titleOf(n):'Works that influenced '+titleOf(n);
  const id=registerGroup(list,label,context);
  return `<button class="mono pile-trigger" data-group="${id}" aria-label="${esc(context)}, ${list.length} ${list.length===1?'title':'titles'}">${slivers(list)}${label}<span>${list.length}</span></button>`;
}
let groups=[];
function registerGroup(list,label,context){
  return groups.push({label,list,context})-1;
}
function shortYears(list){
  const a=list[0].year,b=list.at(-1).year;
  return a===b?a:a+'–'+(b.slice(0,2)===a.slice(0,2)?b.slice(2):b);
}
function spanYear(list){
  return list[0].year===list.at(-1).year?list[0].year:list[0].year+'–'+list.at(-1).year;
}
const measure=document.createElement('canvas').getContext('2d');
function textWidth(text,size,face='Inter',weight=600){
  measure.font=weight+' '+size+'px '+face;
  return measure.measureText(text).width;
}
// Fit words rather than counting characters. A short word on its own
// line can push a perfectly legible title out of a fixed-height caption.
function typeFit(text,width,size,minimum,lines=2,family='Spectral'){
  const words=text.split(' ');
  const weight=family==='Spectral'?700:600;
  const spacing=family==='Spectral'?.04:.025;
  let count;
  do{
    count=1;
    let row='';
    for(const word of words){
      const next=row?row+' '+word:word;
      if(row && textWidth(next,size,family,weight)-spacing*next.length*size>width-2){row=word;count++}
      else row=next;
    }
    if(count<=lines||size<=minimum)break;
    size=Math.max(size-.5,minimum);
  }while(true);
  return {size,lines:count};
}

// Reading keys adapt to the actual canvas, including the framed phone.
function readingKey(){
  const small=phone();
  if(state.look===1){
    return small?[mega()?'Earlier above, later below. Browse more by year.':'Sources above the selection, works it inspired below.','Year','Influence']:
      [mega()?'Earlier works on the left, later works on the right. Explore the full catalog by year below.':'Sources on the left, inspired works on the right. Each stack starts with the oldest.','Influence','Year'];
  }
  if(state.look===2){
    if(mega())return ['Direct links orbit inside. Outer rings run clockwise by year.','Shelf','Year'];
    return small?['Sources orbit above. Inspired works orbit below.','Year','Influence']:
      ['Arrows lead from sources on the left to the center, then out to inspired works.','Influence','Year'];
  }
  if(state.look===3){
    const direction=small?'Earlier above, later below.':'Earlier on the left, later on the right.';
    return [direction+(mega()?' Named covers are direct links.':' Each color is a media shelf.'),small?'Shelf':'Year',small?'Year':'Shelf'];
  }
  return [small?'Color marks each shelf. Years run from top to bottom.':'Shelves run across, years run down. Bright covers mark direct links.','Shelf','Year'];
}

function syncHeader(){
  const {look,mode,theme,frame,filter}=state;
  Object.assign(body.dataset,{look,mode,theme});
  body.classList.toggle('framed',frame);
  const frameLabel=frame?'Full canvas':'Phone frame';
  $('#frameBtn').setAttribute('aria-pressed',frame);
  $('#frameBtn').setAttribute('aria-label',frameLabel);
  $('#frameBtn').title=frameLabel;
  $('#frameBtn').innerHTML=icon(frame?'desktop':'phone')+'<span>'+frameLabel+'</span>';
  $('meta[name=theme-color]').content=theme==='dark'?'#0D0D0F':'#F5F1E8';
  const [text,horiz,vert]=readingKey();
  $('#lookTitle').textContent=lookNames[look];
  $('#subtitle').textContent=text;
  document.title=lookNames[look]+' · '+(mega()?'Mega Tree':'Influence Tree')+' · Culture Stack';
  for(const key of ['look','mode','theme','filter']){
    $$('button[data-'+key+']').forEach(btn=>btn.setAttribute('aria-pressed',String(state[key])===btn.dataset[key]));
  }
  const polar=look===2&&mega();
  $('#legend').innerHTML=polar?
    `<span class="legend-part"><b>◎</b>Shelf</span><span class="legend-part"><b>↻</b>Year</span>`:
    `<span class="legend-part"><b>X</b>${horiz}${icon('arrow')}</span><span class="legend-part"><b>Y</b>${vert}${icon('down')}</span>`;
  $('#legend').setAttribute('aria-label',polar?'Outer rings by shelf, years clockwise':'X axis '+horiz+', Y axis '+vert);
  const titles=nodes.filter(matches).length;
  const n=active(), linked=neighbors(n).filter(matches);
  $('#miniStats').textContent=mega()?titles+' titles · '+linked.length+' direct':'';
  const label=linked.length+(linked.length===1?' direct link':' direct links');
  const action=linked.length?`<button data-action="connections" title="All direct connections">${slivers(linked)}${label}${icon('right')}</button>`:label;
  $('#summary').innerHTML=action+(mega()?`<span class="middot">·</span>${titles} titles`:'');
  syncCrumbs();
}
function syncCrumbs(){
  const n=active(),btn=$('#goBack');
  btn.disabled=!mega()&&!treeEntry;
  btn.title=mega()?'Back to Influence Tree':treeEntry?'Back to '+titleOf(item(treeEntry.selected)):'Go back';
  $('#crumbs').innerHTML=`<button class="here ${shelfOf(n)}" data-action="current" title="Details for ${nameOf(n)}" aria-label="Details for ${nameOf(n)}"><span class="spot"></span><span class="truncate">${esc(n.title)}</span><span class="year">${n.year}</span>${icon('caret')}</button>`;
}
function makeFilters(){
 $('#filters').innerHTML=['all',...order].map(s=>`<button class="shelf-${s}" data-filter="${s}" aria-pressed="${s==='all'}">${s==='all'?'All':'<span class="spot"></span>'+shelves[s]}</button>`).join('');
}
let lastSize='';
function draw(smooth=false){
  clearHover();
  groups=[];
  const w=plot.clientWidth,h=plot.clientHeight,compact=device.clientWidth<=700;
  if(!w||!h)return;
  lastSize=[w,h,device.clientWidth].join(',');
  const n=active(),up=n.up.filter(matches),down=n.down.filter(matches);
  const overview=!mega()&&Math.round(state.zoom*100)<55;
  world.dataset.overview=String(overview);
  const ctx={w,h,cx:w/2,cy:h/2,compact,n,up,down,overview,linked:new Set([...up,...down])};
  const render=[null,drawTrail,drawOrbit,drawSignal,drawShelf][state.look];
  let markup=render(ctx);
  if(!mega()&&!up.length&&!down.length){
    const empty=state.filter==='all'?'No links in this catalog yet.':'No direct links in '+shelves[state.filter]+'.';
    const action=state.filter==='all'?'<button data-mode="mega">Browse Mega Tree</button>':'<button data-filter="all">Show all shelves</button>';
    markup+=`<div class="no-results">${empty} ${action}</div>`;
  }
  world.innerHTML=markup;
  delete world.dataset.detail;
  transform(smooth);
}
function refresh({reset=true,pages=true}={}){
  if(pages)state.pages=[0,0];
  if(reset)Object.assign(state,{zoom:1,x:0,y:0});
  syncHeader();
  draw();
}

// A sequence of highlights is one visit. Keep the entry camera for Back.
// Browser history gets a new entry for a map or a page, never per pin.
function snapshot(){
  const {look,mode,selected,via,filter,pages,zoom,x,y}=state;
  return {look,mode,selected,via,filter,pages:[...pages],zoom,x,y};
}
let treeEntry=null,megaEntry=mega()?{...snapshot(),mode:'tree'}:null;
let nativeParent=false;
const cursor=()=>({map:snapshot(),treeEntry,megaEntry,nativeParent});
function record(page='map',push=false){
  const data={treePreview:1,...cursor(),page};
  const url=new URL(location.href);
  if(url.protocol!=='file:'){
    url.searchParams.set('look',state.look);
    url.searchParams.set('mode',state.mode);
    url.searchParams.set('title',state.selected);
    for(const key of ['filter','theme','frame']){
      const value=state[key];
      if(value===false||value==='all'||value==='dark')url.searchParams.delete(key);
      else url.searchParams.set(key,value===true?'1':value);
    }
  }
  try{history[push?'pushState':'replaceState'](data,'',url);return true}
  catch{return false}
}
function saveMap(){
  if(layer.hidden&&history.state?.page==='map')record();
}
function animateChoice(origin){
  if(reducedMotion.matches||!Element.prototype.animate)return;
  const hero=$('.selected',world);
  if(!hero)return;
  const b=hero.getBoundingClientRect();
  const x=origin?origin.left+(origin.width-b.width)/2-b.left:0;
  const y=origin?origin.top+(origin.height-b.height)/2-b.top:0;
  hero.animate([
    {translate:px(x)+' '+px(y),scale:origin?'.58':'.89',opacity:.45},
    {translate:'0 0',scale:'1.025',opacity:1,offset:.8},{translate:'0 0',scale:'1',opacity:1}
  ],{duration:330,easing:'cubic-bezier(.2,.7,.26,1)'});
  $$('.linked,.wire',world).forEach((el,i)=>{
    el.animate([{opacity:0},{opacity:1}],{duration:230,delay:50+Math.min(i,10)*11,fill:'backwards'});
  });
}
function focusNode(n=active()){
  $('.node[data-id="'+n.id+'"]',world)?.focus({preventScroll:true});
}
function selectWork(n,btn,keyboard=false){
  if(!n)return;
  const same=n===active(),fromMap=btn&&world.contains(btn);
  if(same&&fromMap)return showDetails();
  const origin=fromMap?btn.getBoundingClientRect():null;
  closeDialog(false,true);
  if(same){focusNode();return}
  const before=snapshot(),first=!mega()&&!treeEntry;
  if(first){record();treeEntry=before}
  state.via=edgeBetween(active(),n)?state.selected:null;
  state.selected=n.id;
  if(!matches(n)||!neighbors(n).some(matches))state.filter='all';
  if(first)nativeParent=true;
  refresh();
  if(!record('map',first))nativeParent=false;
  animateChoice(origin);
  if(keyboard)focusNode(n);
  say(titleOf(n)+'. '+n.up.length+' sources, '+n.down.length+' inspired works. Select again for details.');
}
function returnToMap(){
  const target=mega()?megaEntry:treeEntry;
  if(!target)return;
  if(nativeParent&&history.state?.page==='map'){history.back();return}
  if(mega())megaEntry=null;
  else treeEntry=null;
  Object.assign(state,target);
  refresh({reset:false,pages:false});
  record();
}
function back(){
  if(!layer.hidden){
    if(dialog?.type==='guide')return finishGuide();
    if(dialog?.type==='art'||dialog?.type==='details'){
      if(history.state?.page===dialog.type){history.back();return}
      if(dialog.type==='art')return showDetails(false);
    }
    closeDialog();return;
  }
  returnToMap();
}
function changeView(key,value){
  if(state[key]===value)return;
  if(key==='theme'){
    state.theme=value;syncHeader();saveMap();return;
  }
  if(key==='frame'){
    state.frame=value;
    refresh({pages:false});
    if(dialog?.type==='guide')showGuide(dialog.step);
    saveMap();return;
  }
  if(dialog?.type==='guide')finishGuide();
  closeDialog(false,true);
  const entering=key==='mode'&&value==='mega';
  if(entering){
    record();
    megaEntry=snapshot();
    nativeParent=true;
  }
  if(key==='mode'&&value==='tree'){
    // Explicit mode changes keep the highlighted work. Back restores the entry instead.
    if(megaEntry&&megaEntry.selected===state.selected&&megaEntry.look===state.look&&nativeParent){
      history.back();return;
    }
    treeEntry=megaEntry;
    megaEntry=null;
  }
  state[key]=value;
  refresh();
  if(!record('map',entering))nativeParent=false;
  if(key==='look'||key==='mode')maybeGuide();
}
window.addEventListener('popstate',e=>{
  const saved=e.state;
  if(!saved?.treePreview)return;
  closeDialog(false,true);
  ({treeEntry,megaEntry,nativeParent}=saved);
  Object.assign(state,saved.map);
  refresh({reset:false,pages:false});
  if(saved.page==='art')showArt(false);
  else if(saved.page==='details')showDetails(false);
  else say(lookNames[state.look]+', '+titleOf(active()));
});
/* Search, stacks and the two reading surfaces. */
let restoreFocus=null,dialog=null;
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,' ').trim().toLowerCase();
function listRow(n,attr='',credit=false,linked=false){
  return `<button class="list-row${linked?' is-linked':''}" ${attr} aria-label="${nameOf(n)}">
    ${print(n)}<span class="row-title">${eyebrow(n)}<strong>${esc(n.title)}</strong>${credit?'<span class="list-credit truncate">'+esc(n.creator)+'</span>':''}</span>${icon('right')}</button>`;
}
function enterDialog(type,markup,focus){
  if(layer.hidden){
    restoreFocus=document.activeElement;
    clearHover();
  }
  layer.hidden=false;
  shell.inert=true;
  $('.mast').inert=true;
  layer.dataset.type=type;
  layer.innerHTML=markup;
  const target=$(focus||'[role=dialog]',layer);
  target?.focus({preventScroll:true});
}
function closeDialog(restore=true,immediate=false){
  if(layer.hidden)return;
  if(restore&&!immediate&&dialog?.type==='group'&&stackMotion(true))return;
  layer.hidden=true;
  layer.replaceChildren();
  shell.inert=false;
  $('.mast').inert=false;
  dialog=null;
  clearHover();
  delete layer.dataset.side;
  if(restore){
    if(restoreFocus?.isConnected&&restoreFocus!==body)restoreFocus.focus({preventScroll:true});
    else focusNode();
  }
  restoreFocus=null;
}
const closeBtn=()=>`<button class="icon-btn" aria-label="Close" data-action="close">${icon('close')}</button>`;
/* A review is an explicit, reversible preview choice. The catalog and
   current routes always remain intact. Nothing is imported or persisted. */
const decisions=new Map();
function reviewControl(edge,open=false){
  const choice=decisions.get(edge);
  const actions=choice?'<button data-review="undo">Undo decision</button>':'<button data-review="approve">Approve</button><button data-review="decline">Decline</button>';
  const message=choice?'You '+choice.toLowerCase()+' this influence.':'Add this influence to your stack?';
  return `<div class="note-heading"><p class="mono">Why it connects</p><button data-review="toggle" aria-expanded="${open}" aria-controls="review-options">${choice||'Review link'}${icon('caret')}</button></div>
  <h3>${esc(edge.kind)}</h3><p class="relation">${esc(titleOf(item(edge.from)))} <span aria-label="influenced">→</span> ${esc(titleOf(item(edge.to)))}</p><p class="copy">${esc(edge.note)}</p>
  <div id="review-options" ${open?'':'hidden'}><strong>${message}</strong><small>Preview only · Resets on reload</small><div>${actions}</div></div>`;
}
function reviewLink(action){
  const edge=dialog?.edge;
  if(!edge)return;
  const open=action==='toggle'?$('#review-options').hidden:action==='undo';
  if(action==='approve'||action==='decline')decisions.set(edge,action==='approve'?'Approved':'Declined');
  if(action==='undo')decisions.delete(edge);
  $('.note',layer).innerHTML=reviewControl(edge,open);
  $('[data-review="toggle"]',layer).focus({preventScroll:true});
  if(open)$('#review-options').scrollIntoView({block:'nearest'});
  if(action!=='toggle')say(decisions.get(edge)||'Decision cleared');
}
function showDetails(push=true){
  const n=active(),via=item(state.via);
  const edge=edgeBetween(n,via)||edgeBetween(n,neighbors(n).find(matches)||neighbors(n)[0]);
  if(push){record();record('details',true)}
  dialog={type:'details',n,edge};
  const side=(list,title)=>`<section class="connections"><h3>${title}<span class="mono">${list.length}</span></h3>${list.length?list.map(m=>listRow(m,'data-next="'+m.id+'"',false,edgeBetween(n,m)===edge)).join(''):'<p class="none">No titles listed.</p>'}</section>`;
  const why=edge?`<section class="note">${reviewControl(edge)}</section>`:'';
  enterDialog('inspector',`<section class="panel" role="dialog" aria-modal="true" aria-labelledby="detail-title" tabindex="-1">
    <div class="panel-top"><button class="prev-item" data-action="close">${icon('back')}Back to ${mega()?'Mega Tree':'tree'}</button>${closeBtn()}</div>
    <div class="panel-content">
      <div class="item-head">
        <button class="inspect-art" data-action="art" aria-label="Open artwork for ${nameOf(n)}">${print(n)}<span>${icon('expand')}</span></button>
        <div>${eyebrow(n)}<h2 id="detail-title">${esc(n.title)}</h2><p class="byline">${esc(n.creator)}</p></div>
      </div>
      <p class="return-hint">Tap the cover for full artwork or the background to return.</p>
      ${why}
      ${side(n.up,'Influenced by')}${side(n.down,'Inspired works')}
    </div>
  </section>`);
}
function showArt(push=true){
  const n=active();
  if(push)record('art',true);
  dialog={type:'art',n};
  const domain=new URL(n.source).hostname;
  const label={
    'music.apple.com':'Apple Music','openlibrary.org':'Open Library','store.steampowered.com':'Steam',
    'www.imdb.com':'IMDb','en.wikipedia.org':'Wikipedia','musicbrainz.org':'MusicBrainz'
  }[domain];
  enterDialog('art',`<section role="dialog" class="art-page ${shelfOf(n)}" aria-modal="true" tabindex="-1" aria-labelledby="art-title" style="${jacket(n)}">
    <header class="panel-top"><button class="prev-item" data-action="close">${icon('back')}Details</button><p class="mono">${n.edition||'Artwork'}</p></header>
    <figure><img src="${cover(n)}" alt="${esc(n.title)} ${n.edition||'artwork'}" draggable="false"></figure>
    <footer>${eyebrow(n)}<h2 id="art-title">${esc(n.title)}</h2><p>${esc(n.creator)}</p>
      <a href="${esc(n.source)}" target="_blank" rel="noreferrer noopener">View on ${label} ${icon('external')}</a>
    </footer>
  </section>`);
}
function showPicker(type,initial='',extra=null){
  const search=type==='find';
  const label=search?'Find a title':extra.label;
  dialog={type,label,initial,extra,n:active()};
  const top=search?`<label class="search-box">${icon('search')}<input id="query" type="search" placeholder="Title, creator, shelf or year" aria-label="Search catalog" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`:`<h2>${esc(label)}</h2>`;
  enterDialog('picker',`<section class="panel picker${type==='group'?' pile-view':''}" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">
    <div class="panel-top">${top}${closeBtn()}</div>
    ${extra?.context?`<p class="result-context">${esc(extra.context)}</p>`:''}
    <div class="results"></div></section>`,search?'#query':null);
  const results=$('.results',layer);
  if(search){
    const input=$('#query');
    input.value=initial;
    input.oninput=()=>{
      const q=clean(input.value);
      dialog.initial=input.value;
      const parts=q.split(' ');
      const hits=allTitles.filter(n=>parts.every(word=>clean([n.title,n.creator,shelves[n.shelf],n.year].join(' ')).includes(word)));
      if(q)hits.sort((a,b)=>Number(clean(b.title).startsWith(q))-Number(clean(a.title).startsWith(q)));
      results.innerHTML=`<p class="list-label mono" role="status">${hits.length} ${hits.length===1?'title':'titles'}</p>`+
        (hits.length?hits.map(n=>listRow(n,'data-next="'+n.id+'"',true)).join(''):'<p class="nothing">No matches. Try another title, creator or year.</p>');
      results.scrollTop=0;
    };
    input.oninput();
  }else{
    results.innerHTML=extra.list.map(n=>listRow(n,'data-next="'+n.id+'"',true,!!edgeBetween(active(),n))).join('');
    stackMotion();
  }
}
function slivers(list){
  if(!list.length)return '';
  return '<span class="slivers" aria-hidden="true">'+list.map(m=>'<i class="'+shelfOf(m)+'"></i>').join('')+'</span>';
}
function openStack(group,btn){
  if(!group?.list.length)return;
  showPicker('group','',{...group,anchor:btn.getBoundingClientRect()});
}
function openGroup(index,btn){openStack(groups[index],btn)}
function stackMotion(close=false){
  if(reducedMotion.matches||!Element.prototype.animate)return;
  const panel=$('.pile-view',layer);
  const a=dialog?.extra?.anchor;
  if(!a||!panel)return;
  const b=panel.getBoundingClientRect();
  const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;
  const origin=`translate(${px(x)},${px(y)}) scale(.12)`;
  if(!close){
    $$('.list-row',panel).slice(0,7).forEach((row,i)=>row.animate([{translate:'0 15px',opacity:.32},{translate:'0 0',opacity:1}],{easing:'ease-out',duration:185,delay:i*15,fill:'backwards'}));
  }
  const animation=panel.animate([
    {transform:origin,opacity:0},{transform:'translate(0,-4px) scale(1)',opacity:1,offset:.86},{transform:'none',opacity:1}
  ],{duration:close?165:258,easing:'cubic-bezier(.22,.69,.27,1)',direction:close?'reverse':'normal',fill:close?'forwards':'none'});
  if(close){
    const d=dialog;
    animation.onfinish=()=>{if(d===dialog)closeDialog(true,true)};
    return true;
  }
}
/* Three short, replayable cards per view and mode. No analytics or server state. */
const seen=new Set();
const tourKey=()=>'cs.tree-guide.v2.'+state.look+'.'+state.mode;
function maybeGuide(force=false){
  if(dialog||params.get('tour')==='0')return;
  let prior=seen.has(tourKey());
  try{prior=prior||localStorage.getItem(tourKey())==='seen'}catch{}
  if(force||!prior)showGuide(0);
}
function finishGuide(){
  const key=tourKey();
  seen.add(key);
  try{localStorage.setItem(key,'seen')}catch{}
  closeDialog();
}
function slides(){
  const vertical=phone(), full=mega();
  const along=vertical?'top to bottom':'left to right';
  const before=vertical?'above':'on the left',after=vertical?'below':'on the right';
  const first={
    1:['Follow the influence',`The selected work sits in the middle. Its sources are ${before}. The works it inspired are ${after}.`],
    2:['Start with the center',`Sources orbit ${before} and inspired works ${after}. Each planet connects only to the center. Follow the arrows to see the direction of influence.`],
    3:['Follow time '+along,`Older releases start ${vertical?'at the top':'on the left'}. Read past the selected year to see what came later. Each color follows one shelf.`],
    4:['Shelves across, years down','Each column is a media shelf. Orange marks music, violet games, green books, gold film and blue TV. Older releases sit higher.']
  };
  const second={
    1:full?['Look beyond the links','Named covers are direct links. The selection’s corner count opens works from the same era and generation. Browse other releases by year along the bottom.']:
      ['Read a stack','Follow each colored thread to a cover. Titles are ordered by year. Use the arrows to turn a page or tap a stack heading to see the entire branch.'],
    2:full?['Read the outer rings','The inner planets are direct links. The outer rings show each shelf in release order, clockwise from the top. Zoom in to inspect a planet.']:
      ['Follow the arrows','Dashed arrows point in from sources. Solid arrows point out to the works they inspired. Each arc follows release order. Pinch or scroll to zoom.'],
    3:['Read the branches',(full?'Named covers are direct links. Smaller stops show other releases. ':'Each cover is a direct link. ')+'Busy shelves split into labeled branches. Zoom for a closer look.'],
    4:full?['Look for the bright covers','The outlined work is selected. Its direct links stay bright. Other releases are dimmer. Corner counts open the whole stack for that period.']:
      ['Find the selection','Look for the outlined cover. Every other cover on this shelf map is a direct connection. The year labels group nearby releases.']
  };
  return [first[state.look],second[state.look],['Explore in two taps','Tap a cover to highlight its connections. Tap the selected work again for details. There, tap the artwork to enlarge it or the background to return.']];
}
function guidePicture(step){
  if(step===1&&state.look===1){
    const sample=item('tv/neon-genesis-evangelion');
    const around=mega()?byYear.filter(m=>periodOf(m)===periodOf(sample)&&generation(m)===generation(sample)):item('movies/blade-runner').up;
    const lead=mega()?sample:around[0];
    return `<div aria-hidden="true" class="demo sample-stack">
      <div><span>${print(lead)}<b>${around.length}</b></span>${icon('arrow')}
        <div class="fan">${around.filter(m=>m!==lead).slice(0,4).map(m=>print(m)).join('')}</div></div>
      <small class="mono">${mega()?'Generation 3 · 1990s':'Blade Runner · Sources'}</small>
    </div>`;
  }
  if(step===1&&state.look===3){
    const lines=[['RPG','games/final-fantasy-vii','games/mass-effect'],['Adventure','games/snatcher','games/blade-runner-1997']];
    const branch=([label,a,b])=>`<div class="example-line"><span>${label}</span>${print(item(a))}${print(item(b))}</div>`;
    return `<div aria-hidden="true" class="demo sample-split ${phone()?'upright':''}">${lines.map(branch).join('')}</div>`;
  }
  const demo=['movies/metropolis','movies/blade-runner','games/cyberpunk-2077'].map(item);
  const vertical=state.look===4||phone();
  const point=(x,y)=>vertical&&state.look!==4?[y,x]:[x,y];
  const xy=state.look===4?[[70,19],[70,50],[30,81]]:[point(18,50),point(50,50),point(82,50)];
  const title=state.look;
  const orbit=title===2;
  const branch=title===3;
  let lines='';
  if(title===4){
    lines=order.map((s,i)=>`<rect class="shelf-${s}" x="${i*20+1}" y="0" width="18" height="100" fill="var(--shelf)" opacity=".14"/>`).join('');
    lines+='<path d="M0 34H100M0 66H100" stroke="var(--line2)" stroke-dasharray="3 5"/>';
  }else if(orbit){
    lines='<ellipse cx="50" cy="50" rx="32" ry="32" stroke="var(--line2)"/><ellipse cx="50" cy="50" rx="44" ry="44" stroke="var(--line2)" stroke-dasharray="3 5"/>';
  }else if(branch){
    lines=`<g transform="${vertical?'matrix(0 1 1 0 0 0)':''}"><path d="M0 50H100" stroke="var(--movies)"/><path d="M0 23H32L59 50H100" stroke="var(--tv)"/><path d="M0 78H38L66 50H100" stroke="var(--games)"/></g>`;
  }
  if(!branch&&title!==4){
    lines+=`<path d="M${xy[0].join(' ')}L50 50" stroke="var(--movies)" stroke-dasharray="4 4"/><path d="M50 50L${xy[2].join(' ')}" stroke="var(--games)"/>`;
  }
  const roles=branch?['Earlier','Selected','Later']:['Source','Selected','Inspired'];
  let art=demo.map((n,i)=>`<span class="example ${shelfOf(n)} ${i===1?'example-main':''}" style="left:${xy[i][0]}%;top:${xy[i][1]}%">${print(n)}<b>${n.year}</b>${title!==4&&(step===0||!mega())?'<em>'+roles[i]+'</em>':''}</span>`).join('');
  if(step===1&&mega()){
    const pos=title===4?[[9,49],[50,18],[89,82]]:orbit?[[20,21],[80,22],[20,79],[80,78]]:[[9,23],[91,78],[34,77],[67,23]];
    art+=pos.map(([x,y],i)=>`<span class="example background-work" style="left:${x}%;top:${y}%">${print(nodes[7+i*4])}</span>`).join('');
  }
  if(step===2)return `<div aria-hidden="true" class="demo tap-demo">${print(demo[1])}<b>${icon('focus')}</b>${icon('arrow')}<div>${print(demo[1])}${icon('expand')}</div></div>`;
  return `<div aria-hidden="true" class="demo ${orbit?'round':''} ${vertical?'upright':''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${art}</div>`;
}
function showGuide(step=0){
  const [heading,copy]=slides()[step];
  dialog={type:'guide',step};
  const dots=[0,1,2].map(i=>`<button class="page-dot" data-slide="${i}" aria-label="Slide ${i+1}" aria-pressed="${step===i}"></button>`).join('');
  enterDialog('guide',`<section class="panel walkthrough" role="dialog" aria-modal="true" aria-labelledby="explanation" aria-describedby="guide-copy" tabindex="-1">
    <header class="panel-top"><p class="mono">${lookNames[state.look]} · ${mega()?'Mega Tree':'Influence Tree'}</p>${closeBtn()}</header>
    ${guidePicture(step)}
    <div class="instruction"><h2 id="explanation">${esc(heading)}</h2><p id="guide-copy">${esc(copy)}</p></div>
    <footer><button class="skip" ${step?'data-slide="'+(step-1)+'"':'data-action="close"'}>${step?'Previous':'Skip'}</button>
      <div class="dots" aria-label="Step ${step+1} of 3">${dots}</div>
      <button class="continue" ${step===2?'data-action="close"':'data-slide="'+(step+1)+'"'}>${step===2?'Got it':'Next '+icon('arrow')}</button>
    </footer>
  </section>`);
}
/* Paper Trail: a spread of title cards. All siblings stay in catalog year order. */
function drawTrail(ctx){
  if(mega())return trailIndex(ctx);
  if(ctx.compact)return phoneTrail(ctx);
  const {w,h,cx,cy,n,up,down,overview}=ctx;
  const double=up.length&&down.length;
  const rootW=clamp(188,w*.203,Math.min(314,h*.61));
  const leafW=clamp(204,w*.246,358);
  const rootH=Math.min(h*.79,rootW*1.055+112);
  const margin=clamp(20,w-rootW-2*leafW-52,Math.max(44,w*.108));
  const between=double?Math.min((w-rootW-2*leafW-margin)/2,190):Math.min(w-rootW-leafW-90,w*.17,225);
  const rx=double||(!up.length&&!down.length)?cx:cx+(up.length?1:-1)*(between+leafW)/2;
  const gap=clamp(8,h*.024,17);
  const max=clamp(2,Math.floor((h-46+gap)/(85+gap)),5);
  const heroH=(!up.length&&!down.length)?Math.min(rootH,h-88):rootH;
  const heroY=(!up.length&&!down.length)?cy-21:cy;
  const heroClass=(n.title.length>25?'very-long':n.title.length>15?'long':'');
  const titleSize=n.title.length>25?clamp(19,rootW*.089,28):n.title.length>15?clamp(23,rootW*.106,31):clamp(24,rootW*.125,39);
  const heroFit=typeFit(n.title,rootW-41,titleSize,17,n.title.length>25?3:2);
  let content=nodeButton(n,'hero '+heroClass,loc(rx,heroY,rootW,heroH),
    `<span class="hero-art" style="${jacket(n)}">${print(n)}<span class="root-badge mono">${icon('focus')}Selected</span></span>
     <span class="hero-copy">${eyebrow(n)}<strong class="hero-title" style="font-size:${px(heroFit.size)}">${esc(n.title)}</strong><span class="credit truncate">${esc(n.creator)}</span></span>`);
  let wires='';
  [up,down].forEach((side,dir)=>{
    if(!side.length)return;
    const list=overview?side:paged(side,max,dir), count=list.length;
    const sign=dir?1:-1;
    const x1=rx+sign*(rootW/2-1),x2=x1+sign*(between+1),x=x2+sign*leafW/2;
    const headerH=overview?0:34;
    const avail=h-headerH-20;
    const space=overview?Math.min(13,h/(count*5)):Math.min(gap+(max-count)*2,20);
    const cardH=Math.min(clamp(90,leafW*.325,112),(avail-space*(count-1))/count);
    const block=count*cardH+(count-1)*space;
    const mid=cy+headerH*.37;
    const headY=mid-block/2-headerH*.56;
    const sub=leafW<240&&side.length>max?(dir?'Impact':'Sources'):(dir?'Influenced':'Influenced by');
    const name=dir?'Influenced':'Influenced by';
    const id=registerGroup(side,name,dir?'Works influenced by '+titleOf(n):'Works that influenced '+titleOf(n));
    const controls=overview?'':pager(dir,side.length,max,true);
    content+=`<div class="placed group-head" style="${loc(x,headY,leafW)}"><button class="mono pile-trigger" data-group="${id}" aria-label="Open ${name.toLowerCase()} stack, ${side.length} titles">${slivers(side)}${sub} <span>${side.length}</span></button>${controls}</div>`;
    list.forEach((m,i)=>{
      const y=mid+(i-(count-1)/2)*(cardH+space);
      const span=Math.min(heroH*.5,block*.56);
      const anchorY=cy+(i-(count-1)/2)*span/Math.max(1,count-1);
      const dx=x2-x1;
      const path=`M${fixed(x1)} ${fixed(anchorY)}C${fixed(x1+dx*.49)} ${fixed(anchorY)},${fixed(x1+dx*.51)} ${fixed(y)},${fixed(x2)} ${fixed(y)}`;
      const arrowX=dir?x2-1:x1-1,arrowY=dir?y:anchorY,sz=3.8;
      wires+=`<g class="wire trail-wire ${shelfOf(m)}" data-link="${m.id}"><path class="thread" d="${path}"/><circle class="bead" cx="${dir?x1:x2}" cy="${dir?anchorY:y}" r="${sz}"/><path class="point" d="M${arrowX} ${arrowY}l${-sz*1.7} ${-sz}v${sz*2}Z"/></g>`;
      const small=leafW<258||cardH<85;
      const titleLen=m.title.length;
      const multi=titleLen>(leafW-(cardH*.66)-41)/(small?7.3:8.65);
      const hideCredit=(multi&&(small||cardH<99))||cardH<76;
      const cls='leaf'+(small?' slim':'')+(multi?' multi':'')+(titleLen>24?' very-long':'')+(cardH<96?' short':'');
      const leafTitle=m.title;
      const artW=clamp(26,(cardH-18)*.758,76);
      const titleWidth=leafW-artW-(small?36:41);
      const size=multi?(titleLen>24?clamp(15,leafW*.057,20):clamp(17,leafW*.06,21)):clamp(18,leafW*.067,23);
      const fitted=typeFit(leafTitle,titleWidth,size,14.25,2);
      content+=nodeButton(m,cls,loc(x,y,leafW,cardH)+`--art:${px(artW)};`,
        `${print(m)}<span class="leaf-copy">${eyebrow(m)}<strong class="leaf-title" style="font-size:${px(fitted.size)}">${esc(leafTitle)}</strong>${hideCredit?'':'<span class="credit truncate">'+esc(m.creator)+'</span>'}</span>`);
    });
  });
  return svg(wires)+content;
}

// The small canvas reads straight down. Keep the paging controls outside
// the threads so that each arrow runs uninterrupted from cause to effect.
function phoneTrail({w,h,cx,cy,n,up,down,overview}){
  const both=up.length&&down.length;
  const room=Math.min(w-28,568);
  const short=both&&h<435&&!overview;
  const gap=short?7:10;
  const head=overview?0:short?35:39;
  const thread=overview?42:both?clamp(18,h*.056,48):clamp(30,h*.105,65);
  const heroH=overview?106:both?clamp(76,h*.205,128):clamp(95,h*.29,140);
  const heroW=overview?86:Math.min(room,clamp(282,w*.79,385));
  const leafH=Math.max(50,Math.min(both?170:193,(h-heroH)/(both?2:1)-thread-head-4));
  const dy=thread+leafH+head;
  const y=cy+(both?0:up.length?dy/2:down.length?-dy/2:-15);
  const artW=overview?heroW:Math.min(heroH*(n.shelf==='music'?1:.725),heroW*.35);
  const fit=typeFit(n.title,heroW-artW-31,clamp(20,w*.062,27),15,short?2:3);
  const hero=nodeButton(n,'hero vertical-root',loc(cx,y,heroW,heroH)+'--cover:'+px(artW)+';',
    `<span class="hero-art" style="${jacket(n)}">${print(n)}</span><span class="hero-copy">
      <span class="root-meta">${eyebrow(n)}<span class="root-label mono">${icon('focus')}Selected</span></span>
      <strong class="hero-title" style="font-size:${px(fit.size)}">${esc(n.title)}</strong>
      ${fit.lines*fit.size*1.08+55>heroH?'':'<span class="credit truncate">'+esc(n.creator)+'</span>'}</span>`);
  let wires='';
  function row(branch,side){
    if(!branch.length)return '';
    const sign=side?1:-1;
    const longest=Math.max(...branch.map(m=>m.title.length));
    const minWidth=short?(longest>40?220:137):longest>40?151:108;
    const max=clamp(1,Math.floor((room+gap)/(minWidth+gap)),4);
    const titles=overview?branch:paged(branch,max,side);
    const count=titles.length;
    const width=Math.min(overview?110:short?260:count===1?187:165,(room+gap)/count-gap);
    const height=overview?Math.min(leafH,width*1.45):leafH;
    const edgeY=y+sign*heroH/2;
    const near=edgeY+sign*thread;
    const rowY=near+sign*height/2;
    const headY=near+sign*(height+head/2);
    const controls=overview?'':`<div class="placed group-head row-head" style="${loc(cx,headY,room,head)}">${branchButton(branch,side,n)}${pager(side,branch.length,max,true)}</div>`;
    const labelW=width-(short?clamp(30,width*.25,62)+20:14);
    const fits=titles.map(m=>typeFit(m.title,labelW,short?11.75:clamp(11.5,width*.107,13),10.5,short?3:2,'Inter'));
    const lines=Math.min(3,Math.max(...fits.map(f=>f.lines)));
    return controls+titles.map((m,i)=>{
      const offset=i-(count-1)/2;
      const x=cx+offset*(width+gap);
      const anchor=cx+offset*heroW*.62/Math.max(1,count-1);
      const [x1,y1,x2,y2]=side?[anchor,edgeY,x,near]:[x,near,anchor,edgeY];
      const bend=(y1+y2)/2;
      const line=`M${x1} ${y1}C${x1} ${bend} ${x2} ${bend} ${x2} ${y2-4}`;
      wires+=`<g class="wire trail-wire ${shelfOf(m)}" data-link="${m.id}"><path class="thread" d="${line}"/><circle class="bead" cx="${x1}" cy="${y1+1}" r="3"/><path class="point" d="M${x2} ${y2-1}l-4 -7h8Z"/></g>`;
      const fs=fits[i].size;
      return nodeButton(m,'leaf compact '+(short?'horizontal ':'')+(side?'outgoing':'incoming'),loc(x,rowY,width,height)+'--rows:'+lines+';',
        `${matte(m)}<span class="leaf-copy">${eyebrow(m)}<strong class="leaf-title" style="font-size:${px(fs)}">${esc(m.title)}</strong></span>`);
    }).join('');
  }
  const cards=row(up,0)+hero+row(down,1);
  return svg(wires)+cards;
}
/* Paper Trail in the full catalog. Direct covers each get their own place.
   The smaller row is a second path into every other release, grouped by year. */
const periods=[
  [0,1970,'Before 1970','<70'],[1970,1990,'1970–89','70–89'],[1990,2000,'1990s','90s'],
  [2000,2010,'2000s','00s'],[2010,2020,'2010s','10s'],[2020,Infinity,'2020s','20s']
];
function periodOf(n){return periods.findIndex(([lo,hi])=>n.year>=lo&&n.year<hi)}
// Keep the prototype's original generation × period stacks. A generation
// is the number of links in the longest incoming path to a work.
const generation=m=>m.depth??=Math.max(0,...m.up.map(source=>generation(source)+1));
function relatedStack(m,x,y,size,style){
  const index=periodOf(m),depth=generation(m);
  const list=byYear.filter(t=>periodOf(t)===index&&generation(t)===depth&&(t===m||matches(t)));
  const label=(depth?'Generation '+depth:'Origins')+' · '+periods[index][2];
  const context=depth?'These works have '+depth+' '+(depth===1?'link':'links')+' in their longest chain of influences.':'These works have no recorded sources in this catalog.';
  return countBadge(list,label,x,y,size,context,style);
}
const periodGroups=list=>periods.map((p,i)=>({label:p[2],short:p[3],list:list.filter(n=>periodOf(n)===i)})).filter(g=>g.list.length);
const artWidth=(n,h)=>h*(n.shelf==='music'?1:.69);
function countBadge(list,label,x,y,size,context='',style=''){
  if(list.length<2)return '';
  const id=registerGroup(list,label,context);
  return `<button class="placed count-badge ${style}" style="${loc(x,y,size,size)}" data-group="${id}" aria-label="Browse all ${list.length} titles · ${esc(label)}">${list.length}</button>`;
}
function eraStrip(list,w,h,y,compact){
  const entries=periodGroups(list);
  const lead=compact?0:Math.min(w*.16,200),space=(w-lead-16)/entries.length;
  const artH=Math.min(h-(compact?24:22),compact?41:65),artW=artH*.72;
  let html=place('strip-line',w/2,y,w-30,1,'');
  if(!compact)html+=place('strip-title',lead*.5+7,y+h/2,lead-15,null,'<b>More by year</b><span>Browse other releases</span>');
  entries.forEach(({list,label,short},i)=>{
    const x=lead+8+space*(i+.5);
    const ty=y+h*.5-(compact?7:0),ax=compact?x-2:x-Math.min(space*.205,46);
    const art=`<span class="edition-stack">${list.slice(0,3).reverse().map(m=>print(m)).join('')}</span>`;
    html+=nodeButton(list[0],'era',loc(ax,ty,artW,artH),art,true);
    html+=place('strip-date mono',compact?x:ax+artW*.5+space*.237,compact?y+h-8:ty,null,null,compact?short:label);
    html+=countBadge(list,label,ax+artW*.54,ty-artH*.39,compact?19:24,'Other releases · '+spanYear(list));
  });
  return html;
}
function journalCard(n,x,y,width,height,small,hideText=false){
  const cap=hideText?0:small?26:36;
  const ah=Math.min(height-cap,width*(n.shelf==='music'?1:1.39),small?115:172);
  const aw=artWidth(n,ah);
  const size=small?clamp(10,width*.142,12):clamp(12,width*.096,14);
  const title=`<span class="caption" style="font-size:${px(size)}"><span>${esc(n.title)}</span></span>`;
  const date=small?'':`<span class="cover-year">${n.year}</span>`;
  const tile=nodeButton(n,'journal',loc(x,y,width,ah+cap)+`--poster-w:${px(aw)};--poster-h:${px(ah)};`,
    `<span class="print-wrap">${print(n)}${date}</span>${hideText?'':title}`,true);
  return tile+relatedStack(n,x+aw/2,y-(ah+cap)/2+2,small?12:16,'zoom-badge');
}
function selectedCard(n,x,y,w,h,inline=false){
  const cls='selected-card'+(inline?' inline':'');
  const titleWidth=inline?w-artWidth(n,h-10)-40:w-14;
  const {size,lines}=typeFit(n.title,titleWidth,inline?22:28,inline?13:16,inline?2:3);
  const ah=inline?h-10:Math.min(h-72-size*Math.min(4,lines)*1.07,w*(n.shelf==='music'?.94:1.32),318);
  const card=nodeButton(n,cls,loc(x,y,w,h)+`--poster-w:${px(artWidth(n,ah))};--poster-h:${px(ah)};`,
    `<span class="print-wrap">${print(n)}</span><span class="selection-meta">${eyebrow(n)}
      <strong style="font-size:${px(size)}">${esc(n.title)}</strong>
      ${inline&&h<76?'':'<span class="credit truncate">'+esc(n.creator)+'</span>'}</span>`,true);
  if(!mega()||state.look!==1)return card;
  const badgeX=x+(inline?w/2-7:artWidth(n,ah)/2);
  const badgeY=y-(inline?h/2-5:(ah+58+size*lines)/2);
  return card+relatedStack(n,badgeX,badgeY,inline?23:29,'focus-badge');
}
function familyHead(list,side,n){
  const name=side?'Inspired works':'Sources';
  const desc=side?'Works influenced by ':'Works that influenced ';
  const id=registerGroup(list,name,desc+titleOf(n));
  return `<button data-group="${id}" class="mono" aria-label="${desc}${nameOf(n)}">${name}<span>${list.length}</span>${icon('caret')}</button>`;
}
function trailIndex(ctx){
  const {w,h,cx,n,up,down,compact,linked}=ctx;
  const others=byYear.filter(m=>matches(m)&&m!==n&&!linked.has(m));
  const strip=others.length?(compact?clamp(48,h*.15,72):clamp(70,h*.183,113)):0;
  const room=h-strip,mid=room/2;
  let html=others.length?eraStrip(others,w,strip,room,compact):'',lines='';
  if(!linked.size)return html+selectedCard(n,cx,mid,compact?w*.77:213,compact?104:room*.79,compact);
  if(compact){
    const hero=clamp(60,room*.231,112),wide=Math.min(w-44,315),head=room<286?20:24;
    const cols=w>=535?7:w>=370||room<286?5:4;
    const sets=[up,down].map(list=>{
      const count=Math.max(1,Math.ceil(list.length/cols));
      const per=Math.ceil(list.length/count);
      return Array.from({length:count},(_,i)=>list.slice(i*per,(i+1)*per));
    });
    const branches=[up,down].filter(list=>list.length).length;
    const rows=sets.reduce((sum,set)=>sum+(set[0].length?set.length:0),0);
    const cell=Math.min(156,(room-hero-branches*(head+12)-8)/rows);
    const block=list=>list[0].length?list.length*cell+head+12:0;
    const rootY=mid+(block(sets[0])-block(sets[1]))/2;
    html+=selectedCard(n,cx,rootY,wide,hero,true);
    sets.forEach((section,dir)=>{
      const list=dir?down:up;
      if(!list.length)return;
      const sign=dir?1:-1,join=rootY+sign*hero/2;
      html+=place('family-head',cx,join+sign*(block(section)-head/2),w-24,head,familyHead(list,dir,n));
      section.forEach((titles,row)=>{
        const distance=dir?row:section.length-row-1;
        const width=Math.min((w-12)/titles.length,126);
        const y=join+sign*(12+(distance+.5)*cell);
        titles.forEach((m,i)=>{
          const x=cx+(i-(titles.length-1)/2)*width,anchor=cx+(x-cx)*.53;
          const end=y-sign*cell*.44;
          if(!distance)lines+=`<path class="wire branch-wire ${shelfOf(m)}" data-link="${m.id}" d="M${anchor} ${join}Q${x} ${join+sign*5} ${x} ${end}"/>`;
          html+=journalCard(m,x,y,width-4,cell-4,true,cell<53);
        });
      });
    });
  }else{
    const both=up.length&&down.length,heroW=Math.min(255,w*(both?.218:.28));
    const solo=Math.max(up.length,down.length);
    const lead=solo<=2?w*.26:Math.max(heroW*.61,w*.168);
    const rx=both?cx:up.length?w-lead:lead;
    const sideW=both?(w-heroW-89)/2:Math.min(w-lead-heroW/2-72,Math.max(249,solo*156));
    html+=selectedCard(n,rx,mid+3,heroW,room*.89);
    [up,down].forEach((list,dir)=>{
      if(!list.length)return;
      const cols=clamp(1,Math.ceil(Math.sqrt(list.length*sideW/room)),Math.max(1,Math.floor(sideW/95)));
      const rows=Math.ceil(list.length/cols),stepX=Math.min(sideW/cols,199);
      const stepY=Math.min((room-44)/rows,229),sign=dir?1:-1;
      const center=both?(dir?w-15-sideW/2:15+sideW/2):dir?(rx+heroW*.5+w)*.5:(rx-heroW*.5)*.5;
      html+=place('family-head',center,20,sideW,32,familyHead(list,dir,n));
      const width=Math.min(stepX-6,185);
      list.forEach((m,i)=>{
        const col=Math.floor(i/rows),row=i%rows;
        const colCount=Math.min(rows,list.length-col*rows);
        const x=center+(col-(cols-1)/2)*stepX;
        const y=mid+17+(row-(colCount-1)*.5)*stepY;
        const ax=rx+sign*heroW*.315,ay=mid+(i-(list.length-1)/2)*room*.33/Math.max(1,list.length-1);
        const dx=x-ax;
        lines+=`<path class="wire branch-wire ${shelfOf(m)}" data-link="${m.id}" d="M${ax} ${ay} C${ax+dx*.5} ${ay},${x-dx*.48} ${y-14},${x} ${y-14}"/>`;
        html+=journalCard(m,x,y,width,stepY-8,false,stepY<72);
      });
    });
  }
  return svg(lines)+html;
}
/* Orbit. A single, still image per planet. No links between neighbors. */
function orbitPoint(cx,cy,rx,ry,deg){
  return {x:cx+rx*Math.sin(radians(deg)),y:cy-ry*Math.cos(radians(deg))};
}
function track(cx,cy,rx,ry,cls='',shelf=''){
  const ellipse=`<ellipse class="orbit-track ${cls} ${shelf}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
  return ellipse;
}
function orbitArrows(d){
  return '<defs>'+order.map(s=>`<marker id="arrow-${s}" class="shelf-${s}" markerUnits="userSpaceOnUse" markerWidth="${d}" markerHeight="${d}" viewBox="0 0 10 10" refX="9" refY="5" orient="auto"><path class="tip-arrow" d="M0 0L10 5L0 10L2 5Z"/></marker>`).join('')+'</defs>';
}
// Continue each half-orbit past its last planet, rounding off the ends
// inside the available height, clear of the controls above and below.
function halfOrbit(cx,cy,dir,rx,ry,spread,size){
  const k=spread/ry, u=Math.sqrt(1-k*k);
  const x=cx+dir*rx*u;
  const reach=size*.5+4;
  const end=x-dir*.6*reach*rx*k/(ry*u);
  const gap=cx+dir*rx*.06,handle=cx+dir*rx*.45;
  const top=cy-spread-reach,bottom=cy+spread+reach;
  return `M${gap} ${top}C${handle} ${top} ${end} ${top} ${x} ${cy-spread}
    A${rx} ${ry} 0 0 ${dir>0?1:0} ${x} ${cy+spread}
    C${end} ${bottom} ${handle} ${bottom} ${gap} ${bottom}`;
}
// The left arc feeds the hub and the right arc leaves it. Read each
// arc in year order, even when filtering leaves only one branch.
const planet=n=>`<span class="planet">${print(n)}</span>`;
function orbText(n,width,fs,side=''){
  const label=typeFit(n.title,width,fs,Math.min(11,fs),2,'Inter');
  return `<span class="planet-caption ${side}" style="width:${px(width)};--fs:${px(label.size)}"><strong>${esc(n.title)}</strong>${eyebrow(n)}</span>`;
}
function orbitCenter(n,x,y,d,width,small,modifier=''){
  const fit=typeFit(n.title,width,small?19:clamp(20,d*.207,37),small?12.5:17,2);
  return nodeButton(n,'satellite hub '+modifier,loc(x,y,d,d)+`--ts:${px(fit.size)};`,
    planet(n)+orbText(n,width,fit.size),true);
}
function spoke(n,d,path){
  return `<g class="wire orbit-wire ${shelfOf(n)} ${d?'outgoing':'incoming'}" data-link="${n.id}"><path class="spoke" d="${path}" marker-end="url(#arrow-${n.shelf})"/></g>`;
}
function drawOrbit(ctx){
  if(mega())return orbitLibrary(ctx);
  if(ctx.compact)return phoneOrbit(ctx);
  const {w,h,cx,n,up,down,overview}=ctx;
  const heading=overview?0:42;
  const limit=clamp(3,Math.floor((h-heading)/79),9);
  const room=h-heading-8, cy=heading+room*.5;
  const lists=[up,down].map((list,i)=>overview?list:paged(list,limit,i));
  const count=Math.max(1,...lists.map(list=>list.length));
  const cw=clamp(95,w*.147,240);
  const size=clamp(24,Math.min(w*.078,room/count*.73),93);
  const center=Math.min(w*.163,room*.35,225);
  const rx=cx-size/2-(overview?20:cw+Math.max(26,w*.027));
  const spread=(room-size)/2-14,ry=spread/.76;
  let lines='',html='';
  [up,down].forEach((list,side)=>{
    if(!list.length)return;
    const sign=side?1:-1,titles=lists[side];
    if(!overview)html+=place('group-head arc-head',cx+sign*w*.246,heading*.5,null,heading,branchButton(list,side,n)+pager(side,list.length,limit,true));
    lines+=`<path class="orbit-track" d="${halfOrbit(cx,cy,sign,rx,ry,spread,size)}"/>`;
    const span=clamp(titles.length===2?.56:titles.length===3?.8:1,(titles.length-1)*(size+12)/(2*spread),1);
    titles.forEach((m,i)=>{
      const pos=titles.length===1?0:(2*i/(titles.length-1)-1)*span;
      const dy=pos*spread,x=cx+sign*rx*Math.sqrt(1-(dy/ry)**2),y=cy+dy;
      const r=center/2,ax=cx+sign*(r*Math.sqrt(1-(pos*.7)**2)+11),ay=cy+pos*r*.7;
      const bx=x-sign*(size/2+8);
      const [x1,y1,x2,y2]=side?[ax,ay,bx,y]:[bx,y,ax,ay];
      const bend=(x1+x2)/2;
      lines+=spoke(m,side,`M${x1} ${y1}C${bend} ${y1},${bend} ${y2},${x2} ${y2}`);
      const width=cw+Math.max(0,rx-Math.abs(x-cx));
      const label=orbText(m,width,clamp(12,w*.0119,17),side?'align-l':'align-r');
      html+=nodeButton(m,'satellite',loc(x,y,size,size),planet(m)+label,m.title.length>25);
    });
  });
  html+=orbitCenter(n,cx,cy,center,w*.26,false);
  return svg(orbitArrows(10)+lines)+html;
}
function phoneOrbit({w,h,cx,cy,n,up,down,overview}){
  const small=h<407;
  const head=overview?0:33,center=Math.min(w*.263,h*.217,125);
  const limit=clamp(2,Math.floor((w-8)/92),5);
  let lines='',html='';
  [up,down].forEach((list,side)=>{
    if(!list.length)return;
    const sign=side?1:-1,titles=overview?list:paged(list,limit,side);
    const controls=branchButton(list,side,n)+pager(side,list.length,limit,true);
    if(!overview)html+=place('group-head row-head arc-head',cx,side?h-head*.5:head*.5,w-28,head,controls);
    const step=Math.min(w*.40,(w-18)/titles.length);
    const size=Math.min(step*.73,(cy-center/2-head-(overview?0:small?41:53))*.75,93);
    const dx=(titles.length-1)*step/2;
    const base=head+size*.5+(overview?8:small?37:48);
    const high=side?h-base:base;
    const bend=Math.min(small?10:22,dx*.168);
    const from=Math.max(9,cx-dx-step*.34),to=w-from;
    lines+=`<path class="orbit-track" d="M${from} ${high-sign*bend*1.38} Q${cx} ${high+sign*bend*1.38} ${to} ${high-sign*bend*1.38}"/>`;
    titles.forEach((m,i)=>{
      const offset=(i-(titles.length-1)/2)*step;
      const pos=dx?offset/dx:0;
      const x=cx+offset,y=high-sign*bend*pos*pos;
      const ax=cx+center*.41*pos,ay=cy+sign*(center*.5*Math.sqrt(1-(pos*.82)**2)+7);
      const by=y-sign*(size*.5+6);
      const [x1,y1,x2,y2]=side?[ax,ay,x,by]:[x,by,ax,ay];
      const mid=(y1+y2)/2;
      lines+=spoke(m,side,`M${x1} ${y1}C${x1} ${mid},${x2} ${mid},${x2} ${y2}`);
      const tag=orbText(m,step-4,small?11:12,side?'below':'above');
      html+=nodeButton(m,'satellite',loc(x,y,size,size),planet(m)+tag,true);
    });
  });
  html+=orbitCenter(n,cx,cy,center,Math.min(196,cx-center*.5-23),true);
  return svg(orbitArrows(7)+lines)+html;
}

// Use distance along the ellipse, not just its angle. This keeps the ends of
// a wide orbit from bunching up, even when several works share one year.
function ringPositions(cx,cy,rx,ry,start,end,count,closed=false,offset=0){
  const steps=240,track=[],dist=[0];
  for(let i=0;i<=steps;i++){
    const p=orbitPoint(cx,cy,rx,ry,start+(end-start)*i/steps);
    if(i)dist.push(dist[i-1]+Math.hypot(p.x-track[i-1].x,p.y-track[i-1].y));
    track.push(p);
  }
  const gap=dist.at(-1)/(closed?count:Math.max(1,count-1));
  let k=1;
  return Array.from({length:count},(_,i)=>{
    const at=!closed&&count===1?dist.at(-1)*.5:(i+offset)*gap;
    while(k<steps&&dist[k]<at)k++;
    const t=(at-dist[k-1])/(dist[k]-dist[k-1]);
    return {x:track[k-1].x+(track[k].x-track[k-1].x)*t,
      y:track[k-1].y+(track[k].y-track[k-1].y)*t,gap};
  });
}
function orbitLibrary({w,h,cx,cy,n,up,down,linked,compact}){
  const small=compact||w<880;
  const rx=w*(compact?.262:.243),ry=h*(compact?.269:.272);
  const center=linked.size?Math.min(rx*1.08,ry*.82,compact?96:166):Math.min(rx*1.33,ry,compact?144:196);
  const outer=order.map(s=>({s,list:byYear.filter(m=>matches(m)&&m.shelf===s&&m!==n&&!linked.has(m))})).filter(g=>g.list.length);
  let lines='',html='';
  outer.forEach(({s,list},index)=>{
    const t=outer.length===1?.53:index/(outer.length-1);
    const a=w*(.341+.13*t),b=h*(.351+.118*t);
    lines+=track(cx,cy,a,b,'outer','shelf-'+s);
    const stops=ringPositions(cx,cy,a,b,0,360,list.length,true,.18+(index*.39)% .78);
    const diameter=outer.length>1?Math.min(21,Math.min(w*.13,h*.118)/(outer.length-1)*.795):Math.min(30,h*.05);
    stops.forEach(({x,y,gap},i)=>{
      const m=list[i],d=Math.min(gap*.79,diameter);
      html+=nodeButton(m,'satellite distant',loc(x,y,d,d),planet(m),true);
    });
  });
  lines+=track(cx,cy,rx,ry,'near-track');
  [up,down].forEach((list,side)=>{
    if(!list.length)return;
    const spread=list.length===1?0:clamp(37,list.length*16,79);
    const mid=compact?side?180:0:side?90:-90;
    const sign=compact?side?-1:1:side?1:-1;
    const angle=spread||1;
    const positions=compact?ringPositions(cx,cy,rx,ry,mid-sign*angle,mid+sign*angle,list.length):
      list.map((m,i)=>{
        // Space the desktop labels by height, with a clear column next to the hub.
        const arc=Math.min(.86,(list.length-1)*.232);
        const t=list.length===1?0:arc*(i*2/(list.length-1)-1);
        return {x:cx+(side?1:-1)*rx*Math.sqrt(1-t*t),y:cy+ry*t,gap:2*ry*arc/(list.length-1)};
      });
    const hx=side?w-(compact?69:113):(compact?60:100);
    html+=place('ring-branch',hx,compact?17:23,null,null,familyHead(list,side,n));
    positions.forEach(({x,y,gap},i)=>{
      const m=list[i],d=Math.min((list.length===1?Infinity:gap*.77),compact?Math.min(45,w*.111,h*.128):Math.min(69,h*.115,w*.07));
      const r=Math.hypot(x-cx,y-cy),dx=(x-cx)/r,dy=(y-cy)/r;
      const a=[cx+dx*(center/2+7),cy+dy*(center/2+7)];
      const b=[x-dx*(d/2+6),y-dy*(d/2+6)];
      lines+=spoke(m,side,`M${(side?a:b).join(' ')}L${(side?b:a).join(' ')}`);
      const room=Math.abs(x-cx)-Math.max(center/2+15,Math.min(115,rx*.31))-d*.5-16;
      const width=Math.min(141,room);
      const label=small||width<56?'':orbText(m,width,gap<32||width<82?10.5:12,side?'align-r':'align-l');
      html+=nodeButton(m,'satellite near',loc(x,y,d,d),planet(m)+label,true);
    });
  });
  const openSide=compact&&(!up.length||!down.length);
  const title=compact?Math.min(openSide?185:135,rx*(openSide?1.68:1.02)):Math.min(226,rx*.61);
  const placement=openSide?(down.length?'open-above':'open-below'):'';
  html+=compact&&h<399&&!openSide?nodeButton(n,'satellite hub',loc(cx,cy,center,center),planet(n),true):orbitCenter(n,cx,cy,center,title,compact,placement);
  return svg(orbitArrows(small?6:8)+lines)+html;
}
/* Signal Lines. The same coordinates are projected into either orientation.
   First split dense routes, then place the linked works, then fill the gaps
   in release order. This preserves every direct cover at the default zoom. */
const subgroups={
  games:{
    RPG:'chrono-trigger cyberpunk-2077 dark-souls deus-ex disco-elysium earthbound elden-ring fallout final-fantasy-vii mass-effect persona-5 the-witcher-3-wild-hunt undertale bloodborne',
    Adventure:'blade-runner-1997 snatcher outer-wilds shadow-of-the-colossus the-legend-of-zelda-breath-of-the-wild the-last-of-us alan-wake silent-hill-2',
    Action:'bioshock celeste hades half-life-2 hollow-knight system-shock'
  },
  movies:{Animation:'akira ghost-in-the-shell nausicaa-of-the-valley-of-the-wind princess-mononoke spider-man-into-the-spider-verse spirited-away'},
  books:{Manga:'akira-manga attack-on-titan-manga berserk death-note-manga ghost-in-the-shell-manga nausicaa-manga one-piece-manga'},
  tv:{Animation:'arcane attack-on-titan-anime cowboy-bebop death-note-anime cyberpunk-edgerunners ghost-in-the-shell-stand-alone-complex one-piece-anime'}
};
function category(n){
  const group=subgroups[n.shelf];
  if(!group)return '';
  const slug=n.id.split('/')[1];
  return Object.keys(group).find(key=>group[key].split(' ').includes(slug))||
    (n.shelf==='books'?'Fiction':n.shelf==='games'?'Other':'Live action');
}
function splitRoutes(group,limit,linked){
  const {s,list}=group,role=m=>category(m);
  const direct=list.filter(m=>linked.has(m));
  const labels=[...new Set(list.map(role))].filter(Boolean);
  let parts=labels.map(label=>({s,label,list:list.filter(m=>role(m)===label)}));
  parts.sort((a,b)=>b.list.length-a.list.length);
  if(parts.length>limit&&s==='games'&&limit===3){
    const other=list.filter(n=>!['Adventure','RPG'].includes(role(n)));
    parts=[...parts.filter(g=>g.label==='RPG'||g.label==='Adventure'),{s,label:'Other genres',list:other}];
  }else if(parts.length>limit&&s==='games'){
    // For two tracks, use a complete partition even if the shelf has other genres.
    const rpg=list.filter(n=>role(n)==='RPG');
    const other=list.filter(n=>role(n)!=='RPG');
    const focused=other.filter(n=>linked.has(n));
    const subtitle=other.every(n=>role(n)==='Adventure')?'Adventure':'Other genres';
    parts=[{s,label:'RPG',list:rpg},{s,label:subtitle,list:other}].filter(g=>g.list.length);
    if(focused.length>=4)parts=[];
  }
  const greatest=arr=>Math.max(0,...arr.map(g=>g.list.filter(m=>linked.has(m)).length));
  if(parts.length>=2&&parts.length<=limit&&(!direct.length||greatest(parts)<direct.length))return parts;
  // No useful subgenre metadata? Keep equal years together and label the ranges.
  const years=[...new Set((direct.length>=4?direct:list).map(n=>+n.year))];
  const bins=Math.min(limit,years.length,list.length>=26?3:2);
  if(bins<2)return [group];
  const cuts=Array.from({length:bins-1},(_,i)=>years[Math.ceil((i+1)*years.length/bins)]);
  const dates=Array.from({length:bins},()=>({s,list:[]}));
  list.forEach(n=>dates[cuts.filter(c=>n.year>=c).length].list.push(n));
  return dates.filter(g=>g.list.length).map(g=>({...g,label:shortYears(g.list)}));
}
function signalBranches({n,w,h,compact,linked}){
  const maxRoutes=compact?clamp(6,Math.floor((w-10)/60),8):clamp(6,Math.floor((h-45)/69),10);
  const family=order.map(s=>{
    const list=byYear.filter(m=>m!==n&&m.shelf===s&&matches(m)&&(mega()||linked.has(m)));
    const busy=Math.max(list.filter(m=>n.up.includes(m)).length,list.filter(m=>n.down.includes(m)).length);
    return {s,list,label:'',busy};
  }).filter(g=>g.list.length);
  let remaining=maxRoutes-family.length;
  for(const g of family.slice().sort((a,b)=>b.busy-a.busy||b.list.length-a.list.length)){
    if(remaining<1)break;
    if(g.busy<4&&g.list.length<27)continue;
    const split=splitRoutes(g,Math.min(remaining+1,g.busy>=6||g.list.length>=27&&family.length<=2?3:2),linked);
    if(split.length<2)continue;
    remaining-=split.length-1;
    g.parts=split;
  }
  return family.flatMap(g=>g.parts||[g]);
}
function signalHead(group,x,y,width,height){
  const {s,list,label}=group;
  const name=shelves[s]+(label?' · '+label:'');
  const i=registerGroup(list,name,spanYear(list)+' · '+list.length+' releases');
  return `<button class="placed route-head shelf-${s}" style="${loc(x,y,width,height)}" data-group="${i}" aria-label="Browse ${esc(name)}, ${list.length} releases">
    <b>${icon(s)}${shelves[s]}</b>${label?'<span>'+esc(label)+'</span>':''}</button>`;
}
function signalStation(m,x,y,slot,pitch,compact){
  const w=compact?Math.min(114,pitch-3):Math.min(158,slot-4);
  const h=compact?Math.min(slot-2,109):Math.min(110,pitch-8);
  const showYear=compact?h>=84:h>=72, showName=compact?h>=31:h>=40;
  const short=compact&&h<53;
  const caption=showName?(compact?(showYear?40:short?14:28):(showYear?33:25)):0;
  const ph=Math.max(19,Math.min(h-caption-(compact?4:5),compact?66:82,(w-5)*(m.shelf==='music'?1:1.39)));
  const pw=artWidth(m,ph);
  const fs=compact?clamp(9.5,w*.166,12):clamp(11,w*.11,13);
  const title=showName?`<span class="station-text" style="font-size:${px(fs)}"><strong>${esc(m.title)}</strong>${showYear?'<small>'+m.year+'</small>':''}</span>`:'';
  const style=loc(x,y,w,ph)+`--poster-w:${px(pw)};--poster-h:${px(ph)};`;
  return nodeButton(m,short?'station narrow':'station',style,`<span class="print-wrap">${print(m)}</span>${title}`,true);
}
// Give each contiguous run a small amount of room before spacing the art.
// Wider gaps have one stop per release. Coalesced stops open the full list.
function signalStops(list,from,to,linked,point,axis,pitch,compact,yearPosition){
  if(!list.length)return '';
  const span=to-from,direct=list.filter(m=>linked.has(m)),runs=[[]];
  for(const m of list){
    if(linked.has(m))runs.push([]);
    else runs.at(-1).push(m);
  }
  const reserve=runs.map(g=>Math.min(compact?15:32,g.length*(compact?6:11)));
  const total=reserve.reduce((a,b)=>a+b,0);
  const slot=Math.min(compact?89:147,(span-Math.min(total,span*(compact?.145:.19)))/Math.max(1,direct.length));
  const bonus=Math.max(0,span-direct.length*slot);
  const space=reserve.map(r=>r*(total?Math.min(1,bonus/total):0));
  const labels=compact?(slot>=86?43:slot>=55?31:slot>=33?17:0):0;
  const centers=[];
  let start=from;
  direct.forEach((m,i)=>{
    const low=start+space[i]+slot/2;
    const high=to-slot*(direct.length-i-.5)-space.slice(i+1).reduce((a,b)=>a+b,0);
    const a=clamp(low,from+span*yearPosition(m),Math.max(low,high));
    centers.push(a);
    start=a+slot/2;
  });
  let html='';
  direct.forEach((m,i)=>{
    const {x,y}=point(centers[i]-labels*.5,axis);
    html+=signalStation(m,x,y,slot,pitch,compact);
  });
  runs.forEach((run,i)=>{
    if(!run.length)return;
    const lo=i?centers[i-1]+slot*.5:from;
    const hi=i<centers.length?centers[i]-slot*.5:to;
    const length=hi-lo;
    const amount=Math.min(run.length,Math.max(1,Math.floor(length/(compact?6.75:10.5))));
    const step=length/amount;
    for(let j=0;j<amount;j++){
      const batch=run.slice(Math.floor(run.length*j/amount),Math.floor(run.length*(j+1)/amount));
      const a=lo+step*(j+.5);
      const {x,y}=point(a,axis);
      const m=batch[0],d=Math.max(4,Math.min(step*.65,compact?12:18));
      if(batch.length===1){
        html+=nodeButton(m,'quiet-stop'+(d<10?' small':''),loc(x,y,d,d),print(m),true);
      }else{
        const title=shelves[m.shelf]+' · '+spanYear(batch);
        const k=registerGroup(batch,title,'Other releases on this branch');
        const size=Math.max(7,Math.min(compact?15:20,step*.88));
        html+=`<button data-group="${k}" aria-label="${title} · ${batch.length} releases" class="placed quiet-cluster ${shelfOf(m)}" style="${loc(x,y,size,size)}">${print(m)}<b>${batch.length}</b></button>`;
      }
    }
  });
  return html;
}
function drawSignal(ctx){
  const {w,h,cx,cy,compact,n,linked}=ctx;
  const lanes=signalBranches(ctx);
  if(!lanes.length)return selectedCard(n,cx,cy,compact?w*.74:240,compact?100:h*.79,compact);
  const axisLength=compact?h:w,cross=compact?w:h;
  const L=compact?43:clamp(93,w*.091,141),R=compact?7:26;
  const origin=compact?7:35,tail=7;
  const pitch=Math.min(compact?165:124,(cross-origin-tail)/lanes.length);
  const middle=(origin+cross-tail)*.5;
  const first=middle-(lanes.length-1)*pitch/2;
  const cardW=compact?Math.min(246,w*.632):clamp(160,w*.17,256);
  const cardH=compact?clamp(61,h*.143,78):clamp(78,pitch*1.19,115);
  const gap=(compact?cardH:cardW)/2+(compact?12:Math.min(60,w*.037));
  const prior=m=>n.up.includes(m)||(!n.down.includes(m)&&+m.year<+n.year);
  const next=m=>n.down.includes(m)||(!n.up.includes(m)&&+m.year>+n.year);
  const same=lanes.flatMap(g=>g.list).filter(m=>!prior(m)&&!next(m));
  const earlier=lanes.map(g=>g.list.filter(prior)),later=lanes.map(g=>g.list.filter(next));
  const need=groups=>Math.max(1,...groups.map(list=>list.filter(m=>linked.has(m)).length));
  const a=need(earlier),b=need(later);
  const balance=compact?clamp(.31,a/(a+b),.69):clamp(.41,a/(a+b),.59);
  const pivot=L+gap+(axisLength-L-R-gap*2)*balance;
  const point=(t,v)=>compact?{x:v,y:t}:{x:t,y:v};
  const xy=(t,v)=>{const p=point(t,v);return fixed(p.x)+' '+fixed(p.y)};
  const pos=point(pivot,middle);
  let paths='',html='';
  if(!compact){
    html+=place('time-cap mono',L+(pivot-gap-L)*.5,16,null,null,'Earlier releases '+icon('arrow'));
    html+=place('time-cap mono',(pivot+gap+w-R)*.5,16,null,null,'Later releases '+icon('arrow'));
    html+=place('time-year mono',pivot,16,null,null,n.year);
    paths+=`<path class="year-rule" d="M${pivot} 34V${h-12}"/>`;
  }else{
    html+=place('time-cap mono',(w-cardW)*.25,pos.y,null,null,icon('up')+'Earlier');
    html+=place('time-cap mono',w-(w-cardW)*.25,pos.y,null,null,'Later'+icon('down'));
  }
  [earlier,later].forEach((side,dir)=>{
    const from=dir?pivot+gap:L,to=dir?axisLength-R:pivot-gap;
    const sign=dir?1:-1;
    const years=[...new Set(side.flat().map(m=>m.year))].sort();
    const yearPosition=m=>(years.indexOf(m.year)+.5)/years.length;
    lanes.forEach((group,i)=>{
      const list=side[i],v=first+i*pitch;
      const lane=v-(compact?0:Math.min(16,pitch*.18));
      const join=pivot+sign*(compact?cardH*.42:cardW*.42);
      const tip=dir?to:from,base=pivot+sign*gap;
      const end=middle+((i+.5)/lanes.length-.5)*(compact?cardW:cardH)*.78;
      const offset=sign*(compact?6:12);
      const direct=list.filter(m=>linked.has(m));
      const line=`M${xy(tip,lane)} L${xy(base,lane)} C${xy(base-offset,lane)} ${xy(join+offset,end)} ${xy(join,end)}`;
      const tone=direct.length?'active-route':list.length?'passing':'unused';
      paths+=`<g class="shelf-${group.s} ${tone}"><path class="rail" d="${line}"/>${direct.map(m=>`<path data-link="${m.id}" class="wire rail-focus" d="${line}"/>`).join('')}</g>`;
      if(!dir)html+=signalHead(group,compact?v:L*.48,compact?L*.46:lane,compact?pitch-2:L-14,compact?38:pitch-5);
      const inset=compact?2:5;
      html+=signalStops(list,from+inset,to-inset,linked,point,lane,pitch,compact,yearPosition);
    });
  });
  html+=selectedCard(n,pos.x,pos.y,cardW,cardH,true);
  if(same.length){
    const k=registerGroup([n,...same],n.year+' releases','Also released in the selected year');
    const x=pos.x+cardW*.5-5,y=pos.y-cardH*.5;
    html+=`<button class="placed count-badge" data-group="${k}" style="${loc(x,y,22,22)}" aria-label="${same.length+1} titles from ${n.year}">${same.length+1}</button>`;
  }
  return svg(paths)+html;
}
/* Media Shelf. The selected year always has its own row. Merging time
   periods never hides a direct work behind an unrelated cover or a count. */
function shelfYears(list,n,capacity,linked){
  const conflicts=row=>row.filter(m=>linked.has(m)).length-new Set(row.filter(m=>linked.has(m)).map(m=>m.shelf)).size;
  const periodRows=part=>periodGroups(part).flatMap(g=>{
    const bands=[[]];
    for(const year of new Set(g.list.map(m=>m.year))){
      const titles=g.list.filter(m=>m.year===year);
      const band=bands.at(-1);
      if(band.length&&conflicts([...band,...titles])>conflicts(band)+conflicts(titles))bands.push([]);
      bands.at(-1).push(...titles);
    }
    return bands;
  });
  const early=periodRows(list.filter(m=>+m.year<+n.year));
  const recent=periodRows(list.filter(m=>+m.year>+n.year));
  const same=list.filter(m=>m.year===n.year);
  while(early.length+recent.length+1>capacity){
    let rows,best=0,cost=Infinity;
    for(const half of [early,recent]){
      for(let i=0;i<half.length-1;i++){
        const merged=[...half[i],...half[i+1]];
        const more=conflicts(merged)-conflicts(half[i])-conflicts(half[i+1]);
        const weight=merged.length+more*200+merged.filter(m=>linked.has(m)).length*4;
        if(weight<cost){cost=weight;best=i;rows=half}
      }
    }
    rows.splice(best,2,[...rows[best],...rows[best+1]]);
  }
  return [...early,same,...recent];
}
function shelfTile(list,n,x,y,width,height,linked,small){
  if(!list.length)return '';
  const bright=list.filter(m=>m===n||linked.has(m));
  const visible=bright.length?bright:[list[0]];
  const extra=list.length>visible.length;
  const stack=small&&visible.length>1&&(visible.includes(n)||(width/visible.length<18&&height>=54));
  const step=Math.min(width/((stack?Math.ceil(visible.length/2):visible.length)+.09),181);
  const captions=!small&&step>135;
  let content='';
  visible.forEach((m,i)=>{
    const inRow=stack?Math.ceil(visible.length/2):visible.length;
    const x1=x+(i%inRow-(inRow-1)*.5)*step;
    const y1=y+(stack?(i<inRow?-1:1)*height*.225:0);
    const emphasize=m===n||linked.has(m);
    const size=Math.min(stack?height*.41:height-(small?Math.min(12,height*.29):14),emphasize?108:65)*(emphasize?1:.77);
    const room=step-(extra&&!emphasize?11:small?step<18?2.5:4:6);
    const ph=Math.min(size,room*(m.shelf==='music'?1:1.39),captions?step*.39:Infinity);
    const pw=artWidth(m,ph);
    const cw=captions&&emphasize?Math.min(step-7,228):pw;
    const style=loc(x1,y1,cw,ph)+`--poster-w:${px(pw)};--poster-h:${px(ph)};`;
    let label='';
    if(captions&&emphasize)label=`<span class="shelf-caption">${esc(m.title)}</span>`;
    const under=extra&&!emphasize&&i===0?print(list[1],'under'):'';
    content+=nodeButton(m,'shelf-tile',style,`<span class="print-wrap">${under}${print(m)}</span>${label}`,true);
    if(extra&&i===visible.length-1){
      const offset=captions&&emphasize?-cw*.5+pw:pw*.5;
      const badgeX=small?x+width*.5-6:x1+offset;
      const badgeY=small?y-height*.5+(visible.length>1?5:9):y-ph*.5+2;
      content+=countBadge(list,shelves[m.shelf]+' · '+spanYear(list),badgeX,badgeY,small?16:21,'All releases in this stack');
    }
  });
  return content;
}
function drawShelf({w,h,n,linked,compact}){
  if(!mega()&&!linked.size)return selectedCard(n,w/2,h/2,compact?w*.74:240,compact?100:h*.79,compact);
  const list=byYear.filter(m=>m===n||(mega()?matches(m):linked.has(m)));
  const columns=order.filter(s=>state.filter==='all'||s===state.filter||s===n.shelf);
  const left=compact?47:clamp(84,w*.089,147),right=compact?6:18,top=compact?37:48;
  const rows=shelfYears(list,n,clamp(compact?6:4,Math.floor((h-top)/(compact?53:60)),8),linked);
  const sharesYear=list.some(m=>m.shelf===n.shelf&&m.year===n.year&&linked.has(m));
  const bump=compact?(sharesYear?49:26):10;
  const rh=Math.min(156,(h-top-6-bump)/rows.length),cw=(w-left-right)/columns.length;
  const bottom=top+rows.length*rh+bump;
  let lines='',html=place('shelf-year mono',left*.51,top*.5,null,null,'Year '+icon('down'));
  columns.forEach((s,i)=>{
    const x=left+(i+.5)*cw;
    const group={s,list:list.filter(m=>m.shelf===s)};
    html+=group.list.length?signalHead(group,x,top*.5,cw-4,top-2):
      place('route-head empty-head shelf-'+s,x,top*.5,cw-4,top-2,`<b>${icon(s)}${shelves[s]}</b>`);
    lines+=`<rect class="column shelf-${s}" x="${x-cw*.5+1}" y="${top-2}" width="${cw-2}" height="${bottom-top+2}" rx="5"/><path class="column-top shelf-${s}" d="M${x-cw*.5+4} ${top-2}h${cw-8}"/>`;
  });
  let rowStart=top;
  rows.forEach((row,r)=>{
    const focus=row.includes(n),height=rh+(focus?bump:0),y=rowStart+height*.5;
    rowStart+=height;
    const label=spanYear(row),id=registerGroup(row,label,'All visible shelves · '+row.length+' releases');
    const dates=compact?label.split('–').join('–<br>'):label;
    html+=`<button data-group="${id}" aria-label="Browse ${label}" class="placed row-year mono ${focus?'now':''}" style="${loc(left*.5,y,left-4,height-6)}">${dates}</button>`;
    if(focus)lines+=`<rect x="5" y="${y-height*.5+1}" width="${w-right-5}" height="${height-2}" rx="7" class="shelf-now"/>`;
    if(r)lines+=`<path class="row-rule" d="M8 ${y-height/2}H${w-right}"/>`;
    columns.forEach((s,i)=>{
      const x=left+(i+.5)*cw,group=row.filter(m=>m.shelf===s);
      html+=shelfTile(group,n,x,y,cw-3,height,linked,compact);
    });
  });
  return svg(lines)+html;
}


/* Pan and zoom share one camera, including two-pointer touch gestures. */
const pointers=new Map();
let gesture=null,dragged=false,blockClick=false,hot=null,animTimer=0;
const tip=$('#tip');
function clearHover(){
  hot=null;tip.hidden=true;
  world.classList.remove('has-highlight');
  $$('.is-hot',world).forEach(el=>el.classList.remove('is-hot'));
}
function highlight(el,show=true){
  if(hot===el||dragged||!el||!layer.hidden)return;
  clearHover();
  const n=item(el.dataset.id);
  if(!n)return;
  hot=el;
  el.classList.add('is-hot');
  const wires=$$('[data-link="'+n.id+'"]',world);
  if(wires.length){
    world.classList.add('has-highlight');
    wires.forEach(w=>w.classList.add('is-hot'));
  }
  if(!show||(!el.dataset.tip&&state.zoom>=.55)||device.clientWidth<=700)return;
  const b=el.getBoundingClientRect(),p=plot.getBoundingClientRect(),e=edgeBetween(n,active());
  tip.innerHTML=eyebrow(n)+'<strong>'+esc(n.title)+'</strong><small>'+esc(n.creator)+(e?' · '+esc(e.kind):'')+'</small>';
  tip.hidden=false;
  const tw=tip.offsetWidth,th=tip.offsetHeight,ty=b.top-p.top-th-12;
  tip.style.left=px(clamp(6,b.left-p.left+(b.width-tw)/2,p.width-tw-6));
  tip.style.top=px(ty>5?ty:Math.min(p.height-th-5,b.bottom-p.top+11));
}
// Semantic zoom below fit. Compress whitespace more slowly than the
// detail level to keep a usable outline map all the way down to 1%.
const steps=[.01,.05,.10,.15,.25,.4,.55,.7,.85,1,1.25,1.5,1.75,2,2.5,3,4,5];
const minZoom=steps[0],maxZoom=steps.at(-1);
const displayScale=z=>z>=1?z:.46+.54*Math.pow(z,.81);
function zoomStep(dir){
  const choices=dir>0?steps:steps.slice().reverse();
  const target=choices.find(z=>dir*(z-state.zoom)>.0001);
  if(target)zoomAt(target,undefined,undefined,true);
}
function transform(smooth=false){
  const {zoom}=state;
  const pct=Math.round(zoom*100);
  if(!mega()&&world.dataset.overview!==String(pct<55))return draw(smooth);
  clearTimeout(animTimer);
  world.style.transition=smooth?'transform .24s cubic-bezier(.2,.7,.2,1)':'';
  const w=plot.clientWidth,h=plot.clientHeight,k=displayScale(zoom);
  state.x=clamp(-w*(k-.14),state.x,w*.86);
  state.y=clamp(-h*(k-.14),state.y,h*.86);
  world.style.transform='translate('+px(state.x)+','+px(state.y)+') scale('+k+')';
  if(smooth)animTimer=setTimeout(()=>world.style.transition='',250);
  const detail=pct<15?'ink':pct<55?'art':pct>=175?'close':'read';
  if(world.dataset.detail!==detail){
    world.dataset.detail=detail;

  }
  const indicator=$('#percent');
  const value=pct+'%';
  if(indicator.textContent!==value){
    indicator.textContent=value;
    indicator.setAttribute('aria-label','Fit map. Zoom '+value);
    indicator.title='Fit map (0) · '+value;
  }
  $('[data-action="in"]').disabled=zoom>=maxZoom;
  $('[data-action="out"]').disabled=zoom<=minZoom;
}
function zoomAt(next,x=plot.clientWidth/2,y=plot.clientHeight/2,smooth=false){
  clearHover();
  const z=clamp(minZoom,Math.round(next*10000)/10000,maxZoom);
  const ratio=displayScale(z)/displayScale(state.zoom);
  state.x=x-(x-state.x)*ratio;
  state.y=y-(y-state.y)*ratio;
  state.zoom=z;
  transform(smooth);
}
function resetCamera(){
  clearHover();
  Object.assign(state,{zoom:1,x:0,y:0});
  transform(true);
}
function point(e){
  const b=plot.getBoundingClientRect();
  return {x:e.clientX-b.left,y:e.clientY-b.top};
}
function centerAndScale(){
  const [a,b]=[...pointers.values()];
  return b?{x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,span:Math.max(10,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,span:1};
}
function markGesture(){
  gesture={...centerAndScale(),tx:state.x,ty:state.y,z:state.zoom};
}
plot.addEventListener('pointerdown',e=>{
  if(!pointers.size){blockClick=false;dragged=false}
  if(e.button!==0)return;
  pointers.set(e.pointerId,point(e));
  if(pointers.size>1){dragged=true;blockClick=true;clearHover()}
  markGesture();
});
plot.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!gesture)return;
  pointers.set(e.pointerId,point(e));
  const mid=centerAndScale(),g=gesture;
  if(!dragged && Math.hypot(g.x-mid.x,g.y-mid.y)<5)return;
  plot.setPointerCapture(e.pointerId);
  if(!dragged || hot)clearHover();
  dragged=blockClick=true;
  plot.classList.add('dragged');
  state.zoom=clamp(minZoom,g.z*mid.span/g.span,maxZoom);
  const ratio=displayScale(state.zoom)/displayScale(g.z);
  state.x=mid.x-(g.x-g.tx)*ratio;
  state.y=mid.y-(g.y-g.ty)*ratio;
  transform();
});
function releasePointer(e){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(pointers.size)markGesture();
  else{
    gesture=null;dragged=false;
    plot.classList.remove('dragged');
  }
}
window.addEventListener('pointerup',releasePointer,true);
window.addEventListener('pointercancel',releasePointer,true);
window.addEventListener('blur',()=>{
  gesture=null;dragged=false;pointers.clear();plot.classList.remove('dragged');clearHover();
});
plot.addEventListener('wheel',e=>{
  e.preventDefault();
  const {x,y}=point(e);
  const unit=e.deltaMode===1?15:e.deltaMode===2?180:1;
  const delta=clamp(-190,e.deltaY*unit,190);
  zoomAt(state.zoom*Math.exp(-delta*(e.ctrlKey?.007:.0019)),x,y);
},{passive:false});
plot.addEventListener('pointerover',e=>{
  if(e.pointerType!=='touch'&&!pointers.size)highlight(e.target.closest('[data-id]'));
});
plot.addEventListener('pointerout',e=>{if(hot&&!hot.contains(e.relatedTarget))clearHover()});
plot.addEventListener('focusin',e=>{
  if(!e.target.matches(':focus-visible'))return;
  const b=e.target.getBoundingClientRect(),p=plot.getBoundingClientRect();
  if(b.left<p.left||b.top<p.top||b.right>p.right||b.bottom>p.bottom){
    state.x+=p.left+p.width/2-b.left-b.width/2;state.y+=p.top+p.height/2-b.top-b.height/2;
    transform();
  }
  highlight(e.target.closest('[data-id]'));
});
plot.addEventListener('focusout',clearHover);
function doAction(what){
  switch(what){
    case 'in':zoomStep(1);break;
    case 'out':zoomStep(-1);break;
    case 'reset':resetCamera();break;
    case 'find':showPicker('find');break;
    case 'current':showDetails();break;
    case 'art':showArt();break;
    case 'close':back();break;
    case 'guide':showGuide();break;
  }
}
// A touch in the empty space just outside a small stop belongs to the
// closest stop. Exact target hits always take priority over this extension.
function nearbyStop(e){
  if(blockClick||!plot.contains(e.target)||!(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents))return;
  let best=null,radius=22;
  for(const el of $$('.node',world)){
    const b=el.getBoundingClientRect();
    if(!b.width||!b.height)continue;
    const d=Math.hypot(e.clientX-b.x-b.width*.5,e.clientY-b.y-b.height*.5);
    if(d<radius){best=el;radius=d}
  }
  return best;
}
document.addEventListener('click',e=>{
  if(e.target===layer){back();return}
  if(e.target.closest('a'))return;
  const btn=e.target.closest('button')||nearbyStop(e);
  if(!btn){
    if(dialog?.type==='details'&&layer.contains(e.target)&&!window.getSelection()?.toString())back();
    return;
  }
  if(btn.disabled)return;
  if(blockClick&&plot.contains(btn)&&e.detail){blockClick=false;return}
  const d=btn.dataset;
  if(d.slide!==undefined)return showGuide(+d.slide);
  if(d.look)return changeView('look',+d.look);
  if(d.mode)return changeView('mode',d.mode);
  if(d.theme)return changeView('theme',d.theme);
  if(d.filter)return changeView('filter',d.filter);
  if(d.action==='connections'){
    const list=neighbors(active()).filter(matches).sort(timeOrder);
    return openStack({list,label:'Direct connections',context:titleOf(active())+' · '+list.length+' titles'},btn);
  }
  if(d.action)return doAction(d.action);
  if(btn.id==='frameBtn')return changeView('frame',!state.frame);
  if(btn.id==='goBack')return back();
  if(d.review)return reviewLink(d.review);
  if(d.next||d.id){
    const choose=()=>selectWork(item(d.next||d.id),btn,!e.detail);
    if(dialog?.type==='details'&&history.state?.page==='details'){
      window.addEventListener('popstate',choose,{once:true});back();return;
    }
    return choose();
  }
  if(d.page!==undefined){
    state.pages[+d.page]+=Number(d.step);
    draw();
    say('Page '+(state.pages[+d.page]+1));
    if(!e.detail)($('button[data-page="'+d.page+'"][data-step="'+d.step+'"]:enabled',world)||$('button[data-page="'+d.page+'"]:enabled',world))?.focus({preventScroll:true});
  }
  if(d.group!==undefined)openGroup(+d.group,btn);
});
document.addEventListener('keydown',e=>{
  if(!layer.hidden){
    if(e.key==='Escape'||(e.altKey&&e.key==='ArrowLeft')){e.preventDefault();back();return}
    if(dialog?.type==='guide'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      const next=dialog.step+(e.key==='ArrowRight'?1:-1);
      if(next===3)finishGuide();else if(next>=0)showGuide(next);
      return;
    }
    const focusables=$('input,button:not(:disabled),a[href]',layer);
    if(e.key==='Tab'){
      const i=focusables.indexOf(document.activeElement);
      if(i===-1||(!e.shiftKey&&i===focusables.length-1)||(e.shiftKey&&i===0)){
        e.preventDefault();focusables.at(e.shiftKey?-1:0)?.focus();
      }
    }
    if(dialog?.type==='find'||dialog?.type==='group'){
      const rows=$$('.list-row',layer),idx=rows.indexOf(document.activeElement);
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();
        if(idx===0&&e.key==='ArrowUp')$('#query')?.focus();
        else rows[clamp(0,idx+(e.key==='ArrowDown'?1:-1),rows.length-1)]?.focus();
      }
      if(e.key==='Enter'&&e.target.id==='query'){e.preventDefault();rows[0]?.click()}
    }
    return;
  }
  if(e.altKey&&e.key==='ArrowLeft'){e.preventDefault();back();return}
  if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){e.preventDefault();showPicker('find');return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'){clearHover();return}
  const key={'+':'in','=':'in','-':'out','0':'reset'}[e.key];
  if(key){e.preventDefault();doAction(key)}
});
makeFilters();
refresh();
record();
maybeGuide(params.get('tour')==='1');
const observe=new ResizeObserver(()=>{
  const dims=[plot.clientWidth,plot.clientHeight,device.clientWidth].join(',');
  if(dims===lastSize)return;
  refresh({pages:false});
  if(dialog?.type==='guide')showGuide(dialog.step);
});
observe.observe(plot);
document.fonts.ready.then(()=>{syncCrumbs();draw()});
})();
