"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { ethers } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, CONTRACT_BYTECODE } from "@/lib/contract";

const SEPOLIA_CHAIN_ID = "0xaa36a7";

interface WalletContextType {
  account: string;
  contract: ethers.Contract | null;
  signer: ethers.JsonRpcSigner | null;
  connecting: boolean;
  connectWallet: () => Promise<void>;
  disconnect: () => void;
  /**
   * Deploys a brand-new ChainPay escrow contract for a single order.
   * Requires CONTRACT_BYTECODE to be set in contract.ts.
   * @param supplierAddress - the supplier's wallet address (constructor arg)
   * @returns the freshly deployed Contract instance
   */
  deployEscrow: (supplierAddress: string) => Promise<ethers.Contract>;
  /**
   * Returns a Contract instance connected to an existing escrow address.
   */
  getContractAt: (address: string) => ethers.Contract | null;
}

const WalletContext = createContext<WalletContextType>({
  account: "",
  contract: null,
  signer: null,
  connecting: false,
  connectWallet: async () => {},
  disconnect: () => {},
  deployEscrow: async () => { throw new Error("Wallet not connected"); },
  getContractAt: () => null,
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState("");
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [connecting, setConnecting] = useState(false);

  const setup = useCallback(async (prov: ethers.BrowserProvider) => {
    const sign = await prov.getSigner();
    const addr = await sign.getAddress();
    const c = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI as never[], sign);
    setSigner(sign);
    setAccount(addr);
    setContract(c);
    return addr;
  }, []);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      alert("MetaMask not detected! Please install it.");
      return;
    }
    try {
      setConnecting(true);
      const prov = new ethers.BrowserProvider(window.ethereum);
      const network = await prov.getNetwork();
      if (network.chainId !== BigInt(parseInt(SEPOLIA_CHAIN_ID, 16))) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: SEPOLIA_CHAIN_ID }],
          });
        } catch {
          alert("Please switch MetaMask to Sepolia testnet.");
          return;
        }
      }
      await prov.send("eth_requestAccounts", []);
      await setup(prov);
    } finally {
      setConnecting(false);
    }
  }, [setup]);

  const disconnect = useCallback(() => {
    setAccount("");
    setSigner(null);
    setContract(null);
  }, []);

  /**
   * Deploys a fresh ChainPay escrow contract.
   * CONTRACT_BYTECODE must be set in contract.ts, otherwise throws a clear error.
   */
  const deployEscrow = useCallback(async (supplierAddress: string): Promise<ethers.Contract> => {
    if (!signer) throw new Error("Wallet not connected. Please connect MetaMask first.");
    if (!CONTRACT_BYTECODE || CONTRACT_BYTECODE.trim() === "") {
      throw new Error(
        "CONTRACT_BYTECODE is empty.\n\n" +
        "To fix:\n" +
        "1. Open https://remix.ethereum.org\n" +
        "2. Compile ChainPay.sol\n" +
        "3. Solidity Compiler → Compilation Details → Bytecode → object\n" +
        "4. Paste that hex into CONTRACT_BYTECODE in src/lib/contract.ts"
      );
    }
    const bytecode = CONTRACT_BYTECODE.startsWith("0x")
      ? CONTRACT_BYTECODE
      : `0x${CONTRACT_BYTECODE}`;

    const factory = new ethers.ContractFactory(CONTRACT_ABI as never[], bytecode, signer);
    // Deploy with supplier address as constructor argument
    const deployed = await factory.deploy(supplierAddress);
    await deployed.waitForDeployment();
    return deployed as unknown as ethers.Contract;
  }, [signer]);

  /**
   * Attaches to an existing escrow contract by address.
   */
  const getContractAt = useCallback((address: string): ethers.Contract | null => {
    if (!signer) return null;
    return new ethers.Contract(address, CONTRACT_ABI as never[], signer);
  }, [signer]);

  // Auto-connect on load
  useEffect(() => {
    const autoConnect = async () => {
      if (!window.ethereum) return;
      try {
        const prov = new ethers.BrowserProvider(window.ethereum);
        const accounts = await window.ethereum.request({ method: "eth_accounts" }) as string[];
        if (!accounts.length) return;
        const network = await prov.getNetwork();
        if (network.chainId !== BigInt(parseInt(SEPOLIA_CHAIN_ID, 16))) return;
        await setup(prov);
      } catch { /* silent */ }
    };
    autoConnect();
  }, [setup]);

  // Listen for account / chain changes
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = async (accounts: unknown) => {
      const accs = accounts as string[];
      if (!accs.length) { disconnect(); return; }
      const prov = new ethers.BrowserProvider(window.ethereum!);
      await setup(prov);
    };
    const handleChainChanged = () => window.location.reload();
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, [setup, disconnect]);

  return (
    <WalletContext.Provider value={{ account, contract, signer, connecting, connectWallet, disconnect, deployEscrow, getContractAt }}>
      {children}
    </WalletContext.Provider>
  );
}

export const useWallet = () => useContext(WalletContext);
