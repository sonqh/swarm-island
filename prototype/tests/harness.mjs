// Shared helpers for the prototype browser tests. Nothing here ships with the prototype.
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));

export function loadPlaywright(){
  const at = process.env.PLAYWRIGHT_DIR || 'playwright';
  try { return require(at); }
  catch(e){ throw new Error('Playwright was not found. Set PLAYWRIGHT_DIR to an existing playwright package folder. '+e.message); }
}

// Runs before any page script. Counts work by origin: app.js, vendored library, or other.
export function probe(){
  const P = window.__probe = {timeouts:new Map(), intervals:new Map(), frames:new Map(), listeners:new Map(), observers:0,
    made:{timeout:0, interval:0, frame:0}, ran:{timeout:0, interval:0, frame:0}, log:[], cancelled:[], roots:[]};
  const origin = ()=>{ const s = new Error().stack||''; return /app\.js/.test(s) ? 'app' : /vendor\//.test(s) ? 'vendor' : 'other'; };
  // React registers its event types once on the root. Count a listener as ours only when app.js calls directly.
  const direct = ()=>/app\.js/.test((new Error().stack||'').split('\n')[3]||'');
  const st = window.setTimeout, ct = window.clearTimeout, si = window.setInterval, ci = window.clearInterval;
  const raf = window.requestAnimationFrame, caf = window.cancelAnimationFrame;
  const note = (kind, what, ms)=>{ if(P.log.length<4000) P.log.push({kind, what, ms, at:Date.now()}); };
  window.setTimeout = function(fn, ms, ...a){ const o = origin(); let id;
    id = st.call(window, function(){ P.timeouts.delete(id); if(o==='app'){ P.ran.timeout++; note('timeout','run',ms); } return typeof fn==='function' ? fn(...a) : undefined; }, ms);
    if(o==='app'){ P.made.timeout++; P.timeouts.set(id, {fn, ms}); note('timeout','make',ms); } return id; };
  window.clearTimeout = function(id){ const r = P.timeouts.get(id); if(r){ P.cancelled.push(r); P.timeouts.delete(id); } return ct.call(window, id); };
  window.setInterval = function(fn, ms, ...a){ const o = origin(); const id = si.call(window, function(){ if(o==='app'){ P.ran.interval++; note('interval','run',ms); } return fn(...a); }, ms);
    if(o==='app'){ P.made.interval++; P.intervals.set(id, {ms}); note('interval','make',ms); } return id; };
  window.clearInterval = function(id){ P.intervals.delete(id); return ci.call(window, id); };
  window.requestAnimationFrame = function(fn){ const o = origin(); const id = raf.call(window, t=>{ P.frames.delete(id); if(o!=='other') P.ran.frame++; fn(t); }); if(o!=='other'){ P.made.frame++; P.frames.set(id,1); } return id; };
  window.cancelAnimationFrame = function(id){ P.frames.delete(id); return caf.call(window, id); };
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  const ids = new WeakMap(); let n = 0; const idOf = x=>{ if(!x) return 0; if(!ids.has(x)) ids.set(x, ++n); return ids.get(x); };
  const key = (t, type, fn, o)=>idOf(t)+':'+type+':'+idOf(fn)+':'+!!(o===true||(o&&o.capture));
  EventTarget.prototype.addEventListener = function(type, fn, o){ if(fn && direct()) P.listeners.set(key(this||window,type,fn,o), type); return add.call(this, type, fn, o); };
  EventTarget.prototype.removeEventListener = function(type, fn, o){ if(fn) P.listeners.delete(key(this||window,type,fn,o)); return rem.call(this, type, fn, o); };
  const RO = window.ResizeObserver;
  window.ResizeObserver = class extends RO { constructor(cb){ super(cb); P.observers++; } disconnect(){ P.observers--; super.disconnect(); } };
  // Capture the React root so a test can unmount it without a hook in the prototype.
  let dom; Object.defineProperty(window, 'ReactDOM', {configurable:true, get(){ return dom; }, set(v){ dom = v;
    const make = ()=>{ if(!v.createRoot || v.createRoot.__w) return; const c = v.createRoot; v.createRoot = function(...a){ const r = c.apply(v, a); P.roots.push(r); return r; }; v.createRoot.__w = true; };
    queueMicrotask(make); make(); }});
  document.addEventListener('DOMContentLoaded', ()=>{}, {once:true});
  P.snap = ()=>({listeners:P.listeners.size, observers:P.observers, pendingTimeouts:P.timeouts.size, pendingIntervals:P.intervals.size, pendingFrames:P.frames.size,
    previews:document.querySelectorAll('.si-mirror,.ghost').length, made:Object.assign({}, P.made), ran:Object.assign({}, P.ran)});
}

export class Check {
  constructor(){ this.items = []; this.facts = {}; this.shots = []; }
  ok(cond, what, seen){ this.items.push({ok:!!cond, what, seen:seen===undefined?undefined:seen}); return !!cond; }
  eq(a, b, what){ return this.ok(JSON.stringify(a)===JSON.stringify(b), what, {seen:a, wanted:b}); }
  fact(k, v){ this.facts[k] = v; }
}

export function tools(page, opts){
  const t = {
    page,
    drawer: async()=>{ if(!await page.locator('.scen').count()) await page.locator('.scenbar button', {hasText:'Scenarios'}).click(); },
    closeDrawer: async()=>{ if(await page.locator('.scen').count()) await page.locator('.scen header button').click(); },
    scen: async(label)=>{ await t.drawer(); await page.locator('.scen button').filter({hasText:label}).first().click(); },
    toggle: async(label)=>{ await t.drawer(); await page.locator('.scen label').filter({hasText:label}).locator('input').click(); },
    edge: async(value)=>{ await t.drawer(); const d = page.locator('.scen details'); if(!await d.evaluate(x=>x.open)) await d.locator('summary').click(); await d.getByLabel('Assistant edge case').selectOption(value); },
    // Drives one named fixture event at one named task, through the prototype's own developer tools.
    ev: async(task, label)=>{ await t.drawer(); const d = page.locator('.scen details'); if(!await d.evaluate(x=>x.open)) await d.locator('summary').click();
      if(task!=null){ const sel = d.getByLabel('Target task'); const vals = await sel.locator('option').evaluateAll(os=>os.map(o=>[o.value,o.textContent])); const m = vals.filter(v=>typeof task==='number' ? false : v[1].includes(task)); const pick = typeof task==='number' ? vals[task] : m[m.length-1]; await sel.selectOption(pick[0]); }
      await d.locator('button').filter({hasText:label}).first().click(); },
    log: async()=>{ await t.drawer(); const d = page.locator('.scen details'); if(!await d.evaluate(x=>x.open)) await d.locator('summary').click(); return d.locator('.plog div').allTextContents(); },
    panel: page.locator('.si-panel'),
    isOpen: async()=>await page.locator('.si-panel').count()>0,
    btn: name=>page.locator('.si-panel').getByRole('button', {name}),
    openIsland: async()=>{ if(await t.isOpen()) return; const ext = await page.locator('.mac').getAttribute('data-display')!=='notch';
      if(ext) await page.locator('[data-k="status"],.statusitem').last().click(); else { const n = await t.notch(); await page.mouse.click(n.x, n.y); } await t.panel.waitFor(); },
    home: async()=>{ for(let i=0;i<4 && await page.locator('.si-back').count(); i++) await page.locator('.si-back').click(); },
    nav: async(re)=>{ await t.openIsland(); await t.home(); await page.locator('.si-nav button').filter({hasText:re}).first().click(); },
    more: async(label)=>{ await t.nav(/More/); await page.locator('.si-panel .si-li').filter({hasText:label}).first().click(); },
    shelfCount: async()=>{ await t.nav(/Shelf/); return page.locator('.si-file').count(); },
    windows: ()=>page.locator('.win').evaluateAll(ws=>ws.map(w=>w.getAttribute('aria-label'))),
    activeWin: ()=>page.locator('.win').evaluateAll(ws=>ws.map(w=>w.getAttribute('aria-label')).filter(x=>/keyboard focus/.test(x)).map(x=>x.split(' window')[0])),
    deskFile: i=>page.locator('.deskfile').nth(i||0),
    center: async loc=>{ const b = await loc.boundingBox(); return {x:b.x+b.width/2, y:b.y+b.height/2}; },
    notch: async()=>{ const b = await page.locator('.mac').boundingBox(); return {x:b.x+b.width/2, y:b.y+14}; },
    dropPoint: async()=>{ const z = page.locator('[data-zone="shelf"]'); await z.waitFor(); return t.center(z); },
    startDrag: async(i)=>{ const a = await t.center(t.deskFile(i)), n = await t.notch(); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x-20, a.y+4, {steps:3}); await page.mouse.move(n.x, n.y+30, {steps:6}); const z = await t.dropPoint(); await page.mouse.move(z.x, z.y, {steps:3}); return z; },
    // Every string the product surface exposes, visible or not: text, names, tooltips, live regions.
    exposed: ()=>page.evaluate(()=>{ const out = []; const roots = [...document.querySelectorAll('.si,.si-pop,.menubar,.ghost,.alert,.sr,.sheetwin,.win:not([aria-label^="Quarterly report"])')];
      roots.forEach(r=>{ out.push(r.textContent); [r, ...r.querySelectorAll('*')].forEach(e=>['aria-label','title','alt','placeholder','aria-description','aria-valuetext'].forEach(a=>{ const v = e.getAttribute && e.getAttribute(a); if(v) out.push(v); })); });
      return out.join('\n'); }),
    snap: ()=>page.evaluate(()=>window.__probe.snap()),
    focus: ()=>page.evaluate(()=>{ const a = document.activeElement; return a ? {tag:a.tagName, cls:a.className&&a.className.toString(), name:a.getAttribute('aria-label')||a.textContent.trim().slice(0,60), inPanel:!!a.closest('.si-panel'), id:a.id||a.dataset.row||null} : null; }),
    // Presses a Scenarios control without moving keyboard focus or the pointer, as an outside event would.
    quiet: async(label, exact)=>{ const b = page.locator('.scen button', {hasText:exact?new RegExp('^'+label+'$'):label}).first(); await b.evaluate(e=>e.click()); await t.paint(); },
    quietToggle: async(label)=>{ await page.locator('.scen label').filter({hasText:label}).locator('input').evaluate(e=>e.click()); await t.paint(); },
    aim: async(task)=>{ await t.drawer(); const d = page.locator('.scen details'); if(!await d.evaluate(x=>x.open)) await d.locator('summary').click(); const sel = d.getByLabel('Target task');
      const v = await sel.locator('option').evaluateAll((os, n)=>os.filter(o=>o.textContent.includes(n)).map(o=>o.value), task); await sel.selectOption(v[v.length-1]); },
    paint: ()=>page.waitForTimeout(40),
    mode: ()=>page.locator('.si').getAttribute('data-mode'),
    compact: async()=>{ const l = page.locator('[data-k="home"]'); return await l.count() ? l.getAttribute('aria-label') : null; },
    selected: ()=>page.locator('.si-panel [role=row][aria-selected=true]').evaluateAll(r=>r.map(x=>x.dataset.row)),
    opened: async()=>(await t.log()).filter(l=>/Opened /.test(l)).length,
    run: ms=>page.clock.runFor(ms).then(()=>page.waitForTimeout(30)),
    shot: async(name, c)=>{ const f = path.join(opts.out, name+'.png'); await page.screenshot({path:f}); if(c) c.shots.push(f); return f; },
  };
  return t;
}

