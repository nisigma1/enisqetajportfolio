import styles from "./BookingMessageDemo.module.css";

type Interpretation = {
  day: string | null;
  time: string;
  comparison: "after" | "at";
};

// Saved interpretations produced with ChatGPT for the four fixed demo inputs.
// The calendar below evaluates them when this page is rendered.
const examples: Array<{ title: string; message: string; interpretation: Interpretation }> = [
  {
    title: "After 16:00",
    message: "A bon një termin për flokë te Arti të shtunën mas 16:00?",
    interpretation: { day: "Saturday, 28 November 2026", time: "16:00", comparison: "after" },
  },
  {
    title: "At 16:00",
    message: "A bon një termin për flokë te Arti të shtunën në 16:00?",
    interpretation: { day: "Saturday, 28 November 2026", time: "16:00", comparison: "at" },
  },
  {
    title: "Date missing",
    message: "A bon një termin për flokë te Arti mas 16:00?",
    interpretation: { day: null, time: "16:00", comparison: "after" },
  },
  {
    title: "Fully booked",
    message: "A bon një termin për flokë te Arti të dielën mas 16:00?",
    interpretation: { day: "Sunday, 29 November 2026", time: "16:00", comparison: "after" },
  },
];

const fixtureCalendar: Record<string, readonly string[]> = {
  "Saturday, 28 November 2026": ["16:00", "16:30", "17:00"],
  "Sunday, 29 November 2026": [],
};

function checkCalendar({ day, time, comparison }: Interpretation, saturdayAtFourBooked = false) {
  if (!day) return "Ask which day the customer means.";
  const slots = (fixtureCalendar[day] ?? []).filter((slot) => {
    if (saturdayAtFourBooked && day === "Saturday, 28 November 2026" && slot === "16:00") return false;
    return comparison === "after" ? slot > time : slot === time;
  });
  return slots.length ? slots.join(", ") : "No matching slots.";
}

export function BookingMessageDemo() {
  return (
    <section id="booking-message-demo" className={styles.demo} aria-labelledby="booking-message-title">
      <header className={styles.header}>
        <h2 id="booking-message-title">Turn a salon message into available appointment times</h2>
        <p>Enis Qetaj specified the Albanian booking question and the cases to test. Each example pairs a saved ChatGPT interpretation with calendar rules you can check. You can change availability below. The model does not run again and no booking is sent.</p>
      </header>

      <p className={styles.note}>Four prepared examples with a fictional calendar. This prototype runs separately from Barber Brothers.</p>
      <p>In the starting calendar, "Mas 16:00" returns 16:30 and 17:00. "Në 16:00" returns only 16:00. A misread date or time can change the result.</p>
      <p className={styles.fixture}>Reference date: Friday, 27 November 2026. The test calendar has three Saturday openings for a haircut with Arti at 16:00, 16:30 and 17:00. Sunday is fully booked.</p>

      <fieldset className={styles.experiment}>
        <legend>Try changing one opening</legend>
        <label><input type="checkbox" data-book-slot="" /> Mark Saturday at 16:00 as booked</label>
        <p>After 16:00: <strong>{checkCalendar(examples[0].interpretation)}</strong><br />
          At 16:00: <strong data-calendar="starting">{checkCalendar(examples[1].interpretation)}</strong><strong data-calendar="booked">{checkCalendar(examples[1].interpretation, true)}</strong></p>
      </fieldset>
      <div className={styles.cases}>
        {examples.map(({ title, message, interpretation }, index) => (
          <details key={title} className={styles.example} open={index === 0}>
            <summary>{title}</summary>
            <dl>
              <dt>Customer message</dt><dd lang="sq">{message}</dd>
              <dt>Saved interpretation</dt><dd>Haircut with Arti · {interpretation.day ?? "Day missing"} · {interpretation.comparison} {interpretation.time}</dd>
              <dt>Test calendar result</dt><dd><strong data-calendar="starting">{checkCalendar(interpretation)}</strong><strong data-calendar="booked">{checkCalendar(interpretation, true)}</strong></dd>
            </dl>
          </details>
        ))}
      </div>

      <p>To discuss a workflow with Malera Studio, bring a sample message with personal details removed, the rules staff use to handle it, and the reply you want the customer to receive.</p>
      <a className="portfolio-text-link" href="https://malera.studio/sq/sherbime/automatizim/">Discuss your automation with Malera Studio</a>
    </section>
  );
}
