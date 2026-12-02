/* eslint-disable @next/next/no-img-element -- Published, size-checked project imagery. */
import type { Metadata } from "next";
import Link from "next/link";
import { InnerPageShell } from "@/components/layout/InnerPageShell";
import { StructuredData } from "@/components/seo/StructuredData";
import { barberProject, besianaProject, hixhameProject, siteConfig } from "@/data/site";
import { duoBarProject } from "@/data/duo-bar";
import { baseStructuredData, ogImage, routeSeo } from "@/lib/seo";
import { LiveProjects } from "./LiveProjects";
import styles from "./WorkArchive.module.css";

const description = routeSeo.work.description;

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: routeSeo.work.title,
  description,
  alternates: { canonical: "/work" },
  openGraph: { type: "website", url: "/work", siteName: siteConfig.name, title: routeSeo.work.title, description, images: [ogImage()] },
  twitter: { card: "summary_large_image", title: routeSeo.work.title, description, images: ["/og.png"] },
};

type WorkEntry = {
  project: { slug: string; title: string };
  category: string;
  summary: string;
  image: { src: string; srcSet?: string; avif?: string; width: number; height: number; alt: string };
};

const duoCover = "/projects/duo-bar/malera-pos-at-duo";
const duoCoverWidths = [720, 1440, 2160, 3024];
const duoCoverSizes = "(max-width: 859px) calc(100vw - 2rem), (max-width: 1792px) 57vw, 1012px";
const duoCoverSources = (format: "avif" | "webp") =>
  duoCoverWidths.map((width) => `${duoCover}-${width}.${format} ${width}w`).join(", ");
const projects: WorkEntry[] = [
  {
    project: barberProject,
    category: "Website and booking",
    summary: "A bilingual site where clients can choose a service, barber and appointment time.",
    image: { src: "/projects/barber-brothers/barber-brothers-cover.webp", width: 1600, height: 900, alt: "Barber Brothers website and appointment booking screens" },
  },
  {
    project: hixhameProject,
    category: "Wellness website",
    summary: "A multilingual site where visitors can read about the service and contact Hixhame Tina to discuss an appointment.",
    image: { src: "/projects/hixhame-tina/hixhame-tina-case-study.webp", avif: "/projects/hixhame-tina/hixhame-tina-case-study.avif", width: 1672, height: 941, alt: "The Hixhame Tina website on desktop and mobile" },
  },
  {
    project: besianaProject,
    category: "Photography website",
    summary: "A site for exploring Besiana’s wedding and portrait photography and getting in touch about a session.",
    image: {
      src: "/projects/besiana-photography/besiana-interface-1440.webp",
      srcSet: "/projects/besiana-photography/besiana-interface-768.webp 768w, /projects/besiana-photography/besiana-interface-1440.webp 1440w",
      width: 1440, height: 900,
      alt: "Besiana Photography’s live website with a couple pictured among trees",
    },
  },
];

