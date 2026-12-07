// Empêche l'affichage de la plateforme dans un cadre d'un autre site (clickjacking)
if(window.top!==window.self){try{window.top.location=window.self.location}catch(e){document.documentElement.style.display='none'}}
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})
{
const POLES=[
 {k:'soiree',n:'Soirée',c:'#a78bfa',d:'Soirées, afterworks et prestataires (lieu, DJ, sécu, billetterie).'},
 {k:'evenementiel',n:'Événementiel',c:'#3b82f6',d:'Gros événements de l\'année : gala, week-end ski, voyages, tournois.'},
 {k:'partenariat',n:'Partenariat',c:'#2dd4bf',d:'Démarchage, contrats et contreparties des partenaires et sponsors.'},
 {k:'communication',n:'Communication',c:'#22d3ee',d:'Réseaux sociaux, affiches, calendrier éditorial.'},
 {k:'vie-etudiante',n:'Vie étudiante',c:'#f0abfc',d:'Entraide campus, solidarité, ateliers, bien-être.'}];
const P=Object.fromEntries(POLES.map(p=>[p.k,p]));
const TABS=[['accueil','Accueil'],...POLES.map(p=>[p.k,p.n]),['tresorerie','Trésorerie'],['recap','Récap du vendredi'],['rdv','RDV']];
const S={events:[],tasks:[],posts:[],ideas:[],fin:[],rh:[],rdv:[]};
const sb=supabase.createClient('https://rfcjyhexliuukceaeczm.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJmY2p5aGV4bGl1dWtjZWFlY3ptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NjEyNTksImV4cCI6MjExMjEzNzI1OX0.FZCtOseB1B7IdMatuWAX7LpFJVEDPnX_Wu7B_S9veak');
let uid=null,me=null,isAdmin=false,myPole=null,status='loading',profiles=[],authMode='login',authMsg='';
const canEdit=k=>isAdmin||(!!k&&k===myPole);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pd=s=>{const[y,m,d]=String(s||'').split('-').map(Number);return y?new Date(y,m-1,d):null};
const today=()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate())};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const days=s=>{const d=pd(s);return d?Math.round((d-today())/864e5):9999};
const fmt=(s,o={day:'numeric',month:'short'})=>{const d=pd(s);return d?d.toLocaleDateString('fr-FR',o):'?'};
const eur=n=>(+n||0).toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const chip=k=>{const p=P[k];return p?`<span class="chip" style="--c:${p.c}"><span class="dot" style="background:${p.c}"></span>${p.n}</span>`:''};
const route=()=>{const h=location.hash.slice(1);return TABS.some(t=>t[0]===h)?h:'accueil'};
const upcoming=()=>S.events.filter(e=>days(e.date)>=0).sort((a,b)=>a.date.localeCompare(b.date));
const IC={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',eur:'<path d="M17 6.5A7 7 0 1 0 17 17.5M4 10h9M4 14h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',team:'<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0zM15 20a5 5 0 0 1 7-4.6V20z"/>',mail:'<path d="M3 6h18v12H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="2"/>',check:'<path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',warn:'<path d="M12 3l10 18H2z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 10v5M12 17.5v.5" stroke="currentColor" stroke-width="2"/>',bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2"/>',post:'<rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/>',lock:'<path d="M6 10V8a6 6 0 1 1 12 0v2h1v12H5V10zm2 0h8V8a4 4 0 1 0-8 0z"/>'};
const svg=(k,s=16)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC[k]}</svg>`;
const icb=(c,k)=>`<span class="ic" style="background:color-mix(in srgb,${c} 16%,#fff);color:${c}">${svg(k)}</span>`;
let meName='',roleLabel='';
const relT=ms=>{const h=Math.round((Date.now()-ms)/36e5);return h<1?'à l\'instant':h<24?`il y a ${h} h`:`il y a ${Math.round(h/24)} j`};
function prog(e){const t=S.tasks.filter(x=>x.eventId===e.id);const d=t.filter(x=>x.done).length;
 const late=t.filter(x=>!x.done&&days(x.due)<0).length;return{tot:t.length,done:d,pct:t.length?Math.round(d/t.length*100):0,late}}
const evPill=g=>g.late?'<span class="pill p-late">En retard</span>':g.tot&&g.pct===100?'<span class="pill p-ok">Prêt</span>':g.tot?'<span class="pill p-run">En cours</span>':'<span class="pill p-todo">À planifier</span>';
function gauge(e){const g=prog(e),p=P[e.pole]||{c:'#888'},j=days(e.date);
 return `<div class="gauge" style="--c:${p.c}"><div class="row"><div><h3>${esc(e.title)}</h3><span class="meta">${j===0?'aujourd\'hui':'J-'+j} · ${g.done}/${g.tot} tâches${g.late?` · <span class="late">${g.late} en retard</span>`:''}</span></div><span class="pct">${g.pct}%</span></div><div class="bar" role="progressbar" aria-valuenow="${g.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${g.pct}%"></i></div></div>`}
const kpi=(c,k,l,v,d)=>`<div class="card kpi">${icb(c,k).replace('class="ic"','class="ic"')}<div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`;
const nextPosts=()=>S.posts.filter(p=>days(p.date)>=0).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
function postsHtml(list){if(!list.length)return '<p class="empty">Aucun post programmé.</p>';
 const lab={afaire:['À préparer','p-todo'],pret:['Prêt','p-ok'],publie:['Publié','p-pub']};
 return '<div class="posts">'+list.map(p=>{const s=lab[p.status]||[esc(p.status),'p-pub'];return `<div class="post"><div class="d"><b>${pd(p.date)?.getDate()??'?'}</b><span>${fmt(p.date,{month:'short'})}</span></div><div><b style="font-size:14px">${esc(p.subject)}</b><div class="meta">${fmt(p.date,{weekday:'long'})} ${esc(p.time||'')} · ${esc(p.network)}</div></div><span class="pill ${s[1]}">${s[0]}</span></div>`}).join('')+'</div>'}
const DEV=(()=>{try{let d=localStorage.getItem('bde-appareil');if(!d){d=(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));localStorage.setItem('bde-appareil',d)}return d}catch(e){return 'tmp-'+Math.random().toString(36).slice(2,12)}})();
const thumb=(down)=>`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"${down?' style="transform:rotate(180deg)"':''}><path d="M7 10v11H3V10h4zm2 11h8.6a2 2 0 0 0 2-1.6l1.3-6.6A2 2 0 0 0 19 10.5h-5.2l.8-4a1.8 1.8 0 0 0-3.2-1.4L9 9.6V21z" fill="currentColor"/></svg>`;
function ideasHtml(pole,max){const L=S.ideas.filter(i=>!pole||i.pole===pole).sort((a,b)=>(b.up-b.down)-(a.up-a.down)||(b.up-a.up)||(b.createdAt||0)-(a.createdAt||0)).slice(0,max||1e4);
 const av=(i,v,n)=>`<button type="button" class="avis${i.mine===v?' on':''}${v<0?' neg':''}" data-avis="${v}" data-idea="${esc(i.id)}" aria-pressed="${i.mine===v}" aria-label="${v>0?'Pour':'Contre'} (${n})">${thumb(v<0)}<b>${n}</b></button>`;
 return `<ul class="ideas">${L.map(i=>`<li><div><p>${esc(i.text)}</p><span class="meta">${i.kind==='question'?'Question':'Idée'} · ${chip(i.pole)}</span>${isAdmin?` <button class="link-btn" data-del="ideas" data-id="${esc(i.id)}">Retirer</button>`:''}</div><div class="avis-g">${av(i,1,i.up)}${av(i,-1,i.down)}</div></li>`).join('')||'<li class="empty">Pas encore d\'idée ici. Utilise le bouton « Une idée pour le BDE ? » dans le menu.</li>'}</ul>`}
