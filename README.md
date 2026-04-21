# ChainPay Industrial Supply Store

A B2B ecommerce platform where buyers browse industrial products and pay via Ethereum smart contract escrow. Payments are released to the supplier automatically as deliveries are confirmed on-chain.

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with hero, how-it-works, featured products |
| `/shop` | Product listing with category filters and search |
| `/product/[id]` | Product detail with quantity selector and specs |
| `/checkout` | Cart review + MetaMask checkout → calls `createOrder()` |
| `/track` | Live order tracking from smart contract state |
| `/supplier` | Supplier dashboard → calls `confirmDelivery()` |

## How the Contract Integration Works

```
Buyer selects product → sets quantity → Checkout page calls:
  contract.createOrder(qty, pricePerUnit, { value: qty * pricePerUnit })
  → ETH locked in escrow ✓

Supplier visits /supplier → enters batch qty → calls:
  contract.confirmDelivery(deliveredQty)
  → ETH auto-released to supplier ✓

Buyer can cancel at any time via /track → calls:
  contract.cancelOrder()
  → Refund for undelivered units ✓
```

## Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Requirements

- MetaMask installed in browser
- Switch MetaMask to **Sepolia testnet**
- Sepolia ETH (get free from https://sepoliafaucet.com)

## Contract

- **Address:** `0x508471c7A412E69A0854De032f0BA146f00304dC`
- **Network:** Sepolia Testnet
- **View on Etherscan:** https://sepolia.etherscan.io/address/0x508471c7A412E69A0854De032f0BA146f00304dC

## Key Design Decisions

- **Single product per order:** The smart contract holds one order at a time, so checkout enforces single-product ordering. A multi-item contract would require a separate contract redesign.
- **ETH pricing:** Products are priced in ETH. The checkout calculates `totalValue = qty × pricePerUnit` and sends it as `msg.value`.
- **Shared wallet context:** `WalletProvider` wraps the entire app so wallet state persists across page navigation without reconnecting.
- **Cart context:** `CartProvider` manages cart state in memory. Items persist during the session.
