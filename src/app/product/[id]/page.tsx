"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PRODUCTS } from "@/lib/products";
import { useCart } from "@/components/CartProvider";
import { ethers } from "ethers";
import {
  ShoppingCart, ArrowLeft, ShieldCheck, Minus, Plus,
  TruckIcon, Zap, Package2, ChevronRight, AlertCircle
} from "lucide-react";
import toast from "react-hot-toast";

export default function ProductPage() {
  const params = useParams();
  const router = useRouter();
  const { addItem } = useCart();

  const product = PRODUCTS.find(p => p.id === Number(params.id));
  const [qty, setQty] = useState(product?.minOrder ?? 1);

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-zinc-400">Product not found.</p>
        <Link href="/shop" className="text-indigo-400 hover:text-indigo-300 text-sm">
          Back to shop
        </Link>
      </div>
    );
  }

  const totalEth = (Number(product.priceEth) * qty).toFixed(6);
  const totalWei = (BigInt(ethers.parseEther(product.priceEth)) * BigInt(qty)).toString();

  const handleAddToCart = () => {
    addItem(product, qty);
    toast.success(`Added ${qty}x ${product.name} to cart!`);
  };

  const handleBuyNow = () => {
    addItem(product, qty);
    router.push("/checkout");
  };

  const related = PRODUCTS.filter(p => p.category === product.category && p.id !== product.id).slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-zinc-600 mb-6">
        <Link href="/" className="hover:text-zinc-400 transition-colors">Home</Link>
        <ChevronRight size={10} />
        <Link href="/shop" className="hover:text-zinc-400 transition-colors">Shop</Link>
        <ChevronRight size={10} />
        <span className="text-zinc-400">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* Image */}
        <div className="bg-[#111120] border border-white/5 rounded-2xl flex items-center justify-center h-72 text-8xl">
          {product.image}
        </div>

        {/* Info */}
        <div className="space-y-5">
          {/* Category */}
          <div className="flex items-center gap-2">
            <span className="text-xs bg-zinc-800 text-zinc-400 px-2.5 py-1 rounded-full">{product.category}</span>
            <span className="text-xs text-emerald-400">{product.stock.toLocaleString()} units in stock</span>
          </div>

          <h1 className="text-2xl font-bold text-white leading-tight">{product.name}</h1>

          <p className="text-sm text-zinc-400 leading-relaxed">{product.description}</p>

          {/* Price */}
          <div className="bg-[#111120] border border-white/5 rounded-xl p-4">
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-2xl font-bold text-white">{product.priceEth} ETH</span>
              <span className="text-sm text-zinc-500">/ unit</span>
            </div>
            <p className="text-xs text-zinc-600">~${product.priceUsd.toFixed(2)} USD per unit</p>
          </div>

          {/* Quantity selector */}
          <div>
            <label className="text-xs text-zinc-500 uppercase tracking-widest block mb-2">
              Quantity (min: {product.minOrder}, max: {product.maxOrder})
            </label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQty(q => Math.max(product.minOrder, q - product.minOrder))}
                className="w-9 h-9 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-all"
              >
                <Minus size={14} />
              </button>
              <input
                type="number"
                min={product.minOrder}
                max={product.maxOrder}
                step={1}
                value={qty}
                onChange={e => {
                  const v = Number(e.target.value);
                  if (v >= product.minOrder && v <= product.maxOrder) setQty(v);
                }}
                className="w-20 text-center bg-[#111120] border border-white/10 rounded-lg py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => setQty(q => Math.min(product.maxOrder, q + product.minOrder))}
                className="w-9 h-9 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-all"
              >
                <Plus size={14} />
              </button>
              <span className="text-xs text-zinc-600">units</span>
            </div>
          </div>

          {/* Total */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-zinc-400">Order total</span>
              <span className="text-lg font-bold text-white">{totalEth} ETH</span>
            </div>
            <p className="text-[10px] text-zinc-600 text-right">
              Locked in smart contract escrow at checkout
            </p>
            <p className="text-[10px] text-zinc-600 text-right font-mono mt-0.5">
              {totalWei} wei
            </p>
          </div>

          {/* Escrow notice */}
          <div className="flex items-start gap-2.5 bg-amber-500/5 border border-amber-500/15 rounded-xl p-3">
            <AlertCircle size={14} className="text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-zinc-400 leading-relaxed">
              Payment is locked in an Ethereum escrow contract. ETH is released to the supplier only after each batch delivery is confirmed on-chain.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleAddToCart}
              className="flex-1 flex items-center justify-center gap-2 bg-white/5 border border-white/10 hover:bg-white/10 py-3 rounded-xl text-sm font-semibold text-white transition-all"
            >
              <ShoppingCart size={16} />
              Add to Cart
            </button>
            <button
              onClick={handleBuyNow}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 py-3 rounded-xl text-sm font-semibold text-white transition-all shadow-lg shadow-indigo-500/20"
            >
              <Zap size={16} />
              Buy Now
            </button>
          </div>
        </div>
      </div>

      {/* Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
        <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
            <Package2 size={14} className="text-indigo-400" /> Specifications
          </h2>
          <div className="space-y-2">
            {Object.entries(product.specs).map(([k, v]) => (
              <div key={k} className="flex justify-between items-center py-1.5 border-b border-white/4">
                <span className="text-xs text-zinc-500">{k}</span>
                <span className="text-xs font-medium text-zinc-200">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
            <ShieldCheck size={14} className="text-emerald-400" /> Blockchain Guarantee
          </h2>
          <div className="space-y-3">
            {[
              { icon: <ShieldCheck size={14} className="text-emerald-400" />, text: "Full payment locked in Ethereum escrow before dispatch" },
              { icon: <TruckIcon size={14} className="text-sky-400" />, text: "Supplier confirms each delivery on-chain to release funds" },
              { icon: <Zap size={14} className="text-amber-400" />, text: "Automatic pro-rated payment release per batch" },
              { icon: <Package2 size={14} className="text-indigo-400" />, text: "Cancel anytime — undelivered portion refunded instantly" },
            ].map(({ icon, text }, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">{icon}</div>
                <p className="text-xs text-zinc-400 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Related Products</h2>
            <Link href="/shop" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              View all <ArrowLeft size={10} className="rotate-180" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map(p => (
              <Link
                key={p.id}
                href={`/product/${p.id}`}
                className="bg-[#111120] border border-white/5 hover:border-indigo-500/30 rounded-2xl p-4 transition-all"
              >
                <div className="text-4xl mb-3">{p.image}</div>
                <h3 className="text-sm font-semibold text-white mb-1">{p.name}</h3>
                <p className="text-xs text-indigo-400 font-medium">{p.priceEth} ETH / unit</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
