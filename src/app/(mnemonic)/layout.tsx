import type { Metadata } from "next";
// Plugin: Med Mnemonic (its own root layout, so its styles never touch the main app)
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/700.css";
import "@fontsource/outfit/900.css";
import "@fontsource/comic-neue/400.css";
import "@fontsource/comic-neue/700.css";
import "./globals.css";
import { ToastProvider } from "@/plugins/mnemonic/components/ui/ToastContext";
import { PluginBackButton } from "@/plugins/back-button";

export const metadata: Metadata = {
  title: "MedMnemonic - UIASS Survival Guide",
  description: "The ultimate survival guide for UIASS medical students.",
};

export default function MnemonicRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className="font-sans antialiased bg-slate-50"
        style={{ ["--font-outfit" as string]: "'Outfit', sans-serif", ["--font-comic-neue" as string]: "'Comic Neue', cursive" }}
      >
        <ToastProvider>
          {children}
        </ToastProvider>
        <PluginBackButton />
      </body>
    </html>
  );
}
