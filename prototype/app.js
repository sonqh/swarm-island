/* SwarmIsland interactive prototype, V4.1.
   Disposable design work with synthetic data only. Not production code.
   One reducer owns every state change. The notch and the menu bar show the same panel state. */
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
// What a finished or failed task has to say, in one line
const RESULT = {
  report:['The draft is ready: 6 pages and 4 charts.','The sales spreadsheet could not be opened.'],
  review:['12 files reviewed. 2 comments to read.','The project could not be reached.'],
  auth:['Sign-in works again. All 48 checks pass.','Sign-in still fails after 3 attempts.'],
  tests:['All 214 tests pass.','3 of 214 tests failed.'],
  travel:['3 options compared, with prices.','The booking site did not respond.'],
  notes:['One page with 5 action items.','The recording could not be read.'],
};
// What a waiting task asks. A permission may carry the full command. Sample text only.
const ASK = {
  report:{input:['Which quarter should the chart use?'], permission:['Replace the 3 charts in the shared report?']},
  review:{input:['Should I review the generated files too?'], permission:['Post 2 review comments?']},
  auth:{input:['Which sign-in provider should I test?'], permission:['Run the migration on staging?','npm run db:migrate -- --env staging']},
  tests:{input:['Skip the 3 slow tests?'], permission:['Start the test database?','docker compose up -d test-db']},
};
const CHILD_ALIASES = ['Check test results','Search the codebase','Draft a summary','Verify the build'];
const PNAME = {claude:'Claude', codex:'Codex'};
const fmt = m => Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
const T0 = 13*60;
const CAP = {log:40, sessions:40, inserted:8, captures:5, reminders:12, shelf:4};

/* ---------- Initial state ---------- */
const ENV0 = {appearance:'dark', display:'notch', locked:false, reduceMotion:false, reduceTransparency:false,
  largerText:false, privateMode:false, controls:true, dock:true, quiet:false, shortcut:'⌥ Space',
  launch:true, menuEntry:true, outcome:'success', slowPerm:false};
function fresh(env){
  return {ix:0, epoch:0, seq:0, clock:T0, sessions:[], providers:{claude:{on:true,lost:null}, codex:{on:true,lost:null}},
    ui:{surface:'collapsed', view:'home', sheet:null, sel:null, frozen:null, details:null, notice:null, recent:false, say:null, go:null, meet:null, seen:[], peekAI:false},
    note:null, demo:null, focus:'Pages', windows:['Terminal','Pages'], target:null,
    onboarding:null, settings:null, log:[], sample:false, scenario:'q2', env:env||ENV0, life:lifeDefault()};
}
function mk(st,key,status,o){
  const d = LIB.find(l=>l.key===key), n = ++st.seq;
  return Object.assign({id:'s'+n, n, pane:'pane-'+n, key, provider:d.provider, alias:d.alias, ws:d.ws, host:d.host, dest:d.dest,
    status, requests:[], possible:null, startedAt:st.clock, endedAt:null, lastAt:st.clock, parent:null,
    ambiguous:false, destGone:false, sample:false, unread:false}, o||{});
}
function req(st,kind,at){ return {rid:'r'+(++st.seq), kind, at:at!=null?at:st.clock}; }
function tick(st,n){ st.clock += (n||1); }
function log(st,msg){ st.log = [fmt(st.clock)+'  '+msg].concat(st.log).slice(0,CAP.log); }

/* ---------- Ownership of transient interactions ----------
   Every exit runs through release(). It clears the resource and moves the interaction number on,
   so a late callback that still carries an old number has nothing to act on. */
function release(st){
  const ui = st.ui, L = st.life;
  st.ix++;
  if(ui.seen.length) st.sessions.forEach(s=>{ if(ui.seen.includes(s.id)) s.unread=false; }); // read once you leave, so nothing moves while you look
  ui.seen=[]; ui.peekAI=false;
  ui.sheet=null; ui.sel=null; ui.frozen=null; ui.details=null; ui.notice=null; ui.recent=false;
  L.share=null; L.mirror=false; L.dialog=null; L.permWait=null; L.drag=null; L.sel=[];
}
function closePanel(st){ release(st); st.ui.surface='collapsed'; st.ui.view='home'; st.ui.meet=null; }
const isOpen = st => st.ui.surface==='expanded';
const modal = st => !!(st.life.dialog || st.onboarding || st.settings);
function goTo(st, app){ // the app that should now hold keyboard focus
  st.windows = st.windows.filter(w=>w!==app).concat(app); st.focus = app; st.ui.go = {app, n:++st.seq};
}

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
  ['q13','13. Long list with similar names'],
];
function scenario(id, env){
  if(id && id[0]==='j') return journey(id, env);
  if(id && id[0]==='d') return demo(id, env);
  const e = Object.assign({}, env, {display:'notch', privateMode:false, locked:false});
  const st = fresh(e); st.scenario = id; st.clock = T0;
  const add = (key,status,o)=>{ const s = mk(st,key,status,o); st.sessions.push(s); tick(st,2); return s; };
  const ask = (s,kind)=>{ s.requests.push(req(st,kind)); tick(st,1); };
  switch(id){
    case 'q1': st.providers.claude.on=false; st.providers.codex.on=false; st.onboarding={step:'welcome'}; st.life.modules=modsFrom([]); st.life.perms.calendar='notDetermined'; break;
    case 'q2': add('report','running'); break;
    case 'q3': add('report','running'); add('review','running'); break;
    case 'q4': { const r=add('report','running'); add('travel','running'); tick(st,6); ask(r,'permission'); break; }
    case 'q5': {
      const keys=['auth','tests','arch','perf','docs','migr','flaky','setscr','deps','mem'];
      const ss = keys.map(k=>add(k,'running'));
      tick(st,4); ask(ss[1],'permission'); ask(ss[4],'input');
      ss[3].possible={at:st.clock}; tick(st,1);
      ss[6].status='failed'; ss[6].endedAt=st.clock; tick(st,1);
      ss[8].status='completed'; ss[8].endedAt=st.clock; tick(st,1);
      const c = mk(st,'arch','running',{parent:ss[2].id, alias:'Check test results'}); st.sessions.push(c); tick(st,1); ask(c,'permission'); break; }
    case 'q6': {
      const a=add('auth','running'), b=add('review','running'), c=add('arch','running'), d=add('report','running');
      tick(st,3); ask(b,'input'); ask(a,'permission'); tick(st,2); ask(b,'permission');
      const ch = mk(st,'arch','running',{parent:c.id, alias:'Search the codebase'}); st.sessions.push(ch); tick(st,1); ask(ch,'input');
      d.possible={at:st.clock}; tick(st,1); break; }
    case 'q7': {
      const a=add('auth','running'), t=add('tests','running'); add('report','running'); const r=add('arch','running');
      tick(st,5); a.status='failed'; a.endedAt=st.clock; tick(st,1);
      t.status='interrupted'; t.endedAt=st.clock; tick(st,1);
      r.status='unknown'; r.note='missing-start'; break; }
    case 'q8': { const t=add('tests','running'); add('auth','running'); tick(st,4); const n = replace(st,t); tick(st,2); ask(n,'input'); break; }
    case 'q9': { const r=add('review','running',{ambiguous:true}); add('auth','running'); tick(st,3); ask(r,'permission'); break; }
    case 'q10': { st.env.display='external';
      const a=add('report','running'), b=add('auth','running'); add('tests','running'); tick(st,3); ask(b,'permission'); a.possible={at:st.clock}; break; }
    case 'q11': { st.env.privateMode=true; const a=add('report','running'); add('notes','running'); tick(st,3); ask(a,'input'); break; }
    case 'q12': { add('auth','running'); const b=add('tests','running'); add('report','running'); tick(st,3); ask(b,'permission');
      st.providers.codex.on=false; st.providers.codex.lost=st.clock; tick(st,1); break; }
    case 'q13': { const ws=['Q4 report','Q3 report','Finance','Board pack'];
      for(let i=0;i<16;i++) add('report','running',{alias:'Prepare quarterly report'+(i%4?', part '+(i%4+1):''), ws:ws[Math.floor(i/4)]});
      tick(st,3); ask(st.sessions[2],'input'); ask(st.sessions[6],'input'); break; }
  }
  st.life.base = st.life.shown = st.clock*60; st.life.realAt = Date.now();
  st.log=[]; log(st,'Scenario loaded: '+SCENARIOS.find(s=>s[0]===id)[1]);
  return st;
}

/* ---------- Derived model ---------- */
// The route is checked again at the moment of activation. Nothing here trusts an earlier frame.
function route(st, s){
  if(s.status==='removed') return {why:'ended'};
  const other = st.sessions.find(x=>x.id!==s.id && x.pane===s.pane && x.status!=='removed' && x.n>s.n);
  if(other) return {why:'replaced'};
  if(s.status==='ended') return {why:'ended'};
  if(!st.providers[s.provider].on && !s.sample) return {why:'lost'};
  if(s.ambiguous) return {why:'ambiguous'};
  if(s.destGone) return {why:'gone'};
  if(s.dest==='manual') return {why:'manual'};
  return {type:s.dest, exact:s.dest!=='app'};
}
function view(st){
  return st.sessions.filter(s=>s.status!=='removed').map(s=>{
    const lost = !st.providers[s.provider].on && !s.sample;
    let kind; // c confirmed, p possible, u unknown, r running, f failed, i interrupted, d done, e ended
    if(s.status==='ended') kind='e';
    else if(s.requests.length && !lost) kind='c';
    else if(s.requests.length || s.possible) kind='p';
    else if(lost && s.status==='running') kind='u';
    else kind={running:'r',failed:'f',interrupted:'i',completed:'d',unknown:'u'}[s.status]||'u';
    const waitAt = s.requests.length ? Math.min(...s.requests.map(r=>r.at)) : (s.possible? s.possible.at : null);
    return Object.assign({}, s, {kind, lost, waitAt, route:route(st,s)});
  });
}
const isFresh = r => r.unread && (r.kind==='d'||r.kind==='f');
function counts(rows){
  const c = {sessC:0, sessP:0, run:0, stop:0, done:0, seen:0, fresh:0, by:[]};
  rows.forEach(r=>{ if(isFresh(r)){ c.fresh++; return; } const k = {c:'sessC',p:'sessP',r:'run',f:'stop',i:'stop',e:'stop',d:'done',u:'seen'}[r.kind]; c[k]++; if(r.kind==='c' && !c.by.includes(r.provider)) c.by.push(r.provider); });
  return c;
}
const byWait = (a,b)=>a.waitAt-b.waitAt || a.n-b.n;
function oldestWait(rows){ // confirmed requests only, verified route first
  const c = rows.filter(r=>r.kind==='c').sort(byWait);
  return c.find(r=>r.route.exact) || c[0] || null;
}
const SECTIONS = [['need','Needs you','Needs an answer in its own app'],['fresh','New results',null],['hint','May need you','Not confirmed by the app'],['run','In progress'],['stop','Stopped'],['seen','Last seen','No current report'],['recent','Recent']];
const SECT_OF = {c:'need',p:'hint',r:'run',f:'stop',i:'stop',e:'stop',u:'seen',d:'recent'};
const sectOf = r => isFresh(r) ? 'fresh' : SECT_OF[r.kind];
function liveSections(rows){
  const cmp = {need:byWait, hint:byWait, run:(a,b)=>a.startedAt-b.startedAt||a.n-b.n}, late=(a,b)=>(b.endedAt||b.lastAt)-(a.endedAt||a.lastAt)||a.n-b.n;
  return SECTIONS.map(([k])=>({k, rows:rows.filter(r=>sectOf(r)===k).sort(cmp[k]||late).slice(0, k==='recent'?8:undefined)})).filter(g=>g.rows.length);
}
// While a task is selected the list keeps its order. New rows go to the end and ended rows keep their place.
function ordered(st){
  const rows = view(st), live = liveSections(rows), fr = st.ui.frozen;
  let groups = live, added = [], drift = false;
  if(fr){
    const known = new Set([].concat(...fr.map(g=>g.ids)));
    groups = fr.map(g=>({k:g.k, rows:g.ids.map(id=>rows.find(r=>r.id===id)||{id, gone:true})}));
    added = rows.filter(r=>!known.has(r.id));
    if(added.length) groups = groups.filter(g=>g.k!=='recent').concat({k:'new', rows:added}, groups.filter(g=>g.k==='recent'));
    const ids = gs=>gs.map(g=>g.k+':'+g.rows.map(r=>r.id).join()).join('|');
    drift = ids(groups)!==ids(live);
  }
  const flat = [].concat(...groups.filter(g=>g.k!=='recent'||st.ui.recent).map(g=>g.rows)).filter(r=>!r.gone);
  return {rows, groups, flat, drift};
}
function freeze(st){ if(!st.ui.frozen) st.ui.frozen = liveSections(view(st)).map(g=>({k:g.k, ids:g.rows.map(r=>r.id)})); }
function select(st, id){ freeze(st); st.ui.sel = id; }

/* ---------- Text that depends on privacy. Always built while rendering, never stored. ---------- */
const priv = st => st.env.privateMode;
function title(st, r){
  if(!priv(st)) return r.alias;
  const same = st.sessions.filter(s=>s.provider===r.provider); // a stable number keeps rows apart without a name
  return PNAME[r.provider]+(r.parent?' subtask ':' task ')+(same.findIndex(s=>s.id===r.id)+1);
}
const wsLabel = (st, r) => priv(st) ? null : r.ws;
function statusText(r){
  const P = PNAME[r.provider];
  if(r.kind==='c') return P+' needs your input'+(r.requests.length>1 ? ' · '+r.requests.length+' requests' : '');
  if(r.kind==='p') return r.lost ? 'May need you · connection lost' : P+' may need you';
  if(r.kind==='u') return r.lost ? 'Last seen '+fmt(r.lastAt) : (r.note==='missing-start'?'Status unknown':'Waiting for an update');
  return {r:'Working', f:'Stopped with an error', i:'Interrupted', e:'Session ended', d:'Finished'}[r.kind]||'';
}
function askOf(st, r){ // the oldest open question. Null in Private mode and when the app gave no text.
  if(priv(st) || r.kind!=='c') return null;
  const q = r.requests.slice().sort((a,b)=>a.at-b.at)[0], x = r.parent ? null : ASK[r.key] && ASK[r.key][q.kind];
  return x ? {q:x[0], cmd:x[1]||null} : null;
}
const resultText = (st, r) => priv(st) || !'df'.includes(r.kind) ? null : RESULT[r.key] ? RESULT[r.key][r.kind==='d'?0:1] : r.kind==='d' ? 'Open it to see the result.' : 'Open it to see what happened.';

/* ---------- What assistants have to say: one wording for the message, the marker, Peek and the live region ---------- */
function assistants(st){ // the groups the marker shows, most important first. Null when there is nothing.
  if(!st.life.modules.ai || st.env.locked) return null;
  const rows = view(st), need = rows.filter(r=>r.kind==='c').sort(byWait), fresh = rows.filter(isFresh), work = rows.filter(r=>r.kind==='r' && !r.parent), g = [];
  if(need.length) g.push({k:'need', rows:need});
  if(fresh.length) g.push({k:'result', rows:fresh});
  if(!g.length && work.length) g.push({k:'work', rows:work});
  return g.length ? g : null;
}
const provs = rows => [...new Set(rows.map(r=>r.provider))];
const markOf = g => g.k==='need' ? 'c' : g.k==='work' ? null : g.rows.some(r=>r.kind==='f') ? 'f' : 'd';
function describe(st, g, short){ // short leaves out the question where space is tight
  const n = g.rows.length, r = g.rows[0], P = PNAME[r.provider], bad = g.rows.filter(x=>x.kind==='f').length, nm = g.rows.map(x=>title(st,x));
  const ask = n===1 && !short && askOf(st, r), res = n===1 && !short && g.k==='result' && resultText(st, r);
  if(ask) return {title:ask.q, cmd:ask.cmd, sub:P+' needs you · '+r.ws+(r.requests.length>1?' · '+r.requests.length+' requests':'')};
  if(res) return {title:P+(bad?' task failed':' finished'), sub:res};
  if(n===1) return {title:{need:P+' needs your input', work:P+' is working', result:bad?P+' task failed':P+' finished'}[g.k], sub:nm[0]};
  return {title:{need:n+' tasks need you', work:n+' tasks in progress', result:!bad?n+' tasks finished':bad===n?n+' tasks failed':(n-bad)+' finished, '+bad+' failed'}[g.k],
    sub:priv(st) ? provs(g.rows).map(p=>PNAME[p]).join(' and ') : nm[0]+' and '+(n-1)+' more'};
}
function noteGroup(st){ // the live message, rebuilt from current state. A task that moved on leaves it.
  const N = st.note; if(!N) return null;
  const rows = view(st).filter(r=>N.ids.includes(r.id) && (N.k==='need' ? r.kind==='c' : isFresh(r)));
  return rows.length ? {k:N.k, rows} : null;
}
// A message opens the island for a moment only when that cannot get in the way. The marker changes every time.
function announce(st, s, k, a){
  const L = st.life, T = L.timer, focus = T && !T.done && T.paused==null && T.kind==='Focus';
  const why = st.env.locked ? 'locked' : st.env.quiet ? 'Quiet mode' : L.drag ? 'a file is being dragged' : isOpen(st)||modal(st) ? 'something is open' : a.near || st.ui.surface==='peek' ? 'the pointer is at the island'
    : L.joined ? 'you are in a meeting' : focus && k==='result' ? 'a Focus timer is running' : null;
  if(why){ log(st,'Marker only, because '+why); return; }
  const N = st.note, until = a.real+(k==='need'?7000:5200);
  if(N && N.k==='need' && k==='result') return; // a request keeps the floor
  st.note = N && N.k===k ? Object.assign(N, {ids:N.ids.filter(i=>i!==s.id).concat(s.id), until}) : {k, ids:[s.id], until, held:false, n:++st.seq};
}
function actionLabel(r){
  if(r.route.why) return 'How to find it';
  return {conversation:'Open conversation', app:'Open '+PNAME[r.provider], tab:'Open terminal', pane:'Open terminal'}[r.route.type];
}
const DEST_TEXT = {conversation:'Exact conversation, verified link', app:'App only. The exact conversation is not known.', tab:'Exact terminal tab', pane:'Exact tmux pane'};
const WHY_TEXT = {ended:'Session ended', replaced:'Pane now belongs to another session', lost:'Unavailable while disconnected', ambiguous:'Two windows match', gone:'Window closed', manual:'No verified destination'};
function instructions(st, r){
  const t = priv(st) ? 'the task' : '“'+r.alias+'”', w = priv(st) ? 'its project' : '“'+r.ws+'”', P = PNAME[r.provider];
  if(r.host==='desktop') return ['Open '+P+'.', 'In the sidebar, choose '+w+'.', 'Select '+t+'. Answer the request there.'];
  if(r.host==='tmux') return ['Switch to your terminal app.', 'Find the window for '+w+'.', 'Attach to the tmux session and pick the pane running '+P+'.'];
  return ['Switch to your terminal app.', 'Find the tab for '+w+'.', 'Look for '+P+' working on '+t+'.'];
}
function noticeView(st, n){
  const r = st.sessions.find(s=>s.id===n.id); if(!r) return null;
  const P = PNAME[r.provider], steps = instructions(st, r), nm = title(st, r);
  const again = 'Choose a task to continue.';
  switch(n.code){
    case 'ambiguous': return {warn:true, title:'Two '+(r.host==='desktop'?P+' windows':'terminal windows')+' match this task', body:'SwarmIsland cannot tell which one is right, so it opened nothing. '+again, steps};
    case 'replaced': return {warn:true, title:'This terminal pane now runs a different session', body:'The task you chose has ended. SwarmIsland did not open the new session for you. '+again, steps};
    case 'ended': return {warn:true, title:'The task you selected has ended', body:nm+' is no longer running. Nothing was opened. '+again};
    case 'gone': return {title:'How to find it', body:'The window that ran this task has closed. Nothing was opened.', steps};
    case 'lost': return {title:'How to find it', body:P+' is disconnected, so SwarmIsland cannot confirm where this task is now. Nothing was opened.', steps};
    case 'app': return {title:P+' needs your input', body:'SwarmIsland can open '+P+', but it cannot verify the exact conversation.', steps};
    default: return {title:'How to find it', body:'This task has no verified destination. Nothing was opened.', steps};
  }
}
const sentence = x => /[.?!]$/.test(x) ? x : x+'.';
function sayText(st){
  const s = st.ui.say; if(!s || st.env.locked) return '';
  if(s.k==='timer') return s.kind+' timer finished';
  if(s.k==='text') return s.text;
  const g = noteGroup(st); if(g && g.rows.some(r=>r.id===s.id)){ const d = describe(st,g); return sentence(d.title)+' '+d.sub; }
  const r = view(st).find(x=>x.id===s.id); return r ? PNAME[r.provider]+': '+statusText(r) : '';
}
function hudView(st, h){
  const files = n=>n===1?'1 file':n+' files', one = h.srcs && h.srcs.length===1 ? fileName(st, h.srcs[0]) : null;
  switch(h.k){
    case 'nav': { const r = st.sessions.find(s=>s.id===h.id); const P = PNAME[r.provider];
      if(h.type==='app') return {icon:'open', title:'Opened '+P, sub:'Find '+(priv(st)?'the task':'“'+r.alias+'”')+' in its sidebar'};
      return {icon:'check', title:h.type==='conversation'?'Opened conversation':h.type==='pane'?'Opened tmux pane':'Opened terminal tab', sub:title(st,r)}; }
    case 'staged': return {icon:'tray', title:h.srcs.length?'Added to Shelf':'Already on Shelf', sub:h.srcs.length ? (one||files(h.srcs.length))+(h.dup?' · '+h.dup+' already there':'') : files(h.dup)+' already there'};
    case 'full': return {icon:'warn', title:'Shelf is full', sub:'It holds '+CAP.shelf+' files. Nothing was added.'};
    case 'inserted': return {icon:'doc', title:h.win==='Mail'?'Attached to Mail draft':'Added to document', sub:one||files(h.srcs.length)};
    case 'blocked': return {icon:'warn', title:'File unavailable', sub:'Nothing was inserted'};
  }
  return h;
}

