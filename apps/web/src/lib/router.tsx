// The one place the app shell touches the router.
import { Link as WouterLink } from "wouter";
import type { ComponentProps } from "react";

export function Link({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  return <WouterLink href={href} {...props} />;
}