function donut(tasks){const ok=tasks.filter(t=>t.done).length,late=tasks.filter(t=>!t.done&&days(t.due)<0).length,run=tasks.filter(t=>!t.done&&days(t.due)>=0&&days(t.due)<=14).length,todo=tasks.length-ok-late-run;
 const seg=[['Terminées',ok,'#34d399'],['En cours (≤ 14 j)',run,'#60a5fa'],['À venir',todo,'#64748b'],['En retard',late,'#fb7185']],T=tasks.length||1,C=2*Math.PI*44;let off=0;
 const arcs=seg.map(([,v,c])=>{const L=v/T*C,g=v?Math.min(3,L/2):0;const a=v?`<circle cx="60" cy="60" r="44" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${Math.max(L-g*2,0.1)} ${C}" stroke-dashoffset="${-off-g}" transform="rotate(-90 60 60)"/>`:'';off+=L;return a}).join('');
 return `<div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="Répartition des tâches"><circle cx="60" cy="60" r="44" fill="none" stroke="#f1eff3" stroke-width="16"/>${arcs}<text x="60" y="60" text-anchor="middle" font-size="22" font-weight="800" fill="#1c1b22">${tasks.length}</text><text x="60" y="76" text-anchor="middle" font-size="9" fill="#7a7884">tâches</text></svg>
 <ul class="leg">${seg.map(([n,v,c])=>`<li><span class="dot" style="background:${c}"></span><span>${n}</span><b>${v}</b><span class="p">${Math.round(v/T*100)}%</span></li>`).join('')}</ul></div>`}
function loadBars(){const data=POLES.map(p=>{const t=S.tasks.filter(x=>x.pole===p.k);return{p,done:t.filter(x=>x.done).length,open:t.filter(x=>!x.done).length}});const M=Math.max(1,...data.map(d=>d.done+d.open));
 return `<div class="bars">${data.map(d=>`<div class="b" title="${d.p.n} : ${d.open} ouvertes, ${d.done} terminées"><div class="stk"><i style="height:${d.open/M*100}%;background:${d.p.c}"></i><i style="height:${d.done/M*100}%;background:color-mix(in srgb,${d.p.c} 30%,#fff)"></i></div><span>${d.p.n.split(' ')[0]}</span></div>`).join('')}</div><p class="sub"><span class="dot" style="background:#999"></span> tâches ouvertes &nbsp; <span class="dot" style="background:#ddd"></span> terminées</p>`}
function evCards(list){if(!list.length)return '<p class="empty">Aucun événement à venir.</p>';
 return `<div class="evs">${list.map(e=>{const p=P[e.pole]||{c:'#999',n:''},g=prog(e);return `<div class="ev" style="--c:${p.c}"><div class="thumb" style="background:linear-gradient(135deg,color-mix(in srgb,${p.c} 22%,#fff),color-mix(in srgb,${p.c} 8%,#fff));color:${p.c}">${pd(e.date)?.getDate()??''} ${fmt(e.date,{month:'short'})}<small>${p.n}</small></div><b style="font-size:14px">${esc(e.title)}</b><span class="meta">${esc(e.place||'Lieu à définir')}</span><div class="bar"><i style="width:${g.pct}%"></i></div><div style="display:flex;justify-content:space-between;align-items:center;gap:6px">${evPill(g)}<span class="meta">${g.pct}%</span></div></div>`}).join('')}</div>`}
function activity(){const a=[...S.ideas.map(i=>({t:i.createdAt,c:'#a78bfa',k:'bulb',b:i.kind==='question'?'Nouvelle question':'Nouvelle idée',s:i.text})),...S.tasks.filter(t=>t.done&&t.doneAt).map(t=>({t:t.doneAt,c:'#34d399',k:'check',b:'Tâche terminée',s:t.title})),...S.events.map(e=>({t:e.createdAt,c:'#3b82f6',k:'cal',b:'Événement ajouté',s:e.title})),...S.posts.map(p=>({t:p.createdAt,c:'#22d3ee',k:'post',b:'Post programmé',s:p.subject}))].filter(x=>x.t).sort((x,y)=>y.t-x.t).slice(0,6);
 return a.length?`<ul class="act">${a.map(x=>`<li>${icb(x.c,x.k)}<div><b>${x.b}</b><span>${esc(x.s)}</span></div><time>${relT(x.t)}</time></li>`).join('')}</ul>`:'<p class="empty">Rien de neuf pour l\'instant.</p>'}
function upcomingCard(){const up=upcoming().slice(0,4);if(!up.length)return '<p class="empty">Rien de prévu.</p>';const f=up[0];
 return `<div class="up"><div class="bigd"><b>${pd(f.date).getDate()}</b><span>${fmt(f.date,{month:'short'})}</span></div><ul class="tl">${up.map(e=>`<li style="--c:${P[e.pole]?.c||'#999'}"><b>${esc(e.title)}</b><span>${fmt(e.date,{weekday:'short',day:'numeric',month:'short'})}${e.time?' · '+esc(e.time):''}</span><span>${esc(e.place||'')}</span></li>`).join('')}</ul></div>`}
const right=()=>`<div class="col right"><div class="card"><div class="ch"><h2>Activité récente</h2></div>${activity()}</div><div class="card"><div class="ch"><h2>${svg('cal')} À venir</h2><a href="#recap">Récap →</a></div>${upcomingCard()}</div></div>`;
function home(){const up=upcoming(),wk=Date.now()-7*864e5,late=S.tasks.filter(t=>!t.done&&days(t.due)<0).length,done=S.tasks.filter(t=>t.done);
 return `<div class="main"><div class="col"><div class="card agenda-top"><div class="ch"><div><h2 style="font-size:20px">Prochains événements</h2><p class="sub">Ce qui arrive au BDE, avec l'avancement de chaque préparation.</p></div><span class="link">jauge = tâches cochées</span></div>${evCards(up.slice(0,4))}</div>
 <div class="card"><div class="ch"><h2>${svg('bulb')} Idées les plus likées</h2><span class="link">tous pôles</span></div>${ideasHtml(null,6)}</div>
</div><div class="col side-com"><div class="card"><div class="ch"><h2>${svg('cal')} Calendrier de la com</h2><a href="#communication">Voir tout →</a></div>${postsHtml(nextPosts().slice(0,8))}</div></div></div>`}
function pole(k){const p=P[k],evs=S.events.filter(e=>e.pole===k).sort((a,b)=>a.date.localeCompare(b.date)),up=evs.filter(e=>days(e.date)>=0);
 const ids=new Set(evs.map(e=>e.id));const tasks=S.tasks.filter(t=>t.pole===k||ids.has(t.eventId)).sort((a,b)=>(a.due||'').localeCompare(b.due||''));
 const evName=id=>S.events.find(e=>e.id===id)?.title||'Hors événement',late=tasks.filter(t=>!t.done&&days(t.due)<0).length;
 const evOpts=up.map(e=>`<option value="${esc(e.id)}">${esc(e.title)}</option>`).join('');
 return `<div class="col"><div class="greet"><div class="hi"><span class="chip" style="--c:${p.c}">Pôle</span></div><h1>${p.n}</h1><p class="sub">${p.d}</p></div>
 ${k==='communication'?`<div class="card"><div class="ch"><h2>${svg('cal')} Planning des posts</h2>${canEdit('communication')?'<button type="button" class="plus" data-add="post" data-pole="communication" aria-label="Programmer un post" title="Programmer un post">+</button>':''}</div>${postsHtml(nextPosts())}</div>`:''}
 <div class="kpis">${kpi(p.c,'cal','Événements à venir',up.length,'dans ce pôle')}${kpi('#60a5fa','check','Tâches ouvertes',tasks.filter(t=>!t.done).length,`${tasks.filter(t=>t.done).length} terminées`)}${kpi('#fb7185','warn','En retard',late,late?'à rattraper':'tout est à jour')}${kpi('#a78bfa','bulb','Idées du pôle',S.ideas.filter(i=>i.pole===k).length,'dans la boîte à idées')}</div>
 <div class="two"><div class="card"><div class="ch"><h2>Rétroplanning</h2>${canEdit(k)?'<button type="button" class="plus" data-add="task" data-pole="'+k+'" aria-label="Ajouter une tâche" title="Ajouter une tâche">+</button>':''}</div>
 ${tasks.length?'<ul class="tasks">'+tasks.map(t=>{const lt=!t.done&&days(t.due)<0;return `<li><input type="checkbox" data-task="${esc(t.id)}" ${t.done?'checked':''} ${canEdit(t.pole)?'':'disabled'} aria-label="Tâche faite"><span class="due ${lt?'late':''}">${fmt(t.due)}${lt?' · retard':''}</span><span class="${t.done?'done':''}">${esc(t.title)}<span class="meta"> · ${esc(evName(t.eventId))}${t.owner?' · '+esc(t.owner):''}</span></span></li>`}).join('')+'</ul>':'<p class="empty">Aucune tâche pour l\'instant.</p>'}
 ${canEdit(k)?'':roNote(k)}</div>
 <div class="card" style="--c:${p.c}"><div class="ch"><h2>Événements du pôle</h2>${canEdit(k)?'<button type="button" class="plus" data-add="event" data-pole="'+k+'" aria-label="Ajouter un événement" title="Ajouter un événement">+</button>':''}</div>${up.map(e=>`<div class="retro-item"><button type="button" class="retro-open" data-retro="${esc(e.id)}" aria-label="Voir le rétroplanning de ${esc(e.title)}">${gauge(e)}<span class="retro-cta">${svg('cal',14)} Voir le rétroplanning →</span></button>${canEdit(k)?`<button type="button" class="ev-edit" data-add="event" data-pole="${k}" data-edit="${esc(e.id)}" aria-label="Modifier ou supprimer ${esc(e.title)}" title="Modifier ou supprimer"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>`:''}</div>`).join('')||'<p class="empty">Aucun événement à venir.</p>'}
</div></div>

 <div class="card"><div class="ch"><h2>Idées et questions pour ce pôle</h2></div>${ideasHtml(k)}</div></div>`}
