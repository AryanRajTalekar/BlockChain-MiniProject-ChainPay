"use client";

import { useState } from "react";
import Link from "next/link";
import { PRODUCTS, CATEGORIES } from "@/lib/products";
import { useCart } from "@/components/CartProvider";
import { Search, ShoppingCart, ArrowRight, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

export default function ShopPage() {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const { addItem } = useCart();
  const [added, setAdded] = useState<number | null>(null);

  const filtered = PRODUCTS.filter(p => {
    const matchCat = category === "All" || p.category === category;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchSearch;
  });

  const handleQuickAdd = (p: typeof PRODUCTS[0]) => {
    addItem(p, p.minOrder);
    setAdded(p.id);
    toast.success(`Added ${p.minOrder}x ${p.name} to cart`);
    setTimeout(() => setAdded(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Industrial Supplies</h1>
        <p className="text-zinc-500 text-sm">
          {filtered.length} products available · Prices in ETH · Min order quantities apply
        </p>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search products, categories, tags…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#111120] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                category === cat
                  ? "bg-indigo-600 text-white"
                  : "bg-[#111120] border border-white/10 text-zinc-400 hover:text-white hover:border-white/20"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-zinc-600">
          <p className="text-lg mb-1">No products found</p>
          <p className="text-sm">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(product => (
            <div
              key={product.id}
              className="bg-[#111120] border border-white/5 hover:border-white/10 rounded-2xl overflow-hidden transition-all duration-200 flex flex-col"
            >
              {/* Image */}
              <Link href={`/product/${product.id}`} className="block">
                <div className="h-40 bg-white/3 flex items-center justify-center text-6xl hover:bg-white/5 transition-colors cursor-pointer">
                  {product.image}
                </div>
              </Link>

              <div className="p-4 flex flex-col flex-1">
                {/* Category + stock */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                    {product.category}
                  </span>
                  <span className="text-[10px] text-emerald-400">{product.stock.toLocaleString()} in stock</span>
                </div>

                {/* Name */}
                <Link href={`/product/${product.id}`}>
                  <h3 className="text-sm font-semibold text-white hover:text-indigo-300 transition-colors mb-1.5 leading-snug">
                    {product.name}
                  </h3>
                </Link>

                <p className="text-xs text-zinc-500 mb-3 leading-relaxed flex-1 line-clamp-2">
                  {product.description}
                </p>

                {/* Tags */}
                <div className="flex gap-1 mb-3 flex-wrap">
                  {product.tags.slice(0, 3).map(tag => (
                    <span key={tag} className="text-[10px] text-zinc-600 border border-white/5 px-2 py-0.5 rounded-full">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Price + Actions */}
                <div className="border-t border-white/5 pt-3 mt-auto">
                  <div className="flex items-end justify-between mb-3">
                    <div>
                      <p className="text-base font-bold text-white">{product.priceEth} ETH</p>
                      <p className="text-[10px] text-zinc-600">min order: {product.minOrder} units</p>
                    </div>
                    <p className="text-xs text-zinc-600">~${product.priceUsd.toFixed(2)}/unit</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleQuickAdd(product)}
                      disabled={added === product.id}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 disabled:bg-emerald-500/20 disabled:border-emerald-500/30 py-2 rounded-xl text-xs font-medium text-indigo-300 disabled:text-emerald-300 transition-all"
                    >
                      {added === product.id ? (
                        <><CheckCircle2 size={12} /> Added!</>
                      ) : (
                        <><ShoppingCart size={12} /> Quick Add</>
                      )}
                    </button>
                    <Link
                      href={`/product/${product.id}`}
                      className="flex items-center justify-center gap-1 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded-xl text-xs text-zinc-400 hover:text-white transition-all"
                    >
                      Details <ArrowRight size={10} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
