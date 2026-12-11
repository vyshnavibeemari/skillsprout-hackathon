(()=>{
const {COURSES,TRACKS,BRANCHES}=CAT,{buildRoadmap}=DAG,KEY='skillsprout.web.v2',MODS=4;
const HRS={Beginner:1.5,Intermediate:2,Advanced:2.5},LV={none:0,beginner:1,intermediate:2,advanced:3};
const GL=['mod','quiz','explore'],GOALS={mod:'Complete a module',quiz:'Finish a quiz',explore:'Enroll in or open a course'},GTAB={mod:'road',quiz:'quiz',explore:'cat'};
const BY=Object.fromEntries(COURSES.map(c=>[c.code,c])),UNL={};
COURSES.forEach(c=>c.prereqs.forEach(p=>(UNL[p]=UNL[p]||[]).push(c.code)));
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const day=(d=new Date())=>d.toLocaleDateString('en-CA'),yday=()=>day(new Date(Date.now()-864e5));
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch{}S=S&&S.profiles?S:{cur:null,profiles:{}};
const V={tab:'dash',q:'',diff:'',cr:'',trk:'',st:'',sort:'rec',modal:null,qz:null,intake:false};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast('Could not save: browser storage is blocked or full','err')}};
const me=()=>S.profiles[S.cur],fresh=p=>{if(p.goals.day!==day())p.goals={day:day()}},streak=p=>p.last===day()||p.last===yday()?p.streak:0;
function toast(m,k){const d=document.createElement('div');d.className='toast '+(k==='err'?'err':'');d.textContent=m;$('#toasts').append(d);setTimeout(()=>d.remove(),4200)}

/* ---------- state derived from profile (port of server buildState) ---------- */
function build(p){
 const plan=buildRoadmap(COURSES,p),prog=p.enroll,rows=Object.keys(prog),sat=new Set(plan.waived);
 rows.forEach(c=>prog[c]>=MODS&&sat.add(c));
 const status=c=>plan.waived.includes(c)?'waived':c in prog?(prog[c]>=MODS?'completed':'enrolled'):BY[c].prereqs.every(x=>sat.has(x))?'unlocked':'locked';
 const st={};COURSES.forEach(c=>st[c.code]=status(c.code));
 const dec=c=>({...BY[c],status:st[c],modules:prog[c]||0,missing:BY[c].prereqs.filter(x=>!sat.has(x))});
 const inPlan=new Set(plan.semesters.flatMap(s=>s.courses)),planCr=plan.semesters.reduce((a,s)=>a+s.credits,0);
 const doneCr=rows.filter(c=>prog[c]>=MODS&&inPlan.has(c)).reduce((a,c)=>a+BY[c].credits,0),md=rows.reduce((a,c)=>a+prog[c],0),act=rows.filter(c=>prog[c]<MODS);
 return{st,sat,dec,inPlan,waived:plan.waived,sems:plan.semesters.map(s=>({...s,courses:s.courses.map(dec)})),enrolled:rows.length,completed:rows.length-act.length,
  mPct:rows.length?Math.round(100*md/(MODS*rows.length)):0,doneCr,planCr,crPct:planCr?Math.round(100*doneCr/planCr):0,
  hours:Math.round(act.reduce((a,c)=>a+BY[c].credits*HRS[BY[c].difficulty],0)*10)/10,act};
}
/* ---------- smart recommendations ---------- */
function recommend(p,b){
 const lvl=LV[p.coding],mine=new Set(Object.keys(p.enroll).flatMap(c=>BY[c].tags));
 return COURSES.filter(c=>b.st[c.code]==='unlocked').map(c=>{let s=0;const why=[];
  if(c.tracks.includes(p.track)){s+=30;why.push('Fits your '+p.track+' track')}
  if(c.core){s+=12;why.push('Core requirement')}
  if(b.inPlan.has(c.code))s+=10;
  const u=(UNL[c.code]||[]).length;if(u){s+=u*4;why.push('Unlocks '+u+' course'+(u>1?'s':''))}
  const t=c.tags.filter(x=>mine.has(x)).length;if(t){s+=t*5;why.push('Builds on your skills')}
  if(lvl<2&&c.difficulty==='Beginner'){s+=8;why.push('Beginner friendly')}
  if(lvl>=2&&c.difficulty==='Advanced'){s+=6;why.push('Matches your level')}
  if(lvl<2&&c.difficulty==='Advanced')s-=10;
  return{c,s,why}}).sort((x,y)=>y.s-x.s||x.c.code.localeCompare(y.c.code));
}
/* ---------- XP, streak, daily goals ---------- */
function award(p,xp,goal){
 const t=day(),before=p.xp;fresh(p);p.xp+=xp;
 if(goal&&!p.goals[goal]){p.goals[goal]=true;
  if(p.last!==t){p.streak=p.last===yday()?p.streak+1:1;p.last=t}
  toast('Daily goal done: '+GOALS[goal]+' ✓');
  if(GL.every(k=>p.goals[k])){p.xp+=20;toast('All daily goals complete! +20 XP 🎉')}}
 if(Math.floor(p.xp/100)>Math.floor(before/100))toast('Level up! You are now level '+(Math.floor(p.xp/100)+1)+' 🚀');
}
/* ---------- quiz generator (built from the catalog) ---------- */
const pick=(a,n)=>[...a].sort(()=>Math.random()-.5).slice(0,n);
const mc=(q,ans,pool)=>{const o=pick([...new Set(pool)].filter(x=>x!==ans),3);o.push(ans);const opts=pick(o,o.length);return{q,opts,a:opts.indexOf(ans)}};
const lab=c=>c.tracks[0]||(c.core?'Core (all students)':'Elective');
const GEN=[
 c=>mc(`How many credits is ${c.title}?`,c.credits+' credits',COURSES.map(x=>x.credits+' credits').concat('5 credits')),
 c=>mc(`What is the difficulty level of ${c.title}?`,c.difficulty,['Beginner','Intermediate','Advanced']),
 c=>c.prereqs.length?mc(`Which course must you finish before ${c.title}?`,BY[pick(c.prereqs,1)[0]].title,COURSES.filter(x=>!c.prereqs.includes(x.code)).map(x=>x.title)):null,
 c=>UNL[c.code]?mc(`Which course does ${c.title} unlock?`,BY[pick(UNL[c.code],1)[0]].title,COURSES.filter(x=>!UNL[c.code].includes(x.code)).map(x=>x.title)):null,
 c=>mc(`Which track or group does ${c.title} belong to?`,lab(c),TRACKS.concat('Core (all students)','Elective')),
 c=>c.tags.length?mc(`Which course covers the skill "${c.tags[0]}"?`,c.title,COURSES.filter(x=>!x.tags.includes(c.tags[0])).map(x=>x.title)):null];
