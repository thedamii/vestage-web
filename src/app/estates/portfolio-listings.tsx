"use client";
import Arrow from "@/app/arrow";
import Link from "next/link";


import { useSyncExternalStore } from "react";
import { EstateCard } from "../homepage-sections";
import type { getEstatesPortfolio } from "@/lib/homepage";
import styles from "./portfolio.module.css";

const availabilityFilters = ["all", "available", "sold-out"] as const;

// Render all cards in the initial HTML, then apply the URL filter after hydration.
function subscribeToFilter(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("vestage:availability", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("vestage:availability", update);
  };
}

const readFilter = () => new URLSearchParams(window.location.search).get("availability");
const initialFilter = () => null;

export default function PortfolioListings({ cards, filters }: Pick<Awaited<ReturnType<typeof getEstatesPortfolio>>, "cards" | "filters">) {
  const query = useSyncExternalStore(subscribeToFilter, readFilter, initialFilter);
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
                if (value !== selected) {
                  window.history.pushState(null, "", href);
                  window.dispatchEvent(new Event("vestage:availability"));
                }
              }}>{filters[value]}</a>;
          })}
        </nav>
        <p className="sr-only" role="status">{visible.length} matching {visible.length === 1 ? "estate" : "estates"}</p>
        {visible.length > 0 ? <div className={styles.grid}>
          {visible.map(card => <EstateCard key={card.number} card={card} onPortfolio />)}
        </div> : <div className={styles.empty}>
          <p>No estates are currently listed as {selected === "sold-out" ? "sold out" : "available"}.</p>
          <Link href={allHref}>{filters.all} <span aria-hidden="true"><Arrow/></span></Link>
        </div>}
      </div>
    </section>
  );
}