const roNote=k=>`<p class="ro">Lecture seule : ${myPole?`tu peux modifier uniquement le pôle ${P[myPole]?.n}.`:'ton compte n\'est rattaché à aucun pôle.'}</p>`;
const locked=t=>`<div class="col"><div class="greet"><h1>${t}</h1></div><div class="card" style="max-width:560px">${icb('#7a7884','lock')}<p>Cet espace est réservé aux administrateurs du BDE.</p></div></div>`;
function treso(){if(!isAdmin)return locked('Trésorerie');
 const rec=S.fin.filter(l=>l.type==='recette').reduce((s,l)=>s+(+l.amount||0),0),dep=S.fin.filter(l=>l.type==='depense').reduce((s,l)=>s+(+l.amount||0),0);
 const L=[...S.fin].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 return `<div class="col"><div class="greet"><div class="hi">Espace réservé à la trésorière</div><h1>Trésorerie</h1></div>
 <div class="kpis">${kpi('#c9d2ff','eur','Solde',eur(rec-dep),'recettes moins dépenses')}${kpi('#34d399','eur','Recettes',eur(rec),'depuis la rentrée')}${kpi('#fb7185','eur','Dépenses',eur(dep),'depuis la rentrée')}${kpi('#60a5fa','check','Opérations',L.length,'enregistrées')}</div>
 <div class="two"><div class="card"><div class="ch"><h2>Opérations</h2><button type="button" class="plus" data-add="fin" aria-label="Ajouter une opération" title="Ajouter une opération">+</button></div>${L.length?'':'<p class="empty">Aucune opération pour l\'instant. Ajoute la première avec le bouton +.</p>'}<table class="stack"${L.length?'':' hidden'}><thead><tr><th>Date</th><th>Libellé</th><th>Pôle</th><th>Montant</th></tr></thead><tbody>${L.map(l=>`<tr><td>${fmt(l.date)}</td><td>${esc(l.label)}</td><td>${chip(l.pole)}</td><td class="n" style="color:${l.type==='recette'?'var(--ok)':'var(--bad)'}">${l.type==='recette'?'+':'−'} ${eur(l.amount)}</td></tr>`).join('')}</tbody></table></div>
 <div class="col"><div class="card"><div class="ch"><h2>Dépenses par pôle</h2></div>${POLES.map(p=>{const v=S.fin.filter(l=>l.pole===p.k&&l.type==='depense').reduce((s,l)=>s+(+l.amount||0),0);return `<div class="gauge" style="--c:${p.c}"><div class="row"><span>${p.n}</span><b>${eur(v)}</b></div><div class="bar"><i style="width:${dep?Math.round(v/dep*100):0}%"></i></div></div>`}).join('')}</div>
</div></div></div>`}
function accessCard(){const L=[...profiles].sort((a,b)=>(a.valide-b.valide)||(a.nom||'').localeCompare(b.nom||''));const po=(v)=>`<option value="">Aucun</option>`+POLES.map(p=>`<option value="${p.k}"${p.k===v?' selected':''}>${p.n}</option>`).join('');
 return `<div class="card"><div class="ch"><div><h2>Accès à la plateforme</h2><p class="sub">${L.filter(x=>!x.valide&&!x.is_admin).length} demande(s) en attente. Valide chaque compte et choisis son pôle.</p></div></div><table class="stack"><thead><tr><th>Nom</th><th>Pôle demandé</th><th>Pôle</th><th>Statut</th><th>Admin</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.nom||'Sans nom')}${x.id===uid?' (toi)':''}</td><td>${P[x.pole_demande]?.n||'–'}</td><td><select data-pp="${esc(x.id)}" aria-label="Pôle">${po(x.pole||'')}</select></td><td><button class="sm ${x.valide?'ghost':''}" data-val="${esc(x.id)}">${x.valide?'Validé':'Valider'}</button></td><td><button class="ghost sm" data-adm="${esc(x.id)}" ${x.id===uid?'disabled':''}>${x.is_admin?'Oui':'Non'}</button></td></tr>`).join('')}</tbody></table></div>`}
function recapText(){const t=today(),wk=Date.now()-7*864e5;
 const newIdeas=S.ideas.filter(i=>(i.createdAt||0)>=wk),doneT=S.tasks.filter(x=>x.done&&(x.doneAt||0)>=wk),ev=upcoming().filter(e=>days(e.date)<=14),po=nextPosts().filter(p=>days(p.date)<=7);
 return `Récap BDE Platinum, semaine du ${t.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}\n\nAGENDA DES 2 PROCHAINES SEMAINES\n${ev.map(e=>`• ${fmt(e.date,{weekday:'long',day:'numeric',month:'long'})}${e.time?' à '+e.time:''} : ${e.title} (${P[e.pole]?.n||''}), avancement ${prog(e).pct}%`).join('\n')||'• Rien de prévu'}\n\nCETTE SEMAINE CÔTÉ PÔLES\n• ${doneT.length} tâche(s) terminée(s)\n${POLES.map(p=>{const n=doneT.filter(x=>x.pole===p.k).length;return n?`  – ${p.n} : ${n}`:''}).filter(Boolean).join('\n')}\n\nPOSTS À VENIR\n${po.map(p=>`• ${fmt(p.date,{weekday:'long'})} ${p.time||''} sur ${p.network} : ${p.subject}`).join('\n')||'• Aucun post prévu'}\n\nNOUVELLES IDÉES ET QUESTIONS (${newIdeas.length})\n${newIdeas.map(i=>`• ${i.text}`).join('\n')||'• Aucune cette semaine'}\n\nBon week-end à tous !`}
function recap(){if(!isAdmin)return locked('Récap du vendredi');return `<div class="col"><div class="greet"><h1>Récap du vendredi</h1><p class="sub">Aperçu du message de chaque vendredi soir. Pour l'instant il se copie à la main (groupe WhatsApp, mail) ; l'envoi automatique reste à brancher.</p></div><div class="card"><div class="ch"><h2>${svg('mail')} Message de la semaine</h2><span><span class="meta" id="copied"></span> <button id="copy" class="sm">Copier</button></span></div><pre id="rtxt">${esc(recapText())}</pre></div></div>`}
const ACCOUNTS=[['admin','Admin (bureau)'],['soiree','Pôle Soirée'],['evenementiel','Pôle Événementiel'],['partenariat','Pôle Partenariat'],['communication','Pôle Communication'],['vie','Pôle Vie étudiante']];
function authView(){
 return `<div class="auth"><img src="logo.jpg" alt="Logo BDE Platinum" class="authlogo"></div><div class="card auth"><h2 style="font-size:22px">Connexion</h2><p class="sub">Choisis le compte de ton pôle et entre son mot de passe.</p>
 <form data-f="login" style="margin-top:14px"><select name="acc" required aria-label="Compte">${ACCOUNTS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><input type="password" name="pwd" required placeholder="Mot de passe" autocomplete="current-password"><button>Se connecter</button></form>${authMsg?`<p class="ro">${esc(authMsg)}</p>`:''}</div>`}
const PZ='Europe/Paris',WD={Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6,Sun:7};
function pz(d){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:PZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));return{date:`${p.year}-${p.month}-${p.day}`,hm:`${p.hour}:${p.minute}`,wd:WD[p.weekday]}}
function pzDate(date,hm){const[y,m,d]=date.split('-').map(Number),[h,mi]=hm.split(':').map(Number),want=Date.UTC(y,m-1,d,h,mi);let t=want;
 for(let k=0;k<3;k++){const q=pz(new Date(t)),[a,b,c]=q.date.split('-').map(Number),[e,f]=q.hm.split(':').map(Number);t-=Date.UTC(a,b-1,c,e,f)-want}return new Date(t)}
const addDay=(date,n)=>{const[y,m,d]=date.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10)};
const hmAdd=(hm,n)=>{const[h,m]=hm.split(':').map(Number),t=h*60+m+n;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const fDay=(d,o)=>d.toLocaleDateString('fr-FR',{timeZone:PZ,...o});
const fHm=d=>d.toLocaleTimeString('fr-FR',{timeZone:PZ,hour:'2-digit',minute:'2-digit'});
const poleColor=n=>(POLES.find(p=>p.n===n||p.k===n)||{}).c||'#c9d2ff';
const R={step:1,d:{},dispos:null,taken:new Set(),day:null,slot:null,busy:false,err:'',ok:null};
async function rdvFetch(){const now=new Date();
 const [dp,tk]=await Promise.all([sb.from('bde_dispos').select('weekday,day,start_time,end_time,valid_from,valid_until'),sb.rpc('bde_creneaux_pris',{p_from:now.toISOString(),p_to:new Date(+now+16*864e5).toISOString()})]);
 if(dp.error||tk.error){console.warn(dp.error||tk.error);R.err='Impossible de charger les disponibilités. Réessaie dans un instant.'}
 R.dispos=dp.data||[];R.taken=new Set((tk.data||[]).map(x=>new Date(typeof x==='string'?x:Object.values(x)[0]).getTime()))}
function slotsFor(date){const[y,m,d]=date.split('-').map(Number),wd=new Date(Date.UTC(y,m-1,d)).getUTCDay()||7,lim=Date.now()+15*6e4,out={};
 (R.dispos||[]).forEach(x=>{const ok=x.day?x.day===date:x.weekday===wd&&(!x.valid_from||date>=x.valid_from)&&(!x.valid_until||date<=x.valid_until);if(!ok)return;
  const e=x.end_time.slice(0,5);for(let h=x.start_time.slice(0,5);hmAdd(h,30)<=e&&hmAdd(h,30)>h;h=hmAdd(h,30)){const t=pzDate(date,h);if(+t>=lim)out[h]={hm:h,t:+t,pris:R.taken.has(+t)}}});
 return Object.values(out).sort((a,b)=>a.hm.localeCompare(b.hm))}
function rdvDays(){const start=pz(new Date()).date,res=[];for(let i=0;i<15;i++){const d=addDay(start,i),s=slotsFor(d);if(s.length)res.push({d,free:s.filter(x=>!x.pris).length})}return res}
function openRdv(){Object.assign(R,{step:1,d:{pole:myPole?(P[myPole]?.n||''):''},day:null,slot:null,busy:false,err:'',ok:null});rdvDraw();document.getElementById('rdvDlg').showModal();
 R.dispos=null;rdvFetch().then(()=>{if(R.step===2)rdvDraw()})}
function rdvDraw(){const dl=document.getElementById('rdvDlg'),st=R.step;
 const head=(t,s)=>`<h2 id="rdvT" style="font-size:20px">${t}</h2><p class="sub">${s}</p>${R.ok?'':`<div class="steps" aria-label="Étape ${st} sur 4">${[1,2,3,4].map(i=>`<span class="${i<=st?'on':''}"></span>`).join('')}</div>`}`;
 const err=R.err?`<p class="msg" role="alert" style="margin-top:10px">${esc(R.err)}</p>`:'';
 const sel=R.slot?new Date(R.slot):null;
 let h='';
 if(R.ok){h=head('C\'est réservé !','Le président est prévenu. Il t\'appellera au numéro indiqué.')+`<div class="ticket"><div class="big">${fDay(sel,{weekday:'long',day:'numeric',month:'long'})}</div><div>${fHm(sel)} – ${fHm(new Date(+sel+18e5))} · appel de 30 min</div></div><div class="dlg-act"><button type="button" id="rdvClose">Fermer</button></div>`}
 else if(st===1){h=head('Prendre RDV avec le président','Étape 1 sur 4 : présente-toi.')+`<form id="rdvF1" style="margin-top:12px">
  <div class="flab">Nom et prénom</div><input name="nom" required minlength="2" maxlength="80" autocomplete="name" value="${esc(R.d.nom||'')}">
  <div class="flab">Ton pôle</div><select name="pole" required>${[...POLES.map(p=>p.n),'Bureau','Autre'].map(n=>`<option${n===R.d.pole?' selected':''}>${n}</option>`).join('')}</select>
  <div class="flab">Raison de l'appel</div><input name="raison" required minlength="2" maxlength="80" placeholder="Ex. : budget de la soirée de Noël" value="${esc(R.d.raison||'')}">
  <div class="dlg-act"><button type="button" class="ghost" id="rdvClose">Annuler</button><button>Suivant</button></div></form>`}
 else if(st===2){const ds=R.dispos?rdvDays():[];if(R.dispos&&!ds.some(x=>x.d===R.day))R.day=(ds.find(x=>x.free)||ds[0]||{}).d||null;
  const sl=R.day?slotsFor(R.day):[];
  h=head('Choisis ton créneau','Étape 2 sur 4 : un appel dure 30 min. Les créneaux barrés sont déjà pris.')+(!R.dispos?'<p class="sub" style="margin:18px 0">Chargement des disponibilités…</p>':!ds.length?'<p class="sub" style="margin:18px 0">Aucune disponibilité pour le moment. Réessaie plus tard.</p>':
  `<div class="flab">Jour</div><div class="daysrow" role="group" aria-label="Jour">${ds.map(x=>{const t=pzDate(x.d,'12:00');return`<button type="button" data-rday="${x.d}" class="${x.d===R.day?'on':''}" aria-pressed="${x.d===R.day}"><small>${fDay(t,{weekday:'short'})}</small>${fDay(t,{day:'numeric',month:'short'})}</button>`}).join('')}</div>
  <div class="flab">Heure</div><div class="slots" role="group" aria-label="Heure">${sl.map(x=>`<button type="button" data-rslot="${x.t}" class="${x.t===R.slot?'on':''}" aria-pressed="${x.t===R.slot}"${x.pris?' disabled aria-label="'+x.hm+', déjà pris"':''}>${x.hm.replace(':','h')}</button>`).join('')}</div>`)+
  err+`<div class="dlg-act" style="margin-top:14px"><button type="button" class="ghost" id="rdvBack">Retour</button><button type="button" id="rdvNext2"${R.slot?'':' disabled'}>Suivant</button></div>`}
 else if(st===3){h=head('Comment te joindre ?','Étape 3 sur 4 : le président t\'appellera à ce numéro.')+`<form id="rdvF3" style="margin-top:12px">
  <div class="flab">Numéro de téléphone</div><input name="tel" type="tel" required inputmode="tel" autocomplete="tel" pattern="[0-9 +.\\(\\)\\-]{8,20}" title="Un numéro de téléphone, par ex. 06 12 34 56 78" placeholder="06 12 34 56 78" value="${esc(R.d.tel||'')}">
  <div class="flab">Détails (facultatif)</div><textarea name="details" maxlength="500" rows="4" placeholder="Ce que le président doit savoir avant l'appel…">${esc(R.d.details||'')}</textarea>
  <div class="dlg-act"><button type="button" class="ghost" id="rdvBack">Retour</button><button>Suivant</button></div></form>`}
 else{h=head('Confirme ton RDV','Étape 4 sur 4 : vérifie les infos avant de valider.')+`<div class="ticket"><div class="big">${fDay(sel,{weekday:'long',day:'numeric',month:'long'})}</div><div>${fHm(sel)} – ${fHm(new Date(+sel+18e5))} · appel de 30 min</div>
  <dl class="kv"><dt>Nom</dt><dd>${esc(R.d.nom)}</dd><dt>Pôle</dt><dd>${esc(R.d.pole)}</dd><dt>Raison</dt><dd>${esc(R.d.raison)}</dd><dt>Téléphone</dt><dd>${esc(R.d.tel)}</dd>${R.d.details?`<dt>Détails</dt><dd>${esc(R.d.details)}</dd>`:''}</dl></div>
  ${err}<div class="dlg-act"><button type="button" class="ghost" id="rdvBack"${R.busy?' disabled':''}>Retour</button><button type="button" id="rdvOk"${R.busy?' disabled':''}>${R.busy?'Envoi…':'Confirmer le RDV'}</button></div>`}
 dl.innerHTML=h;const f=dl.querySelector('input,.daysrow .on,#rdvOk,#rdvClose');if(f&&st!==2)f.focus()}
async function rdvBook(){R.busy=true;R.err='';rdvDraw();
 const {data,error}=await sb.functions.invoke('bde-reserver',{body:{nom:R.d.nom,pole:R.d.pole,raison:R.d.raison,details:R.d.details||'',contact:R.d.tel,start_at:new Date(R.slot).toISOString()}});
 R.busy=false;
 if(error||!data?.ok){let m='La réservation n\'a pas marché. Réessaie dans un instant.',code=0;try{const r=error?.context;code=r?.status||0;const j=await r.json();if(j?.error)m=j.error}catch(e){}
  R.err=m;if(code===409||/créneau/i.test(m)){await rdvFetch();R.slot=null;R.step=2}rdvDraw();return}
 R.ok=true;rdvDraw();if(isAdmin)load()}
let calM=null;
function rdvPage(){if(!isAdmin)return locked('RDV');
 const now=pz(new Date());if(!calM)calM=now.date.slice(0,7);
 const [y,m]=calM.split('-').map(Number),first=new Date(Date.UTC(y,m-1,1)),lead=(first.getUTCDay()||7)-1,dim=new Date(Date.UTC(y,m,0)).getUTCDate();
 const by={};S.rdv.forEach(r=>{const k=pz(new Date(r.start_at)).date;(by[k]=by[k]||[]).push(r)});
 const cells=[];for(let i=0;i<Math.ceil((lead+dim)/7)*7;i++){const d=addDay(calM+'-01',i-lead);cells.push(d)}
 const pill=r=>{const t=new Date(r.start_at);return`<button type="button" class="rdvpill" style="--c:${poleColor(r.pole)}" data-rid="${r.id}" aria-label="${esc(fHm(t)+', '+r.nom+', '+r.raison)}"><b>${fHm(t)}</b> ${esc(r.nom)}</button>`};
 const grid=['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'].map(w=>`<div class="wd">${w}</div>`).join('')+cells.map(d=>`<div class="dc${d.slice(0,7)!==calM?' out':''}${d===now.date?' td':''}"><span class="dn">${+d.slice(8)}</span>${(by[d]||[]).map(pill).join('')}</div>`).join('');
 const fut=S.rdv.filter(r=>+new Date(r.start_at)>=Date.now()-18e5);
 const list=fut.length?`<ul class="rdvlist">${fut.map(r=>{const t=new Date(r.start_at);return`<li><button type="button" data-rid="${r.id}"><span class="when">${fDay(t,{weekday:'short',day:'numeric',month:'short'})} · ${fHm(t)}</span><span class="who">${esc(r.nom)} · <span style="color:var(--mut)">${esc(r.raison)}</span></span><span class="chip" style="--c:${poleColor(r.pole)}"><span class="dot" style="background:${poleColor(r.pole)}"></span>${esc(r.pole)}</span></button></li>`}).join('')}</ul>`:'<p class="sub">Aucun RDV à venir pour l\'instant.</p>';
 return `<div class="col"><div class="greet"><h1>RDV</h1><p class="sub">Les appels réservés avec le président. Clique sur un RDV pour voir le détail.</p></div>
 <div class="card"><div class="cal-h"><h2>${svg('cal')} ${new Date(Date.UTC(y,m-1,15)).toLocaleDateString('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'})}</h2><span style="display:flex;gap:6px"><button type="button" class="ghost sm" data-calnav="-1" aria-label="Mois précédent">‹</button><button type="button" class="ghost sm" data-calnav="0">Aujourd'hui</button><button type="button" class="ghost sm" data-calnav="1" aria-label="Mois suivant">›</button></span></div><div class="mgrid">${grid}</div></div>
 <div class="card"><div class="ch"><h2>À venir</h2><span class="link">${fut.length} RDV</span></div>${list}</div></div>`}
function showRdv(id){const r=S.rdv.find(x=>String(x.id)===id);if(!r)return;const t=new Date(r.start_at),dl=document.getElementById('rdvView');
 dl.innerHTML=`<h2 id="rdvVT" style="font-size:20px">RDV avec ${esc(r.nom)}</h2><div class="ticket"><div class="big">${fDay(t,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div><div>${fHm(t)} – ${fHm(new Date(+t+18e5))} · appel de 30 min</div></div>
 <dl class="kv"><dt>Nom</dt><dd>${esc(r.nom)}</dd><dt>Pôle</dt><dd>${esc(r.pole)}</dd><dt>Raison</dt><dd>${esc(r.raison)}</dd><dt>Téléphone</dt><dd>${r.contact?`<a href="tel:${esc(r.contact.replace(/[^0-9+]/g,''))}" style="color:inherit">${esc(r.contact)}</a>`:'Non renseigné'}</dd><dt>Détails</dt><dd>${esc(r.details||'Aucun')}</dd><dt>Réservé le</dt><dd>${fDay(new Date(r.created_at),{day:'numeric',month:'long'})} à ${fHm(new Date(r.created_at))}</dd></dl>
 <div class="dlg-act" style="margin-top:16px"><button type="button" id="rdvVClose">Fermer</button></div>`;dl.showModal();dl.querySelector('#rdvVClose').focus()}
function rdvClick(b){const d=b.dataset;
 if(b.id==='openRdv')openRdv();
 else if(b.id==='rdvClose')document.getElementById('rdvDlg').close();
 else if(b.id==='rdvVClose')document.getElementById('rdvView').close();
 else if(d.rday){R.day=d.rday;R.slot=null;R.err='';rdvDraw();document.querySelector('#rdvDlg [data-rday].on')?.focus()}
 else if(d.rslot){R.slot=+d.rslot;R.err='';rdvDraw();document.querySelector('#rdvDlg [data-rslot].on')?.focus()}
 else if(b.id==='rdvBack'){R.step--;R.err='';rdvDraw()}
 else if(b.id==='rdvNext2'){if(R.slot){R.step=3;rdvDraw()}}
 else if(b.id==='rdvOk'){rdvBook()}
 else if(d.rid)showRdv(d.rid);
 else if(d.calnav){if(+d.calnav===0)calM=null;else{const[y,m]=calM.split('-').map(Number),n=new Date(Date.UTC(y,m-1+ +d.calnav,1));calM=n.toISOString().slice(0,7)}render()}
 else return false;return true}
document.addEventListener('submit',ev=>{const f=ev.target;if(f.id!=='rdvF1'&&f.id!=='rdvF3')return;ev.preventDefault();ev.stopImmediatePropagation();
 const v=Object.fromEntries(new FormData(f));Object.keys(v).forEach(k=>v[k]=String(v[k]).trim());Object.assign(R.d,v);
 if(f.id==='rdvF1'){if(R.d.nom.length<2||R.d.raison.length<2)return;R.step=2}else R.step=4;rdvDraw()},true);
let retroId=null;
function openRetro(id){retroId=id;retroDraw();const d=document.getElementById('retroDlg');if(!d.open)d.showModal();d.querySelector('#retroClose')?.focus()}
function retroDraw(){const d=document.getElementById('retroDlg'),e=S.events.find(x=>x.id===retroId);if(!e){if(d.open)d.close();return}
 const p=P[e.pole]||{c:'#c9d2ff',n:''},g=prog(e),ed=canEdit(e.pole),j=days(e.date);
 const T=S.tasks.filter(t=>t.eventId===e.id).sort((a,b)=>(a.due||'').localeCompare(b.due||''));
 d.innerHTML=`<div class="retro-h"><div><span class="chip" style="--c:${p.c}"><span class="dot" style="background:${p.c}"></span>${p.n}</span><h2 id="retroT" style="font-size:20px;margin-top:8px">${esc(e.title)}</h2><p class="sub">${fmt(e.date,{weekday:'long',day:'numeric',month:'long'})}${e.time?' à '+esc(e.time):''}${e.place?' · '+esc(e.place):''} · ${j===0?'aujourd\'hui':j>0?'J-'+j:'passé'}</p></div><span style="display:flex;gap:6px">${ed?`<button type="button" class="ghost sm icon-btn" data-add="event" data-pole="${esc(e.pole)}" data-edit="${esc(e.id)}" aria-label="Modifier ou supprimer l'événement" title="Modifier ou supprimer"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>`:''}<button type="button" class="ghost sm" id="retroClose" aria-label="Fermer">✕</button></span></div>
 <div class="gauge" style="--c:${p.c};margin:14px 0 6px"><div class="row"><span class="meta">${g.done}/${g.tot} tâches faites${g.late?` · <span class="late">${g.late} en retard</span>`:''}</span><span class="pct">${g.pct}%</span></div><div class="bar" role="progressbar" aria-valuenow="${g.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${g.pct}%"></i></div></div>
 <h3 style="margin:14px 0 6px">Rétroplanning</h3>
 ${T.length?'<ul class="tasks retro-list">'+T.map(t=>{const lt=!t.done&&days(t.due)<0;return `<li><input type="checkbox" data-task="${esc(t.id)}" ${t.done?'checked':''} ${ed?'':'disabled'} aria-label="Tâche faite : ${esc(t.title)}"><span class="due ${lt?'late':''}">${fmt(t.due)}${lt?' · retard':''}</span><span class="${t.done?'done':''}">${esc(t.title)}${t.owner?`<span class="meta"> · ${esc(t.owner)}</span>`:''}</span>${ed?`<button type="button" class="link-btn" data-del="tasks" data-id="${esc(t.id)}" aria-label="Supprimer la tâche ${esc(t.title)}">Supprimer</button>`:''}</li>`}).join('')+'</ul>':'<p class="empty">Aucune tâche pour cet événement.</p>'}
 ${ed?`<button type="button" class="ghost" style="margin-top:14px" data-add="task" data-pole="${esc(e.pole)}" data-ev="${esc(e.id)}">+ Ajouter une tâche</button>`:roNote(e.pole)}`}
function openAdd(kind,pole,evId,editId){const d=document.getElementById('addDlg'),p=P[pole]||{n:''},E=editId?S.events.find(x=>x.id===editId):null;if(editId&&!E)return;const ev=E||{};
 const evs=S.events.filter(e=>e.pole===pole&&days(e.date)>=0).sort((a,b)=>a.date.localeCompare(b.date));
 d.innerHTML=kind==='fin'?`<h2 id="addT" style="font-size:20px">Nouvelle opération</h2><p class="sub">Trésorerie du BDE</p>
 <form data-f="fin" data-dlg="add" style="margin-top:12px"><div class="seg" role="radiogroup" aria-label="Type d'opération"><label><input type="radio" name="type" value="depense" checked>Dépense</label><label><input type="radio" name="type" value="recette">Recette</label></div>
 <div class="flab">Libellé</div><input name="label" required maxlength="120" placeholder="Ex. : acompte DJ soirée de Noël">
 <div class="f2"><div><div class="flab">Montant (€)</div><input type="number" name="amount" min="0" step="0.01" required inputmode="decimal" placeholder="0,00"></div><div><div class="flab">Date</div><input type="date" name="date" required value="${iso(today())}"></div></div>
 <div class="flab">Pôle concerné</div><select name="pole"><option value="">Tout le BDE</option>${POLES.map(p=>`<option value="${p.k}">${p.n}</option>`).join('')}</select>
 <div class="dlg-act"><button type="button" class="ghost" data-close="addDlg">Annuler</button><button>Enregistrer</button></div></form>`:kind==='post'?`<h2 id="addT" style="font-size:20px">Programmer un post</h2><p class="sub">Planning de la communication</p>
 <form data-f="post" data-dlg="add" style="margin-top:12px"><div class="flab">Sujet du post</div><input name="subject" required maxlength="140" placeholder="Ex. : teaser de la soirée de Noël">
 <div class="f2"><div><div class="flab">Date</div><input type="date" name="date" required></div><div><div class="flab">Heure</div><input type="time" name="time" value="18:00"></div></div>
 <div class="f2"><div><div class="flab">Réseau</div><select name="network"><option>Instagram</option><option>TikTok</option><option>LinkedIn</option><option>Story Instagram</option></select></div><div><div class="flab">Statut</div><select name="status"><option value="afaire">À préparer</option><option value="pret">Prêt</option><option value="publie">Publié</option></select></div></div>
 <div class="dlg-act"><button type="button" class="ghost" data-close="addDlg">Annuler</button><button>Programmer</button></div></form>`:kind==='event'?`<h2 id="addT" style="font-size:20px">${E?'Modifier l\'événement':'Ajouter un événement'}</h2><p class="sub">Pôle ${esc(p.n)}</p>
 <form data-f="event" data-pole="${esc(pole)}" data-dlg="add"${E?` data-edit="${esc(E.id)}"`:''} style="margin-top:12px"><div class="flab">Nom de l'événement</div><input name="title" required maxlength="120" placeholder="Ex. : Soirée de Noël" value="${esc(ev.title||'')}">
 <div class="f2"><div><div class="flab">Date</div><input type="date" name="date" required value="${esc(ev.date||'')}"></div><div><div class="flab">Heure</div><input type="time" name="time" value="${esc(ev.time||'')}"></div></div>
 <div class="flab">Lieu</div><input name="place" maxlength="120" placeholder="Ex. : Péniche, campus…" value="${esc(ev.place||'')}">
 <div class="dlg-act"><button type="button" class="ghost" data-close="addDlg">Annuler</button><button>${E?'Enregistrer':'Ajouter à l\'agenda'}</button></div></form>
 ${E?`<div class="danger-zone" id="evDelZone"><button type="button" class="link-btn danger" data-evdelask="${esc(E.id)}">Supprimer l'événement</button></div>`:''}`
 :`<h2 id="addT" style="font-size:20px">Ajouter une tâche</h2><p class="sub">Rétroplanning du pôle ${esc(p.n)}</p>
 <form data-f="task" data-pole="${esc(pole)}" data-dlg="add" style="margin-top:12px"><div class="flab">Tâche</div><input name="title" required maxlength="120" placeholder="Ex. : réserver le DJ">
 <div class="flab">Événement</div><select name="eventId"><option value="">Hors événement</option>${evs.map(e=>`<option value="${esc(e.id)}"${e.id===evId?' selected':''}>${esc(e.title)} · ${fmt(e.date)}</option>`).join('')}</select>
 <div class="f2"><div><div class="flab">Échéance</div><input type="date" name="due" required></div><div><div class="flab">Responsable</div><input name="owner" maxlength="60" placeholder="Prénom"></div></div>
 <div class="dlg-act"><button type="button" class="ghost" data-close="addDlg">Annuler</button><button>Ajouter au rétroplanning</button></div></form>`;
 d.showModal();d.querySelector('input').focus()}
function evDelAsk(id){const z=document.getElementById('evDelZone'),n=S.tasks.filter(t=>t.eventId===id).length;
 z.innerHTML=`<p style="margin:0 0 8px">Supprimer cet événement${n?` et ses ${n} tâche${n>1?'s':''} du rétroplanning`:''} ? C'est définitif.</p><div class="dlg-act" style="justify-content:flex-start"><button type="button" class="ghost" data-close="addDlg">Annuler</button><button type="button" class="btn-danger" data-evdel="${esc(id)}">Oui, supprimer</button></div>`;z.querySelector('.btn-danger').focus()}
const pmIco={idea:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',out:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
function pmToggle(open){const l=document.getElementById('pmList'),b=document.getElementById('av');if(!l)return;if(open===undefined)open=l.hidden;if(open&&(!me||!matchMedia('(max-width:860px)').matches))return;
 if(open){l.innerHTML=`<div class="pm-head"><b>${esc(meName||'Mon compte')}</b><span>${isAdmin?'Admin':myPole?P[myPole]?.n||'':''}</span></div><button type="button" role="menuitem" data-pm="idea">${pmIco.idea} Proposer une idée</button><button type="button" role="menuitem" data-pm="rdv">${svg('cal',18)} Prendre RDV</button>${isAdmin?`<hr><div class="pm-sec">Administration</div><button type="button" role="menuitem" data-pm="go" data-to="rdv">${svg('cal',18)} Gestion RDV</button><button type="button" role="menuitem" data-pm="go" data-to="tresorerie">${svg('eur',18)} Trésorerie</button><button type="button" role="menuitem" data-pm="go" data-to="recap">${svg('mail',18)} Récap du vendredi</button>`:''}<hr><button type="button" role="menuitem" data-pm="logout" class="pm-out">${pmIco.out} Se déconnecter</button>`}
 l.hidden=!open;b.setAttribute('aria-expanded',String(open));if(open)l.querySelector('button')?.focus()}
document.addEventListener('click',ev=>{if(!ev.target.closest('.pmenu'))pmToggle(false)},true);
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!document.getElementById('pmList').hidden){pmToggle(false);document.getElementById('av').focus()}});
function openIdea(){const d=document.getElementById('ideaDlg');
 d.innerHTML=`<h2 id="dlgT" style="font-size:20px">Une idée pour le BDE ?</h2><p class="sub">Propose une idée ou pose une question à un pôle.</p>
 <form data-f="idea" data-dlg="1" style="margin-top:14px"><div class="seg" role="radiogroup" aria-label="Type"><label><input type="radio" name="kind" value="idee" checked>Idée</label><label><input type="radio" name="kind" value="question">Question</label></div>
 <div class="flab">Pôle concerné</div><select name="pole" aria-label="Pôle concerné">${POLES.map(p=>`<option value="${p.k}"${p.k===myPole?' selected':''}>${p.n}</option>`).join('')}</select>
 <div class="flab">Ta demande</div><textarea name="text" required maxlength="400" rows="5" placeholder="Décris ton idée ou ta question…"></textarea>
 <div class="dlg-act"><button type="button" class="ghost" id="closeIdea">Annuler</button><button>Envoyer</button></div></form>`;
 d.showModal();d.querySelector('textarea').focus()}
