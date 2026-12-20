// Files, privacy and lifecycle: SH-01 to SH-05.
const names = page=>page.locator('.si-file .si-t').allInnerTexts();
const shared = async t=>(await t.log()).filter(l=>/AirDrop/.test(l)).length;
const stage = async(t, page, ids)=>{ await t.nav(/Shelf/); await page.locator('#si-pick').click(); for(const n of ids) await t.panel.getByRole('checkbox', {name:n}).check(); await t.btn(/^Add/).click(); };
const PNG = 'Screenshot 10.21.png', XLS = 'Q4 Budget v3.xlsx', PDF = 'Contract draft.pdf';

export default [
{id:'SH-01', title:'Two files in one drag, a duplicate, and the keyboard path', async fn(t, c, page){
  await t.deskFile(0).click(); await t.deskFile(1).click({modifiers:['Shift']});
  await t.startDrag(0); c.ok(/Keep 2 files in Shelf/.test(await page.locator('[data-zone]').innerText()) && /2 files/.test(await page.locator('.ghost').innerText()), 'One drag carries both files');
  await t.shot('SH-01-drag', c); await page.mouse.up(); c.eq(await t.shelfCount(), 2, 'Shelf holds two references');
  const rows = await page.locator('.si-file').evaluateAll(r=>r.map(e=>[e.querySelector('.si-t').textContent, e.querySelector('.ficon em')?.textContent, e.querySelector('.si-s').textContent]));
  c.eq(rows, [[PNG,'PNG','PNG · 1.2 MB'],[XLS,'XLSX','XLSX · 284 KB']], 'Each thumbnail, name and type match'); c.ok(/2 of 4/.test(await page.locator('.si-hs').innerText()), 'The count reads two');
  await page.keyboard.press('Escape'); await t.startDrag(0); await page.mouse.up(); c.ok(/Already on Shelf/.test(await page.locator('.si').innerText()), 'The duplicate gets feedback'); c.eq(await t.shelfCount(), 2, 'The duplicate adds nothing');
  await page.locator('.scenbar button', {hasText:'Reset'}).click(); await t.nav(/Shelf/); await page.locator('#si-pick').focus(); await page.keyboard.press('Enter');
  await page.keyboard.press('Space'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space'); await t.btn(/^Add 2/).focus(); await page.keyboard.press('Enter');
  c.eq(await names(page), [PNG, PDF], 'The keyboard picker adds the chosen two'); await page.keyboard.press('Escape');
  await t.deskFile(1).focus(); await page.keyboard.press('Enter'); c.eq(await t.shelfCount(), 3, 'Return on a desktop file keeps it in Shelf'); c.eq(await shared(t), 0, 'No share occurred');
}},
{id:'SH-02', title:'Outside drop, insert, attach, remove and undo', async fn(t, c, page){
  const z = await t.startDrag(0); await page.mouse.move(z.x-250, z.y+330, {steps:5}); await page.mouse.up(); c.eq([await t.shelfCount(), await page.locator('.ghost').count()], [0,0], 'An outside drop changes nothing');
  await stage(t, page, [PNG, XLS, PDF]); await page.locator('.si-file input:checked').first().waitFor(); for(const i of [1,2]) await page.locator('.si-file input').nth(i).uncheck();
  const th = await t.center(page.locator('.si-thumb').first()); await page.mouse.move(th.x, th.y); await page.mouse.down(); await page.mouse.move(th.x+20, th.y+30, {steps:4}); const w = await t.center(page.locator('[data-dropwin=Pages]')); await page.mouse.move(w.x, w.y+60, {steps:6}); await page.mouse.up();
  c.eq(await page.locator('[data-app=Pages] .inserted').count(), 1, 'Dragging inserts one item into the document'); c.eq(await t.activeWin(), [(await t.activeWin())[0]], 'One window has focus');
  await t.nav(/Shelf/); await page.locator('.si-file input').nth(1).check(); await t.btn('Attach to Mail').click(); c.eq([await page.locator('.attc').count(), (await page.locator('.attc').innerText()).includes(XLS)], [1, true], 'The button attaches one item to the draft');
  await t.nav(/Shelf/); await page.locator('.si-file input').nth(2).check(); await t.btn('Insert in document').focus(); await page.keyboard.press('Enter'); c.eq(await page.locator('[data-app=Pages] .inserted').count(), 2, 'The keyboard action inserts one more');
  await t.nav(/Shelf/); c.eq(await names(page), [PNG, XLS, PDF], 'Shelf keeps all references'); const desk = await page.locator('.deskfile').count();
  await page.locator('.si-file input').nth(1).check(); await t.btn('Remove').last().click(); c.eq([await names(page), await page.locator('.deskfile').count()], [[PNG, PDF], desk], 'Remove takes only the reference');
  await t.btn('Undo').click(); c.eq(await names(page), [PNG, XLS, PDF], 'Undo restores the position'); await page.locator('.si-file input').nth(0).check(); await t.btn('Remove').last().click(); await t.scen('Revoke file access');
  const gone = await names(page); await t.btn('Undo').click(); c.ok((await page.locator('.si-file.bad').count())===1 && gone.length===2, 'Undo shows the current availability', await page.locator('.si-file').allInnerTexts()); c.eq(await shared(t), 0, 'Nothing was shared');
}},
{id:'SH-03', title:'Recipient, cancel, one send, and a mixed selection', async fn(t, c, page){
  await stage(t, page, [PNG, XLS]); await t.btn('Share…').click(); await t.panel.getByRole('radio', {name:/Linh/}).click(); await t.btn('Cancel').click(); c.eq(await shared(t), 0, 'Cancel sends nothing');
  await t.btn('Share…').click(); c.eq([await t.panel.getByRole('radio', {checked:true}).count(), await t.btn('Send').isDisabled()], [0, true], 'The recipient starts empty'); await t.panel.getByRole('radio', {name:/Studio/}).click();
  await t.shot('SH-03-choose', c); await t.btn('Send').evaluate(e=>{ const k = Object.keys(e).find(x=>x.startsWith('__reactProps')), f = e[k].onClick; f({}); f({}); e.click(); }); await t.paint();
  c.ok(/Sent 2 files to Studio iPad/.test(await t.panel.innerText()), 'The result names the files and the recipient'); c.eq(await shared(t), 1, 'Three activations produce one simulated send');
  await t.btn('Done').click(); await t.scen('Shelf file goes missing'); for(const b of await page.locator('.si-file input').all()) await b.check();
  c.ok(/1 of 2 selected files is unavailable: Screenshot 10\.21\.png/.test(await t.panel.innerText()), 'The panel names the unavailable file before any action', await t.panel.innerText());
  c.eq(await Promise.all(['Insert in document','Attach to Mail','Share…'].map(n=>t.btn(n).isDisabled())), [true,true,true], 'The affected actions are blocked'); await t.shot('SH-03-mixed', c);
  await t.btn('Deselect').click(); c.ok(await t.btn('Share…').isEnabled(), 'Deselect leaves an explicit valid selection'); c.eq(await shared(t), 1, 'No smaller set was sent silently');
}},
{id:'SH-04', title:'Private mode hides everything already on screen', async fn(t, c, page){
  const SECRET = /Team catch-up|Prepare quarterly|Q4 report|Fix authentication|billing-api|Screenshot 10|Q4 Budget|Linh|Minh|Studio iPad/g;
  const flip = async(what, expect)=>{ await t.drawer(); const before = await t.exposed(), wins = await t.windows(), log = (await t.log()).length; c.ok(expect.test(before), what+': the name shows before', (before.match(SECRET)||[]).slice(0,3));
    await t.quietToggle('Private mode'); const hid = await t.exposed(); c.eq([...new Set(hid.match(SECRET)||[])], [], what+': text, tooltips, names and live regions hide it');
    await t.quietToggle('Private mode'); c.ok(expect.test(await t.exposed()), what+': the name returns'); c.eq([await t.windows(), (await t.log()).length], [wins, log], what+': nothing was replayed'); };
  await t.scen('Busy day'); await t.openIsland(); await flip('Meeting on Home', /Team catch-up/);
  await t.nav(/Shelf/); await flip('File preview', /Screenshot 10/); await page.locator('.si-file input').first().check(); await t.btn('Share…').click(); await flip('Share sheet', /Linh/); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await t.nav(/Assistants/); await page.locator('.info').first().click(); await flip('Assistant details', /Q4 report/); await t.scen('Window closes (stale)'); await t.btn('How to find it').first().click(); await flip('Instructions', /Prepare quarterly/);
  await page.keyboard.press('Escape'); await t.startDrag(0); await flip('Drag ghost', /Screenshot 10/); await t.quietToggle('Private mode'); await page.mouse.up(); c.eq([...new Set((await t.exposed()).match(SECRET)||[])], [], 'The drop message is private too');
}},
{id:'SH-05', title:'Denied access and late permission replies', async fn(t, c, page){
  const answer = n=>page.locator('.alert').getByRole('button', {name:n, exact:typeof n==='string'}).click();
  await t.scen('Forget permissions'); await t.home(); await t.btn('Show meetings').click(); await answer(/Don.t Allow/);
  c.ok(/Calendar access is off/.test(await t.panel.innerText()) && await t.btn('Pause').count()===1, 'A denied calendar explains itself and music still works');
  await t.toggle('Delay permission replies'); await t.more('Camera check'); await t.btn('Turn on camera').click(); await answer('Allow'); c.ok(/Waiting for macOS/.test(await t.panel.innerText()), 'The reply is delayed');
  await page.locator('.si-back').click(); await page.waitForTimeout(1800); c.eq([await page.locator('.si-mirror').count(), await page.locator('.camdot').count(), await page.locator('.si-panel').getAttribute('aria-label')], [0,0,'SwarmIsland, More'], 'A late grant starts nothing and changes no view');
  await t.more('Camera check'); await t.btn('Turn on camera').click(); await answer('Allow'); await t.scen('No notch'); await page.waitForTimeout(1800); c.eq([await t.isOpen(), await page.locator('.si-mirror').count(), await page.locator('.camdot').count()], [false,0,0], 'A display change ends the pending request');
  await page.evaluate(()=>window.__probe.cancelled.forEach(x=>x.fn())); await t.paint(); c.eq([await t.isOpen(), await page.locator('.camdot').count()], [false,0], 'Cancelled callbacks fired by hand do nothing');
  await stage(t, page, [PNG]); await t.btn('Share…').click(); await t.panel.getByRole('radio', {name:/Linh/}).click(); const queued = await t.btn('Send').evaluateHandle(e=>e[Object.keys(e).find(x=>x.startsWith('__reactProps'))].onClick);
  await t.scen(/^Notch$/); await queued.evaluate(f=>f({})); await t.paint(); c.eq([await t.isOpen(), await shared(t)], [false,0], 'A pending send does not survive the display change');
}},
];
