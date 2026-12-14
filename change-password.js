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
el('submit').disabled=!secure;
if(!secure)status('Bruk HTTPS på menesolution.no.');
el('form').addEventListener('submit',async e=>{
 e.preventDefault();if(!secure||el('submit').disabled)return;
 const old=el('old').value,newPassword=el('new').value;
 if(newPassword!==el('again').value){status('De nye passordene må være like.');return;}
 if(newPassword.length<8||/^\d+$/.test(newPassword)||newPassword===old){status('Velg minst 8 tegn, ikke bare tall, og et annet passord enn det gamle.');return;}
 el('submit').disabled=true;let token;let changed=false;
 try{
 status('Kontrollerer eksisterende konto …');
 const session=await request('/token?grant_type=password','POST',{email:el('email').value.trim(),password:old});
 token=session.access_token;if(!token)throw Error('request');
 status('Oppdaterer passord …');
 await request('/user','PUT',{password:newPassword,current_password:old},token);
 changed=true;el('form').reset();el('form').hidden=true;el('back').hidden=false;status('Passordet er endret. Gå tilbake og logg inn med det nye passordet.');
 }catch{status(token?'Passordet kunne ikke endres. Kontroller at det nye passordet oppfyller kravene.':'Kunne ikke bekrefte kontoen. Kontroller e-post og det gamle passordet.');}
 finally{if(token)await request('/logout?scope=global','POST',null,token).catch(()=>{});token=null;if(!changed){el('old').value='';el('new').value='';el('again').value='';el('submit').disabled=false;}}
});