'use strict';
{
/* ---------- hulpjes ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k){try{return JSON.parse(localStorage.getItem('sport.'+k))}catch{return null}},
 set(k,v){if(keep&&(k==='draft'||k==='live'))return;try{v==null?localStorage.removeItem('sport.'+k):localStorage.setItem('sport.'+k,JSON.stringify(v))}catch{}}};
const web=window.sportWeb; // gevuld in de website-app: opslag op dit toestel
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const copy=o=>JSON.parse(JSON.stringify(o));
const p2=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>iso(new Date());
const plus=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const wd=s=>(day(s).getDay()+6)%7+1;
const mon=s=>plus(s,1-wd(s));
const fmt=(s,o)=>day(s).toLocaleDateString('nl-NL',o);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const DAYS=['maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag','zondag'];
const nice=s=>{const t=today();return s===t?'Vandaag':s===plus(t,-1)?'Gisteren':cap(fmt(s,{weekday:'long',day:'numeric',month:'long',...(s.slice(0,4)!==t.slice(0,4)&&{year:'numeric'})}))};
const nf=(n,d=2)=>new Intl.NumberFormat('nl-NL',{maximumFractionDigits:d}).format(n);
const num=v=>{const n=parseFloat(String(v).replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)&&n>=0?n:null};
const inp=n=>n==null?'':String(n).replace('.',',');
const hms=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${p2(m)}:${p2(x)}`:`${m}:${p2(x)}`};
const pace=(km,sec)=>km>0&&sec>0?hms(sec/km)+' /km':'–';
const many=(n,a,b)=>`${n} ${n===1?a:b}`;
const I={plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="M5 13l5 5 9-11"/>',gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',min:'<path d="M5 9l7 7 7-7"/>',bin:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',pen:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
 db:'<path d="M3 12h18M6.5 7v10M17.5 7v10M9.5 5v14M14.5 5v14"/>',run:'<rect x="3" y="6" width="18" height="12" rx="6"/><rect x="7" y="10" width="10" height="4" rx="2"/>',star:'<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',kg:'<path d="M9 8.5a3.6 3.6 0 1 1 6 0M8 8.5h8l3 11.5H5z"/>',fire:'<path d="M12.5 3c.5 4 5 6 5 11a5.5 5.5 0 0 1-11 0c0-2.600 1.300-4 2-6 1.500.8 2.200 1.800 2.200 3.200 1.500-1.700 2.200-4.400 1.800-8.200z"/>'};
const ic=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

const COL={red:['Rood','#e5344a'],blue:['Blauw','#3a4bff'],yellow:['Geel','#ffc93c'],green:['Groen','#12a46a'],purple:['Paars','#9250e8'],orange:['Oranje','#ff8a2b'],white:['Wit','#f3f4fd'],grey:['Grijs','#7f84a8']};
const hex=c=>(COL[c]||COL.grey)[1];
const tint=c=>`--c:${hex(c)}${c==='yellow'||c==='white'?';--i:#181b3a':''}`;
const plate=(c,s='')=>`<span class="pl ${s}" style="${tint(c)}">${ic('db')}</span>`;
const GROUPS=['Borst','Rug','Benen','Schouders','Armen','Core','Overig'];
const IDEAS={Borst:['Bankdrukken','Incline dumbbell press','Dumbbell press','Chest press machine','Cable fly','Dips','Push-ups'],
 Rug:['Deadlift','Pull-ups','Lat pulldown','Barbell row','Dumbbell row','Seated cable row','Back extension'],
 Benen:['Squat','Leg press','Romanian deadlift','Leg curl','Leg extension','Lunges','Bulgarian split squat','Hip thrust','Calf raises'],
 Schouders:['Overhead press','Dumbbell shoulder press','Lateral raises','Rear delt fly','Face pulls','Shrugs'],
 Armen:['Biceps curl','Hammer curl','Preacher curl','Triceps pushdown','Skull crushers','Overhead triceps extension'],
 Core:['Plank','Crunches','Cable crunch','Hanging leg raises','Russian twists'],Overig:[]};
const SECS=['Plank'];
const KINDS=['Rustige duurloop','Lange duurloop','Interval','Tempoloop','Herstelloop','Wedstrijd','Anders'];
const FEEL=['Zwaar','Matig','Oké','Goed','Top'];

/* ---------- opslag: eerst op het toestel, dan naar de database ---------- */
const NAMES=['types','exercises','workouts','runs','settings'];
const data=Object.fromEntries(NAMES.map(n=>[n,{}]));
const got=new Set, bad=new Set;
let out=ls.get('outbox')||{}, db=null, assets=null, dl=null, mode='load', late=false, busy=false, wait=0;
const pend=()=>Object.keys(out).filter(p=>!bad.has(p));
const saveLocal=()=>mode==='local'&&ls.set('local',data);
function put(c,id,b){b=b===null?null:copy(b);b===null?delete data[c][id]:data[c][id]=b;if(keep)return later();
 const p=c+'/'+id;bad.delete(p);out[p]={b};ls.set('outbox',out);saveLocal();clearTimeout(wait);wait=setTimeout(flush,500);later()}
const del=(c,id)=>put(c,id,null);
async function flush(){if(busy||!db)return;busy=true;clearTimeout(wait);
 try{for(let p;(p=pend()[0]);){const e=out[p];
  try{await(e.b===null?db.doc(p).delete():db.doc(p).set(e.b))}
  catch(x){if(['invalid_argument','quota_exceeded','transform_error'].includes(x?.code)){bad.add(p);continue}throw x}
  if(out[p]===e)delete out[p];ls.set('outbox',out)}late=false}
 catch{late=true;wait=setTimeout(flush,8000)}
 busy=false;later()}
function listen(){const timer=setTimeout(()=>{late=true;ready()},10000);
 for(const n of NAMES)db.collection(n).onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());
  for(const p in out){const[c,id]=p.split('/');if(c===n)out[p].b===null?delete m[id]:m[id]=out[p].b}
  (keep||data)[n]=m;if(!s.metadata.fromCache||s.size)got.add(n);if(!s.metadata.fromCache)late=false;
  if(got.size===NAMES.length){clearTimeout(timer);ready()}later()},()=>{late=true;clearTimeout(timer);ready();later()});
 flush()}
async function connect(){let t=0;
 const local=()=>{if(mode!=='load')return;mode='local';const l=ls.get('local');if(l)for(const n of NAMES)data[n]={...l[n]};ready()};
 if(!window.claude?.use)return local();
 t=setTimeout(()=>{late=true;later()},10000);
 try{db=await claude.use('db')}catch{}clearTimeout(t);late=false;
 if(!db)return local();mode='db';listen();
 claude.use('assets').then(a=>assets=a,()=>{});claude.use('downloads').then(a=>dl=a,()=>{})}

/* ---------- afgeleide gegevens ---------- */
const cfg=()=>({goalT:null,goalKm:null,plan:{},...data.settings.main});
const setCfg=o=>put('settings','main',{...cfg(),...o});
const list=n=>Object.entries(data[n]).map(([id,b])=>({id,...b}));
const types=()=>list('types').sort((a,b)=>(a.order??99)-(b.order??99)||a.name.localeCompare(b.name));
const known=ex=>ex.filter(x=>data.exercises[x.e]);
/* afgeronde trainingen, zonder oefeningen die verwijderd zijn */
const done=()=>list('workouts').filter(w=>w.status==='done').map(w=>({...w,ex:known(w.ex)})).filter(w=>w.ex.length).sort((a,b)=>b.date.localeCompare(a.date)||(b.end||0)-(a.end||0));
const active=()=>list('workouts').find(w=>w.status==='active');
const runs=()=>list('runs').sort((a,b)=>b.date.localeCompare(a.date)||(b.made||0)-(a.made||0));
const exName=x=>data.exercises[x.e]?.name||x.name||'Oefening';
const exUnit=x=>data.exercises[x.e]?.unit||x.unit||'reps';
const planFor=s=>(cfg().plan[wd(s)]||[]).filter(k=>k==='run'||data.types[k]);
const sum=(a,f)=>a.reduce((t,x)=>t+(f(x)||0),0);
const setsOf=w=>sum(w.ex,x=>x.sets.length);
const volume=w=>sum(w.ex,x=>exUnit(x)==='sec'?0:sum(x.sets,s=>s.w*s.r));
const between=(a,from,to)=>a.filter(x=>x.date>=from&&x.date<=to);
/* alle keren dat een oefening gedaan is, oudste eerst */
function past(e,skip){return done().filter(w=>w.id!==skip).reverse().flatMap(w=>{
 const sets=w.ex.filter(x=>x.e===e).flatMap(x=>x.sets).filter(s=>s.r);
 if(!sets.length)return[];const top=sets.reduce((a,s)=>(s.w||0)>(a.w||0)||(s.w||0)===(a.w||0)&&s.r>a.r?s:a);
 return[{id:w.id,date:w.date,sets,top,rm:Math.max(...sets.map(s=>s.w?s.r===1?s.w:s.w*(1+s.r/30):0))}]})}
const showSet=(s,u)=>u==='sec'?`${s.w?nf(s.w)+' kg · ':''}${s.r} s`:s.w?`${nf(s.w)} × ${s.r}`:`${s.r} reps`;
const best=(h,u)=>{const kg=h.some(x=>x.top.w>0);return{kg,v:Math.max(...h.map(x=>kg?x.top.w||0:Math.max(...x.sets.map(s=>s.r)))),u:kg?'kg':u==='sec'?'s':'reps'}};
const ago=s=>{const n=Math.round((day(today())-day(s))/864e5);return n<=0?'vandaag':n===1?'gisteren':n<14?`${n} dagen geleden`:n<60?`${Math.round(n/7)} weken geleden`:fmt(s,{day:'numeric',month:'short',year:'numeric'})};

