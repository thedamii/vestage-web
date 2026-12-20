import Arrow from "@/app/arrow";
import type { getEstatesPortfolio } from "@/lib/homepage";
import styles from "./portfolio.module.css";

type Process = Pick<Awaited<ReturnType<typeof getEstatesPortfolio>>, "processTitle" | "processSummary" | "processLink" | "steps">;

export default function AcquisitionProcess({ page }: { page: Process }) {
  return (
    <section className={styles.process} id="acquisition-process" aria-labelledby="process-title">
      <div className={styles.inner}>
        <h2 id="process-title">{page.processTitle}</h2>
        <p className={styles.summary}>{page.processSummary}</p>
        {page.processLink && <a className={styles.button} href={page.processLink.href}>{page.processLink.label} <span aria-hidden="true"><Arrow/></span></a>}
        <ol className={styles.steps}>{page.steps.map((step, index) => <li key={index}>
          <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <h3>{step.title}</h3><p>{step.summary}</p>
        </li>)}</ol>
      </div>
    </section>
  );
}
