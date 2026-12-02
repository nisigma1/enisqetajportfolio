/* eslint-disable @next/next/no-img-element -- Authentic responsive local project photography. */
import type { Metadata } from "next";
import { InnerPageStyles } from "@/components/layout/InnerPageStyles";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarberBrothersShowcase } from "@/components/showcase/BarberBrothersShowcase";
import { HixhameTinaCaseStudy } from "@/components/showcase/HixhameTinaCaseStudy";
import { BesianaPhotographyArtwork } from "@/components/showcase/BesianaPhotographyArtwork";
import { DuoBarCaseStudy } from "@/components/showcase/DuoBarProject";
import { ProjectMedia } from "@/components/media/ProjectMedia";
import { ActionMark } from "@/components/ui/ActionMark";
import { StructuredData } from "@/components/seo/StructuredData";
import { barberProject, besianaProject, hixhameProject, media, siteConfig } from "@/data/site";
import { duoBarProject } from "@/data/duo-bar";
import { baseStructuredData, ogImage, routeSeo } from "@/lib/seo";

type ProjectPageProps = { params: Promise<{ slug: string }> };

export const dynamic = "force-static";
export const dynamicParams = false;

const projects = {
  [barberProject.slug]: {
    data: barberProject,
    seo: routeSeo.barber,
    number: "01",
  },
  [hixhameProject.slug]: {
    data: hixhameProject,
    seo: routeSeo.hixhame,
    number: "02",
  },
  [besianaProject.slug]: {
    data: besianaProject,
    seo: routeSeo.besiana,
    number: "03",
  },
  [duoBarProject.slug]: {
    data: duoBarProject,
    seo: routeSeo.duoBar,
    number: "04",
  },
} as const;

export function generateStaticParams() {
  return Object.keys(projects).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = projects[slug as keyof typeof projects];
  if (!project) notFound();
  const canonical = project.seo.path;
  const image = slug === barberProject.slug
    ? [{ url: "/projects/barber-brothers/barber-brothers-og.webp?v=20260730", width: 1200, height: 630, alt: "Barber Brothers premium website and booking case study" }]
    : slug === hixhameProject.slug
      ? [{ url: "/projects/hixhame-tina/hixhame-tina-case-study.webp", width: 1672, height: 941, alt: "Hixhame Tina women-only Hijama website shown on desktop and mobile" }]
      : slug === besianaProject.slug
        ? [{ url: "/projects/besiana-photography/besiana-photography-og.jpg", width: 1200, height: 630, alt: "Besiana Photography website preview" }]
        : slug === duoBarProject.slug
          ? [{ url: duoBarProject.photos.terminal.src, width: duoBarProject.photos.terminal.width, height: duoBarProject.photos.terminal.height, alt: duoBarProject.photos.terminal.alt }]
          : [ogImage()];
  const socialTitle = slug === hixhameProject.slug
    ? "Hixhame Tina — Website Case Study"
    : project.seo.title;
  const socialDescription = slug === hixhameProject.slug
    ? "A women-focused wellness website combining calm visual direction, responsive design and direct appointment booking."
    : project.seo.description;
  return {
    title: project.seo.title,
    description: project.seo.description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: siteConfig.name,
      title: socialTitle,
      description: socialDescription,
      images: image,
    },
    twitter: { card: "summary_large_image", title: socialTitle, description: socialDescription, images: [image[0].url] },
  };
}

function HixhameCaseStudy() {
  return <HixhameTinaCaseStudy />;
}

function BarberCaseStudy() {
  return (
    <main id="main" tabIndex={-1} className="route-page case-study">
      <header className="case-study__hero">
        <div>
          <p>Selected work / 01</p>
          <h1>Barber<br />Brothers</h1>
        </div>
        <div>
          <p>At Barber Brothers in Fushë Kosovë, customers choose a service, barber, date and available time online before entering their contact details. Visitors can try those steps without an account.</p>
          <p><Link className="portfolio-text-link" href="/about">Enis Qetaj</Link> worked on the website with <Link className="portfolio-text-link" href="/companies">Malera Studio</Link>.</p>
          <a className="button button--primary" href={barberProject.bookingUrl} target="_blank" rel="noopener noreferrer">
            Try the live booking flow <ActionMark direction="external" />
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <p><a className="portfolio-text-link" href="#booking-for-your-business">Planning a booking system for your salon?</a></p>
        </div>
      </header>

      <BarberBrothersShowcase priority />

      <section className="case-study__chapter">
          <div><h2>How online booking works at Barber Brothers</h2></div>
        <div>
          <p>The booking page credits Malera Studio. To see the flow, choose a service and a barber, then pick a date to view the times. You can stop before submitting the appointment.</p>
          <ul>{barberProject.knownFeatures.map((item) => <li key={item}>{item}</li>)}</ul>
            <p>For an example of handling a request received by message, <Link className="portfolio-text-link" href="/build#booking-message-demo">try the salon-message prototype with a fictional calendar</Link>.</p>
        </div>
      </section>

      <section className="case-study__journey">
        <div>
          <p>03–05 / Customer journey</p>
          <h2>One decision at a time.</h2>
        </div>
        <ol>
          {barberProject.bookingSteps.map((step, index) => (
            <li key={step}><span>{String(index + 1).padStart(2, "0")}</span><strong>{step}</strong></li>
          ))}
        </ol>
      </section>

      <section className="case-study__media-pair case-study__media-pair--legacy" hidden aria-hidden="true">
        <ProjectMedia
          src={media.barber.interior.src}
          alt="Interior of Barber Brothers in Fushë Kosovë"
          width={media.barber.interior.width}
          height={media.barber.interior.height}
          focalPoint={media.barber.interior.focalPoint}
          mode="portrait"
          caption="06 / Real environment"
        />
        <ProjectMedia
          src={media.barber.chair.src}
          alt="Barber chair and interior detail at Barber Brothers"
          width={media.barber.chair.width}
          height={media.barber.chair.height}
          focalPoint={media.barber.chair.focalPoint}
          mode="portrait"
          caption="07 / Interface and identity context"
        />
      </section>

      <section className="case-study__close" id="booking-for-your-business" aria-labelledby="booking-owner-title">
        <div>
          <h2 id="booking-owner-title">Plan online booking for your salon</h2>
        </div>
        <div>
          <p>List your services and their durations, which staff can take each appointment, and when each person is available. Those details determine the times a customer can book.</p>
          <a className="button button--primary" href="https://malera.studio/sq/sherbime/aplikacione-web/">Discuss a booking website with Malera Studio <ActionMark direction="external" /></a>
        </div>
      </section>
    </main>
  );
}

