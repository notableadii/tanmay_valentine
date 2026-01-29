import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AudioProvider } from "./AudioContext";
import Preloader from "./Preloader";

const theSeasons = localFont({
  src: "../public/The Seasons Regular.ttf",
  variable: "--font-seasons",
});

const articulat = localFont({
  src: "../public/ArticulatCF-Regular.ttf",
  variable: "--font-articulat",
});

export const metadata: Metadata = {
  title: "Will You Be My Valentine",
  description: "",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${theSeasons.variable} ${articulat.variable} antialiased`}>
        <Preloader>
          <AudioProvider>
            {children}
          </AudioProvider>
        </Preloader>
      </body>
    </html>
  );
}