/* ---------- weergaven ---------- */
const BELL=`<svg class="bell" viewBox="0 0 300 150" aria-hidden="true"><rect x="4" y="66" width="292" height="18" rx="9" fill="#dfe3ff"/><rect x="4" y="76" width="292" height="8" rx="4" fill="#0003"/>${[[30,34,82,'#ffc93c'],[62,14,122,'#ff6a4d']].map(([x,y,h,c])=>[x,270-x].map(X=>`<rect x="${X}" y="${y}" width="30" height="${h}" rx="10" fill="${c}"/><rect x="${X+20}" y="${y}" width="10" height="${h}" rx="7" fill="#0003"/><rect x="${X+5}" y="${y+7}" width="5" height="${h-14}" rx="2.5" fill="#fff6"/>`).join('')).join('')}<path d="M112 70h76" stroke="#fff9" stroke-width="3" stroke-linecap="round"/></svg>`;
const rings=a=>`<svg viewBox="-66 -66 132 132" aria-hidden="true">${a.map(([p,c],i)=>{const q=[56,36][i],L=2*Math.PI*q;return`<circle r="${q}" stroke="${c}" stroke-opacity=".18"/>${p?`<circle r="${q}" stroke="${c}" stroke-dasharray="${L*p} ${L}" transform="rotate(-90)"/>`:''}`}).join('')}</svg>`;
/* vloeiende lijn door de punten, zonder door te schieten */
const curve=p=>p.map(([x,y],i)=>{if(!i)return`M${x},${y}`;const[a,b]=p[i-1],m=(a+x)/2;return`C${m},${b} ${m},${y} ${x},${y}`}).join('');
const ui={tab:'week',seg:'schema',day:null,kind:'',more:30,bar:11,per:ls.get('per')||'3m',ex:'',all:false,cc:{}};
let started=false, queued=false;
const later=()=>{if(started&&!queued){queued=true;requestAnimationFrame(()=>{queued=false;render()})}};
const FOC='button,a,input,select';
function render(){const m=$('#main'),a=document.activeElement,ix=m.contains(a)?$$(FOC,m).indexOf(a):-1;
 const y=m.scrollTop, sx=$$('.chips,.seg',m).map(e=>e.scrollLeft);
 m.innerHTML=notice()+({week:vWeek,kracht:vGym,hardlopen:vRun,dashboard:vDash}[ui.tab])();
 m.scrollTop=y;$$('.chips,.seg',m).forEach((e,i)=>e.scrollLeft=sx[i]||0);
 if(ui.tab==='dashboard')lines.forEach(l=>chart(...l));if(ix>=0)$$(FOC,m)[ix]?.focus({preventScroll:true});
 $$('#nav a').forEach(l=>l.dataset.tab===ui.tab?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'));
 const w=active(),n=$('#mini');n.hidden=!w;n.innerHTML=w?`<button data-a="resume">${plate(w.color,'s')}<b>${esc(w.name)}<span class="num" data-clock="${w.start}"></span></b><i>Verder</i></button>`:'';tick()}
function notice(){const n=pend().length;
 if(keep)return`<div class="note vb"><p><b>Voorbeeld</b> met verzonnen gegevens. Wat je invult, wordt niet bewaard.</p><button data-a="demo" aria-label="Voorbeeld sluiten">Sluiten</button></div>`;
 if(bad.size)return`<p class="note" role="alert">${many(bad.size,'wijziging kon','wijzigingen konden')} niet worden opgeslagen. Mogelijk is de opslag vol.</p>`;
 if(mode==='local'&&web)return`<p class="note">Dit venster kan niets goed bewaren. Open de app in een gewoon venster, niet in privémodus.</p>`;
 if(late&&web)return`<p class="note">Opslaan lukt even niet. Wat je invult blijft klaarstaan en de app probeert het vanzelf opnieuw.</p>`;
 if(mode==='local')return`<p class="note">Geen online opslag in dit venster. Wat je invult, blijft alleen in deze browser staan.</p>`;
 if(late)return`<p class="note">Geen verbinding. ${n?'Je wijzigingen staan op dit toestel en gaan mee zodra je weer online bent.':'Je ziet misschien niet de laatste stand.'}</p>`;return''}

const woRow=w=>`<li><button class="it" data-a="openWo" data-id="${esc(w.id)}">${plate(w.color)}<span><b>${esc(w.name)}</b><small>${esc(nice(w.date))} · ${many(setsOf(w),'set','sets')}${volume(w)?` · ${nf(volume(w),0)} kg totaal`:''}${w.min?` · ${w.min} min`:''}</small></span></button></li>`;
const ruRow=r=>`<li><button class="it" data-a="openRun" data-id="${esc(r.id)}"><span class="km">${nf(r.km,1)}</span><span><b>${esc(r.title||r.kind)}</b><small>${esc(nice(r.date))} · ${nf(r.km)} km${r.sec?` · ${hms(r.sec)} · ${pace(r.km,r.sec)}`:''}</small></span></button></li>`;
const mixed=(ws,rs)=>[...ws.map(w=>[w.date,woRow(w)]),...rs.map(r=>[r.date,ruRow(r)])].sort((a,b)=>b[0].localeCompare(a[0])).map(x=>x[1]).join('');
const tyRow=(t,d)=>`<li><button class="it" data-a="editType" data-id="${esc(t.id)}">${plate(t.color)}<span><b>${esc(t.name)}</b><small>${t.ex?.length?many(t.ex.length,'oefening','oefeningen'):'Nog geen oefeningen'}${(l=>l?` · ${ago(l.date)}`:'')(done().find(w=>w.type===t.id))}</small></span></button><button class="b p" data-a="start" data-id="${esc(t.id)}" data-d="${d}" aria-label="${esc(t.name)} starten">Start</button></li>`;

function vWeek(){const t=today(),sel=ui.day||t,m=mon(sel),e=plus(m,6),c=cfg(),W=between(done(),m,e),R=between(runs(),m,e),act=active();
 const thisWk=m===mon(t),km=sum(R,r=>r.km);
 const cols=[0,1,2,3,4,5,6].map(i=>{const d=plus(m,i),w=[...W.filter(x=>x.date===d),...(act?.date===d?[act]:[])],r=R.filter(x=>x.date===d),ok=w.some(x=>x.status==='done');
  const left=d<t?[]:planFor(d).filter(k=>k==='run'?!r.length:!w.some(x=>x.type===k)),dk=sum(r,x=>x.km);
  const say=[...w.map(x=>x.name),r.length&&nf(dk)+' km gelopen',...left.map(k=>(k==='run'?'hardlopen':data.types[k].name)+' gepland')].filter(Boolean).join(', ')||'niets';
  const dots=[...w.map(x=>[hex(x.color)]),...r.map(()=>['var(--hl)']),...left.map(k=>[k==='run'?'var(--hl)':hex(data.types[k].color),1])].slice(0,4);
  return`<li><button class="${d===t?'now':''}" data-a="day" data-d="${d}" aria-pressed="${d===sel}" aria-label="${DAYS[i]} ${day(d).getDate()}: ${esc(say)}"><small>${DAYS[i].slice(0,2)}</small><span class="o ${ok?'k':''} ${r.length?'h':''}">${ok?ic('check'):r.length?ic('run'):day(d).getDate()}</span><span class="dots">${dots.map(([c,p])=>`<i class="${p?'pl0':''}" style="--c:${c}"></i>`).join('')}</span></button></li>`}).join('');
 const nW=W.length,all=nW+R.length,gT=c.goalT,gK=c.goalKm,togo=[gT>nW&&many(gT-nW,'training','trainingen'),gK&&nf(gK-km,1)!=='0'&&gK>km&&nf(gK-km,1)+' km'].filter(Boolean);
 const msg=!thisWk?`${all} keer gesport`:togo.length===1?`Nog ${togo[0]} en je weekdoel is binnen`:togo.length?`Nog ${togo.join(' en ')} voor je weekdoel`:gT||gK?'Je weekdoel is binnen!':all?`Al ${all} keer gesport`:'';
 const goals=`<div class="goals"><div><b class="num">${nW}${gT?` van ${nf(gT)}`:''}</b><small>${nW===1&&!gT?'training':'trainingen'}</small></div><div><b class="num">${nf(km,1)}${gK?` van ${nf(gK,1)}`:''} km</b><small>gelopen</small></div></div>`;
 return`<header class="hd"><div><div class="rh"><h1>${thisWk?'Deze week':'Week '+weekNo(m)}</h1><button class="ib" data-a="wk" data-n="-7" aria-label="Vorige week">${ic('l')}</button><button class="ib" data-a="wk" data-n="7" aria-label="Volgende week">${ic('r')}</button><button class="ib" data-a="settings" aria-label="Instellingen">${ic('gear')}</button></div>
 <p class="sub">${fmt(m,{day:'numeric',month:'short'})} t/m ${fmt(e,{day:'numeric',month:'short'})}${msg?`<b>${msg}</b>`:''}</p>${BELL}</div></header>
 <div class="wrap cols"><div class="stack"><section class="card days"><ol>${cols}</ol></section>${dayPanel(sel,act)}</div>
 <div class="stack">${gT||gK?`<section class="card rg">${rings([[gT,nW/gT,'var(--kr)'],[gK,km/gK,'var(--hl)']].filter(g=>g[0]).map(g=>[Math.min(1,g[1]),g[2]]))}${goals}</section>`:`<section class="card rg no">${goals}<button class="b" data-a="settings">Weekdoel kiezen</button></section>`}
 <div class="head2"><h2>${thisWk?'Gedaan deze week':'Gedaan in week '+weekNo(m)}</h2>${sel===t?'':'<button class="txt" data-a="now">Naar vandaag</button>'}</div>${all?`<ul class="li">${mixed(W,R)}</ul>`:`<p class="card empty">Nog niets. Wat je doet, komt hier te staan.</p>`}</div></div>`}
function dayPanel(d,act){const t=today(),W=done().filter(w=>w.date===d),R=runs().filter(r=>r.date===d),L=(d<t?[]:planFor(d)).filter(k=>k==='run'?!R.length:!W.some(w=>w.type===k)&&!(d===t&&act?.type===k));
 const full=cap(fmt(d,{weekday:'long',day:'numeric',month:'long'}));
 return`<section class="card today"><div class="head2"><h2>${d===t?'Vandaag':full}</h2><button class="txt" data-a="plan">Weekplanning</button></div>
 ${W.length+R.length?`<ul class="li">${mixed(W,R)}</ul>`:''}${L.length?`<div><p class="mut">Gepland</p><ul class="li">${L.map(k=>k==='run'?`<li><span class="it"><span class="km">${ic('run')}</span><span><b>Hardlopen</b></span></span></li>`:d===t?tyRow({id:k,...data.types[k]},d):`<li><button class="it" data-a="editType" data-id="${esc(k)}">${plate(data.types[k].color)}<span><b>${esc(data.types[k].name)}</b><small>${many(data.types[k].ex?.length||0,'oefening','oefeningen')}</small></span></button></li>`).join('')}</ul></div>`:''}
 ${W.length+R.length+L.length?'':`<p class="mut">${d>t?'Nog niets gepland.':d===t?act?'Je training loopt nog. Tik onderaan op Verder.':'Nog niets ingevoerd voor vandaag.':'Niets ingevoerd op deze dag.'}</p>`}
 ${d<=t?`<div class="row"><button class="b k" data-a="choose" data-d="${d}">Training invoeren</button><button class="b p" data-a="newRun" data-d="${d}">Loop invoeren</button></div>`:'<p class="mut sm">Invoeren kan zodra het zover is. Plannen kan nu al via de weekplanning.</p>'}</section>`}
function weekNo(m){const d=day(plus(m,3)),y=new Date(d.getFullYear(),0,4);return 1+Math.round((d-day(plus(mon(iso(y)),3)))/6048e5)}

function vGym(){const s=ui.seg;let b='';
 if(s==='schema'){const T=types();b=`${T.length?`<ul class="li cards">${T.map(t=>tyRow(t,today())).join('')}</ul>`:`<p class="card empty">Hier komen je vaste trainingen. Ze komen er vanzelf bij als je een training invoert en bewaart. Vooraf klaarzetten kan ook.</p>`}
  <div class="row"><button class="b k" data-a="choose" data-d="${today()}">Training invoeren</button><button class="b ln" data-a="newType">Training klaarzetten</button></div>`}
 if(s==='hist'){const D=done();let m='';b=D.length?D.slice(0,ui.more).map(w=>{const k=w.date.slice(0,7),h=k!==m?`${m?'</ul>':''}<div class="head2"><h2>${cap(fmt(w.date,{month:'long',year:'numeric'}))}</h2><span class="mut">${many(D.filter(x=>x.date.startsWith(k)).length,'training','trainingen')}</span></div><ul class="li">`:'';m=k;return h+woRow(w)}).join('')+'</ul>'+more(D):`<p class="card empty">Hier komen je afgeronde trainingen. Iets vergeten? Tik in Week op de dag en voer de training alsnog in.</p>`}
 if(s==='oef'){const E=list('exercises');b=GROUPS.map(g=>{const x=E.filter(e=>(e.group||'Overig')===g).sort((a,b)=>a.name.localeCompare(b.name));
  return x.length?`<div class="head2"><h2>${g}</h2></div><ul class="li">${x.map(e=>{const h=past(e.id),z=h.length&&best(h,e.unit);return`<li><button class="it" data-a="exo" data-id="${esc(e.id)}"><span><b>${esc(e.name)}</b><small>${z?`Beste ${nf(z.v)} ${z.u} · ${many(h.length,'keer','keer')} gedaan · ${ago(h.at(-1).date)}`:'Nog niet gedaan'}</small></span>${ic('r')}</button></li>`}).join('')}</ul>`:''}).join('')
  +(E.length?'':`<p class="card empty">Je oefeningen verschijnen hier met je records en je verloop. Voeg er hier een toe, of doe het vanuit een training.</p>`)+`<div class="row"><button class="b dash" data-a="exForm">${ic('plus')}Nieuwe oefening</button></div>`}
 return`<header class="hd"><div><h1>Krachttraining</h1><div class="seg">${[['schema','Trainingen'],['hist','Geschiedenis'],['oef','Oefeningen']].map(([k,l])=>`<button data-a="seg" data-k="${k}" aria-pressed="${k===s}">${l}</button>`).join('')}</div></div></header><div class="wrap">${b}</div>`}
const more=a=>a.length>ui.more?`<button class="b ln" data-a="more">Meer laden</button>`:'';

function vRun(){const t=today(),R=runs(),M=mon(t),wk=[...Array(12)].map((_,i)=>{const s=plus(M,(i-11)*7);return{s,km:sum(between(R,s,plus(s,6)),r=>r.km),n:between(R,s,plus(s,6)).length}});
 const g=cfg().goalKm,mx=Math.max(...wk.map(w=>w.km),g||0,1),cur=wk[ui.bar]||wk[11];
 const lab=w=>`${w.s===M?'Deze week':'Week '+weekNo(w.s)}: ${nf(w.km,1)} km in ${many(w.n,'loop','lopen')}`;
 const mth=R.filter(r=>r.date.startsWith(t.slice(0,7))),yr=R.filter(r=>r.date.startsWith(t.slice(0,4)));
 const fast=[[5,'5 km'],[10,'10 km'],[21.0975,'Halve marathon'],[42.195,'Marathon']].map(([d,l])=>{const b=R.filter(r=>r.sec&&r.km>=d-.005).sort((a,b)=>a.sec/a.km-b.sec/b.km)[0];return b&&`<div><b class="num">${hms(b.sec/b.km*d)}</b><small>${l} · ${fmt(b.date,{day:'numeric',month:'short',year:'numeric'})}</small></div>`}).filter(Boolean).join('');
 const kinds=KINDS.filter(k=>R.some(r=>r.kind===k)),F=ui.kind?R.filter(r=>r.kind===ui.kind):R;let m='';
 const feed=F.slice(0,ui.more).map(r=>{const k=r.date.slice(0,7),z=F.filter(x=>x.date.startsWith(k)),h=k!==m?`<div class="mon"><h2>${cap(fmt(r.date,{month:'long',year:'numeric'}))}</h2><span class="mut">${nf(sum(z,x=>x.km),1)} km in ${many(z.length,'loop','lopen')}</span></div>`:'';m=k;return h+post(r)}).join('');
 return`<header class="hd t"><div><div class="rh"><h1>Hardlopen</h1><button class="b wt" data-a="newRun" data-d="${t}">Loop invoeren</button></div>
 <p class="big num">${nf(wk[11].km,1)}<small>km<br>deze week</small></p></div></header>
 <div class="wrap"><section class="card"><h2>Laatste 12 weken</h2><div class="bars" role="group" aria-label="Kilometers per week, laatste 12 weken">${wk.map((w,i)=>`<button data-a="bar" data-i="${i}" aria-pressed="${w===cur}" aria-label="${lab(w)}"><i style="height:${w.km/mx*100}%"></i></button>`).join('')}${g?`<hr style="bottom:${g/mx*100}%">`:''}</div>
 <p class="bl"><span id="barl">${lab(cur)}</span>${g?`<span>Stippellijn: doel ${nf(g,1)} km</span>`:''}</p></section>
 ${R.length?`<div class="st"><div><b class="num">${nf(sum(mth,r=>r.km),1)} km</b><small>${cap(fmt(t,{month:'long'}))}, ${many(mth.length,'loop','lopen')}</small></div><div><b class="num">${nf(sum(yr,r=>r.km),1)} km</b><small>${t.slice(0,4)}, ${many(yr.length,'loop','lopen')}</small></div><div><b class="num">${nf(Math.max(...R.map(r=>r.km)))} km</b><small>Langste loop</small></div></div>
 ${fast?`<div class="head2"><h2>Snelste tijden</h2></div><div class="st">${fast}</div><p class="mut sm" style="margin:-4px 2px 0">Omgerekend uit het gemiddelde tempo van lopen van minstens die afstand.</p>`:''}`:''}
 <div class="feed"><div class="head2"><h2>Hardloopblog</h2></div>${kinds.length>1?`<div class="chips">${['',...kinds].map(k=>`<button class="chip" data-a="kind" data-k="${k}" aria-pressed="${ui.kind===k}">${k||'Alles'}</button>`).join('')}</div>`:''}
 ${feed||`<p class="card empty">Nog geen lopen. Vul na het lopen je afstand en tijd in, dan rekent de app je tempo uit. Schrijf erbij hoe het ging${assets?' en zet er een foto bij':''}: zo groeit hier vanzelf je blog.</p>`}${more(F)}</div></div>`}
const photo=id=>PIC[id]||(!/^[\w-]{8,64}$/.test(id||'')?'':web?web.photo(id):`/_blob/${id}`);
const post=r=>`<article class="post">${photo(r.photo)?`<img src="${photo(r.photo)}" alt="Foto bij ${esc(r.title||r.kind)}" loading="lazy">`:''}<div class="ph"><div><p class="mut sm">${esc(nice(r.date))} · ${esc(r.kind)}${r.place?' · '+esc(r.place):''}</p><h3>${esc(r.title||r.kind)}</h3></div><button class="ib" data-a="openRun" data-id="${esc(r.id)}" aria-label="Loop bewerken">${ic('pen')}</button></div>
 <div class="fig num"><span><b>${nf(r.km)}</b>km</span>${r.sec?`<span><b>${hms(r.sec)}</b>tijd</span><span><b>${hms(r.sec/r.km)}</b>min per km</span>`:''}${r.hr?`<span><b>${r.hr}</b>hartslag</span>`:''}${r.feel?`<span><b>${FEEL[r.feel-1]}</b>gevoel</span>`:''}</div>${r.story?`<p class="sto">${esc(r.story)}</p>`:''}</article>`;

/* ---------- dashboard ---------- */
let lines=[];
const PER={'4w':['4 weken',28],'3m':['3 maanden',91],'12m':['12 maanden',365],all:['Alles',0]};
const ceilNice=v=>{for(const n of[4,6,8,10])if(v<=n)return n;const k=10**Math.floor(Math.log10(v));return[1,1.2,1.6,2,3,4,5,6,8,10].find(n=>v<=n*k)*k};
const sh=(s,o)=>fmt(s,o||{day:'numeric',month:'short'});
/* tijdvakken: per week, per maand of per jaar */
function slots(per,first){const t=today(),d=day(t),wk=n=>[...Array(n)].map((_,i)=>{const a=plus(mon(t),(i-n+1)*7);return{a,b:plus(a,6),name:`${sh(a)} t/m ${sh(plus(a,6))}`,tick:n<=5||(n-1-i)%Math.ceil(n/4)===0?sh(a):''}});
 const mo=n=>[...Array(n)].map((_,i)=>{const x=new Date(d.getFullYear(),d.getMonth()-n+1+i,1),a=iso(x);return{a,b:iso(new Date(x.getFullYear(),x.getMonth()+1,0)),name:cap(sh(a,{month:'long',year:'numeric'})),tick:(n-1-i)%Math.ceil(n/7)===0?sh(a,{month:'short'}).replace('.',''):''}});
 if(per==='4w')return wk(4);if(per==='3m')return wk(13);if(per==='12m')return mo(12);
 const w=Math.floor((day(mon(t))-day(mon(first)))/6048e5+1.5),f=day(first),m=(d.getFullYear()-f.getFullYear())*12+d.getMonth()-f.getMonth()+1;
 if(w<=26)return wk(Math.max(4,w));if(m<=30)return mo(m);
 return[...Array(d.getFullYear()-f.getFullYear()+1)].map((_,i)=>{const y=f.getFullYear()+i;return{a:y+'-01-01',b:y+'-12-31',name:String(y),tick:String(y)}})}
/* staafgrafiek met aantikbare kolommen */
function columns(id,B,S,say,label){const mx=ceilNice(Math.max(...B.map(b=>sum(b.v,x=>x)))),on=Math.min(ui.cc[id]??B.length-1,B.length-1);
 return`<div class="cc" role="group" aria-label="${label}"><p class="cr" id="${id}r">${say(B[on])}</p><div class="cy" aria-hidden="true"><span>${nf(mx,1)}</span><span>${nf(mx/2,1)}</span><span>0</span></div>
 <div class="cb">${B.map((b,i)=>{const t=sum(b.v,x=>x);return`<button data-a="cc" data-c="${id}" data-i="${i}" aria-pressed="${i===on}" aria-label="${say(b)}"><span class="stk" style="height:${t/mx*100}%">${b.v.map((v,k)=>v?`<i style="flex:${v} 0 0;background:${S[k][1]}"></i>`:'').join('')}</span></button>`}).join('')}</div>
 <div class="ct" aria-hidden="true">${B.map(b=>`<span>${b.tick}</span>`).join('')}</div></div>`}
const spark=p=>{const a=Math.min(...p),b=Math.max(...p),q=p.map((v,i)=>[+(i/(p.length-1)*56+3).toFixed(1),+(b>a?25-(v-a)/(b-a)*20:15).toFixed(1)]),e=q.at(-1);return`<svg viewBox="0 0 64 30" aria-hidden="true"><path fill="none" stroke="var(--kr)" stroke-width="2.6" stroke-linecap="round" d="${curve(q)}"/><circle cx="${e[0]}" cy="${e[1]}" r="4" fill="var(--kr)"/></svg>`};
const hbars=a=>{const m=Math.max(...a.map(x=>x[1]));return`<div class="hb">${a.map(([n,v,c])=>`<div>${plate(c)}<span>${esc(n)}</span><b class="num">${nf(v)}</b><s><i style="width:${v/m*100}%"></i></s></div>`).join('')}</div>`};
/* ring met sets per spiergroep, altijd in dezelfde volgorde en kleur */
const donut=a=>{const n=sum(a,x=>x[1]),L=2*Math.PI*46,G=GROUPS.map((g,i)=>[g,a.find(x=>x[0]===g)?.[1],`var(--g${i+1})`]).filter(g=>g[1]);let o=0;
 return`<div class="dn"><svg viewBox="-60 -60 120 120" aria-hidden="true">${G.map(([,v,c])=>{const p=L*v/n,s=`<circle r="46" stroke="${c}" stroke-dasharray="${Math.max(1.5,p-(G.length>1?3:0))} ${L}" stroke-dashoffset="${-o}" transform="rotate(-90)"/>`;o+=p;return s}).join('')}<text y="5">${nf(n)}</text><text class="u" y="23">${n===1?'set':'sets'}</text></svg><ul>${G.map(([g,v,c])=>`<li><i style="background:${c}"></i>${g}<b class="num">${nf(v)}</b></li>`).join('')}</ul></div>`};
const count=(a,f)=>{const m={};a.forEach(x=>{const[k,n,o]=f(x);m[k]=m[k]||[k,0,o];m[k][1]+=n});return Object.values(m).sort((x,y)=>y[1]-x[1])};

function vDash(){lines=[];if(done().length||runs().length)return dash();
 return`<header class="hd"><div><div class="rh"><h1>Dashboard</h1></div><p class="big num">0<small>keer<br>gesport</small></p><p class="dlt">Je eerste training of loop zet de teller op 1.</p></div></header>
 <div class="wrap"><section class="card g"><h2>Hier zie je straks je voortgang</h2><p>Zodra je gaat invoeren, vult het dashboard zich vanzelf met hoe vaak je sport, hoeveel sterker je per oefening wordt, welke spiergroepen je traint, je hardlooptempo en je records.</p>
 <div class="row"><button class="b k" data-a="choose" data-d="${today()}">Training invoeren</button><button class="b p" data-a="newRun" data-d="${today()}">Loop invoeren</button></div><button class="b ln" data-a="demo">Bekijk een voorbeeld</button></section></div>`}

function dash(){const t=today(),AW=done(),AR=runs(),first=[...AW,...AR].reduce((m,x)=>x.date<m?x.date:m,t),[pn,len]=PER[ui.per]||PER['3m'],B=slots(ui.per,first),from=B[0].a;
 const W=between(AW,from,t),R=between(AR,from,t),pa=len&&plus(from,-len),pb=len&&plus(t,-len),PW=len?between(AW,pa,pb):[],PR=len?between(AR,pa,pb):[],cmp=PW.length+PR.length>0;
 const n=W.length+R.length,dn=n-PW.length-PR.length,vol=sum(W,volume),km=sum(R,r=>r.km);
 const diff=(a,b,u='',d=0)=>{const x=a-b;return!cmp||!x?'':` <span class="${x>0?'up':''}">${x>0?'+':'−'}${nf(Math.abs(x),d)}${u}</span>`};
 let run=0;for(let m=mon(t),i=0;i<520;i++,m=plus(m,-7)){if([...AW,...AR].some(x=>x.date>=m&&x.date<=plus(m,6)))run++;else if(i)break}
 B.forEach(b=>{b.w=between(W,b.a,b.b);b.r=between(R,b.a,b.b);b.kg=sum(b.w,volume);b.km=sum(b.r,r=>r.km)});
 const tile=(i,c,v,l,d)=>`<div><span class="pl" style="--c:${c}">${ic(i)}</span><b>${v}</b><small>${l}${d}</small></div>`,span=(day(B[0].b)-day(B[0].a))/864e5;
 /* groei per oefening */
 const G=list('exercises').map(e=>{const h=past(e.id).filter(x=>x.date>=from);if(h.length<2)return;const kg=best(h,e.unit).kg,u=best(h,e.unit).u,p=exPts(h,kg,e.unit),a=p[0].v,b=p.at(-1).v;return{e,p,u,a,b,g:a?(b-a)/a*100:0}}).filter(Boolean).sort((x,y)=>y.g-x.g);
 const S=G.find(x=>x.e.id===ui.ex)||G[0],pct=g=>(g>0?'+':g<0?'−':'')+nf(Math.abs(g),0)+'%';
 if(S)lines.push(['dg',S.p,{read:exRead(S.u)}]);
 const pc=R.filter(r=>r.sec).reverse().map(r=>({t:+day(r.date),v:r.sec/r.km,d:r.date,k:r.km,n:r.kind}));
 if(pc.length>1)lines.push(['dp',pc,{col:'var(--hl)',flip:true,tick:hms,steps:[5,10,15,30,60,120,300],read:q=>`<b>${hms(q.v)} per km</b> op ${long(q.d)}, ${nf(q.k)} km (${esc(q.n.toLowerCase())})`}]);
 const grp=count(W.flatMap(w=>w.ex),x=>[data.exercises[x.e]?.group||'Overig',x.sets.length]),kind=count(W,w=>[w.name,1,w.color]);
 /* records: elke keer dat een beste waarde werd verbeterd */
 const rec=[],top={};let far=0;[...AW].reverse().forEach(w=>w.ex.forEach(x=>{const u=exUnit(x),kg=x.sets.some(s=>s.w>0),v=Math.max(0,...x.sets.map(s=>kg?s.w||0:s.r||0)),k=x.e+kg,o=top[k];if(o&&v>o&&w.date>=from)rec.push([w.date,exName(x),`${nf(v)} ${kg?'kg':u==='sec'?'s':'reps'}`,`was ${nf(o)}`]);if(!o||v>o)top[k]=v}));
 [...AR].reverse().forEach(r=>{if(far&&r.km>far&&r.date>=from)rec.push([r.date,'Langste loop',`${nf(r.km)} km`,`was ${nf(far)}`]);far=Math.max(far,r.km)});rec.sort((a,b)=>b[0].localeCompare(a[0]));
 const pn_=(h,sub,body,c='')=>`<section class="card pn ${c}"><h2>${h}</h2>${sub?`<p class="mut">${sub}</p>`:''}${body}</section>`;
 const K=B.map(b=>({...b,v:[b.kg]})),M=B.map(b=>({...b,v:[b.km]}));
 return`<header class="hd"><div><div class="rh"><h1>Dashboard</h1></div><div class="per" role="group" aria-label="Periode">${Object.entries(PER).map(([k,[l]])=>`<button data-a="per" data-k="${k}" aria-pressed="${k===ui.per}">${l}</button>`).join('')}</div>
 <p class="big">${n}<small>keer<br>gesport</small></p><p class="dlt">${!len?`Sinds ${long(first)}`:cmp?(dn?`${Math.abs(dn)} keer ${dn>0?'meer':'minder'} dan`:'Even vaak als')+` in de ${pn} ervoor`:`In de afgelopen ${pn}`}</p></div></header>
 <div class="wrap"><section class="card pn"><div class="head2"><h2>Per ${span<8?'week':span<32?'maand':'jaar'}</h2><p class="lg"><span><i style="background:var(--kr)"></i>kracht</span><span><i style="background:var(--hl)"></i>lopen</span></p></div>${columns('cn',B.map(b=>({...b,v:[b.w.length,b.r.length]})),[['Krachttraining','var(--kr)'],['Hardlopen','var(--hl)']],b=>`${b.name}: ${b.w.length} keer kracht, ${b.r.length} keer hardlopen`,'Keren gesport')}</section>
 <div class="st k4">${tile('db','var(--kr)',W.length,W.length===1?'Krachttraining':'Krachttrainingen',diff(W.length,PW.length))}${tile('run','var(--hl)',nf(km,1)+' km','Hardlopen',diff(km,sum(PR,r=>r.km),'',1))}${tile('kg','var(--g3)',nf(vol,0)+' kg','Totaal getild',diff(vol,sum(PW,volume)))}${tile('fire','var(--g4)',run===1?'1 week':run+' weken','Op rij gesport','')}</div>
 <div class="pns">${pn_('Groei per oefening',S?G[0].g>0?`${esc(G[0].e.name)} groeide het meest: van ${nf(G[0].a)} naar ${nf(G[0].b)} ${G[0].u}.`:'Je beste set per training, van de eerste naar de laatste keer in deze periode.':'',S?`<div><h3>${esc(S.e.name)}</h3><p class="sm" id="dgr" style="min-height:42px"></p><svg class="lc g" id="dg" role="img" aria-label="Verloop van ${esc(S.e.name)}"></svg><button class="txt" data-a="exo" data-id="${esc(S.e.id)}">Alle sets bekijken</button></div>
  <div>${(ui.all?G:G.slice(0,6)).map(x=>`<button class="gr" data-a="gx" data-id="${esc(x.e.id)}" aria-pressed="${x===S}"><span><b>${esc(x.e.name)}</b><small>${nf(x.a)} naar ${nf(x.b)} ${x.u}</small></span>${spark(x.p.map(q=>q.v))}<strong class="${x.g>0?'up':''}">${pct(x.g)}</strong></button>`).join('')}${G.length>6?`<button class="txt" data-a="gall">${ui.all?'Minder tonen':`Alle ${G.length} oefeningen`}</button>`:''}</div>`:'<p class="mut">Doe een oefening minstens twee keer in deze periode, dan zie je hier hoeveel sterker je wordt.</p>','w')}
 ${pn_('Getild gewicht','',vol?columns('ck',K,[['','var(--kr)']],b=>`${b.name}: ${nf(b.kg,0)} kg`,'Totaal getild gewicht'):'<p class="mut">Nog geen sets met gewicht in deze periode.</p>')}
 ${pn_('Spiergroepen',grp.length?'Aantal sets in deze periode':'',grp.length?donut(grp):'<p class="mut">Nog geen krachttraining in deze periode.</p>')}
 ${pn_('Hardlopen: afstand','',km?columns('cm',M,[['','var(--hl)']],b=>`${b.name}: ${nf(b.km,1)} km in ${many(b.r.length,'loop','lopen')}`,'Kilometers hardlopen'):'<p class="mut">Nog niet gelopen in deze periode.</p>')}
 ${pn_('Hardlopen: tempo',pc.length>1?'Hoe hoger de lijn, hoe sneller':'',pc.length>1?'<div><p class="sm" id="dpr" style="min-height:42px"></p><svg class="lc" id="dp" role="img" aria-label="Tempo per loop"></svg></div>':'<p class="mut">Voer minstens twee lopen met tijd in, dan zie je hier of je sneller wordt.</p>')}
 ${pn_('Soorten trainingen',kind.length?'Hoe vaak je elke training deed':'',kind.length?hbars(kind.slice(0,8)):'<p class="mut">Nog geen krachttraining in deze periode.</p>')}
 ${pn_('Records','',rec.length?`<ul class="li rc">${rec.slice(0,8).map(r=>`<li><span class="pl star">${ic('star')}</span><span><b>${esc(r[1])}</b><small>${esc(nice(r[0]))}</small></span><span class="v"><b>${r[2]}</b><small>${r[3]}</small></span></li>`).join('')}</ul>`:'<p class="mut">Verbeter je beste set of je langste loop, dan staat het hier.</p>')}</div>
 <details class="card"><summary>Alle cijfers in een tabel</summary><div class="tb"><table><thead><tr><th>Periode</th><th>Kracht</th><th>Lopen</th><th>Getild</th><th>Km</th></tr></thead><tbody>${[...B].reverse().map(b=>`<tr><td>${b.name}</td><td>${b.w.length}</td><td>${b.r.length}</td><td>${nf(b.kg,0)}</td><td>${nf(b.km,1)}</td></tr>`).join('')}</tbody></table></div></details></div>`}
/* ---------- voorbeeld ----------
   De hele app draait dan op verzonnen gegevens in het geheugen. De echte gegevens staan zolang in keep;
   put() en ls slaan in het voorbeeld niets op. Na opnieuw openen staat het voorbeeld altijd uit. */
let keep=null, gone=0;
const PIC={}; // tekeningen en foto's die alleen in het voorbeeld bestaan
function example(on){if(!!keep===on||E)return;shut('sh');undo=null;$('#toast').hidden=true;
 if(on){keep={...data};Object.assign(data,demo())}else{Object.assign(data,keep);keep=null}
 Object.assign(ui,{seg:'schema',day:null,kind:'',more:30,bar:11,ex:'',all:false,cc:{}});render();$('#main').scrollTop=0;if(!on)toast('Je ziet weer je eigen gegevens.')}
const scene=(a,b,x)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><linearGradient id="a" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><path fill="url(#a)" d="M0 0h1200v800H0z"/>${x}</svg>`);
function scenes(){const n=k=>[...Array(k).keys()],tree=(x,y,h,c)=>`<path fill="#5b4636" d="M${x-7} ${y-h*.3}h14V${y}h-14z"/><path fill="${c}" d="M${x} ${y-h}l${h*.3} ${h*.8}h${-h*.6}z"/>`;
 PIC['voorbeeld-water']=scene('#ff8f70','#ffe9b0',`<circle cx="800" cy="440" r="95" fill="#fff6d2"/><path fill="#8a5a83" d="M0 470q200-120 420-40t400-10 380 20v90H0z"/><path fill="#4f78c4" d="M0 510h1200v290H0z"/>${n(6).map(i=>`<rect x="${700-i*14+(i%2)*30}" y="${530+i*26}" width="${200-i*12}" height="8" rx="4" fill="#ffe9b0" opacity="${.9-i*.12}"/>`).join('')}<path fill="#23405e" d="M0 660q300-60 620 30t580 20v90H0z"/>${n(14).map(i=>`<path stroke="#172d45" stroke-width="7" stroke-linecap="round" d="M${40+i*31} ${690+i%3*8}l${i%2?10:-8} ${-90-i%4*16}"/>`).join('')}`);
 PIC['voorbeeld-bos']=scene('#a9dcff','#eef9e2',`<circle cx="260" cy="170" r="70" fill="#fff3b8"/><path fill="#8fca8b" d="M0 430q300-90 600-20t600-30v420H0z"/>${n(15).map(i=>tree(30+i*82,470+i%3*12,170+i%4*30,i%2?'#3f9a63':'#2f7f55')).join('')}<path fill="#5fb06a" d="M0 500q600-60 1200 0v300H0z"/><path fill="#ecd3a2" d="M590 486q-60 90 40 150t-170 164h330q90-110-30-180t-120-134z"/>${[[110,760,360],[250,700,280],[1000,720,320],[1130,780,400]].map(a=>tree(...a,'#1f6646')).join('')}`);
 PIC['voorbeeld-regen']=scene('#6678a8','#c9d3ea',`${n(13).map(i=>{const h=150+i*97%230;return`<path fill="${i%2?'#46557f':'#55659a'}" d="M${i*96-10} ${560-h}h${84+i%3*14}v${h}h-120z"/>${n(3).map(j=>`<rect x="${i*96+12+j%2*32}" y="${590-h+j*44}" width="16" height="20" rx="3" fill="#ffd873" opacity="${(i+j)%3?.85:.2}"/>`).join('')}`}).join('')}<path fill="#38456b" d="M0 560h1200v240H0z"/><path fill="#4b5a88" d="M430 560h340l260 240H170z"/>${n(5).map(i=>`<rect x="${594-i*2}" y="${580+i*42}" width="${12+i*4}" height="${18+i*4}" rx="4" fill="#fff" opacity=".7"/>`).join('')}${n(70).map(i=>`<path stroke="#fff" stroke-opacity=".4" stroke-width="4" stroke-linecap="round" d="M${i*173%1200} ${i*271%760}l-10 34"/>`).join('')}`)}
function demo(){scenes();const t=today(),M=mon(t),N=33,exercises={},types={},workouts={},runs={};
 const grow=(a,b,i)=>a+(b-a)*(1-Math.exp(-i/40))/(1-Math.exp(-N/40)); // eerst snel, daarna langzamer sterker
 const X={bank:['Bankdrukken','Borst',50,80,8],incl:['Incline dumbbell press','Borst',16,28,10,2],fly:['Cable fly','Borst',12.5,22.5,12],push:['Triceps pushdown','Armen',17.5,32.5,12],
  dead:['Deadlift','Rug',70,115,5],lat:['Lat pulldown','Rug',45,65,10],row:['Barbell row','Rug',40,62.5,8],curl:['Biceps curl','Armen',8,14,12,2],
  squat:['Squat','Benen',60,100,6],press:['Leg press','Benen',100,170,10,5],rdl:['Romanian deadlift','Benen',50,80,8],calf:['Calf raises','Benen',40,70,15,5],
  ohp:['Overhead press','Schouders',27.5,42.5,8],side:['Lateral raises','Schouders',6,11,12,1],plank:['Plank','Core',0,0,60]};
 const sets=(k,i,up=0)=>{const[,,a,b,r,s=2.5]=X[k];return[0,1,2].map(q=>a?{w:Math.round(grow(a,b,i)/s+up-((i*5+a)%11===3?1:0))*s,r:r+(up?0:[0,1,2,0][i%4])-(q>1&&!up?1:0)}:{w:null,r:r+Math.floor(i/16)*5})};
 const T={chest:['Chest day','red',0,['bank','incl','fly','push']],rug:['Rug day','blue',1,['dead','lat','row','curl']],leg:['Leg day','yellow',3,['squat','press','rdl','calf']],full:['Full body','green',5,['bank','squat','ohp','side','plank']]};
 for(const k in X)exercises[k]={name:X[k][0],group:X[k][1],unit:k==='plank'?'sec':'reps'};
 Object.entries(T).forEach(([k,[name,color,,ex]],i)=>types[k]={name,color,order:i+1,ex:ex.map((e,j)=>({e,sets:sets(e,N,j?0:1)}))});
 const NOTE=['Laatste set was zwaar, volgende week hetzelfde gewicht.','Ging lekker. Volgende keer iets zwaarder.','Weinig geslapen, toch gegaan.'];
 const SAY={0:[['Zonsopkomst langs het water','Vroeg de deur uit en bijna niemand tegengekomen. De eerste kilometer ging stroef, daarna liep het vanzelf.','voorbeeld-water'],['Rustig aan','Bewust langzaam gelopen. Hoofd leeg, benen los.'],['Rondje park','Lekker weer en goede muziek.']],
  2:[['Vijf snelle blokken','De laatste was zwaar, maar het tempo bleef staan.'],['Harder dan gepland','Ik voelde me goed en heb het tempo tot het eind vastgehouden.']],
  6:[['Lang rondje op zondag','Halverwege even gewandeld en daarna sterk uitgelopen.'],['Door het bos','Zachte ondergrond en een paar flinke heuvels. Rustig begonnen, dat scheelde aan het eind.','voorbeeld-bos'],['Regen, maar toch gegaan','Na tien minuten was ik doorweekt en maakte het niet meer uit.','voorbeeld-regen']]};
 for(let i=0;i<=N;i++){if(i===17)continue;const m=plus(M,(i-N)*7); // week 17: vakantie
  for(const[k,[name,color,o,ex]]of Object.entries(T)){const date=plus(m,o);if(date>t||date===t&&o||(i*3+o*5)%13===4||k==='full'&&i<14)continue;
   workouts['v'+i+k]={type:k,name,color,date,start:null,end:i*10+o,min:48+(i*7+o*3)%19,status:'done',note:i%5===2?NOTE[(i+o)%3]:'',ex:ex.map(e=>({e,name:X[e][0],unit:exercises[e].unit,sets:sets(e,i).map(s=>({...s,ok:true}))}))}}
  for(const[o,kind,a,b,p,q]of[[0,'Rustige duurloop',3.5,6,400,345],[2,i%2?'Interval':'Tempoloop',4,6.5,362,308],[6,'Lange duurloop',5,12,412,352]]){const date=plus(m,o);if(date>t||(i*2+o)%9===4||o===2&&i<12)continue;
   const race=i===30&&o===6,km=race?10:Math.round((grow(a,b,i)+Math.sin(i*2.1+o)*.4)*10)/10,sec=Math.round(km*(race?316:grow(p,q,i)+Math.sin(i*1.7+o)*6)),
    [title='',story='',photo=null]=race?['Stadsloop 10 kilometer','Startnummer op en veel mensen langs de kant. De laatste twee kilometer deden pijn, maar zo snel ging het nog nooit.']:SAY[o][N-i]||[];
   runs['v'+i+'-'+o]={date,kind:race?'Wedstrijd':kind,km,sec,feel:race?5:title?o===2?3:4:[4,3,4,5,3,2,4][(i+o)%7],title,story,place:'',hr:race?171:(o===2?158:142)+i*5%9,photo,made:i*10+o}}}
 return{exercises,types,workouts,runs,settings:{main:{goalT:4,goalKm:20,plan:{1:['chest','run'],2:['rug'],3:['run'],4:['leg'],6:['full'],7:['run']}}}}}

/* ---------- vensters ---------- */
function open(id,html,cls='sheet',onX){let d=$('#'+id);if(!d){d=document.createElement('dialog');d.id=id;document.body.append(d);
  d.addEventListener('cancel',e=>{e.preventDefault();d._x()});d.addEventListener('click',e=>{if(e.target===d&&d.classList.contains('sheet'))d._x()})}
 d.className=cls;d._x=onX||(()=>shut(id));d.innerHTML=html;d.setAttribute('aria-label',$('h2',d)?.textContent||'');if(!d.open)d.showModal();return d}
function shut(id){const d=$('#'+id);if(d){if(d.contains($('#toast')))document.body.append($('#toast'));d.close();d.remove()}}
const head=(t,c='')=>`<div class="dh"><h2 tabindex="-1" autofocus>${esc(t)}</h2><button class="ib" data-a="x" aria-label="Sluiten">${ic('x')}</button></div>`+c;
const edHead=(t,ok='Opslaan')=>`<div class="dh"><button class="ib" data-a="cancelE" aria-label="Annuleren">${ic('x')}</button><h2 tabindex="-1" autofocus>${esc(t)}</h2><button class="b wt" data-a="saveE">${ok}</button></div>`;
let answer=null;
const ask=(t,p,yes,alt)=>new Promise(r=>{answer=v=>{answer=null;shut('ask');r(v)};open('ask',`<div class="dh"><h2 tabindex="-1" autofocus>${esc(t)}</h2></div><div class="db"><p>${esc(p)}</p></div>${alt?`<div class="df col"><button class="b p" data-a="yes">${esc(yes)}</button><button class="b" data-a="alt">${esc(alt)}</button><button class="b ln" data-a="no">Terug</button></div>`:`<div class="df"><button class="b" data-a="no">Terug</button><button class="b p" data-a="yes">${esc(yes)}</button></div>`}`,'sheet',()=>answer?.(false))});
let tt=0,undo=null;
function toast(t,u){const e=$('#toast');if(keep)t=t.replace(/ opgeslagen\.$/,' bewaard in het voorbeeld.');undo=u;($$('dialog[open]').at(-1)||document.body).append(e);e.innerHTML=`<span>${esc(t)}</span>${u?'<button data-a="undo">Ongedaan maken</button>':'<span></span>'}`;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,u?7000:3500)}
function remove(c,id,msg){const b=data[c][id];del(c,id);toast(msg,()=>put(c,id,b))}
/* een oefening gaat ook uit alle trainingen, zodat geschiedenis en dashboard kloppen */
async function delEx(id){const e=data.exercises[id],n=past(id).length;
 if(n&&!await ask(`${e.name} verwijderen?`,`Je hebt deze oefening ${n} keer gedaan. Die sets verdwijnen ook uit je geschiedenis en je dashboard.`,'Verwijderen'))return;
 const old=[['exercises',id,e]],o=E,gone=(E?.b.ex||[]).map((x,i)=>[i,x]).filter(([,x])=>x.e===id);shut('exo');
 for(const c of['workouts','types'])for(const[k,b]of Object.entries(data[c])){const ex=(b.ex||[]).filter(x=>x.e!==id);if(ex.length===(b.ex||[]).length)continue;
  old.push([c,k,b]);ex.length||c==='types'||b.status==='active'?put(c,k,{...b,ex}):del(c,k)}
 del('exercises',id);const back=()=>{touch();if($('#blk'))blocks()};if(gone.length){E.b.ex=E.b.ex.filter(x=>x.e!==id);back()}
 toast(`${e.name} verwijderd.`,()=>{old.forEach(a=>put(...a));if(gone.length&&E===o){gone.forEach(([i,x])=>E.b.ex.splice(i,0,x));back()}})}
/* een vaste training: alleen uit de lijst, of met alle keren dat je hem deed */
async function delType(){const{id}=E,W=done().filter(w=>w.type===id),name=data.types[id].name,
 v=!W.length||await ask(`${name} verwijderen?`,`Je hebt deze training ${W.length} keer gedaan. Wil je die ook uit je geschiedenis en je dashboard halen?`,'Alles verwijderen','Alleen uit mijn lijst');
 if(!v)return;const old=[['types',id,data.types[id]],...(v===true?W:[]).map(w=>['workouts',w.id,data.workouts[w.id]])];
 closeE();old.forEach(([c,k])=>del(c,k));toast(`${name} verwijderd.`,()=>old.forEach(a=>put(...a)))}

/* ---------- bewerken: training, uitvoering en loop ---------- */
let E=null; // {kind,mode,id,b,isNew,was}
const live=()=>E?.mode==='live';
function touch(){if(!E)return;if(live())put('workouts',E.id,E.b);else ls.set('draft',E)}
function edit(o,restored){E=o;if(E.b.ex)E.b.ex=known(E.b.ex);if(!restored)E.was=JSON.stringify(E.b);drawE();if(!live())ls.set('draft',E);else ls.set('live',1)}
function closeE(){if(!E)return;shut('ed');ls.set(live()?'live':'draft',null);E=null;render()}
async function cancelE(){if(live())return closeE();if(JSON.stringify(E.b)!==E.was&&!await ask('Wijzigingen weggooien?','Wat je net hebt aangepast, wordt niet bewaard.','Weggooien'))return;closeE()}
const drawE=()=>E.kind==='run'?drawRun():drawWo();
const field=(l,id,html)=>`<div class="fl"><label for="${id}">${l}</label>${html}</div>`;

const swatch=(c,a)=>`<fieldset><legend>Kleur</legend><div class="cl">${Object.entries(COL).map(([k,[n]])=>`<button data-a="${a}" data-k="${k}" aria-pressed="${k===c}" aria-label="${n}"><span style="${tint(k)}">${ic('check')}</span></button>`).join('')}</div></fieldset>`;
function drawWo(){const b=E.b,m=E.mode;
 const top=m==='live'?`<div class="dh live"><button class="ib" data-a="cancelE" aria-label="Verkleinen, training loopt door">${ic('min')}</button><div><h2 tabindex="-1" autofocus>${esc(b.name)}</h2><span class="clk num" data-clock="${b.start}"></span></div><button class="b wt" data-a="finish">Afronden</button></div>`
  :edHead(m==='plan'?E.isNew?'Nieuwe training':'Training':E.isNew?'Training invoeren':'Afgeronde training');
 const f=m==='plan'?field('Naam','f-name',`<input id="f-name" data-b="name" value="${esc(b.name)}" placeholder="Bijvoorbeeld Chest day" autocomplete="off">`)
  +swatch(b.color,'color')
  +(E.isNew?'':field('Plek in de lijst','f-pos',`<select id="f-pos" data-b="pos" data-n>${types().map((t,i)=>`<option value="${i+1}" ${(b.pos??types().findIndex(t=>t.id===E.id)+1)===i+1?'selected':''}>${i+1}</option>`).join('')}</select>`))
  :m==='done'?field('Naam','f-name',`<input id="f-name" data-b="name" value="${esc(b.name)}">`)+`<div class="g2">${field('Datum','f-date',`<input type="date" id="f-date" data-b="date" value="${b.date}" max="${today()}">`)}${field('Duur','f-min',`<div class="unit"><input id="f-min" inputmode="numeric" data-b="min" data-n value="${inp(b.min)}"><i>min</i></div>`)}</div>`+(E.isNew?'':swatch(b.color,'color')):'';
 const note=m==='plan'?'':field('Notitie','f-note',`<textarea id="f-note" data-b="note" placeholder="Hoe ging het?">${esc(b.note)}</textarea>`)+(m==='done'&&'mk'in b?`<label class="ck"><input type="checkbox" id="f-mk" data-b="mk" ${b.mk?'checked':''}><span>Bewaren als vaste training, zodat je hem volgende keer zo kunt kiezen</span></label>`:'');
 const end=m==='live'?`<button class="txt" data-a="dropWo">Training weggooien</button>`:E.isNew?'':m==='plan'?`<div class="row"><button class="b ln" data-a="dupType">Kopie maken</button><button class="b ln dng" data-a="delType">Verwijderen</button></div>`:`<button class="b ln dng" data-a="delWo">Verwijderen</button>`;
 open('ed',top+`<div class="db">${f&&`<div class="card g">${f}</div>`}<div id="blk" class="${m==='live'?'lv':''}"></div><button class="b dash" data-a="pick">${ic('plus')}Oefening toevoegen</button>${note&&`<div class="card g">${note}</div>`}${end}</div>${m==='live'?'<div class="df prog" id="prog" hidden><p><span></span><b class="num"></b></p><div class="mt"><i></i></div></div>':''}`,'full',cancelE);
 blocks();tick()}
function blocks(){const b=E.b,L=live();$('#blk').innerHTML=b.ex.length?b.ex.map((x,i)=>{const u=exUnit(x),l=L?past(x.e,E.id).at(-1):null,h=l?.sets||[],g=gain(x);
 return`<section class="ex"><div class="exh"><button data-a="exo" data-id="${esc(x.e)}"><h3>${esc(exName(x))}</h3>${l?.top.w?`<span class="was">Vorige keer ${nf(l.top.w)} kg<span class="gain" id="gn${i}" ${g?'':'hidden'}>${g}</span></span>`:''}</button>${i?`<button class="ib" data-a="mv" data-i="${i}" data-n="-1" aria-label="Omhoog">${ic('up')}</button>`:''}${i<b.ex.length-1?`<button class="ib" data-a="mv" data-i="${i}" data-n="1" aria-label="Omlaag">${ic('down')}</button>`:''}<button class="ib" data-a="rmEx" data-i="${i}" aria-label="${esc(exName(x))} weghalen">${ic('bin')}</button></div>
 <div class="set h"><span>Set</span>${L?'<span>Vorige</span>':''}<span>kg</span><span>${u==='sec'?'sec':'reps'}</span>${L?'<span></span>':''}</div>
 ${x.sets.map((s,j)=>`<div class="set ${L&&s.ok?'ok':''}"><span class="n">${j+1}</span>${L?`<span class="pr num">${h[j]?showSet(h[j],u):'–'}</span>`:''}<input id="w${i}-${j}" data-s="w" data-i="${i}" data-j="${j}" inputmode="decimal" autocomplete="off" value="${inp(s.w)}" placeholder="–" aria-label="Set ${j+1}, kilo"><input id="r${i}-${j}" data-s="r" data-i="${i}" data-j="${j}" inputmode="numeric" autocomplete="off" value="${inp(s.r)}" placeholder="–" aria-label="Set ${j+1}, ${u==='sec'?'seconden':'reps'}">${L?`<button class="tick" data-a="tick" data-i="${i}" data-j="${j}" aria-pressed="${!!s.ok}" aria-label="Set ${j+1} gedaan">${ic('check')}</button>`:''}</div>`).join('')}
 <div class="exf"><button class="b" data-a="addSet" data-i="${i}">Set erbij</button><button class="b" data-a="cutSet" data-i="${i}" ${x.sets.length<2?'disabled':''}>Set weg</button></div></section>`}).join(''):`<p class="card empty">Nog geen oefeningen. Voeg ze hieronder toe en vul per set je gewicht en reps in. Laat kg leeg bij oefeningen met je eigen gewicht.</p>`;prog()}
/* hoeveel zwaarder dan de vorige keer, en hoe ver je bent */
const gain=x=>{if(!live())return'';const o=past(x.e,E.id).at(-1)?.top.w,v=Math.max(0,...x.sets.map(s=>s.w||0));return o&&v>o?`+${nf(v-o)} kg`:''};
function prog(){const p=$('#prog');if(!p)return;const a=E.b.ex.flatMap(x=>x.sets),n=a.filter(s=>s.ok).length,c=a.length?Math.round(n/a.length*100):0;p.hidden=!a.length;
 $('span',p).textContent=a.length&&n===a.length?'Alle sets gedaan!':`${n} van ${many(a.length,'set','sets')} gedaan`;$('b',p).textContent=c+'%';$('i',p).style.width=c+'%'}

function begin(type,date,isDone,fresh){const t=today();date=date||t;const T=data.types[type],past_=date<t||!!isDone;
 if(date>t)return toast('Deze dag moet nog komen. Zet de training in je weekplanning.');
 const a=active();if(!past_&&a){shut('sh');toast(`${a.name} loopt nog. Rond die eerst af.`);return resume()}
 const b={type:T?type:null,name:T?.name||fresh?.name||'Training',color:T?.color||fresh?.color||'grey',date,start:past_?null:Date.now(),end:null,min:null,status:past_?'done':'active',note:'',...(!T&&{mk:true}),
  ex:(T?.ex||[]).filter(x=>data.exercises[x.e]).map(x=>({e:x.e,name:exName(x),unit:exUnit(x),sets:x.sets.map(s=>({w:s.w,r:s.r,ok:past_}))}))};
 const id=uid();shut('sh');if(past_)return edit({kind:'workout',mode:'done',id,b,isNew:true});put('workouts',id,b);edit({kind:'workout',mode:'live',id,b})}
/* bewaart een uitgevoerde training als vaste training, of werkt die bij */
function keepType(w,make){const ex=w.ex.map(x=>({e:x.e,sets:x.sets.map(({w,r})=>({w,r}))})),T=data.types[w.type];
 if(T){const old=copy(T.ex||[]);for(const x of ex){const o=old.find(y=>y.e===x.e);if(o)x.sets.forEach((z,j)=>o.sets[j]=z);else old.push(x)}put('types',w.type,{...T,ex:old})}
 else if(make){const id=uid();put('types',id,{name:w.name,color:w.color,order:Math.max(0,...types().map(x=>x.order||0))+1,ex});w.type=id}}
function resume(){const a=active();if(!a||E)return;const{id,...b}=a;edit({kind:'workout',mode:'live',id,b:copy(b)})}

/* records en afronden */
function records(b,id){return b.ex.flatMap(x=>{const u=exUnit(x),h=past(x.e,id),s=x.sets.filter(s=>s.ok&&s.r);if(!h.length||!s.length)return[];const o=best(h,u);
 const v=Math.max(...s.map(y=>o.kg?y.w||0:y.r));return v>o.v?[`${exName(x)}: ${nf(v)} ${o.u} (was ${nf(o.v)})`]:[]})}
function finish(){const b=E.b,all=b.ex.flatMap(x=>x.sets),ok=all.filter(s=>s.ok),open_=all.filter(s=>!s.ok&&s.r),rec=records(b,E.id);
 if(!ok.length&&!open_.length)return toast('Vul eerst minstens één set in.');
 const T=data.types[b.type],v=sum(b.ex,x=>exUnit(x)==='sec'?0:sum(x.sets.filter(s=>s.ok),s=>s.w*s.r));
 open('sh',head('Training afronden')+`<div class="db"><div class="st"><div><b class="num">${Math.max(1,Math.round((Date.now()-b.start)/6e4))} min</b><small>Duur</small></div><div><b class="num">${ok.length} van ${all.length}</b><small>Sets afgevinkt</small></div><div><b class="num">${nf(v,0)} kg</b><small>Totaal verplaatst</small></div></div>
 ${rec.length?`<div class="pr0"><span class="pl star">${ic('star')}</span><div><b>${rec.length>1?'Nieuwe records':'Nieuw record'}</b>${rec.map(r=>`<span>${esc(r)}</span>`).join('')}</div></div>`:''}
 ${open_.length?`<p class="card">${many(open_.length,'set is','sets zijn')} niet afgevinkt. Alleen afgevinkte sets tellen mee.</p>`:''}
 ${T||b.mk?`<label class="ck"><input type="checkbox" id="keep" checked><span>${T?'Deze gewichten en reps klaarzetten voor de volgende keer':'Bewaren als vaste training, zodat je hem volgende keer zo kunt starten'}</span></label>`:''}</div>
 <div class="df">${open_.length?`<button class="b ${ok.length?'':'p'}" data-a="fin" data-all="1">Alles afvinken en opslaan</button>`:''}${ok.length?`<button class="b p" data-a="fin">Opslaan</button>`:''}</div>`)}
function fin(all){const b=copy(E.b),keep=$('#keep')?.checked;
 b.ex=b.ex.map(x=>({...x,name:exName(x),unit:exUnit(x),sets:x.sets.filter(s=>s.r&&(s.ok||all)).map(s=>({w:s.w,r:s.r,ok:true}))})).filter(x=>x.sets.length);
 if(!b.ex.length)return toast('Vul bij de afgevinkte sets eerst de reps in.');
 b.status='done';b.end=Date.now();b.min=Math.max(1,Math.round((b.end-b.start)/6e4));if(keep)keepType(b,b.mk);delete b.mk;put('workouts',E.id,b);
 shut('sh');closeE();toast('Training opgeslagen.')}

/* loop */
function newRun(date){shut('sh');const d=date&&date<=today()?date:today();edit({kind:'run',mode:'run',id:uid(),isNew:true,b:{date:d,kind:KINDS[0],km:null,h:null,m:null,s:null,feel:null,title:'',story:'',place:'',hr:null,photo:null}})}
function openRun(id){const r=data.runs[id];if(!r)return;shut('sh');const s=r.sec||0;edit({kind:'run',mode:'run',id,b:{...copy(r),h:Math.floor(s/3600)||null,m:s?Math.floor(s%3600/60):null,s:s?s%60:null}})}
const secs=b=>(b.h||0)*3600+(b.m||0)*60+(b.s||0);
function drawRun(){const b=E.b;open('ed',edHead(E.isNew?'Loop invoeren':'Loop bewerken')+`<div class="db"><div class="card g">
 <div class="g2">${field('Datum','f-date',`<input type="date" id="f-date" data-b="date" value="${b.date}" max="${today()}">`)}${field('Afstand','f-km',`<div class="unit"><input id="f-km" inputmode="decimal" data-b="km" data-n value="${inp(b.km)}" autocomplete="off"><i>km</i></div>`)}</div>
 <fieldset><legend>Tijd</legend><div class="g3">${[['h','uur','Uren'],['m','min','Minuten'],['s','sec','Seconden']].map(([k,u,l])=>`<div class="unit"><input id="f-${k}" inputmode="numeric" data-b="${k}" data-n value="${inp(b[k])}" aria-label="${l}" autocomplete="off"><i>${u}</i></div>`).join('')}</div></fieldset>
 <p class="pace num"><span>Gemiddeld tempo</span><b id="pace">${pace(b.km,secs(b))}</b></p></div><div class="card g">
 ${field('Soort loop','f-kind',`<select id="f-kind" data-b="kind">${KINDS.map(k=>`<option ${k===b.kind?'selected':''}>${k}</option>`).join('')}</select>`)}
 <fieldset><legend>Hoe voelde het?</legend><div class="feel">${FEEL.map((f,i)=>`<button data-a="feel" data-i="${i+1}" aria-pressed="${b.feel===i+1}">${f}</button>`).join('')}</div></fieldset></div><div class="card g">
 ${field('Titel','f-title',`<input id="f-title" data-b="title" value="${esc(b.title)}" placeholder="Bijvoorbeeld Eerste 10 zonder stoppen" autocomplete="off">`)}
 ${field('Verhaal','f-story',`<textarea id="f-story" data-b="story" rows="6" placeholder="Weer, route, benen, gedachten onderweg">${esc(b.story)}</textarea>`)}
 <div class="g2">${field('Plek of route','f-place',`<input id="f-place" data-b="place" value="${esc(b.place)}" autocomplete="off">`)}${field('Hartslag','f-hr',`<input id="f-hr" inputmode="numeric" data-b="hr" data-n value="${inp(b.hr)}" placeholder="Gemiddeld" autocomplete="off">`)}</div>
 <div id="ph"></div></div>${E.isNew?'':`<button class="b ln dng" data-a="delRun">Verwijderen</button>`}</div>`,'full run',cancelE);drawPh()}
function drawPh(t){const e=$('#ph'),p=photo(E?.b.photo);if(!e)return;e.hidden=!assets&&!p;e.innerHTML=!assets&&!p?'':`<div class="fl"><span>Foto</span>${p?`<img class="pv0" src="${p}" alt="Gekozen foto">`:''}<div class="row">${assets?`<button class="b ln" data-a="photo" ${t?'disabled':''}>${t||(p?'Andere foto':'Foto kiezen')}</button>`:''}${p?'<button class="b ln" data-a="noPhoto">Foto weghalen</button>':''}</div><input type="file" id="file" accept="image/*" hidden></div>`}
let upl=null; // loop waarvan de foto nog bezig is
async function upload(f){const id=upl=E?.id;drawPh('Foto toevoegen…');const u=URL.createObjectURL(f);
 try{const im=new Image;im.src=u;await im.decode();const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=im.naturalWidth*k;c.height=im.naturalHeight*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.82)),a=keep?{id:'voorbeeld-'+uid()}:await assets.upload(blob,{type:'image/jpeg'});if(keep)PIC[a.id]=URL.createObjectURL(blob);if(E?.id===id){E.b.photo=a.id;touch()}}
 catch(x){toast(x?.code==='quota_or_state'?'De foto-opslag is vol.':'Foto toevoegen is niet gelukt. Probeer het nog eens.')}
 upl=null;URL.revokeObjectURL(u);drawPh()}

function saveE(){const{kind,mode,id,b,isNew}=E;if(upl===id)return toast('De foto wordt nog toegevoegd. Tik zo nog eens op Opslaan.');
 if(kind==='run'){if(!b.km)return toast('Vul eerst de afstand in.'),$('#f-km').focus();if(!b.date)return toast('Kies een datum.');
  const{h,m,s,...r}=b;put('runs',id,{...r,sec:secs(b)||null,title:b.title.trim(),story:b.story.trim(),place:(b.place||'').trim(),made:b.made||Date.now()});closeE();return toast('Loop opgeslagen.')}
 if(!b.name.trim())return toast('Geef de training een naam.'),$('#f-name').focus();
 if(mode==='plan'){const{pos,...t}=b;t.name=b.name.trim();if(isNew)t.order=Math.max(0,...types().map(x=>x.order||0))+1;put('types',id,t);
  if(pos){const a=types().filter(x=>x.id!==id);a.splice(pos-1,0,{id,...t});a.forEach(({id:i,...x},n)=>{if(x.order!==n+1)put('types',i,{...x,order:n+1})})}closeE();return toast('Training opgeslagen.')}
 if(!b.date)return toast('Kies een datum.');
 const w=copy(b);w.name=b.name.trim();w.ex=w.ex.map(x=>({...x,sets:x.sets.filter(s=>s.r).map(s=>({...s,ok:true}))})).filter(x=>x.sets.length);
 if(!w.ex.length)return toast('Vul minstens één set met reps in.');if(isNew&&(w.mk||data.types[w.type]&&!data.types[w.type].ex?.length))keepType(w,w.mk);delete w.mk;put('workouts',id,w);closeE();toast('Training opgeslagen.')}

/* oefeningen kiezen */
let P=null;
const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
function pick(){P={q:'',g:'',sel:[]};open('pick',head('Oefening toevoegen')+`<div class="db"><div class="pk"><input id="pq" type="search" placeholder="Zoek, of typ een eigen naam" aria-label="Zoek of typ een oefening" autocomplete="off"><div class="chips">${['',...GROUPS].map(g=>`<button class="chip" data-a="pg" data-k="${g}" aria-pressed="${!g}">${g||'Alles'}</button>`).join('')}</div></div><div id="pl"></div></div><div class="df"><button class="b p" data-a="addPicked" id="pa" disabled>Toevoegen</button></div>`);drawPick()}
function drawPick(){const own=list('exercises'),q=P.q.trim().toLowerCase(),all=[...own.map(e=>({k:e.id,name:e.name,group:e.group||'Overig',own:1})),...GROUPS.flatMap(g=>IDEAS[g].filter(n=>!own.some(e=>same(e.name,n))).map(n=>({k:'+'+n,name:n,group:g})))];
 const F=all.filter(x=>(!P.g||x.group===P.g)&&(!q||x.name.toLowerCase().includes(q))).sort((a,b)=>(b.own||0)-(a.own||0)||a.name.localeCompare(b.name));
 $('#pl').innerHTML=(q&&!all.some(x=>same(x.name,q))?`<button class="b dash" style="width:100%;margin-bottom:12px" data-a="mkEx">${ic('plus')}<span>“${esc(P.q.trim())}” zelf toevoegen</span></button>`:'')+`<ul class="li" ${F.length?'':'hidden'}>${F.map(x=>`<li><button class="it" data-a="sel" data-k="${esc(x.k)}" aria-pressed="${P.sel.includes(x.k)}"><span class="box">${ic('check')}</span><span><b>${esc(x.name)}</b><small>${x.group}${x.own?'':' · suggestie'}</small></span></button></li>`).join('')}</ul>`;pickBtn()}
function pickBtn(){const n=P.sel.length;$('#pa').disabled=!n;$('#pa').textContent=n?`${many(n,'oefening','oefeningen')} toevoegen`:'Kies een oefening'}
function addPicked(){for(let k of P.sel){if(k[0]==='+'){const name=k.slice(1),group=GROUPS.find(g=>IDEAS[g].includes(name))||'Overig';k=uid();put('exercises',k,{name,group,unit:SECS.includes(name)?'sec':'reps'})}addEx(k)}shut('pick');touch();blocks()}
function addEx(k){const e=data.exercises[k],l=past(k).at(-1)?.sets;E.b.ex.push({e:k,name:e.name,unit:e.unit,sets:(l||[1,2,3].map(()=>({w:null,r:e.unit==='sec'?30:10}))).map(s=>({w:s.w??null,r:s.r,...(E.mode!=='plan'&&{ok:E.mode==='done'})}))})}

/* oefening: verloop en gegevens */
function exo(id){const e=data.exercises[id];if(!e)return toast('Deze oefening is verwijderd.');const h=past(id),z=h.length&&best(h,e.unit),rm=Math.max(0,...h.map(x=>x.rm));
 open('exo',head(e.name)+`<div class="db">${h.length?`<div class="st"><div><b class="num">${nf(z.v)} ${z.u}</b><small>${z.kg?'Zwaarste set':'Beste set'}</small></div>${rm&&e.unit!=='sec'?`<div><b class="num">${nf(rm,1)} kg</b><small>Geschatte 1RM</small></div>`:''}<div><b class="num">${h.length}</b><small>Keer gedaan</small></div></div>
 ${h.length>1?`<div class="card g"><p class="sm" id="lcr"></p><svg class="lc" id="lc" role="img" aria-label="Verloop van ${esc(e.name)}, waarden staan in de tabel"></svg></div>`:''}
 <div class="card"><table><thead><tr><th>Datum</th><th>Sets</th></tr></thead><tbody>${h.slice(-20).reverse().map(x=>`<tr><td>${fmt(x.date,{day:'numeric',month:'short',year:'2-digit'})}</td><td>${x.sets.map(s=>showSet(s,e.unit)).join(', ')}</td></tr>`).join('')}</tbody></table></div>`:`<p class="card mut">Nog niet gedaan. Na je eerste training zie je hier je beste set en je verloop.</p>`}
 <div class="row"><button class="b ln" data-a="exForm" data-id="${esc(id)}">Naam of spiergroep aanpassen</button><button class="b ln dng" data-a="delEx" data-id="${esc(id)}">Verwijderen</button></div></div>`);
 if(h.length>1)chart('lc',exPts(h,z.kg,e.unit),{read:exRead(z.u)})}
const exPts=(h,kg,u)=>h.map(x=>({t:+day(x.date),v:kg?x.top.w||0:Math.max(...x.sets.map(s=>s.r)),d:x.date,s:showSet(x.top,u)}));
const long=d=>fmt(d,{day:'numeric',month:'long',year:'numeric'});
const exRead=u=>q=>`<b>${nf(q.v)} ${u}</b> op ${long(q.d)}, beste set ${esc(q.s)}`;
/* lijngrafiek: o.read geeft de regel erboven, o.flip zet laag boven */
const watch={};
function chart(id,p,o){const s=$('#'+id),r=$('#'+id+'r');watch[id]?.disconnect();if(!s||!p.length)return;let on=p.length-1,X,Y;
 const col=o.col||'var(--kr)',lo=Math.min(...p.map(q=>q.v)),hi=Math.max(...p.map(q=>q.v)),st=(o.steps||[1,2.5,5,10,20,25,50,100,200,500]).find(x=>(hi-lo)/x<=3)||1000;
 let a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st;if(a===b){a=Math.max(0,a-st);b+=st}const tk=[];for(let v=a;v<=b+1e-9;v+=st)tk.push(v);
 const mark=()=>{const q=p[on],c=$('.lm',s);r.innerHTML=o.read(q);c.setAttribute('cx',X(q,on));c.setAttribute('cy',Y(q.v));const l=$('.lx',s);l.setAttribute('x1',X(q,on));l.setAttribute('x2',X(q,on))};
 const draw=()=>{const w=s.clientWidth,h=s.clientHeight;if(!w)return;const L=46,t0=p[0].t,t1=p.at(-1).t;
  X=(q,i)=>L+8+(t1>t0?(q.t-t0)/(t1-t0):p.length>1?i/(p.length-1):.5)*(w-L-20);Y=v=>{const f=(b-v)/(b-a);return 14+(o.flip?1-f:f)*(h-52)};
  const ln=curve(p.map((q,i)=>[X(q,i),Y(q.v)]));s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.innerHTML=tk.map(v=>`<line x1="${L}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L-8}" y="${Y(v)+5}" text-anchor="end">${(o.tick||(x=>nf(x,1)))(v)}</text>`).join('')
  +`<text x="${L}" y="${h-6}">${fmt(p[0].d,{day:'numeric',month:'short'})}</text>${p[0].d!==p.at(-1).d?`<text x="${w-4}" y="${h-6}" text-anchor="end">${fmt(p.at(-1).d,{day:'numeric',month:'short'})}</text>`:''}<line class="lx" y1="14" y2="${h-38}" stroke="var(--mut)"/><linearGradient id="${id}f" x2="0" y2="1"><stop style="stop-color:${col};stop-opacity:.32"/><stop offset="1" style="stop-color:${col};stop-opacity:0"/></linearGradient><path fill="url(#${id}f)" d="${ln}L${X(p.at(-1),p.length-1)},${h-38}L${X(p[0],0)},${h-38}Z"/><path fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" d="${ln}"/>${p.length<=30?p.map((q,i)=>`<circle cx="${X(q,i)}" cy="${Y(q.v)}" r="4.5" fill="${col}" stroke="var(--card)" stroke-width="2"/>`).join(''):''}<circle class="lm" r="8" fill="${col}" stroke="var(--card)" stroke-width="3"/>`;mark()};
 const mv=e=>{if(!X)return;const x=e.clientX-s.getBoundingClientRect().left;on=p.reduce((m,q,i)=>Math.abs(X(q,i)-x)<Math.abs(X(p[m],m)-x)?i:m,0);mark()};
 s.onpointermove=mv;s.onpointerdown=mv;watch[id]=new ResizeObserver(draw);watch[id].observe(s)}
