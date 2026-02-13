// PLAYHAUZ Check‑In PRO (static / localStorage)
const KEY_CFG="playhauz_cfg_pro_v1", KEY_SESS="playhauz_sessions_pro_v1", KEY_HIST="playhauz_history_pro_v1", KEY_BOOK="playhauz_bookings_pro_v1", KEY_SEQ="playhauz_seq_pro_v1";
const DEFAULT_CFG={counterName:"Counter 1",businessHours:{start:"10:00",end:"22:00"},overtimePricePer10Min:99,
rooms:[{id:"vr1",name:"VR Room 1",capacity:1},{id:"vr2",name:"VR Room 2",capacity:1},{id:"race1",name:"Racing Seat 1",capacity:1},{id:"race2",name:"Racing Seat 2",capacity:1},{id:"cinema",name:"Private Cinema",capacity:1},{id:"cloud",name:"Cloud Walk",capacity:2},{id:"selfie",name:"Selfie Point",capacity:3},{id:"hall",name:"Event Hall",capacity:1}],
packages:[{id:"vr-30",name:"VR (30 min)",mins:30,price:499},{id:"vr-60",name:"VR (60 min)",mins:60,price:899},{id:"race-30",name:"Racing (30 min)",mins:30,price:599},{id:"pc-60",name:"Multiplayer (60 min)",mins:60,price:699},{id:"cinema-60",name:"Private Cinema (60 min)",mins:60,price:2999},{id:"cloud",name:"Cloud Walk (Entry)",mins:10,price:299},{id:"selfie",name:"Selfie Point (Entry)",mins:10,price:199}]};
const nowMs=()=>Date.now();
const money=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const esc=s=>String(s||"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const loadJSON=(k,f)=>{const r=localStorage.getItem(k);if(!r)return structuredClone(f);try{return JSON.parse(r)}catch{return structuredClone(f)}};
const saveJSON=(k,o)=>localStorage.setItem(k,JSON.stringify(o));
let cfg=loadJSON(KEY_CFG,DEFAULT_CFG), sessions=loadJSON(KEY_SESS,[]), history=loadJSON(KEY_HIST,[]), bookings=loadJSON(KEY_BOOK,[]);
const saveAll=()=>{saveJSON(KEY_CFG,cfg);saveJSON(KEY_SESS,sessions);saveJSON(KEY_HIST,history);saveJSON(KEY_BOOK,bookings);};
const roomName=id=>(cfg.rooms.find(r=>r.id===id)?.name)||id;
const roomCap=id=>(cfg.rooms.find(r=>r.id===id)?.capacity)||1;
const pkgById=id=>cfg.packages.find(p=>p.id===id);
const pkgName=id=>(cfg.packages.find(p=>p.id===id)?.name)||id;
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const todayStr=()=>ymd(new Date());
const parseTimeToMinutes=hhmm=>{const [h,m]=(hhmm||"00:00").split(":").map(x=>Number(x||0));return h*60+m;};
const minutesToHHMM=mins=>`${String(Math.floor(mins/60)).padStart(2,"0")}:${String(mins%60).padStart(2,"0")}`;
const badgeState=(c,cap)=>c>=cap?"full":(c>=Math.max(1,Math.ceil(cap*0.7))?"busy":"free");
const timerClass=rem=>rem>=10*60*1000?"ok":(rem>=0?"warn":"bad");
const fmtMMSS=ms=>{const sign=ms<0?"-":"";const a=Math.abs(ms);const m=Math.floor(a/60000);const s=Math.floor((a%60000)/1000);return `${sign}${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;};
const cryptoRand=()=> (crypto&&crypto.getRandomValues)?Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b=>b.toString(16).padStart(2,"0")).join(""):String(Math.random()).slice(2);
const nextToken=()=>{const n=Number(localStorage.getItem(KEY_SEQ)||"1");localStorage.setItem(KEY_SEQ,String(n+1));return String(n).padStart(4,"0");};
function setClock(){const d=new Date();document.getElementById("clockPill").textContent=`${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;}
setInterval(setClock,10000); setClock();
document.getElementById("counterPill").textContent=cfg.counterName||"Counter 1";
(function sparks(){const w=document.getElementById("sparks");for(let i=0;i<14;i++){const s=document.createElement("div");s.className="spark";s.style.top=(Math.random()*100)+"%";s.style.setProperty("--r",((Math.random()*40)-20)+"deg");s.style.setProperty("--d",(6+Math.random()*8).toFixed(2)+"s");s.style.animationDelay=(Math.random()*6).toFixed(2)+"s";w.appendChild(s);}})();

const VIEW_META={dashboard:{title:"Dashboard",sub:"Today summary + live capacity."},active:{title:"Active Sessions",sub:"All running sessions with timers."},calendar:{title:"Calendar",sub:"Pick a date and see capacity by slots."},bookings:{title:"Bookings",sub:"Manage bookings (edit/cancel/start)."},history:{title:"History",sub:"Completed checkouts."},display:{title:"Display Mode",sub:"Big screen room status."}};
function setView(name){
  document.querySelectorAll(".nav__item").forEach(b=>b.classList.remove("nav__item--on"));
  document.querySelector(`.nav__item[data-view="${name}"]`)?.classList.add("nav__item--on");
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("view--on"));
  document.getElementById(`view-${name}`)?.classList.add("view--on");
  document.getElementById("viewTitle").textContent=VIEW_META[name]?.title||name;
  document.getElementById("viewSub").textContent=VIEW_META[name]?.sub||"";
  renderAll();
}
document.getElementById("nav").addEventListener("click",e=>{const b=e.target.closest("button[data-view]");if(b)setView(b.dataset.view);});

const modal=document.getElementById("modal"), mTitle=document.getElementById("modalTitle"), mBody=document.getElementById("modalBody"), mFoot=document.getElementById("modalFoot");
const openModal=(t,b,f)=>{mTitle.textContent=t;mBody.innerHTML=b;mFoot.innerHTML=f||"";modal.setAttribute("aria-hidden","false");};
const closeModal=()=>modal.setAttribute("aria-hidden","true");
document.getElementById("modalClose").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target.dataset.close)closeModal();});

