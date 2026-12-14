'use strict';
const form=document.getElementById('form'),email=document.getElementById('email'),submit=document.getElementById('submit'),statusText=document.getElementById('status');
const secure=location.protocol==='https:'&&['menesolution.no','www.menesolution.no'].includes(location.hostname);
submit.disabled=!secure;
if(!secure)statusText.textContent='Åpne siden via https://menesolution.no.';
let cooldownUntil=0;
form.addEventListener('submit',async e=>{e.preventDefault();if(!secure||submit.disabled||Date.now()<cooldownUntil)return;const address=email.value.trim();if(!address)return;submit.disabled=true;statusText.textContent='Behandler forespørselen …';
try{const r=await fetch('https://jkfeeaznroskgodkrpaz.supabase.co/auth/v1/recover?redirect_to='+encodeURIComponent('https://menesolution.no/change-password.html'),{method:'POST',headers:{apikey:"sb_publishable_tCuRHmauHAqAO01zc9JHQw_TYtcSF73",'Content-Type':'application/json'},body:JSON.stringify({email:address}),cache:'no-store'});statusText.textContent=r.status===429?'Vent minst ett minutt før du prøver igjen.':'Hvis kontoen finnes og e-postutsending er aktivert, får du en lenke for å velge nytt passord. Sjekk også søppelpost.';cooldownUntil=Date.now()+60000;setTimeout(()=>{submit.disabled=false},60000)}catch{statusText.textContent='Kunne ikke kontakte tjenesten. Prøv igjen.';submit.disabled=false}});
