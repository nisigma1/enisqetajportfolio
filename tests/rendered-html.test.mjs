import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";

async function getWorker() {
  const workerUrl = new URL("../dist/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  return (await import(workerUrl.href)).default;
}

const env = {
  ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
};
const ctx = { waitUntil() {}, passThroughOnException() {} };
const publicOrigin = "https://enisqetaj.com";

function assertDuoVenuePicture(main) {
  const picture = main.match(/<picture>[^<]*<source[^>]+at-the-bar-uhd\.avif[^>]*>[\s\S]*?<\/picture>/)?.[0];
  assert.ok(picture, "visible responsive venue picture");
  assert.match(picture, /<source media="\(min-width: 1024px\)" type="image\/avif" srcSet="\/projects\/duo-bar\/at-the-bar-uhd\.avif" width="3840" height="2160"/i);
  assert.match(picture, /<source media="\(min-width: 1024px\)" type="image\/webp" srcSet="\/projects\/duo-bar\/at-the-bar-uhd\.webp" width="3840" height="2160"/i);
  assert.match(picture, /<source media="\(max-width: 719px\)" type="image\/avif" srcSet="\/projects\/duo-bar\/at-the-bar-clear-720\.avif"/i);
  assert.match(picture, /<source media="\(max-width: 719px\)" type="image\/webp" srcSet="\/projects\/duo-bar\/at-the-bar-clear-720\.webp"/i);
  assert.match(picture, /srcSet="\/projects\/duo-bar\/at-the-bar-clear-720\.webp 720w, \/projects\/duo-bar\/at-the-bar-clear-1440\.webp 1440w"/i);
  assert.match(picture, /<img[^>]+src="\/projects\/duo-bar\/at-the-bar-clear-720\.webp"/i);
  assert.match(main, /<a[^>]+href="\/projects\/duo-bar\/at-the-bar-uhd\.webp"[^>]*>View 4K photo<\/a>/);
  assert.doesNotMatch(main, /\/projects\/duo-bar\/at-the-bar\.webp/);
}

test("server-renders the complete identity homepage", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /Enis Qetaj \(Nisigma\) \| Malera Studio &amp; Crypto Research/);
  assert.match(
    html,
    new RegExp(`rel="canonical" href="${publicOrigin.replaceAll(".", "\\.")}/"`),
  );
  assert.match(html, /Enis Qetaj founded Malera Studio in Kosovo and created Nisigma OnChain on CryptoQuant/);
  assert.equal((html.match(/alt="Portrait of Enis Qetaj"/g) ?? []).length, 1);
  assert.match(html, /<source media="\(max-width: 479px\)" srcSet="\/images\/enis\/enis-portrait-purple-compact\.webp"/i);
  assert.match(html, /--pixel-source-compact:url\([^)]*\/images\/enis\/enis-portrait-purple-compact\.webp[^)]*\)/);
  assert.match(html, /class="author-artifact__orbit" aria-hidden="true"/);
  assert.match(html, /<button[^>]*class="theme-toggle"[^>]*>Switch the vibe<\/button>/);
  assert.match(html, /localStorage\.getItem\('enis-vibe'\)/);
  assert.match(html, /dataset\.vibe=/);
  assert.doesNotMatch(html, /animated-theme-toggler__icons/);
  assert.equal((html.match(/data-text-repel=""/g) ?? []).length, 1);
  assert.equal(
    (html.match(/class="pixel-canvas portfolio-pixel-field"/g) ?? []).length,
    1,
  );
  assert.match(html, /data-text-repel=""[^>]*><span class="visually-hidden">Enis Qetaj<\/span>/);
  assert.doesNotMatch(html, /data-text-repel=""[^>]*aria-label=/);
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  assert.match(main, /Software for businesses\. On-chain research for markets\./);
  assert.match(main, /also known as Nisigma[\s\S]*?href="\/companies"[^>]*>Malera Studio[\s\S]*?href="\/research\/nisigma-onchain"[^>]*>Nisigma OnChain/);
  assert.match(main, /href="#selected-projects"[^>]*>See projects and demo/);
  assert.match(main, /href="\/pricing"[^>]*>Crypto Analysis/);
  assert.match(main, /href="\/research"[^>]*>Read my research approach/);
  assert.match(main, /href="\/contact"[^>]*>Contact Enis/);
  assert.match(main, /href="\/work\/barber-brothers"[^>]*>Barber Brothers booking case study/);
  assert.match(main, /href="\/work\/duo-bar"[^>]*>Malera POS at DUO Bar/);
  assert.match(main, /href="\/build#booking-message-demo"[^>]*>Try the salon-message automation demo/);
  assert.match(main, /href="\/research\/nisigma-onchain"[^>]*>Nisigma OnChain dashboard and methodology/);
  assert.doesNotMatch(main, /<form\b|home-practice-tabs|dispatch-hero__proof/);
  assert.doesNotMatch(html, /Context first\. Then build\.|Portfolio index/);
  assert.match(html, /href="#app-shell"[^>]*>Back to top/);
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer);
  assert.match(footer, /©[\s\S]*?Enis Qetaj/);
  assert.match(footer, /<p class="portfolio-footer-credit">Designed &amp; developed by <a href="https:\/\/www\.malera\.studio\/">Malera Studio<\/a><\/p>/);
  assert.match(html, /href="\/companies"/);
  assert.match(html, /Research/);
  assert.match(html, /Markets/);
  assert.match(html, /On-chain/);
  assert.match(html, /Malera Studio/);
  assert.match(html, /application\/ld\+json/);
  const structuredData = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const person = structuredData["@graph"].find((entry) => entry["@type"] === "Person");
  const page = structuredData["@graph"].find((entry) => entry["@type"] === "WebPage");
  assert.ok(structuredData["@graph"].every((entry) => entry["@type"] !== "ProfilePage"));
  assert.equal(page.about["@id"], person["@id"]);
  assert.equal(person.alternateName, "NISIGMA");
  assert.ok(person.sameAs.includes("https://www.linkedin.com/in/enis-qetaj/"));
  assert.equal(person.url, `${publicOrigin}/about`);
  assert.match(main, /href="\/about"[^>]*>About Enis Qetaj/);
  assert.match(html, /click-spark__canvas/);
  assert.doesNotMatch(html, /class="meteors/);
  assert.match(html, /history\.scrollRestoration='manual'/);
  assert.match(html, /type!==&#x27;back_forward&#x27;|type!=='back_forward'/);
  assert.doesNotMatch(html, /setTimeout\(r,120\)|addEventListener\('pageshow'/);
  assert.doesNotMatch(html, /[↖↗↘↙←→↑↓]/);
  assert.doesNotMatch(html, />EQ</);
  assert.doesNotMatch(html, /Football|C:\/Users|C:%5CUsers|\.vinext\/fonts/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Starter Project/);
  assert.doesNotMatch(html, /Context Atlas|atlas-stage|No live notes are listed yet/);

  const primaryNavigation = html.match(
    /<nav class="masthead-nav"[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(primaryNavigation, "primary navigation is present");
  assert.equal((primaryNavigation.match(/<a\b/g) ?? []).length, 5);
  for (const label of ["Background", "Work", "Malera Studio", "Crypto Analysis", "Contact"]) {
    assert.match(primaryNavigation, new RegExp(`>${label}<`));
  }
  assert.doesNotMatch(primaryNavigation, />Research<|>Companies<|>Pricing<|>Index</);
});

test("About connects the primary profile, documented work and public writing", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(new Request("http://localhost/about"), env, ctx);
  assert.equal(response.status, 200);
  const html = await response.text();
  const structuredData = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const profile = structuredData["@graph"].find((entry) => entry["@type"] === "ProfilePage");
  const person = structuredData["@graph"].find((entry) => entry["@type"] === "Person");
  assert.equal(profile.url, `${publicOrigin}/about`);
  assert.equal(profile.mainEntity["@id"], person["@id"]);
  for (const id of ["barber-brothers", "duo-bar", "nisigma-onchain"]) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  const projectLinks = html.match(/<nav[^>]+aria-label="Explore the projects"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.ok(projectLinks);
  for (const path of ["/work#la-sicilia", "/work/duo-bar", "/work/besiana-photography", "/research/nisigma-onchain#netflow-example"]) {
    assert.ok(projectLinks.includes(`href="${path}"`), path);
  }
    assert.ok(html.includes('href="/build"'));
    assert.ok(html.includes('href="/background#ai-social-media-marketing"'));
    for (const url of person.sameAs) assert.ok(html.includes(`href="${url}"`), url);
  assert.match(html, /href="\/work\/barber-brothers"/);
  assert.match(html, /I worked on the DUO Bar application built on Malera POS/);
  assert.match(html, /href="\/research#published-writing"/);
});

test("publishes the Nisigma OnChain case study with a canonical URL and original source", async () => {
  const worker = await getWorker();
  const path = "/research/nisigma-onchain";
  const response = await worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>Nisigma OnChain<\/h1>/);
  assert.ok(html.includes(`rel="canonical" href="${publicOrigin}${path}"`));
  assert.ok(html.includes('href="https://cryptoquant.com/community/dashboard/682b36d9f5db9e6f926617c2"'));
  assert.match(html, /"author":\{"@id":"https:\/\/enisqetaj\.com\/#person"\}/);
});

test("publishes Crypto School learning without false credential claims", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(
    new Request("http://localhost/background", {
      headers: { accept: "text/html" },
    }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Bachelor’s Degree/);
  assert.match(html, /University of Prishtina/);
  assert.match(html, /Faculty of Economics/);
  assert.match(html, /aria-label="4\+"/);
  assert.match(html, /Master’s Degree/);
  assert.match(html, /In progress/);
  assert.equal((html.match(/aria-label="2\+"/g) ?? []).length, 2);
  assert.match(html, /Crypto School/);
  assert.match(html, /Crypto Markets Curriculum/);
  assert.match(html, /Technical Analysis/);
  assert.match(html, /<div id="curriculum-active-detail"[^>]*aria-live="polite"/);
  assert.doesNotMatch(html, /<aside id="curriculum-active-detail"/);
  assert.match(html, /Fundamental Research/);
  assert.match(html, /On-Chain Analytics/);
  assert.equal([...html.matchAll(/class="curriculum-module__mobile-detail"/g)].length, 11);
  for (const moduleTitle of ["Blockchain Basics", "Bitcoin", "Ethereum", "Wallets", "Security", "Fundamental Analysis", "Technical Analysis", "Risk Management", "DeFi", "Market Narratives", "Investment Psychology"]) {
    assert.match(html, new RegExp(moduleTitle));
  }
  assert.doesNotMatch(html, /EducationalOccupationalCredential/);
});

test("redirects the legacy Malera URL to the one indexable studio page", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(new Request(publicOrigin + "/malera"), env, ctx);
  assert.ok([301, 308].includes(response.status), "expected a permanent HTTP redirect");
  assert.equal(new URL(response.headers.get("location"), publicOrigin).pathname, "/companies");
  const destination = await worker.fetch(new Request(publicOrigin + "/companies"), env, ctx);
  assert.equal(destination.status, 200);
  assert.match(await destination.text(), /rel="canonical" href="https:\/\/enisqetaj\.com\/companies"/);
});

test("keeps missing pages out of the index without suggesting the homepage canonical", async () => {
  const worker = await getWorker();
  for (const url of ["/audit-missing-page", "/work/audit-missing-case", "/research/audit-missing-note"]) {
    const response = await worker.fetch(new Request(publicOrigin + url, { headers: { accept: "text/html" } }), env, ctx);
    assert.equal(response.status, 404, url);
    assert.match(response.headers.get("x-robots-tag") ?? "", /\bnoindex\b/i, url);
    const html = await response.text();
    assert.match(html, /<title>Page not found/i, url);
    assert.match(html, /<meta name="robots" content="noindex\b/i, url);
    assert.doesNotMatch(html, /<link[^>]+\brel="canonical"/i, url);
  }
  const head = await worker.fetch(new Request(publicOrigin + "/audit-missing-page", { method: "HEAD" }), env, ctx);
  assert.equal(head.status, 404);
  assert.match(head.headers.get("x-robots-tag") ?? "", /\bnoindex\b/i);
  assert.equal(await head.text(), "");
});

test("Barber Brothers uses the correct headings in its case study and standalone cover", async () => {
  const worker = await getWorker();
  const caseStudy = await worker.fetch(new Request(publicOrigin + "/work/barber-brothers"), env, ctx);
  const cover = await worker.fetch(new Request(publicOrigin + "/work/barber-brothers/cover"), env, ctx);
  assert.equal(caseStudy.status, 200);
  assert.equal(cover.status, 200);
  const caseHtml = await caseStudy.text();
  assert.match(caseHtml, /href="\/about"[^>]*>Enis Qetaj<\/a> worked on the website with <a[^>]+href="\/companies"[^>]*>Malera Studio<\/a>/);
  const coverHtml = await cover.text();
  assert.match(caseHtml, /<h2 id="barber-brothers-showcase-title"/);
  assert.match(caseHtml, /<h3 class="bb-showcase__card-title">Book Online<\/h3>/);
  assert.match(coverHtml, /<h1 id="barber-brothers-showcase-title"/);
  assert.match(coverHtml, /<h2 class="bb-showcase__card-title">Book Online<\/h2>/);
});

test("renders indexed public routes with route-specific canonicals", async () => {
  const worker = await getWorker();
  for (const [route, expected] of [
    ["/background", "Education and applied experience"],
    ["/companies", "Malera Studio"],
    ["/pricing", "Monthly research plans"],
    ["/about", "About Enis Qetaj"],
    ["/research", "Research by Enis Qetaj"],
    ["/markets", "Crypto markets, macro"],
    ["/work", "Selected work"],
    ["/build", "AI products, websites and automation"],
    ["/contact", "Send a message"],
  ]) {
    const response = await worker.fetch(
      new Request(`http://localhost${route}`, { headers: { accept: "text/html" } }),
      env,
      ctx,
    );
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, new RegExp(expected), route);
    assert.match(
      html,
      new RegExp(
        `rel="canonical" href="${publicOrigin.replaceAll(".", "\\.")}${route}"`,
      ),
      route,
    );
    assert.match(html, /class="masthead"/, `${route} uses the shared masthead`);
    assert.match(html, /class="site-footer"/, `${route} uses the shared footer`);
    assert.match(html, /application\/ld\+json/, `${route} publishes structured data`);
  }
});

test("companies explains the studio and keeps client case studies on Work", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(
    new Request("http://localhost/companies", { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  assert.match(main, /<h1>Malera Studio<\/h1>/);
  assert.match(main, /href="\/about"[^>]*>Enis Qetaj<\/a> founded Malera Studio in Kosovo/);
  assert.match(main, /href="https:\/\/malera\.studio\/"[^>]*>Visit the studio website/);
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])["@graph"];
  const studio = graph.find((node) => node["@type"] === "Organization");
  const studioPage = graph.find((node) => node["@type"] === "WebPage");
  assert.equal(studioPage.mainEntity["@id"], studio["@id"]);
  assert.equal(studio.founder["@id"], graph.find((node) => node["@type"] === "Person")["@id"]);
  assert.match(main, /Websites, business apps and automation\./);
  assert.match(main, /How the studio works/);
  assert.match(main, /Understand the workflow.*Design and build.*Test and launch/);
  assert.match(main, /href="\/contact\?service=digital-project#contact-form"[^>]*>Discuss a project/);
  assert.match(main, /href="#build"[^>]*>Explore services/);
  assert.equal(main.match(/<img\b/g)?.length, 1, "studio brand mark only");
  assert.match(main, /\/images\/education\/malera-studio-logo\.webp/);
  assert.match(html, /What Malera builds/);
  const founder = main.match(/<section id="malera"[\s\S]*?<\/section>/)?.[0];
  assert.ok(founder);
  assert.match(founder, /Company relationship/);
  assert.match(founder, /<h2 id="companies-malera-title">Founder and studio<\/h2>/);
  assert.match(founder, /<span>Founder<\/span><h3>Enis Qetaj<\/h3>/);
  assert.match(founder, /My crypto market research is independent of the studio/);
  assert.match(founder, /class="malera-practice__bridge" aria-hidden="true"><span>Founded<\/span>/);
  assert.match(founder, /<span>Company<\/span><h3>Malera Studio<\/h3>/);
  assert.match(founder, /href="https:\/\/malera\.studio\/"[^>]*>Visit malera\.studio/);
  assert.match(html, /Websites/);
  assert.match(html, /AI and automation/);
  assert.match(main, /href="\/work"[^>]*>View selected work/);
  assert.doesNotMatch(main, /DUO Bar|Barber Brothers|\/projects\//);
});

test("work keeps all four real project proofs on the dedicated work route", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(
    new Request("http://localhost/work", { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  for (const [title, slug] of [["Barber Brothers", "barber-brothers"], ["Hixhame Tina", "hixhame-tina"], ["Besiana Photography", "besiana-photography"], ["DUO Bar", "duo-bar"]]) {
    assert.equal([...main.matchAll(new RegExp(`<h3 id="${slug}-title">${title}<\\/h3>`, "g"))].length, 1, title);
    assert.equal([...main.matchAll(new RegExp(`href="/work/${slug}"`, "g"))].length, 1, slug);
    assert.match(main, new RegExp(`id="${slug}"`));
  }
  const websites = main.match(/<section[^>]+id="more-websites"[\s\S]*?<\/section>/)?.[0];
  assert.ok(websites, "supplementary websites are separate from the existing case studies");
  const gallery = main.match(/<ul[^>]+aria-label="Website case studies"[\s\S]*?<\/ul>/)?.[0];
  assert.ok(gallery);
  assert.equal([...gallery.matchAll(/<img\b/g)].length, 3, "one authentic cover per website case study");
  for (const id of ["hospitality", "website-case-studies", "more-websites"]) {
    assert.ok(main.includes(`href="#${id}"`) && main.includes(`id="${id}"`));
  }
  assert.ok(main.indexOf('id="duo-bar"') < main.indexOf('id="la-sicilia"'));
  assert.ok(main.indexOf('id="la-sicilia"') < main.indexOf('id="website-case-studies"'));
  assert.ok(main.indexOf('id="website-case-studies"') < main.indexOf('id="more-websites"'));
  const restaurant = main.match(/<section[^>]+id="la-sicilia"[\s\S]*?<\/section>/)?.[0];
  assert.ok(restaurant?.includes("table-t4-test.webp") && restaurant.includes("Desktop test with sample items"));
  assert.match(restaurant, /pos-at-the-counter-640\.webp 640w/);
  assert.match(restaurant, /Photographed at La Sicilia/);
  assert.ok(restaurant.indexOf("table-t4-test.webp") < restaurant.indexOf("pos-at-the-counter.webp"));
  assert.match(restaurant, /Pick a table.*Build the order.*Send the draft/);
  assert.doesNotMatch(main, /project-index|class="meteors/);
  assert.match(html, /besiana-interface-1440\.webp/);
  assert.doesNotMatch(html, /besiana-artwork__phone/);
  assert.match(html, /href="\/work\/besiana-photography"/);
  assert.match(html, /href="\/work\/duo-bar"/);
  assert.match(main, /View DUO Bar case study/);
  assert.match(main, /<source type="image\/avif" srcSet="\/projects\/duo-bar\/malera-pos-at-duo-720\.avif 720w,[^"]+malera-pos-at-duo-3024\.avif 3024w"/i);
  assert.match(main, /<img[^>]+src="\/projects\/duo-bar\/malera-pos-at-duo-1440\.webp"[^>]*width="3024" height="2184" alt="Malera POS on the DUO Bar terminal/);
  assert.doesNotMatch(main, /View 4K photo|Malera POS on the counter at DUO Bar|\/projects\/duo-bar\/(?:at-the-bar|terminal|orders)[^"]*\.webp/);
});

test("shows the six live websites with actual mobile and desktop covers and direct links", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(new Request(publicOrigin + "/work", { headers: { accept: "text/html" } }), env, ctx);
  assert.equal(response.status, 200);
  const html = await response.text();
  const websites = html.match(/<section[^>]+id="more-websites"[\s\S]*?<\/section>/)?.[0];
  assert.ok(websites);
  assert.match(websites, /<h2 id="live-projects-title">Websites in use<\/h2>/);
  const projects = [
    ["chainlogic", "ChainLogic", "https://chainlogic.vip/"],
    ["gramoz-shala", "Gramoz Shala", "https://gramozshala.com/", "gramoz-shala-hero"],
    ["besastore", "BesaStore", "https://besastore.site/", "besastore-home"],
    ["leonita-bajrami", "Leonita Bajrami", "https://leonita.art/", "leonita-bajrami-gallery"],
    ["albion-selmanaj", "Albion Selmanaj", "https://www.albionselmanaj.com/"],
    ["alvento", "ALVENTO", "https://alvento.net/"],
  ];
  assert.equal([...websites.matchAll(/<article\b/g)].length, projects.length);
  assert.equal([...websites.matchAll(/<img\b/g)].length, projects.length);
  for (const [slug, name, href, cover = slug] of projects) {
    const card = websites.match(new RegExp(`<article[^>]+data-project="${slug}"[\\s\\S]*?<\\/article>`))?.[0];
    assert.ok(card, slug);
    assert.ok(card.includes(`<h3 id="${slug}-title">${name}</h3>`));
    assert.ok(card.includes(`href="${href}"`));
    const path = `projects/portfolio-editions/${cover}.webp`;
    const mobilePath = `projects/portfolio-editions/${cover}-mobile.webp`;
    assert.ok(card.includes(`<source media="(max-width: 767px)" srcSet="/${mobilePath}"`));
    assert.match(card, new RegExp(`<img[^>]+src="/${path}"[^>]+width="1200" height="750" alt="[^"]+" loading="lazy"`));
    const { size } = await stat(new URL(`../dist/${path}`, import.meta.url));
    assert.ok(size > 0 && size <= 140_000, `${path}: ${size} bytes`);
    const mobile = await stat(new URL(`../dist/${mobilePath}`, import.meta.url));
    assert.ok(mobile.size > 0 && mobile.size <= 100_000, `${mobilePath}: ${mobile.size} bytes`);
  }
});

test("publishes the single DUO cover and official Malera logo in optimized formats", async () => {
  const entries = [["images/education/malera-studio-logo.webp", 20_000]];
  for (const [width, avif, webp] of [[720, 45_000, 55_000], [1440, 105_000, 145_000], [2160, 190_000, 270_000], [3024, 370_000, 480_000]]) {
    entries.push(["projects/duo-bar/malera-pos-at-duo-" + width + ".avif", avif]);
    entries.push(["projects/duo-bar/malera-pos-at-duo-" + width + ".webp", webp]);
  }
  for (const [path, max] of entries) {
    const { size } = await stat(new URL("../dist/" + path, import.meta.url));
    assert.ok(size > 0 && size <= max, path + ": " + size + " bytes (budget " + max + ")");
  }
});

test("Background identifies Malera Studio as professional experience, not a qualification", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(new Request(publicOrigin + "/background"), env, ctx);
  assert.equal(response.status, 200);
  const html = await response.text();
  const row = html.match(/<li id="malera-studio-experience"[\s\S]*?<\/ul>[\s\S]*?<\/li>/)?.[0];
  assert.ok(row);
  for (const detail of ["Malera Studio", "Professional experience", "Founder", "Apps", "Websites", "Workflow automation", "AI agents"]) {
    assert.ok(row.includes(detail), detail);
  }
  assert.match(row, /<img[^>]+src="\/images\/education\/malera-studio-logo\.webp"[^>]+alt="Malera Studio logo"/);
  assert.match(row, /href="\/companies"/);
  assert.doesNotMatch(row, /\byears\b|degree|certificate|journey-field__status/i);
});

test("DUO Bar publishes the offline POS workflow and three venue photos without pricing", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(new Request(`${publicOrigin}/work/duo-bar`), env, ctx);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>DUO Bar<\/h1>/);
  assert.match(html, /rel="canonical" href="https:\/\/enisqetaj\.com\/work\/duo-bar"/);
  for (const detail of ["monthly subscription", "visual floor plan", "Coffee stock is deducted automatically", "PINs", "sales, expenses and profit", "SQLite", "GitHub"]) {
    assert.ok(html.includes(detail), detail);
  }
  for (const path of ["terminal.webp", "orders.webp"]) {
    assert.match(html, new RegExp(`<img[^>]+src="/projects/duo-bar/${path.replace(".", "\\.")}"`));
  }
  const visibleCaseStudy = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(visibleCaseStudy);
  assertDuoVenuePicture(visibleCaseStudy);
  assert.equal([...visibleCaseStudy.matchAll(/<img\b/g)].length, 3, "only the three authentic story photos");
  for (const step of ["A shift at DUO Bar", "Select a table", "Add to the order", "Close the bill", "Application development"]) {
    assert.ok(visibleCaseStudy.includes(step), step);
  }
  assert.match(visibleCaseStudy, /separate examples/);
  assert.doesNotMatch(visibleCaseStudy, /<video\b|<iframe\b/);
  assert.doesNotMatch(visibleCaseStudy, /[€£$]\s*\d+|\d+\s*(?:EUR|USD)\b/);
});

test("DUO Bar packages both UHD files within the image transfer budget", async () => {
  for (const [format, budget] of [["avif", 200_000], ["webp", 350_000]]) {
    const asset = new URL(`../dist/projects/duo-bar/at-the-bar-uhd.${format}`, import.meta.url);
    const { size } = await stat(asset);
    assert.ok(size > 0 && size <= budget, `${format}: ${size} bytes (budget ${budget})`);
  }
});

test("publishes project metadata and correct intrinsic media dimensions", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(
    new Request("http://localhost/work/barber-brothers", {
      headers: { accept: "text/html" },
    }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Barber Brothers Online Booking in Kosovo \| Enis Qetaj/);
  assert.ok(html.includes('href="https://barberbrothers.style/booking"'));
  assert.match(html, /href="#booking-for-your-business"/);
  assert.match(html, /id="booking-for-your-business"/);
  assert.match(html, /href="https:\/\/malera\.studio\/sq\/sherbime\/aplikacione-web\/"[^>]*>Discuss a booking website with Malera Studio/);
  assert.match(
    html,
    new RegExp(
      `rel="canonical" href="${publicOrigin.replaceAll(".", "\\.")}/work/barber-brothers"`,
    ),
  );
  assert.match(html, /projects\/barber-brothers\/barber-brothers-og\.webp/);
  assert.match(html, /width="1440" height="900"/);
  assert.match(html, /width="840" height="1200"/);
  assert.match(html, /width="1136" height="486"/);
  assert.match(html, /width="576" height="710"/);
});

test("publishes the complete responsive Hixhame Tina case study", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(
    new Request("http://localhost/work/hixhame-tina", {
      headers: { accept: "text/html" },
    }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Hixhame Tina Case Study \| Enis Qetaj/);
  assert.match(
    html,
    new RegExp(
      `rel="canonical" href="${publicOrigin.replaceAll(".", "\\.")}/work/hixhame-tina"`,
    ),
  );
  assert.match(html, /projects\/hixhame-tina\/hixhame-tina-case-study\.avif/);
  assert.match(html, /projects\/hixhame-tina\/hixhame-tina-case-study\.webp/);
  assert.match(html, /width="1672" height="941"/);
  assert.match(html, /Understand\. Build trust\. Book directly\./);
  assert.match(html, /Albanian/);
  assert.match(html, /Italian/);
  assert.match(html, /https:\/\/hixhametina\.com\//);
  assert.match(html, /application\/ld\+json/);
});

test("publishes the research framework and links to original writing", async () => {
  const worker = await getWorker();
  const research = await worker.fetch(
    new Request("http://localhost/research", { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  assert.equal(research.status, 200);
  const researchHtml = await research.text();
  assert.match(researchHtml, /name="robots" content="index, follow"/);
  assert.match(researchHtml, /Evidence before narrative/);
  assert.ok(researchHtml.includes('id="published-writing"'));
  for (const activity of ["7505997268227989504", "7347670279529107456", "7505988987610726402"]) {
    assert.match(researchHtml, new RegExp(`href="https://www\\.linkedin\\.com/posts/[^"]+activity-${activity}-[^"]+"`));
  }
  assert.ok(researchHtml.includes('href="https://ethereum.org/roadmap/merge/issuance/"'));
  assert.match(researchHtml, /Research and educational content only/);
  assert.doesNotMatch(researchHtml, /No live notes are listed yet/);

  const sitemap = await worker.fetch(
    new Request("http://localhost/sitemap.xml"),
    env,
    ctx,
  );
  assert.equal(sitemap.status, 200);
  const xml = await sitemap.text();
  assert.match(xml, /\/research/);
  assert.match(xml, /\/background/);
  assert.match(xml, /\/companies/);
  assert.match(xml, /\/pricing/);
  assert.match(xml, /\/markets/);
  assert.match(xml, /\/build/);
  assert.match(xml, /\/about/);
  assert.match(xml, /\/work\/barber-brothers/);
  assert.match(xml, /\/work\/hixhame-tina/);
});

test("publishes three factual monthly pricing plans and request links", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(new Request("http://localhost/pricing", { headers: { accept: "text/html" } }), env, ctx);
  assert.equal(response.status, 200);
  const html = await response.text();
  for (const [name, price, plan] of [["Technical", "30", "technical"], ["Advanced", "60", "advanced"], ["Complete", "100", "complete"]]) {
    assert.match(html, new RegExp(name));
    assert.match(html, new RegExp(`€(?:<!-- -->)?${price}`));
    assert.match(html, new RegExp(`href="/contact\\?service=crypto-analysis&amp;plan=${plan}#contact-form"`));
  }
  assert.match(html, /Research assistance helps you understand the analysis/);
  assert.match(html, /From request to Discord/);
  assert.match(html, /Monthly plan overview/);
  assert.match(html, /href="#research-example"[^>]*>See a research example/);
  assert.match(html, /id="research-example"[^>]*tabindex="-1"/i);
  for (const label of ["No live sessions", "1 live session / week", "2 live sessions / week"]) {
    assert.ok(html.includes(`class="pricing-mobile__sessions">${label}</span>`));
  }
  for (const capture of ["bitcoin-mvrv", "susdt-weekly", "strk-onchain", "fet-technical"]) {
    assert.match(html, new RegExp(`class="pricing-mobile__capture-link" href="/images/research-notes/x-${capture}-dark\\.webp" target="_blank" rel="noopener noreferrer"`));
  }
  assert.equal((html.match(/>Request this plan</g) ?? []).length, 3);
  assert.match(html, /Bitcoin MVRV market context/);
  assert.match(html, /href="https:\/\/x\.com\/N1sigma"[^>]*>View NISIGMA’s profile on X/);
  assert.match(html, /bank transfer \(Raiffeisen\) or crypto payment/i);
  assert.match(html, /Once payment is confirmed, Enis shares the Discord invite by email\./);
  assert.match(html, /1 live research session per week/);
  assert.match(html, /2 live research sessions per week/);
  assert.match(html, /Market research and educational analysis only/);
  assert.doesNotMatch(html, /guaranteed|risk-free|best value|most popular|most selected/i);
});

test("contact renders one compact form and direct contact links without unrelated payment fields", async () => {
  const worker = await getWorker();
  const response = await worker.fetch(
    new Request("http://localhost/contact?service=crypto-analysis&plan=advanced", { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Send a message/);
  assert.equal([...html.matchAll(/<form\b/g)].length, 1);
  assert.match(html, /id="contact-form"/);
  assert.match(html, /name="project"/);
  assert.doesNotMatch(html, /name="paymentMethod"/);
  assert.match(html, /Advanced \(€60\/month\)/);
  assert.match(html, /href="mailto:enisqeta5@gmail\.com"/);
  assert.match(html, /href="tel:\+38344857227"/);
  assert.match(html, /href="https:\/\/malera\.studio\/?"/);
});

test("contact endpoint validates input and delivers email through Resend", async () => {
  const previousApiKey = process.env.RESEND_API_KEY;
  const originalFetch = globalThis.fetch;
  process.env.RESEND_API_KEY = "re_test_key";
  const resendRequests = [];
  globalThis.fetch = async (input, init) => {
    resendRequests.push({ input, init });
    return new Response(JSON.stringify({ id: "email_test" }), { status: 200 });
  };
  const worker = await getWorker();
  try {
    const message = "A sufficiently detailed project description for validation.";
    const send = payload => worker.fetch(new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Test User", email: "test@example.com", message, ...payload }),
    }), env, ctx);
    const valid = await send({ project: "Digital Project" });
    assert.equal(valid.status, 200);
    assert.equal((await valid.json()).ok, true);
    assert.equal(resendRequests[0].input, "https://api.resend.com/emails");
    assert.equal(resendRequests[0].init.headers.Authorization, "Bearer re_test_key");
    assert.deepEqual(JSON.parse(resendRequests[0].init.body), {
      from: "Enis Qetaj Website <website@enisqetaj.com>",
      to: ["enisqeta5@gmail.com"],
      reply_to: "test@example.com",
      subject: "[Website] Digital Project — Test User",
      text: `Name: Test User\nEmail: test@example.com\nWorking on: Digital Project\n\n${message}`,
    });
    const project = "Crypto market analysis — Advanced plan (€60 / month)";
    for (const paymentMethod of [undefined, "Not a payment method"]) {
      const invalidPayment = await send({ project, paymentMethod });
      assert.equal(invalidPayment.status, 422);
      assert.match((await invalidPayment.json()).errors.paymentMethod, /Choose/);
    }
    assert.equal(resendRequests.length, 1, "invalid requests never reach Resend");
    for (const paymentMethod of ["Bank transfer (Raiffeisen)", "Crypto payment", "Discuss payment first"]) {
      assert.equal((await send({ project, paymentMethod })).status, 200);
      assert.ok(JSON.parse(resendRequests.at(-1).init.body).text.includes(`Payment method: ${paymentMethod}\n`));
    }
    assert.equal((await send({ project: "Other Inquiry", paymentMethod: "Crypto payment" })).status, 200);
    assert.doesNotMatch(JSON.parse(resendRequests.at(-1).init.body).text, /Payment method:/);

    const invalid = await worker.fetch(
      new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "X",
          email: "bad",
          project: "No",
          message: "short",
        }),
      }),
      env,
      ctx,
    );
    assert.equal(invalid.status, 422);
    const countBeforeOversize = resendRequests.length;
    let reads = 0;
    const oversized = new ReadableStream({
      pull(controller) {
        reads++;
        if (reads === 12) controller.close();
        else controller.enqueue(new Uint8Array(8192));
      },
    });
    const oversizedResponse = await worker.fetch(
      new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: oversized,
        duplex: "half",
      }),
      env,
      ctx,
    );
    assert.equal(oversizedResponse.status, 413);
    assert.ok(reads < 12, "oversized request is rejected before reading the entire stream");
    assert.equal(resendRequests.length, countBeforeOversize);
    const unicode = "Përshëndetje, kam një projekt për të diskutuar.";
    const encoded = new TextEncoder().encode(JSON.stringify({
      name: "Test User", email: "test@example.com", project: "Digital Project", message: unicode,
    }));
    const split = encoded.indexOf(195) + 1;
    const unicodeResponse = await worker.fetch(
      new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(encoded.slice(0, split));
            controller.enqueue(encoded.slice(split));
            controller.close();
          },
        }),
        duplex: "half",
      }),
      env,
      ctx,
    );
    assert.equal(unicodeResponse.status, 200);
    assert.ok(JSON.parse(resendRequests.at(-1).init.body).text.includes(unicode));
    assert.ok(resendRequests.at(-1).init.signal instanceof AbortSignal);

  } finally {
    globalThis.fetch = originalFetch;
    if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousApiKey;
  }
});
