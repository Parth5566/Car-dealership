import Link from "next/link";
import { ShieldCheck, ArrowUpRight, CalendarClock } from "lucide-react";
import styles from "./insurance-promo.module.css";
export function InsurancePromo() {
  return (
    <section
      className={`container ${styles.promo}`}
      aria-labelledby="home-insurance-title"
    >
      <div className={styles.art} aria-hidden="true">
        <ShieldCheck size={76} strokeWidth={1.2} />
        <CalendarClock size={32} />
      </div>
      <div>
        <span className={styles.eyebrow}>FOR THE JOURNEYS AHEAD</span>
        <h2 id="home-insurance-title">A new car? A renewal coming up?</h2>
        <p>
          Enquire about car insurance for your private car or commercial cab.
          Share what you need and let’s talk through the next step.
        </p>
      </div>
      <Link href="/insurance" className="btn gold">
        Explore insurance <ArrowUpRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}
