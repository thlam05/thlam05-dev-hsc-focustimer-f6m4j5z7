import { Home, type LucideIcon } from "lucide-react";

// The app's name, locale and navigation. Every layout reads its links from here, so adding
// a page = adding its route in App.tsx AND an entry below.
// RENAME FIRST: the first UI ticket sets `name` (and `description`) to the product's own
// name. "Scaffold" is a placeholder and must never reach a shipped page.
export const site = {
  name: "Focus Timer",
  description: "A simple focus timer with a task list",
  // Used by lib/format.ts for every date, number and price on screen.
  locale: "en-US",
  currency: "USD",
};

export type NavItem = { title: string; href: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

export const navigation: NavItem[] = [{ title: "Home", href: "/", icon: Home }];
