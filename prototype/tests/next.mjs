// V5: the question in a message, the Next list on Home and the first line of Peek.
const items = page=>page.locator('.si-next .si-it .t').allInnerTexts();
const away = page=>page.mouse.move(640, 700);

export default [
{id:'NX-01', title:'A message shows the question and the full command', async fn(t, c, page){
  await t.scen('A task asks to run a command'); await t.closeDrawer(); await away(page);
  await page.locator('.si-nt').waitFor(); const text = await page.locator('.si-nt').innerText();
  c.ok(/Run the migration on staging\?/.test(text) && /Codex needs you · billing-api/.test(text), 'The question, the assistant and the project are visible', text);
  c.eq(await page.locator('.si-nt .si-cmd').innerText(), 'npm run db:migrate -- --env staging', 'The command is complete');
  c.eq(await page.locator('.si-nt').getByRole('button', {name:/allow|approve|deny/i}).count(), 0, 'There is no approval control');
}},
{id:'NX-02', title:'Private mode and lock hide the question and the command', async fn(t, c, page){
  await t.scen('A task asks to run a command'); await page.locator('.si-nt').waitFor(); const secret = /migration|db:migrate|billing-api/i;
  await t.toggle('Private mode'); c.ok(!secret.test(await t.exposed()), 'The message keeps neither', (await t.exposed()).match(secret));
  await t.closeDrawer(); await t.openIsland(); c.ok(!secret.test(await t.exposed()), 'Home keeps neither', (await t.exposed()).match(secret));
  await t.toggle('Private mode'); await t.toggle('Lock screen'); c.ok(!secret.test(await t.exposed()), 'The lock screen keeps neither', (await t.exposed()).match(secret));
}},
{id:'NX-03', title:'Home puts the request first and holds the list still', async fn(t, c, page){
  await t.scen('With assistants'); await t.nav(/Shelf/); await t.home();
  await page.waitForTimeout(500); // let the opening settle before measuring
  const first = await items(page), y = async()=>(await page.locator('#si-join').boundingBox()).y, y0 = await y();
  c.eq(first.slice(0,2), ['Which quarter should the chart use?','Team catch-up'], 'The request comes before a meeting that is minutes away');
  await t.ev('Fix authentication issue', 'Request input');
  c.eq(await items(page), first, 'A new request does not change the open list'); c.eq(await y(), y0, 'Join did not move');
  c.ok(/2 need you/.test(await page.locator('#nav-ai').innerText()), 'The Assistants count reports it');
  await t.home(); await page.keyboard.press('Escape'); await t.closeDrawer(); await t.openIsland();
  c.ok((await items(page)).length===3 && /sign-in/.test((await items(page))[1]), 'The next opening includes it, oldest request first', await items(page));
}},
{id:'NX-04', title:'An answered request keeps its place without an action', async fn(t, c, page){
  await t.scen('With assistants'); await t.ev('Prepare quarterly report', 'Answer in original app');
  const row = page.locator('.si-next .si-it').first();
  c.ok(/No longer waiting/.test(await row.innerText()), 'The row says so', await row.innerText()); c.eq(await row.locator('button').count(), 0, 'Its button is gone');
}},
{id:'NX-05', title:'Peek names the request first. The charger never covers it.', async fn(t, c, page){
  await t.scen('Busy day'); await t.closeDrawer(); await away(page); await page.waitForTimeout(300);
  c.eq(await t.mode(), 'compact', 'The timer and the marker stay visible while the charger event is live');
  const n = await t.notch(); await page.mouse.move(n.x, n.y); await page.locator('.si-peek').waitFor(); const lines = await page.locator('.si-peek > div').allInnerTexts();
  c.eq(lines, ['Replace the 3 charts in the shared report?','Claude needs you · Q4 report','Focus until 10:50 · Team catch-up at 10:30'], 'Three lines, no repeated time');
}},
{id:'NX-06', title:'A meeting about to start comes first', async fn(t, c, page){
  await t.scen('Two minutes before a meeting'); await t.ev('Prepare quarterly report', 'Request input'); await page.keyboard.press('Escape'); await t.closeDrawer(); await t.openIsland();
  c.ok((await items(page))[0]==='Team catch-up', 'Join is at the top', await items(page));
}},
{id:'NX-07', title:'A web player shows its source and only the controls it reports', async fn(t, c, page){
  await t.scen('YouTube in a browser'); const line = page.locator('.si-mus');
  c.ok(/Rainy Evening Mix · Quiet Room · YouTube in Edge/.test((await line.innerText()).replace(/\s+/g,' ')), 'The title, channel and browser are visible', await line.innerText());
  c.eq([await t.btn('Previous track').count(), await t.btn('Pause').count(), await t.btn('Next track').count()], [0,1,1], 'Previous is absent');
  await t.toggle('Private mode'); c.ok(!/Rainy|Quiet Room/.test(await t.exposed()), 'Private mode hides the page title in the open island');
  await page.keyboard.press('Escape'); await t.closeDrawer(); c.ok(!/Rainy|Quiet Room/.test(await t.exposed()), 'Private mode hides it in the closed island');
}},
];
