/* eslint-disable @next/next/no-img-element -- Optimized local captures of the public websites. */
import { additionalWebsites } from "@/data/site";
import styles from "./LiveProjects.module.css";

export function LiveProjects() {
  return (
    <section className={styles.section} id="more-websites" aria-labelledby="live-projects-title">
      <header className={styles.intro}>
        <div>
          <p className="portfolio-kicker">More work</p>
          <h2 id="live-projects-title">Websites in use</h2>
        </div>
        <p>Websites for a façade specialist, an artist, a secondhand shop and two personal portfolios.</p>
      </header>
      <ul className={styles.projects} role="list">
        {additionalWebsites.map((project) => (
          <li key={project.slug}>
            <article id={project.slug === "alvento" ? "alvento" : undefined} className={styles.project} data-project={project.slug} aria-labelledby={`${project.slug}-title`}>
              <div className={styles.copy}>
                <p className="portfolio-kicker">{project.type}</p>
                <h3 id={`${project.slug}-title`}>{project.name}</h3>
                <p>{project.description}</p>
                <a className={styles.link} href={project.url} aria-label={`Visit ${project.domain}, ${project.name} website`}>
                  {project.domain}
                </a>
              </div>
              <picture className={styles.preview}>
                <source
                  media="(max-width: 767px)"
                  srcSet={`/projects/portfolio-editions/${"cover" in project ? project.cover : project.slug}-mobile.webp`}
                  width={project.mobile.width}
                  height={project.mobile.height}
                />
                <img
                  src={`/projects/portfolio-editions/${"cover" in project ? project.cover : project.slug}.webp`}
                  width={1200}
                  height={750}
                  alt={project.alt}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