/* ---------- Everyday model (synthetic data only) ---------- */
const DAY_LABEL = 'Thu 17 Dec', DAY_LONG = 'Thursday 17 December';
const MODULES = [
  ['media','Music and podcasts','music'],['shelf','File Shelf','tray'],['share','AirDrop and Share','share'],
  ['calendar','Meetings and calendar','cal'],['timer','Focus timer','timer'],['reminders','Notes and reminders','note'],
  ['ai','AI assistants','swarm'],['system','Battery and accessories','bolt'],
  ['weather','Weather','sun'],['clock','World clock','globe'],['mirror','Camera mirror','cam']];

const INTERESTS = [
  ['media','Music and podcasts','music',['media'],'Shows what is playing and lets you pause or skip.','Now-playing details that your music app shares.','Only while something plays.'],
  ['files','Files and sharing','tray',['shelf','share'],'A shelf by the notch for files you are moving, plus AirDrop.','A reference to each file you drop. Files are never copied or uploaded.','Only when you drop a file.'],
  ['calendar','Meetings and calendar','cal',['calendar','mirror'],'Your next meeting with a Join button.','Calendar access. macOS asks the first time you open Calendar here.','When you open the view, and at meeting start and end times.'],
  ['timer','Focus and timers','timer',['timer'],'Pomodoro and quick timers by the notch.','Nothing.','Only while a timer runs.'],
  ['notes','Notes and reminders','note',['reminders'],'Quick capture and today’s reminders.','Reminders access, asked when you first add one.','When you open the view.'],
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
  // A web player reports fewer controls. SwarmIsland shows only those it reports.
  {t:'Rainy Evening Mix', a:'Quiet Room', p:'YouTube in Edge', d:3540, art:['#2b3350','#9fc3ff','arc'], seek:true, vol:false, web:true, noPrev:true},
  {t:'Late Train Home', a:'Quiet Room', p:'YouTube in Edge', d:2710, art:['#3a2440','#ffc2a1','dots'], seek:true, vol:false, web:true, noPrev:true},
];
const DESK_FILES = [
  {id:'f1', kind:'screenshot', ext:'png', name:'Screenshot 10.21.png', size:'1.2 MB'},
  {id:'f2', kind:'file', ext:'xlsx', name:'Q4 Budget v3.xlsx', size:'284 KB'},
  {id:'f3', kind:'file', ext:'pdf', name:'Contract draft.pdf', size:'2.4 MB'},
  {id:'f4', kind:'folder', ext:'', name:'Brand assets', size:'18 items'},
  {id:'f5', kind:'image', ext:'jpg', name:'Team offsite.jpg', size:'3.8 MB'},
];
const CITIES = {
  'Ho Chi Minh City':{off:7, now:[31,'Partly cloudy'], hl:[33,25], f:[['+1 h',32,'Sunny'],['+3 h',30,'Showers'],['+6 h',28,'Cloudy']]},
  'Amsterdam':{off:1, now:[7,'Light rain'], hl:[8,4], f:[['+1 h',7,'Rain'],['+3 h',6,'Cloudy'],['+6 h',5,'Clear']]},
  'London':{off:0, now:[9,'Overcast'], hl:[10,6], f:[['+1 h',9,'Cloudy'],['+3 h',8,'Drizzle'],['+6 h',7,'Cloudy']]},
  'New York':{off:-5, now:[2,'Clear'], hl:[4,-3], f:[['+1 h',1,'Clear'],['+3 h',0,'Clear'],['+6 h',-1,'Cloudy']]},
};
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
const SRC = {}; DESK_FILES.forEach(f=>{ SRC[f.id]=f; });
const RECIPIENTS = [{id:'r1',n:'Linh’s iPhone',type:'iPhone'},{id:'r2',n:'Minh’s MacBook Air',type:'MacBook Air'},{id:'r3',n:'Studio iPad',type:'iPad'}];
const ALL_MODS = MODULES.map(m=>m[0]);
function lifeDefault(){ return {base:10*3600+25*60, realAt:Date.now(), shown:10*3600+25*60, tick:0,
  modules:modsFrom(ALL_MODS), media:null, events:dayEvents(), joined:null,
  shelf:[], sel:[], deskSel:[], avail:{}, removed:null, inserted:[], drag:null, share:null,
  perms:{calendar:'granted', camera:'notDetermined'}, dialog:null, permWait:null, mirror:false,
  timer:null, endedTimer:null, hud:null, chosen:null, captures:[], reminders:reminders0(),
  city:'Ho Chi Minh City', clocks:['Amsterdam','London','New York'], power:{level:64,charging:false}, headphones:false, nextId:0}; }
