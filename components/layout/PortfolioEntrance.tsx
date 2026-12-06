"use client";

import { useEffect, useRef } from "react";
import styles from "./PortfolioEntrance.module.css";

export function PortfolioEntrance() {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const entrance = dialog.current;
    if (!entrance || typeof entrance.showModal !== "function") return;
    const location = new URL(window.location.href);
    // Existing deep links and the direct classic view should open unobstructed.
    if (!location.hash && location.searchParams.get("view") !== "portfolio" && !entrance.open) {
      entrance.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.entrance}
      aria-labelledby="portfolio-entrance-title"
      onCancel={() => requestAnimationFrame(() => document.getElementById("main")?.focus())}
    >
      <p className={styles.name}>Enis Qetaj</p>
      <h2 id="portfolio-entrance-title">Choose how to explore</h2>
      <div className={styles.choices}>
        <a href="/?view=portfolio" className={styles.card}>
          <span>Portfolio</span>
          <small>Browse the website.</small>
        </a>
        <a href="/explore-3d/" className={`${styles.card} ${styles.game}`}>
          <span>Explore in 3D</span>
          <small>Enter the playable district.</small>
        </a>
      </div>
    </dialog>
  );
}
