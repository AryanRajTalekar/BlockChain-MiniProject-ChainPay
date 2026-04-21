"use client";

import Link from "next/link";
import { useWallet } from "./WalletProvider";
import { useCart } from "./CartProvider";
import { ShoppingCart, Wallet, Package2, Truck, ChevronRight } from "lucide-react";

export default function Navbar() {
  const { account, connecting, connectWallet } = useWallet();
  const { totalItems } = useCart();

  const short = (addr: string) => `${addr.slice(0, 6)}…${addr.slice(-4)}`;

  return (
    <nav className="sticky top-0 z-50 bg-[#09090f]/95 backdrop-blur border-b border-white/5 px-6 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white">
            <Package2 size={16} />
          </div>
          <div>
            <span className="text-sm font-bold text-white tracking-tight">ChainPay</span>
            <span className="text-[10px] text-zinc-500 block -mt-0.5 tracking-widest uppercase">Industrial Supply</span>
          </div>
        </Link>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-6">
          <Link href="/" className="text-xs text-zinc-400 hover:text-white transition-colors">Home</Link>
          <Link href="/shop" className="text-xs text-zinc-400 hover:text-white transition-colors">Shop</Link>
          <Link href="/track" className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1">
            <span>Track Order</span>
          </Link>
          <Link href="/supplier" className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1">
            <Truck size={11} />
            <span>Supplier</span>
          </Link>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Cart */}
          <Link href="/checkout" className="relative p-2 rounded-lg hover:bg-white/5 transition-colors">
            <ShoppingCart size={16} className="text-zinc-400" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-indigo-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center">
                {totalItems > 9 ? "9+" : totalItems}
              </span>
            )}
          </Link>

          {/* Wallet */}
          {account ? (
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-xs font-mono text-zinc-300">{short(account)}</span>
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded-full">Sepolia</span>
            </div>
          ) : (
            <button
              onClick={connectWallet}
              disabled={connecting}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all"
            >
              <Wallet size={12} />
              {connecting ? "Connecting…" : "Connect"}
              <ChevronRight size={10} />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
