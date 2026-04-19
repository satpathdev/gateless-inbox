import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "Satoshi's Inbox - paywalled 2009 email",
  description:
    "A retro inbox of fictional emails from Satoshi's 2009 drafts folder. Each email opens for 21 sats over Lightning via any NWC wallet. Built with @satpath/gateless.",
  openGraph: {
    title: "Satoshi's Inbox",
    description:
      "A retro inbox of fictional 2009 emails, paywalled with Lightning. Pay 21 sats to open each one via any NWC wallet. Built with @satpath/gateless.",
    type: "website",
    siteName: "Satoshi's Inbox",
  },
  twitter: {
    card: "summary",
    title: "Satoshi's Inbox",
    description:
      "Retro 2009 emails paywalled with Lightning. 21 sats per open via any NWC wallet. Built with @satpath/gateless.",
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}): React.JSX.Element {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
