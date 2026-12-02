import type { Metadata } from "next";
import Link from "next/link";
import { ActionMark } from "@/components/ui/ActionMark";
import { additionalWebsites, barberProject, besianaProject, buildCapabilities, cryptoEducation, hixhameProject, identity, malera, marketInterests, nisigmaOnChain } from "@/data/site";
import { duoBarProject } from "@/data/duo-bar";
import { StructuredData } from "@/components/seo/StructuredData";
import { baseStructuredData, routeSeo } from "@/lib/seo";
import styles from "./About.module.css";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: routeSeo.about.title,
  description: routeSeo.about.description,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: "/about",
    title: routeSeo.about.title,
    description: routeSeo.about.description,
    images: ["/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: routeSeo.about.title,
    description: routeSeo.about.description,
    images: ["/og.png"],
  },
};

export default function AboutPage() {
  const structuredData = baseStructuredData(routeSeo.about);

  return (
    <>
      <main id="main" tabIndex={-1} className="route-page about-route">
        <header className={styles.intro}>
          <h1>Enis Qetaj</h1>
          <p>Enis Qetaj, known online as Nisigma (<a href={identity.social.find((profile) => profile.label === "X")?.href}>@N1sigma</a>), builds websites, applications and AI automations at <a href={malera.url}>Malera Studio</a>, which he founded in Kosovo. He created <Link href={nisigmaOnChain.path}>Nisigma OnChain</Link> on CryptoQuant to study how capital moves through crypto markets.</p>
          <Link className={`portfolio-text-link ${styles.demoLink}`} href="/build#booking-message-demo">Test two Albanian booking requests on a sample calendar</Link>
        </header>

        <section className={styles.proofs} aria-labelledby="about-proofs">
          <h2 id="about-proofs">Projects and research</h2>
          <nav className={styles.proofNav} aria-label="Explore the projects">
            <Link href="/work#la-sicilia">La Sicilia restaurant order</Link>
            <Link href="/work/duo-bar">DUO Bar terminal photos</Link>
            <Link href="/work/besiana-photography">Besiana’s photography website</Link>
            <Link href={`${nisigmaOnChain.path}#netflow-example`}>Compare two Bitcoin flows that both net +300 BTC</Link>
          </nav>
          <div className={styles.grid}>
            <article className={styles.proof} id="barber-brothers">
              <h3>Barber Brothers</h3>
              <p>Barber Brothers needed online booking where customers could choose a service, barber, date and available time without calling.</p>
              <p>Enis Qetaj worked on the website with Malera Studio, the team credited on the booking page.</p>
              <a className="portfolio-text-link" href={barberProject.bookingUrl}>See the live booking flow</a>
              <Link className="portfolio-text-link" href={`/work/${barberProject.slug}`}>Read the Barber Brothers case study</Link>
            </article>
            <article className={styles.proof} id="duo-bar">
              <h3>DUO Bar POS</h3>
              <p>DUO Bar needed a way to see which tables had open orders during service.</p>
              <p>{duoBarProject.contribution}</p>
              <Link className="portfolio-text-link" href={`/work/${duoBarProject.slug}`}>See the system at DUO Bar</Link>
              <figure>
                {/* Use the existing optimized venue photo without the image optimizer. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={duoBarProject.photos.orders.small} width={duoBarProject.photos.orders.width} height={duoBarProject.photos.orders.height} alt={duoBarProject.photos.orders.alt} loading="lazy" decoding="async" />
                <figcaption>The floor plan and order panel on the DUO Bar terminal.</figcaption>
              </figure>
            </article>
            <article className={styles.proof} id="nisigma-onchain">
              <h3>Nisigma OnChain</h3>
              <p>Enis Qetaj built Nisigma OnChain to compare investor behavior and capital flows with activity on the network, a choice he explains in <a href={nisigmaOnChain.announcementUrl} className={styles.sourceLink}>his original dashboard announcement</a>.</p>
              <p>In <Link href={`${nisigmaOnChain.path}#netflow-example`} className={styles.sourceLink}>his Bitcoin example</Link>, compare two sets of illustrative deposits and withdrawals that both net +300 BTC. The total alone cannot tell you how much was deposited or whether anyone sold.</p>
              <a className="portfolio-text-link" href={nisigmaOnChain.dashboardUrl}>Open the dashboard on CryptoQuant</a>
            </article>
          </div>
          <ul className={styles.profiles} aria-label="Enis Qetaj profiles">
            {identity.social.filter((profile) => profile.label === "LinkedIn").map((profile) => (
              <li key={profile.label}><a href={profile.href}>{profile.label}</a></li>
            ))}
            <li><a href={identity.githubUrl}>GitHub</a></li>
          </ul>
        </section>

        <section className="case-study__chapter">
          <div><h2>Web applications and AI automation</h2></div>
          <div>
            <p><Link className="portfolio-text-link" href="/build">See the applications and workflows I work on</Link></p>
            <p><Link className="button button--quiet" href="/companies">See Malera Studio’s work <ActionMark direction="forward" /></Link></p>
          </div>
        </section>

        <section className="case-study__chapter" aria-labelledby="about-websites">
          <div><h2 id="about-websites">Websites Enis Qetaj worked on</h2></div>
          <div>
            <ul>
              <li><a href={barberProject.url}>Barber Brothers</a></li>
              <li><a href={hixhameProject.url}>Hixhame Tina</a></li>
              <li><a href={besianaProject.url}>Besiana Photography</a></li>
              {additionalWebsites.map((project) => (
                <li key={project.slug}><a href={project.url}>{project.name}</a>{project.slug === "leonita-bajrami" && <> · <Link href="/work#leonita-bajrami-title">View the gallery screenshot</Link></>}</li>
              ))}
              <li><Link href="/">Enis Qetaj’s portfolio</Link></li>
            </ul>
            <Link className="portfolio-text-link" href="/work">See case studies and project screenshots</Link>
          </div>
        </section>

        <section className="case-study__chapter" aria-labelledby="about-writing-title">
          <div><h2 id="about-writing-title">Research and writing</h2></div>
          <div>
            <p>I write about how capital moves on-chain, how issuance and fee burning affect Ethereum’s supply, and what puts pressure on crypto exchanges.</p>
            <Link className="portfolio-text-link" href="/research#published-writing">Read my published writing</Link>
          </div>
        </section>

        <section className="route-section route-domains" aria-labelledby="about-research">
          <div>
            <p>03 / Research areas</p>
            <h2 id="about-research">What Enis Qetaj studies.</h2>
          </div>
          <ul>
            {marketInterests.map((area) => <li key={area}>{area}</li>)}
          </ul>
        </section>

        <section className="route-section route-domains" aria-labelledby="about-build">
          <div>
            <p>04 / Digital-building areas</p>
            <h2 id="about-build">What Enis Qetaj builds.</h2>
          </div>
          <ul>
            {buildCapabilities.map((capability) => <li key={capability}>{capability}</li>)}
          </ul>
        </section>

        <section className="education-profile" aria-labelledby="education-title">
          <header>
            <p>05 / Education</p>
            <h2 id="education-title">Formal education and applied market learning.</h2>
          </header>
          <div className="education-profile__degrees">
            <ul aria-label="Formal education">
              {identity.education.map((item) => (
                <li key={`${item.degree}-${item.subject}`}>{item.degree} in {item.subject} - {item.status}</li>
              ))}
            </ul>
            <article className="education-profile__credential">
              <div>
                <p>Completed curriculum</p>
                <span>{cryptoEducation.provider}</span>
              </div>
              <h3>{cryptoEducation.credential}</h3>
              <p>{cryptoEducation.summary}</p>
              <ul aria-label="Course areas">
                {cryptoEducation.focus.map((area) => <li key={area}>{area}</li>)}
              </ul>
            </article>
          </div>
          <Link className="portfolio-text-link" href="/background#ai-social-media-marketing">Marketing background and AI social media training</Link>
        </section>

        <section className="case-study__close">
          <div>
            <p>06 / Contact</p>
            <h2>More work and contact</h2>
          </div>
          <div>
            <Link className="button button--quiet" href={`/work/${hixhameProject.slug}`}>View Hixhame Tina <ActionMark direction="forward" /></Link>
            <Link className="button button--quiet" href="/contact">Contact Enis Qetaj <ActionMark direction="forward" /></Link>
          </div>
        </section>
      </main>
      <StructuredData data={structuredData} />
    </>
  );
}
