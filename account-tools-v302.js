'use strict';
function msToolsAlive(g,c){return !!msAccount&&msGeneration===g&&c.isConnected}
function msRenderBackup(p){
 const c=card('Eksporter mine data','Last ned en privat JSON-kopi av dine egne kalendere, avtaler, oppgaver, notater, arbeidsområder og lagrede innstillinger. Dette er en manuell eksport. Vedleggene eksporteres kun som metadata, ikke selve filene.');
 const status=el('p','muted','Filen kan inneholde personlige opplysninger. Oppbevar den sikkert.');
 const b=btn('Last ned mine data',async()=>{if(b.disabled||!msAccount)return;const g=msGeneration;const uid=msAccount.user_id;b.disabled=true;status.textContent='Henter dine data …';
 try{
 async function all(path){const rows=[];let last='';for(;;){const batch=await msRest(path+'&user_id=eq.'+encodeURIComponent(uid)+'&order=id.asc&limit=500'+(last?'&id=gt.'+encodeURIComponent(last):''));if(!msToolsAlive(g,c))throw Error('Avbrutt');rows.push(...batch);if(batch.length<500)break;last=batch[batch.length-1].id;}return rows;}
 const preferences=await msRest('ms_preferences?user_id=eq.'+encodeURIComponent(uid)+'&select=theme,start_page,favorites,recent,dashboard');
 const calendars=await all('ms_calendars?select=id,name,color');
 const events=await all('ms_calendar_events?select=id,calendar_id,title,starts_at,ends_at,all_day,location,notes,source_uid,deleted_at');
 const items=await all('ms_items?select=id,kind,title,body,due_date,done,created_at,updated_at,priority,category,checklist,repeat_rule,archived,deleted_at,project_id,board_status,estimated_minutes,actual_minutes,completed_at,repeat_days');
 const workspace=await all('ms_workspace_records?select=id,kind,title,category,status,body,due_date,amount,extra,deleted_at,created_at,updated_at,project_id,start_date,running_since,recurring_key');
 if(!msToolsAlive(g,c))return;
 const fileMetadata=await all('ms_files?select=id,document_id,object_path,filename,mime,bytes,created_at');
 if(!msToolsAlive(g,c))return;
 const documentFolders=await msRest('ms_doc_folders?select=path,color,icon,favorite&order=path.asc&limit=1000');
 const documentState=await msRest('ms_doc_state?select=settings&limit=1');
 if(!msToolsAlive(g,c))return;
 const taskLinks=[];for(let offset=0;offset<10000;offset+=500){const rows=await msRest('ms_p8_task_links?select=task_id,related_id,relation&user_id=eq.'+encodeURIComponent(uid)+'&order=task_id.asc,relation.asc&limit=500&offset='+offset);taskLinks.push(...rows);if(rows.length<500)break;if(offset===9500)throw Error('For mange koblinger til eksport.');}
 const profile=await msRest('ms_v9_profile?select=avatar,welcomed&limit=1');
 const feedback=await all('ms_v9_feedback?select=id,category,title,body,status,reply,created_at');
 if(!msToolsAlive(g,c))return;
 const payload={format:'menes-solution-personal-export',version:7,exported_at:new Date().toISOString(),calendar_timezone:'Europe/Oslo',preferences:preferences[0]||null,calendars,events,items,workspace,fileMetadata,documentFolders,documentState:documentState[0]?.settings||null,taskLinks,profile:profile[0]||null,feedback};
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=el('a','');a.href=url;a.download='menes-solution-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Eksport klar: '+calendars.length+' kalendere og '+events.length+' avtaler og '+items.length+' oppgaver/notater og '+workspace.length+' arbeidsområdeoppføringer.';
 }catch{if(msToolsAlive(g,c))status.textContent='Eksporten ble avbrutt. Prøv igjen.'}finally{b.disabled=false}},'btn primary');
 c.append(b,status);p.append(c);
}
async function msRenderActivity(p){const g=msGeneration,c=card('Min aktivitetslogg','Viser inntil 100 nye handlinger fra Menes Solution. Inneholder ikke passord, PIN eller avtaletitler.');p.append(c);
 try{const rows=await msRest('ms_activity?select=occurred_at,entity,action&order=occurred_at.desc,id.desc&limit=100');if(!msToolsAlive(g,c))return;const labels={calendar:'Kalender',event:'Avtale',account:'Konto'},actions={created:'Opprettet',updated:'Endret',deleted:'Slettet',signed_in:'Logget inn'};if(!rows.length)c.append(el('p','muted','Ingen aktivitet registrert ennå.'));for(const x of rows){const r=el('div','compact-row activity-row');r.append(el('strong','',labels[x.entity]||'Handling'),el('span','',actions[x.action]||'Registrert'),el('span','muted',new Date(x.occurred_at).toLocaleString('nb-NO',{timeZone:'Europe/Oslo'})));c.append(r)}}catch{if(msToolsAlive(g,c))c.append(el('p','muted','Aktivitetsloggen kunne ikke lastes.'))}
}
async function msRenderStatus(p){const g=msGeneration,c=card('Forbindelse',location.protocol==='https:'?'Nettleseren bruker HTTPS.':'Forbindelsen er ikke sikker.');p.append(c);const status=card('Databasestatus','Kontrollerer din innloggede konto …');p.append(status);try{const rows=await msRest('ms_accounts?select=user_id,enabled');if(!msToolsAlive(g,status))return;status.replaceChildren(el('h2','','Databasestatus'),el('p','',rows.some(x=>x.user_id===msAccount.user_id&&x.enabled)?'Tilkoblet. Kontotilgang bekreftet.':'Kontoen kunne ikke bekreftes. Logg inn på nytt.'));}catch{if(msToolsAlive(g,status))status.append(el('p','muted','Kunne ikke bekrefte databasetilkobling.'))}if(msToolsAlive(g,c))p.append(card('E-post','E-postlevering må kontrolleres separat under systemadministrasjon.'),card('Jobb','Reservert. Arbeidsmodulen er ikke aktivert.'));
}
