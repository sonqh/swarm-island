// node prototype/tests/run.mjs [--app DIR] [--suite p1|ux|files|ai|access|perf|next|all] [--only ID] [--out DIR] [--jobs N]
import os from 'node:os';
import {run, here, fs, path} from './harness.mjs';
const arg = (k, d)=>{ const i = process.argv.indexOf('--'+k); return i<0 ? d : process.argv[i+1]; };
const app = path.resolve(arg('app', path.join(here, '..')));
const out = path.resolve(arg('out', path.join(os.tmpdir(), 'swarmisland-v4'))); fs.mkdirSync(out, {recursive:true});
const suite = arg('suite', 'all'), only = arg('only', null), jobs = +arg('jobs', 6);
const names = suite==='all' ? ['p1','ux','files','ai','access','perf','next'] : suite.split(',');
let cases = []; for(const n of names) cases = cases.concat((await import('./'+n+'.mjs')).default);
if(only) cases = cases.filter(c=>only.split(',').some(o=>c.id.startsWith(o)));
if(process.argv.includes('--baseline')) cases = cases.filter(c=>!c.v4);
if(!cases.length){ console.error('No case matched.'); process.exit(2); }
const r = await run(cases, {app, out, jobs});
const order = new Map(cases.map((c,i)=>[c.id,i])); r.results.sort((a,b)=>order.get(a.id)-order.get(b.id));
for(const x of r.results){ console.log((x.pass?'PASS':'FAIL')+'  '+x.id.padEnd(16)+x.title+'  ['+x.viewport.width+'x'+x.viewport.height+', '+x.clock+' clock, '+x.checks.length+' checks, '+x.ms+' ms]');
  x.checks.filter(i=>!i.ok).forEach(i=>console.log('        x '+i.what+(i.seen!==undefined?'  '+JSON.stringify(i.seen).slice(0,420):'')));
  if(Object.keys(x.facts).length && process.argv.includes('--facts')) console.log('        '+JSON.stringify(x.facts)); }
const bad = r.results.filter(x=>!x.pass).length;
console.log('\n'+(r.results.length-bad)+' passed, '+bad+' failed. '+r.browser+'. '+app);
fs.writeFileSync(path.join(out, 'results-'+suite.replace(/,/g,'-')+'.json'), JSON.stringify(r, null, 1));
process.exit(bad?1:0);
