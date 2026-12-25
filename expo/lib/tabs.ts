import type { TabAction } from "@/components/tab-action-shared";

// The tab list both layouts map over.
export const tabs = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "calendar", title: "Calendar", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today" },
  { name: "insights", title: "Insights", sf: { default: "chart.bar", selected: "chart.bar.fill" }, md: "bar_chart" },
  { name: "goals", title: "Goals", sf: { default: "flag", selected: "flag.fill" }, md: "flag" },
] as const;

// The bar is dark in both appearances, so its colours are fixed.
export const bar = { background: "#121714", idle: "#aeb8b2", selected: "#ffffff" } as const;
export const accent = "#34c98a";
export const accentTint = "#1f4433";

export const tabAction: TabAction = { title: "Add expense", sf: "plus", md: "add", web: "add", href: "/expense" };
