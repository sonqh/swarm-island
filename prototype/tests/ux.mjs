// Everyday use and conflicts: UX-01 to UX-06.
const pos = async page=>{ const m = (await page.locator('.si-music .si-s').innerText()).match(/Paused at (\d+):(\d+)/); return m ? +m[1]*60 + +m[2] : null; };
const click = page=>{ const s = {n:0}; return {s, async on(loc){ s.n++; await loc.click(); }}; };

export default [
{id:'UX-01', title:'Opens offline on a useful Home and Reset restores it', async fn(t, c, page, seen){
  const first = await t.panel.innerText();
  c.ok(await t.isOpen() && /Evening Walk/.test(first) && /Team catch-up/.test(first), 'Home is open with music and a meeting', first.replace(/\n/g,' · '));
  c.ok(!/Assistants|Connect/.test(first), 'Home shows no AI placeholder'); c.eq(await page.locator('.scen').count(), 0, 'Scenarios is closed');
  await t.shot('UX-01', c);
  await t.scen('Busy day'); await t.toggle('Larger text'); await t.closeDrawer(); await t.nav(/Timer/);
  await page.locator('.scenbar button', {hasText:'Reset'}).click();
  c.eq(await t.panel.innerText(), first, 'Reset restores the first Home exactly'); c.eq(await page.locator('.mac').getAttribute('data-large'), 'false', 'Reset clears display options');
  c.eq(seen.remote, [], 'No remote request was attempted');
}},
{id:'UX-02', title:'Music and meeting controls take one click', async fn(t, c, page){
  const art = ()=>page.locator('.si-music svg').first().evaluate(e=>e.outerHTML), name = ()=>page.locator('.si-music .si-t').innerText();
  await t.btn('Pause').click(); const p0 = await pos(page); c.ok(p0>=62 && p0<=66, 'One click pauses and shows the position', p0);
  await page.waitForTimeout(1300); c.eq(await pos(page), p0, 'The paused position does not move');
  await t.btn('Play').click(); await page.waitForTimeout(1100); await t.btn('Pause').click(); const p1 = await pos(page);
  c.ok(p1-p0>=1 && p1-p0<=2, 'Play resumes from the saved position', {p0, p1});
  const a0 = await art(), n0 = await name(); await t.btn('Next track').click(); c.ok(await art()!==a0 && await name()!==n0, 'Artwork and title change together', await name());
  await t.btn('Previous track').click(); c.eq([await name(), await art()===a0], [n0, true], 'Previous returns to the first song and its artwork');
  await t.btn('Join').click(); c.eq([(await t.windows()).filter(x=>x.startsWith('Team catch-up')||x.startsWith('Meeting')).length, await t.isOpen()], [1, false], 'One click joins and the island closes', await t.windows());
  await t.openIsland(); c.ok(await t.btn('Show meeting').count()===1 && await t.btn('Previous track').count()===1, 'Music controls stay during the meeting');
  await t.scen('Everyday'); for(let i=0;i<3;i++) await t.scen('+15 min'); await page.keyboard.press('Escape'); await t.openIsland();
  c.ok(/Lunch with Linh/.test(await t.panel.innerText()) && await t.btn('Join').count()===0, 'An event without a link has no Join');
  await t.btn('View event').click(); c.ok(/no meeting link/.test(await t.panel.innerText()), 'View event explains the missing link');
}},
{id:'UX-03', title:'Timer start, pause, resume, end, undo, completion', clock:true, async fn(t, c, page){
  const big = ()=>page.locator('.si-big').innerText(), ends = ()=>page.locator('.si-big + .si-s').innerText(), k = click(page);
  await k.on(page.locator('#nav-timer')); await k.on(t.btn(/Focus/)); c.eq(k.s.n, 2, 'Focus takes two clicks from Home');
  c.eq([await big(), await ends()], ['25:00','Ends at 10:50'], 'The display starts at the full length');
  await t.run(10000); c.eq(await big(), '24:50', 'Ten seconds later the display matches the deadline');
  await t.btn('Pause').click(); await t.run(65000); c.eq([await big(), await ends()], ['24:50','Paused'], 'Pause holds the remaining time');
  await t.btn('Resume').click(); c.eq([await big(), await ends()], ['24:50','Ends at 10:51'], 'Resume moves the deadline by the pause');
  await t.btn('End timer').click(); c.ok(await t.btn(/Focus/).count()===1 && await t.btn('Pause').count()===0, 'End is separate and returns to the presets');
  await t.btn('Undo').click(); await t.run(5000); c.eq(await big(), '24:45', 'Undo restores the same deadline');
  await t.btn('End timer').click(); await t.btn(/Break/).click(); c.eq(await big(), '5:00', 'Break starts at five minutes'); await t.btn('End timer').click();
  await t.btn(/Custom/).click(); const inp = page.locator('#si-mins'); await inp.fill('0'); c.ok(await t.btn(/^Start/).isDisabled(), 'Zero minutes cannot start');
  await inp.fill('2'); await page.keyboard.press('Enter'); c.eq(await big(), '2:00', 'Custom accepts a typed length');
  await page.clock.fastForward(600000); await page.waitForTimeout(50);
  c.ok(await t.btn('Start break').count()===0 && await t.btn('Dismiss').count()===1, 'A finished custom timer offers Dismiss', await t.panel.innerText());
  await t.run(30000); c.eq((await t.log()).filter(l=>/reached its deadline/.test(l)).length, 1, 'Completion happened once after a ten minute jump');
  await t.btn('Dismiss').click(); await t.btn(/Focus/).click(); await page.clock.fastForward(1600000); await page.waitForTimeout(50);
  await t.btn('Start break').click(); c.eq([await page.locator('.si-h').innerText(), await big()], ['Break','5:00'], 'Start break works from a finished Focus');
  await page.clock.fastForward(400000); await page.waitForTimeout(50); await t.btn('Dismiss').click(); c.ok(await t.btn(/Custom/).count()===1, 'Dismiss clears the finished timer');
}},
{id:'UX-04', title:'Peek waits 180 ms, never takes focus and never flickers', async fn(t, c, page){
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); const n = await t.notch(), x = n.x-110;
  await page.evaluate(()=>{ const el = document.querySelector('.si'); window.__modes = []; window.__in = null; el.addEventListener('pointerenter', ()=>{ window.__in = performance.now(); });
    new MutationObserver(()=>window.__modes.push([el.dataset.mode, Math.round(performance.now()-window.__in)])).observe(el, {attributes:true, attributeFilter:['data-mode']}); });
  for(let i=0;i<5;i++){ await page.mouse.move(x, 300); await page.mouse.move(x, n.y, {steps:2}); await page.waitForTimeout(60); await page.mouse.move(x, 300, {steps:2}); await page.waitForTimeout(220); }
  c.eq(await page.evaluate(()=>window.__modes), [], 'Five brief passes never open Peek');
  const focus = await page.evaluate(()=>document.activeElement.outerHTML.slice(0,60));
  await page.mouse.move(x, n.y); await page.waitForTimeout(420);
  const dwell = await page.evaluate(()=>window.__modes); c.ok(dwell.length===1 && dwell[0][0]==='peek' && dwell[0][1]>=175, 'Dwelling opens Peek once, after 180 ms', dwell); c.fact('dwell', dwell);
  c.eq(await page.evaluate(()=>document.activeElement.outerHTML.slice(0,60)), focus, 'Peek leaves keyboard focus alone'); await t.shot('UX-04-peek', c);
  await page.mouse.move(x, n.y+30, {steps:6}); await page.mouse.move(n.x, n.y+50, {steps:6}); await page.waitForTimeout(250);
  c.eq((await page.evaluate(()=>window.__modes)).length, 1, 'Moving into Peek causes no flicker');
  await page.mouse.click(n.x, n.y+50); await t.panel.waitFor(); c.ok(await page.locator('.si-nav').count()===1, 'A click opens Home');
  await page.mouse.move(60, 500, {steps:6}); await page.waitForTimeout(500); c.ok(await t.isOpen(), 'The clicked panel stays open after the pointer leaves');
  c.eq((await page.evaluate(()=>window.__modes)).map(m=>m[0]), ['peek','open'], 'The whole sequence has two changes');
}},
{id:'UX-05', title:'Events during selection, drag and sharing change nothing under the pointer', async fn(t, c, page){
  await t.scen('Busy day'); await t.nav(/Assistants/); await t.drawer(); const row = page.locator('.si-panel [role=row][data-row]').first(); await row.focus();
  const at = ()=>row.evaluate(e=>{ const a = e.querySelector('.act').getBoundingClientRect(); return [e.dataset.row, e.getAttribute('aria-selected'), Math.round(a.x), Math.round(a.y), document.activeElement===e]; });
  await page.waitForTimeout(200); const a0 = await at();
  const storm = async()=>{ await t.quiet('Meeting in 5 min'); await t.quiet('Unplug charger|Plug in charger'.split('|')[await page.locator('.scen button',{hasText:'Unplug charger'}).count()?0:1]); await t.quiet('Repeat reminder'); };
  await storm(); c.eq(await at(), a0, 'The selected row, its action and focus stay in place'); c.ok(/^1 needs you/m.test(await page.locator('.si-hs').first().innerText()), 'The reminder did not raise the count');
  c.eq(await t.opened(), 0, 'Nothing opened by itself');
  await page.keyboard.press('Escape'); await t.shelfCount(); await page.keyboard.press('Escape');
  await t.startDrag(1); await storm(); c.eq(await page.evaluate(()=>[document.querySelectorAll('.ghost').length, document.querySelectorAll('[data-zone]').length, document.querySelectorAll('.si-peek.hud').length]), [1,1,0], 'The drag keeps its ghost and drop zone');
  await page.mouse.up(); c.eq(await t.shelfCount(), 2, 'The drop stages one file');
  await page.locator('.si-file input[type=checkbox]').first().check(); await t.btn('Share…').click(); await t.panel.getByRole('radio', {name:/Minh/}).click();
  const send = async()=>{ const b = await t.btn('Send').boundingBox(); return [Math.round(b.x), Math.round(b.y), await t.panel.getByRole('radio', {name:/Minh/}).isChecked()]; };
  const s0 = await send(); await storm(); c.eq(await send(), s0, 'The recipient and Send stay in place'); c.ok(!(await t.log()).some(l=>/AirDrop/.test(l)), 'Nothing was sent');
  await t.btn('Cancel').click(); await t.home(); const home = await t.panel.innerText();
  c.ok(/Evening Walk/.test(home) && /Team catch-up/.test(home) && /Until 10:50/.test(home) && /2 files/.test(home) && /1 needs you/.test(home), 'Music, meeting, timer, Shelf and request count survive', home.replace(/\n/g,' · '));
}},
{id:'UX-05-message', title:'A transient message expires and the prior activity returns', async fn(t, c, page){
  await page.keyboard.press('Escape'); const before = await t.compact(); await t.drawer(); await t.quiet('Plug in charger');
  c.eq(await t.mode(), 'hud', 'The charger message appears while the island is calm'); await page.waitForTimeout(3800);
  c.eq([await t.mode(), await t.compact()], ['compact', before], 'It expires in real time and music returns');
  c.eq((await t.snap()).pendingIntervals, 0, 'No interval was needed');
}},
{id:'UX-06', title:'The compact display follows the documented priority', clock:true, async fn(t, c, page){
  await page.keyboard.press('Escape'); c.ok(/Evening Walk/.test(await t.compact()), 'Music at 10:25', await t.compact());
  await t.run(176000); c.ok(/Evening Walk/.test(await t.compact()), 'Still music just before the two minute boundary', await t.compact());
  await t.run(6000); c.ok(/Team catch-up/.test(await t.compact()), 'The meeting appears at two minutes', await t.compact());
  await t.scen('Busy day'); const step = async(re, what)=>{ await page.waitForTimeout(50); c.ok(re.test(await t.compact()||await t.mode()), what, await t.compact()||await t.mode()); };
  await step(/Claude: 1 task needs you/, 'A confirmed wait comes before the timer and music');
  await t.scen('+1 min'); await step(/Team catch-up/, 'The near meeting comes before the wait'); c.ok(await page.locator('[data-k="waitbar"]').count()===1, 'The wait keeps its own menu bar entry');
  await t.scen('Finish timer'); await step(/Focus finished/, 'A finished timer comes first');
  await t.openIsland(); await t.btn('Dismiss').click(); await page.keyboard.press('Escape'); await step(/Team catch-up/, 'Dismissing it returns to the meeting');
  await t.scen('+5 min'); await t.scen('+5 min'); await step(/needs you/, 'The wait returns when the meeting is no longer near');
  await t.nav(/Timer/); await t.btn(/Break/).click(); await page.keyboard.press('Escape'); await t.scen('Answered elsewhere'); await step(/Break until/, 'The timer is next');
  await t.nav(/Timer/); await t.btn('End timer').click(); await page.keyboard.press('Escape'); await step(/Evening Walk/, 'Then music');
  await t.scen('Stop music'); await step(/^idle$/, 'The plain notch returns when nothing remains');
  await t.scen('Busy day'); await t.nav(/More/); await t.panel.locator('.si-selc').selectOption('music'); await page.keyboard.press('Escape'); await step(/Evening Walk.*Also: Claude/, 'A chosen activity names the other pending work');
  await t.scen('+1 min'); await step(/^SwarmIsland\. Evening Walk.*Also: Team catch-up/, 'The choice stays when a meeting comes near'); await t.scen('Stop music'); await step(/Team catch-up/, 'An invalid choice falls back to the automatic order');
}},
];
