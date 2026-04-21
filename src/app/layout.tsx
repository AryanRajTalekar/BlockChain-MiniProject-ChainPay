import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";
import { CartProvider } from "@/components/CartProvider";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ChainPay Industrial Supply",
  description: "B2B industrial supply marketplace with blockchain-secured payments",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#09090f] text-white antialiased`}>
        <WalletProvider>
          <CartProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: "#1a1a2e",
                  color: "#e2e8f0",
                  border: "1px solid #2d2d4e",
                  fontSize: "13px",
                },
              }}
            />
            <Navbar />
            <main>{children}</main>
          </CartProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