function exForm(id,name='',group=''){const e=data.exercises[id]||{name,group:group||'Borst',unit:'reps'};
 open('exf',head(id?'Oefening aanpassen':'Nieuwe oefening')+`<div class="db"><div class="card g">${field('Naam','x-name',`<input id="x-name" value="${esc(e.name)}" autocomplete="off">`)}<div class="g2">${field('Spiergroep','x-group',`<select id="x-group">${GROUPS.map(g=>`<option ${g===e.group?'selected':''}>${g}</option>`).join('')}</select>`)}${field('Tellen in','x-unit',`<select id="x-unit"><option value="reps">Reps</option><option value="sec" ${e.unit==='sec'?'selected':''}>Seconden</option></select>`)}</div></div></div><div class="df"><button class="b p" data-a="saveEx" data-id="${esc(id||'')}">Opslaan</button></div>`)}
function saveEx(id){const name=$('#x-name').value.trim();if(!name)return toast('Geef de oefening een naam.');if(list('exercises').some(e=>e.id!==id&&same(e.name,name)))return toast('Je hebt al een oefening met deze naam.');
 const k=id||uid();put('exercises',k,{name,group:$('#x-group').value,unit:$('#x-unit').value});shut('exf');
 if($('#pick')){P.sel.push(k);P.q='';$('#pq').value='';drawPick()}if($('#exo'))exo(k);if(E&&$('#blk'))blocks()}