function makeQuiz(code){
 if(code)return pick(GEN.map(g=>g(BY[code])).filter(Boolean),6);
 const out=[];for(const c of pick(COURSES,14)){const q=pick(GEN,6).map(g=>g(c)).find(Boolean);if(q)out.push(q);if(out.length===6)break}return out}

/* ---------- actions ---------- */
const A={
 tab(c){V.tab=c;V.modal=null;scrollTo(0,0)},open(c){V.modal=c;award(me(),0,'explore')},close(){V.modal=null},
 enroll(c){const p=me(),b=build(p);
  if(b.st[c]==='waived')return toast(c+' is already waived for your background.','err');
  if(b.st[c]==='locked')return toast(`${c} is locked. Finish first: ${b.dec(c).missing.join(', ')}`,'err');
  if(c in p.enroll)return toast('You are already enrolled in '+c,'err');
  p.enroll[c]=0;award(p,5,'explore');toast('Enrolled in '+c+' (+5 XP)')},
 mod(c,n){const p=me();if(!(c in p.enroll))return;n=+n;const cur=p.enroll[c],nv=cur===n?n-1:n;p.enroll[c]=nv;
  if(nv>cur){award(p,10*(nv-cur),'mod');if(nv>=MODS){award(p,25);toast(c+' completed! 🎉 +25 XP')}}},
 drop(c){if(!confirm(`Drop ${c}? Its module progress will be lost.`))return;delete me().enroll[c];V.modal=null;toast('Dropped '+c)},
 qstart(c){const code=c==='sel'?$('#qsel').value:c,qs=makeQuiz(code);if(qs.length<2)return toast('Not enough questions for that course','err');
  V.qz={code,qs,i:0,score:0,pick:null};V.tab='quiz';V.modal=null},
 qans(n){const z=V.qz;if(z.pick!==null)return;z.pick=+n;if(z.pick===z.qs[z.i].a)z.score++},
 qnext(){const z=V.qz,p=me();if(z.pick===null)return;z.pick=null;
  if(++z.i>=z.qs.length){z.done=true;p.quizzes.unshift({code:z.code,score:z.score,total:z.qs.length,ts:Date.now()});p.quizzes.length=Math.min(p.quizzes.length,10);award(p,z.score*5,'quiz')}},
 qexit(){V.qz=null},
 newp(){V.intake=true},cancel(){V.intake=false},
 switch(){},print(){print()},
 del(){const p=me();if(!confirm(`Delete ${p.name}'s profile and all progress on this device?`))return;delete S.profiles[S.cur];S.cur=Object.keys(S.profiles)[0]||null;V.qz=null;V.tab='dash'},
 demo(){const yd=yday();[['Asha Reddy','CSE',1,'beginner','Full-Stack Web',{CS101:2,WD101:4,MA101:1}],['Ravi Kumar','IT',3,'intermediate','Full-Stack Web',{CS101:4,MA101:2,WD201:1}],['Meera Iyer','ECE',2,'none','Data Science & AI',{CS101:1,MA101:3}]]
  .forEach(([name,branch,semester,coding,track,enroll],i)=>{const p=mk({name,branch,semester,coding,track});p.enroll=enroll;if(!i){p.xp=140;p.streak=3;p.last=yd;S.cur=p.id}});V.intake=false;V.tab='dash';toast('Demo students loaded')}
};
const mk=f=>{const p={id:'p'+Date.now()+Math.floor(Math.random()*1e4),...f,enroll:{},xp:0,streak:0,last:'',goals:{},quizzes:[]};S.profiles[p.id]=p;return p};