function render(){const r=route();
 const it=(k,n,ico)=>`<a href="#${k}" class="${k===r?'on':''}">${ico}${n}</a>`;
 document.getElementById('nav').innerHTML=it('accueil','Accueil',svg('home',18))+'<div class="sep">Pôles</div>'+POLES.map(p=>it(p.k,p.n,`<span class="ic" style="background:color-mix(in srgb,${p.c} 18%,#fff);color:${p.c}">${p.n[0]}</span>`)).join('')+(isAdmin?'<div class="adm-nav"><div class="sep">Administration</div>'+it('rdv','RDV',svg('cal',18))+it('tresorerie','Trésorerie',svg('eur',18))+it('recap','Récap du vendredi',svg('mail',18))+'</div>':'')+'<div class="promo">Une idée pour le BDE&nbsp;?<button type="button" id="openIdea" aria-label="Proposer une idée ou poser une question">→</button></div><div class="promo rdvside">Besoin de parler au président&nbsp;?<button type="button" class="rdvbtn" id="openRdv">'+svg('cal',16)+' Prendre RDV</button></div>';
 document.getElementById('tbd').innerHTML=svg('cal',14)+' '+today().toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
 document.getElementById('hello').innerHTML=me?`<span class="hi2">Bonjour,</span> <span class="chrome">${esc(meName)}</span>`:'<span class="chrome">BDE Platinum</span>';
 document.getElementById('usr').innerHTML=me?`<span>${isAdmin?'<span class="chip" style="--c:#1c1b22">Admin</span>':myPole?chip(myPole):''}</span><button class="ghost logout-d" id="logout">Se déconnecter</button>`:'';
 document.querySelector('.body').classList.toggle('solo',!me||(!isAdmin&&!me.valide));
 if(!me){document.getElementById('nav').innerHTML='';document.getElementById('app').innerHTML=authView();return}
 if(!isAdmin&&!me.valide){document.getElementById('nav').innerHTML='';document.getElementById('app').innerHTML=`<div class="card auth"><h2>Compte en attente de validation</h2><p class="sub">Bonjour ${esc(meName)}, ta demande d'accès${P[me.pole_demande]?' au pôle '+P[me.pole_demande].n:''} a bien été envoyée. Un administrateur du BDE doit la valider ; reviens un peu plus tard.</p><p><button class="ghost" id="recheck">Vérifier à nouveau</button></p></div>`;return}
 let banner=status==='error'?'Impossible de charger les données. Vérifie ta connexion puis recharge la page.':'';
 const body=r==='accueil'?home():r==='tresorerie'?treso():r==='recap'?recap():r==='rdv'?rdvPage():pole(r);
 document.getElementById('app').innerHTML=(banner?`<div class="msg" style="margin-bottom:12px">${banner}</div>`:'')+body;
 document.title=r==='accueil'?'BDE Platinum':'BDE Platinum · '+(TABS.find(t=>t[0]===r)?.[1]||'')}
