import type { Metadata } from "next";
import "@radix-ui/themes/styles.css";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Auralis Studio - The Infinite AI Creation Canvas",
  description:
    "Create images, videos and stories on an infinite AI canvas and node workflow. A premium multimodal AI creation workspace for creators, designers and video teams.",
  keywords: ["AI canvas", "node workflow", "AI video", "image generation", "creative studio"],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
