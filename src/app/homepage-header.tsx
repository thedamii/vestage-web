"use client";

import Arrow from "@/app/arrow";
import { sharedHref } from "@/lib/shared-href";
import SocialLinks from "./social-links";
import BrandLogo from "./brand-logo";
import EstateImage from "./estate-image";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { getHomepage } from "@/lib/homepage";
import styles from "./homepage.module.css";

type HeaderContent = Awaited<ReturnType<typeof getHomepage>>["header"];

function subscribeToScroll(update: () => void) {
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("scrollend", update);
  window.addEventListener("pageshow", update);
  return () => {
    window.removeEventListener("scroll", update);
    window.removeEventListener("scrollend", update);
    window.removeEventListener("pageshow", update);
  };
}

// Distance from the top of the document at which the header becomes frosted.
const HEADER_SCROLL_THRESHOLD = 20;
const headerStyle = { "--header-scroll-threshold": `${HEADER_SCROLL_THRESHOLD}px` } as CSSProperties;
const readScrollState = () => window.scrollY >= HEADER_SCROLL_THRESHOLD ? "true" : "false";

export default function HomepageHeader({ header, solidTop = false, onPortfolio = false, darkHero = !onPortfolio }: { header: HeaderContent; solidTop?: boolean; onPortfolio?: boolean; darkHero?: boolean }) {
  const scrolled = useSyncExternalStore(subscribeToScroll, readScrollState, () => "pending");
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const estatesRef = useRef<HTMLDetailsElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const openedByHover = useRef(false);
  const menu = header.menu;

  function alignFlyout() {
    const menu = estatesRef.current;
    const panel = flyoutRef.current;
    if (!menu?.open || !panel) return;
    const trigger = menu.getBoundingClientRect();
    const width = panel.offsetWidth;
    const left = Math.max(12, Math.min(trigger.left + (trigger.width - width) / 2, document.documentElement.clientWidth - width - 12));
    panel.style.setProperty("--flyout-left", `${left - trigger.left}px`);
  }

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node) {
        if (!headerRef.current?.contains(event.target)) setMenuOpen(false);
        if (!estatesRef.current?.contains(event.target) && estatesRef.current) estatesRef.current.open = false;
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (estatesRef.current?.open) {
          estatesRef.current.open = false;
          estatesRef.current.querySelector("summary")?.focus();
        } else if (menuOpen) {
          setMenuOpen(false);
          toggleRef.current?.focus();
        }
      }
    }
    const desktop = window.matchMedia("(min-width: 961px)");
    const close = () => {
      setMenuOpen(false);
      if (estatesRef.current) estatesRef.current.open = false;
    };
    desktop.addEventListener("change", close);
    window.addEventListener("resize", alignFlyout);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      desktop.removeEventListener("change", close);
      window.removeEventListener("resize", alignFlyout);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header ref={headerRef} className={styles.header} style={headerStyle} data-solid-top={solidTop} data-frosted={scrolled} data-dark-hero={darkHero}>
      <div className={styles.headerInner}>
        <a href={menu.home.href} data-site-home="" className={styles.wordmark} aria-label={`${header.wordmark} home`} onClick={() => setMenuOpen(false)}>
          <BrandLogo src={header.logo} className={styles.darkLogo} />
          <BrandLogo src={header.heroLogo} className={styles.lightLogo} />
        </a>
        <button ref={toggleRef} className={styles.menuToggle} type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen} aria-controls="homepage-navigation"
          onClick={() => {
            if (estatesRef.current) estatesRef.current.open = false;
            setMenuOpen(!menuOpen);
          }}>
          <span /><span />
        </button>
        <nav id="homepage-navigation" aria-label="Main navigation" className={styles.navigation}
          data-open={menuOpen} onClick={event => {
            if (event.target instanceof Element && event.target.closest("a")) {
              setMenuOpen(false);
              if (estatesRef.current) estatesRef.current.open = false;
            }
          }}>
          <a href={menu.home.href}>{menu.home.label}</a>
          <a href={menu.about.href}>{menu.about.label}</a>
          <details ref={estatesRef} className={styles.estateMenu}
            onPointerEnter={event => {
              if (event.pointerType === "mouse" && !event.currentTarget.open && window.matchMedia("(min-width: 961px)").matches) {
                openedByHover.current = true;
                event.currentTarget.open = true;
                alignFlyout();
              }
            }}
            onPointerLeave={event => {
              if (event.pointerType === "mouse" && window.matchMedia("(min-width: 961px)").matches &&
                  !event.currentTarget.querySelector(":focus-visible")) event.currentTarget.open = false;
            }}
            onToggle={event => {
              if (event.currentTarget.open) alignFlyout();
              else openedByHover.current = false;
            }}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}>
            <summary onClick={event => {
              // A mouse click immediately following hover should keep the disclosure open.
              if (event.detail && openedByHover.current && estatesRef.current?.open) event.preventDefault();
              openedByHover.current = false;
            }}>
              {header.estatesMenuLabel}
              <svg className={styles.estateCaret} viewBox="0 0 16 16" aria-hidden="true">
                <path d="m3.5 6 4.5 4 4.5-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <div className={styles.estateFlyout} ref={flyoutRef}>
              <div className={styles.estatePanel}>
                <div className={styles.estateMenuLinks}>
                  {header.estateLinks.slice(0, 4).map((link, i) => (
                    <a key={i} href={sharedHref(link.href, onPortfolio)} className={styles.estateTile}>
                      <span className={styles.estateThumb} aria-hidden="true">
                        {link.image ? <EstateImage image={{ url: link.image, srcSet: link.srcSet, alt: "" }} sizes="64px" />
                          : link.label.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("")}
                      </span>
                      <span className={styles.estateText}>
                        <strong><i aria-hidden="true" data-stock={link.availability} />{link.label}</strong>
                        {link.status && <span className="sr-only">{link.status}. </span>}
                        <small>{link.summary}</small>
                      </span>
                    </a>
                  ))}
                </div>
                <div className={styles.estateMenuFooter}>
                  <span>{header.estateNote}</span>
                  {header.collection && <a href={sharedHref(header.collection.href, onPortfolio)}>{header.collection.label} <span aria-hidden="true"><Arrow/></span></a>}
                </div>
              </div>
            </div>
          </details>
          {[menu.portfolio, menu.blog, menu.contact].map(link => <a key={link.label} href={sharedHref(link.href, onPortfolio)}>{link.label}</a>)}
          <a href={menu.cta.href} className={styles.headerButton}>{menu.cta.label}<span aria-hidden="true"><Arrow diagonal/></span></a>
          <div className={styles.mobileSocial}><SocialLinks links={header.socials} /></div>
        </nav>
      </div>
    </header>
  );
}