/* ---------- views ---------- */
const NAMES={completed:'Completed',enrolled:'In progress',unlocked:'Unlocked',locked:'Locked',waived:'Waived'};
const chip=s=>`<span class="chip ${s}">${NAMES[s]}</span>`;
const ring=(pct,l,sub)=>{const r=52,c=2*Math.PI*r;return`<figure class="card stat" style="margin:0"><svg viewBox="0 0 120 120" width="130" height="130" role="img" aria-label="${l}: ${pct}%"><defs><linearGradient id="gr${l[0]}" x1="0" x2="1"><stop offset="0" stop-color="#5b3df5"/><stop offset="1" stop-color="#ff5fa2"/></linearGradient></defs><circle cx="60" cy="60" r="${r}" fill="none" stroke="#e4e0fb" stroke-width="12"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="url(#gr${l[0]})" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-pct/100)}" transform="rotate(-90 60 60)" style="transition:stroke-dashoffset .6s"/><text x="60" y="68" text-anchor="middle" font-size="24" font-weight="800" fill="#1b1740">${pct}%</text></svg><figcaption><b style="font-size:1rem;-webkit-text-fill-color:#1b1740">${l}</b><span class="mut">${sub}</span></figcaption></figure>`};
const bar=pct=>`<div class="bar"><i style="width:${pct}%"></i></div>`;
const mods=(c,m)=>`<div class="mods">${[1,2,3,4].map(i=>`<button class="${m>=i?'on':''}" aria-pressed="${m>=i}" aria-label="${c} module ${i}" data-act="mod" data-c="${c}" data-n="${i}">M${i}</button>`).join('')}<button class="ghost sm" style="width:auto;margin-left:auto" data-act="drop" data-c="${c}">Drop</button></div>`;
const acts=(c,s,m,miss)=>s==='unlocked'?`<button class="sm" style="margin-top:.5rem" data-act="enroll" data-c="${c}">Enroll</button>`:s==='enrolled'||s==='completed'?mods(c,m):s==='locked'?`<p class="mut" style="margin:.5rem 0 0">🔒 Needs ${miss.join(', ')} first</p>`:'';
const cc=(c,b)=>{const s=b.st[c.code],m=b.dec(c.code);return`<div class="card"><h3><a href="#" data-act="open" data-c="${c.code}" style="color:inherit;text-decoration:none">${c.code} · ${esc(c.title)}</a></h3><p class="mut" style="margin:.2rem 0">${c.credits} credits · ${c.difficulty}</p>${chip(s)}${c.tracks.map(t=>`<span class="chip tag">${t}</span>`).join('')}${acts(c.code,s,m.modules,m.missing)}</div>`};

