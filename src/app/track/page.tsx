"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ethers } from "ethers";
import { useWallet } from "@/components/WalletProvider";
import { loadOrders, type SavedOrder } from "@/lib/contract";
import {
  Activity, RefreshCw, ShieldCheck, TruckIcon, XCircle,
  Package2, ExternalLink, AlertCircle, Wallet, ChevronDown,
  Clock, Search
} from "lucide-react";
import toast from "react-hot-toast";

type OrderStatus = "None" | "Created" | "PartiallyDelivered" | "FullyDelivered" | "Cancelled";

const STATUS_LABELS: Record<number, OrderStatus> = {
  0: "None",
  1: "Created",
  2: "PartiallyDelivered",
  3: "FullyDelivered",
  4: "Cancelled",
};

interface OrderData {
  buyer: string;
  supplier: string;
  totalQty: string;
  pricePerUnit: string;
  deliveredQty: string;
  remainingQty: string;
  totalPaid: string;
  balance: string;
  status: OrderStatus;
}

const STATUS_CONFIG: Record<OrderStatus, { color: string; bg: string; label: string; icon: React.ReactNode }> = {
  None: { color: "text-zinc-400", bg: "bg-zinc-500/10", label: "No Order", icon: <Package2 size={16} /> },
  Created: { color: "text-amber-400", bg: "bg-amber-500/10", label: "Order Created", icon: <Package2 size={16} /> },
  PartiallyDelivered: { color: "text-sky-400", bg: "bg-sky-500/10", label: "Partially Delivered", icon: <TruckIcon size={16} /> },
  FullyDelivered: { color: "text-emerald-400", bg: "bg-emerald-500/10", label: "Fully Delivered", icon: <ShieldCheck size={16} /> },
  Cancelled: { color: "text-rose-400", bg: "bg-rose-500/10", label: "Cancelled", icon: <XCircle size={16} /> },
};

function fmt(wei: string) {
  if (!wei || wei === "0") return "0.000000";
  return parseFloat(ethers.formatEther(wei)).toFixed(6);
}
function short(addr: string) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "—";
}