/* dag, training kiezen, planning, instellingen */
const freeCol=()=>Object.keys(COL).find(c=>!types().some(t=>t.color===c))||'grey';
let C=null;
function choose(d){const t=today(),T=types();C={d,past:d<t,color:freeCol()};
 open('sh',head('Training invoeren')+`<div class="db">${d===t?`<div class="sw" role="group" aria-label="Wanneer sport je?"><button data-a="when" data-k="" aria-pressed="true">Ik ga nu sporten</button><button data-a="when" data-k="1" aria-pressed="false">Ik heb al gesport</button></div>`:`<p class="mut">Voor ${fmt(d,{weekday:'long',day:'numeric',month:'long'})}</p>`}
 ${T.length?`<ul class="li">${T.map(t=>`<li><button class="it" data-a="startC" data-id="${esc(t.id)}">${plate(t.color)}<span><b>${esc(t.name)}</b><small>${t.ex?.length?esc(t.ex.filter(x=>data.exercises[x.e]).map(exName).join(', ')):'Nog geen oefeningen'}</small></span></button></li>`).join('')}</ul><h2 style="margin:8px 2px -2px">Of een nieuwe training</h2>`:''}
 <div class="card g">${field('Wat train je?','n-name','<input id="n-name" placeholder="Bijvoorbeeld Chest day" autocomplete="off">')}${swatch(C.color,'colorC')}</div></div><div class="df"><button class="b k" data-a="newWo">Oefeningen invullen</button></div>`)}