const ms=v=>v?new Date(v).getTime():0;
async function load(){if(!me)return;
 const q=t=>sb.from(t).select('*');
 const [ev,ta,po,id,vo,pr]=await Promise.all([q('events'),q('tasks'),q('posts'),q('ideas'),q('idea_avis'),q('profiles')]);
 const err=[ev,ta,po,id,vo,pr].find(x=>x.error);if(err){console.warn(err.error);status='error';render();return}
 S.events=ev.data.map(e=>({...e,createdAt:ms(e.created_at)}));
 S.tasks=ta.data.map(t=>({...t,eventId:t.event_id||'',doneAt:ms(t.done_at),createdAt:ms(t.created_at)}));
 S.posts=po.data.map(p=>({...p,createdAt:ms(p.created_at)}));
 S.ideas=id.data.map(i=>{const a=vo.data.filter(v=>v.idea_id===i.id);return{...i,up:a.filter(v=>v.avis>0).length,down:a.filter(v=>v.avis<0).length,mine:(a.find(v=>v.device===DEV)||{}).avis||0,createdAt:ms(i.created_at)}});
 profiles=pr.data;
 if(isAdmin){const [f,rv]=await Promise.all([q('fin_lignes'),sb.from('bde_rdv').select('*').order('start_at')]);S.fin=f.data||[];S.rdv=rv.data||[]}
 status='ok';sched();if(document.getElementById('retroDlg')?.open)retroDraw()}
