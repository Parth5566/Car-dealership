import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  CalendarClock,
  CarFront,
  FileCheck2,
  MessageCircle,
  Check,
} from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/structured-data";
import { EnquiryForm } from "@/components/enquiry-form";
import styles from "./insurance.module.css";

export const metadata = pageMetadata("/insurance");

const questions = [
  [
    "Can I buy or renew car insurance through this page?",
    "You can send a purchase or renewal enquiry to the NCR Wheelz team. We will contact you to discuss your request. This form does not issue a policy or collect a premium; confirm the insurer, cover, price and start date before proceeding.",
  ],
  [
    "Can I see my existing insurance here?",
    "Use the official VAHAN link below to check the vehicle record. Sign-in may be required. Your insurer’s policy document or customer portal is the place to confirm your full cover, dates and terms. NCR Wheelz does not retrieve your policy on this page.",
  ],
  [
    "Can I enquire about insurance for a commercial cab?",
    "Yes. Choose Commercial cab (yellow plate) in the form and tell us how you use the vehicle. Confirm that any proposed policy covers the actual use of your cab.",
  ],
  [
    "What if my policy has already expired?",
    "Select Renew my insurance and include the expiry date if you know it. Ask the insurer about any inspection or other requirements, and confirm when the new cover begins. Sending an enquiry does not restore cover.",
  ],
  [
    "Which details should I share?",
    "Start with your name, contact details, car model and year, and what you need help with. The insurer and expiry date are optional. You do not need to upload a policy, identity document or payment details to send this enquiry.",
  ],
];

