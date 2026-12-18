/* App cliente Eterea.
   I dati (servizi, orari, prenotazioni) per ora restano sul telefono, come nel prototipo.
   Tutto l'accesso ai dati passa da `store`: per collegare l'app al pannello del salone
   basta sostituire load/save con chiamate a un backend condiviso. */
(() => {
const pad=n=>String(n).padStart(2,'0');
const key=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pk=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const toM=s=>{const[h,m]=s.split(':').map(Number);return h*60+m};
const fm=m=>`${Math.floor(m/60)}:${pad(m%60)}`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const longD=k=>pk(k).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});
const today=()=>key(new Date());
const nowM=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const uid=()=>Math.random().toString(36).slice(2,9);
const WD=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];

function seed(){
 const hours=WD.map((_,i)=>({on:i>=2&&i<=6,from:'09:00',to:i==6?'17:00':'19:00',bf:'13:00',bt:'14:00'}));
 const services=[{id:'s1',n:'Pulizia viso profonda',d:60,p:50},{id:'s2',n:'Manicure semipermanente',d:45,p:30},{id:'s3',n:'Pedicure estetico',d:60,p:35},{id:'s4',n:'Ceretta gambe intere',d:45,p:28},{id:'s5',n:'Laminazione ciglia',d:60,p:45},{id:'s6',n:'Massaggio rilassante',d:60,p:55}];
 return{salon:'Eterea',services,hours,closed:[],client:null,msgs:[],bookings:[]};
}

const store={
 LS:'eterea-cliente-v1',
 load(){let s;try{s=JSON.parse(localStorage.getItem(this.LS))}catch(e){}return s&&s.services?s:seed()},
 save(s){try{localStorage.setItem(this.LS,JSON.stringify(s))}catch(e){}}
};

let S=store.load();
const save=()=>store.save(S);
let C={tab:'book',sid:null,day:null,time:null,done:null};
const svc=id=>S.services.find(s=>s.id===id)||{n:'Servizio rimosso',d:30,p:0};
const toast=t=>{const e=document.getElementById('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)};

function slots(k,dur){
 const d=pk(k),h=S.hours[d.getDay()];if(!h.on||S.closed.includes(k))return[];
 const f=toM(h.from),t=toM(h.to),bf=toM(h.bf||'00:00'),bt=toM(h.bt||'00:00');
 const busy=S.bookings.filter(b=>b.date===k&&b.status!=='no').map(b=>[toM(b.time),toM(b.time)+svc(b.sid).d]);
 const out=[];
 for(let m=f;m+dur<=t;m+=30){
  if(k===today()&&m<=nowM())continue;
  if(bt>bf&&m<bt&&m+dur>bf)continue;
  if(busy.some(([a,z])=>m<z&&m+dur>a))continue;
  out.push(m)}
 return out;
}
const days=n=>Array.from({length:n},(_,i)=>key(addD(new Date(),i)));
function myB(){return S.client?S.bookings.filter(b=>b.tel===S.client.tel).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)):[]}
function myMsgs(){return S.client?S.msgs.filter(m=>m.tel===S.client.tel):[]}

