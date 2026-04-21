"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ethers } from "ethers";
import { useCart } from "@/components/CartProvider";
import { useWallet } from "@/components/WalletProvider";
import { saveOrder } from "@/lib/contract";
import {
  ShoppingCart, Trash2, Wallet, ShieldCheck, ChevronRight,
  Zap, AlertCircle, Minus, Plus, ExternalLink, Copy, Check
} from "lucide-react";
import toast from "react-hot-toast";


const SUPPLIER_ADDRESS = "0x3942AD99E07891531727F48F83EE2daaa09EFB53";

export default function CheckoutPage() {
  const { items, removeItem, updateQty, clearCart, totalEth } = useCart();
  const { account, deployEscrow, connectWallet, connecting } = useWallet();
  const router = useRouter();
  const [placing, setPlacing] = useState(false);
  const [successData, setSuccessData] = useState<{ txHash: string; contractAddress: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Contract supports single-product orders
  const cartItem = items[0] ?? null;

  const handlePlaceOrder = async () => {
    if (!account || !cartItem) return;
    if (items.length > 1) {
      toast.error("Current contract supports single-product orders. Please order one product at a time.");
      return;
    }

    try {
      setPlacing(true);

      // Step 1: Deploy a fresh escrow contract for this order
      toast.loading("Deploying new escrow contract…", { id: "order" });
      const freshContract = await deployEscrow(SUPPLIER_ADDRESS);
      const contractAddress = await freshContract.getAddress();

      // Step 2: Call createOrder on the new contract
      const qty = BigInt(cartItem.quantity);
      const pricePerUnit = ethers.parseEther(cartItem.product.priceEth);
      const totalValue = qty * pricePerUnit;

      toast.loading("Confirm order transaction in MetaMask…", { id: "order" });
      const tx = await freshContract.createOrder(qty, pricePerUnit, { value: totalValue });

      toast.loading("Waiting for confirmation…", { id: "order" });
      await tx.wait();

      // Step 3: Save order to localStorage for tracking
      saveOrder({
        contractAddress,
        txHash: tx.hash,
        productName: cartItem.product.name,
        quantity: cartItem.quantity,
        totalEth: totalEth.toFixed(6),
        placedAt: Date.now(),
      });

      clearCart();
      setSuccessData({ txHash: tx.hash, contractAddress });
      toast.success("Order placed! Funds locked in escrow.", { id: "order" });
    } catch (err: unknown) {
      const msg = (err as Error).message || "Transaction failed";
      toast.error(msg.slice(0, 120), { id: "order" });
    } finally {
      setPlacing(false);
    }
  };

  const copyAddress = () => {
    if (!successData) return;
    navigator.clipboard.writeText(successData.contractAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Success State ──────────────────────────────────────────────────────────
  if (successData) {
    return (
      <div className="max-w-lg mx-auto px-6 py-16 text-center">
        <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <ShieldCheck size={28} className="text-emerald-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Order Placed!</h1>
        <p className="text-zinc-400 text-sm mb-6">
          A fresh escrow contract was deployed for your order. Payment is locked and will be released to the supplier as deliveries are confirmed.
        </p>

        {/* Contract Address */}
        <div className="bg-[#111120] border border-white/5 rounded-xl p-4 text-left mb-3">
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Your Order Contract Address</p>
          <div className="flex items-center gap-2">
            <a
              href={`https://sepolia.etherscan.io/address/${successData.contractAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-mono text-indigo-400 hover:text-indigo-300 flex-1 break-all"
            >
              {successData.contractAddress}
            </a>
            <button onClick={copyAddress} className="shrink-0 text-zinc-500 hover:text-white transition-colors">
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-zinc-600 mt-1">Save this address to track your order</p>
        </div>

        {/* TX Hash */}
        <div className="bg-[#111120] border border-white/5 rounded-xl p-4 text-left mb-6">
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Transaction Hash</p>
          <a
            href={`https://sepolia.etherscan.io/tx/${successData.txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1 break-all"
          >
            {successData.txHash} <ExternalLink size={10} className="shrink-0" />
          </a>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => router.push("/track")}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
          >
            Track Order
          </button>
          <Link
            href="/shop"
            className="flex-1 bg-white/5 border border-white/10 hover:bg-white/10 py-2.5 rounded-xl text-sm font-semibold text-zinc-300 text-center transition-all"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  // ── Empty Cart ─────────────────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ShoppingCart size={24} className="text-zinc-500" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Your cart is empty</h1>
        <p className="text-zinc-500 text-sm mb-6">Add some industrial supplies to get started.</p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
        >
          Browse Products <ChevronRight size={14} />
        </Link>
      </div>
    );
  }

  // ── Checkout ───────────────────────────────────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1">Checkout</h1>
        <p className="text-zinc-500 text-sm">Review your order and lock payment in escrow</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest">Cart Items</h2>
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="bg-[#111120] border border-white/5 rounded-xl p-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-white/3 rounded-xl flex items-center justify-center text-3xl shrink-0">
                  {product.image}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/product/${product.id}`} className="text-sm font-semibold text-white hover:text-indigo-300 transition-colors leading-snug">
                      {product.name}
                    </Link>
                    <button
                      onClick={() => removeItem(product.id)}
                      className="text-zinc-600 hover:text-rose-400 transition-colors shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-600 mb-2">{product.category}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQty(product.id, Math.max(product.minOrder, quantity - product.minOrder))}
                        className="w-6 h-6 bg-white/5 border border-white/10 rounded flex items-center justify-center text-zinc-400 hover:text-white transition-all"
                      >
                        <Minus size={10} />
                      </button>
                      <span className="text-sm font-medium text-white w-8 text-center">{quantity}</span>
                      <button
                        onClick={() => updateQty(product.id, Math.min(product.maxOrder, quantity + product.minOrder))}
                        className="w-6 h-6 bg-white/5 border border-white/10 rounded flex items-center justify-center text-zinc-400 hover:text-white transition-all"
                      >
                        <Plus size={10} />
                      </button>
                      <span className="text-[10px] text-zinc-600">units</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">
                        {(Number(product.priceEth) * quantity).toFixed(6)} ETH
                      </p>
                      <p className="text-[10px] text-zinc-600">{product.priceEth} × {quantity}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Multi-item notice */}
          {items.length > 1 && (
            <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/15 rounded-xl p-3">
              <AlertCircle size={14} className="text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-400">
                The smart contract processes one product per order. Please remove extra items or place separate orders.
              </p>
            </div>
          )}

          {/* How it works */}
          <div className="flex items-start gap-2 bg-indigo-500/5 border border-indigo-500/15 rounded-xl p-3">
            <ShieldCheck size={14} className="text-indigo-400 shrink-0 mt-0.5" />
            <p className="text-xs text-zinc-400">
              Each order deploys a <span className="text-indigo-300 font-medium">fresh escrow contract</span> on Sepolia. No more "Order already exists" errors — every order is fully isolated.
            </p>
          </div>
        </div>

        {/* Order Summary + Payment */}
        <div className="space-y-4">
          <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-zinc-300 mb-4">Order Summary</h2>
            <div className="space-y-2 mb-4">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="flex justify-between text-xs">
                  <span className="text-zinc-500 truncate mr-2">{product.name} ×{quantity}</span>
                  <span className="text-zinc-300 shrink-0">{(Number(product.priceEth) * quantity).toFixed(6)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-white/5 pt-3 flex justify-between items-baseline">
              <span className="text-sm text-zinc-400">Total</span>
              <div className="text-right">
                <p className="text-lg font-bold text-white">{totalEth.toFixed(6)} ETH</p>
                <p className="text-[10px] text-zinc-600">Locked in escrow</p>
              </div>
            </div>
          </div>

          <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <ShieldCheck size={11} className="text-emerald-400" /> How Escrow Works
            </h2>
            <ol className="space-y-2">
              {[
                "A new escrow contract is deployed for your order",
                "Your ETH is sent directly to that contract",
                "Supplier confirms deliveries in batches on-chain",
                "ETH auto-releases per delivered batch",
                "Cancel anytime for a refund on undelivered goods",
              ].map((s, i) => (
                <li key={i} className="flex gap-2 text-[11px] text-zinc-500">
                  <span className="text-indigo-400 font-bold shrink-0">{i + 1}.</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>

          {!account ? (
            <button
              onClick={connectWallet}
              disabled={connecting}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 py-3 rounded-xl text-sm font-semibold text-white transition-all"
            >
              <Wallet size={15} />
              {connecting ? "Connecting…" : "Connect Wallet to Pay"}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-xs font-mono text-zinc-300">{account.slice(0, 6)}…{account.slice(-4)}</span>
                <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded-full ml-auto">Sepolia</span>
              </div>
              <button
                onClick={handlePlaceOrder}
                disabled={placing || items.length > 1}
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed py-3 rounded-xl text-sm font-semibold text-white transition-all shadow-lg shadow-emerald-500/20"
              >
                <Zap size={15} />
                {placing ? "Deploying & Confirming…" : `Lock ${totalEth.toFixed(6)} ETH in Escrow`}
              </button>
              <p className="text-[10px] text-zinc-600 text-center">
                2 MetaMask confirmations required: deploy + createOrder
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
