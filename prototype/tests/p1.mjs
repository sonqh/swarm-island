// The six V3 defects. The same sequences run against V3 and V4, so they use only labels both versions share.
const AI = /Assistants|needs you|working/;
const SECRET = /Q4 report|Prepare quarterly report/i;

async function shareFile(t){ // leaves the recipient chosen and Send untouched
  await t.nav(/Shelf/);
  if(!await t.page.locator('.si-file').count()) await t.btn('Add sample file').click();
  const share = t.btn('Share…').first();
  if(await share.isDisabled()) await t.page.locator('.si-file input[type=checkbox]').first().click();
  await share.click();
  await t.panel.getByRole('radio', {name:/Linh/}).click();
}
async function cameraOn(t){
  await t.more('Camera check'); await t.btn('Turn on camera').click();
  await t.page.locator('.alert').getByRole('button', {name:'Allow', exact:true}).click();
  await t.page.locator('.si-mirror').waitFor();
}
const camera = async t=>({preview:await t.page.locator('.si-mirror').count(), indicator:await t.page.locator('.camdot').count()});
const transient = t=>t.page.evaluate(()=>({ghost:document.querySelectorAll('.ghost').length, zone:document.querySelectorAll('[data-zone]').length}));

export default [
{id:'P1-01', title:'Private mode hides a notice that is already on screen', async fn(t, c, page){
  await t.scen('With assistants'); await t.nav(AI); await t.scen('Window closes (stale)');
  await t.btn('How to find it').first().click();
  const steps = await page.locator('.notice ol li').allTextContents();
  c.ok(steps.length>=3 && SECRET.test(steps.join(' ')), 'Instructions are visible and name the task before the change', steps);
  const before = await t.activeWin(), wins = await t.windows();
  await t.toggle('Private mode');
  const text = await t.exposed(); const after = await page.locator('.notice ol li').allTextContents();
  c.ok(!SECRET.test(text), 'No visible text, accessible name, tooltip or live region keeps the task or workspace name', (text.match(new RegExp(SECRET,'gi'))||[]));
  c.ok(after.length===steps.length, 'Generic instructions stay', after);
  c.eq(await t.windows(), wins, 'No window opened'); c.eq(await t.activeWin(), before, 'Application focus unchanged');
  await t.shot('P1-01', c);
}},
...[['a','Display without a notch'],['b','Everyday']].flatMap(([v, start])=>[['lock','Lock screen'],['display','display change']].map(([how])=>({
  id:'P1-02'+v+'-'+how, title:'A pending share never survives '+(how==='lock'?'lock and unlock':'a display change')+' ('+start+')', async fn(t, c, page){
  await t.scen(start); await shareFile(t);
  if(how==='lock'){ await t.toggle('Lock screen'); c.eq(await page.locator('.si-panel').count(), 0, 'Nothing is open while locked'); await page.locator('.lock button').click(); }
  else await t.scen(v==='a'?/^Notch$/:'No notch');
  c.eq(await page.locator('.si-panel').count(), 0, 'The panel stays closed afterwards');
  await t.openIsland();
  c.ok(await page.locator('.si-nav').count()===1, 'The next opening starts on Home');
  c.eq(await page.getByRole('radio').count(), 0, 'No recipient list is restored');
  await t.nav(/Shelf/);
  c.eq(await page.getByRole('radio').count(), 0, 'Shelf shows the list, not the old confirmation');
  c.eq(await page.locator('.si-file').count(), 1, 'The Shelf reference survives');
  c.eq(await page.locator('.si-file input:checked').count(), 0, 'No file is still selected');
}}))),
...[['missing','Shelf file goes missing'],['denied','Revoke file access']].map(([k, trigger])=>({
  id:'P1-03-'+k, title:'Send refuses a file that became '+(k==='missing'?'missing':'inaccessible'), async fn(t, c, page){
  await shareFile(t);
  const send = t.btn('Send');
  c.ok(await send.isEnabled(), 'Send is available while the file is valid');
  // Keep the handler from the last valid frame. It stands in for an activation that was already queued.
  await send.evaluate(el=>{ const key = Object.keys(el).find(x=>x.startsWith('__reactProps')); window.__queued = el[key].onClick; });
  await t.scen(trigger);
  c.ok(await t.btn('Send').count()===0 || await t.btn('Send').isDisabled(), 'Send is unavailable');
  if(await t.btn('Send').count()) await t.btn('Send').click({force:true, timeout:800}).catch(()=>{});
  await page.evaluate(()=>window.__queued({stopPropagation(){}, preventDefault(){}})); await page.waitForTimeout(60);
  const text = await t.panel.innerText();
  c.ok(!/\bSent\b/.test(text), 'No Sent message', text.slice(0,160));
  c.ok(/File unavailable/.test(text), 'The panel says File unavailable', text.slice(0,200));
  c.ok(await t.btn(/Remove/).count()>0, 'A recovery action is offered');
  c.ok(!(await t.log()).some(l=>/AirDrop to|Shared/.test(l)), 'No success event is logged');
  await t.shot('P1-03-'+k, c);
}})),
...[['back','Back twice'],['escape','Escape'],['outside','an outside click'],['lock','lock'],['display','a display change'],['reset','Reset']].map(([how, name])=>({
  id:'P1-04-'+how, title:'The camera stops after '+name, async fn(t, c, page){
  await cameraOn(t); c.eq(await camera(t), {preview:1, indicator:1}, 'Preview and indicator are on');
  if(how==='back'){ await page.locator('.si-back').click(); await page.locator('.si-back').click(); }
  if(how==='escape') await page.keyboard.press('Escape');
  if(how==='outside'){ const b = await page.locator('.mac').boundingBox(); await page.mouse.click(b.x+30, b.y+b.height-30); }
  if(how==='lock'){ await t.toggle('Lock screen'); await page.locator('.lock button').click(); }
  if(how==='display') await t.scen('No notch');
  if(how==='reset') await page.locator('.scenbar button', {hasText:'Reset'}).click();
  c.eq(await camera(t), {preview:0, indicator:0}, 'Preview and indicator are off');
}})),
{id:'P1-04-denied', title:'Denying the camera never shows a preview', async fn(t, c, page){
  await t.more('Camera check'); await t.btn('Turn on camera').click(); await page.locator('.alert').getByRole('button', {name:/Don.t Allow/}).click();
  c.eq(await camera(t), {preview:0, indicator:0}, 'Nothing starts'); c.ok(/off/i.test(await t.panel.innerText()), 'The panel explains the denial');
}},
{id:'P1-04-meeting', title:'An active meeting keeps its own indicator', async fn(t, c, page){
  await t.openIsland(); await t.btn('Join').click(); await cameraOn(t);
  await page.locator('.si-back').click(); await page.locator('.si-back').click();
  c.eq(await camera(t), {preview:0, indicator:1}, 'The preview stops and the meeting indicator stays');
  await page.keyboard.press('Escape'); await page.getByRole('button', {name:'Leave'}).click();
  c.eq(await camera(t), {preview:0, indicator:0}, 'Leaving the meeting clears the indicator');
}},
...[['escape','Escape'],['cancel','pointer cancellation'],['blur','window blur'],['lock','lock'],['reset','Reset']].map(([how, name])=>({
  id:'P1-05-'+how, title:'A drag cancelled by '+name+' stays cancelled', async fn(t, c, page){
  await t.drawer(); const z = await t.startDrag(0);
  c.eq(await transient(t), {ghost:1, zone:1}, 'The drag is in progress');
  if(how==='escape') await page.keyboard.press('Escape');
  if(how==='cancel') await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel', {bubbles:true})));
  if(how==='blur') await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  if(how==='lock') await page.locator('.scen label').filter({hasText:'Lock screen'}).locator('input').evaluate(e=>e.click());
  if(how==='reset') await page.locator('.scenbar button', {hasText:'Reset'}).evaluate(e=>e.click());
  c.eq(await transient(t), {ghost:0, zone:0}, 'Ghost and drop zone disappear at once');
  await page.mouse.move(z.x-200, z.y+200, {steps:5});
  c.eq(await transient(t), {ghost:0, zone:0}, 'Leaving does not revive them');
  await page.mouse.move(z.x, z.y, {steps:5}); await page.waitForTimeout(40);
  c.eq(await transient(t), {ghost:0, zone:0}, 'Re-entering does not revive them');
  await page.mouse.up(); if(how==='lock') await page.locator('.lock button').click();
  c.eq(await t.shelfCount(), 0, 'Nothing was staged');
  await page.keyboard.press('Escape');
  await t.startDrag(0); await page.mouse.up();
  c.eq(await t.shelfCount(), 1, 'A new drag works once');
}})),
...[['notch',null],['menubar','No notch']].map(([k, display])=>({
  id:'P1-06-'+k, title:'Shortcut then Return opens the oldest verified wait ('+k+')', async fn(t, c, page){
  await t.scen('Busy day'); if(display) await t.scen(display);
  c.ok(!await t.isOpen(), 'The island starts closed');
  await page.keyboard.press('Alt+Space');
  const sel = await page.locator('.si-panel [aria-selected=true]').allInnerTexts();
  c.ok(sel.length===1 && /Prepare quarterly report/.test(sel[0]), 'Assistants opens with the oldest request visibly selected', sel);
  if(sel.length) await t.shot('P1-06-'+k, c);
  await page.keyboard.press('Enter'); await page.waitForTimeout(60);
  const w = await t.windows();
  c.eq(w.filter(x=>x.startsWith('Claude window')).length, 1, 'One Claude window opened'); c.eq(await t.activeWin(), ['Claude'], 'Claude has keyboard focus');
  const opened = (await t.log()).filter(l=>/Opened conversation/.test(l)).length; c.eq(opened, 1, 'Exactly one navigation');
  c.eq(await page.locator('.win .ask').count(), 1, 'The request is still unanswered in Claude');
}})),
...[['ambiguous','Ambiguous destination'],['gone','Destination closed']].map(([k, label])=>({
  id:'P1-06-'+k, title:'Shortcut then Return refuses a binding that became '+k, v4:true, async fn(t, c, page){
  await t.scen('Busy day'); await page.keyboard.press('Alt+Space'); await t.ev('Prepare quarterly report', label);
  const focus = await t.activeWin(), wins = await t.windows();
  await page.locator('.si-panel [aria-selected=true]').focus(); await page.keyboard.press('Enter');
  c.eq(await t.windows(), wins, 'No window opened'); c.eq(await t.activeWin(), focus, 'Application focus unchanged');
  c.ok(await page.locator('.notice ol li').count()>=3, 'Safe instructions appear'); c.ok(!(await t.log()).some(l=>/answered|Opened/.test(l)), 'Nothing was answered or opened');
}})),
];
