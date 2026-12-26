import "bootstrap/dist/css/bootstrap.min.css";
import "../Design/globals.css";
import "../Design/public.css";
import "../Design/workspace.css";
import "../Design/utility.css";
import "../Design/route-pages.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "JAC Homes Realty | Find Your Next Home",
  description:
    "Explore property opportunities and send an inquiry to the JAC Homes Realty team.",
  icons: {
    icon: [{ url: "/assets/logo.jpg", type: "image/jpeg" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
