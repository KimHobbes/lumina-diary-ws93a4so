"use client";

import { useState } from "react";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function MoodPage() {
  const [mood, setMood] = useState(5);
  const [isRecording, setIsRecording] = useState(false);

  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const luminaDiary = useLuminaDiary({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const handleRecordMood = async () => {
    if (!luminaDiary.contractAddress) {
      alert("Contract not deployed");
      return;
    }

    setIsRecording(true);
    try {
      const txHash = await luminaDiary.recordMood(mood);
      if (txHash) {
        alert("Mood recorded successfully!");
        setMood(5);
      }
    } catch (error) {
      console.error("Failed to record mood:", error);
      alert(`Failed to record mood: ${error}`);
    } finally {
      setIsRecording(false);
    }
  };

  if (!luminaDiary.isDeployed) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="text-center py-20">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold mb-2">Contract Not Deployed</h2>
          <p className="text-muted-foreground">
            Contract not deployed on this network. Please deploy the contract first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="mb-8 text-center">
        <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Record Your Mood</h1>
        <p className="text-muted-foreground text-lg">Track how you're feeling today</p>
      </div>

      <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm space-y-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="relative">
          <div className="text-center mb-8">
            <label className="block text-xl font-semibold mb-6">
              How are you feeling today?
            </label>
            <div className="space-y-6">
              <div className="flex items-center justify-between px-4">
                <span className="text-sm font-medium text-muted-foreground">😢 Very Bad</span>
                <div className="text-center">
                  <div className="text-5xl font-extrabold gradient-text mb-1">{mood}</div>
                  <div className="text-sm text-muted-foreground">out of 10</div>
                </div>
                <span className="text-sm font-medium text-muted-foreground">Excellent 😊</span>
              </div>
              <div className="px-4">
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={mood}
                  onChange={(e) => setMood(Number(e.target.value))}
                  className="w-full h-4 bg-gradient-to-r from-primary/20 via-secondary/20 to-accent/20 rounded-full appearance-none cursor-pointer slider"
                  style={{
                    background: `linear-gradient(to right, hsl(var(--primary)) 0%, hsl(var(--primary)) ${(mood / 10) * 100}%, hsl(var(--muted)) ${(mood / 10) * 100}%, hsl(var(--muted)) 100%)`
                  }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground px-4">
                {[0, 2, 4, 6, 8, 10].map((value) => (
                  <span key={value} className={value === mood ? "font-bold text-primary" : ""}>{value}</span>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleRecordMood}
            disabled={isRecording || fhevmStatus !== "ready"}
            className="w-full px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold text-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {isRecording ? (
              <>
                <span className="inline-block w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></span>
                <span>Recording...</span>
              </>
            ) : fhevmStatus !== "ready" ? (
              <>
                <span className="inline-block w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></span>
                <span>Loading FHEVM...</span>
              </>
            ) : (
              <>
                <span>💾</span>
                <span>Record Mood</span>
              </>
            )}
          </button>

        {luminaDiary.message && (
          <div className="p-4 rounded-xl border-2 bg-card/50 backdrop-blur-sm">
            <p className="text-sm text-muted-foreground whitespace-pre-line">
              {luminaDiary.message}
            </p>
            {chainId === 31337 && luminaDiary.message.includes("FHEVM") && (
              <div className="mt-3 p-4 bg-yellow-100 dark:bg-yellow-900/20 border-2 border-yellow-300 dark:border-yellow-700 rounded-xl text-sm">
                <p className="font-semibold mb-2">Troubleshooting for localhost:</p>
                <ol className="list-decimal list-inside space-y-1 text-xs">
                  <li>Make sure Hardhat node is running: <code className="bg-gray-200 dark:bg-gray-800 px-1 rounded">npx hardhat node</code></li>
                  <li>Deploy contract: <code className="bg-gray-200 dark:bg-gray-800 px-1 rounded">npx hardhat deploy --network localhost</code></li>
                  <li>Run frontend with: <code className="bg-gray-200 dark:bg-gray-800 px-1 rounded">npm run dev:mock</code></li>
                  <li>Refresh the page after starting Hardhat node</li>
                </ol>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-border/50">
          <a
            href="/mood/analytics"
            className="group inline-flex items-center gap-2 text-primary hover:text-primary/80 font-semibold transition-colors"
          >
            <span>📊</span>
            <span>View Mood Analytics</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </a>
        </div>
        </div>
      </div>
    </div>
  );
}
