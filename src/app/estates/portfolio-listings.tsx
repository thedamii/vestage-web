"use client";

import { useSearchParams } from "next/navigation";
import { EstateCard } from "../homepage-sections";
import type { getEstatesPortfolio } from "@/lib/homepage";
import styles from "./portfolio.module.css";

const availabilityFilters = ["all", "available", "sold-out"] as const;

export default function PortfolioListings({ cards, filters }: Pick<Awaited<ReturnType<typeof getEstatesPortfolio>>, "cards" | "filters">) {
  const query = useSearchParams().get("availability");
  const selected = availabilityFilters.find(value => value === query) ?? "all";
  const visible = selected === "all" ? cards : cards.filter(card => card.availability === selected);
  const allHref = "/estates#listings";

  return (
    <section id="listings" className={styles.listings} aria-label="Estate listings">
      <div className={styles.inner}>
        <nav className={styles.filters} aria-label="Filter by availability">
          {availabilityFilters.map(value => {
            const href = value === "all" ? allHref : `/estates?availability=${value}#listings`;
            return <a key={value} href={href} aria-current={value === selected ? "true" : undefined}
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                if (value !== selected) window.history.pushState(null, "", href);
              }}>{filters[value]}</a>;
          })}
        </nav>
        <p className="sr-only" role="status">{visible.length} matching {visible.length === 1 ? "estate" : "estates"}</p>
        {visible.length > 0 ? <div className={styles.grid}>
          {visible.map(card => <EstateCard key={card.number} card={card} onPortfolio />)}
        </div> : <div className={styles.empty}>
          <p>No estates are currently listed as {selected === "sold-out" ? "sold out" : "available"}.</p>
          <a href={allHref}>{filters.all} <span aria-hidden="true">→</span></a>
        </div>}
      </div>
    </section>
  );
}
