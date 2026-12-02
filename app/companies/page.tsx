/* eslint-disable @next/next/no-img-element -- Local art uses native responsive sources. */
import type { Metadata } from "next";
import Link from "next/link";
import { InnerPageStyles } from "@/components/layout/InnerPageStyles";
import { StructuredData } from "@/components/seo/StructuredData";
import { Malera } from "@/components/sections/DefinitiveSections";
import { identity, malera } from "@/data/site";
import { baseStructuredData, routeSeo } from "@/lib/seo";
import styles from "./StudioPage.module.css";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: routeSeo.companies.title,
  description: routeSeo.companies.description,
  alternates: { canonical: "/companies" },
  openGraph: { type: "website", url: "/companies", title: routeSeo.companies.title, description: routeSeo.companies.description },
  twitter: { card: "summary", title: routeSeo.companies.title, description: routeSeo.companies.description },
};

const capabilities = [
  {
    name: "Websites and booking",
    description: "Websites that explain what you offer, let customers explore your work and make it easy to book or get in touch.",
    mark: "calendar",
  },
  {
    name: "Business software",
    description: "Apps that fit how your team works, including point-of-sale systems, dashboards and tools for managing orders and stock.",
    mark: "terminal",
  },
  {
    name: "AI and automation",
    description: "Workflows and AI tools that sort inquiries, move information between apps or take repetitive steps off your team’s plate.",
    mark: "workflow",
  },
] as const;

const inquiry = "/contact?service=digital-project#contact-form";
const process = [
  ["Understand the workflow", "Start with what your customers or staff need to do."],
  ["Design and build", "Turn the main task into a website, app or automation."],
  ["Test and launch", "Check the workflow with the people who will use it."],
] as const;

function ServiceMark({ mark }: { mark: (typeof capabilities)[number]["mark"] }) {
  return (
    <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {mark === "calendar" && <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4" /></>}
      {mark === "terminal" && <><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M8 20h8m-4-3.5V20M7 9l2 2-2 2m6 0h4" /></>}
      {mark === "workflow" && <><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="15" y="15" width="6" height="6" rx="1" /><path d="M9 6h9v5m0 4v-4m-3 0 3 3 3-3M6 9v9h5" /></>}
    </svg>
  );
}

export default function CompaniesPage() {
  return (
    <>
      <main id="main" tabIndex={-1} className={`inner-page ${styles.page}`}>
        <InnerPageStyles />
        <header className={styles.hero}>
          <div className={styles.intro}>
            <div className={styles.byline}>
              <img src="/images/education/malera-studio-logo.webp" width={384} height={384} alt="" decoding="async" className={styles.brand} />
              <p className="portfolio-kicker">Independent digital product studio</p>
            </div>
            <h1>Malera Studio</h1>
            <p className={styles.lede}>Websites, business apps and automation.</p>
            <p className={styles.summary}><Link className="portfolio-text-link" href="/about">{identity.name}</Link> founded Malera Studio in Kosovo. I work with businesses to make it easier for customers to book, for staff to handle orders, and for teams to spend less time on repetitive work.</p>
            <div className={styles.actions}>
              <Link className="button button--primary" href={inquiry}>Discuss a project</Link>
              <a className="portfolio-text-link" href="#build">Explore services</a>
            </div>
          </div>

          <section className={styles.process} aria-labelledby="studio-process">
            <h2 id="studio-process">How the studio works</h2>
            <ol>
              {process.map(([title, description]) => (
                <li key={title}><h3>{title}</h3><p>{description}</p></li>
              ))}
            </ol>
          </section>
        </header>

        <section id="build" className={styles.services} aria-labelledby="malera-services-title">
          <header className={styles.serviceHeading}>
            <h2 id="malera-services-title">What Malera builds</h2>
          </header>
          <ul className={styles.serviceList}>
            {capabilities.map(({ name, description, mark }) => (
              <li className={styles.service} key={name}>
                <span className={styles.serviceMark}><ServiceMark mark={mark} /></span>
                <div>
                  <h3>{name}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className={styles.serviceActions}>
            <Link className="portfolio-text-link" href="/work">View selected work</Link>
            <a className="portfolio-text-link" href={malera.url}>Visit the studio website</a>
          </div>
        </section>

        <div className={`inner-page inner-page--malera ${styles.founderRelationship}`}>
          <Malera headingId="companies-malera-title" />
        </div>

        <section className={styles.inquiry} aria-labelledby="studio-inquiry-title">
          <div>
            <h2 id="studio-inquiry-title">Have a project in mind?</h2>
            <p>Tell me what your customers or staff need to do.</p>
          </div>
          <Link className="button button--primary" href={inquiry}>Tell me about it</Link>
        </section>
      </main>
      <StructuredData data={baseStructuredData(routeSeo.companies)} />
    </>
  );
}