export async function run(cases, opts){
  const {chromium} = loadPlaywright();
  const browser = await chromium.launch();
  const url = pathToFileURL(path.resolve(opts.app, 'index.html')).href;
  const results = []; const queue = cases.slice();
  const worker = async()=>{ for(let k; (k = queue.shift());){
    const c = new Check(), t0 = Date.now(); const errors = [], remote = [];
    const ctx = await browser.newContext({viewport:k.viewport||{width:1280,height:800}, offline:true, reducedMotion:k.reducedMotion||'no-preference', deviceScaleFactor:k.scale||1});
    const page = await ctx.newPage(); page.setDefaultTimeout(4000);
    // Read the page only after the browser has painted the result of a key press or a pointer action.
    const painted = ()=>k.clock ? page.waitForTimeout(30) : page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))).catch(()=>{});
    for(const [o, names] of [[page.keyboard,['press']],[page.mouse,['click','up']]]) for(const n of names){ const f = o[n].bind(o); o[n] = async(...a)=>{ const r = await f(...a); await painted(); return r; }; }
    page.on('console', m=>{ if(m.type()==='error') errors.push(m.text()); }); page.on('pageerror', e=>errors.push(String(e)));
    page.on('request', r=>{ if(!/^(file|data|blob):/.test(r.url())) remote.push(r.url()); });
    if(k.clock) await page.clock.install({time:new Date('2026-12-17T10:00:00Z')});
    await page.addInitScript(probe);
    try { await page.goto(url); await page.locator('.mac').waitFor(); const t = tools(page, opts); await k.fn(t, c, page, {errors, remote}); }
    catch(e){ c.ok(false, 'The sequence ran to the end', String(e.message||e).split('\n').slice(0,4).join(' | ')); try{ await page.screenshot({path:path.join(opts.out, 'fail-'+k.id.replace(/\W/g,'_')+'.png')}); }catch(_){} }
    if(!k.allowErrors) c.ok(errors.length===0, 'No console error', errors.slice(0,3));
    results.push({id:k.id, title:k.title, viewport:k.viewport||{width:1280,height:800}, clock:k.clock?'controlled':'real', pass:c.items.length>0 && c.items.every(i=>i.ok), ms:Date.now()-t0, checks:c.items, facts:c.facts, shots:c.shots});
    await ctx.close(); } };
  await Promise.all(Array.from({length:opts.jobs}, worker));
  const version = browser.version(); await browser.close();
  return {browser:'Chromium '+version, url, results};
}
export {here, fs, path};