const nowS = (st, real) => st.life.base + Math.max(0, real - st.life.realAt)/1000;
const hm = s => fmt(Math.floor(s/60)%1440);
const mmss = s => { s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
const trackName = (st, tr) => priv(st) && tr.web ? {t:'Video playing', a:tr.p} : tr; // a page title can say a lot on a shared screen
function mediaPos(M, real){ const tr=TRACKS[M.idx]; if(tr.live) return 0; return Math.min(tr.d, M.pos + (M.playing ? (real-M.at)/1000 : 0)); }
const evTitle = (st,e) => priv(st) ? 'Meeting' : e.t;
function overlaps(L, e){ return L.events.filter(x=>x.id!==e.id && !x.dupOf && x.s < e.s+e.d && e.s < x.s+x.d); }
function fileName(st, src){ const f = SRC[src]; return priv(st) ? (f.kind==='folder'?'Folder':f.ext.toUpperCase()+' file') : f.name; }
const recipient = (st, r) => priv(st) ? r.type : r.n;
const availOf = (L, src) => L.avail[src]||'ok';
const badOf = (L, ids) => L.shelf.filter(x=>ids.includes(x.id) && availOf(L,x.src)!=='ok');

const calOn = L => L.modules.calendar && L.perms.calendar==='granted';
const ahead = (L, now) => L.events.filter(e=>!e.dupOf && (e.s+e.d)*60>now).sort((a,b)=>a.s-b.s||(a.id<b.id?-1:1));
const urgentMeeting = (L, now) => !calOn(L) ? null : ahead(L, now).find(e=>{ const dt=e.s*60-now; return dt<=120 && dt>-300 && L.joined!==e.id; })||null;
function homeMeeting(st, now){ // the event shown when the panel opened stays until it ends
  const L = st.life, up = ahead(L, now);
  return up.find(e=>e.id===st.ui.meet) || urgentMeeting(L, now) || up.find(e=>e.id===L.joined) || up.find(e=>e.s*60-now>-300) || up[0] || null;
}

/* The main area belongs to the day: music, meetings, timers. Assistants have their own marker beside it.
   A valid explicit choice wins. Nothing rotates. */
function compactPick(st, now){
  const L = st.life, M = L.modules, T = M.timer ? L.timer : null, um = urgentMeeting(L, now);
  const timer = T && {kind:T.done?'timerdone':'timer', T};
  const media = M.media && L.media ? {kind:'media'} : null;
  const next = calOn(L) ? homeMeeting(st, now) : null;
  const chosen = {timer, music:media, meeting:next && {kind:'meeting', ev:next}}[L.chosen];
  const auto = (T && T.done && timer) || (um && {kind:'meeting', ev:um}) || timer || media || null;
  if(!chosen) return auto;
  return Object.assign({}, chosen, {also:auto && auto.kind!==chosen.kind && auto.kind!=='media' && auto.kind!=='timer' ? auto : null});
}

/* Next: the short list on Home. One fixed order, no scoring.
   A meeting about to start, then requests, possible requests, failures, the next meeting and results. */
const NEXT_MAX = 3;
function nextItems(st, now){
  const L = st.life, rows = L.modules.ai ? view(st) : [], late = (a,b)=>b.endedAt-a.endedAt||a.n-b.n, T = rs=>rs.map(r=>({k:'task', id:r.id, was:r.kind}));
  const ev = calOn(L) ? homeMeeting(st, now) : null, um = urgentMeeting(L, now), meet = ev ? [{k:'meet', id:ev.id}] : [], soon = um && ev && um.id===ev.id;
  const list = [].concat(soon?meet:[], T(rows.filter(r=>r.kind==='c').sort(byWait)), T(rows.filter(r=>r.kind==='p').sort(byWait)), T(rows.filter(r=>r.kind==='f'&&isFresh(r)).sort(late)), soon?[]:meet, T(rows.filter(r=>r.kind==='d'&&isFresh(r)).sort(late)));
  const top = list.slice(0, NEXT_MAX);
  if(meet.length && !top.some(x=>x.k==='meet')) top[NEXT_MAX-1] = meet[0]; // the next meeting always has a place
  return top;
}
// The list is taken once, when Home opens. New work changes the Assistants count, so no button moves under the pointer.
function pinNext(st, real){
  const ui = st.ui;
  if(!isOpen(st) || ui.view!=='home'){ ui.next = null; return st; }
  if(!ui.next) ui.next = nextItems(st, nowS(st, real));
  else if(!ui.next.some(x=>x.k==='meet')){ const m = nextItems(st, nowS(st, real)).find(x=>x.k==='meet'); if(m && ui.next.length<NEXT_MAX) ui.next.push(m); } // calendar access just arrived
  return st;
}

/* Work that is due. A finished timer fires once because the done flag is stored. */
function settle(st, real, near){
  const L = st.life, T = L.timer, now = nowS(st, real);
  if(T && !T.done && T.paused==null && T.deadline<=now){ T.done=true; L.shown=now; st.ui.say={k:'timer', kind:T.kind}; log(st, T.kind+' timer reached its deadline'); }
  if(L.hud && L.hud.until<=real) L.hud=null;
  if(st.note && !st.note.held && st.note.until<=real) st.note=null;
  while(st.demo && st.demo.length && st.demo[0].at<=real){ const d = st.demo.shift(), s = st.sessions.find(x=>x.key===d.key); event(st, {ev:d.ev, key:d.key, target:s&&s.id, real, near}); }
}
// The earliest real event ahead, or null. A passing minute is not an event.
function nextDue(st, real){
  const L = st.life, now = nowS(st, real), at = s=>L.realAt+(s-L.base)*1000, due = [];
  if(L.timer && !L.timer.done && L.timer.paused==null) due.push(at(L.timer.deadline));
  if(L.hud) due.push(L.hud.until);
  if(st.note && !st.note.held) due.push(st.note.until);
  if(st.demo && st.demo.length) due.push(st.demo[0].at);
  if(calOn(L)) L.events.forEach(e=>{ if(!e.dupOf) [e.s*60-120, e.s*60, e.s*60+300, (e.s+e.d)*60].forEach(s=>{ if(s>now) due.push(at(s)); }); });
  return due.length ? Math.max(real, Math.min(...due)) : null;
}

function lifeReduce(st, a){
  const L = st.life, ui = st.ui, real = a.real, now = nowS(st, real);
  const id = p => p+(++L.nextId);
  const hud = o => { if(o.system && (st.env.quiet || !L.modules.system)){ log(st,'Update kept quiet: '+o.title); return; } L.hud = Object.assign({n:++st.seq, until:real+(o.system?3400:2400)}, o); };
  const startTimer = (dur, kind)=>{ L.endedTimer=null; L.modules.timer=true; L.timer={id:id('t'), kind, dur, deadline:now+dur, paused:null, done:false}; L.shown=now; log(st, kind+' started: '+Math.round(dur/60)+' min, ends '+hm(now+dur)); };
  const stage = srcs => {
    const add = srcs.filter((s,i)=>SRC[s] && srcs.indexOf(s)===i && !L.shelf.find(x=>x.src===s)), dup = srcs.length-add.length;
    if(L.shelf.length+add.length>CAP.shelf){ hud({k:'full'}); log(st,'Shelf is full. Nothing was added.'); return; }
    const items = add.map(src=>({id:id('f'), src})); L.shelf.push(...items);
    if(isOpen(st)) L.sel = items.map(x=>x.id);
    if(add.length) log(st,'Added '+add.length+' to Shelf (reference only, nothing copied)'); if(dup) log(st,dup+' already on Shelf, nothing added twice');
    hud({k:'staged', srcs:add, dup});
  };
  const insert = (items, win) => {
    if(!items.length || items.some(x=>availOf(L,x.src)!=='ok')){ hud({k:'blocked'}); log(st,'Insert refused: a file is unavailable'); return; }
    items.forEach(x=>L.inserted.push({n:++st.seq, win, src:x.src})); L.inserted = L.inserted.slice(-CAP.inserted);
    goTo(st, win); closePanel(st); hud({k:'inserted', srcs:items.map(x=>x.src), win}); log(st,'Inserted '+items.length+' into '+win+'. Shelf keeps its reference.');
  };
  const pickShelf = ids => L.shelf.filter(x=>ids.includes(x.id));
  switch(a.op){
    case 'jump': L.base += a.s; L.shown = now+a.s; st.clock += Math.round(a.s/60); log(st,'Time moved forward '+Math.round(a.s/60)+' min'); settle(st, real); return st;
    case 'settle': L.tick = real; L.shown = now; return st;
    case 'module': L.modules[a.k]=a.v; if(!a.v){ if(a.k==='timer') L.timer=null; if(a.k==='mirror') L.mirror=false; } log(st,(a.v?'Enabled ':'Disabled ')+a.k); return st;
    case 'choose': L.chosen = a.v||null; log(st, L.chosen?'Island shows '+L.chosen+' while it is active':'Island chooses automatically'); return st;
    // media
    case 'mstart': L.media = {idx:a.idx||0, playing:true, pos:a.pos||0, at:real}; log(st,'Playing '+TRACKS[L.media.idx].t); return st;
    case 'mtoggle': if(!L.media) return st; L.media.pos = mediaPos(L.media, real); L.media.at=real; L.media.playing=!L.media.playing; log(st,(L.media.playing?'Resumed ':'Paused ')+TRACKS[L.media.idx].t+' at '+mmss(Math.floor(L.media.pos))); return st;
    case 'mnext': case 'mprev': { const M = L.media; if(!M) return st;
      if(a.op==='mprev' && mediaPos(M, real)>3){ M.pos=0; M.at=real; return st; }
      const same = TRACKS.map((t,i)=>i).filter(i=>TRACKS[i].p===TRACKS[M.idx].p), k = same.indexOf(M.idx);
      M.idx = same[(k+(a.op==='mnext'?1:same.length-1))%same.length]; M.pos=0; M.at=real; log(st,'Track: '+TRACKS[M.idx].t); return st; }
    case 'mstop': L.media=null; log(st,'Media session ended'); return st;
    // timer
    case 'tstart': startTimer(a.dur, a.kind||'Focus'); if(ui.sheet==='custom') ui.sheet=null; return st;
    case 'tpause': { const T=L.timer; if(T && !T.done && T.paused==null){ T.paused=T.deadline-now; log(st,'Timer paused at '+mmss(T.paused)); } return st; }
    case 'tresume': { const T=L.timer; if(T && T.paused!=null){ T.deadline=now+T.paused; T.paused=null; L.shown=now; log(st,'Timer resumed, ends '+hm(T.deadline)); } return st; }
    case 'tend': if(L.timer && !L.timer.done){ L.endedTimer=L.timer; L.timer=null; log(st,'Timer ended. Undo is available.'); } return st;
    case 'tundo': { const T=L.endedTimer; L.endedTimer=null; if(!T) return st;
      if(T.paused==null && T.deadline<=now){ ui.say={k:'text', text:'The timer’s end time has passed'}; log(st,'Undo refused: the end time has passed'); return st; }
      L.timer=T; log(st,'Timer restored'); return st; }
    case 'tfinish': if(L.timer && !L.timer.done){ L.timer.paused=null; L.timer.deadline=now; settle(st, real); } return st;
    case 'tack': L.timer=null; return st;
    // calendar
    case 'join': { const e=L.events.find(x=>x.id===a.id); if(!e||!e.app||(e.s+e.d)*60<=now) return st;
      L.joined=e.id; goTo(st,'Meeting'); closePanel(st); log(st,'Joined a meeting in '+e.app+' (simulated, one explicit click)'); return st; }
    case 'leave': L.joined=null; st.windows=st.windows.filter(w=>w!=='Meeting'); st.focus=st.windows[st.windows.length-1]||'Finder'; log(st,'Left meeting'); return st;
    case 'soon': { const s = Math.ceil(now/60)+5; L.events.push({id:id('e'), t:'Vendor sync', s, d:30, app:'Zoom'}); L.events=L.events.slice(-12); log(st,'New meeting at '+fmt(s)); return st; }
    // permissions: the reply must match the prompt that asked
    case 'askperm': L.dialog = {perm:a.perm, ix:++st.ix}; return st;
    case 'askcancel': L.dialog=null; log(st,'Prompt closed. Access unchanged.'); return st;
    case 'answer': { const d=L.dialog; if(!d || d.ix!==a.ix) return st; L.dialog=null; L.permWait={perm:d.perm, ix:d.ix, v:a.v};
      return st.env.slowPerm ? st : lifeReduce(st,{op:'permreply', ix:d.ix, real}); }
    case 'permreply': { const w=L.permWait; if(!w || w.ix!==a.ix)return st; // the prompt that asked is gone
      L.permWait=null; L.perms[w.perm]=w.v; log(st,(w.perm==='calendar'?'Calendar':'Camera')+' access '+(w.v==='granted'?'allowed':'not allowed'));
      if(w.perm==='camera' && w.v==='granted' && isOpen(st) && ui.view==='mirror') L.mirror=true; return st; }
    case 'askagain': L.perms={calendar:'notDetermined', camera:'notDetermined'}; L.mirror=false; log(st,'Permissions reset to not asked'); return st;
    case 'mirror': L.mirror = !!a.v && L.perms.camera==='granted' && isOpen(st) && ui.view==='mirror'; log(st, L.mirror?'Camera on (synthetic image)':'Camera released'); return st;
    case 'remdone': { const r=L.reminders.find(x=>x.id===a.id); if(r) r.done=!r.done; return st; }
    case 'capture': { const t=(a.text||'').trim(); if(!t) return st; L.captures = [{id:id('c'), kind:a.kind, text:t}].concat(L.captures).slice(0,CAP.captures);
      if(a.kind==='Reminder') L.reminders = L.reminders.concat({id:id('m'), t, due:'Today', done:false}).slice(-CAP.reminders);
      log(st,'Captured '+a.kind.toLowerCase()+' (kept in memory only)'); return st; }
    // shelf
    case 'stage': if(!st.env.locked) stage(a.srcs); if(ui.sheet==='samples') ui.sheet=null; L.deskSel=[]; return st;
    case 'desksel': L.deskSel = a.only ? [a.src] : L.deskSel.includes(a.src) ? L.deskSel.filter(x=>x!==a.src) : L.deskSel.concat(a.src); return st;
    case 'shelfsel': L.sel = L.sel.includes(a.id) ? L.sel.filter(x=>x!==a.id) : L.sel.concat(a.id); return st;
    case 'deselbad': { const bad=badOf(L,L.sel).map(x=>x.id); L.sel=L.sel.filter(x=>!bad.includes(x)); return st; }
    case 'unstage': { const items = L.shelf.map((x,i)=>({x,i})).filter(o=>a.ids.includes(o.x.id)); if(!items.length) return st;
      L.removed={items}; L.shelf=L.shelf.filter(x=>!a.ids.includes(x.id)); L.sel=L.sel.filter(x=>!a.ids.includes(x)); if(L.share){ L.share=null; ui.sheet=null; }
      log(st,'Removed '+items.length+' from Shelf. The original is unchanged.'); return st; }
    case 'undoremove': { const R=L.removed; if(!R) return st; const back=R.items.filter(o=>!L.shelf.find(x=>x.src===o.x.src));
      if(L.shelf.length+back.length>CAP.shelf){ ui.say={k:'text', text:'Shelf is full. Remove a file first.'}; log(st,'Undo refused: Shelf is full'); return st; }
      back.forEach(o=>L.shelf.splice(Math.min(o.i,L.shelf.length),0,o.x)); L.removed=null; log(st,'Restored to Shelf'); return st; }
    case 'clear': L.removed=null; L.shelf=[]; L.sel=[]; L.captures=[]; log(st,'Shelf and notes cleared. Original files are unchanged.'); return st;
    case 'avail': { if(a.v==='ok') L.avail={}; else { const x=L.shelf.find(y=>availOf(L,y.src)==='ok' && (!L.share||L.share.ids.includes(y.id))) || L.shelf.find(y=>availOf(L,y.src)==='ok'); const src = x ? x.src : L.removed && L.removed.items[0].x.src; if(src) L.avail[src]=a.v; }
      log(st, a.v==='ok'?'All sample files available again':a.v==='missing'?'An original file moved or was deleted':'File access was revoked'); return st; }
    case 'insert': insert(pickShelf(L.sel), a.win); return st;
    // drag: one owner, one number
    case 'dragstart': if(st.env.locked||modal(st)) return st; closePanel(st); L.hud=null; L.drag={id:a.id, items:a.items, from:a.from, zone:null}; return st;
    case 'dragzone': if(L.drag && L.drag.id===a.id) L.drag.zone=a.zone; return st;
    case 'dragend': if(L.drag && L.drag.id===a.id) L.drag=null; return st;
    case 'drop': { const d=L.drag; if(!d || d.id!==a.id) return st; L.drag=null;
      if(d.from==='desk' && a.zone==='shelf'){ stage(d.items); L.deskSel=[]; }
      else if(d.from==='shelf' && a.win) insert(L.shelf.filter(x=>d.items.includes(x.src)), a.win); return st; }
    // sharing: recipient and files are checked again when Send arrives
    case 'share': { const ids=L.sel.slice(); if(!ids.length || badOf(L,ids).length) return st; L.share={ids, to:null, step:'choose', ix:++st.ix}; ui.sheet='share'; return st; }
    case 'shareto': if(L.share && L.share.step==='choose' && RECIPIENTS.find(r=>r.id===a.to)) L.share.to=a.to; return st;
    case 'sharesend': { const S=L.share; if(!S || S.ix!==a.ix || S.step!=='choose' || !S.to) return st;
      const items=pickShelf(S.ids); if(items.length!==S.ids.length || badOf(L,S.ids).length){ log(st,'Send refused: a file is unavailable'); return st; }
      S.step='sent'; S.n=items.length; log(st,'AirDrop to '+RECIPIENTS.find(r=>r.id===S.to).type+', '+items.length+(items.length===1?' file':' files')+' (simulated, no transfer)'); return st; }
    // power and accessories
    case 'charger': L.power.charging=a.v; hud({system:true, icon:'bolt', title:a.v?'Charging':'On battery', sub:L.power.level+'%'}); log(st,'Charger '+(a.v?'connected':'disconnected')); return st;
    case 'lowbat': L.power={level:10, charging:false}; hud({system:true, icon:'battery', title:'Battery low', sub:'10%'}); log(st,'Battery low event'); return st;
    case 'hp': L.headphones=a.v; hud({system:true, icon:'hp', title:a.v?'Studio Headphones':'Headphones disconnected', sub:a.v?'72%':'Off'}); return st;
  }
  return st;
}
function journey(id, env){
  const st = fresh(Object.assign({}, env, {display:id==='jN'?'external':'notch', privateMode:false, locked:false, quiet:false})); st.scenario=id; const L = st.life;
  const at = (h,m)=>{ L.base=L.shown=h*3600+m*60; L.realAt=Date.now(); st.clock=h*60+m-20; };
  const ai = (key,status,o)=>{ const s=mk(st,key,status,o); st.sessions.push(s); tick(st,3); return s; };
  const play = pos=>{ L.media={idx:0, playing:true, pos, at:Date.now()}; };
  const noAI = ()=>{ L.modules.ai=false; st.providers.claude.on=false; st.providers.codex.on=false; };
  const open = ()=>{ st.ui.surface='expanded'; };
  st.windows=['Pages'];
  switch(id){
    case 'jE': case 'jN': at(10,25); noAI(); play(62); if(id==='jE') open(); break;
    case 'jB': { at(10,27); play(95);
      L.timer={id:'t0', kind:'Focus', dur:25*60, deadline:L.base+23*60, paused:null, done:false};
      const r=ai('report','running'); ai('auth','running'); r.requests.push(req(st,'permission'));
      L.shelf=[{id:'f0',src:'f1'}]; L.power.charging=true;
      L.hud={n:1, system:true, icon:'bolt', title:'Charging', sub:'64%', until:Date.now()+3400}; break; }
    case 'jA': { at(10,25); play(62); const r=ai('report','running'); ai('auth','running'); const t=ai('tests','running'); t.status='completed'; t.endedAt=st.clock; r.requests.push(req(st,'input')); open(); break; }
    case 'jY': at(10,25); noAI(); play(754); L.media.idx=TRACKS.findIndex(t=>t.web); open(); break;
    case 'jQ': at(15,10); noAI(); L.events=L.events.filter(e=>(e.s+e.d)*60<L.base); break;
  }
  st.log=[]; log(st,'Scenario: '+JOURNEYS.find(j=>j[0]===id)[1]);
  return pinNext(st, Date.now());
}
const JOURNEYS = [['jE','Everyday','Music, a meeting at 10:30, no AI. Island open.'],['jB','Busy day','Music, a timer, a meeting, an assistant request and a charger update.'],['jA','With assistants','Everyday plus two assistant tasks, one waiting for you.'],['jY','YouTube in a browser','A YouTube video plays in Edge. No AI.'],['jQ','Quiet afternoon','Nothing playing and no meetings left.'],['jN','Display without a notch','The same features from the menu bar.']];

/* Short scenes for assistant activity. Each one sets the desk, then plays its events. Display, Private and Quiet stay as chosen. */
const DEMOS = [
  ['dLife','A task starts, works and finishes','Claude starts, shows as working, then finishes.','Watch the right side of the notch. Keep your pointer away from it.'],
  ['dOne','One task finishes','Music keeps playing while Claude finishes.','Claude finishes in a moment. Keep your pointer away from the notch.'],
  ['dFail','A task fails','Codex stops with an error.','Codex fails in a moment. Keep your pointer away from the notch.'],
  ['dNeed','A task needs you','Claude asks a question.','Claude asks something in a moment. Keep your pointer away from the notch.'],
  ['dCmd','A task asks to run a command','Codex shows the full command.','Codex asks for permission in a moment. SwarmIsland shows the command. The answer stays in the terminal.'],
  ['dMany','Three finish together','One message counts up to three.','Three tasks finish within two seconds.'],
  ['dMixed','One waits, another finishes','Claude still needs you when Codex finishes.','Codex finishes while Claude waits. Both stay visible beside the notch.'],
  ['dFocus','During a Focus timer','Results wait quietly. A request may still speak up.','First Codex finishes without a message. Then Claude asks a question.'],
  ['dMeet','Two minutes before a meeting','The meeting keeps its place.','Claude finishes. The meeting time stays beside the camera.'],
  ['dCall','During a call','Nothing opens over the call.','Claude asks a question. Only the marker changes.'],
  ['dType','While you type','Type in Pages. Your words keep going to Pages.','Click the last paragraph and keep typing. Claude finishes in 5 seconds.'],
  ['dDrag','While you drag a file','The drop area stays still.','Start dragging a desktop file now and hold it. Claude finishes in 4 seconds.'],
];
function demo(id, env){
  const st = fresh(Object.assign({}, env, {locked:false})), L = st.life, t0 = Date.now(); st.scenario = id; st.windows = ['Pages'];
  const at = (h,m)=>{ L.base=L.shown=h*3600+m*60; L.realAt=t0; st.clock=h*60+m-10; };
  const run = key=>{ const s = mk(st,key,'running'); st.sessions.push(s); tick(st,2); return s; }, plan = (...x)=>{ st.demo = x.map(([ms,ev,key])=>({at:t0+ms, ev, key})); };
  at(10,5); L.media = {idx:0, playing:true, pos:62, at:t0};
  switch(id){
    case 'dLife': plan([1500,'start','report'],[7000,'complete','report']); break;
    case 'dOne': run('report'); run('auth'); plan([2500,'complete','report']); break;
    case 'dFail': run('tests'); run('report'); plan([2500,'fail','tests']); break;
    case 'dNeed': run('report'); plan([2500,'input','report']); break;
    case 'dCmd': run('auth'); plan([2500,'permission','auth']); break;
    case 'dMany': run('report'); run('review'); run('auth'); plan([2500,'complete','report'],[3300,'complete','review'],[4200,'complete','auth']); break;
    case 'dMixed': run('report').requests.push(req(st,'permission')); run('auth'); plan([2500,'complete','auth']); break;
    case 'dFocus': run('auth'); run('report'); L.timer={id:'t0', kind:'Focus', dur:1500, deadline:L.base+1080, paused:null, done:false}; plan([2500,'complete','auth'],[6500,'input','report']); break;
    case 'dMeet': at(10,28); run('report'); plan([2500,'complete','report']); break;
    case 'dCall': at(10,34); L.media=null; L.joined='e2'; st.windows=['Pages','Meeting']; st.focus='Meeting'; run('report'); plan([2500,'input','report']); break;
    case 'dType': run('report'); plan([5000,'complete','report']); break;
    case 'dDrag': run('report'); plan([4000,'complete','report']); break;
  }
  st.log=[]; log(st,'Scene: '+DEMOS.find(d=>d[0]===id)[1]); return st;
}

/* ---------- Reducer ---------- */
const TEMP_SHEETS = ['share','custom','samples'];
function enterAI(st, explain, id){
  const rows = view(st), w = rows.find(r=>r.id===id) || oldestWait(rows) || rows.filter(isFresh).sort((a,b)=>b.endedAt-a.endedAt)[0]; st.ui.view='ai'; if(!w) return;
  select(st, w.id);
  if(explain && w.kind==='c' && !w.route.exact) st.ui.notice = {code:w.route.why||'app', id:w.id, n:++st.seq, user:true};
}
const reducer = (prev, a)=>pinNext(reduce(prev, a), a.real);
function reduce(prev, a){
  let st = JSON.parse(JSON.stringify(prev));
  const ui = st.ui, env = st.env, L = st.life;
  settle(st, a.real, a.near);
  switch(a.type){
  case 'SCENARIO': case 'RESET': {
    const n = a.type==='RESET' ? journey('jE', Object.assign({}, ENV0, {controls:env.controls})) : scenario(a.id, env);
    n.ix = st.ix+1; n.epoch = st.epoch+1; return n; }
  case 'LIFE': return lifeReduce(st, a);
  case 'ENV': {
    Object.assign(env, a.patch);
    if('display' in a.patch || 'locked' in a.patch){
      closePanel(st); L.hud=null; st.note=null;
      if(a.patch.locked){ st.settings=null; L.removed=null; L.deskSel=[]; ui.say=null; if(st.onboarding) st.onboarding.consent=false; }
      log(st, 'display' in a.patch?'Display changed. Pending actions cancelled.':a.patch.locked?'Locked. Pending actions cancelled.':'Unlocked. The island stays closed.');
    }
    return st; }
  case 'PEEK': if(ui.surface==='collapsed' && !env.locked && !modal(st) && !L.drag){ ui.surface='peek'; ui.peekAI=!!a.ai; } else if(ui.surface==='peek') ui.peekAI=!!a.ai; return st;
  case 'UNPEEK': if(ui.surface==='peek') ui.surface='collapsed'; return st;
  case 'NOTE_HOLD': if(st.note){ st.note.held=a.v; if(!a.v) st.note.until=a.real+1500; } return st;
  case 'NOTE_CLOSE': st.note=null; return st;
  case 'NOTE_OPEN': { const g = noteGroup(st); if(!g) return st; const r = g.rows[0];
    if(g.rows.length===1 && !r.route.why){ st.note=null; ui.surface='expanded'; return activate(st, r.id, a.real); }
    a = {type:'EXPAND', via:'note', real:a.real}; }
  // falls through
  case 'EXPAND': {
    if(env.locked || L.drag || L.dialog || st.onboarding || isOpen(st) || (st.settings && a.via==='shortcut')) return st;
    const g = noteGroup(st), said = g && (a.via==='note'||a.via==='shortcut') ? g.rows[g.rows.length-1].id : null;
    st.settings=null; closePanel(st); L.hud=null; st.note=null; ui.surface='expanded';
    const m = calOn(L) && homeMeeting(st, nowS(st, a.real)); ui.meet = m ? m.id : null;
    if(L.modules.ai && (said || a.via==='wait' || (a.via==='shortcut' && oldestWait(view(st))))) enterAI(st, true, said);
    return st; }
  case 'COLLAPSE': closePanel(st); return st;
  case 'VIEW': if(!isOpen(st)) return st; release(st); if(a.v==='ai') enterAI(st, !!a.id, a.id); else ui.view=a.v; return st;
  case 'SHEET': if(isOpen(st)) ui.sheet=a.v; return st;
  case 'BACK':
    if(!isOpen(st)) return st;
    if(ui.sheet){ ui.sheet=null; L.share=null; return st; }
    { const p = SURF_PARENT[ui.view]||'home'; if(ui.view!=='home'){ release(st); ui.view=p; } return st; }
  case 'SELECT': if(view(st).find(r=>r.id===a.id)){ select(st, a.id); ui.notice=null; } return st;
  case 'SEEN': ui.seen = [...new Set(ui.seen.concat(a.ids))]; return st;
  case 'SORT': ui.frozen=null; if(a.id) ui.sel=a.id; if(ui.sel) freeze(st); return st;
  case 'DETAILS': ui.details = ui.details===a.id?null:a.id; select(st, a.id); return st;
  case 'RECENT': ui.recent=!ui.recent; return st;
  case 'CLEAR_RECENT': { const gone = st.sessions.filter(s=>s.status==='completed' && !s.unread).map(s=>s.id); st.sessions.forEach(s=>{ if(gone.includes(s.id)) s.status='removed'; });
    if(ui.frozen) ui.frozen = ui.frozen.map(g=>({k:g.k, ids:g.ids.filter(i=>!gone.includes(i))})).filter(g=>g.ids.length); if(gone.includes(ui.sel)) ui.sel=null; ui.recent=false; log(st,'Recent completions cleared'); return st; }
  case 'ACTIVATE': return activate(st, a.id, a.real);
  case 'DISMISS_NOTICE': ui.notice=null; if(!ui.sel) ui.frozen=null; return st;
  case 'FOCUS': goTo(st, a.app); if(!['Claude','Codex','Terminal'].includes(a.app)) st.target=null; if(a.close) closePanel(st); return st;
  case 'EVENT': return event(st, a);
  case 'ONBOARD': closePanel(st); st.settings=null; st.onboarding = a.step ? Object.assign({}, st.onboarding||{}, a.patch||{}, {step:a.step}) : null; return onboardSide(st, a);
  case 'SETTINGS': closePanel(st); st.settings = a.tab ? {tab:a.tab} : null; return st;
  case 'PROVIDER': { const p = st.providers[a.p]; p.on = a.op==='connect'; p.lost = p.on?null:st.clock; log(st, PNAME[a.p]+(p.on?' connected, waiting for activity':' disconnected by user. Owned entries removed.')); return st; }
  }
  return st;
}

function activate(st, id, real){
  const ui = st.ui, s = st.sessions.find(x=>x.id===id); if(!s || !isOpen(st)) return st;
  tick(st,1);
  const to = route(st, s);
  if(to.why){
    ui.notice = {code:to.why, id, n:++st.seq, user:true};
    if(!['manual','lost'].includes(to.why)){ ui.sel=null; log(st,'Navigation refused ('+to.why+'). Focus unchanged.'); } else log(st,'Showed instructions. Focus unchanged.');
    return st;
  }
  closePanel(st); s.unread=false;
  goTo(st, to.exact && s.host!=='desktop' ? 'Terminal' : PNAME[s.provider]);
  st.target = {id, type:to.type, key:++st.seq};
  // The window that comes forward is the confirmation. Only an app without a known conversation needs words.
  if(!to.exact) st.life.hud = {n:st.seq, k:'nav', id, type:to.type, until:real+3200};
  log(st, {conversation:'Opened conversation', app:'Opened '+PNAME[s.provider]+' (app only, not exact)', tab:'Opened terminal tab', pane:'Opened tmux pane'}[to.type]);
  return st;
}
function replace(st, s){ // a new session takes over the same pane
  s.status='ended'; s.endedAt=st.clock; s.requests=[]; s.possible=null;
  const n = mk(st, s.key, 'running', {alias:'New session in the same pane', ws:s.ws, host:s.host, dest:s.dest, pane:s.pane});
  st.sessions.push(n); return n;
}

function event(st, a){
  const ui = st.ui, s = st.sessions.find(x=>x.id===a.target && x.status!=='removed');
  const name = s ? '“'+s.alias+'”' : '', live = s && (s.status==='running'||s.status==='unknown');
  const say = ()=>{ ui.say = {k:'status', id:s.id}; };
  const watching = s && st.target && st.target.id===s.id && ['Claude','Codex','Terminal'].includes(st.focus) && !isOpen(st); // already in front of you
  const result = ()=>{ if(s.parent || watching) return; s.unread=true; announce(st, s, 'result', a); };
  tick(st,2);
  const end = status=>{ s.status=status; s.endedAt=s.lastAt=st.clock; s.requests=[]; s.possible=null; };
  const lostSelection = code=>{ if(ui.sel===s.id){ ui.sel=null; ui.notice={code, id:s.id, n:++st.seq}; } };
  if(!s && !['start','disconnect','reconnect','silence'].includes(a.ev)) return st;
  switch(a.ev){
    case 'start': {
      const used = st.sessions.filter(x=>x.status!=='removed').map(x=>x.key);
      const d = LIB.find(l=>l.key===a.key) || LIB.find(l=>!used.includes(l.key)) || LIB[st.seq%LIB.length];
      const n = mk(st,d.key,'running'); st.sessions.push(n);
      while(st.sessions.length>CAP.sessions){ const i = st.sessions.findIndex(x=>x.status==='removed'); st.sessions.splice(i<0?st.sessions.findIndex(x=>x.id!==ui.sel):i, 1); }
      log(st,'Started '+PNAME[n.provider]+' · '+n.alias); ui.say={k:'status', id:n.id}; return st; }
    case 'complete': if(!live){ log(st,'Completion for '+name+' ignored: task is not running'); return st; }
      end('completed'); log(st,'Completed '+name); say(); result(); return st;
    case 'input': case 'permission': case 'earlier':
      if(!live){ log(st,'Request ignored: '+name+' is not running'); return st; }
      s.status='running'; s.requests.push(req(st, a.ev==='permission'?'permission':'input', a.ev==='earlier'?st.clock-60:null)); s.possible=null; s.lastAt=st.clock;
      log(st,(a.ev==='permission'?'Permission request':'Question')+' from '+name+' (confirmed)'); say(); if(!watching) announce(st, s, 'need', a); return st;
    case 'hint':
      if(s.requests.length||s.possible){ log(st,'Hint for '+name+' merged. Counts unchanged.'); return st; }
      if(!live){ log(st,'Hint ignored: '+name+' is not running'); return st; }
      s.possible={at:st.clock}; s.lastAt=st.clock; log(st,'Possible wait for '+name+' (no request ID)'); say(); return st;
    case 'reminder': log(st, s.requests.length||s.possible ? 'Repeated reminder for '+name+' merged. Counts unchanged.' : 'Reminder for '+name+' had nothing to match'); return st;
    case 'resolve':
      if(s.requests.length) s.requests.shift(); else if(s.possible) s.possible=null; else return st;
      s.lastAt=st.clock; log(st,'Oldest request for '+name+' answered in the original app'); say(); return st;
    case 'fail': if(!live) return st; end('failed'); log(st,name+' failed. SwarmIsland will not retry it.'); say(); result(); return st;
    case 'interrupt': if(!live) return st; end('interrupted'); log(st,name+' was interrupted'); say(); return st;
    case 'disconnect': { const p = st.providers[a.provider]; if(!p.on) return st; p.on=false; p.lost=st.clock;
      log(st,PNAME[a.provider]+' connection lost. Rows keep their last known state.'); ui.say={k:'text', text:PNAME[a.provider]+' disconnected'}; return st; }
    case 'reconnect': { const p = st.providers[a.provider]; if(p.on) return st; p.on=true; p.lost=null;
      st.sessions.forEach(x=>{ if(x.provider===a.provider && x.status==='running'){ x.status='unknown'; x.note='after-reconnect'; if(x.requests.length){ x.possible={at:Math.min(...x.requests.map(r=>r.at))}; x.requests=[]; } } });
      log(st,PNAME[a.provider]+' reconnected. Rows stay unconfirmed until new events arrive.'); return st; }
    case 'child': { const root = (s.parent && st.sessions.find(x=>x.id===s.parent)) || s;
      st.sessions.push(mk(st,root.key,'running',{parent:root.id, alias:CHILD_ALIASES[st.seq%CHILD_ALIASES.length]})); log(st,'Subtask started under “'+root.alias+'”'); return st; }
    case 'replace': if(s.host==='desktop'){ log(st,'Replacement applies to terminal sessions only'); return st; }
      replace(st, s); lostSelection('replaced'); log(st,'Session in '+name+'’s pane replaced by a new session'); return st;
    case 'ambiguous': s.ambiguous=!s.ambiguous; log(st,(s.ambiguous?'Two windows now match ':'One window matches again for ')+name); return st;
    case 'gone': s.destGone=!s.destGone; log(st,(s.destGone?'Destination closed for ':'Destination restored for ')+name); return st;
    case 'unknown': s.status='unknown'; s.note='missing-start'; s.requests=[]; s.possible=null; log(st,'Observation incomplete for '+name+'. State unknown.'); return st;
    case 'end': s.status='removed'; st.sessions.forEach(x=>{ if(x.parent===s.id) x.status='removed'; }); lostSelection('ended'); log(st,'Provider confirmed '+name+' ended'); return st;
    case 'silence': st.clock+=58; log(st,'One hour passed with no events. No stall alert, refresh or restart.'); return st;
  }
  return st;
}
function onboardSide(st, a){
  const o = st.onboarding, L = st.life;
  if(a.step==='sample'){ st.sample=true; st.sessions=[];
    const add=(key,status)=>{ const s=mk(st,key,status,{sample:true}); st.sessions.push(s); tick(st,2); return s; };
    const r = add('report','running'); add('travel','running'); add('notes','completed').endedAt=st.clock;
    r.requests.push(req(st,'input'));
    L.modules=modsFrom(ALL_MODS); L.media={idx:1, playing:true, pos:30, at:a.real}; L.timer={id:'ts', kind:'Focus', dur:1500, deadline:nowS(st,a.real)+600, paused:null, done:false};
    log(st,'Sample started: music, a timer and assistant rows marked Sample. Nothing real is opened.'); st.onboarding=null; }
  if(a.step==='later'){ st.onboarding=null; log(st,'Setup skipped. The menu bar item stays available.'); }
  if(a.step==='done'){ if(o.provider && o.result==='success'){ const p=o.provider.startsWith('claude')?'claude':'codex'; st.providers[p].on=true; st.providers[p].lost=null; }
    if(o.interests){ const mods=[].concat(...INTERESTS.filter(x=>o.interests.includes(x[0])).map(x=>x[3])); L.modules=modsFrom(mods); log(st,'Setup finished: '+(mods.length?mods.join(', '):'nothing turned on')); }
    st.onboarding=null; }
  if(a.step==='result'){ o.result = o.provider==='other' ? 'unsupported' : st.env.outcome; log(st,'Connection result: '+o.result); }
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
// Plain drawn tiles. The prototype carries no provider logo.
function PGlyph({p, s=16}){
  if(p==='claude') return html`<svg width=${s} height=${s} viewBox="0 0 16 16" aria-hidden="true"><rect x=".5" y=".5" width="15" height="15" rx="4.5" fill="#5b5b8c" stroke="#7a7aad"/><path d="M10.6 5.9A3.3 3.3 0 1 0 10.6 10.1" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>`;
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
  return html`<div class=${'win '+(active?'':'inactive ')+(extraClass||'')} data-dropwin=${dropwin} data-app=${id} tabIndex="-1" style=${fitWin(id,x,y,w,h)} onPointerDown=${onFocus} role="group" aria-label=${title+' window'+(active?', has keyboard focus':'')}>
    <div class="titlebar"><div class="lights"><i></i><i></i><i></i></div><div class="ttl">${title}</div></div>
    <div class="wbody">${children}</div></div>`;
}
const DRAFT = {__html:'Next quarter we will focus on retention, a simpler pricing page and the regional launch'}; // typed text stays in the page only
function PagesWin({st, active, onFocus, full}){
  const pos = full ? {x:0,y:37,w:1512,h:945} : {x:150,y:84,w:760,h:640};
  return html`<${Win} id="Pages" ...${pos} title="Quarterly report — Edited" active=${active} onFocus=${onFocus} dropwin="Pages">
    <div class="doc"><div class="page">
      <h1>Quarterly report</h1><div class="sub">Draft · Finance team · Sample document</div>
      <p>Revenue grew steadily through the quarter, led by renewals in the mid-market segment. Support volume fell after the September release, and response times improved for the third month in a row.</p>
      <p>Two risks remain open. Hiring for the platform team is behind plan, and the data migration moved into next quarter. Both are covered in the appendix with owners and dates.</p>
      <p class="typing" contentEditable="true" suppressContentEditableWarning=${true} spellCheck="false" role="textbox" aria-multiline="true" aria-label="Document text" dangerouslySetInnerHTML=${DRAFT}></p>
      ${st.life.inserted.filter(x=>x.win==='Pages').map(x=>html`<div key=${x.n} class="inserted"><${FileIcon} it=${SRC[x.src]} s=${28} hide=${priv(st)}/><span>${fileName(st,x.src)}</span></div>`)}
    </div></div><//>`;
}
function ProviderWin({st, p, active, onFocus, dispatch}){
  const rows = view(st).filter(r=>r.provider===p && r.host==='desktop' && !r.parent);
  const tgt = st.target && rows.find(r=>r.id===st.target.id) && st.target.type==='conversation' ? rows.find(r=>r.id===st.target.id) : null;
  const shown = tgt || null;
  const pos = p==='claude' ? {x:260,y:110,w:900,h:620} : {x:300,y:130,w:900,h:620};
  return html`<${Win} id=${PNAME[p]} ...${pos} title=${PNAME[p]} active=${active} onFocus=${onFocus}>
    <div class="sidebar"><h4>${p==='claude'?'Recents':'Threads'}</h4>
      ${rows.length? rows.map(r=>html`<div key=${r.id} class=${'sb-item '+(shown&&shown.id===r.id?'target':'')}><${PGlyph} p=${p} s=${14}/><span style=${{overflow:'hidden',textOverflow:'ellipsis'}}>${title(st,r)}</span>${r.kind==='c'&&!(shown&&shown.id===r.id)?html`<span class="pip" aria-label="needs input"></span>`:null}</div>`) : html`<div class="sb-item">No conversations</div>`}
      <div class="sb-item">Earlier work</div></div>
    <div class=${'chat '+(shown?'arrive':'')} key=${st.target?st.target.key:'none'}>
      ${shown ? html`
        <div class="bubble me">${priv(st)?'(hidden in private mode)':'Please '+shown.alias.toLowerCase()+'. Use the latest figures.'}</div>
        <div class="bubble">I have gathered the inputs and drafted the first part. Here is where things stand.</div>
        ${shown.kind==='c' ? shown.requests.map(rq=>html`<div class="ask" key=${rq.rid}>
          <b>${rq.kind==='permission'? PNAME[p]+' asks for permission' : PNAME[p]+' has a question for you'}</b>
          <span style=${{color:'var(--wink2)'}}>${ASK[shown.key]&&!priv(st)?ASK[shown.key][rq.kind].join(' '):rq.kind==='permission'?'This decision stays in '+PNAME[p]+'.':'How should I continue?'}</span>
          <div class="row"><button class="pbtn" onClick=${()=>dispatch({type:'EVENT',ev:'resolve',target:shown.id})}>${rq.kind==='permission'?'Deny':'Skip'}</button><button class="pbtn primary" onClick=${()=>dispatch({type:'EVENT',ev:'resolve',target:shown.id})}>${rq.kind==='permission'?'Allow':'Answer'}</button></div></div>`) : html`<div class="bubble">${shown.kind==='d'?'Done. '+(resultText(st,shown)||''):shown.kind==='f'?'I had to stop. '+(resultText(st,shown)||''):'Working on it…'}</div>`}`
      : html`<div class="empty-app"><b>${PNAME[p]}</b><br/>${st.target&&st.target.type==='app'?'SwarmIsland opened the app only. Choose your task in the sidebar.':'Choose a conversation in the sidebar.'}</div>`}
    </div><//>`;
}
function TermWin({st, active, onFocus}){
  const rows = view(st).filter(r=>r.host!=='desktop' && !r.parent);
  const tgt = st.target && (st.target.type==='tab'||st.target.type==='pane') ? rows.find(r=>r.id===st.target.id) : null;
  const tabsAll = []; rows.forEach(r=>{ const label = r.host==='tmux' ? 'tmux · '+(priv(st)?'session':r.ws) : (priv(st)?'shell':r.ws); if(!tabsAll.find(t=>t.label===label)) tabsAll.push({label, r}); });
  const tabs = tabsAll.slice(0,5);
  const curLabel = tgt ? (tgt.host==='tmux' ? 'tmux · '+(priv(st)?'session':tgt.ws) : (priv(st)?'shell':tgt.ws)) : (tabs[0]&&tabs[0].label);
  const paneRows = tgt && tgt.host==='tmux' ? rows.filter(r=>r.ws===tgt.ws && r.host==='tmux').slice(0,4) : [];
  return html`<${Win} id="Terminal" x=${720} y=${300} w=${700} h=${430} title="Terminal" active=${active} onFocus=${onFocus}>
    <div class="term"><div class="tabs">${tabs.length?tabs.map(t=>html`<div key=${t.label} class=${'tab '+(t.label===curLabel?'on ':'')+(tgt&&t.label===curLabel?'target':'')}>${t.label}</div>`):html`<div class="tab on">zsh</div>`}</div>
      ${tgt && tgt.host==='tmux' ? html`<div class=${'panes arrive'} key=${st.target.key}>${[0,1,2,3].map(i=>{ const pr = paneRows[i]; const isT = pr && pr.id===tgt.id; return html`<div key=${i} class=${'pane '+(isT?'target':'')}>${pr? html`<span class="dim">${PNAME[pr.provider].toLowerCase()} · ${priv(st)?'task':pr.alias.toLowerCase()}</span><br/>${pr.kind==='c'?html`<span class="warn">? Waiting for your input</span>`:pr.kind==='f'?html`<span class="bad">✗ ${resultText(st,pr)||'Failed'}</span>`:pr.kind==='d'?html`<span class="ok">✓ ${resultText(st,pr)||'Finished'}</span>`:html`<span>… working</span>`}`:html`<span class="dim">$ </span>`}</div>`; })}</div>`
      : html`<div class=${'tout '+(tgt?'arrive':'')} key=${st.target?st.target.key:'t'}>${tgt? html`<span class="dim">${PNAME[tgt.provider].toLowerCase()} · ${priv(st)?'task':tgt.alias.toLowerCase()}</span><br/><br/>${tgt.kind==='c'?html`<span class="warn">${PNAME[tgt.provider]} is waiting for you in this tab.</span><br/>Answer the prompt here. SwarmIsland did not type anything.`:tgt.kind==='d'?html`<span class="ok">Finished. ${resultText(st,tgt)}</span>`:tgt.kind==='f'?html`<span class="bad">Stopped. ${resultText(st,tgt)}</span>`:'Working…'}` : html`<span class="dim">Last login: Sat Dec 19 09:12 on ttys002</span><br/>$ `}</div>`}
    </div><//>`;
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
function FileIcon({it, s=30, hide, bad}){
  if(hide) return html`<span class="ficon" style=${{width:s,height:s}}><${Ic} n="doc" s=${s*.72} c="#8e8e93"/></span>`;
  const ic = it.kind==='folder'?'folder':it.kind==='url'?'link':it.kind==='text'?'note':(it.kind==='image'||it.kind==='screenshot')?'image':'doc';
  const col = {pdf:'#ff6b5e', xlsx:'#34c759', png:'#64d2ff', jpg:'#ffd60a'}[it.ext]||'#c7c7cc';
  return html`<span class="ficon" data-src=${it.id} style=${{width:s,height:s}}><${Ic} n=${ic} s=${s*.72} c=${bad?'#8e8e93':col}/>${it.ext?html`<em>${it.ext.toUpperCase()}</em>`:null}</span>`;
}

/* ---------- One panel, used by the notch and by the menu bar ---------- */
const SURF_TITLE = {home:'Home', shelf:'Shelf', timer:'Timer', ai:'Assistants', today:'Today', more:'More', notes:'Notes and reminders', weather:'Weather and clocks', mirror:'Camera check'};
const SURF_PARENT = {notes:'more', weather:'more', mirror:'more', today:'more'};
const backTo = ui => ui.sheet ? SURF_TITLE[ui.view] : SURF_TITLE[SURF_PARENT[ui.view]||'home'];
const camW = vp => vp.w < 700 ? 150 : 180;
const B = ({cls, label, onClick, children, disabled, id, kind})=> html`<button id=${id} class=${'sb '+(kind||'')+' '+(cls||'')} aria-label=${label} title=${label} disabled=${disabled} onClick=${onClick}>${children}</button>`;
const go = (dispatch, v)=>dispatch({type:'VIEW', v});
const life = (dispatch, op, x)=>dispatch(Object.assign({type:'LIFE', op}, x||{}));
const plain = e => !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey;

function aiShort(c){
  if(c.sessC) return c.sessC+(c.sessC===1?' needs you':' need you');
  if(c.fresh) return c.fresh+(c.fresh===1?' new result':' new results');
  if(c.sessP) return c.sessP+' may need you';
  if(c.run) return c.run+' working';
  if(c.stop) return c.stop+' stopped';
  return c.seen ? 'No report' : 'Quiet';
}
/* The assistants' marker: a small drop beside the notch. It has its own click and never takes the main area. */
const sideW = (st, vp) => vp.w<480 ? (st.env.largerText?46:42) : (st.env.largerText?64:52);
function Badged({p, k, s=18}){ // a provider icon with its state in the corner
  return html`<span class="si-bg" style=${{width:s, height:s}}><${PGlyph} p=${p} s=${s}/>${k?html`<i class=${'bd '+k} style=${{'--b':Math.round(s*.56)+'px'}}><${Ic} n=${KIND_ICON[k][0]} s=${Math.round(s*.56)} c=${KIND_ICON[k][1]}/></i>`:null}</span>`; }
function markW(gs, vp, large){ const tight = vp.w<480; return (tight?10:12)+(gs.length-1)*(tight?3:8)+gs.reduce((w,g)=>w+(g.rows.length===1?(tight?16:18):g.k==='work'&&provs(g.rows).length>1?30:tight?16:18+(large?20:16)), 0); }
function Mark({gs, vp}){
  const tight = vp.w<480;
  return gs.map(g=>{ const n = g.rows.length, k = markOf(g), P = provs(g.rows);
    if(n===1) return html`<${Badged} key=${g.k} p=${P[0]} k=${k} s=${tight?16:18}/>`;
    if(!k) return P.length>1 ? html`<span key=${g.k} class="si-stack">${P.map(p=>html`<${PGlyph} key=${p} p=${p} s=${18}/>`)}</span>` : html`<span key=${g.k} class="si-mk"><${PGlyph} p=${P[0]} s=${16}/>${tight?null:n}</span>`;
    return html`<span key=${g.k} class=${'si-mk '+k}><${Ic} n=${KIND_ICON[k][0]} s=${16} c=${KIND_ICON[k][1]}/>${tight?null:n}</span>`; });
}
const markLabel = (st, gs) => gs.map(g=>{ const d = describe(st,g,true); return d.title+(g.rows.length===1?': '+d.sub:''); }).join('. ')+'. Opens Assistants.';
const markSig = gs => gs.map(g=>g.k+g.rows.map(r=>r.id+r.kind).join()).join('|');

// The message. It never takes focus. Resting the pointer on it keeps it open.
function Note({st, dispatch, g, tight}){
  const d = describe(st, g), one = g.rows.length===1 ? g.rows[0] : null, P = provs(g.rows), k = markOf(g), stop = f=>e=>{ e.stopPropagation(); f(); };
  return html`<div class="si-nt"><button class="si-nb" onClick=${stop(()=>dispatch({type:'EXPAND', via:'note'}))} aria-label=${sentence(d.title)+' '+sentence(d.sub)+(d.cmd?' Command: '+d.cmd+'.':'')+' Shows it in Assistants.'}>
      ${one ? html`<${Badged} p=${P[0]} k=${k} s=${32}/>` : html`<span class="si-ng">${P.map(p=>html`<${PGlyph} key=${p} p=${p} s=${P.length>1?24:32}/>`)}<i class=${'bd '+k} style=${{'--b':'18px'}}><${Ic} n=${KIND_ICON[k][0]} s=${18} c=${KIND_ICON[k][1]}/></i></span>`}
      <span class="si-nx"><span class="si-pt">${d.title}</span><span class=${'si-ps'+(g.k==='need'?' attn':'')}>${d.sub}</span></span></button>
    <button class=${'sb '+(g.k==='need'?'white':'')} onClick=${stop(()=>dispatch({type:'NOTE_OPEN'}))}>${one&&!one.route.why?(tight?'Open':actionLabel(one).replace(' conversation','')):'Show'}</button>
    ${tight?null:html`<button class="si-nc" aria-label="Dismiss message" title="Dismiss (Esc)" onClick=${stop(()=>dispatch({type:'NOTE_CLOSE'}))}><${Ic} n="x" s=${12}/></button>`}
    ${d.cmd?html`<code class="si-cmd">${d.cmd}</code>`:null}</div>`;
}
// What the closed island says: l and r are the two small areas beside the camera.
function compactOf(st, a){
  const L = st.life, I = (n,c)=>html`<${Ic} n=${n} s=${15} c=${c}/>`, V = x=>html`<span class="si-cv">${x}</span>`;
  switch(a.kind){
    case 'media': { const tr = trackName(st, TRACKS[L.media.idx]), on = L.media.playing; return {l:html`<${Art} idx=${L.media.idx} s=${20} r=${5}/>`, r:I(on?'bars':'pause','#d1d1d6'), t:tr.t, sub:tr.a+(on?'':' · Paused')}; }
    case 'meeting': return {l:I('cal','#6cb4ff'), r:V(fmt(a.ev.s)), t:evTitle(st,a.ev), sub:fmt(a.ev.s)+' · '+(a.ev.app||a.ev.loc||'No meeting link')};
    case 'timer': { const T=a.T, p=T.paused!=null; return {l:I(p?'pause':'timer','#ffb340'), r:V(p?mmss(T.paused):hm(T.deadline)), t:T.kind+(p?' paused':' until '+hm(T.deadline)), sub:p?mmss(T.paused)+' left':Math.round(T.dur/60)+' min session'}; }
    case 'timerdone': return {l:I('check','#63d978'), r:V('Done'), t:a.T.kind+' finished', sub:a.T.kind==='Focus'?'Start a break or dismiss':'Dismiss when you are ready'};
  }
}

function PanelBody({st, dispatch, t, narrow, width}){
  const v = st.ui.view, p = {st, dispatch, t, narrow, width};
  const C = {home:HomeSurface, shelf:ShelfSurface, timer:TimerSurface, ai:AISurface, today:TodaySurface, more:MoreSurface, notes:NotesSurface, weather:WeatherSurface, mirror:MirrorSurface}[v];
  return html`<${C} key=${st.epoch+v} ...${p}/>`;
}
// Back and the panel look the same in both hosts.
function Panel({st, dispatch, t, vp, panelRef, width, top}){
  const ui = st.ui, b = backTo(ui);
  // The label stays only where it clears the camera. The arrow alone keeps its name for assistive technology.
  const room = st.env.display==='notch' ? (width-camW(vp))/2-24 : width, full = 36+textW(b, 500)*(st.env.largerText?1.2:1) <= room;
  return html`<div class=${'si-band'+(ui.view==='home'?' bare':'')}>${ui.view!=='home'?html`<button class="sb plain si-back" onClick=${()=>dispatch({type:'BACK'})} aria-label=${'Back to '+b} title=${'Back to '+b+' (⌘[)'} aria-keyshortcuts="Meta+BracketLeft"><${Ic} n="back" s=${14}/>${full?b:null}</button>`:null}</div>
    <div class="si-panel" role="dialog" aria-label=${'SwarmIsland, '+SURF_TITLE[ui.view]} tabIndex="-1" ref=${panelRef} style=${{maxHeight:Math.max(120, vp.h-top-8)}}><${PanelBody} st=${st} dispatch=${dispatch} t=${t} narrow=${width<480} width=${width}/></div>`;
}
function DropZone({st}){ const n = st.life.drag.items.length;
  return html`<div class="si-band"></div><div class=${'si-drop '+(st.life.drag.zone==='shelf'?'on':'')} data-zone="shelf"><${Ic} n="tray" s=${20}/><div><div class="si-pt">Keep ${n>1?n+' files ':''}in Shelf</div><div class="si-ps">Saves a reference. Nothing is sent.</div></div></div>`; }
function HudLine({st}){ const h = hudView(st, st.life.hud);
  return html`<div class="si-peek hud" role="status"><span class="si-hi"><${Ic} n=${h.icon} s=${16} c=${h.icon==='warn'?'#ffb340':'#63d978'}/></span><div><div class="si-pt">${h.title}</div>${h.sub?html`<div class="si-ps">${h.sub}</div>`:null}</div></div>`; }
// A charger or headphone message never covers a timer, a meeting or a request. A result of your own action always shows.
function hudFits(st, pick){ const h = st.life.hud, gs = h && h.system ? assistants(st) : null; if(gs && gs[0].k==='need') return false; return !!h && !(st.note && h.system) && !isOpen(st) && !st.life.drag && !modal(st) && (!h.system || (st.ui.surface!=='peek' && (!pick || pick.kind==='media'))); }

function Island({st, dispatch, t, vp, panelRef, pick:live}){
  const ui = st.ui, cam = camW(vp), open = isOpen(st), drop = st.life.drag && st.life.drag.from==='desk';
  const dwell = useRef(null), inner = useRef(null), heldRef = useRef(null);
  const [h, setH] = useState(32), [foc, setFoc] = useState(false);
  // While the pointer reads Peek or the keyboard sits on the island, keep the same activity if it is still valid.
  const held = heldRef.current, keep = (foc || ui.surface==='peek') && held && stillValid(st, held, t);
  const pick = keep ? refresh(st, held, live) : live;
  useEffect(()=>{ heldRef.current = pick; });
  const hud = hudFits(st, foc ? {kind:'held'} : pick), say = !open && !drop && ui.surface!=='peek' && !hud ? noteGroup(st) : null;
  const mode = drop ? 'drop' : open ? 'open' : ui.surface==='peek' ? 'peek' : hud ? 'hud' : say ? 'note' : pick ? 'compact' : 'idle';
  const gs = assistants(st), bw = gs ? markW(gs, vp, st.env.largerText) : 0, onMark = useRef(false), base = useRef(0);
  useLayoutEffect(()=>{ const el = inner.current, nh = Math.ceil(el.offsetHeight); if(Math.abs(nh-h)>1) setH(nh); });
  useEffect(()=>{ const el = inner.current, ro = new ResizeObserver(()=>{ const nh = Math.ceil(el.offsetHeight); setH(x=>Math.abs(x-nh)>1?nh:x); }); ro.observe(el); return ()=>{ ro.disconnect(); clearTimeout(dwell.current); }; }, []);
  useEffect(()=>{ if(open || drop) clearTimeout(dwell.current); }, [open, drop]);
  // A focused element that leaves the page sends no blur event, so check after each render.
  useLayoutEffect(()=>{ if(foc && !inner.current.contains(document.activeElement)) setFoc(false); });
  const side = sideW(st, vp), fit = x=>Math.min(x, vp.w-24);
  if(!(onMark.current && gs)) base.current = cam/2+(pick?side:0)+12; // the marker stays where it is while the pointer is on it
  if(!gs) onMark.current = false;
  const w = {open:fit(520), drop:fit(380), peek:Math.min(vp.w-8, Math.max(360, gs?2*(base.current+bw+8):0)), note:fit(st.env.largerText?480:430), hud:fit(360), compact:cam+side*2, idle:cam}[mode];
  const height = (mode==='compact'||mode==='idle') ? 32 : h;
  const enter = ()=>{ if(mode==='note'){ dispatch({type:'NOTE_HOLD', v:true}); return; } if((mode!=='compact' && mode!=='idle') || dispatch.settled()) return; clearTimeout(dwell.current); dwell.current = setTimeout(()=>dispatch({type:'PEEK', ai:onMark.current}), 180); };
  const leave = ()=>{ clearTimeout(dwell.current); dispatch.ifPeek(); if(st.note && st.note.held) dispatch({type:'NOTE_HOLD', v:false}); };
  const expand = via=>e=>{ e.stopPropagation(); clearTimeout(dwell.current); dispatch({type:'EXPAND', via}); };
  const cp = pick ? compactOf(st, pick) : null;
  const also = pick && pick.also ? compactOf(st, pick.also).t : null;
  // The row beside the camera is the same element in every closed state, so focus and position survive a message.
  const row = html`<div key="row" class=${cp?'si-crow':'si-band'}>${cp?html`<button class="si-wing" data-k="home" style=${{width:side}} aria-label=${'SwarmIsland. '+cp.t+', '+cp.sub+'.'+(also?' Also: '+also+'.':'')+' Opens Home.'} onClick=${expand()}>${cp.l}</button><span style=${{width:cam}}></span><span class="si-wing" style=${{width:side}} aria-hidden="true">${cp.r}</span>`:null}</div>`;
  const ds = gs && gs.map(g=>describe(st,g)), aiPeek = ui.peekAI && ds;
  // Peek answers one question first: does anything need me? The timer and the next meeting follow in one line.
  const lead = gs && gs[0].k!=='work' && !(pick && (pick.kind==='timerdone' || (pick.kind==='meeting' && urgentMeeting(st.life, nowS(st, t))))) ? describe(st, gs[0]) : null;
  const upEv = calOn(st.life) ? homeMeeting(st, nowS(st, t)) : null, rest = [pick && pick.kind==='timer' ? cp.t : null, upEv ? evTitle(st, upEv)+(st.life.joined===upEv.id?' now':' at '+fmt(upEv.s)) : null].filter(Boolean).join(' · ');
  let body = null;
  if(mode==='compact') body = row;
  else if(mode==='peek') body = [row, html`<div key="peek" class="si-peek">${aiPeek ? html`${ds.map((d,i)=>html`<div key=${i} class="si-pl"><div class="si-pt">${d.title}</div><div class=${'si-ps'+(gs[i].k==='need'?' attn':'')}>${d.sub}</div></div>`)}<div class="si-ps">Click to see ${gs[0].k==='work'?'what is running':'the details'}</div>`
    : lead ? html`<div class="si-pt">${lead.title}</div><div class=${'si-ps'+(gs[0].k==='need'?' attn':'')}>${lead.sub}</div>${rest?html`<div class="si-ps rest">${rest}</div>`:null}`
    : html`<div class="si-pt">${cp?cp.t:'SwarmIsland'}</div><div class="si-ps">${cp?cp.sub:'Music, meetings, files and timers'}</div>${also?html`<div class="si-ps">Also: ${also}</div>`:null}<div class="si-ps">Click to open Home</div>`}</div>`];
  else if(mode==='note') body = [row, html`<${Note} key="note" st=${st} dispatch=${dispatch} g=${say} tight=${vp.w<480}/>`];
  else if(mode==='hud') body = html`<div class="si-band"></div><${HudLine} st=${st}/>`;
  else if(mode==='drop') body = html`<${DropZone} st=${st}/>`;
  else if(mode==='open') body = html`<${Panel} st=${st} dispatch=${dispatch} t=${t} vp=${vp} panelRef=${panelRef} width=${w} top=${38}/>`;
  const seeMark = gs && (mode==='compact' || mode==='idle' || mode==='peek' || onMark.current || (open && ui.view!=='home' && ui.view!=='ai'));
  const mark = gs && html`<button class=${'si-mark '+(seeMark?'':'away')} data-k="wait" tabIndex=${seeMark?0:-1} aria-hidden=${!seeMark} style=${{width:bw, marginLeft:open?Math.min(base.current, w/2-bw-10):base.current}} aria-label=${markLabel(st,gs)}
    onPointerEnter=${()=>{ onMark.current=true; if(ui.surface==='peek') dispatch({type:'PEEK', ai:true}); }} onPointerLeave=${()=>{ onMark.current=false; }}
    onClick=${e=>{ e.stopPropagation(); clearTimeout(dwell.current); onMark.current=false; dispatch(open?{type:'VIEW', v:'ai'}:{type:'EXPAND', via:'wait'}); }}><span class="in" key=${markSig(gs)}><${Mark} gs=${gs} vp=${vp}/></span></button>`;
  return html`<div class="si" data-mode=${mode} style=${{width:w, height}} onPointerEnter=${enter} onPointerLeave=${leave} onFocus=${()=>setFoc(true)} onBlur=${()=>setFoc(false)}
      onClick=${mode==='open'||mode==='drop'?null:expand(mode==='note'?'note':ui.peekAI?'wait':undefined)}><div class="si-clip"><div class="si-in" ref=${inner} style=${{width:w}}>${body}</div></div>${mark}</div>`;
}
function refresh(st, p, live){ // same activity, current numbers
  const L = st.life; if(p.kind===live?.kind) return live;
  if(p.kind==='timer') return {kind:'timer', T:L.timer};
  return p;
}
function stillValid(st, p, t){
  const L = st.life, now = nowS(st, t);
  if(p.kind==='media') return !!(L.modules.media && L.media);
  if(p.kind==='timer') return !!(L.timer && !L.timer.done);
  if(p.kind==='timerdone') return !!(L.timer && L.timer.done);
  if(p.kind==='meeting') return calOn(L) && L.joined!==p.ev.id && ahead(L, now).some(e=>e.id===p.ev.id);
  return false;
}

/* ---------- Home ---------- */
function useSeen(box, ui, dispatch){ // a result counts as read only after it was really in view
  useEffect(()=>{
    const look = ()=>{ const p = box.current && box.current.closest('.si-panel'); if(!p) return; const v = p.getBoundingClientRect();
      const ids = Array.from(p.querySelectorAll('[data-new]')).filter(e=>{ const b = e.getBoundingClientRect(); return b.top>=v.top-2 && b.top+24<=v.bottom; }).map(e=>e.dataset.new).filter(i=>!ui.seen.includes(i)); if(ids.length) dispatch({type:'SEEN', ids}); };
    const id = setTimeout(look, 250); document.addEventListener('scroll', look, true); return ()=>{ clearTimeout(id); document.removeEventListener('scroll', look, true); }; });
}
function MusicLine({st, dispatch}){ // one quiet line. The system already offers full controls.
  const M = st.life.media, tr = M && TRACKS[M.idx], nm = tr && trackName(st, tr);
  if(!M) return html`<div class="si-mus"><span class="ico"><${Ic} n="music" s=${15} c="#8e8e93"/></span><span class="tx"><span class="s">Not playing</span></span>
    <button class="sb ic" aria-label="Play Evening Walk" title="Play Evening Walk" onClick=${()=>life(dispatch,'mstart')}><${Ic} n="play" s=${12}/></button></div>`;
  return html`<div class="si-mus" role="group" aria-label="Now playing"><${Art} idx=${M.idx} s=${28} r=${7}/>
    <span class="tx"><b>${nm.t}</b><span class="s"> · ${nm.a}${tr.p!=='Music'&&nm.a!==tr.p?' · '+tr.p:''}${M.playing?'':' · Paused at '+mmss(Math.floor(M.pos))}</span></span>
    ${tr.noPrev?null:html`<${B} kind="ic" label="Previous track" onClick=${()=>life(dispatch,'mprev')}><${Ic} n="prev" s=${13}/><//>`}
    <${B} kind="ic" id="si-play" label=${M.playing?'Pause':'Play'} onClick=${()=>life(dispatch,'mtoggle')}><${Ic} n=${M.playing?'pause':'play'} s=${14}/><//>
    <${B} kind="ic" label="Next track" onClick=${()=>life(dispatch,'mnext')}><${Ic} n="next" s=${13}/><//></div>`;
}
function CalendarAsk({st, dispatch}){
  const L = st.life;
  if(L.perms.calendar==='denied') return html`<div class="si-it"><span class="ico"><${Ic} n="cal" s=${16} c="#8e8e93"/></span><span class="tx"><span class="t">Calendar access is off</span><span class="s">Turn it on in System Settings › Privacy. Everything else works without it.</span></span></div>`;
  return html`<div class="si-it"><span class="ico"><${Ic} n="cal" s=${16} c="#6cb4ff"/></span><span class="tx"><span class="t">Meetings</span><span class="s">${L.permWait?'Waiting for macOS…':'See your next meeting here'}</span></span>
    <button class="sb" id="si-askcal" onClick=${()=>life(dispatch,'askperm',{perm:'calendar'})}>Show meetings</button></div>`;
}
function MeetItem({st, dispatch, id, now, top}){
  const L = st.life, e = L.events.find(x=>x.id===id); if(!e) return null;
  const over = (e.s+e.d)*60<=now, started = e.s*60<=now, inIt = L.joined===id;
  return html`<div class=${'si-it'+(top?' top':'')+(over?' past':'')} role="group" aria-label="Next meeting"><span class="ico"><${Ic} n="cal" s=${16} c="#6cb4ff"/></span>
    <span class="tx"><span class="t">${evTitle(st,e)}</span><span class="s">${over?'Ended':inIt?'In meeting · '+e.app:(started?'Started '+fmt(e.s):fmt(e.s))+' · '+(e.app||e.loc||'No meeting link')}</span></span>
    ${over?null:inIt ? html`<button class="sb" onClick=${()=>dispatch({type:'FOCUS',app:'Meeting',close:true})}>Show meeting</button>`
      : e.app ? html`<button class="sb primary" id="si-join" onClick=${()=>life(dispatch,'join',{id})}>Join</button>`
      : html`<button class="sb" onClick=${()=>{ go(dispatch,'today'); dispatch({type:'SHEET',v:'event:'+id}); }}>View event</button>`}</div>`;
}
function TaskItem({st, dispatch, it, r, top}){
  if(!r) return html`<div class="si-it past"><span class="ico"></span><span class="tx"><span class="s">This task has ended</span></span></div>`;
  const waited = 'cp'.includes(it.was) && !'cp'.includes(r.kind), ask = askOf(st, r), res = resultText(st, r), ws = wsLabel(st, r), nm = title(st, r), P = PNAME[r.provider];
  const state = waited ? 'No longer waiting' : ask ? P+' needs you' : res ? P+(r.kind==='f'?' task failed':' finished') : statusText(r);
  const more = !waited && r.requests.length>1 && ask ? r.requests.length+' requests' : null;
  const act = ()=>dispatch(r.route.why ? {type:'VIEW', v:'ai', id:r.id} : {type:'ACTIVATE', id:r.id}), label = actionLabel(r);
  return html`<div class=${'si-it'+(top&&!waited?' top':'')+(waited?' past':'')} role="group" aria-label=${nm} data-task=${r.id} data-new=${isFresh(r)?r.id:null}>
    <${Badged} p=${r.provider} k=${waited||r.kind==='r'||r.kind==='u'?null:r.kind} s=${24}/>
    <span class="tx"><span class="t">${waited ? nm : ask ? ask.q : res || nm}</span><span class=${'s '+(waited?'':KIND_CLASS[r.kind])}><i>${state}</i>${[ws, more].filter(Boolean).map(x=>' · '+x).join('')}</span>
      ${ask&&ask.cmd&&!waited?html`<code class="si-cmd">${ask.cmd}</code>`:null}</span>
    ${waited?null:html`<button class=${'sb '+(r.kind==='c'?'white':'')} aria-label=${label+': '+nm} title=${label} onClick=${act}>${r.route.why?'Show':'Open'}</button>`}</div>`;
}
function HomeSurface({st, dispatch, t, narrow, width}){
  const L = st.life, M = L.modules, T = M.timer ? L.timer : null, rows = view(st), c = counts(rows), now = nowS(st, t), box = useRef(null);
  useSeen(box, st.ui, dispatch);
  const items = (st.ui.next||[]).filter(x=>x.k==='task' ? M.ai : calOn(L)), askCal = M.calendar && L.perms.calendar!=='granted';
  const tiles = [];
  if(M.shelf) tiles.push(['shelf','tray','Shelf', L.shelf.length ? L.shelf.length+(L.shelf.length===1?' file':' files') : 'Empty']);
  tiles.push(['timer','timer','Timer', !T ? 'Off' : T.done ? 'Finished' : T.paused!=null ? 'Paused' : 'Until '+hm(T.deadline)]);
  if(M.ai) tiles.push(['ai','swarm','Assistants', aiShort(c), c.sessC?'attn':c.fresh?'new':'']);
  tiles.push(['more','more','More','Settings']);
  const cols = (width-20)/tiles.length < (st.env.largerText?132:98) ? 2 : tiles.length;
  return html`<div class="si-home" ref=${box}>
    <div class="si-next" role="group" aria-label="Next">
      ${items.map((x,i)=>x.k==='meet' ? html`<${MeetItem} key=${'m'+x.id} st=${st} dispatch=${dispatch} id=${x.id} now=${now} top=${i===0}/>` : html`<${TaskItem} key=${x.id} st=${st} dispatch=${dispatch} it=${x} r=${rows.find(r=>r.id===x.id)} top=${i===0}/>`)}
      ${askCal?html`<${CalendarAsk} st=${st} dispatch=${dispatch}/>`:null}
      ${!items.length&&!askCal?html`<div class="si-it"><span class="ico"><${Ic} n="check" s=${16} c="#63d978"/></span><span class="tx"><span class="t">Nothing needs you</span><span class="s">${calOn(L)?'No more meetings today':'Requests and results appear here'}</span></span></div>`:null}
    </div>
    ${M.media?html`<${MusicLine} st=${st} dispatch=${dispatch}/>`:null}
    <nav class="si-nav" aria-label="SwarmIsland sections" style=${{gridTemplateColumns:'repeat('+cols+',minmax(0,1fr))'}}>${tiles.map(([k,icon,label,sub,x])=>html`<button key=${k} id=${'nav-'+k} class=${'si-tile '+(x||'')} onClick=${()=>go(dispatch,k)}><${Ic} n=${icon} s=${16}/><span><b>${label}</b><small>${sub}</small></span></button>`)}</nav>
    ${T&&T.done?html`<${TimerDone} T=${T} dispatch=${dispatch}/>`:null}</div>`;
}
// Added below the existing controls so nothing moves under the pointer.
function TimerDone({T, dispatch}){
  return html`<div class="si-note after" role="group" aria-label="Timer finished"><${Ic} n="check" s=${14} c="#63d978"/><span>${T.kind} finished at ${hm(T.deadline)}</span><span class="sp"></span>
    ${T.kind==='Focus'?html`<button class="sb primary" onClick=${()=>life(dispatch,'tstart',{dur:300,kind:'Break'})}>Start break</button>`:null}
    <button class="sb" onClick=${()=>life(dispatch,'tack')}>Dismiss</button></div>`;
}

/* ---------- Shelf ---------- */
function ShelfSurface({st, dispatch, narrow}){
  const L = st.life, items = L.shelf, hide = priv(st), sheet = st.ui.sheet;
  if(sheet==='share' && L.share) return html`<${ShareSheet} st=${st} dispatch=${dispatch}/>`;
  if(sheet==='samples') return html`<${SampleSheet} st=${st} dispatch=${dispatch}/>`;
  const sel = L.sel, bad = badOf(L, sel), ready = sel.length>0 && !bad.length;
  const reason = it => availOf(L,it.src)==='missing' ? 'File unavailable. It was moved or deleted.' : 'File unavailable. Access was revoked.';
  const listKeys = e=>moveIn(e, '.si-file input[type=checkbox]');
  return html`<div>
    <h2 class="si-h row1"><span>Shelf<span class="si-hs">${items.length} of ${CAP.shelf} files. SwarmIsland keeps a reference, never a copy.</span></span>${items.length?html`<button class="sb" id="si-pick" onClick=${()=>dispatch({type:'SHEET',v:'samples'})}>Add files…</button>`:null}</h2>
    ${items.length ? html`<div class="si-list files" role="list" onKeyDown=${listKeys}>${items.map(it=>{ const f = SRC[it.src], no = availOf(L,it.src)!=='ok', on = sel.includes(it.id), nm = fileName(st,it.src);
      return html`<div key=${it.id} role="listitem" class=${'si-file '+(no?'bad ':'')+(on?'on':'')}>
        <label><input type="checkbox" class="si-ck" checked=${on} aria-label=${'Select '+nm+(no?', unavailable':'')} onChange=${()=>life(dispatch,'shelfsel',{id:it.id})}/>
        <span class="si-thumb" onPointerDown=${e=>!no && dispatch.drag(e, on?items.filter(x=>sel.includes(x.id)).map(x=>x.src):[it.src], 'shelf')}><${FileIcon} it=${f} s=${32} hide=${hide} bad=${no}/></span>
        <span class="si-ft"><span class="si-t sm full">${nm}</span><span class="si-s wrap">${no?reason(it):(f.kind==='folder'?'Folder':f.ext.toUpperCase())+' · '+f.size}</span></span></label>
        ${no ? html`<button class="sb" onClick=${()=>life(dispatch,'unstage',{ids:[it.id]})}>Remove from Shelf</button>`:null}
      </div>`; })}</div>
      ${bad.length?html`<div class="si-note after warn"><${Ic} n="warn" s=${14} c="#ffb340"/><span>${bad.length} of ${sel.length} selected ${sel.length===1?'is':'files is'} unavailable: ${bad.map(b=>fileName(st,b.src)).join(', ')}</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'deselbad')}>Deselect</button></div>`:null}
      <div class=${'si-acts '+(narrow?'grid2':'')} role="group" aria-label="Actions for selected files">
        <button class="sb" disabled=${!ready} onClick=${()=>life(dispatch,'insert',{win:'Pages'})}>Insert in document</button>
        <button class="sb" disabled=${!ready} onClick=${()=>life(dispatch,'insert',{win:'Mail'})}>Attach to Mail</button>
        ${L.modules.share?html`<button class="sb" id="si-share" disabled=${!ready} onClick=${()=>life(dispatch,'share')}>Share…</button>`:null}
        <button class="sb quiet" disabled=${!sel.length} onClick=${()=>life(dispatch,'unstage',{ids:sel})}>Remove</button></div>
      <p class="si-foot">${sel.length?sel.length+' selected. You can also drag a picture from the list into a window.':'Select a file to use it, or drag its picture into a window.'}</p>`
    : html`<div class="si-empty"><${Ic} n="tray" s=${22} c="#8e8e93"/><div><div class="si-t sm full">Drop a file on the ${st.env.display==='notch'?'notch':'menu bar panel'} to keep it here</div><div class="si-s wrap">Or try it with sample files.</div></div><button class="sb" onClick=${()=>life(dispatch,'stage',{srcs:['f1']})}>Add sample file</button><button class="sb" id="si-pick" onClick=${()=>dispatch({type:'SHEET',v:'samples'})}>Choose files…</button></div>`}
    ${L.removed?html`<div class="si-note after" role="status"><span>Removed ${L.removed.items.length===1?'“'+fileName(st,L.removed.items[0].x.src)+'”':L.removed.items.length+' files'}. The original is unchanged.</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'undoremove')}>Undo</button></div>`:null}
  </div>`;
}
function SampleSheet({st, dispatch}){
  const L = st.life, [sel, setSel] = useState([]), room = CAP.shelf-L.shelf.length, has = s=>L.shelf.some(x=>x.src===s);
  return html`<div role="group" aria-labelledby="smp-h" onKeyDown=${e=>moveIn(e, 'input[type=checkbox]:not(:disabled)')}>
    <h2 class="si-h" id="smp-h">Choose sample files<span class="si-hs">Shelf holds ${CAP.shelf}. Room for ${room} more.</span></h2>
    <div class="si-list">${DESK_FILES.map(f=>{ const on = sel.includes(f.id), off = has(f.id) || (!on && sel.length>=room); return html`<label key=${f.id} class=${'si-li '+(off?'off':'')}><input type="checkbox" class="si-ck" checked=${on} disabled=${off} onChange=${()=>setSel(on?sel.filter(x=>x!==f.id):sel.concat(f.id))}/><${FileIcon} it=${f} s=${28} hide=${priv(st)}/><span class="si-ft"><span class="si-t sm full">${fileName(st,f.id)}</span><span class="si-s">${has(f.id)?'Already on Shelf':f.size}</span></span></label>`; })}</div>
    <div class="si-acts"><button class="sb" onClick=${()=>dispatch({type:'BACK'})}>Cancel</button><span class="sp"></span><button class="sb primary" disabled=${!sel.length} onClick=${()=>life(dispatch,'stage',{srcs:sel})}>${sel.length?'Add '+sel.length+' to Shelf':'Add to Shelf'}</button></div></div>`;
}
function ShareSheet({st, dispatch}){
  const L = st.life, S = L.share, its = L.shelf.filter(x=>S.ids.includes(x.id)), bad = badOf(L, S.ids), to = RECIPIENTS.find(r=>r.id===S.to);
  const what = its.length===1 ? '“'+fileName(st,its[0].src)+'”' : its.length+' files';
  if(S.step==='sent') return html`<div role="group" aria-labelledby="sh-h"><h2 class="si-h" id="sh-h">Sent</h2><p class="si-s wrap" role="status">Sent ${S.n===1?'1 file':S.n+' files'} to ${recipient(st,to)}. This is a simulation, so nothing left your Mac.</p>
    <div class="si-acts"><span class="sp"></span><button class="sb primary" onClick=${()=>dispatch({type:'BACK'})}>Done</button></div></div>`;
  return html`<div role="group" aria-labelledby="sh-h"><h2 class="si-h" id="sh-h">Share ${what}<span class="si-hs">Choose who receives it. Nothing is sent until you press Send.</span></h2>
    ${its.length>1?html`<p class="si-s wrap">${its.map(x=>fileName(st,x.src)).join(', ')}</p>`:null}
    <fieldset class="si-list"><legend class="sr">Recipient</legend>${RECIPIENTS.map(r=>html`<label key=${r.id} class="si-li"><input type="radio" class="si-ck" name="to" checked=${S.to===r.id} onChange=${()=>life(dispatch,'shareto',{to:r.id})}/><span>${recipient(st,r)}</span></label>`)}</fieldset>
    ${bad.length?html`<div class="si-note after warn" role="alert"><${Ic} n="warn" s=${14} c="#ffb340"/><span>File unavailable: ${bad.map(b=>fileName(st,b.src)).join(', ')}. Nothing was sent.</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'unstage',{ids:bad.map(b=>b.id)})}>Remove from Shelf</button></div>`:null}
    <div class="si-acts"><button class="sb" onClick=${()=>dispatch({type:'BACK'})}>Cancel</button><span class="sp"></span><button class="sb primary" disabled=${!S.to||bad.length>0} onClick=${()=>life(dispatch,'sharesend',{ix:S.ix})}>Send</button></div></div>`;
}
// Up and Down move inside one list only. They never leave it and never act.
function moveIn(e, sel){
  if((e.key!=='ArrowDown'&&e.key!=='ArrowUp')||!plain({metaKey:e.metaKey,ctrlKey:e.ctrlKey,altKey:e.altKey})||e.target.type==='radio'||e.target.tagName==='SELECT') return;
  const items = Array.from(e.currentTarget.querySelectorAll(sel)), i = items.indexOf(e.target); if(i<0) return;
  e.preventDefault(); items[Math.max(0, Math.min(items.length-1, i+(e.key==='ArrowDown'?1:-1)))].focus();
}