function newWo(){const name=$('#n-name').value.trim();if(!name){toast('Geef de training een naam.');return $('#n-name').focus()}
 const T=types().find(t=>same(t.name,name));begin(T?.id,C.d,C.past,{name,color:C.color})}
function plan(){const p=cfg().plan;open('sh',head('Weekplanning')+`<div class="db"><p class="mut">Deze planning geldt elke week. Tik op iets om het weg te halen.${types().length?'':' Je trainingen kun je hier kiezen zodra je er een hebt bewaard.'}</p><div class="card">${DAYS.map((n,i)=>`<div class="pd"><b>${cap(n.slice(0,2))}</b><div>${(p[i+1]||[]).filter(k=>k==='run'||data.types[k]).map(k=>`<button class="pc" data-a="unplan" data-i="${i+1}" data-k="${esc(k)}" aria-label="${esc(k==='run'?'Hardlopen':data.types[k].name)} weghalen op ${n}">${k==='run'?`<span class="pl s r">${ic('run')}</span>Hardlopen`:plate(data.types[k].color,'s')+esc(data.types[k].name)}${ic('x')}</button>`).join('')}<select data-plan="${i+1}" id="pl-${i+1}" aria-label="Toevoegen op ${n}"><option value="">Toevoegen</option><option value="run">Hardlopen</option>${types().map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select></div></div>`).join('')}</div></div>`)}
function setPlan(i,k,on){const p=copy(cfg().plan),a=(p[i]||[]).filter(x=>x!==k);p[i]=on?[...a,k]:a;setCfg({plan:p});const y=$('#sh .db').scrollTop;plan();$('#sh .db').scrollTop=y;$('#pl-'+i).focus({preventScroll:true})}
function settings(){const c=cfg();open('sh',head('Instellingen')+`<div class="db"><div class="card g2">${field('Weekdoel trainingen','c-t',`<input id="c-t" data-c="goalT" inputmode="numeric" value="${inp(c.goalT)}" placeholder="Geen">`)}${field('Weekdoel hardlopen','c-k',`<div class="unit"><input id="c-k" data-c="goalKm" inputmode="decimal" value="${inp(c.goalKm)}" placeholder="Geen"><i>km</i></div>`)}</div>
 <div class="card fl"><h3>Voorbeeld</h3><p>${keep?'Je kijkt nu naar verzonnen gegevens. Wat je invult of weghaalt, is weg zodra je het voorbeeld sluit.':'Bekijk de app met verzonnen trainingen en lopen, alsof je hem al maanden gebruikt. Je eigen gegevens blijven apart en veranderen niet.'}</p><button class="b" data-a="demo">${keep?'Voorbeeld sluiten':'Voorbeeld openen'}</button></div>
 ${keep?'':web?webSet():`<div class="card fl"><h3>Op je telefoon zetten</h3><p><b>iPhone:</b> open deze pagina in Safari, log in en tik op Deel en kies Zet op beginscherm.</p><p><b>Android:</b> open deze pagina in Chrome, log in en tik op de drie puntjes en kies Toevoegen aan startscherm.</p></div>`}
 ${dl&&!keep?`<div class="card fl"><h3>Je gegevens meenemen</h3><p class="mut">Als bestand voor Excel of Numbers.</p><div class="row"><button class="b ln" data-a="csv" data-k="gym">Krachttraining</button><button class="b ln" data-a="csv" data-k="run">Hardlopen</button></div></div>`:''}</div>`)}
const webSet=()=>`<div class="card fl"><h3>Reservekopie</h3><p>Alles wat je invult staat alleen op dit toestel. Bewaar af en toe een reservekopie, bijvoorbeeld in iCloud Drive. Daarmee zet je alles ook over naar een nieuwe telefoon.</p><p class="mut">${ls.get('kopie')?`Laatste reservekopie: ${esc(nice(ls.get('kopie')).toLowerCase())}.`:'Je hebt nog geen reservekopie gemaakt.'}</p><div class="row"><button class="b ln" data-a="backup">Reservekopie maken</button><button class="b ln" data-a="restore">Terugzetten</button></div></div>
 ${web.home?'':`<div class="card fl"><h3>Op je telefoon zetten</h3><p><b>iPhone:</b> open deze pagina in Safari, tik op Deel en kies Zet op beginscherm.</p><p><b>Android:</b> open deze pagina in Chrome, tik op de drie puntjes en kies Toevoegen aan startscherm.</p></div>`}`;
async function backup(){await flush();try{const d=await web.backup();if(d){ls.set('kopie',d);settings();toast('Reservekopie gemaakt.')}}catch{toast('De reservekopie is niet gelukt. Probeer het nog eens.')}}
const restore=()=>web.pick(async o=>{if(!o)return toast('Dit is geen reservekopie van deze app.');
 const n=c=>o.docs.filter(([k,v])=>k.startsWith(c)&&v.status!=='active').length;
 if(!await ask('Reservekopie terugzetten?',`In deze kopie${/^\d{4}-\d\d-\d\d$/.test(o.date)?` van ${fmt(o.date,{day:'numeric',month:'long',year:'numeric'})}`:''} staan ${many(n('workouts/'),'training','trainingen')} en ${many(n('runs/'),'loop','lopen')}. Alles wat nu in de app staat, wordt vervangen.`,'Terugzetten'))return;
 try{out={};clearTimeout(wait);await web.replace(o);['outbox','draft','live','local'].forEach(k=>ls.set(k,null));location.reload()}catch{toast('Terugzetten is niet gelukt. Er is niets veranderd.')}});
function csv(k){const q=v=>v==null?'':typeof v==='number'?inp(v):`"${String(v).replace(/"/g,'""')}"`;
 const rows=k==='gym'?[['Datum','Training','Oefening','Set','Kg','Aantal','Eenheid'],...done().reverse().flatMap(w=>w.ex.flatMap(x=>x.sets.map((s,j)=>[w.date,w.name,exName(x),j+1,s.w,s.r,exUnit(x)==='sec'?'seconden':'reps'])))]
 :[['Datum','Soort','Km','Tijd','Tempo per km','Gevoel','Hartslag','Titel','Plek','Verhaal'],...runs().reverse().map(r=>[r.date,r.kind,r.km,r.sec?hms(r.sec):'',r.sec?hms(r.sec/r.km):'',r.feel?FEEL[r.feel-1]:'',r.hr,r.title,r.place,r.story])];
 if(rows.length<2)return toast('Er is nog niets om op te slaan.');
 dl.save({filename:k==='gym'?'krachttraining.csv':'hardlopen.csv',data:'\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')}).then(()=>toast('Bestand opgeslagen.'),x=>x?.code!=='declined'&&toast('Opslaan lukt hier niet. Probeer het in een browser op je computer.'))}