function hero(p,b){const lvl=Math.floor(p.xp/100)+1,hr=new Date().getHours(),g=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';
 return`<header class="hero"><div><h1>${g}, ${esc(p.name)} 👋</h1><p>${esc(p.track)} · ${esc(p.branch)} · semester ${p.semester} · Level ${lvl} · 🔥 ${streak(p)}-day streak</p></div>
 <div class="row"><select data-f="cur" aria-label="Switch student">${Object.values(S.profiles).map(x=>`<option value="${x.id}" ${x.id===p.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="ghost sm" data-act="newp">+ New student</button><button class="ghost sm" data-act="del">Delete</button></div></header>
 <nav aria-label="Sections">${[['dash','🏠 Dashboard'],['road','🗺️ Roadmap'],['cat','🔎 Catalog'],['quiz','🧠 Quiz'],['prog','📈 Progress']].map(([k,l])=>`<button data-act="tab" data-c="${k}" aria-current="${V.tab===k}">${l}</button>`).join('')}</nav>`}

function dash(p,b){const lvl=Math.floor(p.xp/100)+1,rec=recommend(p,b).slice(0,4),done=GL.filter(k=>p.goals[k]).length;
 return`<div class="grid">
 <div class="card stat"><b>Lv ${lvl}</b><span class="mut">${p.xp} XP · ${100-p.xp%100} to next level</span>${bar(p.xp%100)}</div>
 <div class="card stat"><b>🔥 ${streak(p)}</b><span class="mut">day streak</span></div>
 <div class="card stat"><b>${b.completed}/${b.enrolled}</b><span class="mut">courses finished</span></div>
 <div class="card stat"><b>${b.hours}h</b><span class="mut">weekly study load</span></div></div>
 <div class="grid g2" style="margin-top:.9rem">
 <section class="card"><h2>🎯 Daily goals <span class="mut">${done}/3</span></h2>${bar(Math.round(done*100/3))}${GL.map(k=>`<div class="goal ${p.goals[k]?'done':''}"><span>${p.goals[k]?'✅':'⭕'}</span><span style="flex:1">${GOALS[k]}</span>${p.goals[k]?'':`<button class="sm" data-act="tab" data-c="${GTAB[k]}">Go</button>`}</div>`).join('')}</section>
 <section class="card"><h2>▶️ Continue learning</h2>${b.act.length?b.act.map(c=>`<div class="goal" style="display:block"><b>${c} · ${esc(BY[c].title)}</b>${bar(p.enroll[c]*25)}<button class="sm" style="margin-top:.4rem" data-act="mod" data-c="${c}" data-n="${p.enroll[c]+1}">Complete module ${p.enroll[c]+1}</button></div>`).join(''):`<p class="mut">Nothing in progress. Pick a recommended course below!</p>`}</section></div>
 <h2 style="margin:1.2rem 0 .6rem">✨ Recommended for you</h2>${rec.length?`<div class="grid">${rec.map(({c,why})=>`<div class="card"><h3><a href="#" data-act="open" data-c="${c.code}" style="color:inherit;text-decoration:none">${c.code} · ${esc(c.title)}</a></h3><p class="mut" style="margin:.2rem 0">${c.credits} credits · ${c.difficulty}</p>${why.slice(0,3).map(w=>`<span class="chip tag">${w}</span>`).join('')}<br><button class="sm" style="margin-top:.5rem" data-act="enroll" data-c="${c.code}">Enroll</button></div>`).join('')}</div>`:`<p class="mut">No unlocked courses left. Finish your current courses to unlock more.</p>`}`}

function road(p,b){return`${b.waived.length?`<p class="mut">Waived for your background: ${b.waived.join(', ')}</p>`:''}<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${b.sems.map((s,i)=>`<details class="card sem" open><summary>Semester ${s.semester} <span class="mut">· ${s.credits} credits</span></summary>${s.courses.map(c=>`<div style="padding:.6rem 0;border-top:1px solid var(--ln);margin-top:.5rem"><a href="#" data-act="open" data-c="${c.code}" style="color:inherit;font-weight:700;text-decoration:none">${c.code} · ${esc(c.title)}</a> ${chip(c.status)}<div class="mut">${c.credits} cr · ${c.difficulty}</div>${acts(c.code,c.status,c.modules,c.missing)}</div>`).join('')}</details>`).join('')}</div>`}

function clist(p,b){const t=V.q.trim().toLowerCase();
 const l=COURSES.filter(c=>(!t||c.code.toLowerCase().includes(t)||c.title.toLowerCase().includes(t)||c.tags.some(x=>x.includes(t)))&&(!V.cr||c.credits===+V.cr)&&(!V.diff||c.difficulty===V.diff)&&(!V.trk||(V.trk==='Core'?c.core:c.tracks.includes(V.trk)))&&(!V.st||b.st[c.code]===V.st));
 if(V.sort==='az')l.sort((x,y)=>x.title.localeCompare(y.title));else if(V.sort==='cr')l.sort((x,y)=>y.credits-x.credits||x.code.localeCompare(y.code));
 else{const r=Object.fromEntries(recommend(p,b).map((x,i)=>[x.c.code,i]));l.sort((x,y)=>(r[x.code]??99)-(r[y.code]??99))}
 return`<p class="mut" aria-live="polite">${l.length} of ${COURSES.length} courses</p>${l.length?`<div class="grid">${l.map(c=>cc(c,b)).join('')}</div>`:'<p>No course matches. Clear a filter or try another word.</p>'}`}
const sel=(k,o,l)=>`<select data-f="${k}" aria-label="${l}" style="width:auto;flex:1;min-width:130px"><option value="">${l}</option>${o.map(([v,t])=>`<option value="${v}" ${V[k]===String(v)?'selected':''}>${t}</option>`).join('')}</select>`;
function cat(p,b){return`<div class="row"><input data-f="q" value="${esc(V.q)}" placeholder="Search by code, title or skill (e.g. react, sql)" aria-label="Search courses" style="flex:3;min-width:200px">
 ${sel('diff',['Beginner','Intermediate','Advanced'].map(x=>[x,x]),'Any difficulty')}${sel('cr',[2,3,4].map(x=>[x,x+' credits']),'Any credits')}${sel('trk',TRACKS.concat('Core').map(x=>[x,x]),'Any track')}${sel('st',Object.entries(NAMES),'Any status')}
 <select data-f="sort" aria-label="Sort" style="width:auto;flex:1;min-width:130px">${[['rec','Best match'],['az','A to Z'],['cr','Most credits']].map(([v,t])=>`<option value="${v}" ${V.sort===v?'selected':''}>${t}</option>`).join('')}</select>
 <button class="ghost sm" data-act="clear">Clear</button></div><div id="clist" style="margin-top:.8rem">${clist(p,b)}</div>`}
A.clear=()=>Object.assign(V,{q:'',diff:'',cr:'',trk:'',st:'',sort:'rec'});

function quiz(p,b){const z=V.qz,hist=p.quizzes.length?`<section class="card" style="margin-top:.9rem"><h3>Recent results</h3>${p.quizzes.map(q=>`<div class="goal"><span style="flex:1">${q.code?q.code+' · '+esc(BY[q.code].title):'Mixed challenge'}</span><b>${q.score}/${q.total}</b></div>`).join('')}</section>`:'';
 if(!z)return`<section class="card"><h2>🧠 Quiz arena</h2><p class="mut">Questions are generated from the course catalog. Each correct answer earns 5 XP.</p><div class="row"><select id="qsel" style="max-width:360px" aria-label="Quiz course">${COURSES.map(c=>`<option value="${c.code}" ${c.code===b.act[0]?'selected':''}>${c.code} · ${esc(c.title)}</option>`).join('')}</select><button data-act="qstart" data-c="sel">Start course quiz</button><button class="ghost" data-act="qstart" data-c="">Mixed challenge</button></div></section>${hist}`;
 if(z.done){const pc=Math.round(100*z.score/z.qs.length);return`<section class="card stat pop"><h2>${pc>=80?'🏆 Brilliant!':pc>=60?'👏 Nice work!':'💪 Keep going!'}</h2><b>${z.score}/${z.qs.length}</b><p class="mut">+${z.score*5} XP earned</p><div class="row" style="justify-content:center"><button data-act="qstart" data-c="${z.code}">Try again</button><button class="ghost" data-act="qexit">Back</button></div></section>`}
 const q=z.qs[z.i];return`<section class="card"><p class="mut">Question ${z.i+1} of ${z.qs.length} · score ${z.score}</p>${bar(100*z.i/z.qs.length)}<h2 style="margin:.8rem 0">${esc(q.q)}</h2>${q.opts.map((o,i)=>`<button class="opt ${z.pick===null?'':i===q.a?'ok':i===z.pick?'bad':''}" ${z.pick===null?'':'disabled'} data-act="qans" data-c="${i}">${esc(o)}</button>`).join('')}<div class="row" style="margin-top:.6rem"><button ${z.pick===null?'disabled':''} data-act="qnext">${z.i+1===z.qs.length?'Finish':'Next'}</button><button class="ghost" data-act="qexit">Quit</button></div></section>`}

function prog(p,b){const peers=Object.values(S.profiles).filter(x=>x.id!==p.id&&x.track===p.track).map(x=>({x,sh:Object.keys(x.enroll).filter(c=>c in p.enroll)})).sort((u,v)=>v.sh.length-u.sh.length).slice(0,5);
 const bd=[['🌱','First Step',b.enrolled>0],['📘','Module Master',Object.values(p.enroll).reduce((a,x)=>a+x,0)>=4],['🏆','Course Finisher',b.completed>0],['🧠','Quiz Whiz',p.quizzes.some(q=>q.score/q.total>=.8)],['🔥','3-day Streak',streak(p)>=3],['⭐','Level 3',p.xp>=200]];
 return`<div class="grid">${ring(b.mPct,'Milestones',`${b.enrolled} enrolled, ${b.completed} finished`)}${ring(b.crPct,'Credits',`${b.doneCr} of ${b.planCr} planned`)}</div>
 <div class="grid g2" style="margin-top:.9rem"><section class="card"><h3>Enrolled courses</h3>${b.enrolled?Object.keys(p.enroll).map(c=>`<div style="margin:.5rem 0"><b>${c}</b> <span class="mut">${esc(BY[c].title)} · ${p.enroll[c]}/${MODS} modules</span>${bar(p.enroll[c]*25)}</div>`).join(''):'<p class="mut">Enroll in a course to track it here.</p>'}<p class="mut">${b.enrolled?`About ${b.hours} hours a week for active courses.`:''}</p></section>
 <section class="card"><h3>🏅 Badges</h3><div>${bd.map(([i,n,ok])=>`<span class="chip ${ok?'completed':'locked'}" style="font-size:.9rem;padding:.3rem .8rem">${i} ${n}</span>`).join('')}</div><h3 style="margin-top:1rem">👥 Study group matches</h3>${peers.length?peers.map(({x,sh})=>`<p style="margin:.3rem 0">${esc(x.name)}, ${esc(x.branch)} sem ${x.semester}: ${sh.length?'shares '+sh.join(', '):'same track, no shared courses yet'}</p>`).join(''):`<p class="mut">No one else on the ${esc(p.track)} track yet. Add a student or load demo data.</p>`}</section></div>
 <button style="margin-top:1rem" data-act="print">🖨️ Print advisor sign-off sheet</button>`}

function intake(){const has=Object.keys(S.profiles).length,L=[['none','Never coded','Start from the basics'],['beginner','Beginner','Some tutorials or school projects'],['intermediate','Intermediate','Comfortable with one language'],['advanced','Advanced','Built real projects']];
 return`<main class="wrap" style="max-width:640px"><header class="hero"><div><h1>🌱 SkillSprout · LearnLoop</h1><p>Tell us where you are and where you want to go. Nothing unlocks before its prerequisites.</p></div></header>
 <form id="intake" class="card" style="margin-top:1rem"><label>Your name<input name="name" required maxlength="60" placeholder="Asha Reddy"></label><div class="grid" style="margin:.8rem 0"><label>Branch<select name="branch">${BRANCHES.map(x=>`<option>${x}</option>`).join('')}</select></label><label>Current semester<select name="semester">${[1,2,3,4,5,6,7,8].map(x=>`<option>${x}</option>`).join('')}</select></label></div>
 <fieldset style="border:0;padding:0"><legend>Coding experience</legend><div class="grid">${L.map(([v,t,d],i)=>`<label class="card" style="cursor:pointer"><input type="radio" name="coding" value="${v}" ${i?'':'checked'} style="width:auto"> <b>${t}</b><br><span class="mut">${d}</span></label>`).join('')}</div></fieldset>
 <label style="display:block;margin:.8rem 0">Career track<select name="track">${TRACKS.map(x=>`<option>${x}</option>`).join('')}</select></label>
 <div class="row"><button>Build my roadmap</button><button type="button" class="ghost" data-act="demo">Load demo data</button>${has?'<button type="button" class="ghost" data-act="cancel">Cancel</button>':''}</div></form></main>`}

/* ---------- render + events ---------- */
const VIEWS={dash,road,cat,quiz,prog};
function render(){const app=$('#app'),p=S.cur&&S.profiles[S.cur];let sh=$('#sheet');
 if(!p||V.intake){app.innerHTML=intake();$('#modal').hidden=true;sh&&sh.remove();return}
 fresh(p);const b=build(p);app.innerHTML=`<div class="wrap">${hero(p,b)}${VIEWS[V.tab](p,b)}</div>`;
 const m=V.modal&&BY[V.modal];$('#modal').hidden=!m;
 if(m){const c=b.dec(m.code);$('#modal').innerHTML=`<div role="dialog" aria-modal="true" aria-label="${esc(m.title)}"><h2>${m.code} · ${esc(m.title)}</h2><p class="mut">${m.credits} credits · ${m.difficulty}</p>${chip(c.status)}${m.tags.map(t=>`<span class="chip tag">#${t}</span>`).join('')}
  <h3 style="margin-top:1rem">Prerequisites</h3>${m.prereqs.length?m.prereqs.map(x=>`<div class="goal"><span style="flex:1">${x} · ${esc(BY[x].title)}</span>${chip(b.st[x])}</div>`).join(''):'<p class="mut">None. You can start right away.</p>'}
  <h3>Unlocks</h3><p class="mut">${(UNL[m.code]||[]).map(x=>x+' '+esc(BY[x].title)).join(', ')||'No further courses depend on this one.'}</p>${acts(m.code,c.status,c.modules,c.missing)}
  <div class="row" style="margin-top:1rem"><button class="ghost" data-act="qstart" data-c="${m.code}">🧠 Quiz me</button><button class="ghost" data-act="close">Close</button></div></div>`}
 if(!sh){sh=document.createElement('section');sh.id='sheet';sh.className='sheet';document.body.append(sh)}
 sh.innerHTML=`<h1>Academic roadmap: advisor sign-off</h1><p>${esc(p.name)}, ${esc(p.branch)}, track ${esc(p.track)}, starting semester ${p.semester}</p>${b.sems.map(s=>`<h3>Semester ${s.semester} (${s.credits} credits)</h3><ul>${s.courses.map(c=>`<li>${c.code} ${esc(c.title)}, ${c.credits} cr (${NAMES[c.status]})</li>`).join('')}</ul>`).join('')}<p style="margin-top:4rem;border-top:1px solid #000;width:18rem">Advisor signature and date</p>`}
const go=fn=>{try{fn()}catch(e){console.error(e);toast('Something went wrong: '+e.message,'err')}save();render()};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||el.disabled)return;e.preventDefault();const{act,c,n}=el.dataset;if(act==='close'&&e.target!==el)return;go(()=>A[act]?.(c,n))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&V.modal)go(A.close)});
document.addEventListener('change',e=>{const k=e.target.dataset.f;if(!k||k==='q')return;go(()=>{if(k==='cur'){S.cur=e.target.value;V.qz=null}else V[k]=e.target.value})});
let tm;document.addEventListener('input',e=>{if(e.target.dataset.f!=='q')return;V.q=e.target.value;clearTimeout(tm);tm=setTimeout(()=>{const p=me();$('#clist').innerHTML=clist(p,build(p))},180)});
document.addEventListener('submit',e=>{if(e.target.id!=='intake')return;e.preventDefault();go(()=>{const f=Object.fromEntries(new FormData(e.target)),sem=+f.semester,name=(f.name||'').trim();
 if(!name||name.length>60||!BRANCHES.includes(f.branch)||!TRACKS.includes(f.track)||!(f.coding in LV)||!(sem>=1&&sem<=8))throw Error('Please complete every field in the intake form.');
 S.cur=mk({name,branch:f.branch,semester:sem,coding:f.coding,track:f.track}).id;V.intake=false;V.tab='dash';toast('Roadmap ready, welcome '+name+'!')})});
render();
})();