/* ---------- Timer ---------- */
function TimerSurface({st, dispatch, t}){
  const L = st.life, T = L.timer, now = nowS(st, t);
  const [mins, setMins] = useState('15'), n = /^\d+$/.test(mins) ? +mins : 0, ok = n>=1 && n<=180;
  if(st.ui.sheet==='custom') return html`<form aria-labelledby="cu-h" onSubmit=${e=>{ e.preventDefault(); if(ok) life(dispatch,'tstart',{dur:n*60, kind:'Timer'}); }}>
    <h2 class="si-h" id="cu-h">Custom timer</h2>
    <div class="si-step"><button type="button" class="sb ic" aria-label="Decrease by 5 minutes" disabled=${n<=5} onClick=${()=>setMins(String(Math.max(5,n-5)))}>−</button>
      <label class="si-num"><input id="si-mins" type="text" inputMode="numeric" maxLength="3" value=${mins} onChange=${e=>setMins(e.target.value)} aria-label="Minutes" aria-invalid=${!ok} aria-describedby="cu-n"/><span>min</span></label>
      <button type="button" class="sb ic" aria-label="Increase by 5 minutes" disabled=${n>=180} onClick=${()=>setMins(String(Math.min(180,n+5)))}>+</button></div>
    <p class="si-foot" id="cu-n">From 1 to 180 minutes</p>
    <div class="si-acts"><button type="button" class="sb" onClick=${()=>dispatch({type:'BACK'})}>Cancel</button><span class="sp"></span><button class="sb primary" disabled=${!ok}>${ok?'Start '+n+' min':'Start'}</button></div></form>`;
  if(T) return html`<div>
      <h2 class="si-h">${T.kind}</h2>
      <div class="si-big" role="timer">${T.done?'0:00':mmss(T.paused!=null?T.paused:T.deadline-now)}</div>
      <div class="si-s">${T.done?'Finished at '+hm(T.deadline):T.paused!=null?'Paused':'Ends at '+hm(T.deadline)}</div>
      ${T.done?html`<${TimerDone} T=${T} dispatch=${dispatch}/>`:html`<div class="si-acts"><button class="sb primary" id="si-tpause" onClick=${()=>life(dispatch, T.paused!=null?'tresume':'tpause')}>${T.paused!=null?'Resume':'Pause'}</button>
          <span class="sp"></span><button class="sb quiet" onClick=${()=>life(dispatch,'tend')}>End timer</button></div>`}</div>`;
  return html`<div><h2 class="si-h">Timer</h2>
    <div class="si-presets">
      <button class="sb primary big" id="si-focus" onClick=${()=>life(dispatch,'tstart',{dur:1500,kind:'Focus'})}><${Ic} n="timer" s=${16}/>Focus · 25 min</button>
      <button class="sb big" onClick=${()=>life(dispatch,'tstart',{dur:300,kind:'Break'})}>Break · 5 min</button>
      <button class="sb big" id="si-custom" onClick=${()=>dispatch({type:'SHEET',v:'custom'})}>Custom…</button></div>
    ${L.endedTimer?html`<div class="si-note after" role="status"><span>${L.endedTimer.kind} timer ended</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'tundo')}>Undo</button></div>`:null}</div>`;
}

