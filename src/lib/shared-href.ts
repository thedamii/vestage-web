// Shared navigation and card fields are edited on Home; resolve their section links on the portfolio.
export function sharedHref(href: string, onPortfolio: boolean) {
  if (!onPortfolio || !href.startsWith("#")) return href;
  if (href === "#estates") return "/estates#listings";
  if (/^#estate-\d+$/.test(href)) return `/estates${href}`;
  return `/${href}`;
}
