'use strict';
/* V18: native-style launcher, dock and private account photo. */
const MS18={photo:'',categories:[['Mitt arbeid',['tasks','calendar','documents','projects','notes']],['Personlig',['school','finance']],['Utvikling og fritid',['development','games']]],defaults:['documents','tasks','calendar','projects']};
function ms18ValidPhoto(x){return typeof x==='string'&&x.length<=18000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(x)?x:''}
function ms18DockIds(favorites,valid){return [...new Set([...favorites,...MS18.defaults])].filter(id=>valid.includes(id)).slice(0,4)}
function ms18Logo(){const n=$('exit').querySelector('.logo').cloneNode(true);n.setAttribute('aria-hidden','true');return n}
function ms18Icon(m){if(m.id==='finance')return ms18Svg('M3 7h18v13H3z M3 7V4h15 M16 13h5 M16 13v3h5');if(m.id==='projects')return ms18Svg('M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z');if(m.id==='notes')return ms18Svg('M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5');return icon(m.icon)}
function ms18Svg(d){const n=icon('folder');n.firstChild.setAttribute('d',d);return n}
function ms18Modules(){return u6Modules().filter(m=>!m.reserved)}
function ms18Module(id){return id==='notes'?{id:'notes',name:'Notater',desc:'Prosjektnotater',icon:'folder'}:moduleBy(id)}
function ms18Go(id){if(id==='notes')openModule('projects','Notater');else openModule(id)}
function ms18PhotoApply(node){if(!node)return;const photo=msAccount?MS18.photo:'';node.classList.toggle('ms18-has-photo',!!photo);node.style.backgroundImage=photo?'url("'+photo+'")':''}
function ms18PhotoRefresh(){ms18PhotoApply($('profileOpen'));for(const n of document.querySelectorAll('.ms18-avatar,.a9-profile-avatar'))ms18PhotoApply(n)}
const ms18OldLoad=u6DashboardLoad,ms18OldData=u6DashboardData;
u6DashboardLoad=function(p){ms18OldLoad(p);MS18.photo=ms18ValidPhoto(p?.profilePhoto);ms18PhotoRefresh()};
u6DashboardData=function(){const p=ms18OldData();return MS18.photo?{...p,profilePhoto:MS18.photo}:p};
const ms18OldLock=msLock;
msLock=function(){MS18.photo='';ms18PhotoRefresh();ms18OldLock();$('ms18Dock')?.replaceChildren();ms18PhotoRefresh()};
async function ms18Encode(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>10*1024*1024)throw Error('Velg et JPG-, PNG- eller WebP-bilde på maks 10 MB.');
 const url=URL.createObjectURL(file);let img;
 try{img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>48000000)throw Error('Bildet er for stort.');const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Kunne ikke behandle bildet.');const size=Math.min(img.naturalWidth,img.naturalHeight);ctx.fillStyle='#edf2ed';ctx.fillRect(0,0,128,128);ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,128,128);for(const q of [.85,.7,.55,.4,.25]){const data=ms18ValidPhoto(canvas.toDataURL('image/jpeg',q));if(data)return data}throw Error('Kunne ikke komprimere bildet.')}finally{URL.revokeObjectURL(url)}
}
const ms18OldProfile=a9Profile;
a9Profile=function(p){
 ms18OldProfile(p);const host=p.querySelector('.a9-profile-avatar')?.parentElement;if(!host)return;
 const avatar=host.querySelector('.a9-profile-avatar'),g=msGeneration,uid=msAccount.user_id;
 const area=el('div','ms18-photo-controls'),label=el('label','btn','Velg profilbilde'),input=el('input','ms18-file');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.setAttribute('aria-label','Velg profilbilde');label.append(input);
 const remove=btn('Fjern bilde',()=>save(''));const status=el('p','muted','JPG, PNG eller WebP. Bildet beskjæres til en sirkel.');
 area.append(label,remove,status);avatar.after(area);ms18PhotoApply(avatar);remove.hidden=!MS18.photo;
 let busy=false;const alive=()=>msAccount?.user_id===uid&&msGeneration===g&&host.isConnected;
 async function save(data){if(busy||!alive())return;busy=true;input.disabled=remove.disabled=true;status.textContent='Lagrer …';MS18.photo=data;ms18PhotoRefresh();msSaveSoon();try{await msFlushPrefs();if(!alive())return;const rows=await msRest('ms_preferences?user_id=eq.'+uid+'&select=dashboard');if(!alive())return;if(ms18ValidPhoto(rows[0]?.dashboard?.profilePhoto)!==data)throw Error('Ikke bekreftet');status.textContent=data?'Profilbildet er lagret.':'Profilbildet er fjernet.'}catch{if(alive())status.textContent='Lagringen kunne ikke bekreftes. Prøv igjen.'}finally{busy=false;if(alive()){input.disabled=remove.disabled=false;remove.hidden=!MS18.photo}}}
 input.addEventListener('change',async()=>{const file=input.files?.[0];input.value='';if(!file||busy||!alive())return;busy=true;input.disabled=remove.disabled=true;status.textContent='Behandler bilde …';try{const data=await ms18Encode(file);busy=false;if(alive())await save(data)}catch(e){if(alive())status.textContent=e.message||'Kunne ikke åpne bildet.'}finally{busy=false;if(alive())input.disabled=remove.disabled=false}});
};
function ms18Favorite(id){if(!msAccount||!ms18Modules().some(m=>m.id===id))return;state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];msSaveSoon();ms18Dock();if(!state.active)portal()}
function ms18Library(){
 if(!msAccount)return;const d=$('ms18Library');if(!d.open)d.showModal();const body=$('ms18LibraryBody'),search=$('ms18LibrarySearch');search.value='';
 function draw(){body.replaceChildren();const q=search.value.trim().toLocaleLowerCase('nb-NO');let count=0;for(const [name,ids] of MS18.categories){const rows=ids.map(ms18Module).filter(m=>m&&!m.reserved&&(!q||[m.name,m.desc].join(' ').toLocaleLowerCase('nb-NO').includes(q)));if(!rows.length)continue;count+=rows.length;const group=el('section','ms18-library-group'),grid=el('div','ms18-library-grid');group.append(el('h3','',name),grid);for(const m of rows){const tile=el('div','ms18-app-tile'),b=btn('',()=>{d.close();ms18Go(m.id)},'ms18-app');b.append(ms18Icon(m),el('strong','',m.name));tile.append(b);if(m.id!=='notes'){const f=btn('',()=>{ms18Favorite(m.id);draw()},'ms18-star');f.append(icon('star'));f.setAttribute('aria-pressed',String(state.favorites.includes(m.id)));f.setAttribute('aria-label',(state.favorites.includes(m.id)?'Fjern favoritt: ':'Fest favoritt: ')+m.name);tile.append(f)}grid.append(tile)}body.append(group)}if(!count)body.append(el('p','muted','Ingen arbeidsområder funnet.'))}
 search.oninput=draw;draw();search.focus();
}
function ms18Dock(){
 const dock=$('ms18Dock');if(!dock)return;dock.replaceChildren();if(!msAccount)return;
 const add=(label,pic,fn,active=false)=>{const b=btn('',fn,'ms18-dock-button');b.append(pic,el('span','',label));b.setAttribute('aria-label',label);b.title=label;if(active)b.setAttribute('aria-current','page');dock.append(b)};
 add('Hjem',ms18Logo(),()=>portal(),!state.active);for(const id of ms18DockIds(state.favorites,ms18Modules().map(m=>m.id))){const m=ms18Module(id);add(m.name,ms18Icon(m),()=>ms18Go(id),state.active?.id===id)}
 add('Alle',ms18Svg('M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'),ms18Library);add('Søk',icon('search'),showSearch);
}
const ms18OldTab=renderTab;renderTab=function(...args){const result=ms18OldTab(...args);ms18Dock();ms18PhotoRefresh();return result};
h15Render=function(p){
 ms17OriginalRender(p);const s=H15.current,root=s?.root;if(!root||!root.isConnected)return;
 const title=p.querySelector(':scope > h1'),date=p.querySelector(':scope > p'),hero=el('section','ms18-hero'),intro=el('div',''),actions=el('div','ms18-hero-actions');
 if(title&&date){title.textContent=ms17Greeting(msAccount?.display_name);intro.append(el('div','ms18-eyebrow','MENES SOLUTION'),title,date)}
 actions.append(btn('Opprett nytt',u6Quick,'btn primary'),btn('Tilpass',()=>h15Customize(s)));hero.append(intro,actions);p.prepend(hero);
 const toolbar=root.querySelector('.h15-toolbar'),grid=s.grid,head=root.querySelector('.h15-module-head'),modulesGrid=root.querySelector('.h15-modules');if(!toolbar||!grid||!head||!modulesGrid)return;
 toolbar.replaceChildren(s.refresh,s.status);head.remove();modulesGrid.remove();
 const favorites=el('section','ms18-favorites'),fhead=el('div','ms18-section-head'),fg=el('div','ms18-favorite-grid');
 fhead.append(el('h2','','Mine arbeidsområder'),btn('Alle arbeidsområder',ms18Library));favorites.append(fhead,fg);
 const ids=state.favorites.length?state.favorites:MS18.defaults;for(const id of ids){const m=ms18Module(id);if(!m||m.reserved)continue;const b=btn('',()=>ms18Go(id),'ms18-app ms18-home-app');b.append(ms18Icon(m),el('strong','',m.name));fg.append(b)}
 root.prepend(favorites);
 const overview=el('div','ms18-section-head');overview.append(el('h2','','Din oversikt'),toolbar);root.insertBefore(overview,grid);
 const preferred=new Set(['day','agenda','documents','recent']);let visible=0;for(const [id,{card}] of s.cards){if(preferred.has(id))visible++;else card.classList.add('ms18-secondary-card')}
 if(!visible){for(const {card} of [...s.cards.values()].slice(0,4))card.classList.remove('ms18-secondary-card')}
 const extra=[...s.cards.values()].some(x=>x.card.classList.contains('ms18-secondary-card'));if(extra){let expanded=false;const more=btn('Vis mer av oversikten',()=>{expanded=!expanded;grid.classList.toggle('ms18-expanded',expanded);more.textContent=expanded?'Vis mindre':'Vis mer av oversikten';more.setAttribute('aria-expanded',String(expanded))},'btn ms18-more');more.setAttribute('aria-expanded','false');root.append(more)}
 const footer=p.querySelector(':scope > .footer');if(footer)footer.textContent='Menes Solution';
 ms18Dock();ms18PhotoRefresh();
};
const ms18OldLogin=a9OnLogin;a9OnLogin=async function(){await ms18OldLogin();ms18PhotoRefresh();ms18Dock()};
$('ms18LibraryClose').addEventListener('click',()=>$('ms18Library').close());
const ms18ProfileAvatar=el('div','ms18-avatar','');$('profileDialog').querySelector('.modal-head').prepend(ms18ProfileAvatar);
$('profileOpen').addEventListener('click',()=>{ms18ProfileAvatar.textContent=(msAccount?.display_name||'').slice(0,2).toUpperCase();ms18PhotoApply(ms18ProfileAvatar)});
$('ms18HomeLogo').addEventListener('click',()=>portal());
