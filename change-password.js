'use strict';
const api='https://jkfeeaznroskgodkrpaz.supabase.co/auth/v1';
const key="sb_publishable_tCuRHmauHAqAO01zc9JHQw_TYtcSF73";
const el=id=>document.getElementById(id);
const status=(s)=>el('status').textContent=s;
async function request(path,method,body,token){
 const r=await fetch(api+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});
 if(!r.ok)throw Error('request');
 return r.status===204?null:r.json();
}
const secure=location.protocol==='https:'&&['menesolution.no','www.menesolution.no'].includes(location.hostname);
let recoveryToken=null;
const fragment=new URLSearchParams(location.hash.slice(1));
const recovery=fragment.get('type')==='recovery';
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
el('submit').disabled=!secure||recovery;
if(recovery&&secure){
 recoveryToken=fragment.get('access_token');
 for(const id of ['email','old']){el(id).required=false;el(id).hidden=true;document.querySelector('label[for="'+id+'"]').hidden=true;}
 document.querySelector('h1').textContent='Tilbakestill passord';
 document.querySelector('main > p').textContent='Velg et nytt kontopassord.';
 status('Kontrollerer tilbakestillingslenken …');
 if(recoveryToken)request('/user','GET',null,recoveryToken).then(()=>{el('submit').disabled=false;status('Velg et nytt passord med minst 8 tegn.');}).catch(()=>{recoveryToken=null;status('Lenken er ugyldig eller utløpt. Be om en ny lenke.');});
 else status('Lenken mangler gyldig bekreftelse. Be om en ny lenke.');
}
if(!secure)status('Bruk HTTPS på menesolution.no.');
el('form').addEventListener('submit',async e=>{
 e.preventDefault();if(!secure||el('submit').disabled)return;
 const old=el('old').value,newPassword=el('new').value;
 if(newPassword!==el('again').value){status('De nye passordene må være like.');return;}
 if(newPassword.length<8||/^\d+$/.test(newPassword)||newPassword===old){status('Velg minst 8 tegn, ikke bare tall, og et annet passord enn det gamle.');return;}
 el('submit').disabled=true;let token;let changed=false;
 try{
 status('Kontrollerer eksisterende konto …');
 if(recovery){token=recoveryToken;}else{const session=await request('/token?grant_type=password','POST',{email:el('email').value.trim(),password:old});token=session.access_token;}if(!token)throw Error('request');
 status('Oppdaterer passord …');
 await request('/user','PUT',recovery?{password:newPassword}:{password:newPassword,current_password:old},token);
 changed=true;el('form').reset();el('form').hidden=true;el('back').hidden=false;status('Passordet er endret. Gå tilbake og logg inn med det nye passordet.');
 }catch{status(token?'Passordet kunne ikke endres. Kontroller at det nye passordet oppfyller kravene.':'Kunne ikke bekrefte kontoen. Kontroller e-post og det gamle passordet.');}
 finally{if(token&&(!recovery||changed))await request('/logout?scope=global','POST',null,token).catch(()=>{});if(changed)recoveryToken=null;token=null;if(!changed){el('old').value='';el('new').value='';el('again').value='';el('submit').disabled=false;}}
});