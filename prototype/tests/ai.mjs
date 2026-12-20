// Assistants and navigation: AI-01 to AI-06.
const REP = 'Prepare quarterly report', AUTH = 'Fix authentication issue';
const sum = page=>page.locator('.si-panel .si-hs').first().innerText();
const row = (page, name)=>page.locator('.si-panel [role=row][data-row]').filter({hasText:name}).first();
const requests = async(page, name)=>{ const b = row(page, name).locator('.info'); if(await b.getAttribute('aria-expanded')!=='true') await b.click(); return page.locator('.det .reqline').count(); };
const act = page=>page.evaluate(()=>{ const a = document.activeElement; return a && (a.dataset.row || (a.closest('[data-row]')||{dataset:{}}).dataset.row || a.className); });

export default [
{id:'AI-01', title:'Sessions count once and requests stay separate', async fn(t, c, page){
  await t.scen('With assistants'); await t.nav(/Assistants/); c.ok(/^1 needs you/.test(await sum(page)), 'One session waits');
  await t.ev(REP, 'Request permission'); c.ok(/^1 needs you/.test(await sum(page)), 'A second request in the same session keeps the count', await sum(page)); c.eq(await requests(page, REP), 2, 'Details show two independent requests'); await t.shot('AI-01-details', c);
  await t.ev(REP, 'Duplicate reminder'); c.eq([await page.locator('.det .reqline').count(), /^1 needs you/.test(await sum(page))], [2,true], 'A repeated reminder changes nothing');
  await t.ev(AUTH, 'Request input'); c.ok(/^2 need you/.test(await sum(page)), 'Another waiting session makes two', await sum(page));
  await t.ev(REP, 'Answer in original app'); c.eq([await page.locator('.det .reqline').count(), /^2 need you/.test(await sum(page))], [1,true], 'One open request keeps the first session waiting');
  await t.ev(REP, 'Answer in original app'); c.ok(/^1 needs you/.test(await sum(page)), 'The last answer clears it', await sum(page));
}},
{id:'AI-02', title:'Action names match the route and a hint stays a hint', async fn(t, c, page){
  const label = n=>row(page, n).locator('.act').innerText();
  await t.edge('q4'); await t.ev('Research travel', 'Request input'); await t.nav(/Assistants/); c.eq([await label(REP), await label('Research travel')], ['Open conversation','Open Claude'], 'Verified and app-only links have different names');
  await row(page,'Research travel').locator('.act').click(); c.ok(/Find .*in its sidebar/.test(await page.locator('.si').innerText()) && (await t.activeWin())[0]==='Claude', 'App-only opens the app and says what is left to do');
  await t.edge('q2'); await t.ev(REP, 'Possible wait (no ID)'); await t.nav(/Assistants/); const sect = ()=>row(page, REP).evaluate(e=>e.closest('section').querySelector('h3').textContent);
  c.eq([await sect(), await label(REP), /needs you/.test(await sum(page))], ['May need you','Open conversation',false], 'A hint sits apart and is not counted'); await row(page, REP).locator('.act').click(); c.eq(await t.opened(), 1, 'Its verified conversation opens'); await t.nav(/Assistants/); c.eq(await sect(), 'May need you', 'Opening it leaves the hint unconfirmed');
  await t.edge('q5'); await t.nav(/Assistants/); let wins = await t.windows(), f = await t.activeWin(); await row(page,'Plan database migration').locator('.act').click(); c.eq([await t.windows(), await t.activeWin()], [wins, f], 'An unknown destination opens nothing'); c.ok(await page.locator('.notice li').count()===3, 'It explains how to find the task');
  await t.edge('q12'); await t.nav(/Assistants/); c.eq([await label('Run integration tests'), await row(page,'Run integration tests').locator('.st').innerText()], ['How to find it','May need you · connection lost'], 'A disconnected provider is shown as such'); wins = await t.windows(); await row(page,'Run integration tests').locator('.act').click(); c.eq(await t.windows(), wins, 'It opens nothing');
  c.ok(!(await t.log()).some(l=>/answered|approved/i.test(l)), 'Nothing was answered');
}},
...[['replaced', AUTH, 'Replace in same pane'],['ambiguous', AUTH, 'Ambiguous destination'],['closed', REP, 'Destination closed']].map(([k, task, label])=>({
  id:'AI-03-'+k, title:'Return refuses a selected target that became '+k, async fn(t, c, page){
  await t.scen('With assistants'); if(task===AUTH) await t.ev(AUTH, 'Request input'); await t.nav(/Assistants/); await t.aim(task); await row(page, task).focus(); c.eq((await t.selected()).length, 1, 'A is selected');
  const wins = await t.windows(), f = await t.activeWin(); await t.quiet(label); await page.keyboard.press('Enter'); await t.paint();
  c.eq([await t.windows(), await t.activeWin(), await t.opened()], [wins, f, 0], 'No window opens and focus stays'); c.ok(await page.locator('.notice').count()===1 && await page.locator('.notice li').count()===3, 'The refusal is explained with safe steps', await page.locator('.notice').allInnerTexts());
  c.eq(await t.selected(), [], 'The selection is cleared'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await t.paint(); c.eq([await t.windows(), await t.opened()], [wins, 0], 'Return opens nothing until a new choice'); await t.shot('AI-03-'+k, c);
}})),
{id:'AI-04', title:'A selection keeps its identity while the list changes', async fn(t, c, page){
  await t.scen('With assistants'); await t.ev(AUTH, 'Request input'); await t.ev(null, 'Start task'); await t.nav(/Assistants/); c.eq(await page.locator('#sec-recent').getAttribute('aria-expanded'), 'false', 'Recent starts collapsed');
  const fresh = await page.locator('.sect.run [data-row] .ttl').first().innerText(); await t.aim(fresh); await row(page, AUTH).focus(); const sel = await t.selected(), y = async()=>Math.round((await row(page, AUTH).boundingBox()).y); await page.waitForTimeout(200); const y0 = await y();
  await t.quiet('Earlier request'); c.eq([await t.selected(), await act(page), await y()], [sel, sel[0], y0], 'An earlier wait does not move the selection'); const keep = await act(page);
  await t.aim(REP); await row(page, AUTH).focus(); await t.quiet('Complete task', true); c.eq([await t.selected(), await act(page), await y()], [sel, keep, y0], 'A completed neighbor does not move it'); c.ok(await t.btn('Sort now').count()===1, 'The paused order is named');
  await t.quiet('Start task', true); c.eq([await t.selected(), await act(page)], [sel, keep], 'A new row does not move it'); await page.keyboard.press('Enter'); await t.paint();
  c.ok(/Opened terminal tab/.test((await t.log()).join('|')) && (await t.opened())===1, 'Return opens the chosen task once', (await t.log()).slice(0,3));
  await t.nav(/Assistants/); await page.locator('#sec-recent').click(); c.ok(/Prepare quarterly report/.test(await page.locator('.sect.recent').innerText()), 'The completed task is in Recent');
}},
{id:'AI-05', title:'The oldest verified wait is two clicks away and Home works without one', async fn(t, c, page){
  for(const disp of ['notch','menu bar']) for(const meet of [false,true]){ await t.scen('Busy day'); if(disp!=='notch') await t.scen('No notch'); if(meet) await t.scen('+1 min'); const tag = disp+(meet?', meeting near':'');
    const a = page.locator(await page.locator('[data-k="wait"]').count()?'[data-k="wait"]':'[data-k="waitbar"]'); await a.click(); c.eq((await t.selected()).length, 1, tag+': the first click shows the selected task'); await row(page, REP).locator('.act').click(); c.eq([await t.opened(), (await t.activeWin())[0]], [1,'Claude'], tag+': the second click opens it'); }
  await t.scen('Busy day'); await page.keyboard.press('Alt+Space'); await page.keyboard.press('Enter'); await t.paint(); c.eq([await t.opened(), (await t.activeWin())[0]], [1,'Claude'], 'The shortcut and Return open it');
  await t.edge('q2'); await page.keyboard.press('Alt+Space'); c.eq(await page.locator('.si-nav').count(), 1, 'With no wait the shortcut opens Home'); await page.keyboard.press('Alt+Space'); c.eq(await t.isOpen(), false, 'The shortcut closes it');
  await t.scen('Everyday'); await page.keyboard.press('Escape'); await page.keyboard.press('Alt+Space'); c.ok(await page.locator('.si-nav').count()===1 && !/Assistants/.test(await t.panel.innerText()), 'With AI off Home has no Assistants entry');
}},
{id:'AI-06', title:'A long list of similar names keeps focus, selection and position', async fn(t, c, page){
  await t.edge('q13'); await t.nav(/Assistants/); await t.closeDrawer(); await row(page, 'Prepare').focus(); for(let i=0;i<11;i++) await page.keyboard.press('ArrowDown');
  const seen = ()=>page.evaluate(()=>{ const a = document.activeElement, r = a.getBoundingClientRect(), p = document.querySelector('.si-panel'), b = p.getBoundingClientRect(); return {row:a.closest('[data-row]').dataset.row, visible:r.top>=b.top-1 && r.bottom<=b.bottom+1, top:Math.round(p.scrollTop), scrolls:p.scrollHeight>p.clientHeight}; });
  const s0 = await seen(); c.ok(s0.visible && s0.scrolls && s0.top>0, 'The twelfth row is focused and visible past the first screen', s0); const labels = await page.locator('[data-row]').evaluateAll(r=>r.map(x=>x.getAttribute('aria-label').split('. ')[0])); c.eq([labels.length, new Set(labels).size], [16,16], 'Every name is distinct with its project');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await t.paint(); c.eq(await page.locator('.det').count(), 1, 'Details opens'); await page.keyboard.press('Enter'); await t.paint(); await page.keyboard.press('Shift+Tab');
  const s1 = await seen(); c.eq([s1.row, s1.visible, s1.top, await t.selected()], [s0.row, true, s0.top, [s0.row]], 'Returning keeps the selection and scroll position'); await t.shot('AI-06', c);
}},
];
