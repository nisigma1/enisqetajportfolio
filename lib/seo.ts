import { barberProject, besianaProject, hixhameProject, identity, malera, marketInterests, media, nisigmaOnChain, siteConfig } from "@/data/site";
import { duoBarProject } from "@/data/duo-bar";

export const canonicalOrigin = siteConfig.url;

export const routeSeo = {
  home: {
    path: "/",
    title: siteConfig.title,
    description: siteConfig.description,
  },
  about: {
    path: "/about",
    title: "About Enis Qetaj (Nisigma) | Malera Studio & On-Chain Research",
    description:
      "Enis Qetaj (Nisigma) builds websites, apps and AI automations at Malera Studio in Kosovo. Explore his projects and his Bitcoin research with Nisigma OnChain.",
  },
  background: {
    path: "/background",
    title: "Background | Enis Qetaj",
    description: "Education, skills and professional foundation of Enis Qetaj across Marketing, Banking & Finance and Crypto Markets.",
  },
  research: {
    path: "/research",
    title: "Research by Enis Qetaj | On-Chain Data & Crypto Markets",
    description:
      "Explore Nisigma OnChain, Enis Qetaj’s research method and his published writing on Ethereum supply, crypto exchanges and on-chain capital flows.",
  },
  nisigmaOnChain: {
    path: nisigmaOnChain.path,
    title: "Nisigma OnChain | CryptoQuant Dashboard by Enis Qetaj",
    description:
      "Explore Enis Qetaj’s CryptoQuant dashboard, how he reads on-chain data and what Bitcoin exchange netflow can measure.",
  },
  markets: {
    path: "/markets",
    title: "Crypto Markets, Macro & Geopolitics | Enis Qetaj",
    description:
      "A layered view of Enis Qetaj's crypto-market research across price, structure, fundamentals, liquidity, macroeconomics, geopolitics and on-chain activity.",
  },
  work: {
    path: "/work",
    title: "Selected Work | Enis Qetaj",
    description:
      "Explore Enis Qetaj’s web and POS projects, including a La Sicilia restaurant order example, photos of Malera POS at DUO Bar and Besiana’s photography portfolio.",
  },
  barber: {
    path: `/work/${barberProject.slug}`,
    title: "Barber Brothers Online Booking in Kosovo | Enis Qetaj",
    description: "See how Barber Brothers customers in Fushë Kosovë choose a service, barber, date and available time. Built by Malera Studio.",
  },
  hixhame: {
    path: `/work/${hixhameProject.slug}`,
    title: "Hixhame Tina Case Study | Enis Qetaj",
    description:
      "A responsive website and digital identity for Hixhame Tina, a women-only Hijama service in Prishtina, designed around privacy, trust and direct booking.",
  },
  companies: {
    path: "/companies",
    title: "Malera Studio | Enis Qetaj",
    description: "Malera Studio is the digital product practice founded by Enis Qetaj for websites, web applications, AI products, automation and digital systems.",
  },
  pricing: {
    path: "/pricing",
    title: "Crypto Analysis Plans | Enis Qetaj",
    description: "Monthly crypto market analysis plans covering technical, fundamental and on-chain research, research assistance and live market sessions.",
  },
  besiana: {
    path: `/work/${besianaProject.slug}`,
    title: "Besiana Photography: A Photographer’s Portfolio in Kosovo | Enis Qetaj",
    description: besianaProject.description,
  },
  duoBar: {
    path: `/work/${duoBarProject.slug}`,
    title: "DUO Bar: Offline Table Orders with Malera POS | Enis Qetaj",
    description: "See how staff at DUO Bar use Malera POS to select tables, add orders and close bills. The case study includes photos of the setup in the venue.",
  },
  build: {
    path: "/build",
    title: "Salon Booking Automation Demo | Enis Qetaj",
    description:
      "Try Enis Qetaj’s salon-message prototype with prepared Albanian examples and a test calendar. See website and automation projects from Malera Studio.",
  },
  contact: {
    path: "/contact",
    title: "Contact Enis Qetaj",
    description:
      "Contact Enis Qetaj in Kosovo about crypto analysis or digital projects through Malera Studio, including websites, AI products and automation.",
  },
} as const;