/* ---------- Assistants ---------- */
const KIND_LOOK = r => r.lost&&r.kind!=='p' ? ['unlink','#b0b0b5'] : KIND_ICON[r.kind];
function Details({r, st}){
  const P = PNAME[r.provider], conf = r.kind==='c' ? P+' reported '+(r.requests.length>1?r.requests.length+' independent requests.':'this request.')
    : r.kind==='p' ? (r.lost?'The connection was lost while a request was open. It may already be answered.':'A notification arrived without a request ID. It may already be answered.')
    : r.kind==='u' ? (r.note==='missing-start'?'SwarmIsland started watching after this task began.':r.lost?'No connection. This is the last known state.':'Reconnected. Waiting for the next event.')
    : r.kind==='e' ? 'The session ended.' : 'Reported by '+P+'.';
  return html`<dl class="det" aria-label="Details">
    <dt>Runs in</dt><dd>${r.host==='desktop'?P+' app on this Mac':r.host==='tmux'?P+' in Terminal (tmux)':P+' in Terminal'}</dd>
    ${wsLabel(st,r)?html`<dt>Workspace</dt><dd>${r.ws}</dd>`:null}
    <dt>Status</dt><dd>${conf}</dd>
    ${r.requests.map((q,i)=>html`<dt key=${q.rid}>Request ${i+1}</dt><dd key=${q.rid+'d'} class="reqline">${q.kind==='permission'?'Permission':'Question'}, waiting since ${fmt(q.at)} · ${q.rid}</dd>`)}
    <dt>Opens</dt><dd>${r.route.why?WHY_TEXT[r.route.why]:DEST_TEXT[r.route.type]}</dd>
    <dt>Last event</dt><dd>${fmt(Math.max(r.lastAt, ...r.requests.map(q=>q.at)))}</dd><dt>Session</dt><dd>${r.id} · ${r.pane}</dd></dl>`;
}
// One focus model: the row is one tab stop. Its buttons follow. Only the focused thing reacts to Return.
// A row that no longer waits keeps its place, but its old action is gone. Return only updates the list.
function Row({r, st, dispatch, sel, stop, moved}){
  const open = st.ui.details===r.id, label = moved ? ('df'.includes(r.kind)?'See result':'Update list') : actionLabel(r), act = ()=>dispatch(moved?{type:'SORT', id:r.id}:{type:'ACTIVATE', id:r.id}), ask = askOf(st,r), res = ask ? ask.q : resultText(st,r), nm = title(st,r), [icon,col] = KIND_LOOK(r), p = r.parent && st.sessions.find(s=>s.id===r.parent);
  return html`<div role="rowgroup"><div id=${'row-'+r.id} data-row=${r.id} role="row" aria-selected=${sel} tabIndex=${stop?0:-1} class=${'row'+(moved?' moved':'')} data-new=${isFresh(r)?r.id:null}
      aria-label=${nm+(wsLabel(st,r)?', '+r.ws:'')+'. '+statusText(r)+'.'+(res?' '+sentence(res):'')+(ask&&ask.cmd?' Command: '+ask.cmd+'.':'')+' Return: '+label+'.'}
      onFocus=${e=>{ if(e.target===e.currentTarget && !sel) dispatch({type:'SELECT', id:r.id}); }}
      onKeyDown=${e=>{ if(e.target===e.currentTarget && e.key==='Enter' && plain(e)){ e.preventDefault(); act(); } }}>
      <span role="gridcell" class="glyph"><${PGlyph} p=${r.provider} s=${20}/></span>
      <span role="gridcell" class="main"><span class="ttl">${nm}${r.sample?html` <span class="newtag">Sample</span>`:null}</span>
        <span class=${'st '+KIND_CLASS[r.kind]}><${Ic} n=${icon} s=${12} c=${col}/><span>${statusText(r)}</span></span>
        ${res?html`<span class="res">${res}</span>`:null}${ask&&ask.cmd?html`<code class="si-cmd">${ask.cmd}</code>`:null}
        <span class="src">${[p?'Subtask of '+title(st,p):null, wsLabel(st,r)].filter(Boolean).join(' · ')}</span></span>
      <span role="gridcell" class="btns"><button class="info" tabIndex=${stop?0:-1} aria-label=${'Details for '+nm} aria-expanded=${open} onClick=${()=>dispatch({type:'DETAILS', id:r.id})}><${Ic} n="info" s=${16}/></button>
        <button class="act" tabIndex=${stop?0:-1} onClick=${act}>${label}</button></span></div>
    ${open?html`<div role="row"><div role="gridcell"><${Details} r=${r} st=${st}/></div></div>`:null}</div>`;
}
function AISurface({st, dispatch}){
  const o = ordered(st), c = counts(o.rows), ui = st.ui, n = ui.notice && noticeView(st, ui.notice);
  const stop = o.flat.find(r=>r.id===ui.sel) ? ui.sel : o.flat[0] && o.flat[0].id, on = st.providers.claude.on||st.providers.codex.on;
  const keys = e=>{ const d = {ArrowDown:1, ArrowUp:-1, Home:-999, End:999}[e.key]; if(!d || e.metaKey||e.ctrlKey||e.altKey) return;
    const at = e.target.closest('[data-row]'); if(!at) return; e.preventDefault();
    const i = o.flat.findIndex(r=>r.id===at.dataset.row), to = o.flat[Math.max(0, Math.min(o.flat.length-1, i+d))];
    if(to) document.getElementById('row-'+to.id).focus(); };
  const sum = [[c.sessC, c.sessC===1?'needs you':'need you'],[c.fresh, c.fresh===1?'new result':'new results'],[c.sessP,'may need you'],[c.run,'working'],[c.stop,'stopped'],[c.seen,'not reporting']].filter(x=>x[0]).map(x=>x.join(' ')).join(' · ');
  const box = useRef(null);
  useSeen(box, ui, dispatch);
  const meta = k=>k==='new'?['new','New since you chose','At the end so your list stays in place']:SECTIONS.find(s=>s[0]===k);
  return html`<div ref=${box}><h2 class="si-h">Assistants<span class="si-hs">${sum||(o.rows.length?'Nothing is running':on?'Connected. Waiting for activity.':'No assistant is connected')}</span></h2>
    ${o.rows.length ? html`<div class="si-ai" onKeyDown=${keys}>${o.groups.map(g=>{ const [k,h0,sub0] = meta(g.k), past = k==='need' && !g.rows.some(r=>r.kind==='c'), h = past?'No longer waiting':h0, sub = past?'Still here so your list stays in place':sub0, rec = k==='recent', show = !rec || ui.recent;
      return html`<section key=${k} class=${'sect '+k+(past?' past':'')} aria-labelledby=${'sec-'+k}>
        ${rec ? html`<div class="grp"><button class="sb plain" id="sec-recent" aria-expanded=${ui.recent} onClick=${()=>dispatch({type:'RECENT'})}><span class=${'tri '+(ui.recent?'on':'')}><${Ic} n="chev" s=${12}/></span>Recent · ${g.rows.filter(r=>!r.gone).length}</button>${show?html`<button class="sb plain" onClick=${()=>dispatch({type:'CLEAR_RECENT'})}>Clear</button>`:null}</div>`
          : html`<div class="grp"><h3 id=${'sec-'+k}>${h}</h3>${sub?html`<span>${sub}</span>`:null}</div>`}
        ${show?html`<div role="grid" aria-labelledby=${'sec-'+k}>${g.rows.map(r=>r.gone?html`<div key=${r.id} class="row gone">This task has ended</div>`:html`<${Row} key=${r.id} r=${r} st=${st} dispatch=${dispatch} sel=${ui.sel===r.id} stop=${stop===r.id} moved=${k==='need' && r.kind!=='c'}/>`)}</div>`:null}</section>`; })}</div>`
      : html`<div class="si-empty"><div class="si-s wrap">${on?'Tasks appear here when an assistant reports them.':'Everything else works without an assistant.'}</div><button class="sb" onClick=${()=>dispatch({type:'ONBOARD', step:'aipick', patch:{interests:['ai']}})}>${on?'Connect another app':'Connect an app'}</button></div>`}
    ${n?html`<div class=${'notice '+(n.warn?'warn':'')} role="status" tabIndex="-1" key=${ui.notice.n}><b>${n.title}</b>${n.body}${n.steps?html`<ol>${n.steps.map((s,i)=>html`<li key=${i}>${s}</li>`)}</ol>`:null}<div><button class="sb" onClick=${()=>dispatch({type:'DISMISS_NOTICE'})}>OK</button></div></div>`:null}
    ${o.drift?html`<div class="frozenbar"><span>Order paused while you choose</span><button class="sb" onClick=${()=>dispatch({type:'SORT'})}>Sort now</button></div>`:null}</div>`;
}

