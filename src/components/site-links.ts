/** Where the header and the footer lead. One list, so they cannot disagree. */
export const PRODUCT_LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/example", label: "Example report" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#questions", label: "FAQ" },
] as const;

export const HELP_LINKS = [
  { href: "/reports", label: "Your reports" },
  { href: "/contact", label: "Contact" },
] as const;

export const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms and refunds" },
] as const;