function BesianaCaseStudy() {
  return (
    <main id="main" tabIndex={-1} className="route-page case-study case-study--besiana">
      <header className="case-study__hero">
        <div>
          <p>Selected work / 03</p>
          <h1>Besiana<br />Photography</h1>
        </div>
        <div>
          <p>Malera Studio built the portfolio website for Besiana Photography in Kosovo. <Link className="portfolio-text-link" href="/about">Enis Qetaj</Link> worked on the website with the studio. Besiana took the photographs and credits Malera Studio in the footer of <a className="portfolio-text-link" href={besianaProject.url}>her website</a>.</p>
          <a className="button button--primary" href={`${besianaProject.url}#portofoli`} target="_blank" rel="noopener noreferrer">
            Browse Besiana’s photo galleries <ActionMark direction="external" />
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </div>
      </header>
      <BesianaPhotographyArtwork priority />
      <div className="besiana-gallery" aria-label="Authentic Besiana Photography project images">
        <figure>
          <img src="/projects/besiana-photography/besiana-authentic-portrait.webp" srcSet="/projects/besiana-photography/besiana-authentic-portrait-480.webp 480w, /projects/besiana-photography/besiana-authentic-portrait.webp 768w" sizes="(max-width: 767px) calc(100vw - 32px), 36rem" width="768" height="1024" loading="lazy" decoding="async" alt="Couple photographed among trees by Besiana Photography" />
          <figcaption>01 / Photography from the live project</figcaption>
        </figure>
        <figure>
          <img src="/projects/besiana-photography/besiana-authentic-couple.webp" srcSet="/projects/besiana-photography/besiana-authentic-couple-480.webp 480w, /projects/besiana-photography/besiana-authentic-couple.webp 768w" sizes="(max-width: 767px) calc(100vw - 32px), 36rem" width="768" height="1024" loading="lazy" decoding="async" alt="Couple looking at each other during an outdoor Besiana Photography session" />
          <figcaption>02 / Outdoor portrait session</figcaption>
        </figure>
      </div>
      <section className="case-study__chapter">
        <div><h2>From a portrait to a session inquiry</h2></div>
        <div>
          <p>In the gallery, choose <span lang="sq">Portrete</span> for portraits or <span lang="sq">Biznese &amp; Produkte</span> for business and product photos. A shop owner can look through the commercial work before deciding whether to ask Besiana about a shoot.</p>
          <p>The <a className="portfolio-text-link" href={`${besianaProject.url}#rezervo`}>session inquiry on Besiana’s site</a> prepares a WhatsApp message. Besiana and the client agree on the date in conversation.</p>
        </div>
      </section>
      <section className="case-study__close">
        <div><h2>Planning a portfolio for your own work?</h2></div>
        <div>
          <p>Send Malera Studio one collection you want to show first and tell the team how clients reach you today. The studio’s website service page explains the work and includes a WhatsApp contact.</p>
          <a className="button button--primary" href="https://www.malera.studio/sq/sherbime/webfaqe/">Discuss a portfolio website with Malera Studio <ActionMark direction="external" /></a>
        </div>
      </section>
    </main>
  );
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = projects[slug as keyof typeof projects];
  if (!project) notFound();

  const CaseStudy = slug === barberProject.slug ? BarberCaseStudy
    : slug === hixhameProject.slug ? HixhameCaseStudy
      : slug === duoBarProject.slug ? DuoBarCaseStudy
        : BesianaCaseStudy;

  return (
    <>
      <InnerPageStyles />
      <CaseStudy />
      <StructuredData data={baseStructuredData(project.seo)} />
    </>
  );
}
