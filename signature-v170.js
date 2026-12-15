'use strict';
/* Signature layer: compose the tested dashboard instead of replacing data/auth flows. */
function ms17Greeting(name,date=new Date()){
 const hour=Number(new Intl.DateTimeFormat('nb-NO',{hour:'2-digit',hourCycle:'h23',timeZone:'Europe/Oslo'}).format(date));
 const first=String(name||'').trim().split(/\s+/)[0];
 return (hour<5?'Hei':hour<10?'God morgen':hour<17?'God dag':hour<23?'God kveld':'Hei')+(first?', '+first:'');
}
function ms17Filter(query,favoritesOnly,items){
 const q=String(query||'').trim().toLocaleLowerCase('nb-NO');
 return items.map(x=>(!favoritesOnly||x.favorite)&&(!q||String(x.label).toLocaleLowerCase('nb-NO').includes(q)));
}
const ms17OriginalRender=h15Render;
h15Render=function(p){
 ms17OriginalRender(p);
 const s=H15.current,root=s?.root;if(!root||!root.isConnected)return;
 const title=p.querySelector(':scope > h1'),date=p.querySelector(':scope > p');
 if(title&&date){
  const hero=el('section','ms17-hero'),intro=el('div','');
  title.textContent=ms17Greeting(msAccount?.display_name);
  intro.append(el('div','ms17-kicker','Ditt arbeidsområde'),title,date);
  hero.append(intro,btn('Tilpass forsiden',()=>h15Customize(s)));
  p.prepend(hero);
 }
 const toolbar=root.querySelector('.h15-toolbar'),grid=s.grid,head=root.querySelector('.h15-module-head'),modulesGrid=root.querySelector('.h15-modules');
 if(!toolbar||!head||!modulesGrid)return;
 const customize=[...toolbar.querySelectorAll('button')].find(b=>b.textContent==='Tilpass dashboard');
 if(customize)customize.remove();
 const doc=btn('Dokumenter',()=>openModule('documents','Dokumentbibliotek'),'btn ms17-create-doc');
 toolbar.insertBefore(doc,s.refresh);
 const heading=el('div','ms17-section-heading');heading.append(head.querySelector('h2'),el('p','','Velg hvor du vil arbeide.'));
 const controls=el('div','ms17-module-controls'),search=el('input','');search.type='search';search.placeholder='Finn arbeidsområde';search.setAttribute('aria-label','Filtrer arbeidsområder');
 let only=false;const fav=btn('Favoritter',()=>{only=!only;fav.setAttribute('aria-pressed',String(only));fav.classList.toggle('primary',only);filter()});fav.setAttribute('aria-pressed','false');
 const settings=head.querySelector('button');controls.append(search,fav);if(settings)controls.append(settings);head.replaceChildren(heading,controls);
 const tiles=[...modulesGrid.querySelectorAll('.module-tile')],empty=el('p','muted ms17-no-modules','Ingen arbeidsområder passer filteret.');empty.hidden=true;modulesGrid.append(empty);
 function filter(){const hits=ms17Filter(search.value,only,tiles.map(t=>({label:t.querySelector('.module-open')?.textContent||'',favorite:t.querySelector('.favorite')?.getAttribute('aria-pressed')==='true'})));tiles.forEach((t,i)=>{t.hidden=!hits[i]});empty.hidden=hits.some(Boolean)}
 search.addEventListener('input',filter);
 const overview=el('div','ms17-overview-head'),oh=el('div','ms17-section-heading');oh.append(el('h2','','Din oversikt'),el('p','','Frister, fremdrift og det du jobber med.'));overview.append(oh,btn('Tilpass',()=>h15Customize(s)));
 root.insertBefore(head,grid);root.insertBefore(modulesGrid,grid);root.insertBefore(overview,grid);
 const footer=p.querySelector(':scope > .footer');if(footer)footer.textContent='Menes Solution · V17.0 · Signature';
};
function ms17Notifications(){
 if(!msAccount)return;
 const g=msGeneration,dialog=calDialog('Varslinger'),host=el('div','ms17-notice-list'),quick=el('div','quick');
 const go=(tab)=>{dialog.close();openModule('settings',tab)};
 quick.append(btn('Alle fristvarsler',()=>go('Varslinger'),'btn primary'),btn('Systemmeldinger',()=>go('Systemmeldinger')));
 dialog.append(el('p','muted','Frister og meldinger fra arbeidsområdet.'),host,quick);
 host.append(el('p','muted','Henter varsler …'));
 const alive=()=>g===msGeneration&&!!msAccount&&dialog.open&&host.isConnected;
 Promise.allSettled([Promise.resolve().then(()=>v4Load('task')),Promise.resolve().then(()=>msRest('ms_v9_notices?published=eq.true&select=title,body,severity&order=created_at.desc&limit=3'))]).then(([tasks,notices])=>{
  if(!alive())return;host.replaceChildren();
  if(tasks.status==='fulfilled'){const a=h15Tasks(tasks.value,v4Today());host.append(el('h3','','Frister'));if(!a.due.length)host.append(el('p','muted','Ingen oppgaver med utløpt frist eller frist i dag.'));for(const x of a.due.slice(0,5))h15Line(host,x.title,v4Date(x.due_date),()=>{dialog.close();v4Edit('task',x)});if(a.due.length>5)host.append(el('p','muted','+'+(a.due.length-5)+' flere frister'))}
  else host.append(el('p','muted','Kunne ikke hente oppgavefrister.'));
  host.append(el('h3','','Systemmeldinger'));
  if(notices.status==='fulfilled'){for(const x of notices.value){const n=el('div','a9-notice');n.dataset.severity=x.severity;n.append(el('strong','',x.title),el('p','a9-text',x.body));host.append(n)}if(!notices.value.length)host.append(el('p','muted','Ingen publiserte systemmeldinger.'))}
  else host.append(el('p','muted','Kunne ikke hente systemmeldinger.'));
 });
}
const ms17Bell=document.getElementById('ms17Bell');if(ms17Bell)ms17Bell.addEventListener('click',ms17Notifications);
document.getElementById('profileDialog')?.classList.add('ms17-profile-menu');