const roomOccNow=()=>{const occ=new Map(cfg.rooms.map(r=>[r.id,0]));sessions.forEach(s=>{if(s.status==="active")occ.set(s.roomId,(occ.get(s.roomId)||0)+1);});return occ;};
const bookingsForDay=ds=>bookings.filter(b=>b.date===ds && b.status!=="cancelled");
const isToday=ds=>ds===todayStr();
const activeOverlaps=(ds,st,en,roomId)=>{if(!isToday(ds))return 0;let c=0;sessions.forEach(s=>{if(s.status!=="active"||s.roomId!==roomId)return;const dur=(pkgById(s.packageId)?.mins||0);const d=new Date(s.startAt);const smin=d.getHours()*60+d.getMinutes();const emin=smin+dur;if(!(emin<=st||smin>=en))c++;});return c;};
const bookingOverlaps=(ds,st,en,roomId)=>{let c=0;bookingsForDay(ds).forEach(b=>{if(b.roomId!==roomId)return;const smin=parseTimeToMinutes(b.time);const dur=(pkgById(b.packageId)?.mins||0);const emin=smin+dur;if(!(emin<=st||smin>=en))c++;});return c;};

function renderKpis(){
  const roomsTotal=cfg.rooms.length;
  const act=sessions.filter(s=>s.status==="active").length;
  const t=todayStr();
  const tBookings=bookingsForDay(t).filter(b=>b.status==="booked"||b.status==="arrived").length;
  const rev=history.filter(h=>ymd(new Date(h.checkoutAt||0))===t).reduce((s,h)=>s+Number(h.total||0),0);
  const cap=cfg.rooms.reduce((s,r)=>s+(r.capacity||1),0);
  const occ=Array.from(roomOccNow().values()).reduce((s,n)=>s+n,0);
  document.getElementById("kpis").innerHTML=`
    <div class="kpi"><div class="kpi__label">Rooms</div><div class="kpi__val">${roomsTotal}</div><div class="kpi__sub">Total capacity ${cap}</div></div>
    <div class="kpi"><div class="kpi__label">Active sessions</div><div class="kpi__val">${act}</div><div class="kpi__sub">Occupied now ${occ}/${cap}</div></div>
    <div class="kpi"><div class="kpi__label">Today bookings</div><div class="kpi__val">${tBookings}</div><div class="kpi__sub">${t}</div></div>
    <div class="kpi"><div class="kpi__label">Today revenue</div><div class="kpi__val">${money(rev)}</div><div class="kpi__sub">From checkouts</div></div>`;
}
function renderRooms(){
  const occ=roomOccNow();const el=document.getElementById("rooms");el.innerHTML="";
  cfg.rooms.forEach(r=>{const c=occ.get(r.id)||0;const cap=r.capacity||1;const st=badgeState(c,cap);const pct=Math.min(100,Math.round((c/cap)*100));
    const d=document.createElement("div");d.className="room";d.innerHTML=`<div><div class="room__name">${esc(r.name)}</div><div class="room__meta">${c}/${cap} running now</div></div>
      <div class="room__right"><div class="badge badge--${st}">${st.toUpperCase()}</div><div class="bar"><i style="width:${pct}%"></i></div></div>`;
    el.appendChild(d);
  });
}
const matches=(s,q)=>!q||(`${s.token} ${s.name||""} ${s.phone||""} ${roomName(s.roomId)} ${pkgName(s.packageId)}`.toLowerCase().includes(q.toLowerCase()));
const sessionRemaining=s=>{const dur=(pkgById(s.packageId)?.mins||0)*60*1000;const end=(s.startAt||nowMs())+dur+(s.pausedMs||0);return end-nowMs();};
function renderBoardInto(id,q){
  const el=document.getElementById(id);el.innerHTML="";const list=sessions.filter(s=>s.status==="active"||s.status==="paused").filter(s=>matches(s,q)).sort((a,b)=>(a.startAt||0)-(b.startAt||0));
  if(!list.length){el.innerHTML=`<div class="session"><div class="session__top"><div><div class="session__name">No active sessions</div><div class="session__sub">Use “New Check‑In”.</div></div></div></div>`;return;}
  list.forEach(s=>{const rem=sessionRemaining(s);const cls=timerClass(rem);const started=new Date(s.startAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
    const d=document.createElement("div");d.className="session";d.innerHTML=`<div class="session__top">
      <div><div class="session__name">${esc(s.name||"Walk‑in")} <span class="tag">#${esc(s.token)}</span></div>
      <div class="session__sub">${esc(roomName(s.roomId))} • ${esc(pkgName(s.packageId))} • Start ${started}${s.phone?(" • "+esc(s.phone)):""}</div></div>
      <div class="session__right"><div class="tag">${s.status.toUpperCase()}</div><div class="timer ${cls}">${fmtMMSS(rem)}</div></div></div>
      <div class="session__actions">
        <button class="btn btn--ghost" data-act="pause" data-id="${s.id}">⏸ Pause</button>
        <button class="btn btn--ghost" data-act="resume" data-id="${s.id}">▶ Resume</button>
        <button class="btn btn--ghost" data-act="edit" data-id="${s.id}">✏ Edit</button>
        <button class="btn btn--primary" data-act="checkout" data-id="${s.id}">✅ Checkout</button>
        <button class="btn btn--danger" data-act="cancel" data-id="${s.id}">🗑 Cancel</button>
      </div>`; el.appendChild(d);
  });}
function renderTodayBookings(){
  const el=document.getElementById("todayBookings");const t=todayStr();
  const list=bookingsForDay(t).filter(b=>b.status==="booked"||b.status==="arrived").sort((a,b)=>(a.time||"").localeCompare(b.time||""));
  if(!list.length){el.innerHTML=`<div class="row"><div><div class="row__title">No bookings today</div><div class="row__sub">${t}</div></div></div>`;return;}
  el.innerHTML=""; list.slice(0,10).forEach(b=>{const d=document.createElement("div");d.className="row";d.innerHTML=`<div>
    <div class="row__title">${esc(b.time)} • ${esc(b.name||"Customer")} <span class="tag">${esc(b.status)}</span></div>
    <div class="row__sub">${esc(roomName(b.roomId))} • ${esc(pkgName(b.packageId))}${b.phone?(" • "+esc(b.phone)):""}</div></div>
    <div class="row__right"><button class="btn btn--ghost" data-bact="start" data-id="${b.id}">▶ Start</button><button class="btn btn--ghost" data-bact="edit" data-id="${b.id}">✏ Edit</button></div>`;el.appendChild(d);});
}
function renderCalendar(){
  const dayStr=document.getElementById("calDate").value||todayStr();
  const step=Number(document.getElementById("calStep").value||30);
  const startM=parseTimeToMinutes(cfg.businessHours.start||"10:00"), endM=parseTimeToMinutes(cfg.businessHours.end||"22:00");
  const times=[]; for(let m=startM;m<endM;m+=step)times.push(m);
  const table=document.createElement("table");table.className="table";
  const thead=document.createElement("thead");const hr=document.createElement("tr");
  hr.innerHTML=`<th>Room</th>`+times.map(m=>`<th>${minutesToHHMM(m)}</th>`).join("");thead.appendChild(hr);table.appendChild(thead);
  const tbody=document.createElement("tbody");
  cfg.rooms.forEach(r=>{const tr=document.createElement("tr");
    let html=`<td><div style="font-weight:950">${esc(r.name)}</div><div class="small">cap ${r.capacity||1}</div></td>`;
    times.forEach(m=>{const st=m,en=m+step;const count=bookingOverlaps(dayStr,st,en,r.id)+activeOverlaps(dayStr,st,en,r.id);const cap=r.capacity||1;const state=badgeState(count,cap);
      html+=`<td><div class="cell cell--${state}" data-room="${r.id}" data-date="${dayStr}" data-time="${minutesToHHMM(st)}"><span>${count}/${cap}</span><span class="small">${state}</span></div></td>`;
    }); tr.innerHTML=html; tbody.appendChild(tr);
  }); table.appendChild(tbody);
  const wrap=document.getElementById("caltable"); wrap.innerHTML=""; wrap.appendChild(table);
  wrap.querySelectorAll(".cell").forEach(c=>c.addEventListener("click",()=>bookingModal({date:c.dataset.date,time:c.dataset.time,roomId:c.dataset.room})));
}
function bookingMatches(b,q){if(!q)return true;return (`${b.date} ${b.time} ${b.name||""} ${b.phone||""} ${roomName(b.roomId)} ${pkgName(b.packageId)} ${b.status||""}`.toLowerCase().includes(q.toLowerCase()));}
function renderBookings(){
  const el=document.getElementById("bookingList");const q=document.getElementById("bq").value.trim();
  const list=[...bookings].filter(b=>b.status!=="cancelled").filter(b=>bookingMatches(b,q)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  if(!list.length){el.innerHTML=`<div class="row"><div><div class="row__title">No bookings</div><div class="row__sub">Create using “New Booking”.</div></div></div>`;return;}
  el.innerHTML=""; list.forEach(b=>{const d=document.createElement("div");d.className="row";d.innerHTML=`<div>
    <div class="row__title">${esc(b.date)} • ${esc(b.time)} • ${esc(b.name||"Customer")} <span class="tag">${esc(b.status||"booked")}</span></div>
    <div class="row__sub">${esc(roomName(b.roomId))} • ${esc(pkgName(b.packageId))}${b.phone?(" • "+esc(b.phone)):""}${b.people?(" • "+Number(b.people)+"p"):""}</div></div>
    <div class="row__right"><button class="btn btn--ghost" data-bact="start" data-id="${b.id}">▶ Start</button><button class="btn btn--ghost" data-bact="edit" data-id="${b.id}">✏ Edit</button><button class="btn btn--danger" data-bact="cancel" data-id="${b.id}">🗑 Cancel</button></div>`;el.appendChild(d);});
}
function renderHistory(){
  const el=document.getElementById("historyList");
  if(!history.length){el.innerHTML=`<div class="row"><div><div class="row__title">No history</div><div class="row__sub">Checkouts will appear here.</div></div></div>`;return;}
  const sorted=[...history].sort((a,b)=>(b.checkoutAt||0)-(a.checkoutAt||0)).slice(0,300);
  el.innerHTML=""; sorted.forEach(h=>{const dt=new Date(h.checkoutAt).toLocaleString("en-IN");const d=document.createElement("div");d.className="row";
    d.innerHTML=`<div><div class="row__title">${esc(h.name||"Walk‑in")} <span class="tag">#${esc(h.token||"")}</span></div>
      <div class="row__sub">${esc(roomName(h.roomId))} • ${esc(pkgName(h.packageId))} • ${dt} • ${Math.round(h.durationMin||0)} min • ${esc(h.payMode||"")}</div></div>
      <div class="row__right"><div class="tag">${money(h.total||0)}</div></div>`; el.appendChild(d);
  });
}
function nextBookingForRoomToday(roomId){
  const t=todayStr();const now=new Date();const nowMin=now.getHours()*60+now.getMinutes();
  const list=bookingsForDay(t).filter(b=>b.roomId===roomId).map(b=>({b,m:parseTimeToMinutes(b.time)})).filter(x=>x.m>=nowMin).sort((a,b)=>a.m-b.m);
  return list[0]?.b||null;
}
function renderDisplay(){
  const el=document.getElementById("displayBoard");const occ=roomOccNow(); el.innerHTML="";
  cfg.rooms.forEach(r=>{const c=occ.get(r.id)||0;const cap=r.capacity||1;const st=badgeState(c,cap);const next=nextBookingForRoomToday(r.id);
    const d=document.createElement("div");d.className="dcard";d.innerHTML=`<div class="dname">${esc(r.name)}</div>
      <div class="dstatus" style="color:${st==="free"?"var(--ok)":st==="busy"?"var(--mid)":"var(--bad)"}">${st.toUpperCase()}</div>
      <div class="dmeta">Now: ${c}/${cap}</div>
      <div class="dnext">${next?(`Next: <b>${esc(next.time)}</b> • ${esc(next.name||"Customer")}`):`<span class="small">No more bookings today</span>`}</div>`;
    el.appendChild(d);
  });
}

function renderAll(){
  document.getElementById("calDate").value=document.getElementById("calDate").value||todayStr();
  renderKpis(); renderRooms(); renderBoardInto("board",document.getElementById("q").value.trim()); renderBoardInto("board2",document.getElementById("q2").value.trim());
  renderTodayBookings(); renderCalendar(); renderBookings(); renderHistory(); renderDisplay();
}

document.getElementById("btnNew").addEventListener("click",()=>showNewModal());
document.getElementById("btnClearQ").addEventListener("click",()=>{document.getElementById("q").value="";renderAll();});
document.getElementById("btnClearQ2").addEventListener("click",()=>{document.getElementById("q2").value="";renderAll();});
document.getElementById("q").addEventListener("input",()=>renderAll());
document.getElementById("q2").addEventListener("input",()=>renderAll());
document.getElementById("btnToday").addEventListener("click",()=>{document.getElementById("calDate").value=todayStr();renderAll();});
document.getElementById("calDate").addEventListener("change",()=>renderAll());
document.getElementById("calStep").addEventListener("change",()=>renderAll());
document.getElementById("btnNewBooking").addEventListener("click",()=>bookingModal({}));
document.getElementById("btnNewBooking2").addEventListener("click",()=>bookingModal({}));
document.getElementById("bq").addEventListener("input",()=>renderAll());
document.getElementById("btnClearBQ").addEventListener("click",()=>{document.getElementById("bq").value="";renderAll();});
document.getElementById("btnClearHistory").addEventListener("click",()=>{if(confirm("Clear history on this device?")){history=[];saveAll();renderAll();}});
document.getElementById("btnFullscreen").addEventListener("click",async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen();}catch{}});
document.getElementById("btnExport").addEventListener("click",()=>exportCSV());
document.getElementById("btnSettings").addEventListener("click",()=>showSettings());

