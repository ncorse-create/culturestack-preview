(() => {
'use strict';

// Works and genre tags share a renderer, but have separate directed graphs.
const cover=n=>'art/'+(n.representative||n).id+'.webp';
const jacket=n=>"--jacket:url('"+cover(n)+"');";
const matte=n=>`<span class="art-mat" style="${jacket(n)}">${print(n)}</span>`;
function print(n,extra='') {
  return `<img class="print ${extra}" draggable="false" alt="" src="${cover(n)}">`;
}

const {nodes,edges}=catalog;
const byId=new Map(nodes.map((n,i)=>[n.id,Object.assign(n,{index:i,up:[],down:[]})]));
const tags=new Map();
const item=id=>byId.get(id)||tags.get(id);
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
const hasLinks=n=>!!n&&(n.up.length>0||n.down.length>0);
// Keep the full library intact. Only the cross-media map requires an edge.
const megaWorks=byYear.filter(hasLinks);
const megaTitles=allTitles.filter(hasLinks);
// The first release in a library gives a tag its date. Cover choice stays
// independent, so the illustration can be a particularly recognizable work.
const kindNames={genre:'Genre',subgenre:'Subgenre',scene:'Scene'};
const kinds=Object.keys(kindNames);
const units={music:'album',games:'game',books:'book',movies:'film',tv:'show'};
const unitCount=(s,count)=>count+' '+units[s]+(count===1?'':'s');
const genresByShelf={};
for(const shelf of order){
  const samples=genreSamples[shelf];
  const idFor=key=>'tags/'+shelf+'/'+key;
  genresByShelf[shelf]=samples.map(([key,kind,title,releases])=>{
    const members=releases.split(' ').map(slug=>byId.get(shelf+'/'+slug));
    const representative=members[0];
    members.sort(timeOrder);
    const tag={id:idFor(key),shelf,kind,title,members,representative,year:members[0].year,
      creator:unitCount(shelf,members.length),up:[],down:[]};
    tags.set(tag.id,tag);
    return tag;
  });
  for(const [key,,,,sources] of samples){
    if(!sources)continue;
    const tag=tags.get(idFor(key));
    for(const parent of sources.split(' ')){
      const root=tags.get(idFor(parent));
      root.down.push(tag);
      tag.up.push(root);
    }
  }
  genresByShelf[shelf].forEach(g=>{g.up.sort(timeOrder);g.down.sort(timeOrder)});
}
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
 person:'<circle cx="12" cy="7.5" r="4"/><path d="M4 21v-1a8 6 0 0 1 16 0v1Z"/>',
 details:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8v6H8zM8 17h6"/>',
 genre:'<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',
 subgenre:'<path d="M2.8 5q0-2.2 2.2-2.2h6.4l9.2 9.2q1 1 0 2L14 20.6q-1 1-2 0l-9.2-9.2Z"/><circle cx="7.8" cy="7.8" r="1.1"/>',
 scene:'<path d="M4 6q7 2 14-2l1 6q1 6-4 10-7-1-9-7ZM8 10l2 1m4-1 2-1m-6 5q2 2 5-1"/>',
 rows:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
 play:'<path d="M6 4l13 8-13 8Z" fill="currentColor"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',
 pile:'<rect x="8" y="5" width="11" height="16" rx="2"/><path d="m5 18-2-12a2 2 0 0 1 2-2l9-2"/>',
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
const entry=$('#entry');
const mapNames={tree:'Influence Tree',mega:'Mega Tree',genre:'Genre Tree'};
const screenNames={work:'Work details',library:'Library',you:'You'};
const feature={music:'music/kid-a',movies:'movies/blade-runner',books:'books/dune',games:'games/dark-souls',tv:'tv/the-sopranos'};
const initialId=params.get('title');
const requested=byId.get(initialId)||nodes.find(n=>n.id.split('/')[1]===initialId);
const start=requested||item(feature.movies);
const urlMode=params.get('mode');
const initialMode=urlMode==='genre'||params.has('group')?'genre':
  urlMode==='mega'||(!urlMode&&['2','orbit'].includes(rawLook))?'mega':'tree';
const initialPage=params.get('page');
const initialShelf=order.includes(params.get('shelf'))?params.get('shelf'):'music';
const tagId=params.get('group')||initialId;
const startTag=tags.get(tagId)||tags.get('tags/'+initialShelf+'/'+tagId)||genresByShelf[initialShelf][0];
const neutralStart=initialMode==='mega'&&(!hasLinks(requested)||params.get('browse')==='1');
const state={
  screen:Object.hasOwn(screenNames,initialPage)?initialPage:rawLook||urlMode||initialId||params.has('group')?'map':'work',
  shelf:initialShelf,layout:params.get('layout')==='grid'?'grid':'grouped',work:start.id,
  look:[1,2,3,4].includes(+rawLook)?+rawLook:Math.max(1,slugs.indexOf(rawLook)),mode:initialMode,
  theme:params.get('theme')==='light'?'light':'dark',frame:params.get('frame')==='1',
  browse:neutralStart||params.get('browse')==='1',selected:neutralStart?null:initialMode==='genre'?startTag.id:start.id,
  sorted:params.get('sort')==='shelf',book:params.get('bookshelf')==='1',fromShelf:false,
  resume:false,via:null,pages:[0,0],zoom:1,x:0,y:0
};
const onMap=()=>state.screen==='map';
const mega=()=>state.mode==='mega';
const genre=()=>state.mode==='genre';
const hasOverview=()=>mega()||genre();
const browsing=()=>hasOverview()&&state.browse;
const phone=()=>device.clientWidth<=700;
const mobileInput=matchMedia('(hover: none) and (pointer: coarse)');
const phoneUI=()=>phone()||(mobileInput.matches&&Math.min(innerWidth,innerHeight)<=500);
const paperOnly=()=>onMap()&&state.mode==='tree'&&phoneUI();
const orbitAvailable=()=>hasOverview()&&!phone()&&!mobileInput.matches;
const active=()=>item(state.selected);
const desktop=()=>!phoneUI()&&!mobileInput.matches;
const canSort=()=>desktop()&&mega()&&state.look===1;
const canReadShelf=()=>desktop()&&mega()&&state.look===4&&!browsing()&&!!active();
// The old timeline remains a renderer, independent of the selected tab.
const layoutLook=()=>state.look===1&&(state.mode==='tree'&&!phoneUI()||canSort()&&state.sorted)?3:state.look;
function normalizeView(){
  if(state.look===2&&!orbitAvailable())state.look=lastSharedLook;
  if(state.mode==='tree'&&(paperOnly()||state.look===3))state.look=1;
  if(mega()&&desktop()&&state.look===3){state.look=1;state.sorted=true}
  if(mega()&&!desktop()&&state.sorted&&state.look===1)state.look=3;
  if(!canSort())state.sorted=false;
  if(!canReadShelf())state.book=false;
  if(!state.book)state.fromShelf=false;
  if(state.look!==2)lastSharedLook=state.look;
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reducedMotion.matches;
try{paused=paused||localStorage.getItem('cs.orbit.paused')==='true'}catch{}
let lastSharedLook=state.look===2?1:state.look;
const neighbors=n=>[...n.up,...n.down];
const inScope=(n,m)=>mega()||m.shelf===n.shelf;
const isRelated=(n,m)=>inScope(n,m)&&(n.up.includes(m)||n.down.includes(m));

// Walk upstream and downstream separately. Turning around at a shared
// influence would light up sibling works and eventually the entire graph.
const pathsByWork=new Map();
function influencePaths(n){
  if(pathsByWork.has(n))return pathsByWork.get(n);
  function walk(direction){
    const distance=new Map([[n,0]]);
    for(const [m,depth] of distance){
      for(const peer of m[direction]){
        if(!distance.has(peer))distance.set(peer,depth+1);
      }
    }
    return distance;
  }
  const before=walk('up'),after=walk('down');
  const indirect=new Set([...before,...after].filter(([,d])=>d>1).map(([m])=>m));
  const branches=edges.filter(e=>{
    const a=item(e.from),b=item(e.to);
    return before.has(a)&&before.has(b)||after.has(a)&&after.has(b);
  });
  const paths={before,after,indirect,branches};
  pathsByWork.set(n,paths);
  return paths;
}

function selection(){
  const n=browsing()?null:active();
  const include=m=>inScope(n,m);
  const up=n?n.up.filter(include):[],down=n?n.down.filter(include):[];
  const linked=new Set([...up,...down]);
  const paths=mega()&&n?influencePaths(n):null;
  const indirect=paths?.indirect||new Set();
  const relevant=new Set(n?[n.shelf,...[...linked,...indirect].map(m=>m.shelf)]:order);
  const columns=order.filter(s=>(mega()&&!phone()&&!mobileInput.matches)||relevant.has(s));
  const list=genre()?genresByShelf[active().shelf].filter(m=>!n||!phone()||m===n||linked.has(m)).sort(timeOrder):
    mega()?megaWorks.filter(m=>columns.includes(m.shelf)):byYear.filter(m=>m===n||linked.has(m));
  return {n,up,down,linked,indirect,paths,relevant,columns,list};
}
const creditRole={movies:'Director',tv:'Creator',games:'Developer',books:'Author',music:'Artist'};
const categoryName=n=>n.kind?kindNames[n.kind]:shelves[n.shelf];
const creditLine=n=>n.kind?n.creator+' in library':creditRole[n.shelf]+' · '+n.creator;
const marker=n=>`<span class="release-dot ${shelfOf(n)}" aria-hidden="true"></span>`;
const titleOf=n=>n.title+(namedTwice.has(n.title)?' ('+n.year+')':'');
const nameOf=n=>esc(n.title+', '+categoryName(n)+', '+(n.kind?'first in library ':'')+n.year+', '+n.creator);
const shelfOf=n=>'shelf-'+n.shelf;
const eyebrow=n=>`<span class="eyebrow ${shelfOf(n)}">${n.kind?icon(n.kind):'<span class="spot"></span>'}${categoryName(n)} · ${esc(n.year)}</span>`;
const loc=(x,y,w,h)=>`--x:${px(x)};--y:${px(y)};${w!=null?'--w:'+px(w)+';':''}${h!=null?'--h:'+px(h)+';':''}`;
const svg=content=>`<svg class="map-svg" aria-hidden="true">${content}</svg>`;
const place=(cls,x,y,w,h,content)=>`<div class="placed ${cls}" style="${loc(x,y,w,h)}">${content}</div>`;
function nodeButton(n,cls,style,content,tip=false){
  const a=active(), selected=!browsing()&&a===n;
  const rank=browsing()?'available':selected?'selected':isRelated(a,n)?'linked':
    mega()&&influencePaths(a).indirect.has(n)?'indirect':'context';
  const where=genre()?({available:'',selected:'Selected. Open details. ',linked:a?.up.includes(n)?'Root. ':'Branch. ',context:'Other group. '}[rank]):
    {available:'',selected:canReadShelf()&&!state.book?'Selected. Open Bookshelf. ':'Selected. Open details. ',linked:a?.up.includes(n)?'Source. ':'Inspired work. ',indirect:'Indirect connection. ',context:'Other release. '}[rank];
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
  const what=genre()?(side?'branches':'roots'):side?'influenced titles':'influences';
  return `<span class="pager"><button aria-label="Previous ${what}" data-page="${side}" data-step="-1" ${p===0?'disabled':''}>${icon('left')}</button><span>${compact?(p+1)+' / '+(last+1):(start+1)+'–'+Math.min(count,start+limit)+' of '+count}</span><button aria-label="Next ${what}" data-page="${side}" data-step="1" ${p===last?'disabled':''}>${icon('right')}</button></span>`;
}
function say(message){$('#live').textContent=message}
// A heading is just a label. Only a paged branch has anything else to show.
function branchHeading(list,side,visible=list){
  const label=genre()?(side?'Branches':'Roots'):side?'Inspired works':list.length===1?'Source':'Sources';
  const missing=list.filter(m=>!visible.includes(m));
  if(!missing.length)return `<span class="mono branch-name">${label}</span>`;
  const id=registerGroup(missing,label,'Outside the current page · '+titleOf(active()));
  return `<button class="mono branch-more" data-group="${id}" aria-label="${label}, show ${missing.length} more">${label}<span>+${missing.length}</span></button>`;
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
  const spacing=family==='Spectral' ? .04:.025;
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

// The distinction between shelf and catalog stays visible after the tour.
function readingKey(){
  const small=phone()||paperOnly();
  if(genre()){
    const origin=small?'above':'on the left',child=small?'below':'on the right';
    const branchKey=small?['Year','Branch']:['Branch','Year'];
    const across=small?'down':'to the right';
    const overview={
      1:['Choose a cover or open a stack. Each row starts with the earliest releases.','Year','Type'],
      2:['Genres, subgenres and scenes orbit clockwise by first release in your library.','Type','Year'],
      3:['Follow each line '+across+' by first release in your library.',...(small?['Type','Year']:['Year','Type'])],
      4:['Groups run down each column by first release in your library.','Type','Year']
    };
    const focus={
      1:['Roots '+origin+', branches '+child+'. Dates mark first releases in your library.',...branchKey],
      2:['Roots on the left, branches on the right. Each outer ring is a group type.','Type','Year'],
      3:['Lines flow from roots '+origin+' to branches '+child+'.',...(small?['Year','Branch']:['Branch','Year'])],
      4:[small?'Roots above, branches below. Select a group again for its works.':'Roots on the top shelf, branches below. Each row runs in release order.','Year','Branch']
    };
    return (browsing()?overview:focus)[layoutLook()];
  }
  if(state.book)return ['Bookshelf · Click the center cover for details or another work to follow its links.',
    ...(active().up.length&&active().down.length?['Influence','Shelf']:['Year','Influence'])];
  const axis=small?['Shelf','Year']:['Year','Shelf'];
  if(state.sorted)return ['Sorted by shelf. Read each row from earlier works on the left to later works on the right.',...axis];
  const flow=small?'Sources above, inspired works below.':'Sources on the left, inspired works on the right.';
  const time=small?'Earlier above, later below.':'Earlier on the left, later on the right.';
  if(browsing()){
    if(layoutLook()===2)return ['Each ring follows one shelf clockwise by year. Select a cover to trace its links.','Shelf','Year'];
    if(layoutLook()===1)return [time+' Select a cover to follow its branches.',...(small?['Branch','Year']:['Year','Branch'])];
    if(layoutLook()===3)return [time+' Select a work to trace its connections.',...axis];
    return ['Shelves across, years down. Select a cover to see the works connected to it.','Shelf','Year'];
  }
  if(canReadShelf()&&!state.book)return ['Click the selected cover again for Bookshelf or its title above the map for details.','Shelf','Year'];
  if(layoutLook()===1)return [flow,...(small?['Year','Influence']:['Influence','Year'])];
  if(layoutLook()===2)return ['Direct links sit inside. Other releases circle them clockwise by year.','Shelf','Year'];
  if(layoutLook()===3)return [time+(small?(mega()?' Dots mark other releases.':''):
    mega()?' Choose a dot to change the focus.':' Each branch is a direct link.'),...(mega()?axis:small?['Branch','Year']:['Year','Branch'])];
  if(!mega())return [(small?'Sources above, inspired works below.':'Read each shelf in release order. Sources sit above the works that followed.'),'Year','Influence'];
  return [small?'Years run down. Outlined covers are connected.':'Years run down each shelf. Large covers show direct links. Dashed lines follow the chain.','Shelf','Year'];
}
const more=$('#moreTools'),menu=$('#treeMenu'),zoomButtons=$('.zoom');
function syncMenu(){
  const sort=$('[data-action=sort]',menu);
  sort.hidden=!canSort();
  sort.setAttribute('aria-checked',String(state.sorted));
  more.title=state.sorted?'Tree options · Sorted by shelf':'More tree options';
  $('[data-action=bookshelf]',menu).hidden=!canReadShelf()||state.book;
  $('[data-action=current]',menu).hidden=browsing()||state.book;
  $('.shelf-details').hidden=!state.book;
  const holder=phoneUI()?menu:$('.controls');
  if(zoomButtons.parentElement!==holder){
    holder.append(zoomButtons);
    for(const btn of $$('button',zoomButtons)){
      if(phoneUI())btn.setAttribute('role','menuitem');
      else btn.removeAttribute('role');
    }
  }
}
function closeMenu(restore=false){
  if(menu.hidden)return;
  menu.hidden=true;
  more.setAttribute('aria-expanded','false');
  if(restore)more.focus({preventScroll:true});
}
function positionMenu(){
  if(menu.hidden)return;
  const host=device.getBoundingClientRect(),b=more.getBoundingClientRect();
  const left=Math.max(8,host.left+8),right=Math.min(innerWidth,host.right)-8;
  const top=Math.max(8,host.top+8),bottom=Math.min(innerHeight,host.bottom)-8;
  menu.style.maxHeight=px(bottom-top);
  const x=clamp(left,b.right-menu.offsetWidth,right-menu.offsetWidth);
  const y=b.bottom+6+menu.offsetHeight<=bottom?b.bottom+6:Math.max(top,b.top-menu.offsetHeight-6);
  menu.style.left=px(x-host.left);
  menu.style.top=px(y-host.top);
}
function menuItems(){
  return $$('button:enabled',menu).filter(el=>el.getClientRects().length);
}
function openMenu(last=false){
  closeFan();clearHover();
  menu.hidden=false;
  more.setAttribute('aria-expanded','true');
  positionMenu();
  menuItems().at(last?-1:0)?.focus({preventScroll:true});
}
function menuKey(e){
  if(menu.hidden){
    if(e.target!==more||!['ArrowDown','ArrowUp'].includes(e.key))return false;
    e.preventDefault();openMenu(e.key==='ArrowUp');return true;
  }
  if(e.key==='Tab'){closeMenu(true);return true}
  if(e.key==='Escape'){e.preventDefault();closeMenu(true);return true}
  const items=menuItems(),i=items.indexOf(document.activeElement);
  const next={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
  if(next!==undefined){e.preventDefault();items[next].focus()}
  return true;
}
window.addEventListener('scroll',positionMenu,{passive:true});
window.addEventListener('resize',positionMenu);
function syncSpin(){
  const button=$('.spin');
  button.hidden=state.look!==2;
  button.innerHTML=icon(paused?'play':'pause')+(paused?'Play':'Pause');
  button.setAttribute('aria-label',paused?'Resume orbit rotation':'Pause orbit rotation');
  button.title=button.getAttribute('aria-label');
  world.classList.toggle('paused',paused);
  if(orbitTrace)orbitTrace();
}
function syncHeader(){
  body.classList.toggle('framed',state.frame);
  if(!hasOverview())state.browse=false;
  if(onMap()&&mega()&&(!hasLinks(active())||state.browse)){
    state.browse=true;
    state.selected=null;
  }
  if(onMap())normalizeView();
  const {look,mode,theme,frame,screen}=state;
  Object.assign(body.dataset,{look,mode,screen,browse:String(browsing()),theme,sorted:String(state.sorted),bookshelf:String(state.book)});
  $('.entries').hidden=onMap();
  $('.looks').hidden=!onMap()||paperOnly();
  body.classList.toggle('paper-only',paperOnly());
  body.classList.toggle('mobile-map',onMap()&&phoneUI());
  $('.page-find').hidden=!onMap()||!phoneUI();
  shell.hidden=!onMap();
  entry.hidden=onMap();
  $$('button[data-destination]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.destination===screen));
  $$('button[data-theme]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.theme===theme));
  const frameLabel=frame?'Full canvas':'Phone frame';
  $('#frameBtn').setAttribute('aria-pressed',frame);
  $('#frameBtn').setAttribute('aria-label',frameLabel);
  $('#frameBtn').title=frameLabel;
  $('#frameBtn').innerHTML=icon(frame?'desktop':'phone')+'<span>'+frameLabel+'</span>';
  $('meta[name=theme-color]').content=theme==='dark'?'#0D0D0F':'#F5F1E8';
  if(!onMap())return;
  const {n,up,down,linked,indirect,relevant,list}=selection();
  for(const btn of $$('.looks button')){
    const key=btn.dataset.look;
    btn.hidden=paperOnly()&&key!=='1'||key==='2'&&!orbitAvailable()||
      key==='3'&&(mode==='tree'||mega()&&desktop());
  }
  $('#subtitle').hidden=phoneUI();
  $('.find').hidden=phoneUI();
  syncSpin();
  syncMenu();
  const [text,horiz,vert]=readingKey();
  $('#lookTitle').textContent=mapNames[mode];
  $('#subtitle').textContent=n&&!linked.size?
    'This work has no direct links on the '+shelves[n.shelf]+' shelf.' : text;
  document.title=lookNames[look]+' · '+mapNames[mode]+' · Culture Stack';
  $$('button[data-look]').forEach(btn=>btn.setAttribute('aria-pressed',String(look)===btn.dataset.look));
  if(state.book)document.title='Bookshelf · '+n.title+' · Mega Tree';
  const polar=look===2;
  $('#legend').innerHTML=polar?
    `<span class="legend-part"><b>◎</b>${horiz}</span><span class="legend-part"><b>↻</b>${vert}</span>`:
    `<span class="legend-part"><b>X</b>${horiz}${icon('arrow')}</span><span class="legend-part"><b>Y</b>${vert}${icon('down')}</span>`;
  $('#legend').setAttribute('aria-label',polar?'Outer rings by '+horiz+', years clockwise':'X axis '+horiz+', Y axis '+vert);
  const work=item(state.work);
  const root=active()||(hasLinks(work)?work:item(feature[work.shelf])),shelf=shelves[root.shelf];
  const heading=mega()?'All five shelves':shelf+' only';
  const scope=`<span class="phone-scope ${mega()&&!n?'':shelfOf(root)}">${icon(mega()?'web':root.shelf)}${heading}</span>`;
  const secondary=mega()?`<button class="secondary-tree" data-tree="tree" data-root="${root.id}" title="Follow only ${shelf} connections from ${esc(root.title)}">
    ${icon('tree')}<span>Influence Tree<small> · ${shelf} only</small></span>${icon('arrow')}</button>`:
    phoneUI()?'':`<button class="secondary-tree" data-tree="mega" data-all="1" data-root="${root.id}" title="Explore connections across all five shelves">
      ${icon('web')}<span>Mega Tree<small> · All shelves</small></span>${icon('arrow')}</button>`;
  const tagButtons=kinds.map(k=>`<button class="kind-key ${shelfOf(root)}" data-kind="${k}" title="Find ${kindNames[k].toLowerCase()}s">${icon(k)}${kindNames[k]}</button>`).join('');
  $('#mapLinks').innerHTML=genre()?tagButtons:scope+secondary;
  const searchLabel=genre()?'Find a group':'Find a title';
  $('.page-find').setAttribute('aria-label',searchLabel);
  $('.find').innerHTML=icon('search')+searchLabel+' <kbd>/</kbd>';
  $('.find').title=searchLabel;
  plot.setAttribute('aria-label','Drag to pan. Scroll or pinch to zoom. Select a '+(genre()?'group':'title')+' to see its connections. Select it again for details.');
  if(canReadShelf()&&!state.book)plot.setAttribute('aria-label','Click the selected cover for Bookshelf or its title in the toolbar for details.');
  $('#crumbs').setAttribute('aria-label',genre()?'Selected group':'Selected work');
  const group=mega()?order:[root.shelf];
  const symbols=group.map(s=>`<button data-search-shelf="${s}" class="shelf-${s} ${relevant.has(s)?'':'inactive'}" aria-label="${searchLabel} in ${shelves[s]}" title="${searchLabel} in ${shelves[s]}">${icon(s)}</button>`).join('');
  const sources=up.length+' source'+(up.length===1?'':'s');
  $('#scope').innerHTML=`<div class="scope-symbols">${symbols}</div><strong>${heading}</strong>`+
    (hasOverview()?'':`<span>${sources} ${icon('arrow')} ${down.length} inspired</span>`);
  $('.show-all').hidden=!hasOverview()||browsing();
  $('.show-all').title=genre()?'Show all groups on this shelf':'Deselect and show every shelf';
  const label=state.book?'Bookshelf · '+linked.size+' direct links':indirect.size?linked.size+' direct · '+indirect.size+' indirect':linked.size+(linked.size===1?' direct link':' direct links');
  const total=genre()?list.length+' groups':megaWorks.length+' titles';
  $('#miniStats').textContent=(genre()?shelf+' · ':'')+(browsing()?total:label);
  $('#summary').textContent=browsing()?total+' · '+(genre()?shelf:order.length+' shelves'):label;
  syncCrumbs();
}
function syncCrumbs(){
  const n=active(),btn=$('#goBack');
  btn.innerHTML=icon('back')+(state.book?'Back to map':'Back');
  btn.title=state.book?'Return to the selected Media Shelf map':'Back to '+(parentLabel||(mega()?(browsing()?'You':'Work details'):'Library'));
  if(mega()&&browsing()){
    $('#crumbs').replaceChildren();
    $('#crumbs').setAttribute('aria-label','All connected works');
    return;
  }
  const verb=state.resume?'Return to':'Explore';
  $('#crumbs').innerHTML=browsing()?
    `<button class="here" data-action="resume" title="${verb} ${nameOf(n)}">${icon('focus')}<span class="truncate">${verb} ${esc(n.title)}</span></button>`:
    `<button class="here ${shelfOf(n)}" data-action="current" title="Details for ${nameOf(n)}" aria-label="Details for ${nameOf(n)}"><span class="spot"></span><span class="truncate">${esc(n.title)}</span><span class="year">${n.year}</span>${icon('caret')}</button>`;
}
let lastSize='';
// Route from the rendered covers, so a caption, crowded shelf, or a
// different aspect ratio never detaches a branch from its endpoints.
let orbitTrace=null,traceFrame=0;
function stopTracing(){
  cancelAnimationFrame(traceFrame);
  orbitTrace=null;
}
function traceConnections({n,paths,compact}){
  const orbit=layoutLook()===2,signal=layoutLook()===3;
  if(!mega()||state.book||!n&&!orbit)return;
  // Signal rails and Orbit spokes already carry the direct edges.
  const links=n?paths.branches.filter(e=>!(orbit||signal)||e.from!==n.id&&e.to!==n.id):edges;
  if(!links.length)return;
  const anchors=new Map();
  for(const el of $$('.node:not(.context)',world)){
    const anchor=el.matches('.inline,.rail-tile')?el:$('.print-wrap',el)||el;
    anchors.set(el.dataset.id,anchor);
  }
  const vertical=layoutLook()===4||compact;
  function centers(){
    const rect=world.getBoundingClientRect(),scale=rect.width/world.clientWidth;
    const positions=new Map();
    for(const [id,el] of anchors){
      const b=el.getBoundingClientRect();
      positions.set(id,{x:fixed((b.left+b.width/2-rect.left)/scale),y:fixed((b.top+b.height/2-rect.top)/scale)});
    }
    return positions;
  }
  function curve(edge,points){
    const a=points.get(edge.from),b=points.get(edge.to);
    if(orbit)return `M${a.x} ${a.y}L${b.x} ${b.y}`;
    // Bow around intermediate stops when a path stays on one rail.
    if((signal||layoutLook()===4)&&Math.abs(vertical?a.x-b.x:a.y-b.y)<8){
      const shift=clamp(15,Math.hypot(a.x-b.x,a.y-b.y)*.25,compact?31:58);
      const x=(a.x+b.x)/2+(vertical?shift:0),y=(a.y+b.y)/2+(vertical?0:shift);
      return `M${a.x} ${a.y}Q${x} ${y} ${b.x} ${b.y}`;
    }
    return edgeCurve(a,b,vertical);
  }
  const points=centers();
  const markup=links.map(e=>{
    const direct=n&&(e.from===n.id||e.to===n.id);
    const peer=n&&paths.before.has(item(e.from))&&e.from!==n.id?item(e.from):item(e.to);
    const cls=n?'path-link '+(direct?'direct-path':'extended-path'):'overview-wire';
    return thread(e,curve(e,points),cls,peer);
  }).join('');
  const layer=$('.map-svg',world);
  layer.insertAdjacentHTML('beforeend',markup);
  if(!orbit)return;
  // Follow the slow CSS motion paths, never the stationary center. A
  // paused orbit and all other views need no ongoing measurements.
  const lines=$$('path.extended-path,path.overview-wire',layer);
  let last=0;
  orbitTrace=(now=0)=>{
    cancelAnimationFrame(traceFrame);
    if(!now||now-last>65){
      const positions=centers();
      lines.forEach((path,i)=>path.setAttribute('d',curve(links[i],positions)));
      last=now;
    }
    if(!paused)traceFrame=requestAnimationFrame(orbitTrace);
  };
  orbitTrace();
}

function draw(smooth=false){
  stopTracing();
  clearHover();
  closeFan();
  groups=[];
  const w=plot.clientWidth,h=plot.clientHeight,compact=phone()||paperOnly();
  if(!w||!h)return;
  lastSize=[w,h,device.clientWidth].join(',');
  const overview=!mega()&&Math.round(state.zoom*100)<55;
  world.dataset.overview=String(overview);
  const ctx={w,h,cx:w/2,cy:h/2,compact,overview,...selection()};
  const render=[null,drawTrail,drawOrbit,drawSignal,drawShelf][layoutLook()];
  const {n,linked}=ctx;
  let markup='';
  if(browsing()&&layoutLook()!==2)markup=genre()?genreOverview(ctx):catalogMap(ctx);
  else if(!hasOverview()&&!linked.size){
    markup=layoutLook()===3&&!compact?singleSignal({...ctx,h:h-52}):
      selectedCard(n,w/2,h/2-35,compact?Math.min(w-48,314):Math.min(330,w*.35),compact?116:Math.min(h-117,442),compact);
    markup+=`<div class="no-results"><button data-tree="mega" data-root="${n.id}" data-all="1">Explore Mega Tree ${icon('arrow')}</button></div>`;
  }else markup=state.book?bookshelf(ctx):render(ctx);
  world.innerHTML=markup;
  delete world.dataset.detail;
  transform(smooth);
  traceConnections(ctx);
  if(state.mode==='tree'&&layoutLook()===3)connectCovers();
}
function refresh({reset=true,pages=true}={}){
  closeMenu();
  if(pages)state.pages=[0,0];
  if(reset)Object.assign(state,{zoom:1,x:0,y:0});
  syncHeader();
  if(onMap()){
    if(entry.childElementCount)entry.replaceChildren();
    draw();
  }else{
    stopTracing();
    world.replaceChildren();
    $('#mapLinks').replaceChildren();
    renderEntry();
  }
}

/* Lightweight entry pages. All covers open the same work detail surface.
   The grouped Library alone owns the two single-shelf entry points. */
const workLink=n=>`<button data-work="${n.id}" class="library-work ${shelfOf(n)}" aria-label="Work details for ${nameOf(n)}">
  <span class="cover-space">${print(n)}</span><strong>${esc(n.title)}</strong><span class="work-credit truncate">${esc(n.creator)}</span>
</button>`;
const shelfWorks=s=>byYear.filter(m=>m.shelf===s);
function libraryPage(){
  const {shelf,layout}=state;
  const grouped=layout==='grouped';
  const works=shelfWorks(shelf),groups=genresByShelf[shelf];
  const tabs=order.map(key=>`<button class="shelf-${key}" data-library="${key}" aria-pressed="${key===shelf}">${icon(key)}${shelves[key]}</button>`).join('');
  const views=['grouped','grid'].map(v=>`<button data-layout="${v}" aria-pressed="${v===layout}" title="${v==='grid'?'Grid':'Grouped'} view">${icon(v==='grid'?'genre':'rows')}${v==='grid'?'Grid':'Grouped'}</button>`).join('');
  const links=`<nav class="library-trees" aria-label="Explore the ${shelves[shelf]} shelf">
    <button data-tree="genre" data-all="1">${icon('lineage')}<span>Genre Tree<small>Genres, subgenres &amp; scenes</small></span>${icon('right')}</button>
    <button data-tree="tree" data-root="${feature[shelf]}">${icon('tree')}<span>Influence Tree<small>Connections in ${shelves[shelf]}</small></span>${icon('right')}</button>
  </nav>`;
  const rows=grouped?groups.map(g=>`<section class="library-group">
    <button class="group-label" data-tree="genre" data-root="${g.id}" aria-label="Explore ${esc(g.title)} in Genre Tree">
      <span class="mono">${icon(g.kind)}${kindNames[g.kind]}</span><span>${esc(g.title)} ${icon('right')}</span>
    </button>
    <div class="work-row">${[g.representative,...g.members.filter(n=>n!==g.representative)].map(workLink).join('')}</div>
  </section>`).join(''):'';
  return `<div class="entry-page library-page shelf-${shelf}">
    <header class="entry-heading"><h1>Library</h1><div role="group" class="switch layouts" aria-label="Library layout">${views}</div></header>
    <div class="shelf-picker" role="group" aria-label="Media shelf">${tabs}</div>
    ${grouped?links:''}
    <div class="library-caption mono"><span>${unitCount(shelf,works.length)} · ${grouped?'Grouped':'By year'}</span>
      <button class="library-mega" data-tree="mega" data-all="1" data-root="${feature[shelf]}">${icon('web')}Mega Tree ${icon('arrow')}</button>
    </div>
    ${grouped?rows:'<div class="work-grid">'+works.map(workLink).join('')+'</div>'}
  </div>`;
}
function treePreview(n){
  // Choose direct links for the two sides, including one-sided branches.
  const preview=[n.up[0]||n.down[1],n,n.down[0]||n.up[1]];
  return `<span class="entry-constellation" aria-hidden="true">
    <svg viewBox="0 0 320 104" fill="none"><path d="M0 25H40C96 25 92 52 158 52S225 80 281 80H320M58 25C120 25 87 91 164 91M145 12C228 12 206 80 268 80"/><circle cx="96" cy="38" r="3"/><circle cx="227" cy="67" r="3"/></svg>
    ${preview.map((m,i)=>m&&preview.indexOf(m)===i?`<span class="sample-${i} ${shelfOf(m)}">${print(m)}</span>`:'').join('')}
  </span>`;
}
function megaEntryLink(n,all=false){
  all=all||!hasLinks(n);
  const sample=hasLinks(n)?n:item(feature.movies);
  return `<button class="mega-cta" data-tree="mega" data-root="${n.id}" data-all="${+all}" aria-label="Open Mega Tree${all?'':' for '+esc(n.title)}">
    <span class="mega-text"><span class="mega-kicker mono">${icon('web')}All five shelves</span>
    <strong>Mega Tree ${icon('arrow')}</strong>
    <span>${all?'Explore '+megaWorks.length+' connected works across your library.':'Trace this work across music, games, books, film and TV.'}</span></span>${treePreview(sample)}</button>`;
}
function workPage(){
  const n=item(state.work);
  const tags=genresByShelf[n.shelf].filter(g=>g.members.includes(n));
  const lane=(title,list)=>list.length?`<section class="work-lane"><h2>${title}</h2><div class="work-row">${list.map(workLink).join('')}</div></section>`:'';
  return `<div class="entry-page work-page ${shelfOf(n)}">
    <section class="work-hero" style="${jacket(n)}">
      <div class="work-poster">${print(n)}</div>
      <div class="hero-info"><span class="eyebrow">${icon(n.shelf)}${shelves[n.shelf]} · ${n.year}</span>
        <h1>${esc(n.title)}</h1><p>${esc(creditLine(n))}</p>
        <div class="tags">${tags.slice(0,3).map(g=>'<span>'+esc(g.title)+'</span>').join('')}</div>
      </div>
    </section>
    <section class="work-links"><h2>Influences</h2>${megaEntryLink(n)}</section>
    ${lane('Influenced by',n.up)}${lane('Inspired works',n.down)}
    ${!neighbors(n).length?lane('On the '+shelves[n.shelf]+' shelf',shelfWorks(n.shelf).filter(m=>m!==n).slice(0,7)):''}
  </div>`;
}
function youPage(){
  const picks=['music/in-rainbows','movies/blade-runner','games/cyberpunk-2077','books/dune','tv/twin-peaks'].map(item);
  const totals=order.map(s=>`<button class="shelf-${s}" data-library="${s}">${icon(s)}<strong>${shelves[s]}</strong><span>${shelfWorks(s).length}</span>${icon('right')}</button>`).join('');
  return `<div class="entry-page you-page">
    <header class="entry-heading"><h1>You</h1></header>
    <div class="you-layout">
      <section class="you-library"><div class="you-badge">${icon('person')}</div><div><h2>Your library</h2><p>${nodes.length} works · ${order.length} shelves</p></div>
        <div class="you-shelves">${totals}</div></section>
      <div><section class="places"><h2>Places</h2>${megaEntryLink(item('movies/blade-runner'),true)}</section>
        <section class="work-lane"><h2>Favorites</h2><div class="work-row">${picks.map(workLink).join('')}</div></section></div>
    </div>
  </div>`;
}
function renderEntry(){
  const title=screenNames[state.screen];
  const backLink=parentLabel?`<button class="entry-back" data-action="close">${icon('back')}${esc(parentLabel)}</button>`:'';
  const page=({library:libraryPage,work:workPage,you:youPage})[state.screen];
  document.title=(state.screen==='work'?item(state.work).title:title)+' · Culture Stack';
  entry.innerHTML=backLink+page();
}

// One history entry per destination. Highlights, camera, filters and view
// changes replace the current entry so Back returns to the page of origin.
let parentLabel=null;
function snapshot(){
  const {screen,shelf,layout,work,look,mode,selected,via,browse,resume,pages,zoom,x,y}=state;
  return {screen,shelf,layout,work,look,mode,selected,via,browse,resume,sorted:state.sorted,book:state.book,fromShelf:state.fromShelf,pages:[...pages],zoom,x,y};
}
function record(page='map',push=false){
  const rows=onMap()?[]:$$('.work-row',entry).map(el=>el.scrollLeft);
  const data={treePreview:4,map:snapshot(),page,parentLabel,rows,scroll:onMap()?0:entry.scrollTop};
  const url=new URL(location.href);
  if(url.protocol!=='file:'){
    const q=url.searchParams;
    for(const key of ['view','filter','group','layout','page','title','shelf','look','mode','browse','theme','frame','sort','bookshelf','menu'])q.delete(key);
    if(onMap()){
      q.set('look',state.look);
      q.set('mode',state.mode);
      if(state.sorted)q.set('sort','shelf');
      if(state.book)q.set('bookshelf','1');
      if(genre()){
        q.set('shelf',active().shelf);
        q.set('group',state.selected.split('/').at(-1));
      }else if(state.selected)q.set('title',state.selected);
      if(browsing())q.set('browse','1');
    }else{
      q.set('page',state.screen);
      if(state.screen==='work')q.set('title',state.work);
      if(state.screen==='library'){
        q.set('shelf',state.shelf);
        if(state.layout!=='grouped')q.set('layout',state.layout);
      }
    }
    if(state.theme!=='dark')q.set('theme',state.theme);
    if(state.frame)q.set('frame','1');
  }
  try{history[push?'pushState':'replaceState'](data,'',url);return true}
  catch{return false}
}
function saveMap(){
  if(layer.hidden&&history.state?.page==='map')record();
}
function navigate(next,replace=false){
  const origin=onMap()?mapNames[state.mode]:screenNames[state.screen];
  if(!replace){
    record(dialog?.type==='details'?'details':'map');
    parentLabel=dialog?.type==='details'?'Details':origin;
  }
  closeFan();
  closeDialog(false);
  Object.assign(state,{book:false,fromShelf:false,sorted:false},next);
  refresh();
  if(!onMap()){
    entry.scrollTop=0;
    entry.focus({preventScroll:true});
  }
  if(!record('map',!replace))parentLabel=null;
  if(onMap()){
    $('#goBack').focus({preventScroll:true});
    maybeGuide();
  }
  say(onMap()?mapNames[state.mode]:document.title);
}
function openMap(mode,root,all=false){
  const n=item(root)||(mode==='genre'?genresByShelf[state.shelf][0]:item(state.work));
  const neutral=mode==='mega'&&(all||!hasLinks(n));
  navigate({screen:'map',mode,selected:neutral?null:n.id,browse:neutral||all&&mode==='genre',via:null,
    work:n.kind?state.work:n.id,resume:false,look:mode==='tree'&&state.look===2?lastSharedLook:state.look});
}
function openEntry(screen,work=state.work,shelf=state.shelf){
  if(screen===state.screen&&work===state.work&&shelf===state.shelf)return;
  navigate({screen,work,shelf,browse:false});
}
// A temporary, inert copy lets the old columns recede while the focused
// map reclaims their space. It never becomes a second interactive map.
function depart(){
  if(!hasOverview()||!phone()||reducedMotion.matches||!Element.prototype.animate)return;
  $('.departing',plot)?.remove();
  const shadow=world.cloneNode(true);
  shadow.removeAttribute('id');
  shadow.inert=true;
  shadow.setAttribute('aria-hidden','true');
  shadow.className='departing';
  shadow.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
  plot.prepend(shadow);
  const motion=shadow.animate([{opacity:.56,scale:'1'},{opacity:0,scale:state.browse?'1.09':'.88'}],
    {duration:215,easing:'ease-out'});
  motion.onfinish=motion.oncancel=()=>shadow.remove();
}
function openBookshelf(){
  if(!canReadShelf()||state.book)return;
  record();
  state.book=true;
  state.fromShelf=true;
  refresh();
  if(!record('map',true))state.fromShelf=false;
  $('#goBack').focus({preventScroll:true});
  say('Bookshelf for '+active().title+'. Click the center cover for details.');
}
function leaveBookshelf(after){
  const finish=()=>{if(after)after();else focusNode()};
  if(state.fromShelf){
    window.addEventListener('popstate',finish,{once:true});
    history.back();
  }else{
    state.book=false;
    refresh();record();finish();
  }
}
function deselect(){
  if(state.book)return leaveBookshelf(deselect);
  if(!onMap()||!hasOverview()||browsing())return;
  depart();
  state.browse=true;
  state.resume=genre();
  if(mega()){state.selected=null;state.via=null}
  refresh();
  record();
  // Keep the pan/zoom layer stable when the overview replaces a focused
  // branch. Animate the new covers without scaling their hit targets.
  if(!reducedMotion.matches&&genre()){
    $$('.group-tile .print-wrap',world).forEach(el=>{
      el.animate([{opacity:.25,scale:'.87'},{opacity:1,scale:'1'}],{duration:240,easing:'ease-out'});
    });
  }
  say(genre()?'Selection cleared. All groups are visible.':'Selection cleared. All five shelves are visible. Select a work to explore its links.');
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
  $$('.linked,.indirect,.wire',world).forEach((el,i)=>{
    el.animate([{opacity:0},{opacity:1}],{duration:230,delay:50+Math.min(i,10)*11,fill:'backwards'});
  });
}
function focusNode(n=active()){
  if(!n){$('#goBack').focus({preventScroll:true});return}
  $('.node[data-id="'+n.id+'"]',world)?.focus({preventScroll:true});
}
function selectWork(n,btn,keyboard=false){
  if(!n||mega()&&!hasLinks(n))return;
  const same=!browsing()&&n===active(),fromMap=btn&&world.contains(btn);
  if(same&&(fromMap||fan.contains(btn))){
    if(canReadShelf()&&!state.book)return openBookshelf();
    return showDetails();
  }
  if(!same&&state.book)return leaveBookshelf(()=>selectWork(n,null,keyboard));
  const origin=btn&&(fromMap||fan.contains(btn))?btn.getBoundingClientRect():null;
  closeFan();
  closeDialog(false);
  if(same){focusNode();return}
  depart();
  state.via=!browsing()&&isRelated(active(),n)?state.selected:null;
  state.selected=n.id;
  state.browse=false;
  refresh();
  record();
  animateChoice(origin);
  if(keyboard)focusNode(n);
  const {up,down}=selection();
  const count=genre()?up.length+' roots, '+down.length+' branches':up.length+' sources, '+down.length+' inspired works';
  say(titleOf(n)+'. '+count+(canReadShelf()?'. Select again for Bookshelf.':'. Select again for details.'));
}
function returnToOrigin(){
  if(parentLabel){history.back();return}
  if(!onMap())return;
  // Direct links have no in-prototype predecessor. Return to their natural entry.
  if(mega())navigate({screen:neutralStart?'you':'work',work:state.work},true);
  else navigate({screen:'library',shelf:active().shelf,layout:'grouped'},true);
}
function back(){
  if(!fan.hidden)return closeFan(true);
  if(!layer.hidden){
    if(dialog?.type==='guide')return finishGuide();
    if(dialog?.type==='art'||dialog?.type==='details'){
      if(history.state?.page===dialog.type){history.back();return}
      if(dialog.type==='art')return showDetails(false);
    }
    closeDialog();return;
  }
  if(state.book)return leaveBookshelf();
  returnToOrigin();
}
function changeView(key,value){
  if(state[key]===value||key==='look'&&(paperOnly()||value===2&&!orbitAvailable()))return;
  closeFan();
  if(state.book&&(key==='look'||key==='frame'))return leaveBookshelf(()=>changeView(key,value));
  if(key==='theme'){
    state.theme=value;syncHeader();saveMap();return;
  }
  if(key==='frame'){
    state.frame=value;
    const scroll=entry.scrollTop;
    refresh({pages:false});
    entry.scrollTop=scroll;
    if(dialog?.type==='guide')showGuide(dialog.step);
    saveMap();return;
  }
  if(dialog?.type==='guide')finishGuide();
  closeDialog(false);
  state[key]=value;
  refresh();
  record();
  if(key==='look')maybeGuide();
}
function restoreVisit(saved){
  closeDialog(false);
  closeFan();
  parentLabel=saved.parentLabel;
  Object.assign(state,{book:false,fromShelf:false,sorted:false},saved.map);
  refresh({reset:false,pages:false});
  if(!onMap()){
    entry.scrollTop=saved.scroll;
    $$('.work-row',entry).forEach((row,i)=>{row.scrollLeft=saved.rows?.[i]||0});
    entry.focus({preventScroll:true});
    return;
  }
  if(saved.page==='art')showArt(false);
  else if(saved.page==='details')showDetails(false);
  else{
    if(state.look!==saved.map.look)saveMap();
    say(lookNames[state.look]+', '+(browsing()?'Overview':titleOf(active())));
  }
}
window.addEventListener('popstate',e=>{
  if(e.state?.treePreview===4)restoreVisit(e.state);
});
/* Search and the two reading surfaces. */

let restoreFocus=null,dialog=null;
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,' ').trim().toLowerCase();
function listRow(n,attr='',credit=false,linked=false){
  return `<button class="list-row${linked?' is-linked':''}" ${attr} aria-label="${nameOf(n)}">
    ${print(n,credit&&!browsing()&&n!==active()&&!isRelated(active(),n)?'dim-art':'')}<span class="row-title">${eyebrow(n)}<strong>${esc(n.title)}</strong>${credit?'<span class="list-credit truncate">'+esc(n.creator)+'</span>':''}</span>${icon('right')}</button>`;
}
function enterDialog(type,markup,focus){
  if(layer.hidden){
    closeFan();
    restoreFocus=document.activeElement;
    clearHover();
  }
  layer.hidden=false;
  shell.inert=true;
  entry.inert=true;
  $('.mast').inert=true;
  layer.dataset.type=type;
  layer.innerHTML=markup;
  const target=$(focus||'[role=dialog]',layer);
  target?.focus({preventScroll:true});
}
function closeDialog(restore=true){
  if(layer.hidden)return;
  layer.hidden=true;
  layer.replaceChildren();
  shell.inert=false;
  entry.inert=false;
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
function genreDetails(push){
  const n=active(),cover=n.representative;
  if(push){record();record('details',true)}
  dialog={type:'details',n};
  const section=(title,list,works=false)=>list.length?`<section class="connections">
    <h3>${title}<span class="mono">${list.length}</span></h3>
    ${list.map(m=>listRow(m,(works?'data-work':'data-next')+'="'+m.id+'"',false,m.id===state.via)).join('')}
  </section>`:'';
  enterDialog('inspector',`<section class="panel" role="dialog" aria-modal="true" aria-labelledby="detail-title" tabindex="-1">
    <div class="panel-top"><button class="prev-item" data-action="close">${icon('back')}Back to Genre Tree</button>${closeBtn()}</div>
    <div class="panel-content">
      <div class="item-head">
        <button class="inspect-art" data-action="art" aria-label="Open artwork for ${nameOf(cover)}">${print(n)}<span>${icon('expand')}</span></button>
        <div>${eyebrow(n)}<h2 id="detail-title">${esc(n.title)}</h2><p class="byline">${esc(creditLine(n))}</p></div>
      </div>
      <p class="return-hint">Cover · ${esc(cover.title)} · ${esc(cover.creator)}</p>
      <div class="genre-first"><span class="mono">First in your library</span>
        <button data-work="${n.members[0].id}"><strong>${esc(n.members[0].title)}</strong>${n.year} ${icon('right')}</button>
      </div>
      ${section('Roots',n.up)}${section('Branches',n.down)}${section('In your library',n.members,true)}
    </div>
  </section>`);
}
function showDetails(push=true){
  if(genre())return genreDetails(push);
  const n=active(),via=item(state.via);
  const {up,down,linked}=selection();
  const edge=edgeBetween(n,linked.has(via)?via:[...linked][0]);
  if(push){record();record('details',true)}
  dialog={type:'details',n,edge};
  const side=(list,title)=>`<section class="connections"><h3>${title}<span class="mono">${list.length}</span></h3>${list.length?list.map(m=>listRow(m,'data-next="'+m.id+'"',false,edgeBetween(n,m)===edge)).join(''):'<p class="none">No titles listed.</p>'}</section>`;
  const why=edge?`<section class="note">${reviewControl(edge)}</section>`:'';
  enterDialog('inspector',`<section class="panel" role="dialog" aria-modal="true" aria-labelledby="detail-title" tabindex="-1">
    <div class="panel-top"><button class="prev-item" data-action="close">${icon('back')}Back to ${mega()?'Mega Tree':'tree'}</button>${closeBtn()}</div>
    <div class="panel-content">
      <div class="item-head">
        <button class="inspect-art" data-action="art" aria-label="Open artwork for ${nameOf(n)}">${print(n)}<span>${icon('expand')}</span></button>
        <div>${eyebrow(n)}<h2 id="detail-title">${esc(n.title)}</h2><p class="byline">${esc(creditLine(n))}</p></div>
      </div>
      <p class="return-hint">${mega()?'All shelves':shelves[n.shelf]+' only'} · ${phone()?'Tap':'Click'} the cover to enlarge it or the background to return.</p>
      <button class="inspect-work" data-work="${n.id}">${icon('details')}Work details ${icon('right')}</button>
      ${why}
      ${side(up,'Influenced by')}${side(down,'Inspired works')}
    </div>
  </section>`);
}
function showArt(push=true){
  const n=active().representative||active();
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
// Searching another shelf changes the root, never the scope of its links.
function showPicker(filter='all'){
  const tagSearch=genre();
  const filters=tagSearch?kinds:order;
  const source=tagSearch?genresByShelf[active().shelf].slice().sort((a,b)=>a.title.localeCompare(b.title,'en')):mega()?megaTitles:allTitles;
  dialog={type:'find',filter:filters.includes(filter)?filter:'all'};
  const choices=['all',...filters].map(k=>{
    const label=tagSearch?icon(k)+kindNames[k]:'<span class="spot"></span>'+shelves[k];
    return `<button data-search-filter="${k}" class="${tagSearch?shelfOf(active()):'shelf-'+k}">${k==='all'?'All':label}</button>`;
  }).join('');
  const label=tagSearch?'Find a group':'Find a title';
  enterDialog('picker',`<section class="panel picker" role="dialog" aria-modal="true" aria-label="${label}" tabindex="-1">
    <div class="panel-top"><label class="search-box">${icon('search')}<input id="query" type="search" placeholder="${tagSearch?'Group, work or creator':'Title, creator, shelf or year'}" aria-label="${label}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>${closeBtn()}</div>
    <div class="search-filters" role="group" aria-label="Filter search by ${tagSearch?'group type':'shelf'}">${choices}</div>
    <div class="results"></div></section>`,'#query');
  const input=$('#query'),results=$('.results',layer);
  input.oninput=()=>{
    const q=clean(input.value),parts=q.split(' ');
    const hits=source.filter(n=>{
      if(dialog.filter!=='all'&&dialog.filter!==(n.kind||n.shelf))return false;
      const fields=[n.title,n.creator,categoryName(n),n.year];
      if(n.kind)fields.push(...n.members.map(m=>m.title+' '+m.creator+' '+m.year));
      const text=clean(fields.join(' '));
      return parts.every(word=>text.includes(word));
    });
    if(q)hits.sort((a,b)=>Number(clean(b.title).startsWith(q))-Number(clean(a.title).startsWith(q)));
    $$('[data-search-filter]',layer).forEach(el=>el.setAttribute('aria-pressed',el.dataset.searchFilter===dialog.filter));
    const scope=tagSearch?shelves[active().shelf]:mega()?'All connections':'Same-shelf links';
    results.innerHTML=`<p class="list-label mono" role="status">${hits.length} ${tagSearch?'group':'title'}${hits.length===1?'':'s'} · ${scope}</p>`+
      (hits.length?hits.map(n=>listRow(n,'data-next="'+n.id+'"',true)).join(''):'<p class="nothing">No matches. Try another search.</p>');
    results.scrollTop=0;
  };
  input.oninput();
}

/* The same fan opens from a touch, a keyboard or a hover. Its cards stay
   inside the board, independent of the map's current scale and pan. */
const fan=$('#fan');
let spread=null,openDelay,closeDelay;
function closeFan(restore=false){
  clearTimeout(openDelay);
  clearTimeout(closeDelay);
  if(!spread)return;
  const {anchor}=spread;
  anchor.removeAttribute('aria-expanded');
  if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});
  spread=null;
  fan.hidden=true;
  fan.replaceChildren();
}
function fanHint(btn){
  if(!spread||!btn)return;
  const n=item(btn.dataset.next);
  $$('.fan-card',fan).forEach(card=>card.classList.toggle('raised',card===btn));
  $('.fan-note',fan).textContent=titleOf(n)+' · '+creditLine(n);
}
function fanPage(page=0,focus=false){
  const {anchor,group,limit}=spread;
  const {list,label}=group;
  const pages=pageCount(list,limit);
  spread.page=(page+pages)%pages;
  const start=spread.page*limit;
  const items=list.slice(start,start+limit);
  const {n,linked}=selection();
  const arrow=(step,key)=>`<button data-turn="${step}" aria-label="${step<0?'Previous':'Next'} ${genre()?'groups':'works'}">${icon(key)}</button>`;
  const nav=pages<2?'':`${arrow(-1,'left')}<span class="mono">${spread.page+1} / ${pages}</span>${arrow(1,'right')}`;
  fan.hidden=false;
  fan.style.width=px(Math.max(300,Math.min(limit*118+30,fan.parentNode.clientWidth-12)));
  fan.innerHTML=`<div class="fan-top"><strong class="truncate">${esc(label)}</strong>${nav}<button data-action="closeFan" aria-label="Close fan">${icon('close')}</button></div>
    <div class="fan-cards">${items.map((m,i)=>{
      const turn=(i-(items.length-1)*.5)*Math.min(7,22/items.length);
      const bright=!n||n===m||linked.has(m);
      const role=m.kind?categoryName(m):n===m?'Selected':linked.has(m)?n.up.includes(m)?'Source':'Inspired':n?'Other release':shelves[m.shelf];
      return `<button class="fan-card ${shelfOf(m)} ${bright?'':'muted'}" data-next="${m.id}" style="--tilt:${turn}deg;--lift:${px(Math.abs(turn)*.75)}" aria-label="${role}. ${nameOf(m)}">
        <span class="fan-art">${print(m)}</span>
        <span class="fan-meta">${categoryName(m)} · ${m.year}</span>
        <strong>${esc(m.title)}</strong><small class="truncate">${esc(m.creator)}</small>
      </button>`;
    }).join('')}</div>
    <div class="fan-note">${esc(group.context||label)}</div>`;
  const a=anchor.getBoundingClientRect(),b=fan.parentNode.getBoundingClientRect();
  const x=a.left+a.width/2-b.left-fan.offsetWidth/2,above=a.top-b.top-fan.offsetHeight-7;
  const y=above>=6?above:a.bottom-b.top+7;
  fan.style.left=px(clamp(5,x,b.width-fan.offsetWidth-6));
  fan.style.top=px(clamp(5,y,b.height-fan.offsetHeight-6));
  if(focus)$('.fan-card',fan).focus({preventScroll:true});
}
function openFan(group,anchor,hover=false,focus=false){
  if(!group?.list.length||!layer.hidden||!anchor.isConnected)return;
  if(spread?.anchor===anchor){
    if(hover)return;
    if(!spread.hover)return closeFan();
    spread.hover=false;
    clearTimeout(closeDelay);
    if(focus)$('.fan-card',fan).focus();
    return;
  }
  closeFan();
  clearHover();
  const limit=Math.min(group.list.length,clamp(3,Math.floor((fan.parentNode.clientWidth-24)/104),7));
  const {n,linked}=selection();
  const rank=m=>m===n?0:linked.has(m)?1:2;
  const list=n?group.list.slice().sort((a,b)=>rank(a)-rank(b)):group.list;
  spread={group:{...group,list},anchor,limit,hover,page:0};
  anchor.setAttribute('aria-expanded','true');
  fan.setAttribute('aria-label',group.label);
  fanPage(0,focus);
}
function queueFan(e){
  if(!menu.hidden||e.pointerType==='touch'||pointers.size||dragged||spread&&!spread.hover)return;
  const anchor=e.target.closest('[data-group]');
  if(!anchor||anchor.contains(e.relatedTarget))return;
  clearTimeout(openDelay);
  openDelay=setTimeout(()=>{
    if(!pointers.size&&!dragged&&anchor.matches(':hover'))openFan(groups[anchor.dataset.group],anchor,true);
  },255);
}
function leaveFan(e){
  const anchor=e.target.closest('[data-group],#fan');
  if(!anchor||anchor.contains(e.relatedTarget))return;
  clearTimeout(openDelay);
  clearTimeout(closeDelay);
  if(spread?.hover)closeDelay=setTimeout(()=>{
    if(spread?.hover&&!fan.matches(':hover')&&!spread.anchor.matches(':hover'))closeFan();
  },340);
}
fan.addEventListener('pointerover',e=>{
  clearTimeout(closeDelay);
  if(e.pointerType!=='touch')fanHint(e.target.closest('.fan-card'));
});
fan.addEventListener('pointerout',leaveFan);
fan.addEventListener('focusin',e=>{
  if(spread)spread.hover=false;
  fanHint(e.target.closest('.fan-card'));
});
fan.addEventListener('focusout',e=>{
  if(e.relatedTarget&&!fan.contains(e.relatedTarget)&&e.relatedTarget!==spread?.anchor)closeFan();
});
let swipeX=null;
fan.addEventListener('touchstart',e=>swipeX=e.touches[0].clientX,{passive:true});
fan.addEventListener('touchend',e=>{
  const diff=swipeX-e.changedTouches[0].clientX;
  if(spread&&swipeX!==null&&Math.abs(diff)>45&&spread.group.list.length>spread.limit)fanPage(spread.page+Math.sign(diff));
  swipeX=null;
},{passive:true});

// A real cover leads each stack. In Genre Tree the top cover must
// correspond to the visible caption, even when the stack spans years.
function stackMark(list,front){
  const sample=list.length<4?[...list]:[list[0],list[Math.floor(list.length*.5)],list.at(-1)];
  if(front){
    const i=sample.indexOf(front);
    if(i!==-1)sample[i]=sample[1];
    sample[1]=front;
  }
  return `<span class="stack-mark art-stack" aria-hidden="true">${sample.map(m=>print(m)).join('')}</span>`;
}
function stackButton(list,label,x,y,w,h,context='',cls='',front){
  const id=registerGroup(list,label,context);
  return `<button class="placed stack-button ${cls}" style="${loc(x,y,w,h)}" data-group="${id}" aria-label="Fan out ${esc(label)}, ${list.length} ${genre()?'groups':'titles'}">${stackMark(list,front)}</button>`;
}

/* Three short, replayable cards per view and mode. No analytics or server state. */
const seen=new Set();
const tourKey=()=>'cs.tree-guide.v3.'+state.look+'.'+state.mode+(state.book?'.bookshelf':'');
function maybeGuide(force=false){
  if(!onMap()||dialog||params.get('tour')==='0')return;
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
  const vertical=phoneUI(), full=mega();
  if(state.book)return [
    ['Read across shelves','The center cover is your selection. Each shelf shows direct connections across media, in release order.'],
    ['Follow a connection','Click a neighboring cover to return to the map with that work selected.'],
    ['Open the work','Click the center cover for details. Back to map returns to the selected Media Shelf.']
  ];
  const source=vertical?'above':'on the left',effect=vertical?'below':'on the right';
  const action=vertical?'Tap':'Click';
  if(genre()){
    const view={
      1:'One cover stands for a genre, subgenre or scene. Read each row from left to right by its first release in your library.',
      2:'From the inside out, rings hold genres, subgenres and scenes. Pause the outer groups or zoom in for a closer look.',
      3:'Follow the lines '+(vertical?'down':'from left to right')+'. Each line is a type of group, ordered by first release in your library.',
      4:'Read down the genre, subgenre and scene columns. The date is the earliest release in your library.'
    }[layoutLook()];
    const explore=layoutLook()===2?'Dots mark other groups. Hover for names.':
      layoutLook()===3&&!vertical?'Dots on the year line open other groups with the same first year.':
      vertical?'Tap a stack and swipe through the fan.':'Hover over a stack to see its groups.';
    const directions=layoutLook()===4?'Roots sit on the upper shelf, branches below.':
      'Roots sit '+source+', branches '+effect+'.';
    return [
      ['Read the '+shelves[active().shelf]+' shelf',view],
      ['Follow a branch',action+' a group to focus. '+directions+' '+explore],
      ['See the works inside',action+' the selected cover again for the group’s works and connections. Show all brings every group back.']
    ];
  }
  const first={
    1:`Sources sit ${source}. Works they inspired sit ${effect}. Follow a thread to a cover.`,
    2:'Choose a planet to bring it to the center. Sources sit on the left and inspired works on the right. Pause the rings any time.',
    3:`Read ${vertical?'down':'from left to right'} through time. ${full?'Busy shelves split into labeled branches.':'Follow the branches from sources to the works they inspired.'}`,
    4:full?(vertical?'Years run down. Choose The Handmaid’s Tale and only the Books and TV shelves stay in view.':'Each column is a shelf. Years run down. Follow the outlines to see which works are connected.'):
      'Read each row in release order. The top row holds sources, the bottom row holds works the selection inspired.'
  };
  const scope=full?'Mega Tree shows works with links across five shelves.':'Influence Tree stays on one shelf.';
  const fanText=vertical?'Tap a stack to spread out its covers. Swipe to see more.':'Hover over a stack to preview the works inside.';
  const second={
    1:full?['Follow the trail','Large covers show direct links. Dashed lines lead to smaller covers farther along the chain. '+fanText]:
      ['Read the connections',vertical?'Tap any cover to follow its branch. More works wrap onto another row. Pinch to zoom in.':'Follow a thread to a cover. When a branch needs another page, use the arrows or the + button to see the rest.'],
    2:['Explore the rings','Large planets are direct links. Highlighted dots and dashed lines trace indirect links. Hover for a title or click a dot to explore.'],
    3:!vertical?['Explore the same year','Dots on the year line are other '+(full?'releases, colored by shelf.':'works on this shelf.')+' Hover for a title or click to make it the focus.']:
      full?['Pick another release','Bright dots trace indirect links. Tap a faint ring to spread out its covers, or zoom in to separate the dots.']:
      ['Follow a connection','Each branch leads to a related work. Tap its cover to see which works shaped it and what it inspired.'],
    4:full?['Follow the color','Shelf colors trace connected works. Gray covers sit outside this chain. '+fanText]:
      ['Follow a connection',action+' a cover to bring its sources and the works it inspired onto the shelves.']
  }[layoutLook()];
  const reset=full?' Show all or '+(vertical?'tapping':'clicking')+' empty space clears the selection.':' In details, open the artwork or '+action.toLowerCase()+' the background to return.';
  return [
    [full?'Follow links across media':'Explore one shelf',canSort()&&!state.sorted?'Follow connections across all five shelves. Open the three dots and choose Sort by shelf to arrange works in rows.':scope+' '+first[layoutLook()]],
    second,
    full&&desktop()&&state.look===4?['Open Bookshelf','Click once to highlight connections. Click the selected cover again for Bookshelf. Its title in the toolbar opens details.']:
    [vertical?'Explore in two taps':'Explore in two clicks',action+(full?' to enlarge direct links and trace indirect ones.':' a work to highlight its links.')+' '+action+' again for details.'+reset]
  ];
}
function yearDemo(){
  let work=item('games/portal');
  let peers=(mega()?['music/in-rainbows','tv/mad-men']:['games/bioshock','games/mass-effect']).map(item);
  if(genre()){
    // Use an actual shared first-release year from the current shelf.
    const list=genresByShelf[active().shelf];
    const nearby=m=>list.filter(t=>m!==t&&m.year===t.year&&!isRelated(m,t));
    work=list.find(m=>nearby(m).length>=2)||list.find(m=>nearby(m).length);
    if(!work)return genreDemo();
    peers=nearby(work);
  }
  const [above,below]=yearSides(work,peers);
  const stop=m=>m?`<span class="demo-year-stop">${marker(m)}<small>${esc(m.title)}</small></span>`:'<span></span>';
  return `<div class="demo demo-year ${shelfOf(work)}" aria-hidden="true">
    ${stop(above[0])}${print(work)}<b class="mono">${work.year}</b>${stop(below[0])}
  </div>`;
}
function shelfDemo(){
  // This chain, including its indirect links, stays on Books and TV.
  const rows=[item('books/nineteen-eighty-four'),item('books/the-handmaids-tale'),item('tv/the-handmaids-tale-tv')];
  const labels=order.map((s,i)=>{
    const keep=s==='tv'||s==='books',shift=s==='books'?-125:-75;
    return `<div class="demo-band shelf-${s} ${keep?'keep':'leave'}" style="left:${i*20}%;--shift:${shift}%">
      <span>${icon(s)}</span>${rows.map((m,r)=>m.shelf===s?`<span class="demo-book ${r===1?'chosen':''}" style="top:${29+28*r}%">${print(m)}</span>`:'').join('')}</div>`;
  }).join('');
  return `<div class="demo focus-demo" aria-hidden="true">${labels}</div>`;
}
function genreDemo(){
  const vertical=layoutLook()===4||layoutLook()===3&&phone();
  const list=genresByShelf[active().shelf];
  const rows=kinds.map(kind=>{
    const groups=list.filter(m=>m.kind===kind).sort(timeOrder);
    const sample=[groups[0],groups[Math.floor(groups.length/2)],groups.at(-1)];
    return `<span class="demo-route">
      <strong>${icon(kind)}${kindNames[kind]}</strong>
      ${sample.map((m,i)=>`<span class="demo-stop" style="--delay:${i*.34}s">${print(m)}<small>${m.year}</small></span>`).join('')}
    </span>`;
  });
  return `<div aria-hidden="true" class="demo tag-demo ${shelfOf(active())} ${vertical?'columns':''}">${rows.join('')}</div>`;
}
function guidePicture(step){
  if(step===0&&genre()&&layoutLook()!==2)return genreDemo();
  if(step===0&&layoutLook()===4&&mega()&&phone())return shelfDemo();
  const tag=genre()&&genresByShelf[active().shelf].find(g=>g.up.length&&g.down.length);
  const samples=genre()?[tag.up[0],tag,tag.down[0]]:(mega()?['books/do-androids-dream-of-electric-sheep','movies/blade-runner','games/cyberpunk-2077']:['movies/metropolis','movies/blade-runner','movies/ex-machina']).map(item);
  const orbit=layoutLook()===2,shelf=layoutLook()===4;
  if(step===2)return `<div aria-hidden="true" class="demo tap-demo ${shelfOf(samples[1])}">${print(samples[1])}<b>${icon('focus')}</b>${icon('arrow')}<div>${print(samples[1])}${icon('expand')}</div></div>`;
  if(step===1&&layoutLook()===3&&!phone())return yearDemo();
  if(step===1&&!orbit&&(genre()||mega())){
    const signal=mega()&&layoutLook()===3;
    const key=signal?`<div class="icon-key">${marker(samples[0])} One release <span class="demo-ring">${marker(samples[1])}</span> Several releases</div>`:
      mega()?`<div class="icon-key">${print(item('books/dune'),'dim-art')} Other release</div>`:'';
    const group=genre()?samples:signal||shelf?['movies/goodfellas','movies/seven','movies/the-matrix'].map(item):
      [samples[0],item('movies/ex-machina'),samples[2]];
    const trigger=signal?`<span class="demo-ring">${marker(group[0])}</span>`:stackMark(group);
    return `<div aria-hidden="true" class="demo fan-demo">
      <div class="stack-demo">${trigger}</div>${icon('arrow')}
      <div class="preview-demo">${group.map((m,i)=>`<div class="${shelfOf(m)}" style="--angle:${(i-(group.length-1)*.5)*11}deg;--index:${i}">${print(m)}<small>${m.year}</small></div>`).join('')}</div>
      ${key}
    </div>`;
  }
  const vertical=phone()||shelf;
  const positions=shelf&&mega()?[[50,18],[70,50],[30,82]]:shelf&&!phone()?[[70,22],[26,50],[70,78]]:vertical?[[50,18],[50,50],[50,82]]:[[18,50],[50,50],[82,50]];
  let lines='';
  if(shelf){
    const cols=mega()?order:[samples[1].shelf];
    lines+=cols.map((s,i)=>`<rect class="shelf-${s}" x="${(i*100/cols.length)+1}" y="0" width="${100/cols.length-2}" height="100" fill="var(--shelf)" opacity=".095"/>`).join('');
    lines+=mega()||phone()?'<path d="M0 34H100M0 66H100" stroke="var(--line2)" stroke-dasharray="3 5"/>':'<path d="M46 0V100M46 50H100" stroke="var(--line2)"/>';
  }else if(orbit){
    lines='<ellipse cx="50" cy="50" rx="32" ry="31" stroke="var(--line2)"/><ellipse cx="50" cy="50" rx="44" ry="44" stroke="var(--line2)" stroke-dasharray="3 5"/>';
  }
  if(layoutLook()===3){
    lines=`<g transform="${vertical?'matrix(0 1 1 0 0 0)':''}"><path d="M0 50H100" stroke="var(--movies)"/><path d="M0 22H21Q34 22 48 50" stroke="var(--${samples[0].shelf})"/><path d="M53 50Q67 78 85 78H100" stroke="var(--${samples[2].shelf})"/></g>`;
  }else if(!shelf){
    lines+=`<path d="M${positions[0].join(' ')}L50 50" stroke="var(--${samples[0].shelf})" stroke-dasharray="4 4"/><path d="M50 50L${positions[2].join(' ')}" stroke="var(--${samples[2].shelf})"/>`;
  }
  let art=samples.map((m,i)=>{
    const role=genre()?categoryName(m):mega()?shelves[m.shelf]:['Source','Selected','Inspired'][i];
    return `<span class="example ${shelfOf(m)} ${i===1?'example-main':'demo-link'}" style="left:${positions[i][0]}%;top:${positions[i][1]}%">${print(m)}<b>${m.year}</b><em>${role}</em></span>`;
  }).join('');
  if(step===1&&orbit)art+=(genre()?samples:order).map((s,i)=>`<span class="demo-orb" style="--start:${i*20}%">${marker(genre()?s:nodes.find(m=>m.shelf===s))}</span>`).join('');
  return `<div aria-hidden="true" class="demo ${orbit?'round':''} ${vertical?'upright':''} ${shelf?'demo-shelf':''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${art}</div>`;
}
function showGuide(step=0){
  const [heading,copy]=slides()[step];
  dialog={type:'guide',step};
  const dots=[0,1,2].map(i=>`<button class="page-dot" data-slide="${i}" aria-label="Slide ${i+1}" aria-pressed="${step===i}"></button>`).join('');
  enterDialog('guide',`<section class="panel walkthrough" role="dialog" aria-modal="true" aria-labelledby="explanation" aria-describedby="guide-copy" tabindex="-1">
    <header class="panel-top"><p class="mono">${lookNames[state.look]} · ${mapNames[state.mode]}</p>${closeBtn()}</header>
    ${guidePicture(step)}
    <div class="instruction"><h2 id="explanation">${esc(heading)}</h2><p id="guide-copy">${esc(copy)}</p></div>
    <footer><button class="skip" ${step?'data-slide="'+(step-1)+'"':'data-action="close"'}>${step?'Previous':'Skip'}</button>
      <div class="dots" aria-label="Step ${step+1} of 3">${dots}</div>
      <button class="continue" ${step===2?'data-action="close"':'data-slide="'+(step+1)+'"'}>${step===2?'Got it':'Next '+icon('arrow')}</button>
    </footer>
  </section>`);
}

/* Keep the three tag types distinct. Bucket only adjacent first-release
   years. A single cover selects directly and overlapping covers fan out. */
function yearBuckets(list,limit){
  const years=[...new Set(list.map(m=>m.year))];
  const bins=years.map(year=>list.filter(m=>m.year===year));
  while(bins.length>limit){
    let index=0,cost=Infinity;
    for(let i=0;i<bins.length-1;i++){
      const a=bins[i],b=bins[i+1];
      const score=(a.length+b.length)*3+Math.sqrt(+b.at(-1).year-+a[0].year);
      if(score<cost){cost=score;index=i}
    }
    bins.splice(index,2,[...bins[index],...bins[index+1]]);
  }
  return bins;
}
function typeHead(list,kind,x,y,w,h){
  const name=kindNames[kind]+'s';
  return place('type-head '+shelfOf(list[0]),x,y,w,h,icon(kind)+name);
}
function groupTile(list,x,y,w,h,year=false){
  if(!list.length)return '';
  const n=list[0],stack=list.length>1;
  const date=year&&h>=105;
  const rows=h>=63?2:1;
  const size=clamp(10,Math.min(h*.12,w*.12),15);
  const textH=rows*size*1.16+(date?17:0)+8;
  const ph=Math.max(20,Math.min(h-textH,(w-8)*(stack? .57:1)/(n.shelf==='music'?1:.69),148));
  const pw=artWidth(n,ph);
  const height=ph+textH;
  const style=loc(x,y,w,height)+`--poster-w:${px(pw)};--poster-h:${px(ph)};--fs:${px(size)};--rows:${rows};`;
  if(stack){
    const label=kindNames[n.kind]+'s · '+spanYear(list);
    const id=registerGroup(list,label,'First release in your library');
    return `<button class="placed group-tile tag-fan stack-button ${shelfOf(n)}" style="${style}" data-group="${id}" aria-label="Fan out ${list.length} ${esc(label)}">
      <span class="print-wrap">${stackMark(list,n)}</span><strong>${esc(n.title)}</strong>${date?'<small class="mono">'+shortYears(list)+'</small>':''}</button>`;
  }
  return nodeButton(n,'group-tile',style,
    `<span class="print-wrap">${print(n)}</span><strong>${esc(n.title)}</strong>${date?'<small class="mono">'+n.year+'</small>':''}`,true);
}
function genreOverview({w,h,cx,compact,list}){
  const type=k=>list.filter(g=>g.kind===k);
  const paper=state.look===1,signal=state.look===3;
  let html='',lines='';
  if(paper){
    const pitch=h/kinds.length;
    const header=compact?30:34;
    const limit=clamp(3,Math.floor((w-10)/(compact?90:143)),9);
    kinds.forEach((k,i)=>{
      const lane=type(k);
      const bins=yearBuckets(lane,limit);
      const start=i*pitch,step=Math.min((w-12)/bins.length,compact?151:242);
      html+=place('tag-rule',cx,start+header/2,w-36,1,'');
      html+=typeHead(lane,k,cx,start+header/2,compact?126:157,header);
      bins.forEach((batch,j)=>{
        const x=cx+(j-(bins.length-1)*.5)*step;
        html+=groupTile(batch,x,start+(pitch+header)*.5,step-6,pitch-header-10,true);
      });
    });
    return html;
  }
  const vertical=compact||!signal;
  const length=vertical?h:w,across=vertical?w:h;
  const head=vertical?38:126,axis=vertical?(compact?38:79):36;
  const count=clamp(3,Math.floor((length-head)/(compact?95:vertical?108:153)),8);
  const bins=yearBuckets(list,count);
  const gap=(length-head-4)/bins.length,pitch=(across-axis-4)/kinds.length;
  const point=(t,r)=>vertical?[r,t]:[t,r];
  const xy=(t,r)=>point(t,r).join(' ');
  const cls=shelfOf(list[0]);
  bins.forEach((batch,i)=>{
    const t=head+gap*(i+.5);
    const label=vertical&&compact&&batch[0].year!==batch.at(-1).year?
      batch[0].year+'<br>–<br>'+batch.at(-1).year:shortYears(batch);
    html+=place('tag-year mono',...point(t,axis*.5),vertical?axis:gap,null,label);
    if(signal)lines+=`<path class="tag-guide" d="M${xy(t,axis)}L${xy(t,across-8)}"/>`;
    else html+=place('shelf-board '+cls,axis+(across-axis)*.5,t+gap*.5-6,across-axis-9,5,'');
  });
  kinds.forEach((k,i)=>{
    const lane=axis+pitch*(i+.5);
    html+=typeHead(type(k),k,...point(head/2,lane),vertical?pitch-2:head-4,34);
    if(signal)lines+=`<path class="tag-route ${cls}" d="M${xy(head+2,lane)}L${xy(length-8,lane)}"/>`;
    else html+=place('tag-column '+cls,lane,head+(length-head)/2,pitch-6,length-head,'');
    bins.forEach((batch,j)=>{
      const group=batch.filter(g=>g.kind===k);
      const t=head+gap*(j+.5);
      if(group.length)html+=groupTile(group,...point(t,lane),(vertical?pitch:gap)-8,(vertical?gap:pitch)-(signal?9:16));
      else if(signal)lines+=`<circle class="tag-marker ${cls}" cx="${point(t,lane)[0]}" cy="${point(t,lane)[1]}" r="4"/>`;
    });
  });
  return svg(lines)+html;
}

/* Paper Trail: a spread of title cards. All siblings stay in catalog year order. */
function drawTrail(ctx){
  if(mega()||paperOnly())return trailIndex(ctx);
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
  let content=genre()?nodeButton(n,'hero '+heroClass,loc(rx,heroY,rootW,heroH),
    `<span class="hero-art" style="${jacket(n)}">${print(n)}<span class="root-badge mono">${icon('focus')}Selected</span></span>
     <span class="hero-copy">${eyebrow(n)}<strong class="hero-title" style="font-size:${px(heroFit.size)}">${esc(n.title)}</strong><span class="credit truncate">${esc(creditLine(n))}</span></span>`):
    selectedCard(n,rx,heroY,rootW,heroH);
  let wires='';
  [up,down].forEach((side,dir)=>{
    if(!side.length)return;
    const list=overview?side:paged(side,max,dir), count=list.length;
    const sign=dir?1:-1;
    const centerWidth=genre()?rootW:Math.min(rootW,artWidth(n,heroH-108)+16);
    const x1=rx+sign*(centerWidth/2-1),x2=rx+sign*(rootW/2+between),x=x2+sign*leafW/2;
    const headerH=overview?0:34;
    const avail=h-headerH-20;
    const space=overview?Math.min(13,h/(count*5)):Math.min(gap+(max-count)*2,20);
    const cardH=Math.min(clamp(102,leafW*.445,161),(avail-space*(count-1))/count);
    const block=count*cardH+(count-1)*space;
    const mid=cy+headerH*.37;
    const headY=mid-block/2-headerH*.56;
    const controls=overview?'':pager(dir,side.length,max,true);
    content+=`<div class="placed group-head" style="${loc(x,headY,leafW)}">${branchHeading(side,dir,list)}${controls}</div>`;
    list.forEach((m,i)=>{
      const y=mid+(i-(count-1)/2)*(cardH+space);
      const span=Math.min(heroH*.5,block*.56);
      const anchorY=cy-(genre()?0:Math.min(46,heroH*.14))+(i-(count-1)/2)*span/Math.max(1,count-1);
      const dx=x2-x1;
      const path=`M${fixed(x1)} ${fixed(anchorY)}C${fixed(x1+dx*.49)} ${fixed(anchorY)},${fixed(x1+dx*.51)} ${fixed(y)},${fixed(x2)} ${fixed(y)}`;
      const arrowX=dir?x2-1:x1-1,arrowY=dir?y:anchorY,sz=3.8;
      wires+=`<g class="wire trail-wire ${shelfOf(m)}" data-link="${m.id}"><path class="thread" d="${path}"/><circle class="bead" cx="${dir?x1:x2}" cy="${dir?anchorY:y}" r="${sz}"/><path class="point" d="M${arrowX} ${arrowY}l${-sz*1.7} ${-sz}v${sz*2}Z"/></g>`;
      const small=leafW<258||cardH<85;
      const titleLen=m.title.length;
      const multi=titleLen>(leafW-(cardH*.66)-41)/(small?7.3:8.65);
      const hideCredit=cardH<76;
      const cls='leaf'+(small?' slim':'')+(multi?' multi':'')+(titleLen>24?' very-long':'')+(cardH<96?' short':'');
      const leafTitle=m.title;
      const artW=clamp(26,(cardH-19)*(m.shelf==='music'?1:.70),leafW*.39);
      const titleWidth=leafW-artW-(small?36:41);
      const size=multi?(titleLen>24?clamp(15,leafW*.057,20):clamp(17,leafW*.06,21)):clamp(18,leafW*.067,23);
      const fitted=typeFit(leafTitle,titleWidth,size,14.25,2);
      content+=nodeButton(m,cls,loc(x,y,leafW,cardH)+`--art:${px(artW)};`,
        `${print(m)}<span class="leaf-copy">${eyebrow(m)}<strong class="leaf-title" style="font-size:${px(fitted.size)}">${esc(leafTitle)}</strong>${hideCredit?'':'<span class="credit truncate">'+esc(leafW>=305?creditLine(m):m.creator)+'</span>'}</span>`,true);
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
  const leafH=Math.max(50,Math.min(both?186:214,(h-heroH)/(both?2:1)-thread-head-4));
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
    const controls=overview?'':`<div class="placed group-head row-head" style="${loc(cx,headY,room,head)}">${branchHeading(branch,side,titles)}${pager(side,branch.length,max,true)}</div>`;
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
  const {n,linked,indirect,list:releases}=selection();
  const list=releases.filter(t=>t!==n&&!linked.has(t)&&!indirect.has(t)&&periodOf(t)===index&&generation(t)===depth);
  if(list.length<2)return '';
  const label=(depth?'Generation '+depth:'Origins')+' · '+periods[index][2];
  const context=depth?'Works with '+depth+' '+(depth===1?'link':'links')+' in their longest chain of influences.':'Works with no recorded sources.';
  return cornerFan(list,label,x,y,size,context,style);
}
const periodGroups=list=>periods.map((p,i)=>({label:p[2],short:p[3],list:list.filter(n=>periodOf(n)===i)})).filter(g=>g.list.length);
const artWidth=(n,h)=>h*(n.shelf==='music'?1:.69);
function cornerFan(list,label,x,y,size,context,cls=''){
  const id=registerGroup(list,label,context);
  return `<button class="placed corner-fan ${cls}" style="${loc(x,y,size,size)}" data-group="${id}" aria-label="Fan out ${esc(label)}">${icon('pile')}</button>`;
}
function eraStrip(list,w,h,y){
  const entries=periodGroups(list);
  const lead=Math.min(w*.177,218),space=(w-lead-16)/entries.length;
  let html=place('strip-line',w/2,y,w-30,1,'');
  html+=place('strip-title',lead*.5+7,y+h/2,lead-15,null,'<b>Other releases</b><span>No direct link</span>');
  entries.forEach(({list,label},i)=>{
    const x=lead+8+space*(i+.5);
    if(list.length===1){
      html+=nodeButton(list[0],'era',loc(x,y+h*.5,space-4,h-12),stackMark(list)+`<span class="mono strip-date">${label}</span>`,true);
      return;
    }
    const id=registerGroup(list,label,'Other releases from this period');
    html+=`<button class="placed era" style="${loc(x,y+h*.5,space-4,h-12)}" data-group="${id}" aria-label="Other releases · ${label}">${stackMark(list)}<span class="mono strip-date">${label}</span></button>`;
  });
  return html;
}
function journalCard(n,x,y,width,height,small,hideText=false){
  const showCredit=!small&&height>=132;
  const brief=!small&&height<88;
  const cap=hideText?0:small?29:showCredit?56:brief?22:36;
  const ah=Math.max(18,Math.min(height-cap,width*(n.shelf==='music'?1:1.39),small?136:202));
  const aw=artWidth(n,ah);
  const size=small?clamp(10,width*.142,12):brief?11:clamp(12,width*.096,14);
  const title=`<span class="caption" style="font-size:${px(size)}"><span>${esc(n.title)}</span>${showCredit?'<small class="credit truncate">'+esc(n.creator)+'</small>':''}</span>`;
  const date=small||aw<44?'':`<span class="cover-year">${n.year}</span>`;
  const tile=nodeButton(n,brief?'journal brief':'journal',loc(x,y,width,ah+cap)+`--poster-w:${px(aw)};--poster-h:${px(ah)};`,
    `<span class="print-wrap">${print(n)}${date}</span>${hideText?'':title}`,true);
  return mega()?tile+relatedStack(n,x+aw/2,y-(ah+cap)/2+2,19,'zoom-fan'):tile;
}
function selectedCard(n,x,y,w,h,inline=false){
  const cls='selected-card'+(inline?' inline':'');
  const titleWidth=inline?w-Math.min(artWidth(n,h-10),w*.425)-32:w-14;
  // Long compound tags can break at a hyphen even if the label has no spaces.
  const title=n.kind?n.title.replaceAll('-','- '):n.title;
  const fit=typeFit(title,titleWidth,inline?22:n.kind?25:28,inline?13:16,inline?2:3);
  const lines=fit.lines;
  let size=fit.size;
  if(inline&&w<220){
    const longest=Math.max(...title.split(' ').map(word=>textWidth(word,size,'Spectral',700)-.04*size*word.length));
    if(longest>titleWidth)size=Math.max(13,size*titleWidth/longest);
  }
  const ah=inline?Math.min(h-10,w*.425/(n.shelf==='music'?1:.69)):Math.max(56,Math.min(h-72-size*Math.min(4,lines)*1.07,w*(n.shelf==='music' ? .94:1.32),350));
  const card=nodeButton(n,cls,loc(x,y,w,h)+`--poster-w:${px(artWidth(n,ah))};--poster-h:${px(ah)};`,
    `<span class="print-wrap">${print(n)}</span><span class="selection-meta">${eyebrow(n)}
      <strong style="font-size:${px(size)}">${esc(n.title)}</strong>
      ${inline&&h<76?'':'<span class="credit truncate">'+esc(!inline&&w>222?creditLine(n):n.creator)+'</span>'}</span>`,true);
  if(!mega()||layoutLook()!==1)return card;
  const badgeX=x+(inline?w/2-5:artWidth(n,ah)/2);
  const badgeY=inline?Math.max(15,y-h/2+5):Math.max(17,y-(ah+58+size*Math.min(3,lines))/2);
  return card+relatedStack(n,badgeX,badgeY,inline?28:32,'focus-fan');
}
function trailIndex(ctx){
  const {w,h,cx,n,up,down,compact,linked,indirect,paths}=ctx;
  // Direct works keep the large covers closest to the selection. Each
  // further step in either direction gets a separate band of small covers.
  const tiers=[paths?.before,paths?.after].map(distances=>{
    const levels=[];
    for(const [work,depth] of distances||[]){
      if(depth>1)(levels[depth-2]??=[]).push(work);
    }
    return levels;
  });
  const others=compact||!mega()?[]:ctx.list.filter(m=>m!==n&&!linked.has(m)&&!indirect.has(m));
  const strip=others.length?clamp(60,h*.138,91):0;
  const room=h-strip,mid=room/2;
  let html=others.length?eraStrip(others,w,strip,room):'',lines='';
  if(!linked.size)return html+selectedCard(n,cx,mid,compact?w*.77:213,compact?104:room*.79,compact);
  if(compact){
    const levels=tiers[0].length+tiers[1].length;
    const band=clamp(14,room*.27/Math.max(levels,4),38);
    const hero=mega()?clamp(55,(room-levels*band)*.236,126):clamp(64,room*.26,156);
    const head=room<286?20:24;
    const titleWidth=Math.max(textWidth(n.title,22,'Spectral',700),textWidth(n.creator,14),108);
    const wide=Math.min(w-44,315,mega()?315:artWidth(n,hero-10)+titleWidth+36);
    const cols=clamp(4,Math.floor((w-10)/(room<380?60:68)),7);
    const sets=[up,down].map(list=>{
      const count=Math.max(1,Math.ceil(list.length/cols));
      const per=mega()?Math.ceil(list.length/count):cols;
      return Array.from({length:count},(_,i)=>list.slice(i*per,(i+1)*per));
    });
    const branches=[up,down].filter(list=>list.length).length;
    const rows=sets.reduce((sum,set)=>sum+(set[0].length?set.length:0),0);
    const cell=Math.min(172,(room-hero-branches*(head+12)-8-levels*band)/rows);
    const block=i=>sets[i][0].length?sets[i].length*cell+head+12+tiers[i].length*band:0;
    const rootY=mid+(block(0)-block(1))/2;
    html+=selectedCard(n,cx,rootY,wide,hero,true);
    sets.forEach((section,dir)=>{
      const list=dir?down:up;
      if(!list.length)return;
      const sign=dir?1:-1,join=rootY+sign*hero/2;
      html+=place('family-head',cx,join+sign*(block(dir)-head/2),w-24,head,branchHeading(list,dir));
      tiers[dir].forEach((level,i)=>{
        const across=Math.min((w-12)/level.length,62),size=Math.min(band*.68,across*.75);
        const y=join+sign*(12+section.length*cell+(i+.5)*band);
        level.forEach((m,j)=>{
          const x=cx+(j-(level.length-1)/2)*across;
          html+=miniature(m,x,y,size,'',Math.min(band,across));
        });
      });
      section.forEach((titles,row)=>{
        const distance=dir?row:section.length-row-1;
        const width=Math.min((w-12)/(mega()?titles.length:section[0].length),149);
        const y=join+sign*(12+(distance+.5)*cell);
        titles.forEach((m,i)=>{
          const x=cx+(i-(titles.length-1)/2)*width;
          const anchor=cx-wide/2+artWidth(n,hero-10)/2+6+(x-cx)*.11;
          const end=y-sign*cell*.44;
          if(!mega())lines+=`<path class="wire branch-wire ${shelfOf(m)}" data-link="${m.id}" d="M${anchor} ${join}Q${x} ${join+sign*5} ${x} ${end}"/>`;
          html+=journalCard(m,x,y,width-4,cell-4,true,cell<55);
        });
      });
    });
  }else{
    const both=up.length&&down.length,heroW=Math.min(280,w*(both ? .218:.28));
    const solo=Math.max(up.length,down.length);
    const lead=solo<=2?w*.26:Math.max(heroW*.61,w*.168);
    const rx=both?cx:up.length?w-lead:lead;
    const span=both?(w-heroW-89)/2:w-lead-heroW/2-72;
    html+=selectedCard(n,rx,mid+3,heroW,room*.89);
    [up,down].forEach((list,dir)=>{
      if(!list.length)return;
      const levels=tiers[dir];
      const band=Math.min(66,span*.4/Math.max(1,levels.length));
      const extra=levels.length*band;
      const sideW=both?span-extra:Math.min(span-extra,Math.max(249,solo*156));
      const maxCols=clamp(1,Math.ceil(Math.sqrt(list.length*sideW/room)),Math.max(1,Math.floor(sideW/70)));
      const rows=Math.ceil(list.length/maxCols),cols=Math.ceil(list.length/rows);
      const stepX=Math.min(sideW/cols,207);
      const stepY=Math.min((room-44)/rows,266),sign=dir?1:-1;
      const half=both?(dir?w-15-span/2:15+span/2):dir?(rx+heroW*.5+w)*.5:(rx-heroW*.5)*.5;
      const center=half-sign*extra/2;
      html+=place('family-head',half,20,sideW+extra,32,branchHeading(list,dir));
      levels.forEach((level,i)=>{
        const x=center+sign*(sideW/2+(i+.5)*band);
        const pitch=Math.min((room-46)/level.length,82);
        level.forEach((m,j)=>{
          const y=mid+17+(j-(level.length-1)/2)*pitch;
          html+=miniature(m,x,y,Math.min(band*.68,pitch*.72),'',Math.min(pitch,band));
        });
      });
      const width=Math.min(stepX-6,197);
      list.forEach((m,i)=>{
        const col=Math.floor(i/rows),row=i%rows;
        const colCount=Math.min(rows,list.length-col*rows);
        const x=center+(col-(cols-1)/2)*stepX;
        const y=mid+17+(row-(colCount-1)*.5)*stepY;
        html+=journalCard(m,x,y,width,stepY-8,false,stepY<58);
      });
    });
  }
  return svg(lines)+html;
}

/* Desktop Mega and Genre Trees. Every direct path meets the selected work. */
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
const planet=n=>`<span class="planet">${print(n)}</span>`;
function orbText(n,width,fs,side=''){
  const label=typeFit(n.title,width,fs,Math.min(11,fs),2,'Inter');
  return `<span class="planet-caption ${side}" style="width:${px(width)};--fs:${px(label.size)}"><strong>${esc(n.title)}</strong>${eyebrow(n)}${side?'':'<span class="credit truncate">'+esc(n.creator)+'</span>'}</span>`;
}
function orbitCenter(n,x,y,d,width,short){
  const fit=typeFit(n.title,width,clamp(20,d*.207,32),15,2);
  return nodeButton(n,short?'satellite hub short':'satellite hub',loc(x,y,d,d)+`--ts:${px(fit.size)};`,planet(n)+orbText(n,width,fit.size),true);
}
function spoke(n,d,path){
  const e=mega()?edgeBetween(n,active()):null;
  const link=e?`data-from="${e.from}" data-to="${e.to}"`:`data-link="${n.id}"`;
  return `<g class="wire orbit-wire ${shelfOf(n)} ${d?'outgoing':'incoming'}" ${link}><path class="spoke" d="${path}" marker-end="url(#arrow-${n.shelf})"/></g>`;
}

// Rotate only the outer rings, leaving every direct cover and caption
// stable. CSS motion paths space stops by distance along each ellipse.
function drawOrbit({w,h,cx,cy,n,up,down,linked,list}){
  const small=w<880;
  const rx=w*.243,ry=h*.267;
  const center=linked.size?Math.min(rx*1.08,ry*.86,176):Math.min(rx*1.33,ry,196);
  let lines='',html='';
  const rings=genre()?kinds:order;
  const arcSpacing=CSS.supports('offset-path','path("M0 0L5 5")');
  const tracks=rings.map((key,index)=>{
    const s=genre()?active().shelf:key;
    const others=list.filter(m=>(genre()?m.kind:m.shelf)===key&&m!==n&&!linked.has(m));
    const t=index/(rings.length-1);
    const a=w*(n ? .347+.126*t:.17+.288*t),b=h*(n ? .353+.118*t:.176+.28*t);
    // CSS motion paths distribute by arc length. Use the tightest ring
    // to size every neutral planet, including those on the outer tracks.
    const diameter=arcSpacing?a+b:2*Math.min(a,b);
    return {s,others,a,b,gap:Math.PI*diameter*.83/Math.max(1,others.length)};
  });
  const common=Math.min(clamp(20,h*.054,46),...tracks.map(t=>t.gap));
  tracks.forEach(({s,others,a,b},index)=>{
    lines+=track(cx,cy,a,b,'outer','shelf-'+s);
    const path=`path('M${cx} ${cy-b}a${a} ${b} 0 1 1 0 ${b*2}a${a} ${b} 0 1 1 0 ${-b*2}Z')`;
    const diameter=genre()?(n?clamp(16,h*.041,31):clamp(36,h*.094,74)):
      n?clamp(10,Math.min(w*.126,h*.118)*.204,22):common;
    others.forEach((m,i)=>{
      const phase=(i+(index*.31)%1)/others.length;
      const {x,y}=orbitPoint(cx,cy,a,b,phase*360);
      const d=n||genre()?Math.min(diameter,Math.PI*2*b/others.length*.86):diameter;
      const style=loc(x,y,d,d)+`--route:${path};--phase:${fixed(phase*100)}%;--period:${300+index*28}s;`;
      html+=nodeButton(m,'satellite distant',style,n?marker(m):planet(m),true);
    });
  });
  if(!n)return svg(lines)+html+place('orbit-empty',cx,cy,Math.min(w*.26,290),null,
    `<strong>${genre()?shelves[active().shelf]:'All shelves'}</strong><button data-action="find">${icon('search')}${genre()?'Find a group':'Find a title'}</button>`);
  lines+=track(cx,cy,rx,ry,'near-track');
  [up,down].forEach((list,side)=>{
    if(!list.length)return;
    const arc=Math.min(.86,(list.length-1)*.232);
    // Along a busy arc equal angles give the middle covers more room.
    const spread=mega()&&list.length>6;
    const angle=small?1:1.16;
    const gap=list.length===1?Infinity:spread?2*Math.min(rx,ry)*Math.sin(angle/(list.length-1)):2*ry*arc/(list.length-1);
    const hx=side?w-112:100;
    html+=place('ring-branch',hx,23,null,null,branchHeading(list,side));
    list.forEach((m,i)=>{
      const offset=list.length===1?0:i*2/(list.length-1)-1;
      const t=spread?Math.sin(angle*offset):arc*offset;
      const x=cx+(side?1:-1)*rx*Math.sqrt(1-t*t),y=cy+ry*t;
      const d=Math.min(gap*(spread ? .86:.79),85,h*.133,w*.075);
      const r=Math.hypot(x-cx,y-cy),dx=(x-cx)/r,dy=(y-cy)/r;
      const a=[cx+dx*(center/2+7),cy+dy*(center/2+7)];
      const b=[x-dx*(d/2+6),y-dy*(d/2+6)];
      lines+=spoke(m,side,`M${(side?a:b).join(' ')}L${(side?b:a).join(' ')}`);
      const room=Math.abs(x-cx)-Math.max(center/2+15,Math.min(115,rx*.31))-d*.5-16;
      const width=Math.min(141,room);
      const outside=width<56&&w>=1040;
      const label=small||width<56&&!outside?'':orbText(m,outside?107:width,gap<32||width<82?10.5:12,
        (outside?!side:side)?'align-r':'align-l');
      html+=nodeButton(m,'satellite near',loc(x,y,d,d),planet(m)+label,true);
    });
  });
  const dense=Math.max(up.length,down.length)>6;
  const caption=mega()?clamp(dense&&small?132:160,rx*.65,230):Math.min(230,rx*.65);
  html+=orbitCenter(n,cx,cy,center,caption,mega()&&h<440);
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
function signalBranches({n,w,h,compact,linked,columns,list:catalogList}){
  const crowded=n&&w<945&&Math.max(n.up.length,n.down.length)>=5;
  const maxRoutes=compact?clamp(5,Math.floor((w-8)/(h<370?51:60)),8):clamp(5,Math.floor((h-45)/(crowded?65:78)),10);
  const family=columns.map(s=>{
    const list=catalogList.filter(m=>m!==n&&m.shelf===s);
    const busy=n?Math.max(list.filter(m=>n.up.includes(m)).length,list.filter(m=>n.down.includes(m)).length):0;
    return {s,list,label:'',busy};
  }).filter(g=>g.list.length);
  let remaining=maxRoutes-family.length;
  for(const g of family.slice().sort((a,b)=>b.busy-a.busy||b.list.length-a.list.length)){
    if(remaining<1)break;
    if(compact&&n&&g.busy<3)continue;
    if(g.busy<4&&g.list.length<27)continue;
    const split=splitRoutes(g,Math.min(remaining+1,g.busy>=6||g.list.length>=27&&family.length<=2?3:2),linked);
    if(split.length<2)continue;
    remaining-=split.length-1;
    g.parts=split;
  }
  return family.flatMap(g=>g.parts||[g]);
}
function signalHead(group,x,y,width,height){
  const {s,label}=group;
  // A single key per route. Only split routes need an extra caption.
  const minimal=layoutLook()===3&&!phone();
  const name=shelves[s]+(label?' · '+label:'');
  const head=`<b>${icon(s)}${minimal?'<span class="sr-only">'+shelves[s]+'</span>':shelves[s]}</b>${label?'<span>'+esc(label)+'</span>':''}`;
  return `<div class="placed route-head shelf-${s}${minimal?' route-key':''}" style="${loc(x,y,width,height)}" aria-label="${esc(name)}">${head}</div>`;
}

// Keep the time axis selectable even on a single shelf. A direct link
// already has a cover on a branch, so it never gets a duplicate stop.
function yearSides(n,peers){
  const rank=m=>m.kind?kinds.indexOf(m.kind):order.indexOf(m.shelf);
  const side=m=>rank(m)-rank(n);
  const before=peers.filter(m=>side(m)<0).sort((a,b)=>side(b)-side(a));
  const after=peers.filter(m=>side(m)>0).sort((a,b)=>side(a)-side(b));
  for(const m of peers.filter(m=>!side(m))){
    (before.length<=after.length?before:after).unshift(m);
  }
  return [before,after];
}
function yearDots(sides,x,y,half,from,to,compact=false){
  const center=compact?x:y;
  let html='';
  sides.forEach((list,i)=>{
    if(!list.length)return;
    const space=(i?to-center:center-from)-half;
    // On a phone, use both rows next to a wide cover if a year is busy.
    const rows=compact&&space/list.length<24?2:1;
    const columns=Math.ceil(list.length/rows);
    const pitch=Math.min(compact?36:53,space/columns);
    list.forEach((m,j)=>{
      const column=Math.floor(j/rows);
      const lane=rows===1||j===list.length-1&&j%2===0?0:j%2?14:-14;
      const at=center+(i?1:-1)*(half+Math.min(space/(columns+.5),pitch)*(column+.8));
      const size=Math.min(compact?29:34,pitch);
      const style=compact?loc(at,y+lane,size,27):loc(x,at,34,size);
      html+=nodeButton(m,'year-dot',style,marker(m),true);
    });
  });
  return html;
}

// One medium still has branches. Each direct link has its own path to the
// selected work. Release order advances along the direction of influence.
function connectCovers(){
  const origin=world.getBoundingClientRect(),scale=origin.width/world.clientWidth;
  const point=(node,side)=>{
    const b=$('.print-wrap',node).getBoundingClientRect();
    return {x:(b[side]-origin.x)/scale,y:(b.top+b.height/2-origin.y)/scale};
  };
  const root=$('.selected',world);
  for(const line of $$('.fork-wire',world)){
    const tile=$('[data-id="'+line.dataset.link+'"]',world);
    const left=tile.classList.contains('reversed');
    const a=point(root,left?'left':'right'),b=point(tile,left?'right':'left');
    $('path',line).setAttribute('d',edgeCurve(a,b,false));
    $('circle',line).setAttribute('cx',b.x);
    $('circle',line).setAttribute('cy',b.y);
  }
}
function singleSignal({w,h,cx,n,compact,up,down,linked}){
  const both=up.length&&down.length;
  const length=compact?h:w,cross=compact?w:h;
  const rootW=compact?Math.min(298,w*.73):clamp(164,w*.187,276);
  const peers=compact?[]:(genre()?genresByShelf[n.shelf]:shelfWorks(n.shelf))
    .filter(m=>m!==n&&m.year===n.year&&!linked.has(m));
  const sides=yearSides(n,peers);
  const reserve=Math.max(...sides.map(list=>list.length))*28;
  const rootH=compact?clamp(70,h*.196,113):Math.min(h*.76,rootW*1.35+100,Math.max(h*.52,h-58-2*reserve));
  const half=(compact?rootH:rootW)*.5;
  const from=compact?0:32;
  const pivot=both||!linked.size?length/2:down.length?half+(length-2*half)*.17:length-half-(length-2*half)*.17;
  const point=(axis,lane)=>compact?[lane,axis]:[axis,lane];
  const pos=(a,b)=>point(a,b).join(' ');
  const center=(from+cross)/2;
  let html=selectedCard(n,...point(pivot,center),rootW,rootH,compact),paths='';
  if(!compact){
    html+=place('time-year mono',pivot,19,null,null,n.year);
    html+=yearDots(sides,pivot,center,rootH/2,39,h-8);
    paths+=`<path class="year-rule" d="M${pivot} 41V${h-10}"/>`;
  }
  [up,down].forEach((list,dir)=>{
    if(!list.length)return;
    const sign=dir?1:-1;
    const inner=pivot+sign*half;
    const room=dir?length-inner:inner;
    const pitch=Math.min((cross-from-(compact?12:16))/list.length,compact?168:211);
    const heading=branchHeading(list,dir);
    const middle=dir?inner+room/2:room/2;
    html+=place('family-head',compact?cx:middle,compact?(dir?h-18:18):19,compact?w-30:room*.81,32,heading);
    const cardW=compact?pitch-5:Math.min(313,room*.66);
    const cardH=compact?Math.min(189,(room-44)*.76):Math.min(160,pitch*.81);
    const shift=compact?Math.min(20,Math.max(0,room-52-cardH)*.4):Math.min(room*.19,128);
    const axis=middle+sign*(compact?-3:room*.033);
    list.forEach((m,i)=>{
      const rel=i-(list.length-1)*.5;
      const offset=rel/Math.max(1,list.length-1);
      const t=axis+offset*shift;
      const lane=center+rel*pitch;
      const end=compact?t-sign*(cardH-6)*.5:t-sign*cardW*.5;
      const join=inner-sign*8;
      const bend=join+(end-join)*.45;
      const path=`M${pos(join,center)}L${pos(join+(end-join)*.12,center)} C${pos(bend,center)} ${pos(bend,lane)} ${pos(end,lane)} L${pos(t,lane)}`;
      const [a,b]=point(end,lane);
      paths+=`<g class="wire fork-wire ${shelfOf(m)}" data-link="${m.id}"><path d="${path}"/><circle cx="${a}" cy="${b}" r="3.5"/></g>`;
      const [x,y]=point(t,lane);
      html+=compact?portrait(m,x,y,cardW,cardH,'branch-poster'):infoTile(m,x,y,cardW,cardH,'branch-tile'+(dir?'':' reversed'));
    });
  });
  return svg(paths)+html;
}

function signalStation(m,x,y,slot,pitch,compact){
  if(compact&&pitch>=145&&slot>=63){
    return infoTile(m,x,y,Math.min(193,pitch-8),slot-5,'rail-tile');
  }
  if(!compact&&slot>=129&&pitch>=62){
    return infoTile(m,x,y,Math.min(slot-6,202),Math.min(pitch-9,116),'rail-tile');
  }
  const w=compact?Math.min(139,pitch-4):Math.min(158,slot-4);
  const h=compact?Math.min(slot-2,130):Math.min(110,pitch-8);
  const showYear=compact?h>=84:h>=72, showName=h>=40&&(compact||w>=40);
  // Budget the caption with its poster so a single-line title leaves
  // room for a larger cover without pushing neighboring dots away.
  let fs=compact?clamp(9.5,w*.166,11.5):clamp(11,w*.11,13);
  if(w<90&&showName){
    const longest=Math.max(...m.title.split(' ').map(word=>textWidth(word,fs,'Inter',600)-.025*word.length*fs));
    if(longest>w-1)fs=Math.max(9.5,fs*(w-1)/longest);
  }
  const short=compact&&!showYear&&(h<51||textWidth(m.title,fs)<=w-3);
  const caption=showName?(compact?(showYear?40:short?14:Math.ceil(fs*2.16)+5):(showYear?33:25)):0;
  const ph=Math.max(12,Math.min(h-caption-(compact?4:5),compact?86:96,(w-5)*(m.shelf==='music'?1:1.39)));
  const pw=artWidth(m,ph);
  if(compact&&caption)y-=(caption+2)/2;
  const title=showName?`<span class="station-text${!compact&&w<90?' snug':''}" style="font-size:${px(fs)}"><strong>${esc(m.title)}</strong>${showYear?'<small>'+m.year+'</small>':''}</span>`:'';
  const style=loc(x,y,w,ph)+`--poster-w:${px(pw)};--poster-h:${px(ph)};`;
  return nodeButton(m,short?'station narrow':'station',style,`<span class="print-wrap">${print(m)}</span>${title}`,true);
}
// Give each contiguous run a small amount of room before spacing the art.
// Wider gaps have one stop per release. Coalesced stops fan out in place.
function signalSpacing(){return state.zoom>=2.5?11:state.zoom>=1.55?16:phone()?24:28}
function signalStops(list,from,to,{linked,indirect,compact},point,axis,pitch,yearPosition,trace){
  if(!list.length)return '';
  const span=to-from,direct=list.filter(m=>linked.has(m)),runs=[[]];
  for(const m of list){
    if(linked.has(m))runs.push([]);
    else runs.at(-1).push(m);
  }
  const maxRows=Math.max(1,Math.floor((pitch-(compact?4:21))/16));
  const reserve=runs.map(g=>{
    const count=g.filter(m=>indirect.has(m)).length;
    const other=g.filter((m,i)=>!indirect.has(m)&&(!i||indirect.has(g[i-1]))).length;
    return count?Math.ceil((count+other)/maxRows)*18:Math.min(compact?27:50,g.length*(compact?22:24));
  });
  const total=reserve.reduce((a,b)=>a+b,0);
  const clearance=runs.reduce((sum,g,i)=>sum+(g.some(m=>indirect.has(m))?reserve[i]:g.length?18:0),0);
  const budget=clamp(span*.21,clearance,span*(direct.length>1? .4:.57));
  const slot=Math.min(compact?113:203,(span-Math.min(total,budget))/Math.max(1,direct.length));
  const bonus=Math.max(0,span-direct.length*slot);
  const space=reserve.map(r=>r*(total?Math.min(1,bonus/total):0));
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
    const {x,y}=point(centers[i],axis);
    html+=signalStation(m,x,y,slot,pitch,compact);
    trace(m,centers[i]);
  });
  runs.forEach((run,i)=>{
    if(!run.length)return;
    const lo=i?centers[i-1]+slot*.5:from;
    const hi=i<centers.length?centers[i]-slot*.5:to;
    const length=hi-lo;
    // Only unrelated releases may collapse together. Keep every step of
    // the active path individually selectable, even on the narrowest rail.
    const slots=Math.max(1,Math.floor(length/signalSpacing()));
    const batches=[];
    for(const m of run){
      const last=batches.at(-1);
      if(indirect.has(m)||!last||indirect.has(last[0])||last.length>=Math.ceil(run.length/slots))batches.push([m]);
      else last.push(m);
    }
    const rows=Math.min(maxRows,Math.ceil(batches.length*14/Math.max(length,14)));
    const steps=Math.ceil(batches.length/rows),step=length/steps;
    for(const [j,batch] of batches.entries()){
      const col=Math.floor(j/rows),count=Math.min(rows,batches.length-col*rows);
      const a=lo+step*(col+.5);
      const shift=(j%rows-(count-1)/2)*Math.min(18,(pitch-4)/rows);
      const {x,y}=point(a,axis+shift);
      const m=batch[0],size=Math.min(compact?32:29,step);
      const wide=rows>1?Math.min(18,(pitch-4)/rows):Math.min(32,pitch-4);
      const style=loc(x,y,compact?wide:size,compact?size:wide)+`--diameter:${px(clamp(5,step*.45,8))};`;
      if(batch.length===1){
        html+=nodeButton(m,'quiet-stop',style,marker(m),true);
      }else{
        const title=shelves[m.shelf]+' · '+spanYear(batch);
        const id=registerGroup(batch,title,'Other releases on this branch');
        html+=`<button class="placed quiet-cluster ${shelfOf(m)}" style="${style}" data-group="${id}" aria-label="Fan out ${batch.length} releases, ${esc(title)}">${marker(m)}</button>`;
      }
    }
  });
  return html;
}
function drawSignal(ctx){
  if(!mega())return singleSignal(ctx);
  world.dataset.spacing=String(signalSpacing());
  const {w,h,cx,cy,compact,n,linked}=ctx;
  const lanes=signalBranches(ctx);
  if(!lanes.length)return selectedCard(n,cx,cy,compact?w*.74:240,compact?100:h*.79,compact);
  const axisLength=compact?h:w,cross=compact?w:h;
  const L=compact?43:lanes.some(g=>g.label)?clamp(72,w*.068,106):56,R=compact?7:26;
  const origin=compact?7:35,tail=compact?7:17;
  const pitch=Math.min(compact?182:141,(cross-origin-tail)/lanes.length);
  const middle=(origin+cross-tail)*.5;
  const first=middle-(lanes.length-1)*pitch/2;
  const cardW=compact?Math.min(246,w*.632):clamp(176,w*.184,292);
  const cardH=compact?clamp(61,h*.143,78):clamp(91,pitch*1.41,148);
  const gap=(compact?cardH:cardW)/2+(compact?12:Math.min(60,w*.037));
  const prior=m=>n.up.includes(m)||(!n.down.includes(m)&&+m.year<+n.year);
  const next=m=>n.down.includes(m)||(!n.up.includes(m)&&+m.year>+n.year);
  const same=lanes.flatMap(g=>g.list).filter(m=>!prior(m)&&!next(m));
  const earlier=lanes.map(g=>g.list.filter(prior)),later=lanes.map(g=>g.list.filter(next));
  const need=groups=>Math.max(1,...groups.map(list=>list.filter(m=>linked.has(m)).length));
  const a=need(earlier),b=need(later);
  const balance=!compact?clamp(.41,a/(a+b),.59):
    !earlier.some(g=>g.length) ? .06:!later.some(g=>g.length) ? .94:clamp(.31,a/(a+b),.69);
  const pivot=L+gap+(axisLength-L-R-gap*2)*balance;
  const point=(t,v)=>compact?{x:v,y:t}:{x:t,y:v};
  const xy=(t,v)=>{const p=point(t,v);return fixed(p.x)+' '+fixed(p.y)};
  const pos=point(pivot,middle);
  let paths='',html='';
  if(!compact){
    html+=place('time-year mono',pivot,16,null,null,n.year);
    paths+=`<path class="year-rule" d="M${pivot} 34V${h-12}"/>`;
  }else if(same.length){
    paths+=`<path class="year-rule" d="M7 ${pivot}H${w-7}"/>`;
  }
  [earlier,later].forEach((side,dir)=>{
    const from=dir?pivot+gap:L,to=dir?axisLength-R:pivot-gap;
    const sign=dir?1:-1;
    const years=[...new Set(side.flat().map(m=>m.year))].sort();
    const yearPosition=m=>(years.indexOf(m.year)+.5)/years.length;
    lanes.forEach((group,i)=>{
      const list=side[i],v=first+i*pitch;
      const lane=v-(compact?0:Math.min(9,pitch*.11));
      const join=pivot+sign*(compact?cardH*.42:cardW*.42);
      const tip=dir?to:from,base=pivot+sign*gap;
      const end=middle+((i+.5)/lanes.length-.5)*(compact?cardW:cardH)*.78;
      const offset=sign*(compact?6:12);
      const direct=list.filter(m=>linked.has(m));
      const line=t=>`M${xy(t,lane)} L${xy(base,lane)} C${xy(base-offset,lane)} ${xy(join+offset,end)} ${xy(join,end)}`;
      const tone=direct.length?'active-route':list.length?'passing':'unused';
      paths+=`<g class="shelf-${group.s} ${tone}"><path class="rail" d="${line(tip)}"/></g>`;
      if(!dir)html+=signalHead(group,compact?v:L*.48,compact?L*.46:lane,compact?pitch-2:L-14,compact?38:pitch-5);
      const inset=compact?2:5;
      html+=signalStops(list,from+inset,to-inset,ctx,point,lane,pitch,yearPosition,(m,t)=>{
        paths+=thread(edgeBetween(m,n),line(t),'path-link direct-path',m);
      });
    });
  });
  html+=selectedCard(n,pos.x,pos.y,cardW,cardH,true);
  html+=yearDots(yearSides(n,same),pos.x,pos.y,(compact?cardW:cardH)/2,compact?4:34,cross-(compact?4:12),compact);
  return svg(paths)+html;
}

/* Full-size cards share the same catalog credits in every layout. */
function infoTile(m,x,y,w,h,cls=''){
  const tight=h<90||w<200;
  const pad=tight?4:8;
  const maxArt=w*(w<188 ? .35:.42);
  const ph=Math.max(20,Math.min(h-pad*2,maxArt/(m.shelf==='music'?1:.69)));
  const pw=artWidth(m,ph);
  const copyWidth=w-pw-pad*2-(tight?7:12);
  const lines=h<65?1:2;
  const maxSize=clamp(11,Math.min(h*.2,copyWidth*.124),cls.includes('rail-tile')?15:25);
  const fs=typeFit(m.title,copyWidth,maxSize,tight?10.5:13,lines,'Inter').size;
  const credit=h>=101&&copyWidth>=122?creditLine(m):m.creator;
  const roomy=h>=76&&copyWidth>=69;
  const style=loc(x,y,w,h)+`--poster-w:${px(pw)};--poster-h:${px(ph)};--fs:${px(fs)};--pad:${px(pad)};--rows:${lines};`;
  return nodeButton(m,`info-tile ${cls} ${tight?'tight':''} ${roomy?'roomy':''}`,style,
    `<span class="print-wrap">${print(m)}</span><span class="tile-info">
      <span class="tile-year mono">${m.year}${w>240?' · '+categoryName(m):''}</span>
      <strong>${esc(m.title)}</strong><span class="tile-credit">${esc(credit)}</span></span>`,true);
}
function portrait(m,x,y,w,h,cls=''){
  const narrow=w<102||h<130;
  const showCreator=!narrow&&h>=167;
  const shortTag=m.kind&&h<82;
  const textH=shortTag?29:h<82?17:showCreator?73:narrow?49:56;
  const ph=Math.max(21,Math.min(h-textH,(w-9)/(m.shelf==='music'?1:.69)));
  const pw=artWidth(m,ph);
  const fs=typeFit(m.title,w-5,clamp(11,w*.09,18),narrow?10:12,2,'Inter').size;
  const style=loc(x,y,w,ph+textH)+`--poster-w:${px(pw)};--poster-h:${px(ph)};--fs:${px(fs)};`;
  return nodeButton(m,'portrait '+cls,style,`<span class="print-wrap">${print(m)}</span>
    ${shortTag?'':'<span class="tile-year mono">'+m.year+'</span>'}${h>=82||shortTag?'<strong>'+esc(m.title)+'</strong>':''}
    ${showCreator?'<span class="tile-credit truncate">'+esc(!phone()&&w>175?creditLine(m):m.creator)+'</span>':''}`,true);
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
// A single shelf gets a reading desk and separate shelves for each
// direction. No empty columns for unrelated media in Influence Tree.
function singleShelf({w,h,n,up,down,compact,cx,cy}){
  const count=Number(!!up.length)+Number(!!down.length);
  const wide=compact?Math.min(339,w-38):Math.min(w*.32,427);
  const heroH=compact?clamp(74,h*.214,122):h-34;
  const left=compact?7:wide+22;
  const midX=compact?cx:left*.5;
  const rowW=w-left-(compact?7:20);
  const rowH=compact?(h-heroH-14)/count:(h-16)/count;
  const split=compact?(up.length?rowH+7:7):0;
  const midY=compact?split+heroH*.5:cy;
  let html=selectedCard(n,midX,midY,wide-10,heroH,compact);
  if(!compact)html+=place('shelf-spine',left-12,cy,1,h-32,'');
  [up,down].forEach((list,dir)=>{
    if(!list.length)return;
    const start=compact?(dir?split+heroH+7:0):8+(dir&&up.length?rowH:0);
    const heading=compact?32:39;
    const breadth=rowW-12;
    const width=Math.min(breadth/list.length,compact?196:346);
    const tileH=Math.min(rowH-heading-(compact?9:17),compact?233:388);
    const center=left+rowW/2;
    const centerY=start+rowH/2+heading/2-4;
    const headY=centerY-tileH/2-heading/2;
    const title=branchHeading(list,dir);
    html+=place('family-head shelf-section',center,headY,breadth-6,heading,title);
    html+=place('shelf-board '+shelfOf(n),center,centerY+tileH*.5+3,breadth,5,'');
    list.forEach((m,i)=>{
      const x=center+(i-(list.length-1)*.5)*width;
      const cardW=width-(compact?5:13);
      html+=(!compact&&cardW>246&&tileH<246)||(compact&&list.length===1&&tileH<156)?
        infoTile(m,x,centerY,cardW,tileH-7,'volume'):portrait(m,x,centerY,cardW,tileH-7,'volume');
    });
  });
  return html;
}

// Keep every linked cover in its own slot. The remaining space holds
// selectable grayscale covers, or a single real stack if they do not fit.
function shelfTile(list,x,y,width,height,ctx){
  const {n,linked,indirect,compact}=ctx;
  const next=list.filter(m=>indirect.has(m));
  if(!next.length)return shelfSlot(list,n,x,y,width,height,linked,compact);

  // Keep indirect covers separate from the muted stacks. Use a short
  // second row on a narrow shelf and a strip beside a wide desktop tile.
  const direct=list.filter(m=>m===n||linked.has(m));
  const other=list.filter(m=>m!==n&&!linked.has(m)&&!indirect.has(m));
  const cells=next.length+Number(!!other.length);
  let html='';
  if(direct.length){
    if(height>width*1.08){
      const band=Math.min(height*.38,Math.ceil(cells/3)*30);
      html=shelfSlot(direct,n,x,y-band/2,width,height-band,linked,compact);
      y+=(height-band)/2;
      height=band;
    }else{
      const band=Math.min(width*.43,Math.ceil(cells/2)*42);
      html=shelfSlot(direct,n,x-band/2,y,width-band,height,linked,compact);
      x+=(width-band)/2;
      width=band;
    }
  }
  const rows=clamp(1,Math.round(Math.sqrt(cells*height*.8/width)),cells);
  const cols=Math.ceil(cells/rows);
  const dx=Math.min(width/cols,58),dy=height/Math.ceil(cells/cols);
  const size=Math.min(39,dy*.75,dx*(list[0].shelf==='music' ? .75:1));
  for(let i=0;i<cells;i++){
    const r=Math.floor(i/cols),rowLength=Math.min(cols,cells-r*cols);
    const px=x+(i%cols-(rowLength-1)/2)*dx,py=y-height/2+(r+.5)*dy;
    html+=i<next.length?miniature(next[i],px,py,size,'',Math.min(dx,dy)):
      shelfSlot(other,n,px,py,dx,dy,linked,compact);
  }
  return html;
}

function shelfSlot(list,n,x,y,width,height,linked,small){
  if(!list.length)return '';
  const bright=list.filter(m=>m===n||linked.has(m));
  const other=list.filter(m=>m!==n&&!linked.has(m));
  const s=list[0].shelf,ratio=s==='music'?1:.69;
  const gutter=small?4:9,inner=width-gutter;
  const reserve=!other.length?0:!bright.length?inner:Math.min(inner*(bright.length>1? .29:.37),small?50:69);
  const room=inner-reserve;
  let html='';
  if(bright.length===1&&room>=(small?120:131)&&height>=57){
    html+=infoTile(bright[0],x-reserve/2,y,room,height-5,'shelf-item');
  }else if(bright.length){
    // Try each row count. Multiple same-year covers can use the height
    // of their cell instead of competing for a single narrow strip.
    let ph=-Infinity,stepX,stepY,rows,cols;
    for(let r=1;r<=bright.length;r++){
      const c=Math.ceil(bright.length/r),dx=room/c,dy=height/r;
      const size=Math.min(dy-(dy<48?5:10),(dx-(dx<32?4:7))/ratio);
      if(size>ph){ph=size;rows=r;cols=c;stepX=dx;stepY=dy}
    }
    ph=Math.max(6,ph);
    const pw=artWidth(bright[0],ph);
    bright.forEach((m,i)=>{
      const row=Math.floor(i/cols);
      const offset=i%cols-(Math.min(cols,bright.length-row*cols)-1)/2;
      const pos=loc(x-reserve/2+offset*stepX,y+(row-(rows-1)/2)*stepY,stepX,stepY-2);
      html+=nodeButton(m,'shelf-tile',pos+`--poster-w:${px(pw)};--poster-h:${px(ph)};`,
        `<span class="print-wrap">${print(m)}</span>`,true);
    });
  }
  if(!other.length)return html;
  const center=x+room/2;
  const maxH=Math.min(height*(bright.length? .59:.71),small?56:72);
  const capacity=Math.max(1,Math.floor(reserve/(small?32:48)));
  if(other.length>capacity){
    const label=shelves[s]+' · '+spanYear(other);
    const ph=Math.max(14,Math.min(maxH,reserve/(ratio*1.29)));
    const pw=Math.min(reserve,ph*ratio*1.54);
    return html+stackButton(other,label,center,y,pw,ph,'Other releases on the '+shelves[s]+' shelf','muted-stack shelf-'+s);
  }
  const step=Math.min(reserve/other.length,maxH*ratio+14);
  const ph=Math.max(12,Math.min(maxH,(step-4)/ratio)),pw=ph*ratio;
  return html+other.map((m,i)=>{
    const pos=loc(center+(i-(other.length-1)/2)*step,y,step,Math.min(height-2,ph+12));
    return nodeButton(m,'quiet-tile',pos+`--poster-w:${px(pw)};--poster-h:${px(ph)};`,
      `<span class="print-wrap">${print(m)}</span>`,true);
  }).join('');
}
// A third depth of desktop Media Shelf. Keep the focus and both sets
// of direct neighbors in view, even when a branch needs several boards.
function bookshelf({w,h,cx,cy,n,up,down}){
  const both=up.length&&down.length;
  const hero=Math.min(w*(both ? .245:.34),330,h*.68);
  // A one-sided work has just one board, above or below the centered cover.
  const height=both?h-38:Math.min(h*.535,Math.max(154,h-174),438);
  const width=both?(w-hero-76)/2:Math.min(w-44,Math.max(510,(up.length+down.length)*231));
  const centerY=both?cy:up.length?h-height/2-12:height/2+12;
  let html=selectedCard(n,cx,centerY,hero,height);
  [up,down].forEach((list,dir)=>{
    if(!list.length)return;
    const center=!both?cx:dir?w-width/2-19:width/2+19;
    const room=both?h-58:h-height-64;
    const maxRows=Math.max(1,Math.floor(room/113));
    const rows=both?clamp(1,Math.ceil(list.length/Math.max(2,Math.floor(width/108))),maxRows):1;
    const pitch=Math.min(room/rows,342);
    const top=(both?cy:dir?cy+height/2:cy-height/2)+16-pitch*rows/2;
    html+=place('family-head shelf-section',center,top-21,width,32,branchHeading(list,dir));
    for(let r=0;r<rows;r++){
      const slice=list.slice(Math.floor(r*list.length/rows),Math.floor((r+1)*list.length/rows));
      const step=Math.min(width/slice.length,238);
      const y=top+pitch*(r+.5);
      html+=place('shelf-board '+shelfOf(n),center,y+pitch/2-4,width,5,'');
      slice.forEach((m,i)=>{
        const x=center+step*(i-(slice.length-1)/2);
        html+=pitch<114&&step>112?
          infoTile(m,x,y-4,step-10,pitch-16,'volume'):
          portrait(m,x,y-4,step-5,pitch-24,'volume');
      });
    }
  });
  return html;
}

function drawShelf(ctx){
  if(!mega())return singleShelf(ctx);
  const {w,h,n,linked,compact,columns,list}=ctx;
  const left=compact?46:clamp(82,w*.085,128),right=compact?5:15,top=compact?37:44;
  const capacity=clamp(4,Math.floor((h-top)/(compact?53:87)),8);
  const rows=shelfYears(list,n,capacity,linked);
  const cw=(w-left-right)/columns.length,bottom=h-5;
  const weights=rows.map(row=>{
    const extra=row.some(m=>ctx.indirect.has(m));
    if(row.includes(n))return extra?1.48:1.29;
    if(row.some(m=>linked.has(m))){
      const crowded=columns.some(s=>row.filter(m=>linked.has(m)&&m.shelf===s).length>1);
      return (extra?1.22:1)+(crowded ? .24:0);
    }
    return extra ? .72:compact ? .5:.54;
  });
  const unit=(bottom-top)/weights.reduce((sum,v)=>sum+v,0);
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
    const focus=row.includes(n),height=weights[r]*unit,y=rowStart+height*.5;
    rowStart+=height;
    const label=spanYear(row);
    const dates=compact?label.split('–').join('–<br>'):label;
    html+=place('row-year mono'+(focus?' now':''),left*.5,y,left-4,height-6,dates);
    if(focus)lines+=`<rect x="5" y="${y-height*.5+1}" width="${w-right-5}" height="${height-2}" rx="7" class="shelf-now"/>`;
    if(r)lines+=`<path class="row-rule" d="M8 ${y-height/2}H${w-right}"/>`;
    columns.forEach((s,i)=>{
      const x=left+(i+.5)*cw,group=row.filter(m=>m.shelf===s);
      html+=shelfTile(group,x,y,cw-3,height,ctx);
    });
  });
  return svg(lines)+html;
}

// All three overviews use the same connected works and their actual
// edges. Positions come entirely from the catalog and viewport, never the
// last selection. No featured cover, hidden root, or afterimage on return.
function separateStops(values,lo,hi,minimum){
  const gap=Math.min(minimum,(hi-lo)/Math.max(1,values.length-1));
  const result=[];
  values.forEach((v,i)=>{
    const start=i?result[i-1]+gap:lo;
    result.push(clamp(start,v,hi-gap*(values.length-i-1)));
  });
  return result;
}
function miniature(m,x,y,height,cls='',hit=height){
  const width=artWidth(m,height);
  const style=loc(x,y,Math.max(width,hit*.87),hit)+`--poster-w:${px(width)};--poster-h:${px(height)};`;
  return nodeButton(m,'mini-work '+cls,style,print(m),true);
}
function edgeCurve(a,b,vertical){
  const along=key=>(a[key]+b[key])/2;
  return vertical?`M${a.x} ${a.y}C${a.x} ${along('y')} ${b.x} ${along('y')} ${b.x} ${b.y}`:
    `M${a.x} ${a.y}C${along('x')} ${a.y} ${along('x')} ${b.y} ${b.x} ${b.y}`;
}
function thread(edge,path,cls,peer=item(edge.to)){
  return `<path class="wire ${cls} ${shelfOf(peer)}" data-from="${edge.from}" data-to="${edge.to}" d="${path}"/>`;
}
function overviewThreads(points,vertical){
  return edges.map(e=>thread(e,edgeCurve(points.get(item(e.from)),points.get(item(e.to)),vertical),'overview-wire')).join('');
}

// Place time along the long axis. Within each slice, alternate passes
// toward sources and successors to group related works and reduce crossings.
function paperOverview({list,w,h,compact}){
  const start=compact?44:33,end=compact?w-7:h-12;
  const axis=compact?h:w,span=end-start;
  const count=clamp(10,Math.round(Math.sqrt(list.length*axis/span)),23);
  const pitch=axis/count,step=span/Math.ceil(list.length/count);
  const size=Math.min(pitch*.63,step*.72,compact?33:54);
  const columns=Array.from({length:count},(_,i)=>list.slice(Math.floor(i*list.length/count),Math.floor((i+1)*list.length/count)));
  const pos=new Map(),points=new Map();
  const origin=m=>start+span*(order.indexOf(m.shelf)+.5)/order.length;
  for(const m of list)pos.set(m,origin(m));
  for(let pass=0;pass<8;pass++){
    const forward=!(pass%2);
    for(const col of forward?columns:columns.slice().reverse()){
      const target=new Map();
      for(const m of col){
        const family=forward&&m.up.length?m.up:!forward&&m.down.length?m.down:neighbors(m);
        const mean=family.reduce((sum,t)=>sum+pos.get(t),0)/family.length;
        target.set(m,mean*.68+pos.get(m)*.2+origin(m)*.12);
      }
      col.sort((a,b)=>target.get(a)-target.get(b)||timeOrder(a,b));
      const desired=col.map((m,i)=>target.get(m)*.58+(start+span*(i+.5)/col.length)*.42);
      const tracks=separateStops(desired,start+step*.5,end-step*.5,step*.92);
      col.forEach((m,i)=>pos.set(m,tracks[i]));
    }
  }
  let html='';
  columns.forEach((col,i)=>{
    const center=(i+.5)*pitch;
    const earliest=col.slice().sort(timeOrder)[0];
    if(i%Math.ceil((compact?60:82)/pitch)===0){
      html+=place('map-year mono',compact?20:center,compact?center:12,null,null,earliest.year);
    }
    col.forEach((m,j)=>{
      const time=center+(j%2?1:-1)*pitch*.095;
      const x=compact?pos.get(m):time,y=compact?time:pos.get(m);
      points.set(m,{x,y});
      html+=miniature(m,x,y,size,'trail-stop',size*1.17);
    });
  });
  return svg(overviewThreads(points,compact))+html;
}

// Equal-scale stops in release order. Zoom reveals jackets on narrow rails.
function signalOverview(ctx){
  const {list,w,h,compact}=ctx,lanes=signalBranches(ctx);
  const lead=compact?46:94,limit=(compact?h:w)-10;
  const pitch=((compact?w:h)-12)/lanes.length;
  const step=(limit-lead)/Math.max(...lanes.map(g=>g.list.length));
  const size=Math.min(pitch*.56,step*.76,39);
  const points=new Map(),dates=new Map(list.map((m,i)=>[m,lead+(limit-lead)*(i+.5)/list.length]));
  const point=(axis,lane)=>compact?[lane,axis]:[axis,lane];
  let html='',rails='';
  lanes.forEach((g,i)=>{
    const lane=6+pitch*(i+.5);
    html+=signalHead(g,...point(lead*.48,lane),compact?pitch-2:lead-9,compact?39:pitch-5);
    rails+=`<path class="rail shelf-${g.s}" d="M${point(lead,lane).join(' ')}L${point(limit,lane).join(' ')}"/>`;
    const targets=g.list.map((m,j)=>.62*dates.get(m)+.38*(lead+(limit-lead)*(j+.5)/g.list.length));
    const stops=separateStops(targets,lead+step*.45,limit-step*.45,step*.96);
    g.list.forEach((m,j)=>{
      const [x,y]=point(stops[j],lane);
      points.set(m,{x,y});
      const hit=Math.min(step*.96,38);
      if(compact){
        const style=loc(x,y,Math.min(pitch-3,33),hit)+`--diameter:${px(Math.min(10,size*.79))};--poster-h:${px(size)};--poster-w:${px(artWidth(m,size))};`;
        html+=nodeButton(m,'mini-work route-dot',style,marker(m)+print(m),true);
      }else html+=miniature(m,x,y,size,'rail-stop',hit);
    });
  });
  return svg(rails+overviewThreads(points,compact))+html;
}

// Each shelf keeps its own column. Fit one common cover scale across
// periods, giving busier eras more rows instead of featuring a single work.
function shelfOverview({w,h,list,compact}){
  const left=compact?44:105,top=compact?42:49;
  const cw=(w-left-(compact?5:17))/order.length;
  const room=h-top-6,bands=periodGroups(list);
  const cells=bands.map(b=>order.map(s=>b.list.filter(m=>m.shelf===s)));
  const cols=(s,size)=>Math.max(1,Math.floor((cw-5)/(size*(s==='music'?1.24:.96))));
  const rowCounts=size=>cells.map(row=>Math.max(...row.map((cell,i)=>Math.ceil(cell.length/cols(order[i],size)))));
  let size=compact?38:86,rows=rowCounts(size);
  while(size>6&&rows.reduce((sum,r)=>sum+r*size*1.22+4,0)>room)rows=rowCounts(--size);
  const unit=(room-bands.length*4)/rows.reduce((a,b)=>a+b,0);
  const points=new Map();
  let html=place('shelf-year mono',left*.5,top*.5,null,null,'Year '+icon('down')),lines='';
  order.forEach((s,i)=>{
    const x=left+(i+.5)*cw;
    html+=signalHead({s},x,top/2,cw-2,top-3);
    lines+=`<rect class="column shelf-${s}" x="${x-cw/2+1}" y="${top-4}" width="${cw-2}" height="${room+4}" rx="6"/><path class="column-top shelf-${s}" d="M${x-cw/2+4} ${top-3}h${cw-8}"/>`;
  });
  let y=top;
  cells.forEach((row,j)=>{
    const rh=rows[j]*unit+4;
    html+=place('mono row-year',left/2,y+rh/2,left-2,rh-3,esc(compact?bands[j].short:bands[j].label));
    if(j)lines+=`<path class="row-rule" d="M6 ${y}h${w-14}"/>`;
    row.forEach((cell,i)=>{
      const per=cols(order[i],size),nr=Math.ceil(cell.length/per);
      cell.forEach((m,k)=>{
        const r=Math.floor(k/per),count=Math.min(per,cell.length-r*per);
        const xx=left+(i+.5)*cw+(k%per-(count-1)*.5)*Math.min((cw-4)/count,size*(m.shelf==='music'?1.4:1.02));
        const yy=y+rh/2+(r-(nr-1)/2)*unit;
        points.set(m,{x:xx,y:yy});
        html+=miniature(m,xx,yy,size,'shelf-stop',size*1.08);
      });
    });
    y+=rh;
  });
  return svg(lines+overviewThreads(points,true))+html;
}
function catalogMap(ctx){
  if(layoutLook()===1)return paperOverview(ctx);
  if(layoutLook()===3)return signalOverview(ctx);
  return shelfOverview(ctx);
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
  if(!menu.hidden||hot===el||dragged||!el||!fan.hidden||!layer.hidden)return;
  clearHover();
  const n=item(el.dataset.id);
  if(!n)return;
  hot=el;
  el.classList.add('is-hot');
  const wires=mega()&&n===active()?[]:$$('[data-link="'+n.id+'"],[data-from="'+n.id+'"],[data-to="'+n.id+'"]',world);
  if(wires.length){
    world.classList.add('has-highlight');
    wires.forEach(w=>w.classList.add('is-hot'));
  }
  if(!show||(!el.dataset.tip&&state.zoom>=.55)||device.clientWidth<=700)return;
  const b=el.getBoundingClientRect(),p=plot.getBoundingClientRect(),e=browsing()?null:edgeBetween(n,active());
  tip.innerHTML=eyebrow(n)+'<strong>'+esc(n.title)+'</strong><small>'+esc(creditLine(n))+(e?' · '+esc(e.kind):'')+'</small>';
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
  if(layoutLook()===3&&mega()&&!browsing()&&world.dataset.spacing!==String(signalSpacing()))return draw(smooth);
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
  closeFan();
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
  if(!dragged || hot){clearHover();closeFan()}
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
    if(dragged)saveMap();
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
  zoomAt(state.zoom*Math.exp(-delta*(e.ctrlKey ? .009:.0024)),x,y);
},{passive:false});
plot.addEventListener('pointerover',queueFan);
plot.addEventListener('pointerout',leaveFan);
// A replacement map can appear under a stationary pointer. Wait for
// deliberate movement before lighting a cover or showing its tooltip.
plot.addEventListener('pointermove',e=>{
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
function toggleSort(){
  if(!canSort())return;
  const animate=!reducedMotion.matches&&Element.prototype.animate;
  const starts=new Map();
  if(animate)for(const el of $$('.node',world))starts.set(el.dataset.id,el.getBoundingClientRect());
  state.sorted=!state.sorted;
  refresh();record();
  say(state.sorted?'Paper Trail sorted by shelf.':'Paper Trail in release order.');
  if(!animate)return;
  const motion={duration:320,easing:'cubic-bezier(.2,.8,.26,1)'};
  for(const el of $$('.node',world)){
    const a=starts.get(el.dataset.id);
    if(!a)continue;
    const b=el.getBoundingClientRect();
    const x=a.x-b.x+(a.width-b.width)/2,y=a.y-b.y+(a.height-b.height)/2;
    el.animate([{translate:px(x)+' '+px(y)},{translate:'0 0'}],motion);
  }
  $('.map-svg',world)?.animate([{opacity:0},{opacity:1}],motion);
}
function doAction(what){
  switch(what){
    case 'sort':toggleSort();break;
    case 'bookshelf':openBookshelf();break;
    case 'in':zoomStep(1);break;
    case 'out':zoomStep(-1);break;
    case 'reset':resetCamera();break;
    case 'find':showPicker();break;
    case 'resume':selectWork(active());break;
    case 'spin':
      paused=!paused;
      try{localStorage.setItem('cs.orbit.paused',String(paused))}catch{}
      syncSpin();break;
    case 'deselect':deselect();break;
    case 'closeFan':closeFan(true);break;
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
  for(const el of $$('.node,.quiet-cluster,.muted-stack,.tag-fan',world)){
    const b=el.getBoundingClientRect();
    if(!b.width||!b.height)continue;
    const d=Math.hypot(e.clientX-b.x-b.width*.5,e.clientY-b.y-b.height*.5);
    if(d<radius){best=el;radius=d}
  }
  return best;
}
document.addEventListener('click',e=>{
  if(more.contains(e.target))return menu.hidden?openMenu():closeMenu(true);
  if(!menu.hidden){
    if(menu.contains(e.target)){
      if(!e.target.closest('button'))return;
      if(!zoomButtons.contains(e.target))closeMenu(true);
    }else{
      closeMenu();
      if(plot.contains(e.target))return;
    }
  }
  if(blockClick&&plot.contains(e.target)&&e.detail){blockClick=false;return}
  if(spread&&!fan.contains(e.target)&&!spread.anchor.contains(e.target)){
    closeFan();
    if(plot.contains(e.target)&&!e.target.closest('button'))return;
  }
  if(e.target===layer){back();return}
  if(e.target.closest('a'))return;
  // Let labels stay inert even on maps that use a blank tap to deselect.
  if(e.target.closest('.branch-name,.type-head,.route-head,.row-year,.tag-year,.time-year,.shelf-year'))return;
  const btn=e.target.closest('button')||nearbyStop(e);
  if(!btn){
    if(hasOverview()&&plot.contains(e.target)&&layer.hidden)return deselect();
    if(dialog?.type==='details'&&layer.contains(e.target)&&!window.getSelection()?.toString())back();
    return;
  }
  if(btn.disabled)return;
  const d=btn.dataset;
  if(d.slide!==undefined)return showGuide(+d.slide);
  if(d.look)return changeView('look',+d.look);
  if(d.destination)return openEntry(d.destination);
  if(d.tree)return openMap(d.tree,d.root,d.all==='1');
  if(d.work)return openEntry('work',d.work);
  if(d.kind)return showPicker(d.kind);
  if(d.library&&state.screen!=='library')return openEntry('library',state.work,d.library);
  if(d.library||d.layout){
    if(d.library)state.shelf=d.library;
    if(d.layout)state.layout=d.layout;
    renderEntry();entry.scrollTop=0;saveMap();
    if(!e.detail)$(d.library?'[data-library="'+d.library+'"]':'[data-layout="'+d.layout+'"]',entry)?.focus({preventScroll:true});
    return;
  }
  if(d.theme)return changeView('theme',d.theme);
  if(d.turn)return fanPage(spread.page+Number(d.turn),!e.detail);
  if(d.searchShelf)return showPicker(d.searchShelf);
  if(d.searchFilter){
    dialog.filter=d.searchFilter;
    $('#query').oninput();
    return;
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
  if(d.group!==undefined)openFan(groups[d.group],btn,false,!e.detail);
});
document.addEventListener('keydown',e=>{
  if(menuKey(e))return;
  if(spread){
    if(e.key==='Escape'){e.preventDefault();closeFan(true);return}
    if(fan.contains(e.target)&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      const step=e.key==='ArrowLeft'?-1:1;
      const cards=$$('.fan-card',fan),next=cards.indexOf(document.activeElement)+step;
      if(cards[next])cards[next].focus();
      else{
        fanPage(spread.page+step);
        $$('.fan-card',fan).at(step<0?-1:0).focus();
      }
      return;
    }
  }
  if(!layer.hidden){
    if(e.key==='Escape'||(e.altKey&&e.key==='ArrowLeft')){e.preventDefault();back();return}
    if(dialog?.type==='guide'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      const next=dialog.step+(e.key==='ArrowRight'?1:-1);
      if(next===3)finishGuide();else if(next>=0)showGuide(next);
      return;
    }
    const focusables=$$('input,button:not(:disabled),a[href]',layer).filter(el=>el.getClientRects().length);
    if(e.key==='Tab'){
      const i=focusables.indexOf(document.activeElement);
      if(i===-1||(!e.shiftKey&&i===focusables.length-1)||(e.shiftKey&&i===0)){
        e.preventDefault();focusables.at(e.shiftKey?-1:0)?.focus();
      }
    }
    if(dialog?.type==='find'){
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
  if(!onMap()){
    if(e.key==='Escape'&&parentLabel)back();
    return;
  }
  if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){e.preventDefault();showPicker();return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'){clearHover();if(state.book)return leaveBookshelf();deselect();return}
  const key={'+':'in','=':'in','-':'out','0':'reset'}[e.key];
  if(key){e.preventDefault();doAction(key)}
});
reducedMotion.addEventListener('change',e=>{
  if(e.matches){paused=true;syncSpin()}
});
if(history.state?.treePreview===4)restoreVisit(history.state);
else{refresh();record()}
maybeGuide(params.get('tour')==='1');
requestAnimationFrame(()=>{
  body.classList.add('ready');
  if(params.get('menu')==='1'&&onMap()&&!dialog)openMenu();
});
function adapt(){
  if(!onMap())return;
  const prev=state.look;
  if(state.book&&state.fromShelf&&!desktop()&&!dialog)return leaveBookshelf();
  refresh({pages:false});
  if(prev!==state.look||state.book!==history.state?.map?.book)saveMap();
  if(dialog?.type==='guide')showGuide(prev===state.look?dialog.step:0);
}
const observe=new ResizeObserver(()=>{
  const dims=[plot.clientWidth,plot.clientHeight,device.clientWidth].join(',');
  if(dims!==lastSize)adapt();
});
observe.observe(plot);
mobileInput.addEventListener('change',adapt);
document.fonts.ready.then(()=>{if(onMap()){syncCrumbs();draw()}});
})();
