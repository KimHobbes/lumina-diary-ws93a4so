"use client";

import { useState, useEffect } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function SettingsPage() {
  const { chainId, accounts, isConnected, provider } = useMetaMaskEthersSigner();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    } else {
      // Check system preference
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      setTheme(prefersDark ? "dark" : "light");
      document.documentElement.classList.toggle("dark", prefersDark);
    }
  }, []);

  const handleThemeToggle = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const handleDeleteData = async () => {
    if (
      !confirm(
        "Are you sure you want to delete all your data? This action cannot be undone. Note: This will only clear local storage. Blockchain data cannot be deleted."
      )
    ) {
      return;
    }

    try {
      // Clear localStorage
      localStorage.removeItem("habits");
      localStorage.removeItem("theme");
      // Note: Blockchain data cannot be deleted, only local metadata
      alert(
        "Local data cleared. Note: Data stored on the blockchain cannot be deleted."
      );
    } catch (error) {
      console.error("Failed to delete data:", error);
      alert("Failed to delete data");
    }
  };

  const handleSwitchNetwork = async () => {
    if (!provider) return;

    try {
      // Try to switch to Sepolia
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0xaa36a7" }], // Sepolia chainId
      });
    } catch (switchError: any) {
      // This error code indicates that the chain has not been added to MetaMask
      if (switchError.code === 4902) {
        try {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: "0xaa36a7",
                chainName: "Sepolia",
                nativeCurrency: {
                  name: "ETH",
                  symbol: "ETH",
                  decimals: 18,
                },
                rpcUrls: ["https://sepolia.infura.io/v3/"],
              },
            ],
          });
        } catch (addError) {
          console.error("Failed to add network:", addError);
        }
      } else {
        console.error("Failed to switch network:", switchError);
      }
    }
  };

  const address = accounts?.[0];
  const shortenedAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : "";

  const chainName =
    chainId === 31337
      ? "Localhost"
      : chainId === 11155111
      ? "Sepolia"
      : chainId
      ? `Chain ${chainId}`
      : "Not connected";

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Settings</h1>
        <p className="text-muted-foreground text-lg">Manage your account and preferences</p>
      </div>

      <div className="space-y-6">
        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
              <span>👤</span>
              <span>Account Settings</span>
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Wallet Address
                </label>
                <p className="text-lg font-mono px-4 py-3 rounded-xl bg-muted/50 border border-border">
                  {shortenedAddress || "Not connected"}
                </p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Network
                </label>
                <div className="flex items-center gap-4">
                  <p className="text-lg px-4 py-3 rounded-xl bg-muted/50 border border-border">{chainName}</p>
                  {chainId !== 11155111 && chainId !== 31337 && (
                    <button
                      onClick={handleSwitchNetwork}
                      className="px-4 py-2 text-sm bg-gradient-to-r from-primary/20 to-secondary/20 text-primary rounded-lg font-medium hover:from-primary/30 hover:to-secondary/30 transition-all border border-primary/30"
                    >
                      Switch to Sepolia
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Connection Status
                </label>
                <p className="text-lg">
                  {isConnected ? (
                    <span className="px-4 py-2 rounded-xl bg-green-500/20 text-green-600 dark:text-green-400 font-semibold inline-flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      Connected
                    </span>
                  ) : (
                    <span className="px-4 py-2 rounded-xl bg-red-500/20 text-red-600 dark:text-red-400 font-semibold inline-flex items-center gap-2">
                      <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                      Not Connected
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
              <span>🔒</span>
              <span>Privacy Settings</span>
            </h2>
            <div className="space-y-4">
              <p className="text-muted-foreground leading-relaxed">
                All your sensitive data is encrypted using FHEVM. Only you can decrypt and access your data.
              </p>
              <p className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-xl border border-border">
                ⚠️ Note: Data stored on the blockchain cannot be deleted. This action will only clear local metadata (habits list, etc.).
              </p>
              <button
                onClick={handleDeleteData}
                className="px-6 py-3 bg-destructive text-destructive-foreground rounded-xl font-semibold hover:bg-destructive/90 hover:scale-105 transition-all shadow-lg"
              >
                Clear Local Data
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
              <span>⚙️</span>
              <span>App Settings</span>
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
                  Theme
                </label>
                <div className="flex items-center gap-4">
                  <span className="text-lg capitalize px-4 py-3 rounded-xl bg-muted/50 border border-border">
                    {theme} Mode
                  </span>
                  <button
                    onClick={handleThemeToggle}
                    className="px-6 py-3 border-2 rounded-xl hover:bg-accent/50 font-semibold transition-all hover:scale-105"
                  >
                    Switch to {theme === "light" ? "Dark" : "Light"} Mode
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Language
                </label>
                <p className="text-lg px-4 py-3 rounded-xl bg-muted/50 border border-border">English (US)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
