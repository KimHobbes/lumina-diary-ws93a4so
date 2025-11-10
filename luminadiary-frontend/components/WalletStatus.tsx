"use client";

import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { WalletConnect } from "./WalletConnect";

export function WalletStatus() {
  const { chainId, accounts, isConnected } = useMetaMaskEthersSigner();

  if (!isConnected) {
    return <WalletConnect />;
  }

  const address = accounts?.[0];
  const shortenedAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : "";

  // Map chain IDs to readable names
  const chainName =
    chainId === 31337
      ? "Localhost"
      : chainId === 11155111
      ? "Sepolia"
      : `Chain ${chainId}`;

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs px-3 py-1.5 rounded-full bg-muted/50 text-muted-foreground font-medium border border-border">
        {chainName}
      </span>
      <div className="px-4 py-2 rounded-lg bg-gradient-to-r from-primary/20 to-secondary/20 text-primary text-sm font-semibold border border-primary/30 backdrop-blur-sm">
        {shortenedAddress}
      </div>
    </div>
  );
}