document.getElementById("todayBookings").addEventListener("click",e=>{const b=e.target.closest("button[data-bact]");if(!b)return;const id=b.dataset.id; if(b.dataset.bact==="start")startFromBooking(id); if(b.dataset.bact==="edit")editBooking(id);});
document.getElementById("bookingList").addEventListener("click",e=>{const b=e.target.closest("button[data-bact]");if(!b)return;const id=b.dataset.id; if(b.dataset.bact==="start")startFromBooking(id); if(b.dataset.bact==="edit")editBooking(id); if(b.dataset.bact==="cancel")cancelBooking(id);});
document.getElementById("board").addEventListener("click",e=>sessionAction(e));
document.getElementById("board2").addEventListener("click",e=>sessionAction(e));

function sessionAction(e){
  const b=e.target.closest("button[data-act]"); if(!b) return;
  const id=b.dataset.id, act=b.dataset.act; const s=sessions.find(x=>x.id===id); if(!s) return;
  if(act==="pause" && s.status==="active"){s.status="paused";s.pauseAt=nowMs();}
  if(act==="resume" && s.status==="paused"){const pausedFor=nowMs()-(s.pauseAt||nowMs());s.pausedMs=(s.pausedMs||0)+pausedFor;s.pauseAt=null;s.status="active";}
  if(act==="cancel"){if(confirm(`Cancel token #${s.token}?`))sessions=sessions.filter(x=>x.id!==id);}
  if(act==="edit") return editSession(id);
  if(act==="checkout") return checkout(id);
  saveAll(); renderAll();
}

