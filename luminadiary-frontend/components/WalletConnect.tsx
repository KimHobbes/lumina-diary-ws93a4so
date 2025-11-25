"use client";

import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export function WalletConnect() {
  const { connect, error } = useMetaMaskEthersSigner();

  return (
    <div className="flex flex-col items-end gap-2">
      {error && (
        <span className="text-xs text-destructive bg-destructive/10 px-3 py-1 rounded-lg">
          {error.message}
        </span>
      )}
      <button
        onClick={connect}
        className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
      >
        <span>🔗</span>
        <span>Connect Wallet</span>
      </button>
    </div>
  );
}