export function absoluteUrl(path = "/") {
  return new URL(path, `${canonicalOrigin}/`).toString();
}

export function ogImage() {
  return {
    url: "/og.png",
    width: 1200,
    height: 630,
    alt: "Enis Qetaj — markets research, macroeconomics, geopolitics and AI product building",
  };
}

export function personJsonLd() {
  return {
    "@type": "Person",
    "@id": `${canonicalOrigin}/#person`,
    name: identity.name,
    alternateName: identity.alternateName,
    description: siteConfig.description,
    url: absoluteUrl(routeSeo.about.path),
    image: {
      "@type": "ImageObject",
      "@id": `${canonicalOrigin}/#portrait`,
      url: absoluteUrl(media.portrait.desktop.src),
      width: media.portrait.desktop.width,
      height: media.portrait.desktop.height,
    },
    email: `mailto:${identity.email}`,
    telephone: "+38344857227",
    homeLocation: {
      "@type": "Country",
      name: "Kosovo",
    },
    jobTitle: ["Financial Markets Researcher", "Crypto Trader", "AI Product Builder"],
    knowsAbout: [
      ...marketInterests.filter((item) => item !== "Energy" && item !== "International trade" && item !== "Regulation" && item !== "Strategic resources" && item !== "Cross-source research and synthesis"),
      "Artificial intelligence applications",
      "Web applications",
      "Automation",
    ],
    worksFor: { "@id": `${canonicalOrigin}/#organization` },
    sameAs: [
      ...identity.social.filter((profile) => profile.label === "LinkedIn" || profile.label === "X").map((profile) => profile.href),
      identity.githubUrl,
    ],
  };
}

export function baseStructuredData(page?: { path: string; title: string; description: string }) {
  const selectedPage = page ?? routeSeo.home;
  const isProfile = selectedPage.path === routeSeo.about.path;
  const isStudio = selectedPage.path === routeSeo.companies.path;
  const subject = { "@id": `${canonicalOrigin}/#${isStudio ? "organization" : "person"}` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      personJsonLd(),
      {
        "@type": "Organization",
        "@id": `${canonicalOrigin}/#organization`,
        name: malera.name,
        url: malera.url,
        founder: { "@id": `${canonicalOrigin}/#person` },
      },
      {
        "@type": "WebSite",
        "@id": `${canonicalOrigin}/#website`,
        name: siteConfig.name,
        url: `${canonicalOrigin}/`,
        inLanguage: "en",
        publisher: { "@id": `${canonicalOrigin}/#person` },
      },
      {
        "@type": isProfile ? "ProfilePage" : "WebPage",
        "@id": `${absoluteUrl(selectedPage.path)}#webpage`,
        url: absoluteUrl(selectedPage.path),
        name: selectedPage.title,
        description: selectedPage.description,
        isPartOf: { "@id": `${canonicalOrigin}/#website` },
        about: subject,
        ...((isProfile || isStudio) && { mainEntity: subject }),
        primaryImageOfPage: { "@id": `${canonicalOrigin}/#portrait` },
        inLanguage: "en",
      },
    ],
  };
}

export const publicRoutes = [
  routeSeo.home,
  routeSeo.about,
  routeSeo.background,
  routeSeo.companies,
  routeSeo.pricing,
  routeSeo.research,
  routeSeo.nisigmaOnChain,
  routeSeo.markets,
  routeSeo.work,
  routeSeo.barber,
  routeSeo.hixhame,
  routeSeo.besiana,
  routeSeo.duoBar,
  routeSeo.build,
  routeSeo.contact,
] as const;
