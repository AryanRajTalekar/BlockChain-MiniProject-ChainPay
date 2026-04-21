"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "@/components/WalletProvider";
import { loadOrders, type SavedOrder } from "@/lib/contract";
import {
  TruckIcon, RefreshCw, ShieldCheck, Package2, Wallet,
  CheckCircle2, AlertCircle, ExternalLink, Zap, Activity,
  ChevronDown, Search
} from "lucide-react";
import toast from "react-hot-toast";

type OrderStatus = "None" | "Created" | "PartiallyDelivered" | "FullyDelivered" | "Cancelled";
const STATUS_LABELS: Record<number, OrderStatus> = { 0: "None", 1: "Created", 2: "PartiallyDelivered", 3: "FullyDelivered", 4: "Cancelled" };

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

interface BatchRecord {
  qty: string;
  payment: string;
  time: string;
  txHash: string;
}

function fmt(wei: string) {
  if (!wei || wei === "0") return "0.000000";
  return parseFloat(ethers.formatEther(wei)).toFixed(6);
}
function short(addr: string) { return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "—"; }

export default function SupplierPage() {
  const { account, getContractAt, connectWallet, connecting } = useWallet();
  const [savedOrders, setSavedOrders] = useState<SavedOrder[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [showOrderPicker, setShowOrderPicker] = useState(false);
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(false);
  const [deliverQty, setDeliverQty] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [batches, setBatches] = useState<BatchRecord[]>([]);

  useEffect(() => {
    const orders = loadOrders();
    setSavedOrders(orders);
    if (orders.length > 0 && !selectedAddress) {
      setSelectedAddress(orders[0].contractAddress);
    }
  }, []);

  const fetchOrder = useCallback(async (contractAddress?: string) => {
    const addr = contractAddress || selectedAddress || manualAddress.trim();
    if (!addr || !ethers.isAddress(addr)) return;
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

  const isSupplier = account?.toLowerCase() === order?.supplier?.toLowerCase();
  const isActive = order?.status === "Created" || order?.status === "PartiallyDelivered";
  const deliverQtyNum = Number(deliverQty);
  const paymentPreview = order?.pricePerUnit && deliverQtyNum > 0
    ? fmt((BigInt(deliverQtyNum) * BigInt(order.pricePerUnit)).toString())
    : null;
  const progress = order && Number(order.totalQty) > 0
    ? (Number(order.deliveredQty) / Number(order.totalQty)) * 100 : 0;
  const activeContractAddress = selectedAddress || manualAddress.trim();

  const handleConfirm = async () => {
    if (!deliverQty) { toast.error("Enter delivery quantity."); return; }
    const qty = Number(deliverQty);
    if (qty <= 0) { toast.error("Quantity must be greater than 0."); return; }
    if (order && qty > Number(order.remainingQty)) {
      toast.error(`Cannot deliver more than remaining ${order.remainingQty} units.`); return;
    }
    const c = getContractAt(activeContractAddress);
    if (!c) { toast.error("No contract selected."); return; }
    try {
      setConfirming(true);
      const tx = await c.confirmDelivery(BigInt(deliverQty));
      toast.loading("Confirming delivery on-chain…", { id: "deliver" });
      await tx.wait();

      const payment = paymentPreview ?? "?";
      setBatches(prev => [{
        qty: deliverQty,
        payment,
        time: new Date().toLocaleTimeString(),
        txHash: tx.hash,
      }, ...prev.slice(0, 9)]);

      toast.success(`Delivery confirmed! ${payment} ETH sent to your wallet.`, { id: "deliver" });
      setDeliverQty("");
      fetchOrder(activeContractAddress);
    } catch (err: unknown) {
      toast.error((err as Error).message?.slice(0, 100) || "Failed", { id: "deliver" });
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 bg-sky-500/20 rounded-xl flex items-center justify-center">
              <TruckIcon size={16} className="text-sky-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">Supplier Dashboard</h1>
          </div>
          <p className="text-zinc-500 text-sm">Confirm deliveries and receive ETH payments automatically</p>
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
          <p className="text-zinc-400 text-sm mb-4">Connect your supplier wallet to access this dashboard</p>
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Left: Contract Selector + Order State + Confirm Form */}
          <div className="lg:col-span-2 space-y-4">

            {/* Contract Selector */}
            <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
              <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-3">Select Order Contract</h2>

              {savedOrders.length > 0 && (
                <div className="mb-3">
                  <button
                    onClick={() => setShowOrderPicker(!showOrderPicker)}
                    className="w-full flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/8 transition-all"
                  >
                    <span className="text-xs font-mono truncate">
                      {selectedAddress ? short(selectedAddress) : "Choose a saved order…"}
                    </span>
                    <ChevronDown size={14} className={`shrink-0 transition-transform ${showOrderPicker ? "rotate-180" : ""}`} />
                  </button>
                  {showOrderPicker && (
                    <div className="mt-1 bg-[#0d0d1a] border border-white/10 rounded-xl overflow-hidden">
                      {savedOrders.map((o, i) => (
                        <button
                          key={i}
                          onClick={() => { setSelectedAddress(o.contractAddress); setManualAddress(""); setShowOrderPicker(false); }}
                          className={`w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 border-b border-white/5 last:border-0 ${selectedAddress === o.contractAddress ? "bg-sky-500/10" : ""}`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-300 truncate">{o.productName} × {o.quantity}</p>
                            <p className="text-[10px] font-mono text-zinc-600 truncate">{o.contractAddress}</p>
                          </div>
                          <p className="text-xs text-sky-300 shrink-0 ml-3">{o.totalEth} ETH</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualAddress}
                  onChange={e => setManualAddress(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleManualSearch()}
                  placeholder="Paste contract address (0x…)"
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-sky-500 transition-colors"
                />
                <button
                  onClick={handleManualSearch}
                  disabled={!manualAddress.trim() || loading}
                  className="flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-all"
                >
                  <Search size={12} />
                  Load
                </button>
              </div>
            </div>

            {/* Order Overview */}
            <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 flex items-center gap-2 mb-4">
                <Activity size={13} className="text-indigo-400" /> Active Order
              </h2>

              {!activeContractAddress ? (
                <p className="text-sm text-zinc-600 text-center py-8">Select a contract above to view order details.</p>
              ) : !order || order.status === "None" ? (
                <p className="text-sm text-zinc-600 text-center py-8">
                  {loading ? "Loading…" : "No order found at this contract."}
                </p>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      order.status === "FullyDelivered" ? "bg-emerald-500/15 text-emerald-400" :
                      order.status === "Cancelled" ? "bg-rose-500/15 text-rose-400" :
                      order.status === "PartiallyDelivered" ? "bg-sky-500/15 text-sky-400" :
                      "bg-amber-500/15 text-amber-400"
                    }`}>
                      ● {order.status}
                    </span>
                    {isSupplier
                      ? <span className="text-xs bg-sky-500/15 text-sky-300 px-2 py-0.5 rounded-full">Your order</span>
                      : <span className="text-xs bg-rose-500/15 text-rose-400 px-2 py-0.5 rounded-full">Not your supplier address</span>
                    }
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-zinc-500 mb-2">
                      <span>Delivery progress</span>
                      <span>{order.deliveredQty} / {order.totalQty} units ({Math.round(progress)}%)</span>
                    </div>
                    <div className="h-2.5 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 rounded-full transition-all duration-700"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    {[
                      { label: "Total Qty", value: `${order.totalQty} units` },
                      { label: "Remaining", value: `${order.remainingQty} units` },
                      { label: "Earned", value: `${fmt(order.totalPaid)} ETH` },
                      { label: "Pending", value: `${fmt(order.balance)} ETH` },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-white/3 border border-white/5 rounded-xl p-3">
                        <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">{label}</p>
                        <p className="text-sm font-semibold text-zinc-200">{value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-3">
                    <div className="flex-1 bg-white/3 rounded-xl p-3">
                      <p className="text-[10px] text-zinc-600 mb-1">Buyer</p>
                      <a href={`https://sepolia.etherscan.io/address/${order.buyer}`} target="_blank" rel="noopener noreferrer"
                        className="text-xs font-mono text-zinc-400 hover:text-indigo-300 flex items-center gap-1">
                        {short(order.buyer)} <ExternalLink size={9} />
                      </a>
                    </div>
                    <div className="flex-1 bg-white/3 rounded-xl p-3">
                      <p className="text-[10px] text-zinc-600 mb-1">Supplier (You)</p>
                      <a href={`https://sepolia.etherscan.io/address/${order.supplier}`} target="_blank" rel="noopener noreferrer"
                        className="text-xs font-mono text-zinc-400 hover:text-indigo-300 flex items-center gap-1">
                        {short(order.supplier)} <ExternalLink size={9} />
                      </a>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Confirm Delivery Form */}
            {isActive && (
              <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
                <h2 className="text-sm font-semibold text-zinc-300 flex items-center gap-2 mb-4">
                  <TruckIcon size={13} className="text-sky-400" /> Confirm Delivery Batch
                  {!isSupplier && (
                    <span className="text-[10px] text-rose-400 ml-auto">(supplier wallet only)</span>
                  )}
                </h2>

                <div className="mb-4">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-widest block mb-2">
                    Units Delivered This Batch
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={order?.remainingQty}
                    value={deliverQty}
                    onChange={e => setDeliverQty(e.target.value)}
                    placeholder={`Max: ${order?.remainingQty ?? "?"} units`}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                {paymentPreview && (
                  <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 mb-4">
                    <Zap size={13} className="text-emerald-400" />
                    <p className="text-xs text-zinc-300">
                      You will receive <span className="font-bold text-emerald-400">{paymentPreview} ETH</span> directly to your wallet
                    </p>
                  </div>
                )}

                {!isSupplier && (
                  <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/15 rounded-xl p-3 mb-4">
                    <AlertCircle size={13} className="text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-zinc-400">
                      Only the supplier address ({short(order?.supplier ?? "")}) can confirm deliveries.
                    </p>
                  </div>
                )}

                <button
                  onClick={handleConfirm}
                  disabled={confirming || !isSupplier || !deliverQty}
                  className="w-full flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed py-3 rounded-xl text-sm font-semibold text-white transition-all shadow-lg shadow-sky-500/20"
                >
                  <CheckCircle2 size={15} />
                  {confirming ? "Processing on-chain…" : "Confirm Delivery & Receive ETH"}
                </button>
              </div>
            )}

            {order?.status === "FullyDelivered" && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5 text-center">
                <ShieldCheck size={28} className="text-emerald-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-emerald-300">All deliveries completed!</p>
                <p className="text-xs text-zinc-500 mt-1">Full payment of {fmt(order.totalPaid)} ETH has been released to your wallet.</p>
              </div>
            )}
          </div>

          {/* Right: Batch history + info */}
          <div className="space-y-4">
            <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
              <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-4">Earnings</h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-zinc-500">Received</span>
                  <span className="text-sm font-bold text-emerald-400">{order ? fmt(order.totalPaid) : "0.000000"} ETH</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-zinc-500">Pending in escrow</span>
                  <span className="text-sm font-bold text-sky-400">{order ? fmt(order.balance) : "0.000000"} ETH</span>
                </div>
                {account && (
                  <div className="border-t border-white/5 pt-2">
                    <p className="text-[10px] text-zinc-600 mb-1">Your wallet</p>
                    <p className="text-[11px] font-mono text-zinc-500">{short(account)}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
              <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-3">Delivery Batches</h2>
              {batches.length === 0 ? (
                <p className="text-xs text-zinc-600">No batches confirmed yet this session.</p>
              ) : (
                <div className="space-y-2">
                  {batches.map((b, i) => (
                    <div key={i} className="bg-white/3 border border-white/5 rounded-xl p-3">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 size={10} className="text-emerald-400" />
                          <span className="text-[11px] font-medium text-zinc-300">{b.qty} units</span>
                        </div>
                        <span className="text-[10px] text-zinc-600">{b.time}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-emerald-400 font-medium">+{b.payment} ETH</span>
                        <a
                          href={`https://sepolia.etherscan.io/tx/${b.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5"
                        >
                          {b.txHash.slice(0, 10)}… <ExternalLink size={8} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#111120] border border-white/5 rounded-2xl p-5">
              <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-3">Instructions</h2>
              <ol className="space-y-2">
                {[
                  "Connect the supplier wallet address",
                  "Select or paste the buyer's order contract",
                  "Enter the units you are delivering",
                  "Confirm on-chain — ETH arrives instantly",
                  "Repeat until fully delivered",
                ].map((s, i) => (
                  <li key={i} className="flex gap-2 text-[11px] text-zinc-500">
                    <span className="text-sky-400 font-bold shrink-0">{i + 1}.</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
