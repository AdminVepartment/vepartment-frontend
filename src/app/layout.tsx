import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});


export const metadata: Metadata = {
  title: "Vepartment",
  description: "AI-native operating system for modular virtual departments",
  manifest: "/manifest.json",
  themeColor: "#0D0D0F",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Vepartment",
  },
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${ibmPlexSans.variable} ${ibmPlexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem("vepartment-theme");var e=t==="dark"?"dark":t==="system"&&matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light";document.documentElement.classList.remove("light","dark");document.documentElement.classList.add(e)}catch(e){}})()` }} />
        <link rel="apple-touch-icon" href="/images/vepartment-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <script dangerouslySetInnerHTML={{ __html: `if("serviceWorker"in navigator){navigator.serviceWorker.register("/sw.js")}` }} />
      </head>
      <body className="antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