function showNewModal(pref={}){
  const token=pref.token||nextToken();
  const roomOpts=cfg.rooms.map(r=>`<option value="${r.id}" ${pref.roomId===r.id?"selected":""}>${esc(r.name)} (cap ${r.capacity||1})</option>`).join("");
  const pkgOpts=cfg.packages.map(p=>`<option value="${p.id}" ${pref.packageId===p.id?"selected":""}>${esc(p.name)} • ${p.mins} min • ${money(p.price)}</option>`).join("");
  openModal("New Check‑In",`
    <div class="grid2">
      <div class="field"><label>Token</label><input id="nToken" value="${esc(token)}"/></div>
      <div class="field"><label>Phone</label><input id="nPhone" value="${esc(pref.phone||"")}" placeholder="98xxxxxx"/></div>
    </div>
    <div class="grid2">
      <div class="field"><label>Name</label><input id="nName" value="${esc(pref.name||"")}" placeholder="Customer name"/></div>
      <div class="field"><label>People</label><input id="nPeople" type="number" min="1" value="${Number(pref.people||1)}"/></div>
    </div>
    <div class="grid2">
      <div class="field"><label>Room</label><select id="nRoom">${roomOpts}</select></div>
      <div class="field"><label>Package</label><select id="nPkg">${pkgOpts}</select></div>
    </div>
    <div class="field"><label>Notes</label><textarea id="nNotes" rows="2">${esc(pref.notes||"")}</textarea></div>
  `,`<button class="btn btn--ghost" id="nCancel">Cancel</button><button class="btn btn--primary" id="nStart">Start</button>`);
  document.getElementById("nCancel").onclick=closeModal;
  document.getElementById("nStart").onclick=()=>{
    const roomId=document.getElementById("nRoom").value;
    const occ=roomOccNow().get(roomId)||0; const cap=roomCap(roomId);
    if(occ>=cap && !confirm(`Room looks FULL (${occ}/${cap}). Start anyway?`)) return;
    sessions.push({id:cryptoRand(),token:(document.getElementById("nToken").value.trim()||token),phone:document.getElementById("nPhone").value.trim(),name:document.getElementById("nName").value.trim(),
      people:Number(document.getElementById("nPeople").value||1),roomId,packageId:document.getElementById("nPkg").value,notes:document.getElementById("nNotes").value.trim(),status:"active",startAt:nowMs(),pausedMs:0,pauseAt:null});
    saveAll(); closeModal(); renderAll();
  };
}
function editSession(id){
  const s=sessions.find(x=>x.id===id); if(!s) return;
  const roomOpts=cfg.rooms.map(r=>`<option value="${r.id}" ${r.id===s.roomId?"selected":""}>${esc(r.name)} (cap ${r.capacity||1})</option>`).join("");
  const pkgOpts=cfg.packages.map(p=>`<option value="${p.id}" ${p.id===s.packageId?"selected":""}>${esc(p.name)} • ${p.mins} min • ${money(p.price)}</option>`).join("");
  openModal("Edit Session",`
    <div class="grid2">
      <div class="field"><label>Token</label><input id="eToken" value="${esc(s.token)}"/></div>
      <div class="field"><label>Phone</label><input id="ePhone" value="${esc(s.phone||"")}"/></div>
    </div>
    <div class="grid2">
      <div class="field"><label>Name</label><input id="eName" value="${esc(s.name||"")}"/></div>
      <div class="field"><label>People</label><input id="ePeople" type="number" min="1" value="${Number(s.people||1)}"/></div>
    </div>
    <div class="grid2">
      <div class="field"><label>Room</label><select id="eRoom">${roomOpts}</select></div>
      <div class="field"><label>Package</label><select id="ePkg">${pkgOpts}</select></div>
    </div>
  `,`<button class="btn btn--ghost" id="eClose">Close</button><button class="btn btn--primary" id="eSave">Save</button>`);
  document.getElementById("eClose").onclick=closeModal;
  document.getElementById("eSave").onclick=()=>{
    s.token=document.getElementById("eToken").value.trim()||s.token;
    s.phone=document.getElementById("ePhone").value.trim();
    s.name=document.getElementById("eName").value.trim();
    s.people=Number(document.getElementById("ePeople").value||1);
    s.roomId=document.getElementById("eRoom").value;
    s.packageId=document.getElementById("ePkg").value;
    saveAll(); closeModal(); renderAll();
  };
}
function checkout(id){
  const s=sessions.find(x=>x.id===id); if(!s) return;
  const p=pkgById(s.packageId); const baseMins=p?.mins||0; const basePrice=p?.price||0;
  const durationMin=(nowMs()-((s.startAt||nowMs())+(s.pausedMs||0)))/60000;
  const overtimeMin=Math.max(0,durationMin-baseMins); const blocks=Math.ceil(overtimeMin/10); const overtime=blocks*(cfg.overtimePricePer10Min||0);
  openModal("Checkout",`
    <div class="grid2"><div class="field"><label>Token</label><input id="cToken" value="${esc(s.token)}"/></div>
      <div class="field"><label>Payment</label><select id="cPay"><option>UPI</option><option>Card</option><option>Cash</option><option>Wallet</option></select></div></div>
    <div class="grid2"><div class="field"><label>Base</label><input id="cBase" type="number" value="${basePrice}"/></div>
      <div class="field"><label>Discount</label><input id="cDisc" type="number" value="0"/></div></div>
    <div class="grid2"><div class="field"><label>Duration (min)</label><input id="cDur" type="number" value="${Math.round(durationMin)}"/></div>
      <div class="field"><label>Overtime</label><input id="cOver" type="number" value="${overtime}"/></div></div>
    <div class="field"><label>Total</label><div class="timer ok" id="cTotal">${money(Math.max(0,basePrice+overtime))}</div></div>
  `,`<button class="btn btn--ghost" id="cCancel">Cancel</button><button class="btn btn--primary" id="cDone">Complete</button>`);
  const recalc=()=>{const base=Number(document.getElementById("cBase").value||0), disc=Number(document.getElementById("cDisc").value||0), over=Number(document.getElementById("cOver").value||0);
    document.getElementById("cTotal").textContent=money(Math.max(0,base+over-disc));};
  ["cBase","cDisc","cOver"].forEach(x=>document.getElementById(x).addEventListener("input",recalc));
  document.getElementById("cCancel").onclick=closeModal;
  document.getElementById("cDone").onclick=()=>{
    const base=Number(document.getElementById("cBase").value||0), disc=Number(document.getElementById("cDisc").value||0), over=Number(document.getElementById("cOver").value||0);
    const dur=Number(document.getElementById("cDur").value||Math.round(durationMin));
    const total=Math.max(0,base+over-disc); const pay=document.getElementById("cPay").value; const token=document.getElementById("cToken").value.trim()||s.token;
    history.push({...s,token,status:"completed",checkoutAt:nowMs(),durationMin:dur,base,discount:disc,overtime:over,total,payMode:pay});
    sessions=sessions.filter(x=>x.id!==id); saveAll(); closeModal(); renderAll();
  };
}
function bookingModal(pref){
  pref=pref||{}; const date=pref.date||todayStr(); const time=pref.time||cfg.businessHours.start||"10:00";
  const roomOpts=cfg.rooms.map(r=>`<option value="${r.id}" ${pref.roomId===r.id?"selected":""}>${esc(r.name)} (cap ${r.capacity||1})</option>`).join("");
  const pkgOpts=cfg.packages.map(p=>`<option value="${p.id}" ${pref.packageId===p.id?"selected":""}>${esc(p.name)} • ${p.mins} min • ${money(p.price)}</option>`).join("");
  openModal(pref.id?"Edit Booking":"New Booking",`
    <div class="grid2"><div class="field"><label>Date</label><input id="bDate" type="date" value="${esc(date)}"/></div>
      <div class="field"><label>Time</label><input id="bTime" type="time" value="${esc(time)}"/></div></div>
    <div class="grid2"><div class="field"><label>Room</label><select id="bRoom">${roomOpts}</select></div>
      <div class="field"><label>Package</label><select id="bPkg">${pkgOpts}</select></div></div>
    <div class="grid2"><div class="field"><label>Name</label><input id="bName" value="${esc(pref.name||"")}" placeholder="Customer name"/></div>
      <div class="field"><label>Phone</label><input id="bPhone" value="${esc(pref.phone||"")}" placeholder="98xxxxxx"/></div></div>
    <div class="grid2"><div class="field"><label>People</label><input id="bPeople" type="number" min="1" value="${Number(pref.people||1)}"/></div>
      <div class="field"><label>Status</label><select id="bStatus"><option value="booked">booked</option><option value="arrived">arrived</option><option value="cancelled">cancelled</option></select></div></div>
    <div class="field"><label>Notes</label><textarea id="bNotes" rows="2">${esc(pref.notes||"")}</textarea></div>
  `,`<button class="btn btn--ghost" id="bCancel">Cancel</button><button class="btn btn--primary" id="bSave">${pref.id?"Save":"Save Booking"}</button>`);
  document.getElementById("bStatus").value=pref.status||"booked";
  document.getElementById("bCancel").onclick=closeModal;
  document.getElementById("bSave").onclick=()=>{
    const b={id:pref.id||cryptoRand(),date:document.getElementById("bDate").value,time:document.getElementById("bTime").value,roomId:document.getElementById("bRoom").value,packageId:document.getElementById("bPkg").value,
      name:document.getElementById("bName").value.trim(),phone:document.getElementById("bPhone").value.trim(),people:Number(document.getElementById("bPeople").value||1),status:document.getElementById("bStatus").value,notes:document.getElementById("bNotes").value.trim()};
    const st=parseTimeToMinutes(b.time), dur=(pkgById(b.packageId)?.mins||0), en=st+dur;
    const count=bookingOverlaps(b.date,st,en,b.roomId)+activeOverlaps(b.date,st,en,b.roomId), cap=roomCap(b.roomId);
    if(count>=cap && b.status!=="cancelled" && !confirm(`That slot looks FULL (${count}/${cap}). Save anyway?`)) return;
    const idx=bookings.findIndex(x=>x.id===b.id); if(idx>=0) bookings[idx]=b; else bookings.push(b);
    saveAll(); closeModal(); renderAll();
  };
}
function editBooking(id){const b=bookings.find(x=>x.id===id); if(b) bookingModal(b);}
function cancelBooking(id){const b=bookings.find(x=>x.id===id); if(!b) return; if(confirm("Cancel this booking?")){b.status="cancelled";saveAll();renderAll();}}
function startFromBooking(id){const b=bookings.find(x=>x.id===id); if(!b) return; b.status="arrived"; saveAll(); setView("active"); showNewModal({name:b.name,phone:b.phone,people:b.people,roomId:b.roomId,packageId:b.packageId,notes:`From booking: ${b.date} ${b.time}${b.notes?(" • "+b.notes):""}`});}
function showSettings(){
  const roomRows=cfg.rooms.map(r=>`<div class="grid2" style="align-items:end"><div class="field"><label>Room name</label><input data-room-name="${r.id}" value="${esc(r.name)}"/></div><div class="field"><label>Capacity</label><input data-room-cap="${r.id}" type="number" min="1" value="${Number(r.capacity||1)}"/></div></div>`).join("");
  openModal("Settings",`
    <div class="grid2"><div class="field"><label>Counter name</label><input id="sCounter" value="${esc(cfg.counterName||"Counter 1")}"/></div>
      <div class="field"><label>Overtime (per 10 min)</label><input id="sOver" type="number" value="${Number(cfg.overtimePricePer10Min||0)}"/></div></div>
    <div class="grid2"><div class="field"><label>Business start</label><input id="sStart" value="${esc(cfg.businessHours.start||"10:00")}"/></div>
      <div class="field"><label>Business end</label><input id="sEnd" value="${esc(cfg.businessHours.end||"22:00")}"/></div></div>
    <div class="field"><label>Rooms</label>${roomRows}</div>
  `,`<button class="btn btn--ghost" id="sClose">Close</button><button class="btn btn--primary" id="sSave">Save</button>`);
  document.getElementById("sClose").onclick=closeModal;
  document.getElementById("sSave").onclick=()=>{
    cfg.counterName=document.getElementById("sCounter").value.trim()||"Counter 1";
    cfg.overtimePricePer10Min=Number(document.getElementById("sOver").value||0);
    cfg.businessHours={start:document.getElementById("sStart").value.trim()||"10:00",end:document.getElementById("sEnd").value.trim()||"22:00"};
    cfg.rooms.forEach(r=>{const n=document.querySelector(`input[data-room-name="${r.id}"]`);const c=document.querySelector(`input[data-room-cap="${r.id}"]`); if(n) r.name=n.value.trim()||r.name; if(c) r.capacity=Math.max(1,Number(c.value||r.capacity||1));});
    saveAll(); document.getElementById("counterPill").textContent=cfg.counterName; closeModal(); renderAll();
  };
}
function exportCSV(){
  const rows=[["type","token","name","phone","room","package","date","time","startAt","checkoutAt","durationMin","base","discount","overtime","total","payMode","status","notes"]];
  bookings.forEach(b=>rows.push(["booking","",b.name||"",b.phone||"",roomName(b.roomId),pkgName(b.packageId),b.date||"",b.time||"","","","","","","","",b.status||"",b.notes||""]));
  history.forEach(h=>rows.push(["history",h.token||"",h.name||"",h.phone||"",roomName(h.roomId),pkgName(h.packageId),"","",new Date(h.startAt||0).toISOString(),new Date(h.checkoutAt||0).toISOString(),String(h.durationMin||""),String(h.base||""),String(h.discount||""),String(h.overtime||""),String(h.total||""),h.payMode||"",h.status||"",h.notes||""]));
  const csv=rows.map(r=>r.map(cell=>{const s=String(cell??"");return (s.includes(",")||s.includes('"')||s.includes("\n"))?('"'+s.replaceAll('"','""')+'"'):s;}).join(",")).join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`playhauz_export_${new Date().toISOString().slice(0,10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
setInterval(()=>{renderBoardInto("board",document.getElementById("q").value.trim());renderBoardInto("board2",document.getElementById("q2").value.trim());renderRooms();renderDisplay(); if(document.getElementById("view-calendar").classList.contains("view--on")) renderCalendar();},1000);
document.getElementById("calDate").value=todayStr();
renderAll();
setView("dashboard");
