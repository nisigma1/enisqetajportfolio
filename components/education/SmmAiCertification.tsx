/* eslint-disable @next/next/no-img-element -- Official local SVG logo with intrinsic dimensions. */
import styles from "./SmmAiCertification.module.css";

// Verified against the certificate supplied as private evidence. The certificate
// photograph, credential number and signature are intentionally not published.
export function SmmAiCertification() {
  return (
    <li id="ai-social-media-marketing" className={`journey-field ${styles.certification}`}>
      <div className="journey-field__identity">
        <span className="journey-field__number">04</span>
        <h3>SMM + AI</h3>
      </div>

      <div className={`journey-field__education ${styles.education}`}>
        <a className={styles.provider} href="https://hallakate.com/behu-ai-smm/" target="_blank" rel="noopener noreferrer" aria-label="Hallakate AI social media marketing program">
          <img src="/images/education/hallakate-logo.svg" width="183" height="39" alt="Hallakate" loading="lazy" decoding="async" />
        </a>
        <div>
          <p>Certificate of Achievement</p>
          <strong>AI Social Media Marketing</strong>
          <span>Hallakate · BËHU AI SMM 2026</span>
          <p className="journey-field__status"><span aria-hidden="true" />Completed</p>
        </div>
      </div>

      <div className="journey-field__skills">
        <p>Applied training</p>
        <ul aria-label="SMM and AI training focus">
          <li>AI Brand Strategy</li>
          <li>Social Media Content Planning</li>
          <li>AI Creative &amp; Video Production</li>
          <li>Performance Analysis</li>
        </ul>
      </div>

      <div className="journey-field__experience">
        <span>Applied experience</span>
        <strong>2+ <span>years</span></strong>
      </div>
    </li>
  );
}
