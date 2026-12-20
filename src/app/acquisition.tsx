import Arrow from "@/app/arrow";
import type { getHomepage } from "@/lib/homepage";
import styles from "./homepage.module.css";

export default function Acquisition({acquisition}:{acquisition:Awaited<ReturnType<typeof getHomepage>>["acquisition"]}){
  return (
        <section id="inspections" className={styles.acquisition} aria-labelledby="acquisition-heading">
          <div>
            <h2 id="acquisition-heading">{acquisition.title}</h2>
            <p>{acquisition.summary}</p>
            <a href={acquisition.href}>{acquisition.label} <span aria-hidden="true"><Arrow/></span></a>
            <ol>{acquisition.steps.map((step, i) => (
              <li key={i}>
                <span aria-hidden="true">0{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.summary}</p>
              </li>
            ))}</ol>
          </div>
        </section>
  );
}
