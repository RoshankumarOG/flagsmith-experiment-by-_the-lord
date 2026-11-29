import "@/styles/globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Switchyard — Feature rollout studio",
  description:
    "Preview feature flag targeting, inspect individual experiences, and rehearse a release before shipping.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-type="software">
      <body>{children}</body>
    </html>
  );
}