const busy=()=>{const a=document.activeElement;return a&&a.closest&&a.closest('form')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)};
let pend=false,tm=null;document.addEventListener('focusout',()=>setTimeout(()=>{if(pend&&!busy()){pend=false;render()}},50));
const sched=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(busy())pend=true;else render()},30)};
async function save(p){const {error}=await p;if(error){console.warn(error);alertMsg('Action refusée : tu ne peux modifier que ton pôle.')}await load()}
function alertMsg(t){const a=document.getElementById('app');const d=document.createElement('div');d.className='msg';d.style.marginBottom='12px';d.textContent=t;a.prepend(d);setTimeout(()=>d.remove(),5000)}
async function session(){const {data:{user}}=await sb.auth.getUser();
 if(!user){me=null;uid=null;isAdmin=false;myPole=null;meName='';render();return}
 uid=user.id;const {data}=await sb.from('profiles').select('*').eq('id',uid).maybeSingle();
 me=data||{id:uid,nom:user.user_metadata?.nom||'',valide:false};meName=me.nom||'';isAdmin=!!me.is_admin;myPole=me.valide?me.pole:null;
 render();if(isAdmin||me.valide)await load()}
document.addEventListener('submit',async ev=>{const f=ev.target.closest('form[data-f]');if(!f)return;ev.preventDefault();
 const v=Object.fromEntries(new FormData(f));const t=f.dataset.f;const btn=f.querySelector('button');if(btn)btn.disabled=true;
 try{
 if(t==='login'){const {error}=await sb.auth.signInWithPassword({email:v.acc+'@bde-platinium.local',password:v.pwd});authMsg=error?'Mot de passe incorrect.':'';if(error)render();else{location.hash='';await session()}return}
 let tb,row;
 if(t==='idea'){tb='ideas';row={text:v.text.trim(),kind:v.kind,pole:v.pole}}
 else if(t==='task'){const e=S.events.find(x=>x.id===v.eventId);tb='tasks';row={title:v.title.trim(),event_id:v.eventId||null,pole:e?.pole||f.dataset.pole,due:v.due,owner:v.owner.trim()}}
 else if(t==='event'){tb='events';row={title:v.title.trim(),date:v.date,time:v.time,place:v.place.trim(),pole:f.dataset.pole}}
 else if(t==='post'){tb='posts';row={subject:v.subject.trim(),date:v.date,time:v.time,network:v.network,status:v.status}}
 else if(t==='fin'){tb='fin_lignes';row={label:v.label.trim(),type:v.type,amount:+v.amount,date:v.date,pole:v.pole||null}}
 else if(t==='rh'){tb='rh_membres';row={name:v.name.trim(),pole:v.pole,role:v.role.trim()}}
 if(row){f.reset();const dlg=f.dataset.dlg,ed=f.dataset.edit;await save(ed?sb.from(tb).update(row).eq('id',ed):sb.from(tb).insert(row));if(dlg==='add'){document.getElementById('addDlg').close();alertMsg(t==='fin'?'Opération enregistrée.':t==='post'?'Post programmé.':t==='event'?(ed?'Événement modifié.':'Événement ajouté à l\'agenda.'):'Tâche ajoutée au rétroplanning.')}else if(dlg){document.getElementById('ideaDlg').close();alertMsg('Merci ! Ta '+(row.kind==='question'?'question':'idée')+' a bien été envoyée.')}}
 }finally{if(btn)btn.disabled=false}});