/* ---------- klok van de lopende training ---------- */
function tick(){$$('[data-clock]').forEach(e=>e.textContent=hms(Math.max(0,(Date.now()-e.dataset.clock)/1000)))}
setInterval(tick,500);

/* ---------- acties ---------- */
const A={
 x:(e)=>e.closest('dialog')._x(), yes:()=>answer?.(true), alt:()=>answer?.('alt'), no:()=>answer?.(false), undo:()=>{$('#toast').hidden=true;undo?.()},
 wk:(e,d)=>{ui.day=plus(ui.day||today(),+d.n);if(ui.day===today())ui.day=null;render()}, now:()=>{ui.day=null;render()},
 seg:(e,d)=>{ui.seg=d.k;ui.more=30;render()}, more:()=>{ui.more+=30;render()}, kind:(e,d)=>{ui.kind=d.k;ui.more=30;render()},
 bar:(e,d)=>{ui.bar=+d.i;$$('.bars button').forEach((b,i)=>b.setAttribute('aria-pressed',i===ui.bar));$('#barl').textContent=e.getAttribute('aria-label')},
 day:(e,d)=>{ui.day=d.d===today()?null:d.d;render()}, when:(e,d)=>{C.past=!!d.k;$$('.sw button').forEach(b=>b.setAttribute('aria-pressed',b===e))}, colorC:(e,d)=>{C.color=d.k;$$('button',e.parentNode).forEach(b=>b.setAttribute('aria-pressed',b===e))}, startC:(e,d)=>begin(d.id,C.d,C.past), newWo,
 backup, restore,
 per:(e,d)=>{ui.per=d.k;ui.cc={};ls.set('per',d.k);render()}, cc:(e,d)=>{ui.cc[d.c]=+d.i;$$('button',e.parentNode).forEach(b=>b.setAttribute('aria-pressed',b===e));$('#'+d.c+'r').textContent=e.getAttribute('aria-label')}, gx:(e,d)=>{ui.ex=d.id;render()}, gall:()=>{ui.all=!ui.all;render()}, demo:()=>example(!keep),
 choose:(e,d)=>choose(d.d), start:(e,d)=>begin(d.id,d.d), resume, plan, settings, unplan:(e,d)=>setPlan(d.i,d.k,false), csv:(e,d)=>csv(d.k),
 newRun:(e,d)=>newRun(d.d), openRun:(e,d)=>openRun(d.id),
 newType:()=>edit({kind:'type',mode:'plan',id:uid(),isNew:true,b:{name:'',color:freeCol(),ex:[]}}),
 editType:(e,d)=>{shut('sh');edit({kind:'type',mode:'plan',id:d.id,b:{...copy(data.types[d.id]),ex:copy(data.types[d.id].ex||[])}})},
 openWo:(e,d)=>{shut('sh');edit({kind:'workout',mode:'done',id:d.id,b:copy(data.workouts[d.id])})},
 cancelE, saveE, finish, fin:(e,d)=>fin(!!d.all),
 color:(e,d)=>{E.b.color=d.k;$$('button',e.parentNode).forEach(b=>b.setAttribute('aria-pressed',b===e));touch()},
 feel:(e,d)=>{E.b.feel=E.b.feel===+d.i?null:+d.i;$$('.feel button').forEach((b,i)=>b.setAttribute('aria-pressed',E.b.feel===i+1));touch()},
 dupType:()=>{const b={...copy(E.b),name:E.b.name+' kopie'};delete b.pos;delete b.order;closeE();edit({kind:'type',mode:'plan',id:uid(),isNew:true,b})},
 delType, delWo:()=>{const{id}=E;closeE();remove('workouts',id,'Training verwijderd.')}, delRun:()=>{const{id}=E;closeE();remove('runs',id,'Loop verwijderd.')},
 dropWo:async()=>{if(!await ask('Training weggooien?','De sets die je in deze training hebt ingevuld, worden niet bewaard.','Weggooien'))return;const{id}=E;closeE();remove('workouts',id,'Training weggegooid.')},
 pick, pg:(e,d)=>{P.g=d.k;$$('#pick .chip').forEach(b=>b.setAttribute('aria-pressed',b===e));drawPick()},
 sel:(e,d)=>{const i=P.sel.indexOf(d.k);i<0?P.sel.push(d.k):P.sel.splice(i,1);e.setAttribute('aria-pressed',i<0);pickBtn()}, addPicked, mkEx:()=>exForm('',P.q.trim(),P.g),
 exo:(e,d)=>exo(d.id), exForm:(e,d)=>exForm(d.id), saveEx:(e,d)=>saveEx(d.id), delEx:(e,d)=>delEx(d.id),
 mv:(e,d)=>{const a=E.b.ex,i=+d.i,[x]=a.splice(i,1);a.splice(i+ +d.n,0,x);touch();blocks()},
 rmEx:(e,d)=>{const i=+d.i,[x]=E.b.ex.splice(i,1),o=E;touch();blocks();toast(`${exName(x)} weggehaald.`,()=>{if(E===o){E.b.ex.splice(i,0,x);touch();blocks()}})},
 addSet:(e,d)=>{const s=E.b.ex[d.i].sets,l=s.at(-1);s.push({w:l.w,r:l.r,...(E.mode!=='plan'&&{ok:E.mode==='done'})});touch();blocks();$(`[data-a=addSet][data-i="${d.i}"]`)?.focus({preventScroll:true})},
 cutSet:(e,d)=>{const s=E.b.ex[d.i].sets;if(s.length>1){s.pop();touch();blocks();$(`[data-a=cutSet][data-i="${d.i}"]`)?.focus({preventScroll:true})}},
 tick:(e,d)=>{const s=E.b.ex[d.i].sets[d.j];if(!s.ok&&!s.r){toast('Vul eerst de reps in.');return $(`#r${d.i}-${d.j}`).focus()}s.ok=!s.ok;e.setAttribute('aria-pressed',s.ok);e.parentNode.classList.toggle('ok',s.ok);touch();prog();
  if(s.ok&&!matchMedia('(prefers-reduced-motion:reduce)').matches)e.animate({transform:['scale(.7)','scale(1.16)','scale(1)']},{duration:280,easing:'ease-out'})},
 photo:()=>$('#file').click(), noPhoto:()=>{E.b.photo=null;touch();drawPh()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a]?.(b,b.dataset)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;
 if(t.id==='pq'){P.q=t.value;return drawPick()}
 if(d.s&&E){const a=E.b.ex[d.i].sets,j=+d.j,o=a[j][d.s],v=num(t.value);a[j][d.s]=d.s==='r'&&v!=null?Math.round(v):v;
  const free=x=>E.mode==='done'?E.isNew:!x.ok;if(d.s==='w')for(let k=j+1;k<a.length;k++)if(free(a[k])&&a[k].w===o){a[k].w=v;$(`#w${d.i}-${k}`).value=inp(v)}const n=$('#gn'+d.i);if(n){n.textContent=gain(E.b.ex[d.i]);n.hidden=!n.textContent}return touch()}
 if(d.b&&E){E.b[d.b]=t.type==='checkbox'?t.checked:'n'in d?num(t.value):t.value;if(E.kind==='run'&&$('#pace'))$('#pace').textContent=pace(E.b.km,secs(E.b));touch()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
 if(d.plan&&t.value)return setPlan(d.plan,t.value,true);
 if(d.c)setCfg({[d.c]:t.type==='checkbox'?t.checked:num(t.value)||null});
 if(t.id==='file'&&t.files[0])upload(t.files[0])});