export default function WorkArchive() {
  return (
    <>
      <InnerPageShell
        variant="work"
        title="Selected work"
        summary="Websites, online booking systems and point-of-sale software Enis Qetaj worked on for businesses in Kosovo."
      >
        <nav className={styles.jumpLinks} aria-label="Browse projects by category">
          <a href="#hospitality">Hospitality software</a>
          <a href="#website-case-studies">Website case studies</a>
          <a href="#more-websites">More live websites</a>
        </nav>
        <section id="hospitality" className={styles.workGroup} aria-labelledby="hospitality-title">
          <header className={styles.groupHeading}>
            <h2 id="hospitality-title">Hospitality software</h2>
            <p>Two restaurant and bar workflows built with Malera POS.</p>
          </header>
          <ul className={`work-gallery ${styles.gallery}`} aria-label="Hospitality case study">
          <li id={duoBarProject.slug} className={styles.featureItem}>
            <article className={`work-entry ${styles.feature}`} aria-labelledby="duo-bar-title">
              <div className={styles.featureInfo}>
                <p className="portfolio-kicker">Featured case study</p>
                <h3 id="duo-bar-title">{duoBarProject.title}</h3>
                <p className={styles.featureSummary}>An offline point-of-sale app that keeps the floor plan and each table’s order in the same view. The photo shows table J10 with its order panel open.</p>
                <Link className="button button--primary" href={`/work/${duoBarProject.slug}`}>View DUO Bar case study</Link>
              </div>
              <picture className={styles.cover}>
                <source type="image/avif" srcSet={duoCoverSources("avif")} sizes={duoCoverSizes} />
                <img
                  src={`${duoCover}-1440.webp`}
                  srcSet={duoCoverSources("webp")}
                  sizes={duoCoverSizes}
                  width={3024}
                  height={2184}
                  alt="Malera POS on the DUO Bar terminal, with the floor plan and the order panel for table J10"
                  fetchPriority="high"
                  decoding="async"
                />
              </picture>
            </article>
          </li>
          </ul>
        <section id="la-sicilia" className={styles.restaurant} aria-labelledby="la-sicilia-title">
          <header className={styles.restaurantIntro}>
            <div>
              <p className="portfolio-kicker">Restaurant automation / Malera POS</p>
              <h3 id="la-sicilia-title">La Sicilia</h3>
            </div>
            <p>I built the restaurant edition of Malera POS so staff can pick a table, add items from the menu and send the order without leaving the floor plan.</p>
          </header>
          <div className={styles.restaurantMedia}>
            <figure className={styles.restaurantProof}>
              <a href="/projects/la-sicilia/table-t4-test.webp" aria-label="Open the full La Sicilia test screenshot">
                <img src="/projects/la-sicilia/table-t4-test.webp" width={1920} height={1012} alt="La Sicilia test screen with table T4 selected, Margherita on the menu and items in the order draft" loading="lazy" decoding="async" />
              </a>
              <figcaption><strong>From menu to order</strong><span>Desktop test with sample items. Open the image to see the full floor plan.</span></figcaption>
            </figure>
            <figure className={styles.restaurantProof}>
              <img
                src="/projects/la-sicilia/pos-at-the-counter.webp"
                srcSet="/projects/la-sicilia/pos-at-the-counter-640.webp 640w, /projects/la-sicilia/pos-at-the-counter.webp 1200w"
                sizes="(max-width: 767px) calc(100vw - 48px), (max-width: 1440px) 56vw, 850px"
                width={1200}
                height={1127}
                alt="La Sicilia’s counter with Malera POS open on a laptop, showing the restaurant floor plan next to the menu and order panel"
                loading="lazy"
                decoding="async"
              />
              <figcaption><strong>At the restaurant</strong><span>Photographed at La Sicilia with table B6 selected.</span></figcaption>
            </figure>
          </div>
          <ol className={styles.restaurantSteps}>
            <li><strong>Pick a table</strong><span>Open its menu from the floor plan.</span></li>
            <li><strong>Build the order</strong><span>Add items and adjust quantities in the draft.</span></li>
            <li><strong>Send the draft</strong><span>The items are saved to that table’s order.</span></li>
          </ol>
          <a className="portfolio-text-link" href="https://malera.studio/#contact">Discuss your restaurant’s ordering process with Malera Studio</a>
        </section>
        </section>
        <section id="website-case-studies" className={styles.workGroup} aria-labelledby="website-case-studies-title">
          <header className={styles.groupHeading}>
            <h2 id="website-case-studies-title">Website case studies</h2>
            <p>How each website helps visitors book, explore or get in touch.</p>
          </header>
          <ul className={`work-gallery ${styles.gallery}`} aria-label="Website case studies">
          {projects.map(({ project, category, summary, image }) => (
            <li key={project.slug} id={project.slug}>
              <article className="work-entry" aria-labelledby={`${project.slug}-title`}>
                <picture className="work-entry__image">
                  {image.avif && <source type="image/avif" srcSet={image.avif} />}
                  <img
                    src={image.src}
                    srcSet={image.srcSet}
                    sizes={image.srcSet ? "(max-width: 639px) calc(100vw - 2rem), (max-width: 959px) 46vw, (max-width: 1792px) 31vw, 34rem" : undefined}
                    width={image.width}
                    height={image.height}
                    alt={image.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </picture>
                <div className="work-entry__copy">
                  <p className="portfolio-kicker">{category}</p>
                  <h3 id={`${project.slug}-title`}>{project.title}</h3>
                  <p>{summary}</p>
                  <Link className="portfolio-text-link" href={`/work/${project.slug}`} aria-label={`View case study: ${project.title}`}>View case study</Link>
                </div>
              </article>
            </li>
          ))}
          </ul>
        </section>
        <LiveProjects />
      </InnerPageShell>
      <StructuredData data={baseStructuredData(routeSeo.work)} />
    </>
  );
}