document.addEventListener('change',ev=>{const d=ev.target.dataset||{};
 if(d.task){const done=ev.target.checked;save(sb.from('tasks').update({done,done_at:done?new Date().toISOString():null}).eq('id',d.task))}
 else if(d.pp){save(sb.from('profiles').update({pole:ev.target.value||null}).eq('id',d.pp))}});
document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.id==='av'){pmToggle();return}
 if(d.pm){pmToggle(false);if(d.pm==='idea')openIdea();else if(d.pm==='rdv')openRdv();else if(d.pm==='go'){if(isAdmin)location.hash=d.to}else{await sb.auth.signOut();location.hash='';await session()}return}
 if(b.id==='openIdea'){openIdea()}
 else if(b.id==='closeIdea'){document.getElementById('ideaDlg').close()}
 else if(d.mode){authMode=d.mode;authMsg='';render()}
 else if(b.id==='logout'){await sb.auth.signOut();location.hash='';await session()}
 else if(b.id==='recheck'){await session()}
 else if(d.avis){const i=S.ideas.find(x=>x.id===d.idea);if(!i)return;const v=+d.avis;
  save(i.mine===v?sb.from('idea_avis').delete().eq('idea_id',i.id).eq('device',DEV):sb.from('idea_avis').upsert({idea_id:i.id,device:DEV,avis:v},{onConflict:'idea_id,device'}))}
 else if(d.del){save(sb.from(d.del).delete().eq('id',d.id))}
 else if(d.cot){const m=S.rh.find(x=>x.id===d.cot);if(m)save(sb.from('rh_membres').update({cotisation:!m.cotisation}).eq('id',m.id))}
 else if(d.val){const x=profiles.find(p=>p.id===d.val);if(x)save(sb.from('profiles').update({valide:!x.valide,pole:x.pole||x.pole_demande}).eq('id',x.id))}
 else if(d.adm){const x=profiles.find(p=>p.id===d.adm);if(x)save(sb.from('profiles').update({is_admin:!x.is_admin}).eq('id',x.id))}
 else if(rdvClick(b))return;
 else if(d.retro)openRetro(d.retro);
 else if(d.add)openAdd(d.add,d.pole,d.ev,d.edit);
 else if(d.evdelask)evDelAsk(d.evdelask);
 else if(d.evdel){const id=d.evdel;document.getElementById('addDlg').close();const r=document.getElementById('retroDlg');if(r.open&&retroId===id)r.close();await save(sb.from('events').delete().eq('id',id));alertMsg('Événement supprimé.')}
 else if(d.close)document.getElementById(d.close).close();
 else if(b.id==='retroClose')document.getElementById('retroDlg').close();
 else if(b.id==='copy'){navigator.clipboard.writeText(recapText()).then(()=>document.getElementById('copied').textContent='Copié !').catch(()=>document.getElementById('copied').textContent='Sélectionne le texte pour le copier.')}});
const go=()=>{render();if(location.hash==='#idees')document.getElementById('box')?.scrollIntoView({block:'start'});else scrollTo(0,0)};window.addEventListener('hashchange',go);
setInterval(()=>{if(me&&document.visibilityState==='visible')load()},60000);
session();
}