/* ---------- More and its views ---------- */
function TodaySurface({st, dispatch, t}){
  const L = st.life, now = nowS(st, t), evs = L.events.filter(e=>!e.dupOf).sort((a,b)=>a.s-b.s), dups = L.events.length-evs.length;
  const sh = st.ui.sheet && st.ui.sheet.startsWith('event:') ? L.events.find(e=>e.id===st.ui.sheet.slice(6)) : null;
  if(L.perms.calendar!=='granted') return html`<div><h2 class="si-h">Today</h2><div class="si-empty"><div class="si-s wrap">${L.perms.calendar==='denied'?'Calendar access is off. Turn it on in System Settings › Privacy.':'Allow calendar access to see today’s meetings. SwarmIsland never changes events.'}</div>${L.perms.calendar==='denied'?null:html`<button class="sb" onClick=${()=>life(dispatch,'askperm',{perm:'calendar'})}>Show meetings</button>`}</div></div>`;
  if(sh){ const ov = overlaps(L, sh), past = (sh.s+sh.d)*60<=now;
    return html`<div role="group" aria-labelledby="ev-h"><h2 class="si-h" id="ev-h">${evTitle(st,sh)}</h2>
      <dl class="si-dl"><dt>Time</dt><dd>${fmt(sh.s)} to ${fmt(sh.s+sh.d)}</dd><dt>Where</dt><dd>${sh.app?sh.app+' (online)':sh.loc||'Not set'}${sh.app&&sh.loc?' · '+sh.loc:''}</dd>
        ${ov.length?html`<dt>Overlaps</dt><dd>${ov.map(x=>evTitle(st,x)+' at '+fmt(x.s)).join(', ')}</dd>`:null}
        ${!sh.app?html`<dt>Link</dt><dd>This event has no meeting link</dd>`:null}</dl>
      <div class="si-acts"><button class="sb" onClick=${()=>dispatch({type:'BACK'})}>Close</button><span class="sp"></span>${sh.app&&!past?html`<button class="sb primary" onClick=${()=>life(dispatch,'join',{id:sh.id})}>Join</button>`:null}</div></div>`; }
  return html`<div><h2 class="si-h">Today<span class="si-hs">${DAY_LONG}</span></h2>
    <div class="si-list" role="list" onKeyDown=${e=>moveIn(e,'button')}>${evs.map(e=>{ const past = (e.s+e.d)*60<=now; return html`<div key=${e.id} role="listitem" class=${'si-ev '+(past?'past':'')}>
      <span class="si-evt">${fmt(e.s)}</span><div class="si-ft"><div class="si-t sm full">${evTitle(st,e)}</div><div class="si-s">${past?'Ended · ':''}${e.app||e.loc||'No location'}${overlaps(L,e).length?' · overlaps':''}</div></div>
      ${past?null:html`<button class="sb" id=${'ev-'+e.id} aria-label=${(e.app?'Details: ':'View event: ')+evTitle(st,e)} onClick=${()=>dispatch({type:'SHEET',v:'event:'+e.id})}>${e.app?'Details':'View event'}</button>`}</div>`; })}</div>
    ${dups?html`<p class="si-foot">${dups} duplicate invitation hidden.</p>`:null}</div>`;
}
function Toggle({env, dispatch, k, label, sub}){ return html`<label class="si-li tog"><span class="si-ft"><span class="si-t sm full">${label}</span><span class="si-s wrap">${sub}</span></span><input type="checkbox" class="sw" checked=${!!env[k]} onChange=${e=>dispatch({type:'ENV',patch:{[k]:e.target.checked}})}/></label>`; }
function MoreSurface({st, dispatch}){
  const env = st.env, L = st.life, M = L.modules;
  const row = (k, icon, label, sub, on)=>html`<button key=${k} id=${'nav-'+k} class="si-li" onClick=${on||(()=>go(dispatch,k))}><${Ic} n=${icon} s=${16}/><span class="si-ft"><span class="si-t sm full">${label}</span><span class="si-s wrap">${sub}</span></span><${Ic} n="chev" s=${12}/></button>`;
  return html`<div><h2 class="si-h row1"><span>More</span><button class="sb" onClick=${()=>dispatch({type:'SETTINGS',tab:'general'})}><${Ic} n="gear" s=${14}/>Settings</button></h2>
    <div class="si-list" onKeyDown=${e=>moveIn(e,'button,input,select')}>
      ${M.calendar?row('today','cal','Today','All of today’s meetings'):null}
      ${M.reminders?row('notes','note','Notes and reminders','Quick note, today’s reminders'):null}
      ${M.weather||M.clock?row('weather','sun','Weather and clocks', L.city):null}
      ${M.mirror?row('mirror','cam','Camera check','Check how you look before a call'):null}
      ${!M.ai?row('aiset','swarm','Assistants','Optional. Off until you connect one.',()=>dispatch({type:'SETTINGS',tab:'assistants'})):null}
      <label class="si-li tog"><span class="si-ft"><span class="si-t sm full">Closed island shows</span><span class="si-s wrap">Your choice stays while it is active</span></span><select class="si-selc" value=${L.chosen||''} onChange=${e=>life(dispatch,'choose',{v:e.target.value})}><option value="">Automatic</option><option value="music">Music</option><option value="meeting">Next meeting</option><option value="timer">Timer</option></select></label>
      <${Toggle} env=${env} dispatch=${dispatch} k="privateMode" label="Private mode" sub="Hides titles, names and file previews for screen sharing"/>
      <${Toggle} env=${env} dispatch=${dispatch} k="quiet" label="Quiet mode" sub="No pop-ups from the charger, headphones or assistants. The marker beside the notch still updates."/>
    </div></div>`;
}
function NotesSurface({st, dispatch}){
  const L = st.life, [txt, setTxt] = useState(''), save = kind=>{ life(dispatch,'capture',{kind, text:txt}); setTxt(''); };
  return html`<div><h2 class="si-h">Notes and reminders</h2>
    <form class="si-cap" onSubmit=${e=>{ e.preventDefault(); if(txt.trim()) save('Note'); }}><input id="si-note" type="text" maxLength="200" placeholder="Type a note" aria-label="Quick note" value=${txt} onChange=${e=>setTxt(e.target.value)}/>
      <button class="sb" disabled=${!txt.trim()}>Save note</button><button type="button" class="sb" disabled=${!txt.trim()} onClick=${()=>save('Reminder')}>Add reminder</button></form>
    ${L.captures.length?html`<p class="si-foot" role="status">Saved: ${L.captures.slice(0,2).map(c=>c.kind+' “'+(priv(st)?'hidden':c.text)+'”').join(', ')}</p>`:null}
    <div class="si-list" role="group" aria-label="Reminders" onKeyDown=${e=>moveIn(e,'input')}>${L.reminders.map(r=>html`<label key=${r.id} class="si-li tog"><input type="checkbox" class="si-ck" checked=${r.done} onChange=${()=>life(dispatch,'remdone',{id:r.id})}/><span class="si-ft"><span class=${'si-t sm full '+(r.done?'done':'')}>${priv(st)?'Reminder':r.t}</span><span class=${'si-s '+(r.over&&!r.done?'warn':'')}>${r.due}${r.over&&!r.done?' · overdue':''}</span></span></label>`)}</div></div>`;
}
function WeatherSurface({st}){
  const L = st.life, C = CITIES[L.city];
  return html`<div><h2 class="si-h">Weather and clocks</h2>
    <div class="si-wx"><div><div class="si-big sm">${C.now[0]}°</div><div class="si-s wrap">${L.city} · ${C.now[1]} · H ${C.hl[0]}° L ${C.hl[1]}°</div></div>
      <div class="si-fc">${C.f.map(f=>html`<div key=${f[0]}><span class="si-s">${f[0]}</span><b>${f[1]}°</b><span class="si-s">${f[2]}</span></div>`)}</div></div>
    <div class="si-clocks">${L.clocks.map(n=>html`<div key=${n}><span class="si-s">${n}</span><b>${hm(L.shown+(CITIES[n].off-C.off)*3600+86400)}</b></div>`)}</div>
    <p class="si-foot">Uses the city you choose in Settings. Location is never used.</p></div>`;
}
function MirrorSurface({st, dispatch}){
  const L = st.life, p = L.perms.camera;
  return html`<div><h2 class="si-h">Camera check</h2>
    ${L.mirror ? html`<div class="si-mirror" role="img" aria-label="Camera preview, synthetic image"><div class="face"></div></div>
      <div class="si-acts"><span class="si-s wrap">The camera is on only while this view is open.</span><span class="sp"></span><button class="sb" onClick=${()=>life(dispatch,'mirror',{v:false})}>Turn off camera</button></div>`
    : html`<div class="si-empty"><${Ic} n="cam" s=${22} c="#8e8e93"/><div class="si-s wrap">${p==='denied'?'Camera access is off. Turn it on in System Settings › Privacy. You can still join meetings.':L.permWait?'Waiting for macOS…':'See yourself before a call. The camera turns off when you leave this view.'}</div>
      ${p==='denied'?null:html`<button class="sb primary" id="si-askcam" disabled=${!!L.permWait} onClick=${()=>p==='granted'?life(dispatch,'mirror',{v:true}):life(dispatch,'askperm',{perm:'camera'})}>Turn on camera</button>`}</div>`}</div>`;
}

