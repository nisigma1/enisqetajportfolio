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
        <ul className={`work-gallery ${styles.gallery}`} aria-label="Project case studies">
          <li id={duoBarProject.slug} className={styles.featureItem}>
            <article className={`work-entry ${styles.feature}`} aria-labelledby="duo-bar-title">
              <div className={styles.featureInfo}>
                <p className="portfolio-kicker">Featured case study / Hospitality software</p>
                <h2 id="duo-bar-title">{duoBarProject.title}</h2>
                <p className={styles.featureSummary}>In this photo from DUO Bar, table J10 is selected on the floor plan. Its order panel is open on the right. I worked on the DUO Bar application built on Malera POS.</p>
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
                  <h2 id={`${project.slug}-title`}>{project.title}</h2>
                  <p>{summary}</p>
                  <Link className="portfolio-text-link" href={`/work/${project.slug}`} aria-label={`View case study: ${project.title}`}>View case study</Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <section id="la-sicilia" className="case-study__chapter" aria-labelledby="la-sicilia-title">
          <div><h2 id="la-sicilia-title">From pizza menu to table order in La Sicilia’s POS</h2></div>
          <div>
            <p>I built a restaurant edition of Malera POS for La Sicilia. The floor plan and menu sit side by side, so staff can select a table and build its order in the same view.</p>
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
              <figcaption>Photographed at La Sicilia. Table B6 is selected on the counter terminal.</figcaption>
            </figure>
            <figure className={styles.restaurantProof}>
              <a href="/projects/la-sicilia/table-t4-test.webp" aria-label="Open the full La Sicilia test screenshot">
                <picture>
                  <source media="(max-width: 639px)" srcSet="/projects/la-sicilia/table-t4-test-detail.webp" width={522} height={916} />
                  <img src="/projects/la-sicilia/table-t4-test.webp" width={1920} height={1012} alt="La Sicilia test screen with table T4 selected, Margherita on the menu and items in the order draft" loading="lazy" decoding="async" />
                </picture>
              </a>
              <figcaption>Desktop test with sample items. The menu is above “Drafti i porosisë”, the list of items waiting to be sent. Open the image to see the full floor plan.</figcaption>
            </figure>
            <ol>
              <li>Select a table, open the pizza category and choose Margherita.</li>
              <li>The pizza appears in the draft for that table. Change the quantity there before sending the order.</li>
              <li>Submit the draft. The scenario checks that the saved order contains the item and its quantity, and that the draft is empty.</li>
            </ol>
            <a className="portfolio-text-link" href="https://malera.studio/#contact">Discuss your restaurant’s ordering process with Malera Studio</a>
          </div>
        </section>
        <LiveProjects />
      </InnerPageShell>
      <StructuredData data={baseStructuredData(routeSeo.work)} />
    </>
  );
}
