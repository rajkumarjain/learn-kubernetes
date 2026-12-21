import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "./theme-toggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kubernetes Explorer",
  description: "Learn Kubernetes interactively: reconciliation, scheduling, services, rollouts and debugging in hands-on isometric labs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Set the theme before first paint to avoid a flash. Saved choice wins, else the OS preference. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}`,
          }}
        />
      </head>
      <body>
        <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
          <nav className="mx-auto flex max-w-7xl items-center gap-6 px-5 py-3 text-sm">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-100">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-blue-500 bg-slate-900 text-sm font-bold text-slate-50"
              >
                R
              </span>
              Kubernetes Explorer
            </Link>
            <Link href="/" className="text-slate-400 hover:text-slate-50">
              Overview
            </Link>
            <Link href="/labs" className="text-slate-400 hover:text-slate-50">
              Labs
            </Link>
            <Link href="/commands" className="text-slate-400 hover:text-slate-50">
              Commands
            </Link>
            <span className="flex-1" />
            <ThemeToggle />
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