/* ---------- Setup window ---------- */
const PROVIDERS = [
  {id:'claude-desktop', name:'Claude (desktop app)', note:'Code tab on this Mac', p:'claude'},
  {id:'codex-desktop', name:'Codex (desktop app)', note:'Local threads on this Mac', p:'codex'},
  {id:'claude-cli', name:'Claude Code in Terminal', note:'For people who use Terminal', p:'claude'},
  {id:'codex-cli', name:'Codex in Terminal', note:'For people who use Terminal', p:'codex'},
  {id:'other', name:'Another app', note:'Chat, Cowork, cloud sessions and others', p:null},
];

const EVENTS = [
  ['start','Start task',false],['complete','Complete task',true],['input','Request input',true],['permission','Request permission',true],
  ['earlier','Earlier request',true],['reminder','Duplicate reminder',true],['hint','Possible wait (no ID)',true],['resolve','Answer in original app',true],['fail','Fail task',true],
  ['interrupt','Interrupt task',true],['child','Add child agent',true],['replace','Replace in same pane',true],['ambiguous','Ambiguous destination',true],
  ['gone','Destination closed',true],['unknown','Incomplete observation',true],['end','Session ended',true],['silence','One hour of silence',false],
];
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
  return html`<${Win} id="Mail" x=${880} y=${130} w=${470} h=${430} title="New Message" active=${active} onFocus=${onFocus} dropwin="Mail">
    <div class="mail"><div class="mf"><span>To:</span><b>Finance team</b></div><div class="mf"><span>Subject:</span><b>Q4 numbers</b></div>
      <div class="mbody">Hi all,<br/><br/>Attaching the latest files for Thursday’s review.<br/><br/>Thanks</div>
      <div class="matt">${items.length?items.map(x=>html`<span key=${x.n} class="attc"><${FileIcon} it=${SRC[x.src]} s=${18} hide=${priv(st)}/>${fileName(st,x.src)}</span>`):html`<span class="note">Drag a file from the Shelf here to attach it</span>`}</div></div><//>`;
}
function MeetingWin({st, active, onFocus, dispatch}){
  const L = st.life, e = L.events.find(x=>x.id===L.joined);
  return html`<${Win} id="Meeting" x=${170} y=${96} w=${820} h=${560} title=${e?evTitle(st,e)+' · '+e.app:'Meeting'} active=${active} onFocus=${onFocus}>
    <div class="meet">${['You','Hana','Minh','Linh'].map((n,i)=>html`<div key=${n} class="tile" style=${{background:['#2c3e50','#4a3b5c','#3b5c4a','#5c4a3b'][i]}}><span>${n}</span></div>`)}
      <div class="mbar"><span class="note" style=${{color:'#ccc'}}>Synthetic meeting window · no audio or video</span><button class="leave" onClick=${()=>dispatch({type:'LIFE',op:'leave'})}>Leave</button></div></div><//>`;
}
function PermDialog({st, dispatch}){
  const d = st.life.dialog; if(!d) return null;
  const cal = d.perm==='calendar', answer = v=>dispatch({type:'LIFE', op:'answer', ix:d.ix, v});
  return html`<div class="scrim2"></div><div class="alert" role="alertdialog" aria-modal="true" aria-labelledby="ask-t" aria-describedby="ask-d"><div class="mark sm"><${Ic} n=${cal?'cal':'cam'} s=${26} c="#fff"/></div>
    <b id="ask-t">“SwarmIsland” would like to access your ${cal?'calendar':'camera'}.</b>
    <p id="ask-d">${cal?'SwarmIsland shows today’s meetings and a Join button. It never changes events.':'Used only for Camera check, and only while it is open.'}</p>
    <div class="ab"><button class="nbtn" onClick=${()=>answer('denied')}>Don’t Allow</button><button class="nbtn primary" onClick=${()=>answer('granted')}>Allow</button></div>
    <span class="ptag" style=${{marginTop:'6px'}}>Simulated system dialog</span></div>`;
}