function render(){
 document.getElementById('salonName').textContent=S.salon;
 const sc=document.getElementById('scr'),tb=document.getElementById('ctabs');
 if(!S.client){
  tb.innerHTML='';
  sc.innerHTML=`<div class="hello"><h2>Benvenuta da ${esc(S.salon)}</h2><p>Registrati una sola volta: poi potrai prenotare in pochi tocchi.</p></div>
  <form id="reg"><label class="f" for="rn">Nome<input id="rn" required autocomplete="given-name"></label>
  <label class="f" for="rc">Cognome<input id="rc" required autocomplete="family-name"></label>
  <label class="f" for="rt">Numero di cellulare<input id="rt" required type="tel" inputmode="tel" autocomplete="tel" placeholder="333 123 4567"></label>
  <button class="btn w">Registrati</button><p class="note">Useremo il numero solo per confermare gli appuntamenti e ricordarteli.</p></form>`;
  sc.querySelector('#reg').onsubmit=e=>{e.preventDefault();const n=sc.querySelector('#rn').value.trim(),c=sc.querySelector('#rc').value.trim(),t=sc.querySelector('#rt').value.trim();
   if(!n||!c||t.replace(/\D/g,'').length<9){toast('Controlla nome, cognome e numero');return}
   S.client={nome:n,cognome:c,tel:t};save();toast(`Ciao ${n}, registrazione completata`);render()};
  return}
 const pend=myB().filter(b=>b.status==='pending').length,unread=myMsgs().length;
 tb.innerHTML=[['book','Prenota',0],['mine','Appuntamenti',pend],['wa','Notifiche',unread]].map(([k,l,n])=>`<button data-ct="${k}" class="${C.tab===k?'on':''}">${l}${n?`<span class="dot">${n}</span>`:''}</button>`).join('');
 sc.innerHTML={book:bookView,mine:mineView,wa:waView}[C.tab]();
}
function bookView(){
 if(C.done){const b=C.done;return`<div class="hello"><h2>Richiesta inviata</h2><p>Riceverai una notifica appena il salone conferma, e un promemoria un'ora prima.</p></div>
  <div class="appt"><span class="pill p-pending">In attesa di conferma</span><h3>${esc(svc(b.sid).n)}</h3><p style="text-transform:capitalize">${esc(longD(b.date))}, ore ${esc(b.time)}</p></div>
  <button class="btn w ghost" data-a="again">Prenota un altro servizio</button>`}
 if(!C.sid)return`<div class="hello"><h2>Ciao ${esc(S.client.nome)}</h2><p>Che trattamento desideri?</p></div>`+
  S.services.map(s=>`<button class="svc" data-s="${s.id}"><span><b>${esc(s.n)}</b><small>${s.d} minuti</small></span><span class="pr">€ ${s.p}</span></button>`).join('');
 const s=svc(C.sid),list=days(21);
 if(!C.day)C.day=list.find(k=>slots(k,s.d).length)||list[0];
 const sl=slots(C.day,s.d);
 return`<button class="back" data-a="svcback">‹ Cambia servizio</button>
 <div class="svc on" style="margin-top:4px"><span><b>${esc(s.n)}</b><small>${s.d} minuti</small></span><span class="pr">€ ${s.p}</span></div>
 <p class="lbl" style="margin-top:14px">Scegli il giorno</p>
 <div class="days">${list.map(k=>{const d=pk(k),n=slots(k,s.d).length;return`<button class="day ${k===C.day?'on':''}" data-d="${k}" ${n?'':'disabled'}><small>${d.toLocaleDateString('it-IT',{weekday:'short'})}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('it-IT',{month:'short'})}</small></button>`}).join('')}</div>
 <p class="lbl" style="text-transform:capitalize">Orari liberi · ${esc(longD(C.day))}</p>
 ${sl.length?`<div class="slots">${sl.map(m=>`<button class="slot ${C.time===fm(m)?'on':''}" data-t="${fm(m)}">${fm(m)}</button>`).join('')}</div>`:'<p class="empty">Nessun orario libero in questo giorno.</p>'}
 <button class="btn w" data-a="send" ${C.time?'':'disabled'}>${C.time?`Richiedi ${esc(C.time)}`:'Scegli un orario'}</button>`;
}
function mineView(){
 const L=myB();const lab={pending:'In attesa di conferma',ok:'Confermato',no:'Non disponibile'};
 return`<h2 style="font-size:28px;margin:12px 0 14px">I tuoi appuntamenti</h2>`+(L.length?L.map(b=>`<div class="appt"><span class="pill p-${b.status}">${lab[b.status]}</span><h3>${esc(svc(b.sid).n)}</h3><p style="text-transform:capitalize">${esc(longD(b.date))}, ore ${esc(b.time)}</p>${b.status==='no'?'<p>Il salone non può accoglierti in questo orario: scegline un altro.</p>':''}</div>`).join(''):'<p class="empty">Non hai ancora prenotato nulla.</p>')+
 `<p class="note">Registrata come ${esc(S.client.nome)} ${esc(S.client.cognome)} · ${esc(S.client.tel)}. <button class="back" data-a="logout">Esci</button></p>`;
}
function waView(){
 const L=myMsgs().slice().sort((a,b)=>a.at-b.at);
 return`<div class="chat">`+(L.length?L.map(m=>{const due=m.at>Date.now(),d=new Date(m.at);return`<div class="bub ${due?'sched':''}">${esc(m.text)}<small>${due?'Arriverà ':''}${d.toLocaleDateString('it-IT',{day:'numeric',month:'short'})} alle ${fm(d.getHours()*60+d.getMinutes())}</small></div>`}).join(''):`<p class="empty">Qui trovi le notifiche del salone: conferme e promemoria.</p>`)+`</div>`;
}

document.addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;const ds=t.dataset;
 if(ds.ct){C.tab=ds.ct;C.done=null}
 else if(ds.s){C.sid=ds.s;C.day=null;C.time=null}
 else if(ds.d){C.day=ds.d;C.time=null}
 else if(ds.t){C.time=ds.t}
 else if(ds.a==='svcback'){C.sid=null;C.time=null}
 else if(ds.a==='again'){C.done=null;C.sid=null;C.time=null}
 else if(ds.a==='logout'){S.client=null;save();C={tab:'book',sid:null,day:null,time:null,done:null}}
 else if(ds.a==='send'){
  if(!C.time||!slots(C.day,svc(C.sid).d).includes(toM(C.time))){toast('Orario non più libero, scegline un altro');C.time=null}
  else{const b={id:uid(),name:`${S.client.nome} ${S.client.cognome}`,tel:S.client.tel,sid:C.sid,date:C.day,time:C.time,status:'pending',created:Date.now()};
   S.bookings.push(b);save();C.done=b;C.time=null;toast('Richiesta inviata al salone')}}
 else return;
 render();document.getElementById('scr').scrollTop=0;
});

/* Tasto "indietro" di Android: torna al passo precedente invece di chiudere l'app. */
const cap=window.Capacitor;
if(cap&&cap.Plugins&&cap.Plugins.App){
 cap.Plugins.App.addListener('backButton',()=>{
  if(C.done){C.done=null;C.sid=null}
  else if(C.sid){C.sid=null;C.time=null}
  else if(C.tab!=='book'){C.tab='book'}
  else{cap.Plugins.App.exitApp();return}
  render();
 });
}
render();
})();
