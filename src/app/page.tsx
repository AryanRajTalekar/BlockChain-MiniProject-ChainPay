"use client";

import Link from "next/link";
import { useWallet } from "@/components/WalletProvider";
import { PRODUCTS } from "@/lib/products";
import { ShieldCheck, Zap, TruckIcon, ArrowRight, Package2, ChevronRight } from "lucide-react";

export default function HomePage() {
  const { account, connectWallet, connecting } = useWallet();

  const featured = PRODUCTS.slice(0, 3);

  return (
    <div className="min-h-screen">

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        {/* Grid background */}
        <div className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)",
            backgroundSize: "60px 60px"
          }}
        />
        {/* Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 pt-24 pb-32">
          {/* Badge */}
          <div className="flex justify-center mb-6">
            <span className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs px-4 py-1.5 rounded-full">
              <ShieldCheck size={12} />
              Powered by Ethereum Smart Contracts
            </span>
          </div>

          <h1 className="text-center text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Industrial Supplies,<br />
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              Blockchain Secured
            </span>
          </h1>

          <p className="text-center text-zinc-400 text-base max-w-xl mx-auto mb-10">
            Order industrial parts with trustless escrow payments. Funds release automatically 
            only when deliveries are confirmed on-chain — no middlemen, no disputes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/shop"
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all shadow-lg shadow-indigo-500/20"
            >
              <Package2 size={16} />
              Browse Products
              <ArrowRight size={14} />
            </Link>

            {!account && (
              <button
                onClick={connectWallet}
                disabled={connecting}
                className="flex items-center gap-2 bg-white/5 border border-white/10 hover:bg-white/10 px-6 py-3 rounded-xl text-sm font-semibold text-zinc-300 transition-all"
              >
                Connect Wallet
              </button>
            )}
          </div>

          {/* Stats bar */}
          <div className="mt-16 grid grid-cols-3 gap-4 max-w-lg mx-auto">
            {[
              { label: "Products", value: "6+" },
              { label: "Network", value: "Sepolia" },
              { label: "Escrow", value: "On-chain" },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="text-xl font-bold text-white">{value}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-white mb-2">How It Works</h2>
          <p className="text-zinc-500 text-sm">Blockchain-secured supply chain finance in 4 steps</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { icon: <Package2 size={20} />, title: "Browse & Order", desc: "Select industrial products and quantity. Connect your MetaMask wallet.", color: "text-indigo-400", bg: "bg-indigo-500/10" },
            { icon: <ShieldCheck size={20} />, title: "Funds in Escrow", desc: "Full payment locks in the smart contract. No one can access it yet.", color: "text-amber-400", bg: "bg-amber-500/10" },
            { icon: <TruckIcon size={20} />, title: "Supplier Delivers", desc: "Supplier confirms each delivery batch on-chain via their dashboard.", color: "text-sky-400", bg: "bg-sky-500/10" },
            { icon: <Zap size={20} />, title: "Auto Payment", desc: "Contract releases ETH to supplier per batch. Remaining stays locked.", color: "text-emerald-400", bg: "bg-emerald-500/10" },
          ].map((step, i) => (
            <div key={i} className="relative bg-[#111120] border border-white/5 rounded-2xl p-5">
              <div className={`w-10 h-10 ${step.bg} ${step.color} rounded-xl flex items-center justify-center mb-4`}>
                {step.icon}
              </div>
              <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-1">Step {i + 1}</div>
              <h3 className="text-sm font-semibold text-white mb-1.5">{step.title}</h3>
              <p className="text-xs text-zinc-500 leading-relaxed">{step.desc}</p>
              {i < 3 && (
                <div className="hidden md:block absolute top-8 -right-3 z-10">
                  <ChevronRight size={16} className="text-zinc-600" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured Products ── */}
      <section className="max-w-7xl mx-auto px-6 py-8 pb-20">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white">Featured Products</h2>
            <p className="text-zinc-500 text-xs mt-0.5">Top industrial supplies available now</p>
          </div>
          <Link href="/shop" className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 text-xs transition-colors">
            View all <ArrowRight size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featured.map(product => (
            <Link
              key={product.id}
              href={`/product/${product.id}`}
              className="group bg-[#111120] border border-white/5 hover:border-indigo-500/30 rounded-2xl p-5 transition-all duration-200"
            >
              {/* Image placeholder */}
              <div className="w-full h-32 bg-white/3 rounded-xl flex items-center justify-center text-5xl mb-4">
                {product.image}
              </div>

              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="text-sm font-semibold text-white leading-snug">{product.name}</h3>
                <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full shrink-0">
                  {product.category}
                </span>
              </div>

              <p className="text-xs text-zinc-500 mb-3 line-clamp-2">{product.description}</p>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{product.priceEth} ETH</p>
                  <p className="text-[10px] text-zinc-600">per unit · min {product.minOrder}</p>
                </div>
                <span className="text-indigo-400 group-hover:text-indigo-300 transition-colors">
                  <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="bg-gradient-to-r from-indigo-600/20 to-violet-600/20 border border-indigo-500/20 rounded-2xl p-8 text-center">
          <h2 className="text-xl font-bold text-white mb-2">Are you a supplier?</h2>
          <p className="text-zinc-400 text-sm mb-5">
            Confirm deliveries and receive automatic ETH payments directly to your wallet — no invoicing needed.
          </p>
          <Link
            href="/supplier"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
          >
            <TruckIcon size={14} />
            Supplier Dashboard
            <ChevronRight size={12} />
          </Link>
        </div>
      </section>
    </div>
  );
}
