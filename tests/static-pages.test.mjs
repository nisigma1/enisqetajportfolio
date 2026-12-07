import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

test('the homepage offers two entry paths without loading the standalone game', async () => {
  const home = await readFile('dist/index.html', 'utf8');
  assert.match(home, /href="\/\?view=portfolio"/);
  assert.match(home, /href="\/explore-3d\/"[^>]*><span>Explore in 3D<\/span>/);
  assert.doesNotMatch(home, /(?:src|href)="\/explore-3d\/(?:assets|avatar|materials)\//);
  const game = await readFile('dist/explore-3d/index.html', 'utf8');
  assert.match(game, /<title>Enis Qetaj — Interactive Portfolio<\/title>/);
  assert.doesNotMatch(game, /Freskim Qetaj/);
  assert.match(game, /content="noindex,nofollow,noarchive"/);
  const script = game.match(/src="(\/explore-3d\/assets\/index-[^"]+\.js)"/)?.[1];
  assert.ok(script);
  await access(`dist${script}`);
  const headers = await readFile('dist/_headers', 'utf8');
  assert.match(headers, /^\/explore-3d\/\r?\n +Cache-Control: public, max-age=0, must-revalidate$/m);
  assert.match(headers, /^\/explore-3d\/assets\/\*\r?\n +Cache-Control: public, max-age=31536000, immutable$/m);

  assert.doesNotMatch(game, /preload\.href = "\/assets\//);
  await assert.rejects(access('dist/explore-3d/review'), { code: 'ENOENT' });
});

test('public pages bypass Functions and retain HTML plus client navigation payloads', async () => {
  const routes = JSON.parse(await readFile('dist/_routes.json', 'utf8'));
  assert.deepEqual(routes.include, ['/api/*']);
  const sitemap = await readFile('dist/sitemap.xml', 'utf8');
  for (const match of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
    const route = new URL(match[1]).pathname;
    const html = await readFile(`dist/${route === '/' ? 'index.html' : route.slice(1) + '.html'}`, 'utf8');
    assert.match(html, /<main id="main" tabindex="-1"/, `${route} needs a focusable skip-link target`);
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1], match[1], route);
    if (route !== '/') await assert.rejects(access(`dist${route}/index.html`), { code: 'ENOENT' });
    assert.match(html, /<\/html>/);
    const rsc = await readFile(`dist/${route === '/' ? 'index.rsc' : route.slice(1) + '.rsc'}`, 'utf8');
    assert.ok(rsc.length > 1000, route);
  }
  assert.match(await readFile('dist/_redirects', 'utf8'), /\/malera \/companies 308/);
  assert.match(await readFile('dist/_headers', 'utf8'), /Content-Type: text\/x-component/);
  assert.match(await readFile('dist/404.html', 'utf8'), /noindex/);
  const robots = await readFile('dist/robots.txt', 'utf8');
  assert.match(robots, /User-agent: OAI-SearchBot\r?\nAllow: \//);
  assert.match(robots, /Sitemap: https:\/\/enisqetaj\.com\/sitemap\.xml/);

  const bookingDemo = '/build#booking-message-demo';
  assert.equal([...sitemap.matchAll(/<loc>https:\/\/enisqetaj\.com\/build<\/loc>/g)].length, 1);
  for (const file of ['index.html', 'about.html', 'work/barber-brothers.html']) {
    const html = await readFile(`dist/${file}`, 'utf8');
    const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
    assert.ok(main?.includes(`href="${bookingDemo}"`), file);
  }
  const build = await readFile('dist/build.html', 'utf8');
  assert.match(build, /id="booking-message-demo"/);
  assert.match(build, /Four prepared examples with a fictional calendar/);
  const demo = build.match(/<section id="booking-message-demo"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(demo.replaceAll('&quot;', '"'), /Mas 16:00" returns 16:30 and 17:00/);
  assert.match(demo, /data-book-slot=/);
  assert.match(demo, /data-calendar="starting">16:00<\/strong><strong data-calendar="booked">No matching slots\./);
  assert.doesNotMatch(build, /<meta name="robots" content="noindex\b/i);
  const duo = await readFile('dist/work/duo-bar.html', 'utf8');
  assert.match(duo, /href="#duo-shift"/);
  assert.match(duo, /id="duo-shift"/);
  assert.match(duo, /Which parts of Malera POS work offline\?/);
  const onchain = await readFile('dist/research/nisigma-onchain.html', 'utf8');
  assert.match(onchain, /href="https:\/\/cryptoquant\.com\/asset\/btc\/chart\/exchange-flows\/exchange-netflow-total\?/);
  assert.match(onchain, /created the <a href="https:\/\/cryptoquant\.com\/community\/dashboard\//);
  assert.match(onchain, /defines Bitcoin exchange netflow<\/a> as BTC entering tracked exchanges minus BTC leaving/);
});
