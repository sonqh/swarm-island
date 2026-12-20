/* SwarmIsland interactive prototype.
   Disposable design work with synthetic data only. Not production code.
   One deterministic reducer drives every direction, display and scenario. */
{
const {useReducer,useRef,useEffect,useLayoutEffect,useState,useCallback} = React;
const html = htm.bind(React.createElement);

/* ---------- Synthetic library ---------- */
const LIB = [
  {key:'report', provider:'claude', alias:'Prepare quarterly report', ws:'Q4 report', host:'desktop', dest:'conversation'},
  {key:'review', provider:'codex',  alias:'Review application changes', ws:'atlas-web', host:'desktop', dest:'conversation'},
  {key:'travel', provider:'claude', alias:'Research travel options', ws:'Personal', host:'desktop', dest:'app'},
  {key:'auth',   provider:'codex',  alias:'Fix authentication issue', ws:'billing-api', host:'terminal', dest:'tab'},
  {key:'notes',  provider:'claude', alias:'Summarize meeting notes', ws:'Personal', host:'desktop', dest:'app'},
  {key:'tests',  provider:'codex',  alias:'Run integration tests', ws:'billing-api · hotfix', host:'tmux', dest:'pane'},
  {key:'arch',   provider:'claude', alias:'Review architecture', ws:'atlas-web', host:'terminal', dest:'tab'},
  {key:'perf',   provider:'codex',  alias:'Check performance regression', ws:'atlas-web (perf)', host:'tmux', dest:'pane'},
  {key:'docs',   provider:'claude', alias:'Update API documentation', ws:'billing-api', host:'tmux', dest:'pane'},
  {key:'migr',   provider:'codex',  alias:'Plan database migration', ws:'billing-api · hotfix', host:'terminal', dest:'manual'},
  {key:'relnote',provider:'claude', alias:'Draft release notes', ws:'atlas-web', host:'desktop', dest:'conversation'},
  {key:'flaky',  provider:'codex',  alias:'Triage flaky tests', ws:'atlas-web', host:'tmux', dest:'pane'},
  {key:'setscr', provider:'claude', alias:'Refactor settings screen', ws:'atlas-web (perf)', host:'terminal', dest:'tab'},
  {key:'copy',   provider:'claude', alias:'Write onboarding copy', ws:'Q4 report', host:'desktop', dest:'app'},
  {key:'deps',   provider:'codex',  alias:'Audit dependencies', ws:'billing-api', host:'terminal', dest:'tab'},
  {key:'help',   provider:'claude', alias:'Translate help center', ws:'Personal', host:'desktop', dest:'app'},
  {key:'budget', provider:'claude', alias:'Prepare budget summary', ws:'Q4 report', host:'desktop', dest:'conversation'},
  {key:'mem',    provider:'codex',  alias:'Investigate memory spike', ws:'atlas-web (perf)', host:'tmux', dest:'pane'},
  {key:'flags',  provider:'codex',  alias:'Clean up feature flags', ws:'billing-api · hotfix', host:'terminal', dest:'tab'},
  {key:'fixt',   provider:'claude', alias:'Generate test fixtures', ws:'billing-api', host:'tmux', dest:'pane'},
];
const CHILD_ALIASES = ['Check test results','Search the codebase','Draft a summary','Verify the build'];
const PNAME = {claude:'Claude', codex:'Codex'};
const T0 = 13*60;
const fmt = m => Math.floor(m/60)+':'+String(m%60).padStart(2,'0');

/* ---------- Initial state ---------- */
const ENV0 = {dir:'D', appearance:'dark', display:'notch', locked:false, reduceMotion:false, reduceTransparency:false,
  largerText:false, hideNames:false, hideWs:false, privateMode:false, controls:true, dock:true,
  failFirst:false, concept:false, quiet:false, completion:'brief', fullscreen:'hide', shortcut:'⌥ Space',
  launch:true, menuEntry:true, tmux:true, termInt:true, reqNotify:true, failNotify:true, outcome:'success', placement:'builtin'};
function fresh(env){
  return {seq:0, clock:T0, sessions:[], providers:{claude:{on:true,lost:null}, codex:{on:true,lost:null}},
    ui:{surface:'collapsed', sel:null, frozen:null, details:null, notice:null, menu:false, filter:'all',
        arrival:0, arrivalKind:null, completion:0, hud:null, hudKey:0, announce:'', view:'home', direct:false, ctx:null, capture:0, sheet:null},
    focus:'Pages', prevFocus:null, windows:['Terminal','Pages'], target:null,
    onboarding:null, settings:null, log:[], sample:false, scenario:'q2', count:null, env:env||ENV0, life:lifeDefault()};
}
const nid = st => 's'+(++st.seq);
function mk(st,key,status,o){
  const d = LIB.find(l=>l.key===key);
  return Object.assign({id:nid(st), key, provider:d.provider, alias:d.alias, ws:d.ws, host:d.host, dest:d.dest,
    status, requests:[], possible:null, startedAt:st.clock, endedAt:null, lastAt:st.clock, parent:null,
    stale:false, ambiguous:false, destGone:false, sample:false}, o||{});
}
function req(st,kind,at){ return {rid:'r'+(++st.seq), kind, at:at!=null?at:st.clock}; }
function tick(st,n){ st.clock += (n||1); }
function log(st,msg){ st.log = [fmt(st.clock)+'  '+msg].concat(st.log).slice(0,40); }

/* ---------- Scenarios ---------- */
const SCENARIOS = [
  ['q1','1. First-time non-technical user'],
  ['q2','2. Quiet workday with one assistant'],
  ['q3','3. Two assistants working concurrently'],
  ['q4','4. Permission request while writing a document'],
  ['q5','5. Ten concurrent coding agents'],
  ['q6','6. Multiple pending questions'],
  ['q7','7. Agent failure'],
  ['q8','8. Session replacement'],
  ['q9','9. Ambiguous navigation'],
  ['q10','10. External monitor'],
  ['q11','11. Private presentation'],
  ['q12','12. Disconnected provider'],
];
function scenario(id, env){
  if(id && id[0]==='j') return journey(id, env);
  const e = Object.assign({}, env, {display:'notch', privateMode:false, hideNames:false, hideWs:false, locked:false});
  const st = fresh(e); st.scenario = id; st.clock = T0;
  const add = (key,status,o)=>{ const s = mk(st,key,status,o); st.sessions.push(s); tick(st,2); return s; };
  const ask = (s,kind)=>{ s.requests.push(req(st,kind)); tick(st,1); };
  switch(id){
    case 'q1': st.providers.claude.on=false; st.providers.codex.on=false; st.onboarding={step:'welcome'}; st.life.modules=modsFrom([]); st.life.perms.calendar='notDetermined'; st.life.perms.reminders='notDetermined'; break;
    case 'q2': add('report','running'); break;
    case 'q3': add('report','running'); add('review','running'); break;
    case 'q4': { const r=add('report','running'); add('travel','running'); tick(st,6); ask(r,'permission'); st.ui.arrival=1; st.ui.arrivalKind='c'; break; }
    case 'q5': {
      const keys=['auth','tests','arch','perf','docs','migr','flaky','setscr','deps','mem'];
      const ss = keys.map(k=>add(k,'running'));
      tick(st,4); ask(ss[1],'permission'); ask(ss[4],'input');
      ss[3].possible={at:st.clock}; tick(st,1);
      ss[6].status='failed'; ss[6].endedAt=st.clock; tick(st,1);
      ss[8].status='completed'; ss[8].endedAt=st.clock; tick(st,1);
      const c = mk(st,'arch','running',{parent:ss[2].id, alias:'Check test results'}); st.sessions.push(c); tick(st,1); ask(c,'permission');
      st.ui.arrival=1; st.ui.arrivalKind='c'; break; }
    case 'q6': {
      const a=add('auth','running'), b=add('review','running'), c=add('arch','running'), d=add('report','running');
      tick(st,3); ask(b,'input'); ask(a,'permission'); tick(st,2); ask(b,'permission');
      const ch = mk(st,'arch','running',{parent:c.id, alias:'Search the codebase'}); st.sessions.push(ch); tick(st,1); ask(ch,'input');
      d.possible={at:st.clock}; tick(st,1);
      st.ui.arrival=1; st.ui.arrivalKind='c'; break; }
    case 'q7': {
      const a=add('auth','running'); add('tests','running'); add('report','running'); add('arch','running');
      tick(st,5); a.status='failed'; a.endedAt=st.clock; tick(st,1);
      const t=st.sessions[1]; t.status='interrupted'; t.endedAt=st.clock; tick(st,1);
      const r=st.sessions[3]; r.status='unknown'; r.note='missing-start';
      st.ui.arrival=1; st.ui.arrivalKind='f'; break; }
    case 'q8': {
      const t=add('tests','running'); add('auth','running'); tick(st,4);
      t.status='ended'; t.stale=true; t.endedAt=st.clock;
      const n = mk(st,'tests','running',{alias:'New session in the same pane'}); n.key='tests'; st.sessions.push(n); tick(st,2);
      ask(n,'input'); st.ui.arrival=1; st.ui.arrivalKind='c'; break; }
    case 'q9': {
      const r=add('review','running',{ambiguous:true}); add('auth','running'); tick(st,3); ask(r,'permission');
      st.ui.arrival=1; st.ui.arrivalKind='c'; break; }
    case 'q10': {
      st.env.display='external';
      const a=add('report','running'), b=add('auth','running'); add('tests','running'); tick(st,3); ask(b,'permission'); a.possible={at:st.clock};
      st.ui.arrival=1; st.ui.arrivalKind='c'; break; }
    case 'q11': {
      st.env.privateMode=true; st.env.hideWs=true;
      const a=add('report','running'); add('notes','running'); tick(st,3); ask(a,'input'); st.ui.arrival=1; st.ui.arrivalKind='c'; break; }
    case 'q12': {
      const a=add('auth','running'), b=add('tests','running'); add('report','running'); tick(st,3); ask(b,'permission');
      st.providers.codex.on=false; st.providers.codex.lost=st.clock; tick(st,1);
      st.ui.arrival=1; st.ui.arrivalKind='x'; break; }
  }
  st.life.base = st.clock*60; st.life.realAt = Date.now();
  st.log=[]; log(st,'Scenario loaded: '+SCENARIOS.find(s=>s[0]===id)[1]);
  return st;
}
function byCount(n, env){
  const st = fresh(env); st.count=n; st.scenario=null; st.clock=T0;
  for(let i=0;i<n;i++){ const s=mk(st,LIB[i].key,'running'); st.sessions.push(s); tick(st,2); }
  tick(st,3);
  st.sessions.forEach((s,i)=>{
    if(n<3) return;
    if(i%7===1){ s.requests.push(req(st, i%2?'permission':'input')); tick(st,1); }
    else if(i%7===3){ s.possible={at:st.clock}; tick(st,1); }
    else if(i%9===5){ s.status='failed'; s.endedAt=st.clock; tick(st,1); }
    else if(i%6===4){ s.status='completed'; s.endedAt=st.clock; tick(st,1); }
  });
  if(n>=10){ const p=st.sessions[2]; const c=mk(st,p.key,'running',{parent:p.id, alias:'Verify the build'}); st.sessions.push(c); tick(st,1); }
  st.life.base = st.clock*60; st.life.realAt = Date.now();
  log(st, n+' active sessions loaded');
  return st;
}

/* ---------- Derived model ---------- */
function view(st){
  const env = st.env;
  return st.sessions.filter(s=>s.status!=='removed').map(s=>{
    const lost = !st.providers[s.provider].on && !s.sample;
    let kind; // c confirmed, p possible, u unknown, r running, f failed, i interrupted, d done, e ended
    if(s.status==='ended') kind='e';
    else if(s.requests.length && !lost) kind='c';
    else if(s.requests.length || s.possible) kind='p';
    else if(lost && s.status==='running') kind='u';
    else kind={running:'r',failed:'f',interrupted:'i',completed:'d',unknown:'u'}[s.status]||'u';
    const waitAt = s.requests.length ? Math.min(...s.requests.map(r=>r.at)) : (s.possible? s.possible.at : null);
    return Object.assign({}, s, {kind, lost, waitAt});
  });
}
const RANK_REPO = {c:0,p:1,u:2,r:3,f:4,i:4,e:4,d:5};
const RANK_FAIL = {c:0,p:1,f:2,i:2,e:2,u:3,r:4,d:5};
function sortRows(rows, env){
  const R = env.failFirst?RANK_FAIL:RANK_REPO;
  const key = r => [R[r.kind], r.waitAt!=null?r.waitAt:(r.endedAt!=null?-r.endedAt:r.startedAt), r.id];
  const cmp = (a,b)=>{ const x=key(a),y=key(b); for(let i=0;i<3;i++){ if(x[i]<y[i])return -1; if(x[i]>y[i])return 1;} return 0; };
  const tops = rows.filter(r=>!r.parent || !rows.find(p=>p.id===r.parent));
  const kids = id => rows.filter(r=>r.parent===id).sort(cmp);
  const eff = t => [t].concat(kids(t.id)).sort(cmp)[0];
  // workspace groups ordered by their first row
  const groups = {};
  tops.forEach(t=>{ (groups[t.ws]=groups[t.ws]||[]).push(t); });
  const glist = Object.keys(groups).map(ws=>{
    const ts = groups[ws].sort((a,b)=>cmp(eff(a),eff(b)));
    const flat=[]; ts.forEach(t=>{ flat.push(t); kids(t.id).forEach(k=>flat.push(k)); });
    return {ws, rows:flat, first:eff(ts[0])};
  }).sort((a,b)=>cmp(a.first,b.first));
  return glist;
}
function counts(rows){
  const c = {sessC:0, reqC:0, sessP:0, run:0, fail:0, done:0, unk:0, lost:0};
  rows.forEach(r=>{
    if(r.kind==='c'){c.sessC++; c.reqC+=r.requests.length;}
    else if(r.kind==='p') c.sessP++;
    else if(r.kind==='r') c.run++;
    else if(r.kind==='f'||r.kind==='i'||r.kind==='e') c.fail++;
    else if(r.kind==='d') c.done++;
    else if(r.kind==='u') c.unk++;
    if(r.lost) c.lost++;
  });
  c.attn = c.sessC + c.sessP;
  return c;
}
function nextWait(rows){
  const c = rows.filter(r=>r.kind==='c').sort((a,b)=>a.waitAt-b.waitAt||(a.id<b.id?-1:1));
  if(c.length) return c[0];
  const p = rows.filter(r=>r.kind==='p').sort((a,b)=>a.waitAt-b.waitAt||(a.id<b.id?-1:1));
  return p[0]||null;
}
function orderedFresh(st, rows){
  const live = rows.filter(r=>r.kind!=='d');
  const rec = rows.filter(r=>r.kind==='d').sort((a,b)=>b.endedAt-a.endedAt).slice(0,8);
  const groups = sortRows(live, st.env).map(g=>({ws:g.ws, rows:g.rows}));
  if(rec.length && st.env.completion!=='off') groups.push({ws:'Recent', recent:true, rows:rec});
  return groups;
}
function ordered(st){
  const rows = view(st);
  const fresh = orderedFresh(st, rows);
  const fr = st.ui.frozen;
  let groups = fresh, appended = [], drift = false;
  if(fr){
    const byId = id=>rows.find(r=>r.id===id);
    groups = fr.groups.map(g=>({ws:g.ws, recent:g.recent, rows:g.ids.map(byId).filter(Boolean)})).filter(g=>g.rows.length);
    const known = new Set([].concat(...fr.groups.map(g=>g.ids)));
    appended = rows.filter(r=>!known.has(r.id));
    if(appended.length) groups.push({ws:'New since you opened the list', isNew:true, rows:appended});
    const a = [].concat(...groups.map(g=>g.rows.map(r=>r.id))).join(), b = [].concat(...fresh.map(g=>g.rows.map(r=>r.id))).join();
    drift = a!==b;
  }
  const flat = [].concat(...groups.map(g=>g.rows));
  return {rows, groups, flat, appended:appended.map(r=>r.id), drift};
}
function title(r, env){ return env.privateMode||env.hideNames ? (r.parent?'Subagent':PNAME[r.provider]+' task') : r.alias; }
function wsLabel(r, env){ return env.privateMode||env.hideWs ? null : r.ws; }
function statusText(r){
  if(r.kind==='c'){ return r.requests.length>1 ? 'Needs an answer · '+r.requests.length+' requests' : 'Needs an answer'; }
  if(r.kind==='p') return r.lost ? 'May need you · connection lost' : 'May need you';
  if(r.kind==='u') return r.lost ? 'Last seen '+fmt(r.lastAt) : (r.note==='missing-start'?'Status unknown':'Waiting for an update');
  if(r.kind==='r') return 'Working';
  if(r.kind==='f') return 'Failed';
  if(r.kind==='i') return 'Interrupted';
  if(r.kind==='e') return 'Session ended';
  if(r.kind==='d') return 'Done';
  return '';
}
function action(r){
  if(r.lost || r.stale || r.dest==='manual' || r.destGone) return {label:'How to find it', type:'manual'};
  if(r.ambiguous) return {label:'Open '+(r.host==='desktop'?PNAME[r.provider]:'terminal'), type:r.dest};
  return {conversation:{label:'Open conversation',type:'conversation'}, app:{label:'Open '+PNAME[r.provider],type:'app'},
    tab:{label:'Open terminal',type:'tab'}, pane:{label:'Open terminal',type:'pane'}}[r.dest];
}
const DEST_TEXT = {conversation:'Exact conversation (verified link)', app:'App only, not the exact conversation', tab:'Exact terminal tab', pane:'Exact tmux pane', manual:'No verified destination'};
function instructions(r, env){
  const t = env.privateMode||env.hideNames ? 'the task' : '“'+r.alias+'”';
  const w = env.privateMode||env.hideWs ? 'its project' : '“'+r.ws+'”';
  if(r.host==='desktop') return ['Open '+PNAME[r.provider]+'.', 'In the sidebar, choose '+w+'.', 'Select '+t+'. Answer the request there.'];
  if(r.host==='tmux') return ['Switch to your terminal app.', 'Find the window for '+w+'.', 'Attach to the tmux session and pick the pane running '+PNAME[r.provider]+'.'];
  return ['Switch to your terminal app.', 'Find the tab for '+w+'.', 'Look for '+PNAME[r.provider]+' working on '+t+'.'];
}

/* ---------- Everyday model (synthetic data only) ---------- */
const DAY_LABEL = 'Thu 17 Dec', DAY_LONG = 'Thursday 17 December';
const MODULES = [
  ['media','Music and podcasts','music'],['shelf','File Shelf','tray'],['share','AirDrop and Share','share'],
  ['calendar','Meetings and calendar','cal'],['timer','Focus timer','timer'],['reminders','Notes and reminders','note'],
  ['ai','AI assistants','swarm'],['system','Battery and accessories','bolt'],['actions','Quick Actions','grid'],
  ['weather','Weather','sun'],['clock','World clock','globe'],['mirror','Camera mirror','cam']];
const PRESETS = {
  everyday:{label:'Everyday', on:['media','shelf','share','calendar','timer','system','actions','weather','clock','reminders','mirror'], quiet:false},
  focus:{label:'Focus', on:['timer','calendar','reminders'], quiet:true},
  developer:{label:'Developer', on:['ai','media','shelf','share','system','actions','calendar'], quiet:false},
  minimal:{label:'Minimal', on:['media','shelf','calendar'], quiet:false},
};
const INTERESTS = [
  ['media','Music and podcasts','music',['media'],'Shows what is playing and lets you pause or skip.','Now-playing details that your music app shares.','Only while something plays.'],
  ['files','Files and sharing','tray',['shelf','share'],'A shelf by the notch for files you are moving, plus AirDrop.','A reference to each file you drop. Files are never copied or uploaded.','Only when you drop a file.'],
  ['calendar','Meetings and calendar','cal',['calendar','mirror'],'Your next meeting with a Join button.','Calendar access. macOS asks the first time you open Calendar here.','When you open the view, and at meeting start and end times.'],
  ['timer','Focus and timers','timer',['timer'],'Pomodoro and quick timers by the notch.','Nothing.','Only while a timer runs.'],
  ['notes','Notes and reminders','note',['reminders','actions'],'Quick capture and today’s reminders.','Reminders access, asked when you first add one.','When you open the view.'],
  ['ai','AI assistants','swarm',['ai'],'Shows when Claude or Codex needs you, and opens the right place.','A connection you set up later, one app at a time.','Only when the assistant reports an event.'],
  ['system','System notifications','bolt',['system'],'Brief charging, battery and headphone updates.','Battery and Bluetooth status from macOS.','Only when the status changes.'],
];
const TRACKS = [
  {t:'Evening Walk', a:'June Park', p:'Music', d:228, art:['#b4492a','#ffd08a','sun'], seek:true, vol:true},
  {t:'Paper Lanterns', a:'June Park', p:'Music', d:201, art:['#7a2f4f','#ffb4a2','dots'], seek:true, vol:true},
  {t:'Harbor Lights', a:'Mai Lan Trio', p:'Music', d:214, art:['#1f4e5f','#f2b880','arc'], seek:true, vol:true},
  {t:'Episode 42: Calm Mornings', a:'Small Habits', p:'Podcasts', d:1860, art:['#5a3e1b','#ffd37a','ring'], seek:true, vol:true, pod:true},
  {t:'Lo-fi study stream', a:'Video in Safari', p:'Safari', d:0, art:['#202a44','#7aa7ff','grid'], seek:false, vol:false, live:true},
  {t:'Northbound', a:'Elm & Ash', p:'Apple Music', d:198, art:['#6b1d1d','#ffb4a2','arc'], seek:true, vol:true},
];
const DESK_FILES = [
  {id:'f1', kind:'screenshot', ext:'png', name:'Screenshot 10.21.png', size:'1.2 MB'},
  {id:'f2', kind:'file', ext:'xlsx', name:'Q4 Budget v3.xlsx', size:'284 KB'},
  {id:'f3', kind:'file', ext:'pdf', name:'Contract draft.pdf', size:'2.4 MB'},
  {id:'f4', kind:'folder', ext:'', name:'Brand assets', size:'18 items'},
  {id:'f5', kind:'image', ext:'jpg', name:'Team offsite.jpg', size:'3.8 MB'},
];
const CLIP0 = {id:'clip1', kind:'url', ext:'', name:'q4-dashboard.example.com', size:'Link'};
const RECIPIENTS = [{id:'r1',n:'Linh’s iPhone'},{id:'r2',n:'Minh’s MacBook Air'},{id:'r3',n:'Studio iPad'}];
const CITIES = {
  'Ho Chi Minh City':{off:7, now:[31,'Partly cloudy'], hl:[33,25], f:[['+1 h',32,'Sunny'],['+3 h',30,'Showers'],['+6 h',28,'Cloudy']]},
  'Amsterdam':{off:1, now:[7,'Light rain'], hl:[8,4], f:[['+1 h',7,'Rain'],['+3 h',6,'Cloudy'],['+6 h',5,'Clear']]},
  'London':{off:0, now:[9,'Overcast'], hl:[10,6], f:[['+1 h',9,'Cloudy'],['+3 h',8,'Drizzle'],['+6 h',7,'Cloudy']]},
  'New York':{off:-5, now:[2,'Clear'], hl:[4,-3], f:[['+1 h',1,'Clear'],['+3 h',0,'Clear'],['+6 h',-1,'Cloudy']]},
};
const FAVS = {finder:['Finder','folder'], notes:['Notes','note'], focus:['Focus 25 min','timer'], calendar:['Calendar','cal'], shortcut:['Shortcut: Start my day','bolt'], mail:['Mail','mail']};
function dayEvents(){ return [
  {id:'e1', t:'Morning planning', s:9*60, d:30, loc:'Desk'},
  {id:'e2', t:'Team catch-up', s:10*60+30, d:30, app:'Teams'},
  {id:'e3', t:'Lunch with Linh', s:12*60+30, d:60, loc:'Café downstairs'},
  {id:'e4', t:'Q4 budget review', s:14*60, d:45, app:'Teams', loc:'Room Saigon 3'},
  {id:'e4b', t:'Q4 budget review', s:14*60, d:45, app:'Teams', dupOf:'e4'},
  {id:'e5', t:'1:1 with Hana', s:14*60+30, d:30, app:'Zoom'},
  {id:'e6', t:'Client check-in', s:16*60+30, d:30, app:'Google Meet'},
]; }
function reminders0(){ return [
  {id:'m1', t:'Send invoice to Minh', due:'Yesterday', over:true, done:false},
  {id:'m2', t:'Book flight to Amsterdam', due:'Today', done:false},
  {id:'m3', t:'Review Q4 slides', due:'Today, 16:00', done:false},
  {id:'m4', t:'Renew passport', due:'Friday', done:false}]; }
function modsFrom(list){ const m={}; MODULES.forEach(([k])=>m[k]=list.includes(k)); return m; }
function lifeDefault(){ return {base:10*3600+25*60, realAt:Date.now(),
  modules:modsFrom(MODULES.map(m=>m[0])), compact:{media:true,timer:true,calendar:true,ai:true,shelf:true,system:true},
  preset:'custom', defaultView:'home', anim:'full', media:null, shelf:[], drag:null, share:null, events:dayEvents(),
  perms:{calendar:'granted', camera:'notDetermined', reminders:'granted'}, timer:null, hud:null, hudSeq:0, pinned:null,
  dismissed:[], captures:[], reminders:reminders0(), favorites:['finder','notes','focus','calendar','shortcut'],
  city:'Ho Chi Minh City', clocks:['Amsterdam','London','New York'], mirror:false, power:{level:64,charging:false,lpm:false},
  headphones:null, joined:null, removed:null, endedTimer:null, inserted:[], dialog:null, heroIdx:0, shelfSel:0, preview:null, clip:CLIP0, nextId:0, interests:[], filesPick:false}; }
const nowS = (st, real) => st.life.base + Math.max(0, (real||Date.now()) - st.life.realAt)/1000;
const hm = s => fmt(Math.floor(s/60)%1440);
const mmss = s => { s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
const relMin = dt => dt<=0 ? 'now' : 'in '+Math.ceil(dt/60)+' min';
function mediaPos(M, real){ const tr=TRACKS[M.idx]; if(tr.live) return 0; return Math.min(tr.d, M.pos + (M.playing ? ((real||Date.now())-M.at)/1000 : 0)); }
function nextMeetings(L, now){ return L.events.filter(e=>!e.dupOf && (e.s+e.d)*60 > now).sort((a,b)=>a.s-b.s||(a.id<b.id?-1:1)); }
function overlaps(L, e){ return L.events.filter(x=>x.id!==e.id && !x.dupOf && x.dupOf!==e.id && x.s < e.s+e.d && e.s < x.s+x.d); }
function dupCount(L, e){ return L.events.filter(x=>x.dupOf===e.id).length; }
const priv = st => st.env.privateMode;
function evTitle(st,e){ return priv(st) ? 'Meeting' : e.t; }
function fileName(st,it){ return priv(st) ? (it.kind==='folder'?'Folder':it.kind==='url'?'Link':it.kind==='text'?'Text snippet':(it.ext||'file').toUpperCase()+' file') : it.name; }

/* Deterministic priority. Lower rank wins. No inference. */
const COMPACT_GROUP = {media:'media', timer:'timer', timerdone:'timer', meeting:'calendar', inmeeting:'calendar', inprogress:'calendar', later:'calendar', ai:'ai', aifail:'ai', shelf:'shelf', hud:'system', drag:'drag'};
function activities(st, real){
  const L = st.life, M = L.modules, env = st.env, now = nowS(st, real), out = [];
  const add = (key, rank, kind, x)=>{ if(L.dismissed.includes(key)) return; out.push(Object.assign({key, rank, kind}, x||{})); };
  if(L.drag) add('drag', 2, 'drag');
  if(L.hud && L.hud.until > (real||Date.now()) && (M.system || L.hud.user)) add('hud:'+L.hud.id, L.hud.user?1.5:6, 'hud', {hud:L.hud});
  if(M.calendar && L.perms.calendar==='granted'){
    const nx = nextMeetings(L, now)[0];
    if(nx){ const dt = nx.s*60-now;
      if(L.joined===nx.id) add('meet:'+nx.id, 9.5, 'inmeeting', {ev:nx, dt});
      else if(dt<=300 && dt>-300) add('meet:'+nx.id, 3, 'meeting', {ev:nx, dt});
      else if(dt>300 && dt<=900) add('meet:'+nx.id, 8.5, 'meeting', {ev:nx, dt});
      else if(dt<=-300) add('meetp:'+nx.id, 10, 'inprogress', {ev:nx, dt});
      else add('later:'+nx.id, 11, 'later', {ev:nx, dt}); }
  }
  if(M.timer && L.timer){ const T=L.timer; const rem = T.paused!=null ? T.paused : T.deadline-now;
    if(T.paused==null && rem<=0) add('timerdone:'+T.id, 3, 'timerdone', {T});
    else add('timer', 8, 'timer', {T, rem}); }
  if(M.ai){ const rows = view(st), c = counts(rows);
    if(c.sessC) add('ai', 4, 'ai', {c});
    else if(c.sessP) add('ai', 7, 'ai', {c});
    else if(c.run+c.unk) add('ai', 10, 'ai', {c});
    const fails = rows.filter(r=>'fi'.includes(r.kind)).map(r=>r.id).sort().join(',');
    if(fails && env.failNotify) add('aifail:'+fails, 5, 'aifail', {c, rows:rows.filter(r=>'fi'.includes(r.kind))}); }
  if(M.media && L.media) add('media', L.media.playing ? 9 : 10.5, 'media');
  if(M.shelf && L.shelf.length) add('shelf', 10.2, 'shelf');
  if(L.pinned){ const p = out.find(o=>o.kind===L.pinned || (L.pinned==='calendar'&&COMPACT_GROUP[o.kind]==='calendar')); if(p && p.rank>3){ p.rank=3.5; p.pinned=true; } }
  return out.sort((a,b)=>a.rank-b.rank || (a.key<b.key?-1:1));
}
// Which activity the closed island shows, per direction. HUDs never cover an open interaction.
function compactPick(st, acts){
  const L = st.life, dir = st.env.dir, busy = st.ui.surface!=='collapsed';
  const ok = a => (a.kind==='drag' || L.compact[COMPACT_GROUP[a.kind]]!==false) && !(a.kind==='hud' && (busy || L.drag));
  const limit = dir==='A' ? 5 : dir==='D' ? 9.5 : 10.5;
  const list = acts.filter(a=>ok(a) && a.rank<=limit && a.kind!=='later');
  // A system HUD (rank 6) never hides a time-sensitive item or a confirmed request: it is dropped while one exists.
  return dir==='C' ? list.slice(0,3) : list.slice(0,1);
}
function heroList(acts){ return acts.filter(a=>a.kind!=='drag' && a.kind!=='hud' && a.rank<=11); }

function lifeReduce(st, a){
  const L = st.life, ui = st.ui, env = st.env, real = a.real||Date.now(), now = nowS(st, real);
  const id = p => p+(++L.nextId);
  const hud = (o)=>{ if(env.quiet || (env.privateMode && !o.user)){ log(st,'HUD suppressed ('+(env.quiet?'quiet mode':'private mode')+'): '+o.title); return; }
    L.hudSeq++; L.hud = Object.assign({id:L.hudSeq, until: real + (o.user?2400:3400)}, o); };
  const tr = () => TRACKS[L.media.idx];
  const startTimer = (dur, kind)=>{ L.timer = {id:id('t'), kind, dur, deadline:now+dur, paused:null}; log(st, kind+' started: '+Math.round(dur/60)+' min, ends '+hm(now+dur)); };
  switch(a.op){
    case 'jump': L.base += a.s; st.clock += Math.round(a.s/60); log(st,'Time moved forward '+Math.round(a.s/60)+' min'); return st;
    case 'wake': return st;
    case 'hudset': L.hudSeq++; L.hud=Object.assign({id:L.hudSeq, until:real+2400, user:true}, a.h); ui.hud=null; return st;
    case 'module': L.modules[a.k]=a.v; L.preset='custom'; if(!a.v){ if(a.k==='timer') L.timer=null; if(a.k==='mirror') L.mirror=false; if(L.pinned===a.k) L.pinned=null; } log(st,(a.v?'Enabled ':'Disabled ')+a.k+(a.v?'':' · its subscriptions and timers released')); return st;
    case 'preset': { const P=PRESETS[a.p]; L.modules=modsFrom(P.on); L.preset=a.p; env.quiet=!!P.quiet; if(!L.modules.timer) L.timer=null; log(st,'Preset: '+P.label); return st; }
    case 'compact': L.compact[a.k]=a.v; return st;
    case 'set': L[a.k]=a.v; return st;
    case 'pin': L.pinned = L.pinned===a.kind ? null : a.kind; log(st, L.pinned?'Pinned '+a.kind:'Unpinned'); return st;
    case 'dismiss': if(!L.dismissed.includes(a.key)) L.dismissed.push(a.key); log(st,'Dismissed until something new happens'); return st;
    case 'hero': L.heroIdx = a.i; return st;
    case 'view': ui.view = a.v; ui.direct=false; ui.sheet=null; L.preview=null; if(a.v==='shelf') L.shelfSel=0; return st;
    // media
    case 'mstart': L.media = {idx:a.idx||0, playing:true, pos:0, at:real, vol:60}; log(st,'Playing '+TRACKS[L.media.idx].t); return st;
    case 'mtoggle': if(!L.media) return st; L.media.pos = mediaPos(L.media, real); L.media.at=real; L.media.playing=!L.media.playing; log(st,(L.media.playing?'Resumed ':'Paused ')+tr().t); return st;
    case 'mnext': case 'mprev': { if(!L.media) return st; const pos = mediaPos(L.media, real);
      if(a.op==='mprev' && pos>3){ L.media.pos=0; L.media.at=real; return st; }
      const same = TRACKS.map((t,i)=>i).filter(i=>TRACKS[i].p===tr().p); const k = same.indexOf(L.media.idx);
      L.media.idx = same[(k + (a.op==='mnext'?1:same.length-1)) % same.length]; L.media.pos=0; L.media.at=real; log(st,'Track: '+tr().t); return st; }
    case 'msong': { if(!L.media) { L.media={idx:0,playing:true,pos:0,at:real,vol:60}; } else { L.media.idx=(L.media.idx+1)%TRACKS.length; L.media.pos=0; L.media.at=real; } log(st,'Now playing '+tr().t+' · '+tr().p); return st; }
    case 'mprovider': { if(!L.media) L.media={idx:0,playing:true,pos:0,at:real,vol:60}; const cur=tr().p; let i=L.media.idx; do{ i=(i+1)%TRACKS.length; }while(TRACKS[i].p===cur); L.media.idx=i; L.media.pos=0; L.media.at=real; log(st,'Media source: '+tr().p); return st; }
    case 'mseek': if(!L.media||!tr().seek) return st; L.media.pos=a.v; L.media.at=real; return st;
    case 'mvol': if(!L.media) return st; L.media.vol=a.v; return st;
    case 'mstop': L.media=null; log(st,'Media session ended'); return st;
    case 'mopen': if(L.media) hud({user:true, icon:'music', title:'Opened '+tr().p, sub:'Simulated'}); return st;
    // timer
    case 'tstart': L.endedTimer=null; if(!L.modules.timer){ L.modules.timer=true; L.preset='custom'; log(st,'Focus timer turned on because you started a timer'); } startTimer(a.dur, a.kind||'Focus'); return st;
    case 'tpause': if(L.timer && L.timer.paused==null){ L.timer.paused=Math.max(0,L.timer.deadline-now); log(st,'Timer paused at '+mmss(L.timer.paused)); } return st;
    case 'tresume': if(L.timer && L.timer.paused!=null){ L.timer.deadline=now+L.timer.paused; L.timer.paused=null; log(st,'Timer resumed, ends '+hm(L.timer.deadline)); } return st;
    case 'tcancel': L.timer=null; log(st,'Timer cancelled'); return st;
    case 'treset': if(L.timer){ L.timer.paused=L.timer.dur; L.timer.deadline=now+L.timer.dur; log(st,'Timer reset'); } return st;
    case 'tfinish': if(L.timer){ L.timer.paused=null; L.timer.deadline=now-1; log(st,'Timer reached its deadline'); } return st;
    case 'tack': L.timer=null; return st;
    // calendar
    case 'join': { const e=L.events.find(x=>x.id===a.id); if(!e||!e.app) return st; L.joined=e.id; L.mirror=false;
      if(!st.windows.includes('Meeting')) st.windows.push('Meeting'); st.windows=st.windows.filter(w=>w!=='Meeting').concat('Meeting'); st.focus='Meeting';
      ui.surface='collapsed'; ui.view='home'; log(st,'Joined '+e.t+' in '+e.app+' (simulated, one explicit click)'); return st; }
    case 'leave': L.joined=null; st.windows=st.windows.filter(w=>w!=='Meeting'); st.focus='Pages'; log(st,'Left meeting'); return st;
    case 'soon': { const s = Math.ceil(now/60)+5; L.events.push({id:id('e'), t:'Vendor sync', s, d:30, app:'Zoom'}); log(st,'New meeting at '+fmt(s)+' (in 5 min)'); return st; }
    case 'conflict': { const nx = nextMeetings(L, now)[0]; const s = nx ? nx.s : Math.ceil(now/60)+20;
      L.events.push({id:id('e'), t:'Hiring panel', s, d:30, app:'Google Meet'}); if(nx) L.events.push(Object.assign({}, nx, {id:id('e'), dupOf:nx.id}));
      log(st,'Calendar conflict at '+fmt(s)+' and a duplicate invitation'); return st; }
    case 'askperm': L.dialog = {perm:a.perm}; return st;
    case 'perm': L.perms[a.perm]=a.v; L.dialog=null; log(st,(a.perm==='calendar'?'Calendar':'Camera')+' access '+(a.v==='granted'?'allowed':'not allowed')); if(a.perm==='camera'&&a.v==='granted') L.mirror=true; return st;
    case 'mirror': L.mirror=!!a.v; if(!a.v) log(st,'Camera released'); else log(st,'Camera mirror on (synthetic image)'); return st;
    case 'remdone': { const r=L.reminders.find(x=>x.id===a.id); if(r) r.done=!r.done; return st; }
    // shelf and sharing
    case 'stage': { const it = a.item; if(L.shelf.find(s=>s.src===it.id)){ hud({user:true, icon:'tray', title:'Already on Shelf', sub:fileName(st,it)}); return st; }
      L.shelf.push({id:id('s'), src:it.id, kind:it.kind, ext:it.ext, name:it.name, size:it.size, state:'ok'}); if(!a.quiet) hud({user:true, icon:'tray', title:'Added to Shelf', sub:fileName(st,it)});
      log(st,'Staged '+it.name+' (reference only, nothing copied)'); return st; }
    case 'unstage': { const i=L.shelf.findIndex(s=>s.id===a.id); if(i>=0) L.removed={item:L.shelf[i], i}; } L.shelf=L.shelf.filter(s=>s.id!==a.id); L.preview=null; L.shelfSel=Math.max(0,Math.min(L.shelfSel,L.shelf.length-1)); log(st,'Removed from Shelf. The original file is unchanged.'); return st;
    case 'undoremove': if(L.removed){ L.shelf.splice(Math.min(L.removed.i,L.shelf.length),0,L.removed.item); log(st,'Restored to Shelf'); L.removed=null; } return st;
    case 'addsample': return lifeReduce(st,{op:'stage', item:DESK_FILES[0], real});
    case 'tend': if(L.timer){ L.endedTimer=L.timer; L.timer=null; log(st,'Timer ended (Undo available)'); } return st;
    case 'tundo': if(L.endedTimer){ L.timer=L.endedTimer; L.endedTimer=null; log(st,'Timer restored'); } return st;
    case 'clear': L.removed=null; L.shelf=[]; L.preview=null; log(st,'Shelf cleared. Original files are unchanged.'); return st;
    case 'clip': { const it = Object.assign({}, L.clip, {id:'clip'+(++L.nextId)}); L.shelf.push({id:id('s'), src:it.id, kind:it.kind, ext:'', name:it.name, size:it.size, state:'ok'}); log(st,'Saved the clipboard link to Shelf (one explicit read)'); return st; }
    case 'sstate': { const s = L.shelf.find(x=>x.state==='ok' && x.kind!=='url' && x.kind!=='text'); if(s){ s.state=a.v; log(st, s.name+': '+(a.v==='missing'?'original file moved or deleted':'folder access not granted')); } return st; }
    case 'restore': { const s=L.shelf.find(x=>x.id===a.id); if(s) s.state='ok'; return st; }
    case 'shelfsel': L.shelfSel=a.i; return st;
    case 'preview': L.preview = L.preview===a.id?null:a.id; return st;
    case 'filespick': L.filesPick=!L.filesPick; return st;
    case 'insert': { const s = L.shelf.find(x=>x.id===a.id) || DESK_FILES.find(x=>x.id===a.id); if(!s) return st;
      if(s.state && s.state!=='ok'){ hud({user:true, icon:'warn', title:'Can’t use this item', sub:s.state==='missing'?'The original file is missing':'Allow access first'}); return st; }
      L.inserted.push({win:a.win, name:s.name, kind:s.kind, ext:s.ext}); if(!st.windows.includes(a.win)) st.windows.push(a.win);
      st.windows=st.windows.filter(w=>w!==a.win).concat(a.win); st.focus=a.win; ui.surface='collapsed';
      hud({user:true, icon:'doc', title:a.win==='Mail'?'Attached to Mail draft':'Added to document', sub:fileName(st,s)}); log(st,'Dragged '+s.name+' into '+a.win+'. Shelf keeps its reference.'); return st; }
    case 'drag': L.drag = a.d; return st;
    case 'drop': { const d=L.drag; L.drag=null; if(!d) return st; const it=d.item;
      if(a.zone==='shelf') return lifeReduce(st, {op:'stage', item:it, real});
      if(a.zone==='copy'){ hud({user:true, icon:'copy', title:'Copied', sub:fileName(st,it)}); log(st,'Copied '+it.name); return st; }
      if(a.zone==='airdrop' || a.zone==='share'){ L.share={item:it, step:a.zone, to:null}; ui.surface='expanded'; ui.view='share'; st.prevFocus = st.prevFocus||st.focus; return st; }
      return st; }
    case 'share': L.share={item:a.item, step:a.step, to:null}; ui.sheet='share'; return st;
    case 'shareto': if(L.share) L.share.to=a.to; return st;
    case 'sharesend': if(L.share && L.share.to){ L.share.step='sent'; log(st,'AirDrop to '+RECIPIENTS.find(r=>r.id===L.share.to).n+' (simulated, no transfer)'); } return st;
    case 'sharevia': { const it=L.share&&L.share.item; L.share=null; ui.view='home'; if(!it) return st;
      if(a.via==='Mail'){ ui.surface='collapsed'; return lifeReduce(st,{op:'insert', id:it.id, win:'Mail', real}); }
      hud({user:true, icon:'share', title:'Shared to '+a.via, sub:'Simulated'}); ui.surface='collapsed'; log(st,'Shared '+it.name+' to '+a.via+' (simulated)'); return st; }
    case 'shareclose': L.share=null; ui.sheet=null; return st;
    // power and accessories
    case 'charger': L.power.charging=a.v; hud({user:true, icon:'bolt', title:a.v?'Charging':'On battery', sub:L.power.level+'%'}); log(st,'Charger '+(a.v?'connected':'disconnected')); return st;
    case 'lowbat': L.power.level=10; L.power.charging=false; hud({icon:'battery', title:'Battery low', sub:'10% left'}); log(st,'Battery low event'); return st;
    case 'full': L.power.level=100; L.power.charging=true; hud({icon:'bolt', title:'Fully charged', sub:'100%'}); log(st,'Charging complete event'); return st;
    case 'lpm': L.power.lpm=!L.power.lpm; hud({user:true, icon:'battery', title:'Low Power Mode '+(L.power.lpm?'on':'off'), sub:L.power.level+'%'}); return st;
    case 'hp': L.headphones = a.v ? {name:'Studio Headphones', bat:72} : null; hud({user:true, icon:'hp', title:a.v?'Studio Headphones':'Headphones disconnected', sub:a.v?'Connected · 72%':'Sound plays from the speakers'}); return st;
    // quick actions and capture
    case 'action': {
      if(a.k==='focus') return lifeReduce(st,{op:'tstart', dur:25*60, kind:'Focus', real});
      if(a.k==='calendar'){ ui.view='calendar'; return st; }
      hud({user:true, icon:FAVS[a.k][1], title:a.k==='shortcut'?'Ran shortcut':'Opened '+FAVS[a.k][0], sub:'Simulated'}); ui.surface='collapsed'; log(st,'Quick Action: '+FAVS[a.k][0]+' (simulated)'); return st; }
    case 'favmove': { const f=L.favorites, i=a.i, j=i+a.d; if(j<0||j>=f.length) return st; [f[i],f[j]]=[f[j],f[i]]; return st; }
    case 'favtoggle': L.favorites = L.favorites.includes(a.k) ? L.favorites.filter(x=>x!==a.k) : L.favorites.concat(a.k); return st;
    case 'capture': { const t=(a.text||'').trim(); if(!t) return st; L.captures.unshift({id:id('c'), kind:a.kind, text:t});
      if(a.kind==='Reminder') L.reminders.push({id:id('m'), t, due:'Today', done:false});
      if(a.kind==='URL') L.shelf.push({id:id('s'), src:'cap'+L.nextId, kind:'url', ext:'', name:t, size:'Link', state:'ok'});
      log(st,'Captured '+a.kind.toLowerCase()+' (kept in memory only)'); return st; }
    case 'dialog': L.dialog=null; return st;
  }
  return st;
}
function journey(id, env){
  const e = Object.assign({}, env, {display:id==='jN'?'external':'notch', privateMode:false, hideNames:false, hideWs:false, locked:false, quiet:false});
  const st = fresh(e); st.scenario=id; const L = st.life;
  const at = (h,m)=>{ L.base=h*3600+m*60; L.realAt=Date.now(); st.clock=h*60+m-20; };
  const ai = (key,status,o)=>{ const s=mk(st,key,status,o); st.sessions.push(s); tick(st,3); return s; };
  const play = (idx, playing, pos)=>{ L.media={idx, playing:playing!==false, pos:pos||0, at:Date.now(), vol:60}; };
  const noAI = ()=>{ L.modules.ai=false; st.providers.claude.on=false; st.providers.codex.on=false; };
  const open = ()=>{ st.ui.surface='expanded'; st.ui.view='home'; st.prevFocus=st.focus; };
  st.windows=['Pages']; st.focus='Pages';
  switch(id){
    case 'jE': case 'jN': at(10,25); noAI(); play(0,true,62); if(id==='jE') open(); break;
    case 'jB': { at(10,27); play(0,true,95);
      L.timer={id:'t0', kind:'Focus', dur:25*60, deadline:L.base+23*60, paused:null};
      const r=ai('report','running'); ai('auth','running'); r.requests.push(req(st,'permission'));
      L.shelf=[{id:'s1',src:'f1',kind:'screenshot',ext:'png',name:DESK_FILES[0].name,size:'1.2 MB',state:'ok'}];
      L.power.charging=true; L.hudSeq=1; L.hud={id:1, icon:'bolt', title:'Charging', sub:'64%', until:Date.now()+3400}; break; }
    case 'jA': { at(10,25); play(0,true,62); const r=ai('report','running'); ai('auth','running'); const t=ai('tests','running'); t.status='completed'; t.endedAt=st.clock; r.requests.push(req(st,'input')); open(); break; }
    case 'jQ': at(15,10); noAI(); break;
  }
  st.log=[]; log(st,'Scenario: '+JOURNEYS.find(j=>j[0]===id)[1]);
  return st;
}
const JOURNEYS = [['jE','Everyday','Music, a meeting at 10:30, no AI. Island open.'],['jB','Busy day','Music, a timer, a meeting, an assistant request and a charger update.'],['jA','With assistants','Everyday plus two assistant tasks, one waiting for you.'],['jQ','Quiet afternoon','Nothing playing and nothing soon.'],['jN','Display without a notch','The same features from the menu bar.']];

/* ---------- Reducer ---------- */
function clone(st){ return JSON.parse(JSON.stringify(st)); }
function reducer(prev, a){
  if(a.type==='HOT') return a.state;
  let st = clone(prev);
  const ui = st.ui, env = st.env;
  const S = id => st.sessions.find(s=>s.id===id);
  const freezeIfOpen = () => { if(ui.surface==='expanded' || ui.menu){ if(!ui.frozen) ui.frozen = {groups: ordered(prev).groups.map(g=>({ws:g.ws, recent:!!g.recent, ids:g.rows.map(r=>r.id)}))}; } };
  switch(a.type){
  case 'SCENARIO': { const s = scenario(a.id, st.env); s.env.dir=st.env.dir; s.env.controls=st.env.controls; return s; }
  case 'COUNT': return byCount(a.n, st.env);
  case 'RESET': return journey('jE', Object.assign({}, ENV0, {controls:st.env.controls}));
  case 'LIFE': return lifeReduce(st, a);
  case 'UI': Object.assign(ui, a.patch); return st;
  case 'CTX': ui.ctx = a.v; if(a.v && ui.surface==='peek') ui.surface='collapsed'; return st;
  case 'AIQUICK': { st.life.modules.ai=true; let r = view(st).find(x=>x.kind==='r' && !x.parent); if(!r){ event(st,{ev:'start'}); r = view(st).find(x=>x.kind==='r'); } return event(st, {ev:a.op, target:r.id}); }
  case 'ENV': {
    const changed = Object.assign({}, a.patch);
    Object.assign(env, changed);
    if('display' in changed || 'locked' in changed){ // display or lock changes cancel pending interaction
      ui.surface='collapsed'; ui.menu=false; ui.details=null; ui.notice=null; ui.frozen=null;
      if(changed.locked===false){ ui.sel=null; log(st,'Unlocked: returned collapsed, no details shown'); }
      if(changed.locked===true) log(st,'Locked: details cleared, pending hover cancelled');
      if('display' in changed) log(st,'Display changed: pending interaction cancelled');
    }
    return st;
  }
  case 'PEEK': if(ui.surface==='collapsed' && !env.locked){ ui.surface='peek'; } return st;
  case 'UNPEEK': if(ui.surface==='peek') ui.surface='collapsed'; return st;
  case 'EXPAND': {
    if(env.locked) return st;
    const o = ordered(st);
    ui.surface='expanded'; ui.menu=false; ui.notice=null; ui.details=null; ui.ctx=null; ui.sheet=null;
    st.prevFocus = st.focus; ui.frozen=null;
    const w = nextWait(o.rows);
    if(a.via==='shortcut' && w) ui.sel = w.id; else if(!o.flat.find(r=>r.id===ui.sel)) ui.sel = (w||o.flat[0]||{}).id||null;
    ui.view = a.view || 'home'; st.life.preview=null;
    return st; }
  case 'MENU': {
    if(env.locked) return st;
    if(ui.menu){ ui.menu=false; ui.frozen=null; if(st.prevFocus) st.focus=st.prevFocus; return st; }
    const o = ordered(st); ui.menu=true; ui.surface='collapsed'; ui.notice=null; ui.details=null; st.prevFocus=st.focus; ui.frozen=null;
    const w = nextWait(o.rows); ui.sel = (w||o.flat[0]||{}).id||null; return st; }
  case 'COLLAPSE': {
    const wasOpen = ui.surface==='expanded'||ui.menu;
    ui.surface='collapsed'; ui.menu=false; ui.details=null; ui.notice=null; ui.frozen=null; ui.view='home'; ui.direct=false; ui.ctx=null; ui.sheet=null; st.life.drag=null; st.life.mirror=false; st.life.share=null;
    if(wasOpen && a.restore!==false && st.prevFocus){ st.focus=st.prevFocus; }
    return st; }
  case 'SELECT': freezeIfOpen(); ui.sel=a.id; ui.notice=null; return st;
  case 'MOVE': {
    freezeIfOpen();
    let o = ordered(st);
    let list = o.flat.filter(r=>env.dir!=='C'||passFilter(r,ui.filter)).map(r=>r.id);
    if(!list.length) return st;
    let i = list.indexOf(ui.sel);
    i = i<0 ? (a.d>0?0:list.length-1) : Math.max(0,Math.min(list.length-1,i+a.d));
    ui.sel = list[i]; ui.notice=null; return st; }
  case 'UNFREEZE': ui.frozen=null; return st;
  case 'DETAILS': ui.details = ui.details===a.id?null:a.id; if(a.id) { freezeIfOpen(); ui.sel=a.id; } return st;
  case 'FILTER': ui.filter=a.f; return st;
  case 'ACTIVATE': return activate(st, a.id);
  case 'DISMISS_NOTICE': ui.notice=null; return st;
  case 'FOCUS': if(!st.windows.includes(a.app)) st.windows.push(a.app); st.windows=st.windows.filter(w=>w!==a.app).concat(a.app); st.focus=a.app; if(a.app!=='Claude'&&a.app!=='Codex'&&a.app!=='Terminal') st.target=null; return st;
  case 'CLOSEWIN': st.windows=st.windows.filter(w=>w!==a.app); if(st.focus===a.app) st.focus=st.windows[st.windows.length-1]||'Finder'; return st;
  case 'CLEAR_RECENT': st.sessions.forEach(s=>{ if(s.status==='completed') s.status='removed'; }); if(S(ui.sel)&&S(ui.sel).status==='removed') ui.sel=null; log(st,'Recent completions cleared'); return st;
  case 'EVENT': return event(st, a);
  case 'ONBOARD': ui.surface='collapsed'; ui.menu=false; ui.frozen=null; st.onboarding = a.step ? Object.assign({}, st.onboarding||{}, a.patch||{}, {step:a.step}) : null; if(a.step) { st.prevFocus = st.prevFocus||st.focus; } return onboardSide(st, a);
  case 'SETTINGS': st.settings = a.tab ? {tab:a.tab, confirm:a.confirm||null, result:a.result||null} : null; ui.menu=false; if(ui.surface==='expanded') ui.surface='collapsed'; return st;
  case 'PROVIDER': {
    const p = st.providers[a.p];
    if(a.op==='disconnect'){ p.on=false; p.lost=st.clock; log(st, PNAME[a.p]+' disconnected by user; owned entries removed'); }
    if(a.op==='connect'){ p.on=true; p.lost=null; log(st, PNAME[a.p]+' connected · waiting for activity'); }
    return st; }
  case 'CLEARALL': st.sessions=[]; ui.sel=null; ui.frozen=null; log(st,'Session metadata cleared'); return st;
  }
  return st;
}
function passFilter(r,f){ return f==='all' || (f==='need'&&(r.kind==='c'||r.kind==='p')) || (f==='run'&&(r.kind==='r'||r.kind==='u')) || (f==='fail'&&'fie'.includes(r.kind)); }

function activate(st, id){
  const ui = st.ui, env = st.env;
  const o = ordered(st);
  const r = o.flat.find(x=>x.id===id);
  if(!id || !r){ ui.notice={tone:'warn', title:'Choose a task first', body:'The task you had selected is no longer listed. SwarmIsland will not open a neighbouring task for you.'}; return st; }
  const act = action(r);
  tick(st,1);
  if(r.ambiguous){
    ui.notice={tone:'warn', title:'Two '+(r.host==='desktop'?PNAME[r.provider]+' windows':'terminal windows')+' match this task', body:'SwarmIsland did not switch windows because it cannot tell which one is right. Your current window keeps focus.', steps:instructions(r,env)};
    ui.sel=null; log(st,'Navigation refused: ambiguous destination; focus unchanged'); return st;
  }
  if(r.stale){
    ui.notice={tone:'warn', title:'This terminal pane now runs a different session', body:'The task you chose ended, and a new session started in the same pane. SwarmIsland kept your focus. Choose the new task if you want to go there.', steps:instructions(r,env)};
    ui.sel=null; log(st,'Navigation refused: pane reused by a new session'); return st;
  }
  if(act.type==='manual'){
    const why = r.lost ? PNAME[r.provider]+' is disconnected, so SwarmIsland cannot confirm where this task is now.' : r.destGone ? 'The window that ran this task has closed.' : 'This task has no verified destination.';
    ui.notice={tone:'info', title:'How to find it', body:why+' Nothing was opened.', steps:instructions(r,env)};
    log(st,'Showed instructions; focus unchanged'); return st;
  }
  // successful navigation
  let app, hud, sub;
  if(act.type==='conversation'){ app=PNAME[r.provider]; hud='Opened conversation'; sub=PNAME[r.provider]+' · '+title(r,env); }
  else if(act.type==='app'){ app=PNAME[r.provider]; hud='Opened '+PNAME[r.provider]; sub='The app is open. Find '+(env.privateMode||env.hideNames?'the task':'“'+r.alias+'”')+' in its sidebar.'; }
  else { app='Terminal'; hud=act.type==='pane'?'Opened tmux pane':'Opened terminal tab'; sub=(wsLabel(r,env)||'Terminal')+' · '+PNAME[r.provider]; }
  if(!st.windows.includes(app)) st.windows.push(app);
  st.windows = st.windows.filter(w=>w!==app).concat(app);
  st.focus = app; st.prevFocus = null;
  st.target = {id:r.id, type:act.type, key:st.clock};
  ui.surface='collapsed'; ui.menu=false; ui.details=null; ui.notice=null; ui.frozen=null;
  ui.hud = {title:hud, sub, exact:act.type!=='app'}; ui.hudKey++;
  log(st, hud+(act.type==='app'?' (app only, not exact)':''));
  return st;
}

function event(st, a){
  const ui = st.ui, env = st.env;
  const S = id => st.sessions.find(s=>s.id===id);
  let s = S(a.target);
  const name = s ? '“'+s.alias+'”' : '';
  const announce = (t)=>{ ui.announce = t; };
  tick(st,2);
  const attention = (kind)=>{ if(!env.quiet && !env.privateMode && env.reqNotify){ ui.arrival++; ui.arrivalKind=kind; } announce(PNAME[s.provider]+': '+statusText(view(st).find(r=>r.id===s.id))); };
  switch(a.ev){
    case 'start': {
      const used = st.sessions.filter(x=>x.status!=='removed').map(x=>x.key);
      const d = LIB.find(l=>!used.includes(l.key)) || LIB[st.seq%LIB.length];
      const n = mk(st,d.key,'running'); if(st.sample) n.sample=true; st.sessions.push(n);
      log(st,'Started '+PNAME[n.provider]+' · '+n.alias); announce(PNAME[n.provider]+' started a task'); return st; }
    case 'complete':
      if(!s) return st;
      if(s.status==='completed'){ log(st,'Duplicate completion for '+name+' ignored'); return st; }
      if(s.status!=='running' && s.status!=='unknown'){ log(st,'Completion for '+name+' ignored: task is not running'); return st; }
      s.status='completed'; s.endedAt=st.clock; s.requests=[]; s.possible=null; s.lastAt=st.clock;
      if(env.completion!=='off') { ui.completion++; }
      log(st,'Completed '+name); announce(PNAME[s.provider]+' finished a task'); return st;
    case 'input': case 'permission':
      if(!s) return st;
      if(s.status!=='running' && s.status!=='unknown'){ log(st,'Request ignored: '+name+' is not running'); return st; }
      s.status='running'; s.requests.push(req(st, a.ev)); s.possible=null; s.lastAt=st.clock;
      log(st,(a.ev==='input'?'Question':'Permission request')+' from '+name+' (confirmed)'); attention('c'); return st;
    case 'hint':
      if(!s) return st;
      if(s.requests.length){ log(st,'Hint without request ID merged into confirmed wait; no new request'); return st; }
      if(s.possible){ log(st,'Repeated hint for '+name+' merged'); return st; }
      if(s.status!=='running' && s.status!=='unknown'){ log(st,'Hint ignored: '+name+' is not running'); return st; }
      s.possible={at:st.clock}; s.lastAt=st.clock; log(st,'Possible wait for '+name+' (no request ID)'); attention('p'); return st;
    case 'reminder':
      if(!s) return st;
      if(s.requests.length||s.possible){ log(st,'Duplicate reminder for '+name+' merged; counts unchanged'); return st; }
      log(st,'Reminder for '+name+' had nothing to match; ignored'); return st;
    case 'resolve':
      if(!s) return st;
      if(s.requests.length){ s.requests.shift(); log(st,'Oldest request for '+name+' answered in the original app'); }
      else if(s.possible){ s.possible=null; log(st,'Possible wait for '+name+' cleared by new activity'); }
      else { log(st,'Nothing to resolve for '+name); return st; }
      s.lastAt=st.clock; announce('Request answered'); return st;
    case 'fail':
      if(!s||!(s.status==='running'||s.status==='unknown')) { log(st,'Failure ignored: task is not running'); return st; }
      s.status='failed'; s.endedAt=st.clock; s.requests=[]; s.possible=null;
      if(env.failNotify && !env.quiet && !env.privateMode){ ui.arrival++; ui.arrivalKind='f'; }
      log(st,name+' failed. SwarmIsland will not retry it.'); announce(PNAME[s.provider]+' task failed'); return st;
    case 'interrupt':
      if(!s||!(s.status==='running'||s.status==='unknown')) { log(st,'Interrupt ignored: task is not running'); return st; }
      s.status='interrupted'; s.endedAt=st.clock; s.requests=[]; s.possible=null;
      log(st,name+' was interrupted'); return st;
    case 'disconnect': {
      const p = a.provider || (s&&s.provider) || 'codex';
      if(!st.providers[p].on){ log(st,PNAME[p]+' already disconnected'); return st; }
      st.providers[p].on=false; st.providers[p].lost=st.clock;
      st.sessions.forEach(x=>{ if(x.provider===p) x.lastAt = x.lastAt; });
      if(!env.quiet && !env.privateMode){ ui.arrival++; ui.arrivalKind='x'; }
      log(st,PNAME[p]+' connection lost. Rows keep their last known state.'); announce(PNAME[p]+' disconnected'); return st; }
    case 'reconnect': {
      const p = a.provider || (s&&s.provider) || 'codex';
      if(st.providers[p].on){ log(st,PNAME[p]+' already connected'); return st; }
      st.providers[p].on=true; st.providers[p].lost=null;
      st.sessions.forEach(x=>{ if(x.provider===p && x.status==='running'){ x.status='unknown'; x.note='after-reconnect'; if(x.requests.length){ x.possible={at:Math.min(...x.requests.map(r=>r.at))}; x.requests=[]; } } });
      log(st,PNAME[p]+' reconnected. Rows stay unconfirmed until new events arrive.'); return st; }
    case 'child': {
      if(!s) return st;
      const root = s.parent ? S(s.parent) : s;
      const n = mk(st,root.key,'running',{parent:root.id, alias:CHILD_ALIASES[st.seq%CHILD_ALIASES.length]});
      st.sessions.push(n); log(st,'Subagent started under '+'“'+root.alias+'”'); return st; }
    case 'replace': {
      if(!s) return st;
      if(s.host==='desktop'){ log(st,'Replacement applies to terminal sessions only'); return st; }
      s.status='ended'; s.stale=true; s.endedAt=st.clock; s.requests=[]; s.possible=null;
      const n = mk(st,s.key,'running',{alias:'New session in the same pane', ws:s.ws, host:s.host, dest:s.dest});
      st.sessions.push(n);
      log(st,'Session in '+name+'’s pane replaced by a new session'); return st; }
    case 'ambiguous':
      if(!s) return st; s.ambiguous=!s.ambiguous; log(st,(s.ambiguous?'Destination now ambiguous for ':'Destination unique again for ')+name); return st;
    case 'gone':
      if(!s) return st; s.destGone=!s.destGone; log(st,(s.destGone?'Destination closed for ':'Destination restored for ')+name); return st;
    case 'unknown':
      if(!s) return st; s.status='unknown'; s.note='missing-start'; s.requests=[]; s.possible=null; log(st,'Observation incomplete for '+name+': state unknown, no stall assumed'); return st;
    case 'end': {
      if(!s) return st; s.status='removed'; log(st,'Provider confirmed '+name+' ended; row removed');
      st.sessions.forEach(x=>{ if(x.parent===s.id) x.status='removed'; });
      if(ui.sel===s.id){ ui.sel=null; if(ui.surface==='expanded'||ui.menu) ui.notice={tone:'warn', title:'The task you selected has ended', body:'Choose another task. Return will not jump to a neighbour.'}; }
      return st; }
    case 'silence': log(st,'One hour passed with no events. No stall alert, refresh or restart.'); st.clock+=58; return st;
  }
  return st;
}
function onboardSide(st, a){
  const o = st.onboarding;
  if(a.type!=='ONBOARD') return st;
  if(a.step==='sample'){ st.sample=true; st.sessions=[];
    const add=(key,status)=>{ const s=mk(st,key,status,{sample:true}); st.sessions.push(s); tick(st,2); return s; };
    const r = add('report','running'); add('travel','running'); add('notes','completed'); st.sessions[2].endedAt=st.clock;
    r.requests.push(req(st,'input')); st.ui.arrival++; st.ui.arrivalKind='c';
    const L=st.life; L.modules=modsFrom(MODULES.map(m=>m[0])); L.media={idx:1, playing:true, pos:30, at:a.real||Date.now(), vol:60}; L.timer={id:'ts', kind:'Focus', dur:1500, deadline:nowS(st,a.real)+600, paused:null};
    log(st,'Sample started: music, a timer and assistant rows marked Sample. Nothing real is opened.'); st.onboarding=null; }
  if(a.step==='leaveSample'){ st.sessions=st.sessions.filter(s=>!s.sample); st.sample=false; st.life.media=null; st.life.timer=null; st.life.modules=modsFrom([]); st.ui.sel=null; log(st,'Sample left: all sample rows discarded'); st.onboarding={step:'welcome'}; }
  if(a.step==='later'){ st.onboarding=null; log(st,'Setup skipped. Menu bar entry stays available.'); }
  if(a.step==='done'){ if(o && o.provider && o.result==='success'){ const p=o.provider.startsWith('claude')?'claude':'codex'; st.providers[p].on=true; st.providers[p].lost=null; }
    if(o && o.interests){ const mods=[]; INTERESTS.forEach(x=>{ if(o.interests.includes(x[0])) mods.push.apply(mods, x[3]); }); st.life.modules=modsFrom(mods); st.life.preset='custom'; log(st,'Setup finished: '+(mods.length?mods.join(', '):'nothing turned on')); }
    st.onboarding=null; }
  if(a.step==='result' && o){ o.result = st.env.outcome; if(o.provider==='other') o.result='unsupported';
    log(st,'Connection result: '+o.result+(o.result==='success'?' (Connected, waiting for activity)':'')); }
  return st;
}

/* ---------- Icons (original, SF Symbols-inspired) ---------- */
function Ic({n, s=14, c='currentColor', title}){
  const p = {width:s, height:s, viewBox:'0 0 16 16', fill:'none', stroke:c, strokeWidth:1.5, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':title?undefined:'true', role:title?'img':undefined, 'aria-label':title};
  switch(n){
    case 'swarm': return html`<svg ...${p}><circle cx="5" cy="9.5" r="2" fill=${c} stroke="none"/><circle cx="11" cy="9.5" r="2" fill=${c} stroke="none" opacity=".75"/><circle cx="8" cy="4.5" r="2" fill=${c} stroke="none" opacity=".5"/></svg>`;
    case 'bang': return html`<svg ...${p}><circle cx="8" cy="8" r="7" fill=${c} stroke="none"/><path d="M8 4.4v4.4" stroke="#000" stroke-width="1.8"/><circle cx="8" cy="11.4" r="1" fill="#000" stroke="none"/></svg>`;
    case 'maybe': return html`<svg ...${p}><circle cx="8" cy="8" r="6.2" stroke-dasharray="2.4 2.2"/><circle cx="8" cy="8" r="1.4" fill=${c} stroke="none"/></svg>`;
    case 'warn': return html`<svg ...${p}><path d="M8 1.8 15 14H1z" fill=${c} stroke=${c} stroke-width="1"/><path d="M8 6v3.6" stroke="#000" stroke-width="1.6"/><circle cx="8" cy="11.8" r=".9" fill="#000" stroke="none"/></svg>`;
    case 'check': return html`<svg ...${p}><circle cx="8" cy="8" r="7" fill=${c} stroke="none"/><path d="m4.8 8.2 2.2 2.2 4.3-4.6" stroke="#000" stroke-width="1.7"/></svg>`;
    case 'run': return html`<svg ...${p}><circle cx="8" cy="8" r="6.2"/><path d="M8 4.6V8l2.3 1.4"/></svg>`;
    case 'unk': return html`<svg ...${p}><circle cx="8" cy="8" r="6.2" opacity=".7"/><path d="M6.3 6.3a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.1v.3"/><circle cx="8" cy="11.6" r=".8" fill=${c} stroke="none"/></svg>`;
    case 'stop': return html`<svg ...${p}><circle cx="8" cy="8" r="6.2"/><rect x="5.6" y="5.6" width="4.8" height="4.8" rx="1" fill=${c} stroke="none"/></svg>`;
    case 'unlink': return html`<svg ...${p}><path d="M6.5 9.5 4.8 11.2a2.1 2.1 0 0 1-3-3L3.5 6.5M9.5 6.5l1.7-1.7a2.1 2.1 0 0 1 3 3L12.5 9.5M2 2l12 12"/></svg>`;
    case 'gear': return html`<svg ...${p}><circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>`;
    case 'x': return html`<svg ...${p}><path d="m4 4 8 8M12 4l-8 8"/></svg>`;
    case 'info': return html`<svg ...${p}><circle cx="8" cy="8" r="6.2"/><path d="M8 7.2V11"/><circle cx="8" cy="5" r=".8" fill=${c} stroke="none"/></svg>`;
    case 'chev': return html`<svg ...${p}><path d="m6 3.5 4.5 4.5L6 12.5"/></svg>`;
    case 'term': return html`<svg ...${p}><rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="m4.5 6.5 2 1.5-2 1.5M8.5 10h3"/></svg>`;
    case 'bubble': return html`<svg ...${p}><path d="M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2H7l-3 2.5v-2.5h0a2 2 0 0 1-1.5-2z"/></svg>`;
    case 'app': return html`<svg ...${p}><rect x="2" y="2" width="12" height="12" rx="3"/></svg>`;
    case 'list': return html`<svg ...${p}><path d="M5.5 4.5h8M5.5 8h8M5.5 11.5h8"/><circle cx="2.7" cy="4.5" r=".6" fill=${c}/><circle cx="2.7" cy="8" r=".6" fill=${c}/><circle cx="2.7" cy="11.5" r=".6" fill=${c}/></svg>`;
    case 'lock': return html`<svg ...${p}><rect x="3" y="7" width="10" height="7" rx="1.6"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>`;
    case 'eye': return html`<svg ...${p}><path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.8"/></svg>`;
    case 'bell': return html`<svg ...${p}><path d="M4 11V7.5a4 4 0 0 1 8 0V11l1 1.2H3zM6.6 13.8a1.6 1.6 0 0 0 2.8 0"/></svg>`;
    case 'paint': return html`<svg ...${p}><circle cx="8" cy="8" r="6.2"/><path d="M8 1.8v12.4" /><path d="M8 1.8a6.2 6.2 0 0 0 0 12.4z" fill=${c} stroke="none"/></svg>`;
    case 'plug': return html`<svg ...${p}><path d="M5.5 2v3M10.5 2v3M3.5 5h9v2.5a4.5 4.5 0 0 1-9 0zM8 12v2.5"/></svg>`;
    case 'wrench': return html`<svg ...${p}><path d="M10.5 2.2a3.3 3.3 0 0 0-3.9 4.4L2.2 11a1.4 1.4 0 0 0 2 2l4.4-4.4a3.3 3.3 0 0 0 4.4-3.9l-2 2-1.9-.5-.5-1.9z"/></svg>`;
    case 'wifi': return html`<svg ...${p}><path d="M1.8 6.2a9 9 0 0 1 12.4 0M4 8.6a5.8 5.8 0 0 1 8 0M6.2 11a2.6 2.6 0 0 1 3.6 0"/><circle cx="8" cy="13" r=".9" fill=${c} stroke="none"/></svg>`;
    case 'cc': return html`<svg ...${p}><rect x="1.5" y="3" width="13" height="4" rx="2"/><circle cx="12.5" cy="5" r="1.2" fill=${c} stroke="none"/><rect x="1.5" y="9" width="13" height="4" rx="2"/><circle cx="3.5" cy="11" r="1.2" fill=${c} stroke="none"/></svg>`;
    case 'search': return html`<svg ...${p}><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3.5 3.5"/></svg>`;
  }
  return Ic2(n, p, c);
}
function Battery(){ return html`<svg width="26" height="13" viewBox="0 0 26 13" aria-hidden="true"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2.5" y="2.5" width="15" height="8" rx="2" fill="currentColor"/><rect x="23.5" y="4.5" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".45"/></svg>`; }
function AppleGlyph(){ return html`<svg width="14" height="17" viewBox="0 0 14 17" aria-hidden="true"><path fill="currentColor" d="M11.6 9c0-2 1.6-2.9 1.7-3-1-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7C3.4 4.5 2.1 5.3 1.4 6.6 0 9.1 1 12.8 2.4 14.8c.7 1 1.5 2 2.5 2s1.4-.6 2.6-.6 1.5.6 2.6.6 1.7-1 2.4-2c.8-1.1 1.1-2.2 1.1-2.3 0 0-2-.8-2-3.5zM9.6 3c.6-.7 1-1.6.9-2.6-.8 0-1.8.6-2.4 1.3-.5.6-1 1.6-.9 2.5.9.1 1.8-.5 2.4-1.2z"/></svg>`; }
function PGlyph({p, s=16}){
  if(p==='claude') return html`<svg width=${s} height=${s} viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" rx="4.5" fill="#D97757"/><g stroke="#fff" stroke-width="1.6" stroke-linecap="round"><path d="M8 3.6v8.8M3.6 8h8.8M4.9 4.9l6.2 6.2M11.1 4.9l-6.2 6.2"/></g></svg>`;
  return html`<svg width=${s} height=${s} viewBox="0 0 16 16" aria-hidden="true"><rect x=".5" y=".5" width="15" height="15" rx="4.5" fill="#f5f5f7" stroke="#d1d1d6"/><path d="m4.6 5.6 2.6 2.4-2.6 2.4M8.6 10.8h3" stroke="#111" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const KIND_ICON = {c:['bang','#ffb340'], p:['maybe','#e5e5ea'], u:['unk','#b0b0b5'], r:['run','#b0b0b5'], f:['warn','#ff6961'], i:['stop','#ff9f8a'], e:['stop','#b0b0b5'], d:['check','#63d978']};
const KIND_CLASS = {c:'c',p:'p',u:'u',r:'u',f:'f',i:'f',e:'u',d:'d'};

/* ---------- Wallpaper ---------- */
function Wallpaper({dark}){
  const g = dark ? ['#0d1b2a','#1b2f45','#28445e','#355a72','#41708a'] : ['#cfe3ee','#a9cfe0','#7fb5cf','#5d98b8','#3f7c9e'];
  const sun = dark ? '#d9e4ef' : '#fff4dc';
  return html`<div class="wall"><svg viewBox="0 0 1512 982" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${g[0]}/><stop offset="1" stop-color=${g[1]}/></linearGradient></defs>
    <rect width="1512" height="982" fill="url(#sky)"/>
    <circle cx="1260" cy="190" r="56" fill=${sun} opacity=${dark?.5:.85}/>
    <path d="M0 560 C220 470 420 520 640 470 S1100 400 1512 480 V982 H0Z" fill=${g[2]}/>
    <path d="M0 650 C260 580 520 640 760 590 S1200 540 1512 600 V982 H0Z" fill=${g[3]}/>
    <path d="M0 760 C300 700 560 760 820 720 S1260 680 1512 730 V982 H0Z" fill=${g[4]}/>
    <path d="M0 860 C340 820 640 870 940 840 S1360 820 1512 850 V982 H0Z" fill=${dark?'#4c7f97':'#2f6687'} opacity=".9"/>
  </svg></div>`;
}

/* ---------- Desktop windows ---------- */
function Win({id, x, y, w, h, title, active, children, onFocus, extraClass, dropwin}){
  return html`<div class=${'win '+(active?'':'inactive ')+(extraClass||'')} data-dropwin=${dropwin} style=${fitWin(id,x,y,w,h)} onPointerDown=${onFocus} role="group" aria-label=${title+' window'+(active?', has keyboard focus':'')}>
    <div class="titlebar"><div class="lights"><i></i><i></i><i></i></div><div class="ttl">${title}</div></div>
    <div class="wbody">${children}</div></div>`;
}
function PagesWin({st, active, onFocus, full}){
  const pos = full ? {x:0,y:37,w:1512,h:945} : {x:150,y:84,w:760,h:640};
  return html`<${Win} id="Pages" ...${pos} title="Quarterly report — Edited" active=${active} onFocus=${onFocus} dropwin="Pages">
    <div class="doc"><div class="page">
      <h1>Quarterly report</h1><div class="sub">Draft · Finance team · Sample document</div>
      <p>Revenue grew steadily through the quarter, led by renewals in the mid-market segment. Support volume fell after the September release, and response times improved for the third month in a row.</p>
      <p>Two risks remain open. Hiring for the platform team is behind plan, and the data migration moved into next quarter. Both are covered in the appendix with owners and dates.</p>
      <p>Next quarter we will focus on retention, a simpler pricing page and the regional launch<span class="caret"></span></p>
      ${st.life.inserted.filter(x=>x.win==='Pages').map((x,i)=>html`<div key=${i} class="inserted"><${FileIcon} it=${x} s=${28}/><span>${fileName(st,x)}</span></div>`)}
    </div></div><//>`;
}
function ProviderWin({st, p, active, onFocus, dispatch}){
  const env = st.env;
  const rows = view(st).filter(r=>r.provider===p && r.host==='desktop' && !r.parent);
  const tgt = st.target && rows.find(r=>r.id===st.target.id) && st.target.type==='conversation' ? rows.find(r=>r.id===st.target.id) : null;
  const shown = tgt || null;
  const pos = p==='claude' ? {x:260,y:110,w:900,h:620} : {x:300,y:130,w:900,h:620};
  return html`<${Win} id=${PNAME[p]} ...${pos} title=${PNAME[p]} active=${active} onFocus=${onFocus}>
    <div class="sidebar"><h4>${p==='claude'?'Recents':'Threads'}</h4>
      ${rows.length? rows.map(r=>html`<div key=${r.id} class=${'sb-item '+(shown&&shown.id===r.id?'target':'')}><${PGlyph} p=${p} s=${14}/><span style=${{overflow:'hidden',textOverflow:'ellipsis'}}>${env.privateMode||env.hideNames?'Conversation':r.alias}</span>${r.kind==='c'&&!(shown&&shown.id===r.id)?html`<span class="pip" aria-label="needs input"></span>`:null}</div>`) : html`<div class="sb-item">No conversations</div>`}
      <div class="sb-item">Earlier work</div></div>
    <div class=${'chat '+(shown?'arrive':'')} key=${st.target?st.target.key:'none'}>
      ${shown ? html`
        <div class="bubble me">${env.privateMode||env.hideNames?'(hidden in private mode)':'Please '+shown.alias.toLowerCase()+'. Use the latest figures.'}</div>
        <div class="bubble">I have gathered the inputs and drafted the first part. Here is where things stand.</div>
        ${shown.kind==='c' ? shown.requests.map(rq=>html`<div class="ask" key=${rq.rid}>
          <b>${rq.kind==='permission'? PNAME[p]+' asks for permission to edit 3 files' : PNAME[p]+' has a question for you'}</b>
          <span style=${{color:'var(--wink2)'}}>${rq.kind==='permission'?'This decision stays in '+PNAME[p]+'. SwarmIsland only brought you here.':'Which quarter should the comparison use?'}</span>
          <div class="row"><button class="pbtn" onClick=${()=>dispatch({type:'EVENT',ev:'resolve',target:shown.id})}>${rq.kind==='permission'?'Deny':'Skip'}</button><button class="pbtn primary" onClick=${()=>dispatch({type:'EVENT',ev:'resolve',target:shown.id})}>${rq.kind==='permission'?'Allow':'Answer'}</button></div></div>`) : html`<div class="bubble">${shown.kind==='d'?'Done. The result is ready to review.':shown.kind==='f'?'The task stopped with an error.':'Working on it…'}</div>`}`
      : html`<div class="empty-app"><b>${PNAME[p]}</b><br/>${st.target&&st.target.type==='app'?'SwarmIsland opened the app only. Choose your task in the sidebar.':'Choose a conversation in the sidebar.'}</div>`}
    </div><//>`;
}
function TermWin({st, active, onFocus}){
  const env = st.env;
  const rows = view(st).filter(r=>r.host!=='desktop' && !r.parent);
  const tgt = st.target && (st.target.type==='tab'||st.target.type==='pane') ? rows.find(r=>r.id===st.target.id) : null;
  const tabsAll = []; rows.forEach(r=>{ const label = r.host==='tmux' ? 'tmux · '+(env.privateMode||env.hideWs?'session':r.ws) : (env.privateMode||env.hideWs?'shell':r.ws); if(!tabsAll.find(t=>t.label===label)) tabsAll.push({label, r}); });
  const tabs = tabsAll.slice(0,5);
  const curLabel = tgt ? (tgt.host==='tmux' ? 'tmux · '+(env.privateMode||env.hideWs?'session':tgt.ws) : (env.privateMode||env.hideWs?'shell':tgt.ws)) : (tabs[0]&&tabs[0].label);
  const paneRows = tgt && tgt.host==='tmux' ? rows.filter(r=>r.ws===tgt.ws && r.host==='tmux').slice(0,4) : [];
  return html`<${Win} id="Terminal" x=${720} y=${300} w=${700} h=${430} title="Terminal" active=${active} onFocus=${onFocus}>
    <div class="term"><div class="tabs">${tabs.length?tabs.map(t=>html`<div key=${t.label} class=${'tab '+(t.label===curLabel?'on ':'')+(tgt&&t.label===curLabel?'target':'')}>${t.label}</div>`):html`<div class="tab on">zsh</div>`}</div>
      ${tgt && tgt.host==='tmux' ? html`<div class=${'panes arrive'} key=${st.target.key}>${[0,1,2,3].map(i=>{ const pr = paneRows[i]; const isT = pr && pr.id===tgt.id; return html`<div key=${i} class=${'pane '+(isT?'target':'')}>${pr? html`<span class="dim">${PNAME[pr.provider].toLowerCase()} · ${env.privateMode||env.hideNames?'task':pr.alias.toLowerCase()}</span><br/>${pr.kind==='c'?html`<span class="warn">? Waiting for your input</span>`:pr.kind==='f'?html`<span class="bad">✗ Failed</span>`:pr.kind==='d'?html`<span class="ok">✓ Done</span>`:html`<span>… working</span>`}`:html`<span class="dim">$ </span>`}</div>`; })}</div>`
      : html`<div class=${'tout '+(tgt?'arrive':'')} key=${st.target?st.target.key:'t'}>${tgt? html`<span class="dim">${PNAME[tgt.provider].toLowerCase()} · ${env.privateMode||env.hideNames?'task':tgt.alias.toLowerCase()}</span><br/><br/>${tgt.kind==='c'?html`<span class="warn">${PNAME[tgt.provider]} is waiting for you in this tab.</span><br/>Answer the prompt here. SwarmIsland did not type anything.`:tgt.kind==='d'?html`<span class="ok">Task complete.</span>`:tgt.kind==='f'?html`<span class="bad">The task failed. Review the output above.</span>`:'Working…'}` : html`<span class="dim">Last login: Sat Dec 19 09:12 on ttys002</span><br/>$ `}</div>`}
    </div><//>`;
}

/* ---------- Rows ---------- */
function Status({r}){
  const [n,c] = KIND_ICON[r.kind];
  return html`<span class=${'st '+KIND_CLASS[r.kind]}><${Ic} n=${r.lost&&r.kind!=='p'?'unlink':n} s=${12} c=${c}/>${statusText(r)}</span>`;
}
function Details({r, env}){
  const conf = r.kind==='c' ? PNAME[r.provider]+' reported '+(r.requests.length>1?r.requests.length+' separate requests':'a request')+' with an ID. Confirmed.'
    : r.kind==='p' ? (r.lost?'The connection was lost while a request was open. It may already be answered.':'A notification arrived without a request ID. It may already be answered.')
    : r.kind==='u' ? (r.note==='missing-start'?'SwarmIsland started watching after this task began. State stays unknown until the next event.':r.lost?'No connection. Showing the last known state.':'Reconnected. Waiting for the next event before trusting this state.')
    : r.kind==='e' ? 'The provider reported that this session ended. A new session uses the same pane.'
    : 'Reported by '+PNAME[r.provider]+'.';
  const src = r.host==='desktop' ? PNAME[r.provider]+' app on this Mac' : r.host==='tmux' ? PNAME[r.provider]+' in Terminal (tmux)' : PNAME[r.provider]+' in Terminal';
  const dest = r.lost ? 'Unavailable while disconnected' : r.stale ? 'Pane now belongs to another session' : r.ambiguous ? 'Ambiguous: two windows match' : r.destGone ? 'Window closed' : DEST_TEXT[r.dest];
  return html`<dl class="det" aria-label="Technical details">
    <dt>Source</dt><dd>${src}</dd>
    ${wsLabel(r,env)?html`<dt>Workspace</dt><dd>${r.ws}</dd>`:null}
    <dt>Confidence</dt><dd>${conf}</dd>
    <dt>Destination</dt><dd>${dest}</dd>
    <dt>Last event</dt><dd>${fmt(r.lastAt)}${r.waitAt!=null?' · waiting since '+fmt(r.waitAt):''}</dd>
    ${r.kind==='f'||r.kind==='i'?html`<dt>Next step</dt><dd>Open the task to review it. SwarmIsland never stops, restarts or retries an agent.</dd>`:null}
    ${env.concept && r.kind==='c' ? html`<div class="concept"><span class="ptag">Concept · not in first release (M5)</span><button disabled>Allow</button><button disabled>Deny</button><button disabled>Reply…</button><span style=${{color:'#c7c7cc'}}>Needs a verified live channel first</span></div>`:null}
  </dl>`;
}
function Row({r, st, sel, onSel, onAct, onInfo, isNew, compact}){
  const env = st.env, act = action(r), w = wsLabel(r,env);
  const id = 'row-'+r.id;
  return html`<div>
    <div id=${id} role="option" aria-selected=${sel?'true':'false'} class=${'row '+(r.parent?'child':'')} onClick=${()=>onSel(r.id)} onDoubleClick=${()=>onAct(r.id)}
      aria-label=${PNAME[r.provider]+', '+title(r,env)+', '+statusText(r)+'. Action: '+act.label}>
      <${PGlyph} p=${r.provider} s=${compact?16:20}/>
      <div class="main"><div class="ttl">${title(r,env)} ${isNew?html`<span class="newtag">New</span>`:null} ${r.sample?html`<span class="newtag" style=${{color:'#ffd60a',background:'rgba(255,214,10,.16)'}}>Sample</span>`:null}</div>
        <div class="meta"><${Status} r=${r}/>${compact?null:html`<span class="src">· ${PNAME[r.provider]}${w?' · '+w:''}</span>`}</div></div>
      ${compact?null:html`<button class="info" aria-label=${'Details for '+title(r,env)} aria-expanded=${st.ui.details===r.id} onClick=${e=>{e.stopPropagation(); onInfo(r.id);}}><${Ic} n="info" s=${14}/></button>`}
      <button class="act" tabIndex="-1" onClick=${e=>{e.stopPropagation(); onAct(r.id);}}>${act.label}</button>
    </div>
    ${st.ui.details===r.id?html`<${Details} r=${r} env=${env}/>`:null}
  </div>`;
}
function Notice({n, dispatch}){
  if(!n) return null;
  return html`<div class=${'notice '+(n.tone==='warn'?'warn':'')} role="status"><b>${n.title}</b>${n.body}
    ${n.steps?html`<ol>${n.steps.map((s,i)=>html`<li key=${i}>${s}</li>`)}</ol>`:null}
    <div class="row2"><button class="chip" onClick=${()=>dispatch({type:'DISMISS_NOTICE'})}>OK</button></div></div>`;
}
function SummaryLine({c, light}){
  const parts = [];
  if(c.sessC) parts.push(html`<span class="sumi" key="c"><${Ic} n="bang" s=${12} c="#ffb340"/><b>${c.sessC}</b> ${c.sessC===1?'needs you':'need you'}${c.reqC>c.sessC?html` <span>(${c.reqC} requests)</span>`:''}</span>`);
  if(c.sessP) parts.push(html`<span class="sumi" key="p"><${Ic} n="maybe" s=${12} c=${light?'currentColor':'#e5e5ea'}/><b>${c.sessP}</b> may need you</span>`);
  if(c.fail) parts.push(html`<span class="sumi" key="f"><${Ic} n="warn" s=${12} c="#ff6961"/><b>${c.fail}</b> stopped</span>`);
  if(c.run+c.unk) parts.push(html`<span class="sumi" key="r"><b>${c.run+c.unk}</b> working</span>`);
  if(!parts.length) parts.push(html`<span key="n">Nothing running</span>`);
  return parts;
}

/* list shared by the island panel and the menu bar dropdown */
function showGroupHeaders(o, compact, env){ return !compact && !(env&&(env.privateMode||env.hideWs)) && o.groups.filter(g=>!g.recent&&!g.isNew).length>1 && o.flat.length>3; }
function ActivityList({st, dispatch, o, compact}){
  const env = st.env, ui = st.ui;
  const sel = id=>dispatch({type:'SELECT', id});
  const act = id=>dispatch({type:'ACTIVATE', id});
  const info = id=>dispatch({type:'DETAILS', id});
  const heads = showGroupHeaders(o, compact, env);
  const body = [];
  o.groups.forEach(g=>{
    if(g.recent) body.push(html`<div class="grp" key="recent"><span>Recent</span><button class="chip" onClick=${()=>dispatch({type:'CLEAR_RECENT'})}>Clear</button></div>`);
    else if(g.isNew) body.push(html`<div class="grp" key="new"><span>${g.ws}</span><span>${g.rows.length}</span></div>`);
    else if(heads) body.push(html`<div class="grp" key=${'g'+g.ws}><span>${env.privateMode||env.hideWs?'Workspace':g.ws}</span><span>${g.rows.length}</span></div>`);
    g.rows.forEach(r=>body.push(html`<${Row} key=${r.id} r=${r} st=${st} sel=${ui.sel===r.id} onSel=${sel} onAct=${act} onInfo=${info} isNew=${o.appended.includes(r.id)} compact=${compact}/>`));
  });
  return html`<div>
    <${Notice} n=${ui.notice} dispatch=${dispatch}/>
    ${o.drift?html`<div class="frozenbar"><span>Order paused while you choose</span><button class="chip" onClick=${()=>dispatch({type:'UNFREEZE'})}>Sort now</button></div>`:null}
    ${o.flat.length? body : html`<div class="empty">${st.providers.claude.on||st.providers.codex.on?'Connected · waiting for activity':'No apps connected yet.'}<br/><button class="chip" style=${{marginTop:'10px'}} onClick=${()=>dispatch({type:'ONBOARD', step:'welcome'})}>${st.providers.claude.on||st.providers.codex.on?'Connect another app':'Connect an app'}</button></div>`}
  </div>`;
}

/* ---------- Island geometry by direction ---------- */
function geometry(dir, surface, c, rowsN, flags){
  const N = 185;
  if(flags.fullscreen && surface==='collapsed') return {w:N, h:32, r:10, wl:0, wr:0};
  if(surface==='collapsed'){
    if(dir==='A'){ return (c.attn||flags.fail||flags.lost) ? {w:N+40, h:32, r:10, wl:0, wr:20} : {w:N, h:32, r:10, wl:0, wr:0}; }
    if(dir==='C'){ const any = c.run+c.unk+c.attn+c.fail>0; return any? {w:N+2*96, h:32, r:12, wl:96, wr:96} : {w:N,h:32,r:10,wl:0,wr:0}; }
    const any = c.run+c.unk+c.attn+c.fail>0 || flags.lost;
    if(!any) return {w:N, h:32, r:10, wl:0, wr:0};
    const wr = (c.attn||c.fail||flags.lost) ? 52 : 34;
    return {w:N+2*Math.max(34,wr), h:32, r:12, wl:Math.max(34,wr), wr:Math.max(34,wr)};
  }
  if(surface==='peek'){
    if(dir==='A') return {w:360, h:124, r:22};
    if(dir==='C') return {w:500, h:196, r:22};
    return {w:420, h:176, r:24};
  }
  // expanded
  if(dir==='C') return {w:760, h:560, r:24};
  const rowH = dir==='A'?46:56;
  const extra = (flags.notice?110:0) + (flags.details?120:0) + (flags.drift?30:0) + (flags.groups?24*flags.groups:0) + (flags.recent?30:0);
  const h = Math.min(dir==='A'?420:580, Math.max(200, 38+34+rowsN*rowH+extra+44));
  return {w: dir==='A'?380:460, h, r:24};
}

function CommandCenter({st, dispatch, o, c, listRef}){
  const env = st.env, ui = st.ui;
  const f = ui.filter;
  const visible = o.flat.filter(r=>passFilter(r,f));
  const selRow = o.flat.find(r=>r.id===ui.sel);
  const filters = [['all','All',o.flat.length],['need','Needs you',c.attn],['run','Working',c.run+c.unk],['fail','Stopped',c.fail]];
  const groups = [];
  o.groups.forEach(g=>{ const rs=g.rows.filter(r=>passFilter(r,f)); if(rs.length) groups.push({ws:g.ws, recent:g.recent, isNew:g.isNew, rows:rs}); });
  let idx = 0;
  return html`<div class="cc">
    <div class="lst" role="listbox" tabIndex="0" ref=${listRef} aria-label="Tasks" aria-activedescendant=${ui.sel?'row-'+ui.sel:undefined}>
      <div class="filters" role="group" aria-label="Filter">${filters.map(([k,l,n])=>html`<button key=${k} class="chip" aria-pressed=${f===k} onClick=${()=>dispatch({type:'FILTER',f:k})}>${l} ${n}</button>`)}</div>
      <${Notice} n=${ui.notice} dispatch=${dispatch}/>
      ${o.drift?html`<div class="frozenbar"><span>Order paused while you choose</span><button class="chip" onClick=${()=>dispatch({type:'UNFREEZE'})}>Sort now</button></div>`:null}
      ${groups.map(g=>html`<div key=${'g'+g.ws}>
        <div class="cgrp"><span>${g.recent||g.isNew||!(env.privateMode||env.hideWs)?g.ws:'Workspace'}</span><span>${g.rows.length}</span></div>
        ${g.rows.map(r=>{ idx++; const k=idx; return html`<div key=${r.id} id=${'row-'+r.id} role="option" aria-selected=${ui.sel===r.id?'true':'false'} class=${'crow '+(r.parent?'child':'')}
          onClick=${()=>dispatch({type:'SELECT',id:r.id})} onDoubleClick=${()=>dispatch({type:'ACTIVATE',id:r.id})} aria-label=${PNAME[r.provider]+', '+title(r,env)+', '+statusText(r)+'. Action: '+action(r).label}>
          <span class="k">${k<=9?k:''}</span><${PGlyph} p=${r.provider} s=${16}/>
          <span class="n">${r.parent?'↳ ':''}${title(r,env)}${o.appended.includes(r.id)?html` <span class="newtag">New</span>`:null}</span>
          <${Status} r=${r}/><span class="dt">${action(r).label}</span></div>`; })}
      </div>`)}
      ${!visible.length?html`<div class="empty">Nothing in this filter</div>`:null}
    </div>
    <div class="side">${selRow ? html`
      <h5>${title(selRow,env)}</h5>
      <div style=${{marginBottom:'8px'}}><${Status} r=${selRow}/></div>
      <${Details} r=${selRow} env=${env}/>
      <button class="ib" style=${{marginTop:'8px',background:'#0a84ff'}} onClick=${()=>dispatch({type:'ACTIVATE',id:selRow.id})}>${action(selRow).label} ↩</button>`
      : html`<div style=${{color:'#8e8e93'}}>Select a task to see where it runs and how sure SwarmIsland is.</div>`}
      <div style=${{marginTop:'14px',color:'#8e8e93',lineHeight:1.6}}><kbd class="kbd">1</kbd>–<kbd class="kbd">9</kbd> select · <kbd class="kbd">F</kbd> filter<br/><kbd class="kbd">↩</kbd> open · <kbd class="kbd">esc</kbd> close</div>
    </div>
  </div>`;
}

/* ---------- Everyday icons (original line glyphs) ---------- */
function Ic2(n, p, c){
  switch(n){
    case 'music': return html`<svg ...${p}><path d="M6 12V3.6l7-1.4v8.4"/><circle cx="4.3" cy="12" r="1.8"/><circle cx="11.3" cy="10.6" r="1.8"/></svg>`;
    case 'tray': return html`<svg ...${p}><path d="M2 9.5 3.8 3.5h8.4L14 9.5v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/><path d="M2 9.5h3.4l1 1.5h3.2l1-1.5H14"/></svg>`;
    case 'share': return html`<svg ...${p}><path d="M8 10V2M5.2 4.6 8 1.8l2.8 2.8M5 7H3.5v7h9V7H11"/></svg>`;
    case 'cal': return html`<svg ...${p}><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5 1.6v2.8M11 1.6v2.8"/></svg>`;
    case 'timer': return html`<svg ...${p}><circle cx="8" cy="9" r="5.5"/><path d="M8 9V6.2M6.4 1.6h3.2M12.4 4.4l1-1"/></svg>`;
    case 'bolt': return html`<svg ...${p}><path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" fill=${c} stroke="none"/></svg>`;
    case 'grid': return html`<svg ...${p}><rect x="2" y="2" width="5" height="5" rx="1.4"/><rect x="9" y="2" width="5" height="5" rx="1.4"/><rect x="2" y="9" width="5" height="5" rx="1.4"/><rect x="9" y="9" width="5" height="5" rx="1.4"/></svg>`;
    case 'sun': return html`<svg ...${p}><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg>`;
    case 'cloud': return html`<svg ...${p}><path d="M4.5 12.5h7a2.8 2.8 0 0 0 .3-5.6A4 4 0 0 0 4.2 7.6a2.5 2.5 0 0 0 .3 4.9z"/></svg>`;
    case 'globe': return html`<svg ...${p}><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c2 2 2 10.4 0 12.4M8 1.8c-2 2-2 10.4 0 12.4"/></svg>`;
    case 'cam': return html`<svg ...${p}><rect x="1.5" y="4.5" width="9" height="7" rx="1.6"/><path d="m10.5 7 4-2v6l-4-2"/></svg>`;
    case 'play': return html`<svg ...${p}><path d="M5 3v10l8-5z" fill=${c} stroke="none"/></svg>`;
    case 'pause': return html`<svg ...${p}><rect x="4" y="3" width="2.6" height="10" rx=".8" fill=${c} stroke="none"/><rect x="9.4" y="3" width="2.6" height="10" rx=".8" fill=${c} stroke="none"/></svg>`;
    case 'next': return html`<svg ...${p}><path d="M3 3.5v9l6.5-4.5z" fill=${c} stroke="none"/><path d="M12.5 3.5v9" stroke-width="2"/></svg>`;
    case 'prev': return html`<svg ...${p}><path d="M13 3.5v9L6.5 8z" fill=${c} stroke="none"/><path d="M3.5 3.5v9" stroke-width="2"/></svg>`;
    case 'airdrop': return html`<svg ...${p}><path d="M4 11.5a5 5 0 1 1 8 0M5.9 9.8a2.6 2.6 0 1 1 4.2 0"/><circle cx="8" cy="8" r="1" fill=${c} stroke="none"/></svg>`;
    case 'copy': return html`<svg ...${p}><rect x="5" y="5" width="8.5" height="9" rx="1.6"/><path d="M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2H10"/></svg>`;
    case 'pin': return html`<svg ...${p}><path d="M6 2h4l-.6 4 2.6 2.4H4L6.6 6zM8 8.4V14"/></svg>`;
    case 'doc': return html`<svg ...${p}><path d="M4 1.8h5.2L12.5 5v9.2H4z"/><path d="M9 1.8V5h3.5M6 8h4.5M6 10.6h4.5"/></svg>`;
    case 'folder': return html`<svg ...${p}><path d="M1.8 4.2a1 1 0 0 1 1-1h3.4l1.4 1.6h5.6a1 1 0 0 1 1 1v6.6a1 1 0 0 1-1 1H2.8a1 1 0 0 1-1-1z"/></svg>`;
    case 'image': return html`<svg ...${p}><rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.8"/><path d="m2.5 11.5 3.5-3.6 2.6 2.4 2-1.8 3 3"/><circle cx="10.6" cy="5.8" r="1"/></svg>`;
    case 'link': return html`<svg ...${p}><path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2.3-2.3a2.6 2.6 0 0 0-3.7-3.7l-.9.9M9.2 6.8a2.6 2.6 0 0 0-3.7 0L3.2 9.1a2.6 2.6 0 0 0 3.7 3.7l.9-.9"/></svg>`;
    case 'note': return html`<svg ...${p}><rect x="2.5" y="2" width="11" height="12" rx="2"/><path d="M5 5.5h6M5 8h6M5 10.5h3.5"/></svg>`;
    case 'plus': return html`<svg ...${p}><path d="M8 3v10M3 8h10"/></svg>`;
    case 'hp': return html`<svg ...${p}><path d="M2.5 10V8a5.5 5.5 0 0 1 11 0v2"/><rect x="2" y="9.5" width="3" height="4.5" rx="1.2"/><rect x="11" y="9.5" width="3" height="4.5" rx="1.2"/></svg>`;
    case 'battery': return html`<svg ...${p}><rect x="1.5" y="4.5" width="11.5" height="7" rx="2"/><path d="M14.5 7v2"/><rect x="3" y="6" width="3" height="4" rx=".8" fill=${c} stroke="none"/></svg>`;
    case 'mail': return html`<svg ...${p}><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.8"/><path d="m2.4 4.2 5.6 4.4 5.6-4.4"/></svg>`;
    case 'bars': return html`<svg ...${p}><path d="M3.5 12.5v-4M6.5 12.5v-8M9.5 12.5v-6M12.5 12.5v-3" stroke-width="1.8"/></svg>`;
    case 'back': return html`<svg ...${p}><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>`;
    case 'more': return html`<svg ...${p}><circle cx="3.5" cy="8" r="1.1" fill=${c} stroke="none"/><circle cx="8" cy="8" r="1.1" fill=${c} stroke="none"/><circle cx="12.5" cy="8" r="1.1" fill=${c} stroke="none"/></svg>`;
    case 'vol': return html`<svg ...${p}><path d="M2.5 6h2.5l3-2.5v9L5 10H2.5z"/><path d="M10.5 5.8a3 3 0 0 1 0 4.4M12.2 4.2a5.4 5.4 0 0 1 0 7.6"/></svg>`;
    case 'open': return html`<svg ...${p}><path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v3.5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3.5"/></svg>`;
    case 'trash': return html`<svg ...${p}><path d="M2.5 4.2h11M6 4V2.5h4V4M4 4.2l.7 9.3h6.6l.7-9.3"/></svg>`;
    case 'home': return html`<svg ...${p}><path d="M2.5 7.2 8 2.5l5.5 4.7V13a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1z"/></svg>`;
    case 'video': return html`<svg ...${p}><rect x="1.5" y="4" width="9.5" height="8" rx="2"/><path d="m11 7 3.5-2v6L11 9"/></svg>`;
  }
  return null;
}
function Art({idx, s=40, r=8}){
  const tr = TRACKS[idx]||TRACKS[0]; const [bg, fg, k] = tr.art; const id='g'+idx+'-'+s;
  let shape;
  if(k==='sun') shape = html`<circle cx="20" cy="23" r="9" fill=${fg}/><rect x="0" y="25" width="40" height="15" fill=${bg} opacity=".92"/><path d="M4 29h32M8 33.5h24M13 37.5h14" stroke=${fg} stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
  else if(k==='arc') shape = html`<path d="M6 34a18 18 0 0 1 28-15" stroke=${fg} stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="29" cy="13" r="4" fill=${fg}/>`;
  else if(k==='dots') shape = [0,1,2].map(i=>[0,1,2].map(j=>html`<circle key=${i+'-'+j} cx=${10+j*10} cy=${10+i*10} r=${2+((i+j)%3)} fill=${fg} opacity=${.5+.2*((i*j)%3)}/>`));
  else if(k==='stripes') shape = [0,1,2,3].map(i=>html`<rect key=${i} x="0" y=${6+i*8} width="40" height="3" fill=${fg} opacity=${1-i*.18} transform="rotate(-18 20 20)"/>`);
  else if(k==='ring') shape = html`<circle cx="20" cy="20" r="11" stroke=${fg} stroke-width="4" fill="none"/><circle cx="20" cy="20" r="3" fill=${fg}/>`;
  else shape = [0,1,2,3].map(i=>html`<rect key=${i} x=${6+(i%2)*15} y=${6+Math.floor(i/2)*15} width="13" height="13" rx="3" fill=${fg} opacity=${.45+i*.15}/>`);
  return html`<svg width=${s} height=${s} viewBox="0 0 40 40" aria-hidden="true" style=${{borderRadius:r+'px', flex:'none', display:'block'}}><defs><linearGradient id=${id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color=${bg}/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs><rect width="40" height="40" fill=${bg}/><rect width="40" height="40" fill=${'url(#'+id+')'}/>${shape}</svg>`;
}
function Ring({f, s=16, c='#ff9f0a', w=2.4}){
  const r = (s-w)/2, C = 2*Math.PI*r, v = Math.max(0, Math.min(1, f));
  return html`<svg width=${s} height=${s} viewBox=${'0 0 '+s+' '+s} aria-hidden="true" style=${{flex:'none',transform:'rotate(-90deg)'}}><circle cx=${s/2} cy=${s/2} r=${r} stroke="rgba(255,255,255,.2)" stroke-width=${w} fill="none"/><circle cx=${s/2} cy=${s/2} r=${r} stroke=${c} stroke-width=${w} fill="none" stroke-dasharray=${C} stroke-dashoffset=${C*(1-v)} stroke-linecap="round"/></svg>`;
}
function FileIcon({it, s=30}){
  const ic = it.kind==='folder'?'folder':it.kind==='url'?'link':it.kind==='text'?'note':(it.kind==='image'||it.kind==='screenshot')?'image':'doc';
  const col = {pdf:'#ff6b5e', xlsx:'#34c759', png:'#64d2ff', jpg:'#ffd60a'}[it.ext]||'#c7c7cc';
  return html`<span class="ficon" style=${{width:s,height:s}}><${Ic} n=${ic} s=${s*.72} c=${it.state&&it.state!=='ok'?'#8e8e93':col}/>${it.ext?html`<em>${it.ext.toUpperCase()}</em>`:null}</span>`;
}

/* ---------- v3: one anchored island ---------- */
const SURF_TITLE = {home:'Home', shelf:'Shelf', timer:'Timer', ai:'Assistants', today:'Today', more:'More', notes:'Notes and reminders', weather:'Weather and clocks', mirror:'Camera check'};
const SURF_PARENT = {notes:'more', weather:'more', mirror:'more', today:'more'};
const camW = vp => vp.w < 700 ? 150 : 180;
const B = ({cls, label, onClick, children, disabled, id, pressed, title, kind})=> html`<button id=${id} class=${'sb '+(kind||'')+' '+(cls||'')} aria-label=${label} title=${title||label} aria-pressed=${pressed} disabled=${disabled} onClick=${e=>{ e.stopPropagation(); onClick && onClick(e); }}>${children}</button>`;

function aiLabel(c){
  if(c.sessC) return c.sessC+(c.sessC===1?' task needs you':' tasks need you');
  if(c.sessP) return c.sessP+' may need you';
  if(c.fail) return c.fail+' stopped';
  if(c.run+c.unk) return (c.run+c.unk)+' working';
  return 'Assistants';
}
function timerLabel(L, now){
  const T = L.timer; if(!T) return 'Timer';
  if(T.paused!=null) return T.kind+' paused';
  if(T.deadline<=now) return T.kind+' finished';
  return T.kind+' until '+hm(T.deadline);
}
function compactOf(st, a, now){
  const L = st.life;
  const I = (n,c)=>html`<${Ic} n=${n} s=${15} c=${c}/>`;
  switch(a.kind){
    case 'media': { const tr = TRACKS[L.media.idx]; return {l:html`<${Art} idx=${L.media.idx} s=${20} r=${5}/>`, r:I(L.media.playing?'bars':'pause','#d1d1d6'), say:tr.t+', '+(L.media.playing?'playing':'paused'), t:tr.t, sub:tr.a}; }
    case 'meeting': case 'later': return {l:I('cal','#6cb4ff'), r:html`<span class="si-cv">${fmt(a.ev.s)}</span>`, say:evTitle(st,a.ev)+' at '+fmt(a.ev.s), t:evTitle(st,a.ev), sub:fmt(a.ev.s)+(a.ev.app?' · '+a.ev.app:'')};
    case 'inmeeting': case 'inprogress': return {l:I('video','#6cb4ff'), r:html`<span class="si-cv">Now</span>`, say:evTitle(st,a.ev)+', in progress', t:evTitle(st,a.ev), sub:(a.kind==='inmeeting'?'You joined':'Started '+fmt(a.ev.s))+(a.ev.app?' · '+a.ev.app:'')};
    case 'timer': { const T=a.T; return {l:I('timer','#ffb340'), r:html`<span class="si-cv">${T.paused!=null?'Paused':hm(T.deadline)}</span>`, say:T.kind+(T.paused!=null?' timer paused':' timer until '+hm(T.deadline)), t:T.kind+(T.paused!=null?' paused':' until '+hm(T.deadline)), sub:T.paused!=null?mmss(T.paused)+' left':'Ends '+hm(T.deadline)}; }
    case 'timerdone': return {l:I('check','#63d978'), r:html`<span class="si-cv">Done</span>`, say:a.T.kind+' finished', t:a.T.kind+' finished', sub:'Start a break or dismiss'};
    case 'ai': { const n = a.c.sessC || a.c.sessP || (a.c.run+a.c.unk); return {l:I('swarm', a.c.sessC?'#ffb340':'#d1d1d6'), r:html`<span class="si-cv">${n}</span>`, say:aiLabel(a.c), t:aiLabel(a.c), sub:'Assistants'}; }
    case 'aifail': return {l:I('warn','#ff6961'), r:html`<span class="si-cv">${a.rows.length}</span>`, say:a.rows.length+' assistant task stopped', t:a.rows.length+' assistant task stopped', sub:'Open to review'};
    case 'shelf': return {l:I('tray','#d1d1d6'), r:html`<span class="si-cv">${L.shelf.length}</span>`, say:L.shelf.length+' on Shelf', t:'Shelf', sub:L.shelf.length+(L.shelf.length===1?' item':' items')};
    case 'hud': return {l:I(a.hud.icon||'bolt', a.hud.icon==='bolt'?'#63d978':'#fff'), r:html`<span class="si-cv">${a.hud.sub}</span>`, say:a.hud.title+' '+a.hud.sub, t:a.hud.title, sub:a.hud.sub};
  }
  return null;
}

function Island({st, dispatch, t, vp, panelRef}){
  const env = st.env, L = st.life, ui = st.ui, now = nowS(st, t);
  const cam = camW(vp);
  const open = ui.surface==='expanded';
  const acts = activities(st, t);
  const pick = compactPick(st, acts)[0];
  const uh = !open && L.hud && L.hud.user && L.hud.until > t && !L.drag ? L.hud : null;
  const mode = L.drag && L.drag.src==='desk' ? 'drop' : open ? 'open' : uh ? 'hud' : ui.surface==='peek' ? 'peek' : pick ? 'compact' : 'idle';
  const hov = useRef(null);
  const inner = useRef(null);
  const [h, setH] = useState(32);
  useLayoutEffect(()=>{ const el = inner.current; if(!el) return; const nh = Math.ceil(el.offsetHeight); if(Math.abs(nh-h)>1) setH(nh); });
  useEffect(()=>()=>clearTimeout(hov.current), []);
  useEffect(()=>{ const el = inner.current; if(!el || typeof ResizeObserver==='undefined') return; const ro = new ResizeObserver(()=>{ const nh = Math.ceil(el.offsetHeight); setH(x=>Math.abs(x-nh)>1?nh:x); }); ro.observe(el); return ()=>ro.disconnect(); }, []);
  const openW = Math.min(520, vp.w-24);
  const side = 52;
  const w = mode==='open' ? openW : mode==='drop' ? Math.min(380, vp.w-24) : (mode==='peek'||mode==='hud') ? Math.min(360, vp.w-24) : mode==='compact' ? cam+side*2 : cam;
  const height = (mode==='compact'||mode==='idle') ? 32 : h;
  const cp = pick ? compactOf(st, pick, now) : null;
  const enter = ()=>{ if(mode!=='compact' && mode!=='idle') return; clearTimeout(hov.current); hov.current = setTimeout(()=>dispatch({type:'PEEK'}), 180); };
  const leave = ()=>{ clearTimeout(hov.current); if(ui.surface==='peek') dispatch({type:'UNPEEK'}); };
  const clickable = mode!=='open' && mode!=='drop';
  const label = 'SwarmIsland'+(cp?'. '+cp.say:'')+'. Opens Home.';
  let body = null;
  if(mode==='compact') body = html`<div class="si-crow" style=${{height:32}}><span class="si-side" style=${{width:side}}>${cp.l}</span><span style=${{width:cam}}></span><span class="si-side r" style=${{width:side}}>${cp.r}</span></div>`;
  else if(mode==='peek'){ const x = cp || {t:'SwarmIsland', sub:'Music, meetings, files and timers'}; body = html`<div class="si-band"></div><div class="si-peek"><div class="si-pt">${x.t}</div><div class="si-ps">${x.sub} · Click to open</div></div>`; }
  else if(mode==='hud') body = html`<div class="si-band"></div><div class="si-peek hud" role="status"><span class="si-hi"><${Ic} n=${uh.icon||'check'} s=${16} c="#63d978"/></span><div><div class="si-pt">${uh.title}</div>${uh.sub?html`<div class="si-ps">${uh.sub}</div>`:null}</div></div>`;
  else if(mode==='drop') body = html`<div class="si-band"></div><div class=${'si-drop '+(L.drag.zone==='shelf'?'on':'')} data-zone="shelf"><${Ic} n="tray" s=${20}/><div><div class="si-pt">Keep in Shelf</div><div class="si-ps">Saves a reference. Nothing is sent.</div></div></div>`;
  else if(mode==='open'){ const v = ui.view||'home';
    body = html`<div class="si-band">${v!=='home'?html`<button class="sb plain si-back" onClick=${e=>{e.stopPropagation(); dispatch({type:'LIFE',op:'view',v:SURF_PARENT[v]||'home'});}} aria-label=${'Back to '+(SURF_PARENT[v]?'More':'Home')} title=${'Back to '+(SURF_PARENT[v]?'More':'Home')+' (⌘[)'} aria-keyshortcuts="Meta+BracketLeft"><${Ic} n="back" s=${14}/>${SURF_PARENT[v]?'More':'Home'}</button>`:null}</div>
      <div class="si-panel" role="dialog" aria-label=${'SwarmIsland, '+SURF_TITLE[v]} tabIndex="-1" ref=${panelRef}><${PanelBody} st=${st} dispatch=${dispatch} t=${t} narrow=${openW<480} tiny=${openW<380}/></div>`; }
  return html`<div class="si" data-mode=${mode} style=${{width:w, height}}
      onPointerEnter=${enter} onPointerLeave=${leave}
      onClick=${clickable?()=>{ clearTimeout(hov.current); dispatch({type:'EXPAND'}); }:null}
      role=${clickable?'button':null} tabIndex=${clickable?0:null} aria-label=${clickable?label:null}
      onKeyDown=${clickable?(e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); dispatch({type:'EXPAND'}); } }):null}>
    <div class="si-clip"><div class="si-in" ref=${inner} style=${{width:w}}>${body}</div></div></div>`;
}

/* ---------- Panel body, shared by the island and the menu bar popover ---------- */
function PanelBody({st, dispatch, t, narrow, tiny}){
  const v = st.ui.view||'home';
  const p = {st, dispatch, t, narrow, tiny};
  if(v==='shelf') return html`<${ShelfSurface} ...${p}/>`;
  if(v==='timer') return html`<${TimerSurface} ...${p}/>`;
  if(v==='ai') return html`<${AISurface} ...${p}/>`;
  if(v==='today') return html`<${TodaySurface} ...${p}/>`;
  if(v==='more') return html`<${MoreSurface} ...${p}/>`;
  if(v==='notes') return html`<${NotesSurface} ...${p}/>`;
  if(v==='weather') return html`<${WeatherSurface} ...${p}/>`;
  if(v==='mirror') return html`<${MirrorSurface} ...${p}/>`;
  return html`<${HomeSurface} ...${p}/>`;
}
const go = (dispatch, v)=>dispatch({type:'LIFE', op:'view', v});
const life = (dispatch, op, x)=>dispatch(Object.assign({type:'LIFE', op}, x||{}));

function MusicBlock({st, dispatch}){
  const L = st.life, M = L.media;
  if(!L.modules.media) return null;
  if(!M) return html`<div class="si-music"><span class="si-art0"><${Ic} n="music" s=${22} c="#8e8e93"/></span>
    <div class="si-mtxt"><div class="si-t">Not playing</div><div class="si-s">Music and podcasts appear here</div>
      <div class="si-ctl"><button class="sb" onClick=${e=>{e.stopPropagation(); life(dispatch,'mstart',{idx:0});}}><${Ic} n="play" s=${12}/>Play Evening Walk</button></div></div></div>`;
  const tr = TRACKS[M.idx], siblings = TRACKS.filter(x=>x.p===tr.p).length;
  return html`<div class="si-music" role="group" aria-label="Now playing">
    <${Art} idx=${M.idx} s=${60} r=${12}/>
    <div class="si-mtxt"><div class="si-t" title=${tr.t}>${tr.t}</div><div class="si-s">${tr.a}${tr.p!=='Music'?' · '+tr.p:''}</div>
      <div class="si-ctl">
        ${siblings>1?html`<${B} kind="ic" label="Previous track" onClick=${()=>life(dispatch,'mprev')}><${Ic} n="prev" s=${14}/><//>`:null}
        <${B} kind="ic play" id="si-play" label=${M.playing?'Pause':'Play'} onClick=${()=>life(dispatch,'mtoggle')}><${Ic} n=${M.playing?'pause':'play'} s=${16}/><//>
        ${siblings>1?html`<${B} kind="ic" label="Next track" onClick=${()=>life(dispatch,'mnext')}><${Ic} n="next" s=${14}/><//>`:null}
      </div></div></div>`;
}
function MeetingBlock({st, dispatch, t}){
  const L = st.life; if(!L.modules.calendar) return null;
  const now = nowS(st, t);
  if(L.perms.calendar!=='granted') return html`<div class="si-meet"><div class="si-t">Meetings</div><div class="si-s">${L.perms.calendar==='denied'?'Calendar access is off':'See your next meeting here'}</div>
    <div class="si-ctl"><button class="sb" onClick=${e=>{e.stopPropagation(); life(dispatch,'askperm',{perm:'calendar'});}}>Show meetings</button></div></div>`;
  const nx = nextMeetings(L, now)[0];
  if(!nx) return html`<div class="si-meet"><div class="si-t">No more meetings</div><div class="si-s">Your calendar is clear today</div></div>`;
  const joined = L.joined===nx.id;
  const started = nx.s*60 <= now;
  const where = nx.app || nx.loc || 'No meeting link';
  return html`<div class="si-meet" role="group" aria-label="Next meeting">
    <div class="si-t" title=${evTitle(st,nx)}>${evTitle(st,nx)}</div>
    <div class="si-s">${joined?'In meeting · '+nx.app:(started?'Started '+fmt(nx.s):fmt(nx.s))+' · '+where}</div>
    <div class="si-ctl">${joined ? html`<button class="sb" onClick=${e=>{e.stopPropagation(); dispatch({type:'FOCUS',app:'Meeting'}); dispatch({type:'COLLAPSE',restore:false});}}>Show meeting</button>`
      : nx.app ? html`<button class="sb primary" id="si-join" onClick=${e=>{e.stopPropagation(); life(dispatch,'join',{id:nx.id});}}>Join</button>`
      : html`<button class="sb" onClick=${e=>{e.stopPropagation(); go(dispatch,'today'); dispatch({type:'UI',patch:{sheet:'event:'+nx.id}});}}>View event</button>`}</div></div>`;
}
function HomeSurface({st, dispatch, t, narrow, tiny}){
  const L = st.life, M = L.modules, now = nowS(st, t);
  const T = L.timer, done = T && T.paused==null && T.deadline<=now;
  const c = counts(view(st));
  const music = html`<${MusicBlock} st=${st} dispatch=${dispatch}/>`;
  const meet = html`<${MeetingBlock} st=${st} dispatch=${dispatch} t=${t}/>`;
  const both = M.media && M.calendar;
  const navBtn = (k, icon, text, extra)=>html`<button key=${k} class=${'sb nav '+(extra||'')} onClick=${e=>{e.stopPropagation(); go(dispatch,k);}}><${Ic} n=${icon} s=${14}/><span>${text}</span></button>`;
  return html`<div class="si-home">
    ${(M.media||M.calendar)?html`<div class=${'si-main '+(narrow?'stack':'')}>${music}${both?html`<i class="si-div" aria-hidden="true"></i>`:null}${meet}</div>`:html`<div class="si-main"><div class="si-s">Nothing to show. Turn on music, meetings and more in Settings.</div></div>`}
    ${done?html`<div class="si-note" role="status"><${Ic} n="check" s=${14} c="#63d978"/><span>${T.kind} finished</span><span class="sp"></span>
      ${T.kind==='Focus'?html`<button class="sb primary" onClick=${e=>{e.stopPropagation(); life(dispatch,'tstart',{dur:300,kind:'Break'});}}>Start break</button>`:null}
      <button class="sb" onClick=${e=>{e.stopPropagation(); life(dispatch,'tack');}}>Dismiss</button></div>`:null}
    <nav class="si-nav" aria-label="SwarmIsland sections">
      ${M.shelf?navBtn('shelf','tray', L.shelf.length?'Shelf · '+L.shelf.length:'Shelf'):null}
      ${navBtn('timer','timer', T&&!done?timerLabel(L,now):'Timer', T&&!done?'live':'')}
      ${M.ai?navBtn('ai','swarm', aiLabel(c), c.sessC?'attn':''):null}
      <span class="sp"></span>
      ${navBtn('more','more','More')}
      ${(narrow||(M.ai&&T))?null:html`<button class="sb nav" onClick=${e=>{e.stopPropagation(); dispatch({type:'SETTINGS',tab:'general'});}}><${Ic} n="gear" s=${14}/><span>Settings</span></button>`}
    </nav></div>`;
}

function ShelfSurface({st, dispatch}){
  const L = st.life, items = L.shelf, pv = priv(st);
  const [sel, setSel] = useState(null);
  if(st.ui.sheet==='share' && L.share){ const S = L.share, it = S.item;
    return html`<div class="si-sheet" role="group" aria-label="Share">
      <h2 class="si-h">${S.step==='sent'?'Sent':'Share “'+fileName(st,it)+'”'}</h2>
      ${S.step==='sent' ? html`<p class="si-s">Sent to ${RECIPIENTS.find(r=>r.id===S.to).n}. This is a simulation, so nothing left your Mac.</p>
        <div class="si-acts"><span class="sp"></span><button class="sb primary" onClick=${()=>life(dispatch,'shareclose')}>Done</button></div>`
      : html`<p class="si-s">Choose who receives it. Nothing is sent until you press Send.</p>
        <div class="si-list" role="radiogroup" aria-label="Recipient">${RECIPIENTS.map(r=>html`<button key=${r.id} role="radio" aria-checked=${S.to===r.id} class="si-li pick" onClick=${()=>life(dispatch,'shareto',{to:r.id})}><span class="radio" aria-hidden="true"></span><span>${r.n}</span></button>`)}</div>
        <div class="si-acts"><button class="sb" onClick=${()=>life(dispatch,'shareclose')}>Cancel</button><span class="sp"></span><button class="sb primary" disabled=${!S.to} onClick=${()=>life(dispatch,'sharesend')}>Send</button></div>`}
    </div>`; }
  return html`<div>
    <h2 class="si-h">Shelf<span class="si-hs">Files you are moving. SwarmIsland keeps a reference, never a copy.</span></h2>
    ${items.length ? html`<div class="si-list" role="list">${items.map((it,i)=>{ const bad = it.state!=='ok';
      return html`<div key=${it.id} role="listitem" class=${'si-file '+(bad?'bad':'')}>
        <span class="si-thumb" onPointerDown=${e=>!bad && window.__beginDrag && window.__beginDrag(e, it, 'shelf')} title=${bad?'':'Drag into a window'}>${pv?html`<${Ic} n="doc" s=${20} c="#8e8e93"/>`:html`<${FileIcon} it=${it} s=${32}/>`}</span>
        <div class="si-ft"><div class="si-t sm">${fileName(st,it)}</div><div class="si-s">${bad?(it.state==='missing'?'File unavailable. It was moved or deleted.':'Folder access not allowed'):(it.ext?it.ext.toUpperCase():it.kind==='folder'?'Folder':'Link')+' · '+it.size}</div></div>
        ${bad ? html`<button class="sb" data-item onClick=${()=>life(dispatch,'unstage',{id:it.id})}>Remove from Shelf</button>`
          : html`<button class="sb" data-item onClick=${()=>life(dispatch,'insert',{id:it.id, win:'Pages'})}>Insert</button>
            <button class="sb" onClick=${()=>life(dispatch,'share',{item:it, step:'airdrop'})}>Share…</button>
            <${B} kind="ic sep" label=${'Remove '+fileName(st,it)+' from Shelf'} onClick=${()=>life(dispatch,'unstage',{id:it.id})}><${Ic} n="trash" s=${14}/><//>`}
      </div>`; })}</div>`
    : html`<div class="si-empty"><${Ic} n="tray" s=${22} c="#8e8e93"/><div><div class="si-t sm">Drop a file on the notch to keep it here</div><div class="si-s">Or try it with a sample screenshot.</div></div><button class="sb" onClick=${()=>life(dispatch,'addsample')}>Add sample file</button></div>`}
    ${L.removed?html`<div class="si-note" role="status"><span>Removed “${fileName(st,L.removed.item)}”. The original file is unchanged.</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'undoremove')}>Undo</button></div>`:null}
  </div>`;
}

function TimerSurface({st, dispatch, t}){
  const L = st.life, T = L.timer, now = nowS(st, t);
  const [mins, setMins] = useState(15);
  if(st.ui.sheet==='custom') return html`<div class="si-sheet" role="group" aria-label="Custom timer">
    <h2 class="si-h">Custom timer</h2>
    <div class="si-step"><${B} kind="ic" label="Decrease by 5 minutes" disabled=${mins<=5} onClick=${()=>setMins(Math.max(5,mins-5))}>−<//>
      <label class="si-num"><input id="si-mins" type="number" min="1" max="180" value=${mins} onChange=${e=>setMins(Math.max(1,Math.min(180,+e.target.value||1)))} aria-label="Minutes"/><span>min</span></label>
      <${B} kind="ic" label="Increase by 5 minutes" disabled=${mins>=180} onClick=${()=>setMins(Math.min(180,mins+5))}>+<//></div>
    <div class="si-acts"><button class="sb" onClick=${()=>dispatch({type:'UI',patch:{sheet:null}})}>Cancel</button><span class="sp"></span><button class="sb primary" onClick=${()=>{ life(dispatch,'tstart',{dur:mins*60, kind:'Timer'}); dispatch({type:'UI',patch:{sheet:null}}); }}>Start ${mins} min</button></div></div>`;
  if(T){ const done = T.paused==null && T.deadline<=now; const rem = T.paused!=null ? T.paused : T.deadline-now;
    return html`<div>
      <h2 class="si-h">${T.kind}</h2>
      <div class="si-timer">
        <div class="si-big" aria-live="off">${done?'0:00':mmss(rem)}</div>
        <div class="si-s">${done?'Finished at '+hm(T.deadline):T.paused!=null?'Paused':'Ends at '+hm(T.deadline)}</div>
      </div>
      <div class="si-acts">${done ? html`${T.kind==='Focus'?html`<button class="sb primary" onClick=${()=>life(dispatch,'tstart',{dur:300,kind:'Break'})}>Start break · 5 min</button>`:null}<button class="sb" onClick=${()=>life(dispatch,'tack')}>Dismiss</button>`
        : html`<button class="sb primary" id="si-tpause" onClick=${()=>life(dispatch, T.paused!=null?'tresume':'tpause')}>${T.paused!=null?'Resume':'Pause'}</button>
          <span class="sp"></span><button class="sb quiet" onClick=${()=>life(dispatch,'tend')}>End timer</button>`}</div>
    </div>`; }
  return html`<div>
    <h2 class="si-h">Timer</h2>
    <div class="si-presets">
      <button class="sb primary big" id="si-focus" onClick=${()=>life(dispatch,'tstart',{dur:1500,kind:'Focus'})}><${Ic} n="timer" s=${16}/>Focus · 25 min</button>
      <button class="sb big" onClick=${()=>life(dispatch,'tstart',{dur:300,kind:'Break'})}>Break · 5 min</button>
      <button class="sb big" onClick=${()=>dispatch({type:'UI',patch:{sheet:'custom'}})}>Custom…</button></div>
    ${L.endedTimer?html`<div class="si-note" role="status"><span>${L.endedTimer.kind} timer ended</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'tundo')}>Undo</button></div>`:null}
  </div>`;
}

function AISurface({st, dispatch}){
  const o = ordered(st), c = counts(o.rows);
  return html`<div>
    <h2 class="si-h">Assistants<span class="si-hs"><${SummaryLine} c=${c}/></span></h2>
    <div class="si-ai" role="listbox" aria-label="Assistant tasks" aria-activedescendant=${st.ui.sel?'row-'+st.ui.sel:null}><${ActivityList} st=${st} dispatch=${dispatch} o=${o}/></div>
    <p class="si-foot">SwarmIsland shows status and opens the right place. It never answers or approves for you.</p>
  </div>`;
}

function TodaySurface({st, dispatch, t}){
  const L = st.life, now = nowS(st, t);
  const evs = L.events.filter(e=>!e.dupOf).sort((a,b)=>a.s-b.s);
  const sh = st.ui.sheet && st.ui.sheet.startsWith('event:') ? L.events.find(e=>e.id===st.ui.sheet.slice(6)) : null;
  if(L.perms.calendar!=='granted') return html`<div><h2 class="si-h">Today</h2><div class="si-empty"><div class="si-s">Allow calendar access to see today’s meetings. SwarmIsland never changes events.</div><button class="sb" onClick=${()=>life(dispatch,'askperm',{perm:'calendar'})}>Show meetings</button></div></div>`;
  if(sh){ const ov = overlaps(L, sh);
    return html`<div class="si-sheet" role="group" aria-label="Event details">
      <h2 class="si-h">${evTitle(st,sh)}</h2>
      <dl class="si-dl"><dt>Time</dt><dd>${fmt(sh.s)} to ${fmt(sh.s+sh.d)}</dd><dt>Where</dt><dd>${sh.app?sh.app+' (online)':sh.loc||'Not set'}${sh.app&&sh.loc?' · '+sh.loc:''}</dd>
        ${ov.length?html`<dt>Overlaps</dt><dd>${ov.map(x=>evTitle(st,x)+' at '+fmt(x.s)).join(', ')}</dd>`:null}
        ${!sh.app?html`<dt>Link</dt><dd>This event has no meeting link</dd>`:null}</dl>
      <div class="si-acts"><button class="sb" onClick=${()=>dispatch({type:'UI',patch:{sheet:null}})}>Close</button><span class="sp"></span>${sh.app?html`<button class="sb primary" onClick=${()=>life(dispatch,'join',{id:sh.id})}>Join</button>`:null}</div></div>`; }
  const dups = L.events.filter(e=>e.dupOf).length;
  return html`<div><h2 class="si-h">Today<span class="si-hs">${DAY_LONG}</span></h2>
    <div class="si-list" role="list">${evs.map(e=>{ const past = (e.s+e.d)*60<=now; return html`<div key=${e.id} role="listitem" class=${'si-ev '+(past?'past':'')}>
      <span class="si-evt">${fmt(e.s)}</span><div class="si-ft"><div class="si-t sm">${evTitle(st,e)}</div><div class="si-s">${e.app||e.loc||'No location'}${overlaps(L,e).length?' · overlaps':''}</div></div>
      ${past?null:html`<button class="sb" data-item onClick=${()=>dispatch({type:'UI',patch:{sheet:'event:'+e.id}})}>${e.app?'Details':'View event'}</button>`}</div>`; })}</div>
    ${dups?html`<p class="si-foot">${dups} duplicate invitation hidden.</p>`:null}</div>`;
}

function MoreSurface({st, dispatch, narrow}){
  const env = st.env, L = st.life, M = L.modules; const crowded = M.ai && L.timer;
  const row = (k, icon, label, sub, on)=>html`<button key=${k} class="si-li" data-item onClick=${on||(()=>go(dispatch,k))}><${Ic} n=${icon} s=${16}/><span class="si-ft"><span class="si-t sm">${label}</span>${sub?html`<span class="si-s">${sub}</span>`:null}</span><${Ic} n="chev" s=${12}/></button>`;
  const tog = (k, label, sub)=>html`<label key=${k} class="si-li tog"><span class="si-ft"><span class="si-t sm">${label}</span><span class="si-s">${sub}</span></span><input type="checkbox" class="sw" checked=${!!env[k]} onChange=${e=>dispatch({type:'ENV',patch:{[k]:e.target.checked}})}/></label>`;
  return html`<div><h2 class="si-h">More</h2>
    <div class="si-list">
      ${M.calendar?row('today','cal','Today','All of today’s meetings'):null}
      ${row('notes','note','Notes and reminders','Quick note, today’s reminders')}
      ${row('weather','sun','Weather and clocks', L.city)}
      ${row('mirror','cam','Camera check','Check how you look before a call')}
      ${!M.ai?row('aiset','swarm','Assistants','Optional. Off until you connect one.',()=>dispatch({type:'SETTINGS',tab:'assistants'})):null}
      ${tog('quiet','Quiet mode','No pop-up updates. Meetings and timers still show.')}
      ${tog('privateMode','Private mode','Hides titles, names and file previews for screen sharing')}
      ${narrow||crowded?row('settings','gear','Settings','Choose what appears in the island',()=>dispatch({type:'SETTINGS',tab:'general'})):null}
    </div></div>`;
}
function NotesSurface({st, dispatch}){
  const L = st.life; const [txt, setTxt] = useState('');
  const save = kind=>{ life(dispatch,'capture',{kind, text:txt}); setTxt(''); };
  return html`<div><h2 class="si-h">Notes and reminders</h2>
    <div class="si-cap"><input id="si-note" type="text" placeholder="Type a note" aria-label="Quick note" value=${txt} onInput=${e=>setTxt(e.target.value)} onKeyDown=${e=>{ if(e.key==='Enter' && txt.trim()){ e.preventDefault(); save('Note'); } }}/>
      <button class="sb" disabled=${!txt.trim()} onClick=${()=>save('Note')}>Save note</button><button class="sb" disabled=${!txt.trim()} onClick=${()=>save('Reminder')}>Add reminder</button></div>
    ${L.captures.length?html`<p class="si-foot">Saved: ${L.captures.slice(0,2).map(c=>c.kind+' “'+(priv(st)?'hidden':c.text)+'”').join(', ')}</p>`:null}
    <div class="si-list" role="list" aria-label="Reminders">${L.reminders.map(r=>html`<label key=${r.id} class="si-li tog" role="listitem"><input type="checkbox" checked=${r.done} onChange=${()=>life(dispatch,'remdone',{id:r.id})}/><span class="si-ft"><span class=${'si-t sm '+(r.done?'done':'')}>${priv(st)?'Reminder':r.t}</span><span class=${'si-s '+(r.over&&!r.done?'warn':'')}>${r.due}</span></span></label>`)}</div></div>`;
}
function WeatherSurface({st, t}){
  const L = st.life, C = CITIES[L.city], now = nowS(st, t);
  return html`<div><h2 class="si-h">Weather and clocks</h2>
    <div class="si-wx"><div><div class="si-big sm">${C.now[0]}°</div><div class="si-s">${L.city} · ${C.now[1]} · H ${C.hl[0]}° L ${C.hl[1]}°</div></div>
      <div class="si-fc">${C.f.map(f=>html`<div key=${f[0]}><span class="si-s">${f[0]}</span><b>${f[1]}°</b><span class="si-s">${f[2]}</span></div>`)}</div></div>
    <div class="si-clocks">${L.clocks.map(n=>{ const d = CITIES[n].off - CITIES[L.city].off; return html`<div key=${n}><span class="si-s">${n}</span><b>${hm(now + d*3600 + 86400)}</b></div>`; })}</div>
    <p class="si-foot">Uses the city you choose in Settings. Location is never used.</p></div>`;
}
function MirrorSurface({st, dispatch}){
  const L = st.life, p = L.perms.camera;
  return html`<div><h2 class="si-h">Camera check</h2>
    ${L.mirror ? html`<div class="si-mirror" aria-label="Camera preview, synthetic image"><div class="face"></div></div>
      <div class="si-acts"><span class="si-s">The camera is on only while this view is open.</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'mirror',{v:false})}>Turn off camera</button></div>`
    : html`<div class="si-empty"><${Ic} n="cam" s=${22} c="#8e8e93"/><div class="si-s">${p==='denied'?'Camera access is off. Turn it on in System Settings › Privacy.':'See yourself before a call. The camera turns off when you close the island.'}</div>
      ${p==='denied'?null:html`<button class="sb primary" onClick=${()=>p==='granted'?life(dispatch,'mirror',{v:true}):life(dispatch,'askperm',{perm:'camera'})}>Turn on camera</button>`}</div>`}</div>`;
}

/* ---------- Menu bar + dropdown ---------- */
function Dropdown({st, dispatch, listRef}){
  const o = ordered(st); const c = counts(o.rows);
  return html`<div class="drop" style=${{right:200}} role="dialog" aria-label="SwarmIsland activity">
    <div class="dh"><b>SwarmIsland</b><span class="pill">${c.attn?c.attn+' need attention':'Up to date'}</span></div>
    <div class="dsum"><${SummaryLine} c=${c} light=${true}/></div>
    <div class="dl" role="listbox" tabIndex="0" ref=${listRef} aria-label="Tasks" aria-activedescendant=${st.ui.sel?'row-'+st.ui.sel:undefined}><${ActivityList} st=${st} dispatch=${dispatch} o=${o} light=${true}/></div>
    <div class="df">
      <button class="mitem" onClick=${()=>dispatch({type:'ENV', patch:{privateMode:!st.env.privateMode}})}><span>${st.env.privateMode?'Turn off private mode':'Private mode'}</span><span>⌥P</span></button>
      <button class="mitem" onClick=${()=>dispatch({type:'SETTINGS', tab:'general'})}><span>Settings…</span><span>⌘,</span></button>
      <button class="mitem" onClick=${()=>dispatch({type:'COLLAPSE'})}><span>Close</span><span>esc</span></button>
    </div></div>`;
}

/* ---------- Onboarding ---------- */
const PROVIDERS = [
  {id:'claude-desktop', name:'Claude (desktop app)', note:'Code tab on this Mac', p:'claude'},
  {id:'codex-desktop', name:'Codex (desktop app)', note:'Local threads on this Mac', p:'codex'},
  {id:'claude-cli', name:'Claude Code in Terminal', note:'For people who use Terminal', p:'claude'},
  {id:'codex-cli', name:'Codex in Terminal', note:'For people who use Terminal', p:'codex'},
  {id:'other', name:'Another app', note:'Chat, Cowork, cloud sessions and others', p:null},
];

function Seg({value, opts, onChange, label}){
  return html`<div class="seg" role="group" aria-label=${label}>${opts.map(([v,l])=>html`<button key=${v} aria-pressed=${value===v} onClick=${()=>onChange(v)}>${l}</button>`)}</div>`;
}
const EVENTS = [
  ['start','Start task',false],['complete','Complete task',true],['input','Request input',true],['permission','Request permission',true],
  ['reminder','Duplicate reminder',true],['hint','Possible wait (no ID)',true],['resolve','Answer in original app',true],['fail','Fail task',true],
  ['interrupt','Interrupt task',true],['child','Add child agent',true],['replace','Replace in same pane',true],['ambiguous','Ambiguous destination',true],
  ['gone','Destination closed',true],['unknown','Incomplete observation',true],['end','Session ended',true],['silence','One hour of silence',false],
];
/* ---------- Onboarding ---------- */
function Onboarding({st, dispatch}){
  const ob = st.onboarding; if(!ob) return null;
  const go = (step, patch)=>dispatch({type:'ONBOARD', step, patch});
  const prov = PROVIDERS.find(p=>p.id===ob.provider);
  const pn = prov && prov.p ? PNAME[prov.p] : 'the app';
  const picks = ob.interests||[];
  const wantsAI = picks.includes('ai');
  let body;
  if(ob.step==='welcome') body = html`
    <div class="mark"><${Ic} n="swarm" s=${34} c="#fff"/></div>
    <h2>Welcome to SwarmIsland</h2>
    <p>A smarter island around your Mac’s camera. Your music, meetings, files, focus and AI assistants, always within reach.</p>
    <p>You choose what appears. Nothing asks for access until you use it.</p>
    <div class="btns"><button class="nbtn" onClick=${()=>go('later')}>Later</button><span class="sp"></span>
      <button class="nbtn" onClick=${()=>go('sample')}>Try a sample day</button>
      <button class="nbtn primary" onClick=${()=>go('interests')}>Get started</button></div>`;
  if(ob.step==='interests') body = html`
    <h2>What would you like to keep within reach?</h2><p>Pick any. You can change this later in Settings › Island.</p>
    <div class="ichoices" role="group" aria-label="Features">${INTERESTS.map(([k,l,i])=>{ const on=picks.includes(k); return html`<button key=${k} class="ichoice" role="checkbox" aria-checked=${on} onClick=${()=>go('interests',{interests:on?picks.filter(x=>x!==k):picks.concat(k)})}><${Ic} n=${i} s=${22}/><span>${l}</span>${k==='ai'?html`<small>Optional</small>`:null}<i class="tick">${on?'✓':''}</i></button>`; })}</div>
    <div class="btns"><button class="nbtn" onClick=${()=>go('welcome')}>Back</button><span class="sp"></span><span class="note" style=${{alignSelf:'center'}}>${picks.length?picks.length+' selected':'Nothing selected is fine'}</span><button class="nbtn primary" onClick=${()=>go('summary')}>Continue</button></div>`;
  if(ob.step==='summary') body = html`
    <h2>${picks.length?'Here’s what each one does':'You’re all set'}</h2>
    ${picks.length? html`<div class="sumcards">${INTERESTS.filter(x=>picks.includes(x[0])).map(([k,l,i,mods,prov,needs,when])=>html`<div key=${k} class="sumcard"><div class="sch"><${Ic} n=${i} s=${18}/><b>${l}</b></div>
        <dl><dt>Shows</dt><dd>${prov}</dd><dt>Needs</dt><dd>${needs}</dd><dt>Active</dt><dd>${when}</dd><dt>Turn off</dt><dd>Settings › Island</dd></dl></div>`)}</div>`
      : html`<p>Nothing is turned on. The island stays a plain notch. You can add music, files, meetings and more in Settings › Island whenever you like.</p>`}
    <div class="btns"><button class="nbtn" onClick=${()=>go('interests')}>Back</button><span class="sp"></span>
      ${wantsAI?html`<button class="nbtn" onClick=${()=>go('finish')}>Set up AI later</button><button class="nbtn primary" onClick=${()=>go('aipick')}>Connect an assistant</button>`:html`<button class="nbtn primary" onClick=${()=>go('finish')}>Finish</button>`}</div>`;
  if(ob.step==='aipick') body = html`
    <h2>Which assistant do you use?</h2><p>Pick one. You can add more later in Settings.</p>
    <div class="choices" role="radiogroup" aria-label="App to connect">${PROVIDERS.map(p=>html`<button key=${p.id} class="choice" role="radio" aria-checked=${ob.provider===p.id} onClick=${()=>go('aipick',{provider:p.id})}>
      ${p.p?html`<${PGlyph} p=${p.p} s=${26}/>`:html`<span style=${{width:26,height:26,display:'grid',placeItems:'center'}}><${Ic} n="app" s=${22}/></span>`}
      <span class="cm">${p.name}<small>${p.note}</small></span>${p.p?html`<span class="ptag">Simulated support</span>`:html`<span class="pill">Not supported yet</span>`}</button>`)}</div>
    <div class="btns"><button class="nbtn" onClick=${()=>go(picks.length?'summary':'welcome')}>Back</button><span class="sp"></span><button class="nbtn" onClick=${()=>go('finish')}>Skip</button><button class="nbtn primary" disabled=${!ob.provider} onClick=${()=>go(ob.provider==='other'?'unsupported':'explain')}>Continue</button></div>`;
  if(ob.step==='unsupported') body = html`
    <h2>This app can’t report activity yet</h2>
    <p>SwarmIsland has no tested way to see when this app needs you. Nothing was installed or changed.</p>
    <p>Everything else in SwarmIsland works without an assistant.</p>
    <div class="btns"><button class="nbtn" onClick=${()=>go('aipick')}>Back</button><span class="sp"></span><button class="nbtn primary" onClick=${()=>go('finish')}>Finish</button></div>`;
  if(ob.step==='explain') body = html`
    <h2>What SwarmIsland sees in ${pn}</h2>
    <div class="facts"><div class="fact"><h4>It can see</h4><ul><li>When a task starts and finishes</li><li>When ${pn} asks a question or for permission</li><li>A name you choose for the task</li></ul></div>
      <div class="fact"><h4>It never sees or stores</h4><ul><li>Your messages, prompts or files</li><li>Commands, code or file paths</li><li>Anything after you quit, since data stays in memory</li></ul></div></div>
    <p>It never approves, denies or types anything for you.</p>
    <div class="btns"><button class="nbtn" onClick=${()=>go('aipick')}>Back</button><span class="sp"></span><button class="nbtn primary" onClick=${()=>go('preview')}>Continue</button></div>`;
  if(ob.step==='preview') body = html`
    <h2>Review the change</h2>
    <p>SwarmIsland will add 3 entries to ${pn}’s settings so it can tell you when a task needs you. Your other settings stay as they are. You can remove these entries in Settings at any time.</p>
    <details><summary style=${{cursor:'pointer',color:'var(--sel)'}}>Show exact change</summary><div class="diff" aria-label="Exact settings change"><div>  "notifications": {</div><div class="a">+   "swarmisland.permission": "observe",</div><div class="a">+   "swarmisland.question": "observe",</div><div class="a">+   "swarmisland.finished": "observe"</div><div>  }</div></div><div class="note" style=${{marginTop:'4px'}}><span class="ptag">Synthetic diff</span> The real entries depend on live provider testing.</div></details>
    <label class="consent"><input type="checkbox" id="ob-consent" checked=${!!ob.consent} onChange=${e=>go('preview',{consent:e.target.checked})}/><span>I understand SwarmIsland will change ${pn}’s settings as shown.</span></label>
    <div class="btns"><button class="nbtn" onClick=${()=>go('explain')}>Back</button><span class="sp"></span><button class="nbtn primary" disabled=${!ob.consent} onClick=${()=>go('result')}>Connect ${pn}</button></div>`;
  if(ob.step==='result'){
    const r = ob.result;
    const res = {success:['check','#34c759','Connected · waiting for activity', 'SwarmIsland will show '+pn+' tasks when they start. Nothing has happened yet, so the list is empty.'],
      needs:['info','#ff9f0a','Needs setup', pn+' isn’t open, so SwarmIsland couldn’t check the connection. Open '+pn+' once, then choose Check again.'],
      failure:['warn','#ff3b30','Couldn’t connect', pn+'’s settings changed while SwarmIsland was preparing. Nothing was changed. Try again.'],
      unsupported:['info','#8e8e93','Not supported','This version has no tested connection. Nothing was installed.']}[r]||[];
    body = html`
      <h2>${res[2]}</h2>
      <div class="result"><${Ic} n=${res[0]} s=${22} c=${res[1]}/><div>${res[3]}</div></div>
      ${r==='success'?html`<p>You can disconnect in Settings › Assistants. Disconnecting removes only the entries SwarmIsland added.</p>`:null}
      <div class="btns">${r==='success'?null:html`<button class="nbtn" onClick=${()=>go('finish')}>Skip for now</button>`}<span class="sp"></span>
        ${r==='success'?html`<button class="nbtn primary" onClick=${()=>go('finish')}>Continue</button>`:html`<button class="nbtn primary" onClick=${()=>go('result')}>${r==='needs'?'Check again':'Try again'}</button>`}</div>`;
  }
  if(ob.step==='finish') body = html`
    <div class="mark"><${Ic} n="check" s=${30} c="#fff"/></div>
    <h2>SwarmIsland is ready</h2>
    <p>${picks.length?'Hover the notch to peek, click it to open, or press '+st.env.shortcut+'. The island stays quiet until something is playing, running or coming up.':'The island stays a plain notch until you turn something on.'}</p>
    ${picks.includes('calendar')?html`<p class="note">Calendar access is asked the first time you open Today, not now.</p>`:null}
    <div class="btns"><button class="nbtn" onClick=${()=>{ go('done'); dispatch({type:'SETTINGS',tab:'home'}); }}>Open Settings</button><span class="sp"></span><button class="nbtn primary" onClick=${()=>go('done')}>Done</button></div>`;
  const h = ob.step==='aipick'?520:ob.step==='summary'?Math.min(620, 250+Math.ceil(picks.length/2)*150):ob.step==='interests'?500:470;
  return html`<${Win} id="sheet" x=${456} y=${140} w=${600} h=${h} title="Welcome to SwarmIsland" active=${true} extraClass="sheetwin"><div class="ob">${body}</div><//>`;
}

/* ---------- Extra desktop windows ---------- */
function MailWin({st, active, onFocus}){
  const items = st.life.inserted.filter(x=>x.win==='Mail');
  return html`<${Win} x=${880} y=${130} w=${470} h=${430} title="New Message" active=${active} onFocus=${onFocus} dropwin="Mail">
    <div class="mail"><div class="mf"><span>To:</span><b>Finance team</b></div><div class="mf"><span>Subject:</span><b>Q4 numbers</b></div>
      <div class="mbody">Hi all,<br/><br/>Attaching the latest files for Thursday’s review.<br/><br/>Thanks</div>
      <div class="matt">${items.length?items.map((x,i)=>html`<span key=${i} class="attc"><${FileIcon} it=${x} s=${18}/>${fileName(st,x)}</span>`):html`<span class="note">Drag a file from the Shelf here to attach it</span>`}</div></div><//>`;
}
function MeetingWin({st, active, onFocus, dispatch}){
  const L = st.life, e = L.events.find(x=>x.id===L.joined);
  return html`<${Win} x=${170} y=${96} w=${820} h=${560} title=${e?(priv(st)?'Meeting':e.t)+' · '+e.app:'Meeting'} active=${active} onFocus=${onFocus}>
    <div class="meet">${['You','Hana','Minh','Linh'].map((n,i)=>html`<div key=${n} class="tile" style=${{background:['#2c3e50','#4a3b5c','#3b5c4a','#5c4a3b'][i]}}><span>${n}</span></div>`)}
      <div class="mbar"><span class="note" style=${{color:'#ccc'}}>Synthetic meeting window · no audio or video</span><button class="leave" onClick=${()=>dispatch({type:'LIFE',op:'leave'})}>Leave</button></div></div><//>`;
}
function PermDialog({st, dispatch}){
  const d = st.life.dialog; if(!d) return null;
  const cal = d.perm==='calendar';
  return html`<div class="alert" role="alertdialog" aria-label="Permission request"><div class="mark sm"><${Ic} n=${cal?'cal':'cam'} s=${26} c="#fff"/></div>
    <b>“SwarmIsland” would like to access your ${cal?'calendar':'camera'}.</b>
    <p>${cal?'SwarmIsland shows today’s meetings and a Join button. It never changes events.':'Used only for the mirror view, and only while it is open.'}</p>
    <div class="ab"><button class="nbtn" onClick=${()=>dispatch({type:'LIFE',op:'perm',perm:d.perm,v:'denied'})}>Don’t Allow</button><button class="nbtn primary" onClick=${()=>dispatch({type:'LIFE',op:'perm',perm:d.perm,v:'granted'})}>Allow</button></div>
    <span class="ptag" style=${{marginTop:'6px'}}>Simulated system dialog</span></div>`;
}

/* ---------- Window fitting: real pixels, no scaling ---------- */
function fitWin(id, x, y, w, h){
  const vp = window.__vp || {w:1512, h:982};
  const top = 44, bottom = vp.w < 900 ? 112 : vp.h < 560 ? 10 : 78, side = vp.w < 700 ? 8 : 16;
  const icons = vp.w >= 900 ? 116 : 0;
  const availW = vp.w - side*2 - (id==='Pages' ? icons : 0), availH = Math.max(120, vp.h - top - bottom);
  const W = Math.min(w, availW), H = Math.min(h, availH);
  let L = (id==='Pages' || id==='sheet') ? side + Math.max(0, (availW-W)/2) : Math.round(x*vp.w/1512);
  L = Math.max(side, Math.min(L, vp.w - side - W - (id==='Pages'?icons:0)));
  let T = id==='sheet' ? top + Math.max(0,(availH-H)/3) : Math.round(y*vp.h/982);
  T = Math.max(top, Math.min(T, vp.h - bottom - H));
  return {left:L, top:T, width:W, height:H};
}

/* ---------- Menu bar ---------- */
function MenuBar({st, dispatch, t, vp}){
  const env = st.env, L = st.life;
  const c = counts(view(st));
  const app = st.settings||st.onboarding ? 'SwarmIsland' : st.focus;
  const menus = {Pages:['File','Edit','Insert','Format','Arrange','View','Window','Help'], Claude:['File','Edit','View','Window','Help'], Codex:['File','Edit','View','Window','Help'], Terminal:['Shell','Edit','View','Window','Help'], SwarmIsland:['Window','Help'], Mail:['File','Edit','View','Mailbox','Message','Window','Help'], Meeting:['Meeting','View','Window','Help']}[app]||['File','Edit','View','Window','Help'];
  const notch = env.display==='notch';
  const half = notch ? (vp.w - camW(vp))/2 - 16 : vp.w/2 - 16;
  let used = 30 + app.length*8.4 + 14; const left = [];
  for(const m of menus){ const wv = m.length*7.6 + 16; if(used + wv > half) break; used += wv; left.push(m); }
  const P = L.power, camOn = L.mirror || L.joined;
  const statusItem = html`<button key="si" class="statusitem" aria-haspopup="dialog" aria-expanded=${notch?st.ui.surface==='expanded':st.ui.menu} aria-label=${'SwarmIsland'+(L.modules.ai&&c.sessC?'. '+aiLabel(c):'')}
      onClick=${e=>{ e.stopPropagation(); if(notch){ st.ui.surface==='expanded' ? dispatch({type:'COLLAPSE'}) : dispatch({type:'EXPAND'}); } else dispatch({type:'MENU'}); }}>
      <${Ic} n="swarm" s=${15}/>${L.modules.ai && c.sessC && !env.locked ? html`<span class="cnt">${c.sessC}</span>`:null}</button>`;
  const rightAll = [
    [44, html`<span key="clock" class="tab">${hm(nowS(st,t))}</span>`],
    [36, env.menuEntry || !notch ? statusItem : null],
    [40, html`<span key="batt" class="batt" aria-label=${'Battery '+P.level+'%'+(P.charging?', charging':'')}><svg width="24" height="12" viewBox="0 0 26 13" aria-hidden="true"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".5"/><rect x="2.5" y="2.5" width=${Math.max(1.5,18*P.level/100)} height="8" rx="2" fill=${P.level<=10&&!P.charging?'#ff453a':'currentColor'}/></svg>${P.charging?html`<${Ic} n="bolt" s=${11}/>`:null}</span>`],
    [26, html`<span key="wifi" aria-hidden="true"><${Ic} n="wifi" s=${15}/></span>`],
    [74, html`<span key="day">${DAY_LABEL}</span>`],
    [14, camOn ? html`<span key="cam" class="camdot" title="Camera in use" aria-label="Camera in use"></span>` : null],
  ];
  let ru = 0; const right = [];
  for(const [wv, el] of rightAll){ if(!el) continue; if(ru + wv > half) break; ru += wv; right.unshift(el); }
  return html`<div class="menubar" role="menubar" aria-label="Menu bar">
    <div class="mb-left"><span aria-hidden="true"><${AppleGlyph}/></span><span><b>${app}</b></span>${left.map(m=>html`<span key=${m}>${m}</span>`)}</div>
    <div class="mb-right">${right}</div></div>`;
}

/* ---------- Settings (trimmed) ---------- */
function Settings({st, dispatch}){
  const s = st.settings; if(!s) return null;
  const env = st.env, L = st.life;
  const set = patch=>dispatch({type:'ENV', patch});
  const lf = (op,x)=>dispatch(Object.assign({type:'LIFE',op},x||{}));
  const tabs = [['general','General','gear'],['home','Island','app'],['assistants','Assistants','swarm'],['access','Accessibility','eye'],['privacy','Privacy','lock']];
  const tab = tabs.find(x=>x[0]===s.tab) ? s.tab : 'general';
  const Sw = ({k, label, sub})=>html`<div class="fr"><label for=${'set-'+k}>${label}${sub?html`<small>${sub}</small>`:null}</label><input type="checkbox" class="sw" id=${'set-'+k} checked=${!!env[k]} onChange=${e=>set({[k]:e.target.checked})}/></div>`;
  let pane;
  if(tab==='general') pane = html`
    <div class="fg"><${Sw} k="launch" label="Open at login"/><${Sw} k="menuEntry" label="Show in the menu bar" sub="Always shown on displays without a notch"/></div>
    <div class="fg"><div class="fr"><label for="set-sc">Open the island<small>Clicking the notch or the menu bar icon does the same</small></label>
      <select class="nsel" id="set-sc" value=${env.shortcut} onChange=${e=>set({shortcut:e.target.value})}>${['⌥ Space','⌃⌥ Space'].map(v=>html`<option key=${v} value=${v}>${v}</option>`)}</select></div></div>`;
  if(tab==='home') pane = html`
    <p class="note">Choose what can appear in the island. Anything off is hidden and stops updating.</p>
    <div class="fg">${MODULES.filter(([k])=>k!=='ai').map(([k,l,i])=>html`<div class="fr" key=${k}><label for=${'mod-'+k} style=${{display:'flex',gap:'10px',alignItems:'center'}}><${Ic} n=${i} s=${16}/>${l}</label><input type="checkbox" class="sw" id=${'mod-'+k} checked=${!!L.modules[k]} onChange=${e=>lf('module',{k,v:e.target.checked})}/></div>`)}</div>`;
  if(tab==='assistants') pane = html`
    <div class="fg"><div class="fr"><label for="mod-ai">Show AI assistants<small>Optional. Everything else works without it.</small></label><input type="checkbox" class="sw" id="mod-ai" checked=${!!L.modules.ai} onChange=${e=>lf('module',{k:'ai',v:e.target.checked})}/></div></div>
    ${['claude','codex'].map(p=>{ const on = st.providers[p].on; return html`<div class="fg" key=${p}>
      <div class="fr"><span style=${{display:'flex',gap:'10px',alignItems:'center'}}><${PGlyph} p=${p} s=${22}/><span>${PNAME[p]}<small>${on?'Connected':st.providers[p].lost!=null?'Disconnected · last seen '+fmt(st.providers[p].lost):'Not connected'}</small></span></span>
        ${on?html`<button class="nbtn" onClick=${()=>dispatch({type:'PROVIDER',p,op:'disconnect'})}>Disconnect</button>`:html`<button class="nbtn primary" onClick=${()=>{ dispatch({type:'SETTINGS',tab:null}); dispatch({type:'ONBOARD',step:'aipick',patch:{provider:p+'-desktop', interests:['ai']}}); }}>Connect…</button>`}</div></div>`; })}
    <p class="note">SwarmIsland shows when an assistant needs you and opens the right place. It never answers, approves or types for you.</p>`;
  if(tab==='access') pane = html`
    <div class="fg"><${Sw} k="reduceMotion" label="Reduce motion" sub="Opens and closes instantly"/><${Sw} k="largerText" label="Larger text"/><${Sw} k="reduceTransparency" label="Reduce transparency"/>
      <div class="fr"><label for="set-ap">Appearance<small>The island stays black to match the camera housing</small></label><select class="nsel" id="set-ap" value=${env.appearance} onChange=${e=>set({appearance:e.target.value})}><option value="dark">Dark</option><option value="light">Light</option></select></div></div>`;
  if(tab==='privacy') pane = html`
    <div class="fg"><${Sw} k="privateMode" label="Private mode" sub="For screen sharing. Hides meeting titles, file names, previews and task names."/><${Sw} k="quiet" label="Quiet mode" sub="No pop-up updates. Meetings and timers still show."/></div>
    <div class="fg"><div class="fr"><span>Clear Shelf and notes<small>Original files are untouched</small></span><button class="nbtn" onClick=${()=>{ lf('clear'); lf('set',{k:'captures',v:[]}); }}>Clear</button></div>
      <div class="fr"><span>Developer tools<small>Event log and test scenarios live in the prototype’s Scenarios drawer</small></span><span class="pill">Prototype</span></div></div>`;
  return html`<${Win} id="sheet" x=${376} y=${120} w=${720} h=${540} title=${'Settings · '+tabs.find(x=>x[0]===tab)[1]} active=${true} extraClass="sheetwin setwin">
    <div class="set"><div class="tb" role="tablist" aria-label="Settings sections">${tabs.map(([k,l,i])=>html`<button key=${k} role="tab" class="tbb" aria-selected=${tab===k} onClick=${()=>dispatch({type:'SETTINGS',tab:k})}><${Ic} n=${i} s=${18}/><span>${l}</span></button>`)}
      <span class="sp"></span><button class="tbb close" onClick=${()=>dispatch({type:'SETTINGS',tab:null})}><span>Done</span></button></div>
      <div class="pane2">${pane}</div></div><//>`;
}

/* ---------- Desktop ---------- */
function Desktop({st, dispatch, t, vp, panelRef}){
  const env = st.env, L = st.life;
  const notch = env.display==='notch';
  const focusWin = app=>()=>{ if(st.focus!==app) dispatch({type:'FOCUS', app}); };
  const macRef = useRef(null), dragRef = useRef(null);
  const [ghost, setGhost] = useState(null);
  const toMac = e=>{ const r = macRef.current.getBoundingClientRect(); return {x:e.clientX-r.left, y:e.clientY-r.top}; };
  const beginDrag = (e, item, src)=>{
    if(e.button!==0 || !macRef.current) return;
    dragRef.current = {item, src, p0:toMac(e), started:false, zone:null, win:null};
    const move = ev=>{ const d = dragRef.current; if(!d) return; const p = toMac(ev);
      if(!d.started){ if(Math.hypot(p.x-d.p0.x, p.y-d.p0.y)<6) return; d.started=true; if(src==='shelf') dispatch({type:'COLLAPSE',restore:false}); dispatch({type:'LIFE', op:'drag', d:{item, src, zone:null}}); }
      setGhost({x:p.x, y:p.y, item});
      const els = document.elementsFromPoint(ev.clientX, ev.clientY);
      const zEl = els.find(x=>x.dataset && x.dataset.zone), wEl = els.find(x=>x.dataset && x.dataset.dropwin);
      const zone = src==='desk' && zEl ? zEl.dataset.zone : null; d.win = wEl ? wEl.dataset.dropwin : null;
      if(zone!==d.zone){ d.zone=zone; dispatch({type:'LIFE', op:'drag', d:{item, src, zone}}); } };
    const up = ()=>{ window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); const d = dragRef.current; dragRef.current=null; setGhost(null);
      if(!d || !d.started) return;
      if(!stRefGlobal.current.life.drag) return; // cancelled with Escape
      if(d.src==='desk' && d.zone) dispatch({type:'LIFE', op:'drop', zone:d.zone});
      else if(d.src==='shelf' && d.win){ dispatch({type:'LIFE', op:'drag', d:null}); dispatch({type:'LIFE', op:'insert', id:d.item.id, win:d.win}); }
      else dispatch({type:'LIFE', op:'drag', d:null}); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  useEffect(()=>{ window.__beginDrag = beginDrag; });
  const now = nowS(st, t);
  const wide = vp.w >= 900;
  const files = wide ? DESK_FILES.slice(0,3) : DESK_FILES.slice(0,1);
  const showDock = env.dock && vp.w >= 480 && vp.h >= 520;
  return html`<div class="mac" ref=${macRef} data-appearance=${env.appearance} data-rm=${env.reduceMotion} data-rt=${env.reduceTransparency} data-large=${env.largerText} data-display=${env.display} data-narrow=${vp.w<480}>
    <${Wallpaper} dark=${env.appearance==='dark'}/>
    <div class=${'deskfiles '+(wide?'':'corner')} aria-label="Desktop files">${files.map((f,i)=>html`<button key=${f.id} class="deskfile" style=${wide?{top:52+i*96}:null} aria-label=${f.name+'. Drag it to the notch to keep it in Shelf, or press Return.'}
        onPointerDown=${e=>beginDrag(e, f, 'desk')} onKeyDown=${e=>{ if(e.key==='Enter'){ e.preventDefault(); dispatch({type:'LIFE',op:'stage',item:f}); } }}>
        <span class="dfi"><${FileIcon} it=${f} s=${wide?42:34}/></span><span class="dfn">${f.name}</span></button>`)}</div>
    ${st.windows.map(w=>{ const active = st.focus===w && !st.settings && !st.onboarding && st.ui.surface!=='expanded' && !st.ui.menu;
      if(w==='Pages') return html`<${PagesWin} key=${w} st=${st} active=${active} onFocus=${focusWin(w)}/>`;
      if(w==='Terminal') return html`<${TermWin} key=${w} st=${st} active=${active} onFocus=${focusWin(w)}/>`;
      if(w==='Claude') return html`<${ProviderWin} key=${w} st=${st} p="claude" active=${active} onFocus=${focusWin(w)} dispatch=${dispatch}/>`;
      if(w==='Codex') return html`<${ProviderWin} key=${w} st=${st} p="codex" active=${active} onFocus=${focusWin(w)} dispatch=${dispatch}/>`;
      if(w==='Mail') return html`<${MailWin} key=${w} st=${st} active=${active} onFocus=${focusWin(w)}/>`;
      if(w==='Meeting') return html`<${MeetingWin} key=${w} st=${st} active=${active} onFocus=${focusWin(w)} dispatch=${dispatch}/>`;
      return null; })}
    <${Onboarding} st=${st} dispatch=${dispatch}/>
    <${Settings} st=${st} dispatch=${dispatch}/>
    ${showDock ? html`<div class="dock" aria-label="Dock">${[['Finder','#2d7ff9','F'],['Pages','#f29c38','P'],['Mail','#3e8ef7','✉'],['Claude','#c96442','C'],['Terminal','#1b1b1d','$']].map(([n,bg,tx])=>html`<button key=${n} class=${'dk '+(st.windows.includes(n)?'run':'')} style=${{background:bg}} aria-label=${n} onClick=${()=>n!=='Finder'&&dispatch({type:'FOCUS',app:n})}>${tx}</button>`)}</div>`:null}
    <${MenuBar} st=${st} dispatch=${dispatch} t=${t} vp=${vp}/>
    ${notch && !env.locked ? html`<${Island} st=${st} dispatch=${dispatch} t=${t} vp=${vp} panelRef=${panelRef}/>`:null}
    ${!notch && st.ui.menu && !env.locked ? html`<div class="si-pop" style=${{width:Math.min(400, vp.w-16)}}>
        <div class="si-popbar">${(st.ui.view||'home')!=='home'?html`<button class="sb plain si-back" onClick=${()=>dispatch({type:'LIFE',op:'view',v:SURF_PARENT[st.ui.view]||'home'})}><${Ic} n="back" s=${14}/>${SURF_PARENT[st.ui.view]?'More':'Home'}</button>`:html`<span class="si-s">SwarmIsland</span>`}</div>
        <div class="si-panel" role="dialog" aria-label="SwarmIsland" tabIndex="-1" ref=${panelRef}><${PanelBody} st=${st} dispatch=${dispatch} t=${t} narrow=${true} tiny=${vp.w<380}/></div></div>`:null}
    ${notch ? html`<div class="notch" style=${{width:camW(vp), marginLeft:-camW(vp)/2}} aria-hidden="true"><div class="cam"></div></div>`:null}
    <${PermDialog} st=${st} dispatch=${dispatch}/>
    ${ghost ? html`<div class="ghost" style=${{left:ghost.x, top:ghost.y}}><${FileIcon} it=${ghost.item} s=${36}/><span>${fileName(st, ghost.item)}</span></div>`:null}
    ${env.locked ? html`<div class="lock"><div class="d">${DAY_LONG}</div><div class="t">${hm(now)}</div><button onClick=${()=>dispatch({type:'ENV',patch:{locked:false}})}>Unlock</button></div>`:null}
  </div>`;
}

/* ---------- Scenarios drawer (prototype only, outside the simulated Mac) ---------- */
function Scenarios({st, dispatch, onClose}){
  const env = st.env, L = st.life;
  const set = patch=>dispatch({type:'ENV', patch});
  const lf = (op,x)=>dispatch(Object.assign({type:'LIFE',op},x||{}));
  const ai = ev=>{ const rows = view(st); let r;
    if(ev==='resolve'||ev==='reminder') r = rows.find(x=>x.kind==='c'||x.kind==='p');
    if(!r) r = rows.find(x=>(x.kind==='r'||x.kind==='u') && !x.parent && !x.requests.length);
    if(ev==='complete') r = rows.find(x=>(x.kind==='r'||x.kind==='u') && !x.requests.length && !x.parent) || r;
    if(!r && (ev==='resolve'||ev==='reminder')) return;
    if(!L.modules.ai) lf('module',{k:'ai',v:true});
    if(!st.providers.claude.on && !st.providers.codex.on){ dispatch({type:'PROVIDER',p:'claude',op:'connect'}); }
    if(!r){ dispatch({type:'AIQUICK', op:ev==='hint'?'hint':ev}); return; }
    dispatch({type:'EVENT', ev, target:r.id}); };
  const Tg = ({k, label})=>html`<label class="pt"><input type="checkbox" checked=${!!env[k]} onChange=${e=>set({[k]:e.target.checked})}/>${label}</label>`;
  return html`<aside class="scen" aria-label="Prototype scenarios">
    <header><h2>Scenarios</h2><span class="sp"></span><button class="pb" onClick=${onClose}>Close</button></header>
    <section><h3>Start from</h3>${JOURNEYS.map(([id,l,d])=>html`<button key=${id} class=${'pc '+(st.scenario===id?'on':'')} aria-pressed=${st.scenario===id} onClick=${()=>dispatch({type:'SCENARIO', id})}><b>${l}</b><small>${d}</small></button>`)}
      <button class="pc" onClick=${()=>dispatch({type:'ONBOARD', step:'welcome'})}><b>First-run setup</b><small>The setup window a new user sees.</small></button></section>
    <section><h3>Time</h3><div class="pr"><button class="pb" onClick=${()=>lf('jump',{s:300})}>+5 min</button><button class="pb" onClick=${()=>lf('jump',{s:900})}>+15 min</button><button class="pb" disabled=${!L.timer} onClick=${()=>lf('tfinish')}>Finish timer</button></div>
      <p class="pn">Simulated ${hm(nowS(st))}</p></section>
    <section><h3>Things that happen</h3><div class="pr">
      <button class="pb" onClick=${()=>lf('charger',{v:!L.power.charging})}>${L.power.charging?'Unplug charger':'Plug in charger'}</button>
      <button class="pb" onClick=${()=>lf('lowbat')}>Battery low</button>
      <button class="pb" onClick=${()=>lf('hp',{v:!L.headphones})}>${L.headphones?'Disconnect':'Connect'} headphones</button>
      <button class="pb" onClick=${()=>lf('soon')}>Meeting in 5 min</button>
      <button class="pb" disabled=${!L.shelf.find(x=>x.state==='ok'&&x.kind!=='url')} onClick=${()=>lf('sstate',{v:'missing'})}>Shelf file goes missing</button>
      <button class="pb" onClick=${()=>L.media?lf('mstop'):lf('mstart',{idx:0})}>${L.media?'Stop music':'Start music'}</button></div></section>
    <section><h3>Assistants</h3><div class="pr">
      <button class="pb" onClick=${()=>ai('input')}>Asks a question</button>
      <button class="pb" onClick=${()=>ai('hint')}>Unconfirmed hint</button>
      <button class="pb" onClick=${()=>ai('reminder')}>Repeat reminder</button>
      <button class="pb" onClick=${()=>ai('resolve')}>Answered elsewhere</button>
      <button class="pb" onClick=${()=>ai('complete')}>Task finishes</button>
      <button class="pb" onClick=${()=>{ const r = view(st).find(x=>x.kind==='c'||x.kind==='r'); if(r) dispatch({type:'EVENT',ev:'gone',target:r.id}); }}>Window closes (stale)</button>
      <button class="pb" onClick=${()=>dispatch({type:'EVENT',ev:st.providers.claude.on?'disconnect':'reconnect',provider:'claude'})}>${st.providers.claude.on?'Lose':'Restore'} connection</button></div></section>
    <section><h3>Display and access</h3>
      <div class="pr"><button class="pb" aria-pressed=${env.display==='notch'} onClick=${()=>set({display:'notch'})}>Notch</button><button class="pb" aria-pressed=${env.display!=='notch'} onClick=${()=>set({display:'external'})}>No notch</button>
        <button class="pb" aria-pressed=${env.appearance==='light'} onClick=${()=>set({appearance:env.appearance==='dark'?'light':'dark'})}>${env.appearance==='dark'?'Light wallpaper':'Dark wallpaper'}</button></div>
      <${Tg} k="locked" label="Lock screen"/><${Tg} k="privateMode" label="Private mode"/><${Tg} k="quiet" label="Quiet mode"/><${Tg} k="reduceMotion" label="Reduce motion"/><${Tg} k="largerText" label="Larger text"/></section>
    <section><h3>Keyboard</h3><p class="pn">${env.shortcut} opens or closes the island. Tab and Shift-Tab move, Return activates. Escape closes the island from any screen and returns you to the app you were using. Back or ⌘[ returns to Home. If your browser takes ${env.shortcut}, use this button.</p>
      <div class="pr"><button class="pb" onClick=${()=>st.ui.surface==='expanded'||st.ui.menu?dispatch({type:'COLLAPSE'}):dispatch({type:env.display==='notch'?'EXPAND':'MENU', via:'shortcut'})}>Press ${env.shortcut}</button></div></section>
    <section><details><summary>Developer tools</summary>
      <p class="pn">Assistant edge cases from the first prototype.</p>
      <select class="psel" aria-label="Assistant edge case" value="" onChange=${e=>{ if(e.target.value) dispatch({type:'SCENARIO', id:e.target.value}); }}><option value="">Choose an edge case…</option>${SCENARIOS.map(([id,l])=>html`<option key=${id} value=${id}>${l}</option>`)}</select>
      <div class="plog" aria-label="Event log">${st.log.slice(0,12).map((l,i)=>html`<div key=${i}>${l}</div>`)}</div></details></section>
    <section class="pfoot"><button class="pb" onClick=${()=>dispatch({type:'RESET'})}>Reset</button><button class="pb" onClick=${()=>{ set({controls:false}); onClose(); }}>Hide prototype controls</button></section>
  </aside>`;
}

/* ---------- App ---------- */
const stRefGlobal = {current:null};
function App({boot}){
  const [st, rawDispatch] = useReducer(reducer, boot);
  const dispatch = useCallback(a=>rawDispatch(Object.assign({real:Date.now()}, a)), []);
  const [t, setT] = useState(Date.now());
  const [vp, setVp] = useState({w:900, h:600});
  const [drawer, setDrawer] = useState(false);
  const wrapRef = useRef(null), panelRef = useRef(null), restoreRef = useRef(null);
  const stRef = useRef(st); stRef.current = st; stRefGlobal.current = st; window.__st = st; window.__vp = vp;
  useLayoutEffect(()=>{ const el = wrapRef.current; if(!el) return;
    const fit = ()=>setVp({w:Math.round(el.clientWidth), h:Math.round(el.clientHeight)});
    const ro = new ResizeObserver(fit); ro.observe(el); fit(); return ()=>ro.disconnect(); }, []);
  useEffect(()=>{ try{ window.claude && window.claude.hot && window.claude.hot.snapshot(()=>stRef.current); }catch(e){} }, []);
  // One-shot boundary scheduler: next minute, timer end, HUD end. No repeating timer while idle.
  useEffect(()=>{
    const real = Date.now(), L = st.life, now = nowS(st, real), c = [60 - (now % 60)];
    if(L.timer && L.timer.paused==null){ const rem = L.timer.deadline-now; if(rem>0) c.push(rem); }
    if(L.hud){ const d = (L.hud.until-real)/1000; if(d>0) c.push(d); }
    const id = setTimeout(()=>setT(Date.now()), Math.max(50, Math.min(...c)*1000+20));
    return ()=>clearTimeout(id);
  }, [st, t]);
  // Per-second updates only while the running timer is on screen.
  const L = st.life, open = st.ui.surface==='expanded' || st.ui.menu;
  const live = open && st.ui.view==='timer' && L.timer && L.timer.paused==null;
  useEffect(()=>{ if(!live) return; const id = setInterval(()=>setT(Date.now()), 1000); return ()=>clearInterval(id); }, [live]);
  // Assistant navigation confirmations use the island's own confirmation line.
  useEffect(()=>{ const h = st.ui.hud; if(h) dispatch({type:'LIFE', op:'hudset', h:{icon:h.exact?'check':'open', title:h.title, sub:h.sub}}); }, [st.ui.hudKey]);
  // Focus: move into the panel on open, restore on close.
  const wasOpen = useRef(false);
  useEffect(()=>{
    if(open && !wasOpen.current){ const a = document.activeElement; restoreRef.current = a && a!==document.body && !a.closest('.si,.si-pop') ? a : null; if(panelRef.current) panelRef.current.focus({preventScroll:true}); }
    if(!open && wasOpen.current){ const r = restoreRef.current; restoreRef.current=null; const a = document.activeElement;
      if((!a || a===document.body || !a.isConnected || a.closest('.si,.si-pop')) && r && r.isConnected) r.focus({preventScroll:true}); }
    wasOpen.current = open; }, [open]);
  useEffect(()=>{ if(open && panelRef.current && !panelRef.current.contains(document.activeElement)) panelRef.current.focus({preventScroll:true}); }, [st.ui.view, st.ui.sheet]);
  // Outside click dismisses without swallowing the click.
  useEffect(()=>{
    const down = e=>{ const s = stRef.current; if(!(s.ui.surface==='expanded'||s.ui.menu)) return;
      if(e.target.closest && e.target.closest('.si,.si-pop,.statusitem,.scen,.scenbar,.alert,.sheetwin')) return;
      dispatch({type:'COLLAPSE', restore:false}); };
    document.addEventListener('pointerdown', down, true); return ()=>document.removeEventListener('pointerdown', down, true); }, []);
  useEffect(()=>{
    const onKey = e=>{
      const s = stRef.current, L = s.life;
      const inProto = e.target.closest && e.target.closest('.scen,.scenbar');
      const typing = e.target.tagName==='INPUT' && (e.target.type==='text'||e.target.type==='number') || e.target.tagName==='TEXTAREA' || e.target.tagName==='SELECT';
      const isOpen = s.ui.surface==='expanded'||s.ui.menu;
      const sc = s.env.shortcut;
      if(e.altKey && e.code==='Space' && (sc==='⌥ Space' ? !e.ctrlKey : e.ctrlKey)){ e.preventDefault(); if(isOpen) dispatch({type:'COLLAPSE'}); else dispatch({type:s.env.display==='notch'?'EXPAND':'MENU', via:'shortcut'}); return; }
      if(e.altKey && e.shiftKey && e.code==='KeyP'){ e.preventDefault(); dispatch({type:'ENV',patch:{controls:true}}); return; }
      if(inProto) return;
      if(e.key==='Escape'){
        if(L.drag){ e.preventDefault(); dispatch({type:'LIFE',op:'drag',d:null}); return; }
        if(L.dialog || s.onboarding) return;
        if(s.settings){ dispatch({type:'SETTINGS',tab:null}); return; }
        if(s.ui.surface==='peek'){ dispatch({type:'UNPEEK'}); return; }
        if(!isOpen) return;
        e.preventDefault();
        // Owner decision 2026-12-20: Escape dismisses the whole island from any screen
        // (Home, Timer, More, a sheet or a detail) and returns focus to the previous app.
        // Back or Cmd-[ is the way to go up one level.
        dispatch({type:'COLLAPSE'}); return; }
      if(isOpen && e.metaKey && !e.altKey && !e.ctrlKey && (e.code==='BracketLeft'||e.key==='[')){
        e.preventDefault();
        if(s.ui.surface==='expanded' && s.ui.view && s.ui.view!=='home') dispatch({type:'LIFE',op:'view',v:SURF_PARENT[s.ui.view]||'home'});
        return; }
      if(!isOpen || typing) return;
      if(s.ui.view==='ai'){
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); dispatch({type:'MOVE', d:e.key==='ArrowDown'?1:-1}); }
        else if(e.key==='Enter' && e.target.tagName!=='BUTTON'){ e.preventDefault(); dispatch({type:'ACTIVATE', id:s.ui.sel}); }
        return; }
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        const root = panelRef.current; if(!root) return;
        const items = Array.from(root.querySelectorAll('[data-item],.si-li')); if(!items.length) return;
        e.preventDefault(); const i = items.indexOf(document.activeElement.closest('[data-item],.si-li'));
        const n = i<0 ? 0 : Math.max(0, Math.min(items.length-1, i+(e.key==='ArrowDown'?1:-1)));
        const el = items[n]; (el.matches('button')?el:el.querySelector('input,button')||el).focus(); }
    };
    window.addEventListener('keydown', onKey); return ()=>window.removeEventListener('keydown', onKey); }, []);
  const timerDone = L.timer && L.timer.paused==null && L.timer.deadline <= nowS(st, t);
  const controls = st.env.controls !== false;
  return html`<div class="app" data-drawer=${drawer && controls}>
    <div class="col">
      <div class="macwrap" ref=${wrapRef}><${Desktop} st=${st} dispatch=${dispatch} t=${Math.max(t, Date.now())} vp=${vp} panelRef=${panelRef}/></div>
      ${controls ? html`<div class="scenbar"><span class="pn">SwarmIsland prototype · simulated Mac</span><span class="sp"></span>
        <button class="pb" onClick=${()=>dispatch({type:'RESET'})}>Reset</button>
        <button class="pb primary" aria-expanded=${drawer} onClick=${()=>setDrawer(!drawer)}>Scenarios</button></div>`
      : html`<button class="scenpeek" aria-label="Show prototype controls" title="Show prototype controls (⌥⇧P)" onClick=${()=>dispatch({type:'ENV',patch:{controls:true}})}>•••</button>`}
    </div>
    ${drawer && controls ? html`<${Scenarios} st=${st} dispatch=${dispatch} onClose=${()=>setDrawer(false)}/>`:null}
    <div class="sr" aria-live="polite">${st.ui.announce}</div>
    <div class="sr" aria-live="assertive">${timerDone?L.timer.kind+' timer finished':''}</div>
  </div>`;
}

function start(data){
  const boot = data && data.sessions && data.env && data.life && data.life.endedTimer!==undefined && data.ui && 'sheet' in data.ui ? data : journey('jE', ENV0);
  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} boot=${boot}/>`);
}
try{ window.claude && window.claude.hot && window.claude.hot.ready ? window.claude.hot.ready(start) : start(window.claude && window.claude.hot && window.claude.hot.data || {}); }
catch(e){ document.getElementById('root').textContent = 'The prototype could not start: '+e.message; }
}