export default function TrackPage() {
  const { account, getContractAt, connectWallet, connecting } = useWallet();
  const [savedOrders, setSavedOrders] = useState<SavedOrder[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showOrderPicker, setShowOrderPicker] = useState(false);

  // Load saved orders from localStorage
  useEffect(() => {
    const orders = loadOrders();
    setSavedOrders(orders);
    // Auto-select the most recent order
    if (orders.length > 0 && !selectedAddress) {
      setSelectedAddress(orders[0].contractAddress);
    }
  }, []);

  const fetchOrder = useCallback(async (contractAddress?: string) => {
    const addr = contractAddress || selectedAddress || manualAddress.trim();
    if (!addr || !ethers.isAddress(addr)) {
      if (addr) toast.error("Invalid contract address");
      return;
    }
    const c = getContractAt(addr);
    if (!c) return;
    try {
      setLoading(true);
      const data = await c.getOrderSummary();
      setOrder({
        buyer: data[0],
        supplier: data[1],
        totalQty: data[2].toString(),
        pricePerUnit: data[3].toString(),
        deliveredQty: data[4].toString(),
        remainingQty: data[5].toString(),
        totalPaid: data[6].toString(),
        balance: data[7].toString(),
        status: STATUS_LABELS[Number(data[8])] ?? "None",
      });
    } catch {
      setOrder(null);
      toast.error("Could not fetch order. Check the contract address.");
    } finally {
      setLoading(false);
    }
  }, [selectedAddress, manualAddress, getContractAt]);

  // Auto-fetch when selectedAddress changes
  useEffect(() => {
    if (selectedAddress && account) {
      fetchOrder(selectedAddress);
    }
  }, [selectedAddress, account]);

  const handleManualSearch = () => {
    if (!manualAddress.trim()) return;
    setSelectedAddress(manualAddress.trim());
    fetchOrder(manualAddress.trim());
  };

  const handleCancel = async () => {
    const addr = selectedAddress || manualAddress.trim();
    if (!addr || !confirm("Cancel order and receive refund for undelivered goods?")) return;
    const c = getContractAt(addr);
    if (!c) return;
    try {
      setCancelling(true);
      const tx = await c.cancelOrder();
      toast.loading("Cancelling…", { id: "cancel" });
      await tx.wait();
      toast.success("Order cancelled. Refund sent!", { id: "cancel" });
      fetchOrder(addr);
    } catch (err: unknown) {
      toast.error((err as Error).message?.slice(0, 100) || "Failed", { id: "cancel" });
    } finally {
      setCancelling(false);
    }
  };

  const isBuyer = account?.toLowerCase() === order?.buyer?.toLowerCase();
  const isActive = order?.status === "Created" || order?.status === "PartiallyDelivered";
  const progress = order && Number(order.totalQty) > 0
    ? (Number(order.deliveredQty) / Number(order.totalQty)) * 100
    : 0;
  const cfg = order ? STATUS_CONFIG[order.status] : STATUS_CONFIG["None"];
  const activeContractAddress = selectedAddress || manualAddress.trim();

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Order Tracking</h1>
          <p className="text-zinc-500 text-sm">Live smart contract state</p>
        </div>
        <button
          onClick={() => fetchOrder()}
          disabled={loading || !account || !activeContractAddress}
          className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-white bg-white/5 border border-white/10 px-3 py-2 rounded-lg transition-all disabled:opacity-40"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {!account ? (
        <div className="text-center py-16 bg-[#111120] border border-white/5 rounded-2xl">
          <Wallet size={32} className="text-zinc-600 mx-auto mb-4" />
          <p className="text-zinc-400 text-sm mb-4">Connect your wallet to track your order</p>
          <button
            onClick={connectWallet}
            disabled={connecting}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
          >
            <Wallet size={14} />
            {connecting ? "Connecting…" : "Connect Wallet"}
          </button>
        </div>
      ) : (
        <>
          {/* Order Selector */}
          <div className="bg-[#111120] border border-white/5 rounded-2xl p-5 mb-4">
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-3">Select Order</h2>

            {/* Saved Orders Dropdown */}
            {savedOrders.length > 0 && (
              <div className="mb-3">
                <button
                  onClick={() => setShowOrderPicker(!showOrderPicker)}
                  className="w-full flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/8 transition-all"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock size={13} className="text-indigo-400 shrink-0" />
                    {selectedAddress ? (
                      <span className="font-mono text-xs truncate">
                        {savedOrders.find(o => o.contractAddress === selectedAddress)?.productName || short(selectedAddress)}
                      </span>
                    ) : (
                      <span className="text-zinc-500">Choose from your orders…</span>
                    )}
                  </div>
                  <ChevronDown size={14} className={`shrink-0 transition-transform ${showOrderPicker ? "rotate-180" : ""}`} />
                </button>

                {showOrderPicker && (
                  <div className="mt-1 bg-[#0d0d1a] border border-white/10 rounded-xl overflow-hidden">
                    {savedOrders.map((o, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setSelectedAddress(o.contractAddress);
                          setManualAddress("");
                          setShowOrderPicker(false);
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 transition-all border-b border-white/5 last:border-0 ${
                          selectedAddress === o.contractAddress ? "bg-indigo-500/10" : ""
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-300 truncate">{o.productName} × {o.quantity}</p>
                          <p className="text-[10px] font-mono text-zinc-600 truncate">{o.contractAddress}</p>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <p className="text-xs text-indigo-300">{o.totalEth} ETH</p>
                          <p className="text-[10px] text-zinc-600">{new Date(o.placedAt).toLocaleDateString()}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Manual Address Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={manualAddress}
                onChange={e => setManualAddress(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleManualSearch()}
                placeholder="Or paste contract address (0x…)"
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
              />
              <button
                onClick={handleManualSearch}
                disabled={!manualAddress.trim() || loading}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-all"
              >
                <Search size={12} />
                Track
              </button>
            </div>

            {savedOrders.length === 0 && (
              <p className="text-[10px] text-zinc-600 mt-2">
                No saved orders yet. Orders placed from checkout are saved automatically.
              </p>
            )}
          </div>

          {/* Order Details */}
          {!activeContractAddress ? (
            <div className="text-center py-16 bg-[#111120] border border-white/5 rounded-2xl">
              <Package2 size={32} className="text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-400 text-sm mb-4">Select an order above or enter a contract address</p>
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
              >
                Place an Order
              </Link>
            </div>
          ) : !order || order.status === "None" ? (
            <div className="text-center py-12 bg-[#111120] border border-white/5 rounded-2xl">
              <Package2 size={32} className="text-zinc-600 mx-auto mb-4" />
              {loading ? (
                <p className="text-zinc-500 text-sm">Loading order…</p>
              ) : (
                <p className="text-zinc-400 text-sm">No order found at this contract address.</p>
              )}
            </div>
          ) : (
            <div className="space-y-4">

              {/* Contract address */}
              <div className="flex items-center gap-2 bg-white/3 border border-white/5 rounded-xl px-4 py-2.5">
                <p className="text-[10px] text-zinc-600 uppercase tracking-widest shrink-0">Contract</p>
                <a
                  href={`https://sepolia.etherscan.io/address/${activeContractAddress}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1 break-all"
                >
                  {activeContractAddress} <ExternalLink size={9} className="shrink-0" />
                </a>
              </div>

              {/* Status Banner */}
              <div className={`${cfg.bg} border border-white/5 rounded-2xl p-5 flex items-center gap-4`}>
                <div className={`${cfg.color} ${cfg.bg} rounded-xl p-3`}>
                  {cfg.icon}
                </div>
                <div className="flex-1">
                  <p className="text-xs text-zinc-500 uppercase tracking-widest mb-0.5">Status</p>
                  <p className={`text-lg font-bold ${cfg.color}`}>{cfg.label}</p>
                </div>
              </div>

              {/* Progress */}
              <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
                <div className="flex justify-between items-center text-xs text-zinc-500 mb-3">
                  <span className="flex items-center gap-1.5"><Activity size={11} /> Delivery Progress</span>
                  <span className="font-medium text-zinc-300">{order.deliveredQty} / {order.totalQty} units</span>
                </div>
                <div className="h-3 bg-white/5 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-sky-500 rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-zinc-600">
                  <span>0 units</span>
                  <span>{Math.round(progress)}% complete</span>
                  <span>{order.totalQty} units</span>
                </div>
              </div>

              {/* Order Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Total Quantity", value: `${order.totalQty} units` },
                  { label: "Price / Unit", value: `${fmt(order.pricePerUnit)} ETH` },
                  { label: "Delivered", value: `${order.deliveredQty} units` },
                  { label: "Remaining", value: `${order.remainingQty} units` },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-[#111120] border border-white/5 rounded-xl p-3">
                    <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">{label}</p>
                    <p className="text-sm font-semibold text-zinc-200">{value}</p>
                  </div>
                ))}
              </div>

              {/* Payment Details */}
              <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
                <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
                  <ShieldCheck size={11} className="text-emerald-400" /> Payment Status
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="text-center">
                    <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">Total Locked</p>
                    <p className="text-base font-bold text-white">{fmt(String(BigInt(order.pricePerUnit) * BigInt(order.totalQty)))} ETH</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">Released to Supplier</p>
                    <p className="text-base font-bold text-emerald-400">{fmt(order.totalPaid)} ETH</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">Still in Escrow</p>
                    <p className="text-base font-bold text-sky-400">{fmt(order.balance)} ETH</p>
                  </div>
                </div>
              </div>

              {/* Addresses */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Buyer", addr: order.buyer, isYou: isBuyer },
                  { label: "Supplier", addr: order.supplier, isYou: !isBuyer && account?.toLowerCase() === order.supplier?.toLowerCase() },
                ].map(({ label, addr, isYou }) => (
                  <div key={label} className="bg-[#111120] border border-white/5 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-[10px] text-zinc-600 uppercase tracking-widest">{label}</p>
                      {isYou && <span className="text-[9px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded-full">You</span>}
                    </div>
                    <a
                      href={`https://sepolia.etherscan.io/address/${addr}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono text-zinc-400 hover:text-indigo-300 transition-colors"
                    >
                      {short(addr)}
                    </a>
                  </div>
                ))}
              </div>

              {/* Cancel button (buyer only, while active) */}
              {isActive && isBuyer && (
                <div className="space-y-2">
                  <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/15 rounded-xl p-3">
                    <AlertCircle size={13} className="text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-zinc-400">
                      Cancelling will refund ETH for all undelivered units back to your wallet immediately.
                    </p>
                  </div>
                  <button
                    onClick={handleCancel}
                    disabled={cancelling}
                    className="w-full flex items-center justify-center gap-2 border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 disabled:opacity-40 py-2.5 rounded-xl text-sm font-semibold transition-all"
                  >
                    <XCircle size={14} />
                    {cancelling ? "Processing…" : "Cancel Order & Get Refund"}
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