export default function InsurancePage() {
  return (
    <div className={styles.page}>
      <PageSchema path="/insurance" />
      <header className={styles.hero}>
        <div className={`container ${styles.heroGrid}`}>
          <div>
            <span className={styles.eyebrow}>
              NCR WHEELZ · INSURANCE ENQUIRIES
            </span>
            <h1>
              Car insurance.
              <br />
              <em>Your next step, made clearer.</em>
            </h1>
            <p>
              Buying cover or planning a renewal? Talk to our team about
              insurance for your private car or commercial cab in Delhi NCR.
            </p>
            <div className={styles.actions}>
              <a href="#insurance-enquiry" className="btn gold">
                Buy or renew insurance{" "}
                <ArrowRight size={18} aria-hidden="true" />
              </a>
              <a href="#check-policy" className={styles.lightLink}>
                Check current insurance{" "}
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </div>
            <p className={styles.heroNote}>
              No payment needed to enquire. A conversation before a decision.
            </p>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.shield}>
              <ShieldCheck size={104} strokeWidth={1.2} />
            </div>
            <div className={styles.policyCard}>
              <span>READY FOR THE ROAD</span>
              <CarFront size={70} strokeWidth={1.2} />
              <strong>Your car. Your cover.</strong>
              <div>
                <Check size={16} /> Review your options
              </div>
              <div>
                <Check size={16} /> Plan your renewal
              </div>
            </div>
            <div className={styles.reminder}>
              <CalendarClock size={24} />
              <span>
                A little planning.
                <br />
                <strong>A clearer next step.</strong>
              </span>
            </div>
          </div>
        </div>
      </header>

      <section
        className={`container ${styles.section}`}
        aria-labelledby="insurance-options"
      >
        <span className={styles.eyebrow}>START WITH WHAT YOU NEED</span>
        <h2 id="insurance-options">Three ways we can help you get started.</h2>
        <div className={styles.cards}>
          {[
            {
              Icon: ShieldCheck,
              title: "Buying insurance",
              text: "New to the car or reviewing your options? Share the model and how you use it so we can discuss your next steps.",
            },
            {
              Icon: CalendarClock,
              title: "Renewing your policy",
              text: "Have an expiry date coming up? Bring your questions about cover, renewal requirements and the proposed start date.",
            },
            {
              Icon: CarFront,
              title: "Cover for commercial cabs",
              text: "Use your car for passenger trips or corporate duties? Tell us about its commercial use when you enquire.",
            },
          ].map(({ Icon, title, text }) => (
            <article className={styles.card} key={title}>
              <Icon size={30} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
              <a href="#insurance-enquiry">
                Talk to the team <ArrowRight size={16} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section
        className={`container ${styles.checkPanel}`}
        id="check-policy"
        aria-labelledby="check-policy-title"
      >
        <div>
          <span className={styles.eyebrow}>ALREADY HAVE A POLICY?</span>
          <h2 id="check-policy-title">Check your current insurance.</h2>
          <p>
            Open the official VAHAN vehicle-details service to view the
            insurance validity recorded for your vehicle, where available. Keep
            your registration details handy; the portal may ask you to sign in.
          </p>
          <p>
            For complete cover details and the latest renewal confirmation,
            check your insurer’s app, website or policy document. If the vehicle
            record looks out of date, contact your insurer.
          </p>
          <a
            className="btn primary"
            href="https://vahan.parivahan.gov.in/nrservices/faces/user/citizen/citizenlogin.xhtml"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open official VAHAN check{" "}
            <ArrowUpRight size={18} aria-hidden="true" />
            <span className={styles.srOnly}> (opens in a new tab)</span>
          </a>
          <p className={styles.small}>
            This opens a government service. Your policy is not fetched or
            displayed by NCR Wheelz.
          </p>
        </div>
        <div className={styles.checkList}>
          <FileCheck2 size={34} aria-hidden="true" />
          <h3>Have your policy handy?</h3>
          <ul>
            <li>Check the vehicle and policyholder details.</li>
            <li>Review the start and expiry dates for each cover.</li>
            <li>Look at what is included, excluded and payable by you.</li>
            <li>Ask your insurer about anything that is unclear.</li>
          </ul>
        </div>
      </section>

      <section
        className={`container ${styles.enquiryGrid} ${styles.section}`}
        id="insurance-enquiry"
        aria-labelledby="insurance-form-title"
      >
        <div>
          <span className={styles.eyebrow}>LET’S TALK IT THROUGH</span>
          <h2 id="insurance-form-title">Tell us about your insurance needs.</h2>
          <p>
            Send the essentials and our team will follow up using your contact
            details.
          </p>
          <ol className={styles.steps}>
            <li>
              <strong>Share your request</strong>
              <span>
                Choose buying, renewal or help with an existing policy.
              </span>
            </li>
            <li>
              <strong>Discuss the details</strong>
              <span>
                Ask about the insurer, cover, exclusions, premium and next
                steps.
              </span>
            </li>
            <li>
              <strong>Confirm before proceeding</strong>
              <span>
                Check the written terms and cover start date with the insurer.
              </span>
            </li>
          </ol>
          <div className={styles.note}>
            <MessageCircle size={22} aria-hidden="true" />
            <p>
              This is an enquiry service. Any policy, premium or claim decision
              is subject to the insurer’s terms and confirmation.
            </p>
          </div>
        </div>
        <div className={styles.formPanel}>
          <h3>Request an insurance callback</h3>
          <EnquiryForm insurance />
        </div>
      </section>

      <section
        className={`container ${styles.faq}`}
        aria-labelledby="insurance-faq-title"
      >
        <span className={styles.eyebrow}>BEFORE YOU ENQUIRE</span>
        <h2 id="insurance-faq-title">Car insurance questions, answered.</h2>
        {questions.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
        <p className={styles.small}>
          For vehicle-record access, see the{" "}
          <a
            href="https://hpkangra.nic.in/service/know-your-vehicle-detail/"
            target="_blank"
            rel="noopener noreferrer"
          >
            government’s Know Your Vehicle Details page (opens in a new tab)
          </a>
          . For other questions, <Link href="/contact">contact NCR Wheelz</Link>
          .
        </p>
      </section>
    </div>
  );
}
