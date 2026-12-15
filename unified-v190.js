'use strict';
/* V19: shared navigation and saved workspace shortcuts. No new backend or permission changes. */
const MS19_IDS=['documents','tasks','calendar','projects','school','finance','development','games','notes'];
const MS19_HOME={id:'home',tab:''};
const MS19={prefs:null,current:null,history:[],back:null,initialized:false};
function ms19Normalize(p={}){
 const ids=a=>Array.isArray(a)?[...new Set(a.filter(x=>MS19_IDS.includes(x)))]:[];
 const tabs=Array.isArray(p?.tabs)?p.tabs.filter(x=>x&&MS19_IDS.includes(x.id)&&x.id!=='notes'&&typeof x.tab==='string'&&x.tab.length<=100):[];
 const pins=Array.isArray(p?.pins)?p.pins.filter(x=>x&&['document','project','task'].includes(x.kind)&&typeof x.id==='string'&&/^[0-9a-f-]{36}$/i.test(x.id)&&typeof x.title==='string').map(x=>({kind:x.kind,id:x.id,title:x.title.slice(0,160)})):[];
 return {dock:p?.dock===null||!Array.isArray(p?.dock)?null:ids(p.dock).slice(0,6),position:['bottom','left','right'].includes(p?.position)?p.position:'bottom',size:p?.size==='compact'?'compact':'normal',hidden:ids(p?.hidden),tabs:[...new Map(tabs.map(t=>[t.id,{id:t.id,tab:t.tab}])).values()].slice(0,8),pins:[...new Map(pins.map(t=>[t.kind+':'+t.id,t])).values()].slice(0,12),showTabs:p?.showTabs!==false,restore:p?.restore!==false};
}
function ms19RouteEqual(a,b){return !!a&&!!b&&a.id===b.id&&a.tab===b.tab}
function ms19UpdateTabs(tabs,route){if(route.id==='home'||route.id==='settings')return tabs;const next=tabs.map(t=>t.id===route.id?route:t);if(!next.some(t=>t.id===route.id))next.push(route);return next.slice(-8)}
function ms19Prefs(){return MS19.prefs||(MS19.prefs=ms19Normalize())}
function ms19Save(){if(msAccount)msSaveSoon()}
function ms19Allowed(r){if(r?.id==='home')return true;const m=moduleBy(r?.id);return !!m&&!m.reserved&&allowedTabs(m).includes(r.tab)}
function ms19Go(r){if(r.id==='home')portal();else if(ms19Allowed(r))openModule(r.id,r.tab)}
const ms19LoadBase=u6DashboardLoad,ms19DataBase=u6DashboardData;
u6DashboardLoad=function(p){ms19LoadBase(p);MS19.prefs=ms19Normalize(p?.unified);MS19.history=[];MS19.current=null;MS19.back=null;MS19.initialized=false;ms19Layout()};
u6DashboardData=function(){return {...ms19DataBase(),unified:ms19Prefs()}};
function ms19Layout(){const p=ms19Prefs(),w=$('workspace');w.dataset.ms19Dock=p.position;w.dataset.ms19Size=p.size;w.classList.toggle('ms19-tabs-off',!p.showTabs)}
function ms19Capture(){
 if(!msAccount)return;const r=state.active?{id:state.active.id,tab:state.tab}:MS19_HOME;
 if(!ms19Allowed(r))return;const p=ms19Prefs();
 if(!MS19.initialized){MS19.initialized=true;if(!p.restore)p.tabs=[]}
 if(!ms19RouteEqual(MS19.current,r)){
  if(MS19.back&&Date.now()<=MS19.back.until&&ms19RouteEqual(MS19.back.route,r)){MS19.history.pop();MS19.back=null}
  else{if(MS19.current)MS19.history.push(MS19.current);MS19.history=MS19.history.slice(-30);MS19.back=null}
  MS19.current=r;const old=JSON.stringify(p.tabs);p.tabs=ms19UpdateTabs(p.tabs,r);if(JSON.stringify(p.tabs)!==old)ms19Save();
 }
 ms19RenderTabs();ms18Dock();
}
function ms19Back(){const route=MS19.history.at(-1);if(!route)return;MS19.back={route,until:Date.now()+15000};ms19Go(route)}
function ms19RenderTabs(){
 const host=$('ms19Tabs'),p=ms19Prefs();host.replaceChildren();if(!msAccount)return;
 const tabs=p.tabs.filter(ms19Allowed);host.hidden=!tabs.length||!p.showTabs;
 for(const t of tabs){const m=moduleBy(t.id),wrap=el('div','ms19-tab'),b=btn('',()=>ms19Go(t),'ms19-tab-open');b.append(ms18Icon(m),el('span','',m.name));b.title=m.name+' – '+t.tab;if(state.active?.id===t.id){wrap.classList.add('active');b.setAttribute('aria-current','page')}
 const x=btn('×',()=>{p.tabs=p.tabs.filter(y=>y.id!==t.id);ms19Save();ms19RenderTabs()},'ms19-tab-close');x.setAttribute('aria-label','Fjern fane '+m.name);wrap.append(b,x);host.append(wrap)}
 $('ms19Back').disabled=!MS19.history.length;
}
const ms19RenderBase=renderTab;
renderTab=function(...args){const result=ms19RenderBase(...args);ms19Capture();return result};
const ms19HomeBase=h15Render;
h15Render=function(p){ms19HomeBase(p);ms19Capture();ms19Home(p)};
const ms19LockBase=msLock;
msLock=function(){ms19LockBase();MS19.current=null;MS19.history=[];MS19.back=null;MS19.initialized=false;$('ms19PinSearch').value='';$('ms19PinSearch').oninput=null;$('ms19Tabs').replaceChildren();$('ms19Tabs').hidden=true;$('ms19Back').disabled=true;$('ms19PanelBody').replaceChildren();$('ms19PrefsBody').replaceChildren();$('ms19PinBody').replaceChildren()};
function ms19DockIds(){const p=ms19Prefs(),base=p.dock===null?ms18DockIds(state.favorites,MS19_IDS):p.dock;return base.filter(id=>!p.hidden.includes(id))}
ms18Dock=function(){
 const dock=$('ms18Dock');dock.replaceChildren();if(!msAccount)return;ms19Layout();
 const add=(name,pic,fn,current=false)=>{const b=btn('',fn,'ms18-dock-button');b.append(pic,el('span','',name));b.title=name;b.setAttribute('aria-label',name);if(current)b.setAttribute('aria-current','page');dock.append(b)};
 add('Hjem',ms18Logo(),()=>portal(),!state.active);
 for(const id of ms19DockIds()){const m=ms18Module(id);if(!m||m.reserved)continue;add(m.name,ms18Icon(m),()=>{const last=ms19Prefs().tabs.find(t=>t.id===id);if(last&&ms19Allowed(last))ms19Go(last);else ms18Go(id)},state.active?.id===id)}
 add('Alle',ms18Svg('M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'),ms18Library);add('Søk',icon('search'),showSearch);
};
function ms19OpenPrefs(){
 if(!msAccount)return;const d=$('ms19PrefsDialog'),host=$('ms19PrefsBody'),p=ms19Prefs(),draft=ms19Normalize(p);if(draft.dock===null)draft.dock=ms18DockIds(state.favorites,MS19_IDS);
 host.replaceChildren();if(!d.open)d.showModal();
 const field=(title,choices,key)=>{const l=el('label','cal-field',title),select=el('select','cal-input');for(const [v,n] of choices){const o=el('option','',n);o.value=v;select.append(o)}select.value=draft[key];select.onchange=()=>draft[key]=select.value;l.append(select);host.append(l)};
 const toggle=(label,key)=>{const l=el('label','task-row'),i=el('input','');i.type='checkbox';i.checked=draft[key];i.onchange=()=>draft[key]=i.checked;l.append(i,el('span','',label));host.append(l)};
 field('Plassering av Dock',[['bottom','Nederst'],['left','Venstre'],['right','Høyre']],'position');field('Størrelse',[['normal','Normal'],['compact','Kompakt']],'size');toggle('Vis arbeidsfaner', 'showTabs');toggle('Husk faner mellom innlogginger','restore');
 const list=el('div','ms19-pref-list');host.append(el('h3','','Arbeidsområder i Dock'),el('p','muted','Velg opptil seks. Flytt valgte moduler opp eller ned.'),list);
 function draw(){list.replaceChildren();const order=[...draft.dock,...MS19_IDS.filter(x=>!draft.dock.includes(x))];for(const id of order){const m=ms18Module(id);if(!m)continue;const row=el('div','ms19-pref-row'),l=el('label','task-row'),box=el('input','');box.type='checkbox';box.checked=draft.dock.includes(id);box.disabled=!box.checked&&draft.dock.length>=6;box.onchange=()=>{draft.dock=box.checked?[...draft.dock,id]:draft.dock.filter(x=>x!==id);draw()};l.append(box,el('span','',m.name));row.append(l);if(box.checked){const i=draft.dock.indexOf(id);for(const [delta,label] of [[-1,'↑'],[1,'↓']]){const b=btn(label,()=>{const next=[...draft.dock];[next[i],next[i+delta]]=[next[i+delta],next[i]];draft.dock=next;draw()});b.disabled=i+delta<0||i+delta>=draft.dock.length;b.setAttribute('aria-label','Flytt '+m.name+' '+(delta<0?'opp':'ned'));row.append(b)}}list.append(row)}}
 draw();const hidden=el('div','ms19-pref-list');host.append(el('h3','','Skjul fra forside og Dock'),el('p','muted','Skjulte arbeidsområder kan fortsatt åpnes via Alle og søk.'),hidden);
 for(const id of MS19_IDS.filter(x=>x!=='notes')){const m=ms18Module(id);if(!m)continue;const l=el('label','task-row'),i=el('input','');i.type='checkbox';i.checked=draft.hidden.includes(id);i.onchange=()=>{draft.hidden=i.checked?[...draft.hidden,id]:draft.hidden.filter(x=>x!==id)};l.append(i,el('span','',m.name));hidden.append(l)}
 const actions=el('div','quick');actions.append(btn('Standard',()=>{MS19.prefs=ms19Normalize({tabs:p.tabs,pins:p.pins});ms19Save();d.close();ms19RefreshShell()}),btn('Lagre',()=>{const current=ms19Prefs();MS19.prefs=ms19Normalize({...draft,tabs:current.tabs,pins:current.pins});ms19Save();d.close();ms19RefreshShell()},'btn primary'));host.append(actions);
}
function ms19RefreshShell(){ms19Layout();ms18Dock();ms19RenderTabs();if(!state.active)portal()}
function ms19Home(p){
 const prefs=ms19Prefs(),fav=p.querySelector('.ms18-favorite-grid');if(fav){fav.replaceChildren();const ids=(state.favorites.length?state.favorites:MS18.defaults).filter(id=>!prefs.hidden.includes(id));for(const id of ids){const m=ms18Module(id);if(!m||m.reserved)continue;const b=btn('',()=>ms18Go(id),'ms18-app ms18-home-app');b.append(ms18Icon(m),el('strong','',m.name));fav.append(b)}if(!fav.childNodes.length)fav.append(el('p','muted','Ingen synlige favoritter. Åpne Alle arbeidsområder.'))}
 const root=p.querySelector('.h15-home'),anchor=root?.querySelector('.ms18-favorites');if(!root||!anchor)return;
 const block=el('section','ms19-pins'),head=el('div','ms18-section-head'),list=el('div','ms19-pin-grid');head.append(el('h2','','Festet'),btn('Fest snarvei',ms19PinPicker));block.append(head,list);anchor.after(block);
 for(const pin of prefs.pins){const row=el('div','ms19-pin'),b=btn('',()=>ms19OpenPin(pin),'ms19-pin-open');b.append(ms19PinIcon(pin.kind),el('span','',pin.title));b.title=pin.title;const x=btn('×',()=>{ms19Prefs().pins=ms19Prefs().pins.filter(y=>y.id!==pin.id||y.kind!==pin.kind);ms19Save();portal()},'ms19-tab-close');x.setAttribute('aria-label','Fjern '+pin.title);row.append(b,x);list.append(row)}
 if(!prefs.pins.length)list.append(el('p','muted','Fest et dokument, prosjekt eller en oppgave du bruker ofte.'));
}
function ms19PinIcon(kind){return kind==='task'?icon('tasks'):kind==='project'?ms18Icon(moduleBy('projects')):icon('folder')}
function ms19RecordPath(pin){return s10Key(pin.kind==='task'?'ms_items':'ms_workspace_records',pin.id)+'&kind=eq.'+pin.kind+'&deleted_at=is.null&select=*'}
async function ms19OpenPin(pin){const g=msGeneration;try{const rows=await msRest(ms19RecordPath(pin));if(g!==msGeneration||!msAccount)return;const x=rows[0];if(!x){toast('Oppføringen finnes ikke lenger. Fjern snarveien om ønskelig.');return}if(pin.kind==='document')d7GlobalOpen(x.id);else if(pin.kind==='project')p8Open(x.id);else v4Edit('task',x)}catch{if(g===msGeneration)toast('Kunne ikke åpne snarveien.')}}
async function ms19PinPicker(){
 if(!msAccount)return;const d=$('ms19PinDialog'),host=$('ms19PinBody'),search=$('ms19PinSearch'),g=msGeneration,uid=msAccount.user_id;let rows=[];search.value='';host.replaceChildren(el('p','muted','Henter dine oppføringer …'));if(!d.open)d.showModal();search.focus();
 const alive=()=>msGeneration===g&&msAccount?.user_id===uid&&d.open;function draw(){if(!alive())return;host.replaceChildren();const q=search.value.trim().toLocaleLowerCase('nb-NO'),hits=rows.filter(x=>[x.title,x.kind==='task'?'oppgave':x.kind==='project'?'prosjekt':'dokument',x.category].join(' ').toLocaleLowerCase('nb-NO').includes(q)).slice(0,40);for(const x of hits){const pin={id:x.id,kind:x.kind,title:x.title},exists=ms19Prefs().pins.some(y=>y.id===x.id&&y.kind===x.kind);const row=el('div','ms19-pin-choice'),b=btn('',()=>{const p=ms19Prefs();if(exists)p.pins=p.pins.filter(y=>y.id!==x.id||y.kind!==x.kind);else if(p.pins.length<12)p.pins.push(pin);else{toast('Maks 12 snarveier.');return}ms19Save();draw()},'btn');b.textContent=exists?'Fjern':'Fest';row.append(ms19PinIcon(x.kind),el('span','',x.title),b);host.append(row)}if(!hits.length)host.append(el('p','muted','Ingen treff.'));else if(rows.length>40&&!q)host.append(el('p','muted','Søk for å finne flere oppføringer.'))}
 d.addEventListener('close',()=>{search.oninput=null;host.replaceChildren();if(msAccount&&msGeneration===g&&!state.active)portal()},{once:true})
 search.oninput=draw;try{const [docs,projects,tasks]=await Promise.all([s10Rows('document'),s10Rows('project'),v4Load('task')]);if(!alive())return;rows=[...docs.filter(x=>!x.deleted_at&&x.status!=='archived'),...projects.filter(x=>!x.deleted_at&&x.status!=='archived'),...tasks.filter(x=>!x.deleted_at&&!x.archived)].sort((a,b)=>String(b.updated_at||b.created_at||'').localeCompare(String(a.updated_at||a.created_at||'')));draw()}catch{if(alive())host.replaceChildren(el('p','muted','Kunne ikke hente oppføringer.'))}

}
function ms19SidePanel(){
 if(!msAccount)return;const d=$('ms19Panel'),host=$('ms19PanelBody'),g=msGeneration,uid=msAccount.user_id;host.replaceChildren(el('p','muted','Henter arbeidsoversikt …'));if(!d.open)d.showModal();
 const alive=()=>d.open&&msGeneration===g&&msAccount?.user_id===uid;
 Promise.allSettled([v4Load('task'),s10Rows('document')]).then(([t,f])=>{if(!alive())return;host.replaceChildren();const grid=el('div','ms19-split'),tasks=el('section','ms19-split-pane'),docs=el('section','ms19-split-pane'),preview=el('div','ms19-preview');tasks.append(el('h3','','Åpne oppgaver'));docs.append(el('h3','','Dokumenter'));grid.append(tasks,docs);host.append(grid,preview);
 const show=(x,kind)=>{preview.replaceChildren(el('h3','',x.title),el('p','muted',kind==='task'?(x.due_date?'Frist: '+v4Date(x.due_date):'Ingen frist'):(x.category||'Rotmappe')),el('p','ms19-preview-text',String(x.body||'Ingen tekst tilgjengelig. Åpne oppføringen for full visning.').slice(0,2000)),btn('Åpne',()=>{d.close();if(kind==='task')v4Edit('task',x);else d7GlobalOpen(x.id)},'btn primary'))};
 for(const [result,section,kind] of [[t,tasks,'task'],[f,docs,'document']]){if(result.status!=='fulfilled'){section.append(el('p','muted','Kunne ikke hente.'));continue}const rows=result.value.filter(x=>!x.deleted_at&&!x.archived&&x.status!=='archived'&&(kind!=='task'||!x.done)).slice(0,12);for(const x of rows)section.append(btn(x.title,()=>show(x,kind),'ms19-preview-row'));if(!rows.length)section.append(el('p','muted','Ingen oppføringer.'))}
 });
}
function ms19Focus(){if(!msAccount)return;state.focus=$('workspace').classList.toggle('focus-mode');$('focus').setAttribute('aria-pressed',String(state.focus));$('ms19Focus').setAttribute('aria-pressed',String(state.focus))}
$('ms19Back').addEventListener('click',ms19Back);
$('ms19Create').addEventListener('click',()=>u6Quick());
$('ms19Compare').addEventListener('click',ms19SidePanel);
$('ms19Focus').addEventListener('click',ms19Focus);
$('ms19PrefsOpen').addEventListener('click',()=>{$('profileDialog').close();ms19OpenPrefs()});
$('ms19PanelOpen').addEventListener('click',()=>{$('profileDialog').close();ms19SidePanel()});
$('ms19FocusOpen').addEventListener('click',()=>{$('profileDialog').close();ms19Focus()});
for(const [button,dialog] of [['ms19PrefsClose','ms19PrefsDialog'],['ms19PanelClose','ms19Panel'],['ms19PinClose','ms19PinDialog']])$(button).addEventListener('click',()=>$(dialog).close());
$('searchInput').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const b=$('searchResults').querySelector('button');if(b){e.preventDefault();b.focus()}}else if(e.key==='Enter'){const b=$('searchResults').querySelector('button');if(b){e.preventDefault();b.click()}}});
$('searchResults').addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp'].includes(e.key))return;const buttons=[...$('searchResults').querySelectorAll('button')],i=buttons.indexOf(document.activeElement);if(i<0)return;e.preventDefault();if(e.key==='ArrowUp'&&i===0)$('searchInput').focus();else buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus()});
document.addEventListener('keydown',e=>{if(!msAccount||!e.altKey||!(e.ctrlKey||e.metaKey)||e.repeat||document.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable)return;const key=e.key.toLowerCase();if(key==='n'){e.preventDefault();u6Quick()}else if(key==='f'){e.preventDefault();ms19Focus()}else if(key==='arrowleft'){e.preventDefault();ms19Back()}});
