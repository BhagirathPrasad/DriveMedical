import type { Metadata } from "next";
import { Inter } from "next/font/google";
import ThemeRegistry from "@/theme/ThemeRegistry";
import Navbar from "@/components/Navbar";
import Box from "@mui/material/Box";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CampusNotify — Campus Notification Platform",
  description:
    "Real-time campus notifications for Placements, Results, and Events. Stay updated with the most important updates, filtered by priority.",
  keywords: "campus notifications, placements, results, events, priority inbox",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={inter.className} style={{ margin: 0 }}>
        <ThemeRegistry>
          <Box
            sx={{
              minHeight: "100vh",
              background:
                "radial-gradient(ellipse at 20% 20%, rgba(108,99,255,0.08) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(255,107,107,0.05) 0%, transparent 60%), #0A0A1A",
            }}
          >
            <Navbar />
            <Box component="main" sx={{ maxWidth: 900, mx: "auto", px: { xs: 2, sm: 3 }, py: 4 }}>
              {children}
            </Box>
          </Box>
        </ThemeRegistry>
      </body>
    </html>
  );
}