/* ---------- Window fitting: real pixels, no scaling ---------- */
let viewport = {w:1512, h:982}; // set by App before each render
function fitWin(id, x, y, w, h){
  const vp = viewport;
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
// Real text widths, so a menu title never ends up behind the island.
const ruler = document.createElement('canvas').getContext('2d');
const textW = (s, weight)=>{ ruler.font = (weight||400)+' 13.5px -apple-system, BlinkMacSystemFont, system-ui, sans-serif'; return Math.ceil(ruler.measureText(s).width); };
const ITEM = 20; // horizontal padding of one menu bar item and the gap after it
function MenuBar({st, dispatch, vp, pick}){
  const env = st.env, L = st.life, notch = env.display==='notch', open = isOpen(st);
  const app = st.settings||st.onboarding ? 'SwarmIsland' : st.focus;
  const menus = {Pages:['File','Edit','Insert','Format','Arrange','View','Window','Help'], Terminal:['Shell','Edit','View','Window','Help'], SwarmIsland:['Window','Help'], Mail:['File','Edit','View','Mailbox','Message','Window','Help'], Meeting:['Meeting','View','Window','Help']}[app]||['File','Edit','View','Window','Help'];
  const wing = notch && !open && pick ? sideW(st, vp) : 0, gs = assistants(st);
  const half = (notch ? (vp.w-camW(vp))/2-wing : vp.w/2)-(vp.w<480?10:26); // edge padding and a small gap
  const halfR = half-(notch && gs && !open ? markW(gs, vp, env.largerText)+12 : 0);
  let used = 14+ITEM+textW(app, 700)+ITEM; const named = used<=half, left = [];
  if(named) for(const m of menus){ const wv = textW(m)+ITEM; if(used+wv>half) break; used += wv; left.push(m); }
  const P = L.power, camOn = L.mirror || L.joined, waits = !notch && gs, sum = waits && gs[0].k!=='work' && vp.w>=900 ? describe(st, gs[0], true).title : '';
  const cp = !notch && pick && !env.locked ? compactOf(st, pick) : null;
  // Home and the waiting task are separate targets. The second one stays available whatever the island shows.
  const home = !env.locked && (env.menuEntry||!notch) ? html`<button key="si" class="statusitem" data-k="status" aria-haspopup="dialog" aria-expanded=${open} aria-label=${'SwarmIsland'+(cp?'. '+cp.t:'')+'. Opens Home.'} title="SwarmIsland" onClick=${()=>dispatch({type:open?'COLLAPSE':'EXPAND'})}>${cp?html`${cp.l}${cp.r}`:html`<${Ic} n="swarm" s=${15}/>`}</button>` : null;
  const wait = waits ? html`<button key="wait" class="statusitem wait" data-k="waitbar" aria-label=${markLabel(st,gs)} title=${gs.map(g=>describe(st,g,true).title).join(', ')} onClick=${()=>dispatch(open?{type:'VIEW',v:'ai'}:{type:'EXPAND', via:'wait'})}><${Mark} gs=${gs} vp=${vp}/>${sum?html`<span>${sum}</span>`:null}</button>` : null;
  const clock = html`<span key="clock" class="clock">${hm(L.shown)}</span>`;
  const all = [
    [waits?markW(gs, vp, false)+ITEM+(sum?textW(sum, 600)+6:0):0, wait], [cp?20+5+ITEM+(pick.kind==='media'?15:textW(hm(0)+'0', 600)):34, home], [textW(hm(L.shown))+ITEM, clock],
    [24+ITEM+(P.charging?13:0), html`<span key="batt" class="batt" role="img" aria-label=${'Battery '+P.level+'%'+(P.charging?', charging':'')}><svg width="24" height="12" viewBox="0 0 26 13" aria-hidden="true"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".5"/><rect x="2.5" y="2.5" width=${Math.max(1.5,18*P.level/100)} height="8" rx="2" fill=${P.level<=10&&!P.charging?'#ff453a':'currentColor'}/></svg>${P.charging?html`<${Ic} n="bolt" s=${11}/>`:null}</span>`],
    [15+ITEM, html`<span key="wifi" aria-hidden="true"><${Ic} n="wifi" s=${15}/></span>`],
    [textW(DAY_LABEL)+ITEM, html`<span key="day">${DAY_LABEL}</span>`]];
  let ru = camOn?27:0; const got = {};
  for(const [wv, el] of all){ if(!el) continue; if(ru+wv>halfR) continue; ru += wv; got[el.key]=el; }
  return html`<div class="menubar" role="group" aria-label="Menu bar">
    <div class="mb-left"><span aria-hidden="true"><${AppleGlyph}/></span>${named?html`<span><b>${app}</b></span>`:null}${left.map(m=>html`<span key=${m}>${m}</span>`)}</div>
    <div class="mb-right">${camOn?html`<span key="cam" class="camdot" role="img" title="Camera in use" aria-label="Camera in use"></span>`:null}${['day','wifi','batt','wait','si','clock'].map(k=>got[k]||null)}</div></div>`;
}

/* ---------- Settings (trimmed) ---------- */
function SetRow({env, dispatch, k, label, sub}){ return html`<div class="fr"><label for=${'set-'+k}>${label}${sub?html`<small>${sub}</small>`:null}</label><input type="checkbox" class="sw" id=${'set-'+k} checked=${!!env[k]} onChange=${e=>dispatch({type:'ENV', patch:{[k]:e.target.checked}})}/></div>`; }
function Settings({st, dispatch}){
  const s = st.settings; if(!s) return null;
  const env = st.env, L = st.life;
  const lf = (op,x)=>dispatch(Object.assign({type:'LIFE',op},x||{}));
  const tabs = [['general','General','gear'],['home','Island','app'],['assistants','Assistants','swarm'],['access','Accessibility','eye'],['privacy','Privacy','lock']];
  const tab = tabs.find(x=>x[0]===s.tab) ? s.tab : 'general';
  let pane;
  if(tab==='general') pane = html`
    <div class="fg"><${SetRow} env=${env} dispatch=${dispatch} k="launch" label="Open at login"/><${SetRow} env=${env} dispatch=${dispatch} k="menuEntry" label="Show in the menu bar" sub="Always shown on displays without a notch"/></div>
    <div class="fg"><div class="fr"><label for="set-sc">Open the island<small>Clicking the notch or the menu bar icon does the same</small></label>
      <select class="nsel" id="set-sc" value=${env.shortcut} onChange=${e=>dispatch({type:'ENV', patch:{shortcut:e.target.value}})}>${['⌥ Space','⌃⌥ Space'].map(v=>html`<option key=${v} value=${v}>${v}</option>`)}</select></div></div>`;
  if(tab==='home') pane = html`
    <p class="note">Choose what can appear in the island. Anything off is hidden and stops updating.</p>
    <div class="fg">${MODULES.filter(([k])=>k!=='ai').map(([k,l,i])=>html`<div class="fr" key=${k}><label for=${'mod-'+k} style=${{display:'flex',gap:'10px',alignItems:'center'}}><${Ic} n=${i} s=${16}/>${l}</label><input type="checkbox" class="sw" id=${'mod-'+k} checked=${!!L.modules[k]} onChange=${e=>lf('module',{k,v:e.target.checked})}/></div>`)}</div>`;
  if(tab==='assistants') pane = html`
    <div class="fg"><div class="fr"><label for="mod-ai">Show AI assistants<small>Optional. Everything else works without it.</small></label><input type="checkbox" class="sw" id="mod-ai" checked=${!!L.modules.ai} onChange=${e=>lf('module',{k:'ai',v:e.target.checked})}/></div></div>
    ${['claude','codex'].map(p=>{ const on = st.providers[p].on; return html`<div class="fg" key=${p}>
      <div class="fr"><span style=${{display:'flex',gap:'10px',alignItems:'center'}}><${PGlyph} p=${p} s=${22}/><span>${PNAME[p]}<small>${on?'Connected':st.providers[p].lost!=null?'Disconnected · last seen '+fmt(st.providers[p].lost):'Not connected'}</small></span></span>
        ${on?html`<button class="nbtn" onClick=${()=>dispatch({type:'PROVIDER',p,op:'disconnect'})}>Disconnect</button>`:html`<button class="nbtn primary" onClick=${()=>{ dispatch({type:'ONBOARD',step:'aipick',patch:{provider:p+'-desktop', interests:['ai']}}); }}>Connect…</button>`}</div></div>`; })}
    <p class="note">SwarmIsland shows when an assistant needs you and opens the right place. It never answers, approves or types for you.</p>`;
  if(tab==='access') pane = html`
    <div class="fg"><${SetRow} env=${env} dispatch=${dispatch} k="reduceMotion" label="Reduce motion" sub="Opens and closes instantly"/><${SetRow} env=${env} dispatch=${dispatch} k="largerText" label="Larger text"/><${SetRow} env=${env} dispatch=${dispatch} k="reduceTransparency" label="Reduce transparency"/>
      <div class="fr"><label for="set-ap">Appearance<small>The island stays black to match the camera housing</small></label><select class="nsel" id="set-ap" value=${env.appearance} onChange=${e=>dispatch({type:'ENV', patch:{appearance:e.target.value}})}><option value="dark">Dark</option><option value="light">Light</option></select></div></div>`;
  if(tab==='privacy') pane = html`
    <div class="fg"><${SetRow} env=${env} dispatch=${dispatch} k="privateMode" label="Private mode" sub="For screen sharing. Hides meeting titles, file names, previews and task names."/><${SetRow} env=${env} dispatch=${dispatch} k="quiet" label="Quiet mode" sub="No pop-ups from the charger, headphones or assistants. The marker beside the notch still updates."/></div>
    <div class="fg"><div class="fr"><span>Clear Shelf and notes<small>Original files are untouched</small></span><button class="nbtn" onClick=${()=>{ lf('clear'); }}>Clear</button></div>
      <div class="fr"><span>Developer tools<small>Event log and test scenarios live in the prototype’s Scenarios drawer</small></span><span class="pill">Prototype</span></div></div>`;
  return html`<${Win} id="sheet" x=${376} y=${120} w=${720} h=${540} title=${'Settings · '+tabs.find(x=>x[0]===tab)[1]} active=${true} extraClass="sheetwin setwin">
    <div class="set"><div class="tb" role="tablist" aria-label="Settings sections">${tabs.map(([k,l,i])=>html`<button key=${k} role="tab" class="tbb" aria-selected=${tab===k} onClick=${()=>dispatch({type:'SETTINGS',tab:k})}><${Ic} n=${i} s=${18}/><span>${l}</span></button>`)}
      <span class="sp"></span><button class="tbb close" onClick=${()=>dispatch({type:'SETTINGS',tab:null})}><span>Done</span></button></div>
      <div class="pane2">${pane}</div></div><//>`;
}

/* ---------- Desktop ---------- */
function Desktop({st, dispatch, t, vp, panelRef, dragApi}){
  const env = st.env, L = st.life, ui = st.ui, notch = env.display==='notch', D = L.drag;
  const macRef = useRef(null), live = useRef(null), [at, setAt] = useState(null);
  // One pointer session owns the listeners and the ghost. cancel() is the only way it ends.
  dragApi.current = dragApi.current || {
    cancel(){ const d = live.current; if(!d) return false; live.current = null; d.off(); setAt(null); if(d.started) dispatch({type:'LIFE', op:'dragend', id:d.id}); return d.started; },
    begin(e, items, from){
      if(e.button!==0) return; this.cancel();
      const box = ()=>macRef.current.getBoundingClientRect(), pos = ev=>{ const r = box(); return {x:ev.clientX-r.left, y:ev.clientY-r.top}; };
      const d = live.current = {id:'d'+(++dragSeq), started:false, zone:null, win:null}, p0 = pos(e);
      const move = ev=>{ if(live.current!==d) return; const p = pos(ev);
        if(!d.started){ if(Math.hypot(p.x-p0.x, p.y-p0.y)<6) return; d.started=true; dispatch({type:'LIFE', op:'dragstart', id:d.id, items, from}); }
        setAt(p);
        const els = document.elementsFromPoint(ev.clientX, ev.clientY), z = els.find(x=>x.dataset && x.dataset.zone), w = els.find(x=>x.dataset && x.dataset.dropwin);
        const zone = from==='desk' && z ? z.dataset.zone : null; d.win = from==='shelf' && w ? w.dataset.dropwin : null;
        if(zone!==d.zone){ d.zone=zone; dispatch({type:'LIFE', op:'dragzone', id:d.id, zone}); } };
      const up = ()=>{ if(live.current!==d) return; live.current=null; d.off(); setAt(null); if(d.started) dispatch({type:'LIFE', op:'drop', id:d.id, zone:d.zone, win:d.win}); };
      const stop = ()=>this.cancel();
      const on = [['pointermove',move],['pointerup',up],['pointercancel',stop],['blur',stop]];
      on.forEach(([k,f])=>window.addEventListener(k,f)); d.off = ()=>on.forEach(([k,f])=>window.removeEventListener(k,f));
    }};
  useEffect(()=>{ if(!D) dragApi.current.cancel(); }, [D===null]);
  useEffect(()=>()=>{ dragApi.current.cancel(); }, [env.locked, env.display, st.epoch]);
  const focusWin = app=>()=>{ if(st.focus!==app) dispatch({type:'FOCUS', app}); };
  const wide = vp.w>=900, files = wide ? DESK_FILES.slice(0,3) : DESK_FILES.slice(0,1);
  const now = nowS(st, t), pick = env.locked ? null : compactPick(st, now);
  const frame = body=>html`<div class="mac" ref=${macRef} data-appearance=${env.appearance} data-rm=${env.reduceMotion} data-rt=${env.reduceTransparency} data-large=${env.largerText} data-display=${env.display} data-narrow=${vp.w<480}>
    <${Wallpaper} dark=${env.appearance==='dark'}/>${body}${notch?html`<div class="notch" style=${{width:camW(vp), marginLeft:-camW(vp)/2}} aria-hidden="true"><div class="cam"></div></div>`:null}</div>`;
  if(env.locked) return frame(html`<div class="lock" role="dialog" aria-label="Lock screen"><div class="d">${DAY_LONG}</div><div class="t">${hm(L.shown)}</div><button onClick=${()=>dispatch({type:'ENV',patch:{locked:false}})}>Unlock</button></div>`);
  const pop = !notch && (D && D.from==='desk' ? 'drop' : isOpen(st) ? 'open' : hudFits(st, pick) ? 'hud' : noteGroup(st) ? 'note' : null), popW = Math.min(400, vp.w-16);
  const dragged = D && D.items;
  return frame(html`
    <div class=${'deskfiles '+(wide?'':'corner')} role="group" aria-label="Desktop files">${files.map((f,i)=>{ const on = L.deskSel.includes(f.id), set = on ? L.deskSel : [f.id];
      return html`<button key=${f.id} class=${'deskfile '+(on?'on':'')} style=${wide?{top:52+i*96}:null} aria-pressed=${on} aria-label=${f.name+'. Space selects. Return keeps the selection in Shelf.'}
        onPointerDown=${e=>dispatch.drag(e, set, 'desk')} onClick=${e=>life(dispatch,'desksel',{src:f.id, only:!(e.shiftKey||e.metaKey)})}
        onKeyDown=${e=>{ if(!plain(e)) return; if(e.key==='Enter'){ e.preventDefault(); life(dispatch,'stage',{srcs:set}); } if(e.key===' '){ e.preventDefault(); life(dispatch,'desksel',{src:f.id}); } }} onKeyUp=${e=>{ if(e.key===' ') e.preventDefault(); }}>
        <span class="dfi"><${FileIcon} it=${f} s=${wide?42:34}/></span><span class="dfn">${f.name}</span></button>`; })}</div>
    ${st.windows.map(w=>{ const p = {key:w, st, dispatch, active:st.focus===w && !modal(st) && !isOpen(st), onFocus:focusWin(w)};
      if(w==='Claude'||w==='Codex') return html`<${ProviderWin} ...${p} p=${w.toLowerCase()}/>`;
      const C = {Pages:PagesWin, Terminal:TermWin, Mail:MailWin, Meeting:MeetingWin}[w]; return C ? html`<${C} ...${p}/>` : null; })}
    <${Onboarding} st=${st} dispatch=${dispatch}/><${Settings} st=${st} dispatch=${dispatch}/>
    ${env.dock && vp.w>=480 && vp.h>=520 ? html`<div class="dock" role="group" aria-label="Dock">${[['Finder','#2d7ff9','F'],['Pages','#f29c38','P'],['Mail','#3e8ef7','✉'],['Claude','#c96442','C'],['Terminal','#1b1b1d','$']].map(([n,bg,tx])=>html`<button key=${n} class=${'dk '+(st.windows.includes(n)?'run':'')} style=${{background:bg}} aria-label=${n} onClick=${()=>n!=='Finder'&&dispatch({type:'FOCUS',app:n})}>${tx}</button>`)}</div>`:null}
    <${MenuBar} st=${st} dispatch=${dispatch} vp=${vp} pick=${pick}/>
    ${notch ? html`<${Island} key=${st.epoch} st=${st} dispatch=${dispatch} t=${t} vp=${vp} pick=${pick} panelRef=${panelRef}/>`:null}
    ${pop ? html`<div class="si-pop" data-mode=${pop} style=${{width:popW}} onPointerEnter=${()=>pop==='note'&&dispatch({type:'NOTE_HOLD',v:true})} onPointerLeave=${()=>pop==='note'&&dispatch({type:'NOTE_HOLD',v:false})}>${pop==='drop'?html`<${DropZone} st=${st}/>`:pop==='hud'?html`<${HudLine} st=${st}/>`:pop==='note'?html`<${Note} st=${st} dispatch=${dispatch} g=${noteGroup(st)} tight=${vp.w<480}/>`:html`<${Panel} st=${st} dispatch=${dispatch} t=${t} vp=${vp} panelRef=${panelRef} width=${popW} top=${84}/>`}</div>`:null}
    <${PermDialog} st=${st} dispatch=${dispatch}/>
    ${D && at ? html`<div class="ghost" style=${{left:at.x, top:at.y}}><${FileIcon} it=${SRC[dragged[0]]} s=${36} hide=${priv(st)}/><span>${dragged.length>1?dragged.length+' files':fileName(st, dragged[0])}</span></div>`:null}`);
}
let dragSeq = 0;

/* ---------- Scenarios drawer (prototype only, outside the simulated Mac) ---------- */
function Tg({env, dispatch, k, label}){ return html`<label class="pt"><input type="checkbox" checked=${!!env[k]} onChange=${e=>dispatch({type:'ENV', patch:{[k]:e.target.checked}})}/>${label}</label>`; }
function Scenarios({st, dispatch, onClose}){
  const env = st.env, L = st.life, rows = view(st), [target, setTarget] = useState('');
  const set = patch=>dispatch({type:'ENV', patch}), lf = (op,x)=>life(dispatch, op, x);
  const tgt = st.sessions.find(s=>s.id===target && s.status!=='removed') ? target : rows[0] ? rows[0].id : '';
  const ensureAI = ()=>{ if(!L.modules.ai) lf('module',{k:'ai',v:true}); if(!st.providers.claude.on && !st.providers.codex.on) dispatch({type:'PROVIDER',p:'claude',op:'connect'}); };
  const ai = ev=>{ const free = x=>(x.kind==='r'||x.kind==='u') && !x.parent && !x.requests.length;
    const r = ev==='resolve'||ev==='reminder' ? rows.find(x=>x.kind==='c'||x.kind==='p') : ev==='gone' ? rows.find(x=>x.kind==='c'||x.kind==='r') : rows.find(free);
    ensureAI(); if(ev==='start') dispatch({type:'EVENT', ev}); else if(r) dispatch({type:'EVENT', ev, target:r.id}); else if(ev==='input'||ev==='hint') dispatch({type:'EVENT', ev:'start'}); };
  const P = (label, on, x)=>html`<button class="pb" onClick=${on} ...${x||{}}>${label}</button>`;
  return html`<aside class="scen" aria-label="Prototype scenarios">
    <header><h2>Scenarios</h2><span class="sp"></span><button class="pb" onClick=${onClose}>Close</button></header>
    <section><h3>Start from</h3>${JOURNEYS.map(([id,l,d])=>html`<button key=${id} class=${'pc '+(st.scenario===id?'on':'')} aria-pressed=${st.scenario===id} onClick=${()=>dispatch({type:'SCENARIO', id})}><b>${l}</b><small>${d}</small></button>`)}
      <button class="pc" onClick=${()=>dispatch({type:'ONBOARD', step:'welcome'})}><b>First-run setup</b><small>The setup window a new user sees.</small></button></section>
    <section><h3>Assistant moments</h3><p class="pn">Each scene plays by itself. The bar below the Mac says what to watch.</p>
      <div class="pr">${P('Notch',()=>set({display:'notch'}),{'aria-pressed':env.display==='notch'})}${P('No notch',()=>set({display:'external'}),{'aria-pressed':env.display!=='notch'})}${P('Private',()=>set({privateMode:!env.privateMode}),{'aria-pressed':env.privateMode})}${P('Quiet',()=>set({quiet:!env.quiet}),{'aria-pressed':env.quiet})}</div>
      ${DEMOS.map(([id,l,d])=>html`<button key=${id} class=${'pc '+(st.scenario===id?'on':'')} aria-pressed=${st.scenario===id} onClick=${()=>dispatch({type:'SCENARIO', id})}><b>${l}</b><small>${d}</small></button>`)}</section>
    <section><h3>Time</h3><div class="pr">${P('+1 min',()=>lf('jump',{s:60}))}${P('+5 min',()=>lf('jump',{s:300}))}${P('+15 min',()=>lf('jump',{s:900}))}${P('Finish timer',()=>lf('tfinish'),{disabled:!L.timer||L.timer.done})}</div>
      <p class="pn">The simulated clock moves only with these buttons and with real events. It shows ${hm(L.shown)}.</p></section>
    <section><h3>Things that happen</h3><div class="pr">
      ${P(L.power.charging?'Unplug charger':'Plug in charger',()=>lf('charger',{v:!L.power.charging}))}${P('Battery low',()=>lf('lowbat'))}${P((L.headphones?'Disconnect':'Connect')+' headphones',()=>lf('hp',{v:!L.headphones}))}
      ${P('Meeting in 5 min',()=>lf('soon'))}${P(L.media?'Stop music':'Start music',()=>lf(L.media?'mstop':'mstart'))}</div>
      <div class="pr">${P('Shelf file goes missing',()=>lf('avail',{v:'missing'}),{disabled:!L.shelf.length&&!L.removed})}${P('Revoke file access',()=>lf('avail',{v:'denied'}),{disabled:!L.shelf.length&&!L.removed})}${P('Restore files',()=>lf('avail',{v:'ok'}))}</div></section>
    <section><h3>One assistant event</h3><div class="pr">
      ${P('Task starts',()=>ai('start'))}      ${P('Asks a question',()=>ai('input'))}${P('Unconfirmed hint',()=>ai('hint'))}${P('Repeat reminder',()=>ai('reminder'))}${P('Answered elsewhere',()=>ai('resolve'))}${P('Task finishes',()=>ai('complete'))}${P('Task fails',()=>ai('fail'))}${P('Window closes (stale)',()=>ai('gone'))}
      ${P((st.providers.claude.on?'Lose':'Restore')+' connection',()=>dispatch({type:'EVENT',ev:st.providers.claude.on?'disconnect':'reconnect',provider:'claude'}))}</div></section>
    <section><h3>Display and access</h3>
      <div class="pr">${P(env.appearance==='dark'?'Light wallpaper':'Dark wallpaper',()=>set({appearance:env.appearance==='dark'?'light':'dark'}))}${P('Forget permissions',()=>lf('askagain'))}</div>
      ${[['locked','Lock screen'],['privateMode','Private mode'],['quiet','Quiet mode'],['reduceMotion','Reduce motion'],['reduceTransparency','Reduce transparency'],['largerText','Larger text'],['slowPerm','Delay permission replies']].map(([k,l])=>html`<${Tg} key=${k} env=${env} dispatch=${dispatch} k=${k} label=${l}/>`)}</section>
    <section><h3>Keyboard</h3><p class="pn">${env.shortcut} shows the message on screen, the oldest task that needs you, or Home. Press it again to close. Escape closes a chooser first, then the island. Back or ⌘[ goes up one level. If your browser takes ${env.shortcut}, use this button.</p>
      <div class="pr">${P('Press '+env.shortcut,()=>dispatch(isOpen(st)?{type:'COLLAPSE'}:{type:'EXPAND', via:'shortcut'}))}</div></section>
    <section><details><summary>Developer tools</summary>
      <select class="psel" aria-label="Assistant edge case" value="" onChange=${e=>{ if(e.target.value) dispatch({type:'SCENARIO', id:e.target.value}); }}><option value="">Choose an edge case…</option>${SCENARIOS.map(([id,l])=>html`<option key=${id} value=${id}>${l}</option>`)}</select>
      <p class="pn">Send one event to one task.</p>
      <select class="psel" aria-label="Target task" value=${tgt} onChange=${e=>setTarget(e.target.value)}>${rows.map(r=>html`<option key=${r.id} value=${r.id}>${r.id} · ${title(st,r)}</option>`)}</select>
      <div class="pr dev">${EVENTS.map(([ev,l,needs])=>P(l,()=>{ ensureAI(); dispatch({type:'EVENT', ev, target:tgt}); },{key:ev, disabled:needs&&!tgt}))}</div>
      <div class="plog" role="group" aria-label="Event log">${priv(st)?html`<div>Hidden in private mode</div>`:st.log.slice(0,20).map((l,i)=>html`<div key=${i}>${l}</div>`)}</div></details></section>
    <section class="pfoot">${P('Reset',()=>dispatch({type:'RESET'}))}${P('Hide prototype controls',()=>{ set({controls:false}); onClose(); })}</section>
  </aside>`;
}

/* ---------- App ---------- */
const useLatest = v=>{ const r = useRef(v); r.current = v; return r; };
function App({boot}){
  const [st, send] = useReducer(reducer, boot), stRef = useLatest(st);
  const [vp, setVp] = useState({w:900, h:600}), [drawer, setDrawer] = useState(false), [, beat] = useState(0), [shown, setShown] = useState(()=>document.visibilityState!=='hidden');
  const wrapRef = useRef(null), panelRef = useRef(null), dragApi = useRef(null), opener = useRef(null), was = useRef({layer:null}), outside = useRef(false), ptr = useRef({x:0, y:0, mac:false, rest:false});
  const dispatch = useRef(null);
  if(!dispatch.current){ const d = a=>{ const s = stRef.current;
      if(['EXPAND','SETTINGS','ONBOARD'].includes(a.type) && !isOpen(s) && !modal(s)){ const e = document.activeElement; opener.current = e===document.body ? null : {el:e, k:e.dataset.k}; outside.current=false; }
      send(Object.assign({real:Date.now(), near:nearIsland()}, a)); };
    const nearIsland = ()=>{ const p = ptr.current, el = wrapRef.current; if(!p.mac || !el) return false; const b = el.getBoundingClientRect(), x = p.x-b.left, y = p.y-b.top, ext = stRef.current.env.display!=='notch';
      return y>=0 && y<120 && x<=b.width && (ext ? x>b.width-430 : Math.abs(x-b.width/2)<220); };
    d.settled = ()=>ptr.current.rest; // closed under a resting pointer: wait until it leaves and returns
    d.drag = (e, items, from)=>dragApi.current.begin(e, items, from);
    d.ifPeek = ()=>{ if(stRef.current.ui.surface==='peek') d({type:'UNPEEK'}); };
    dispatch.current = d; }
  const dis = dispatch.current, L = st.life, ui = st.ui, real = Date.now(); viewport = vp;
  useLayoutEffect(()=>{ const el = wrapRef.current, fit = ()=>setVp(v=>v.w===Math.round(el.clientWidth)&&v.h===Math.round(el.clientHeight)?v:{w:Math.round(el.clientWidth), h:Math.round(el.clientHeight)}); const ro = new ResizeObserver(fit); ro.observe(el); fit(); return ()=>ro.disconnect(); }, []);

  // One timeout for the earliest real event. None exists when nothing is ahead.
  const due = nextDue(st, real);
  useEffect(()=>{ if(due==null) return; const id = setTimeout(()=>dis({type:'LIFE', op:'settle'}), Math.max(0, due-Date.now())+5); return ()=>clearTimeout(id); }, [due, L.tick]);
  // A simulated slow system prompt. The reply carries the number of the prompt that asked.
  const wait = st.env.slowPerm && L.permWait ? L.permWait.ix : null;
  useEffect(()=>{ if(wait==null) return; const id = setTimeout(()=>dis({type:'LIFE', op:'permreply', ix:wait}), 1500); return ()=>clearTimeout(id); }, [wait]);
  // Second by second only while a running countdown is really on screen.
  const ticking = shown && isOpen(st) && ui.view==='timer' && ui.sheet!=='custom' && !!L.timer && !L.timer.done && L.timer.paused==null;
  useEffect(()=>{ if(!ticking) return; const id = setInterval(()=>beat(x=>x+1), 1000); return ()=>clearInterval(id); }, [ticking]);
  useEffect(()=>{ const f = ()=>{ const v = document.visibilityState!=='hidden'; setShown(v); if(v) dis({type:'LIFE', op:'settle'}); }; document.addEventListener('visibilitychange', f); return ()=>document.removeEventListener('visibilitychange', f); }, []);

  // Focus follows the top layer. It returns to the opener, stays on a new destination, and respects an outside click.
  const layer = L.dialog ? 'dialog' : st.onboarding ? 'setup' : st.settings ? 'settings' : isOpen(st) ? 'panel' : null;
  const now = {layer, view:ui.view, sheet:ui.sheet, go:ui.go&&ui.go.n, notice:ui.notice&&ui.notice.user?ui.notice.n:null, epoch:st.epoch, sel:ui.sel};
  useLayoutEffect(()=>{
    const p = was.current, a = document.activeElement, panel = panelRef.current, lost = !a || a===document.body || !a.isConnected, put = el=>{ if(el) el.focus({preventScroll:false}); return !!el; };
    const $ = s=>document.querySelector(s); was.current = now;
    const enter = ()=>{ // the natural starting point of the current view
      if(now.notice && put($('.notice'))) return;
      if(now.sheet && put($('.si-panel input:not(:disabled)'))) return;
      if(now.view==='ai' && now.sel && put(document.getElementById('row-'+now.sel))) return;
      put(panel); };
    if(layer!==p.layer){
      if(layer==='dialog'){ p.ask = a; was.current.ask = a; put($('.alert button')); return; }
      if(layer==='setup'||layer==='settings'){ put($('.sheetwin')); return; }
      if(layer==='panel'){ if(p.layer==='dialog' && p.ask && p.ask.isConnected && !p.ask.disabled) put(p.ask); else if(!(a && a.closest && a.closest('.scenbar'))) enter(); return; }
      if(now.go && now.go!==p.go) { put($('[data-app="'+ui.go.app+'"]')); return; }
      const o = opener.current; opener.current = null;
      if(!outside.current && lost) put(o && o.el.isConnected ? o.el : o && $('[data-k="'+(o.k||'none')+'"]') || $('[data-app="'+st.focus+'"]'));
      return; }
    if(layer===null && now.go && now.go!==p.go && lost){ put($('[data-app="'+ui.go.app+'"]')); return; } // opened straight from a message
    if(layer==='dialog') was.current.ask = p.ask;
    if(layer==='panel'){
      if(now.notice && now.notice!==p.notice){ put($('.notice')); return; }
      if(now.view!==p.view){ const back = now.view==='home' || SURF_PARENT[p.view]===now.view; if(!(back && put(document.getElementById('nav-'+p.view)))) enter(); return; }
      if(now.sheet!==p.sheet){ if(now.sheet) enter(); else { const el = document.getElementById({share:'si-share',custom:'si-custom',samples:'si-pick'}[p.sheet]||String(p.sheet).replace('event:','ev-')); if(!(el && !el.disabled && put(el))) put(panel); } return; }
      if(lost && p.inside && !put(ui.sel && document.getElementById('row-'+ui.sel))) put(panel);
    }
  });
  useLayoutEffect(()=>{ const a = document.activeElement; was.current.inside = !!(a && a.closest && a.closest('.si-panel')); });
  useEffect(()=>{ const track = e=>{ was.current.inside = !!e.target.closest('.si-panel'); }; document.addEventListener('focusin', track); return ()=>document.removeEventListener('focusin', track); }, []);

  const closed = ui.surface==='collapsed';
  useLayoutEffect(()=>{ if(closed) ptr.current.rest = true; }, [closed]);
  useEffect(()=>{ const f = e=>{ const p = ptr.current; const at = q=>!!(e.target.closest && e.target.closest(q)); p.x=e.clientX; p.y=e.clientY; p.mac=at('.mac'); if(p.rest && !at('.si')) p.rest=false; }; window.addEventListener('pointermove', f, {passive:true}); return ()=>window.removeEventListener('pointermove', f); }, []);
  useEffect(()=>{
    // An outside click closes the island and still reaches its target.
    const down = e=>{ if(!isOpen(stRef.current) || e.target.closest('.si,.si-pop,.statusitem,.scen,.scenbar,.alert,.scrim2')) return; outside.current=true; dis({type:'COLLAPSE'}); };
    const onKey = e=>{
      const s = stRef.current, sc = s.env.shortcut;
      if(e.altKey && !e.metaKey && e.code==='Space' && (sc==='⌥ Space' ? !e.ctrlKey : e.ctrlKey)){ e.preventDefault(); if(e.repeat || modal(s)) return; dis(isOpen(s)?{type:'COLLAPSE'}:{type:'EXPAND', via:'shortcut'}); return; }
      if(e.altKey && e.shiftKey && e.code==='KeyP'){ e.preventDefault(); dis({type:'ENV',patch:{controls:true}}); return; }
      if(e.key==='Tab' && s.life.dialog){ const b = Array.from(document.querySelectorAll('.alert button')), i = b.indexOf(document.activeElement); e.preventDefault(); b[(i+(e.shiftKey?b.length-1:1)+b.length)%b.length].focus(); return; }
      if(e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey && (e.code==='BracketLeft'||e.key==='[')){ if(isOpen(s)){ e.preventDefault(); if(!modal(s) && !e.repeat) dis({type:'BACK'}); } return; }
      if(e.key!=='Escape' || e.repeat || e.isComposing) return;
      if(dragApi.current.cancel()){ e.preventDefault(); return; }
      if(e.target.tagName==='SELECT' && e.target.closest('.scen')) return;
      const act = s.env.locked ? null : s.life.dialog ? {type:'LIFE',op:'askcancel'} : s.onboarding ? {type:'ONBOARD',step:'later'} : s.settings ? {type:'SETTINGS',tab:null}
        : s.ui.surface==='peek' ? {type:'UNPEEK'} : !isOpen(s) ? (s.note ? {type:'NOTE_CLOSE'} : null) : TEMP_SHEETS.includes(s.ui.sheet) ? {type:'BACK'} : {type:'COLLAPSE'};
      if(act){ e.preventDefault(); dis(act); } };
    document.addEventListener('pointerdown', down, true); window.addEventListener('keydown', onKey);
    return ()=>{ document.removeEventListener('pointerdown', down, true); window.removeEventListener('keydown', onKey); }; }, []);

  const controls = st.env.controls;
  return html`<div class="app" data-drawer=${drawer && controls}>
    <div class="col">
      <div class="macwrap" ref=${wrapRef}><${Desktop} st=${st} dispatch=${dis} t=${real} vp=${vp} panelRef=${panelRef} dragApi=${dragApi}/></div>
      ${controls ? html`<div class="scenbar"><span class="pn hint">${(DEMOS.find(d=>d[0]===st.scenario)||[])[3]||'SwarmIsland prototype · simulated Mac'}</span><span class="sp"></span>
        <button class="pb" onClick=${()=>dis({type:'RESET'})}>Reset</button>
        <button class="pb primary" aria-expanded=${drawer} onClick=${()=>setDrawer(!drawer)}>Scenarios</button></div>`
      : html`<button class="scenpeek" aria-label="Show prototype controls" title="Show prototype controls (⌥⇧P)" onClick=${()=>dis({type:'ENV',patch:{controls:true}})}>•••</button>`}
    </div>
    ${drawer && controls ? html`<${Scenarios} st=${st} dispatch=${dis} onClose=${()=>setDrawer(false)}/>`:null}
    <div class="sr" aria-live="polite">${sayText(st)}</div>
  </div>`;
}
try { ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} boot=${journey('jE', ENV0)}/>`); }
catch(e){ document.getElementById('root').textContent = 'The prototype could not start: '+e.message; }
}