document.addEventListener('focusin',e=>{if(e.target.dataset?.s)e.target.select()});
for(const ev of['pointerover','focusin'])document.addEventListener(ev,e=>{if(ev==='pointerover'&&e.pointerType!=='mouse')return;const b=e.target.closest?.('[data-a=cc]');if(b&&b.getAttribute('aria-pressed')!=='true')A.cc(b,b.dataset)});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.matches('input[data-s]')){e.preventDefault();e.target.blur()}else if(e.target.id==='n-name')newWo()});
const route=()=>{const h=location.hash.slice(1);if(['week','kracht','hardlopen','dashboard'].includes(h)&&h!==ui.tab){ui.tab=h;ui.more=30;if(started){render();$('#main').scrollTop=0}}};
addEventListener('hashchange',route);
$('#nav').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;ui.tab=a.dataset.tab;ui.more=30;if(started){render();$('#main').scrollTop=0}});
addEventListener('online',flush);
document.addEventListener('visibilitychange',()=>{if(document.hidden){gone=Date.now();return flush()}if(keep&&Date.now()-gone>18e5&&!$('dialog[open]'))example(false);later()});

/* ---------- start ---------- */
let boot={};
function ready(){if(started)return;started=true;render();
 const d=boot.draft||ls.get('draft');if(d?.b&&d.kind)edit(d,true);else if(boot.live||ls.get('live')){ls.set('live',null);resume()}}
const go=d=>{boot=d||{};if(boot.ui)Object.assign(ui,boot.ui);route();connect()};
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({ui,draft:E&&!live()&&!keep?E:null,live:live()&&!keep}));
hot?.ready?hot.ready(go):go(hot?.data);
}
