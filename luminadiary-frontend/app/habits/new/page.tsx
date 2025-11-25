"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function NewHabitPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [activityType, setActivityType] = useState(1);
  const [isCreating, setIsCreating] = useState(false);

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

  // Store habit metadata locally (in a real app, you might want to store this on IPFS)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Please enter a habit name");
      return;
    }

    if (!luminaDiary.contractAddress) {
      alert("Contract not deployed");
      return;
    }

    setIsCreating(true);
    try {
      // Generate a simple habitId based on timestamp
      // This ensures unique IDs while keeping them relatively small
      // Using timestamp ensures uniqueness and makes IDs more predictable
      const habitId = Date.now() % 1000000;

      // Record the first activity for this habit
      const txHash = await luminaDiary.recordHabitActivity(
        Number(habitId),
        activityType
      );

      if (txHash) {
        // Store habit metadata in localStorage (temporary solution)
        const habits = JSON.parse(localStorage.getItem("habits") || "[]");
        habits.push({
          id: Number(habitId),
          name,
          description,
          activityType,
          createdAt: Date.now(),
        });
        localStorage.setItem("habits", JSON.stringify(habits));

        router.push("/habits");
      }
    } catch (error) {
      console.error("Failed to create habit:", error);
      alert(`Failed to create habit: ${error}`);
    } finally {
      setIsCreating(false);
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
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Create New Habit</h1>
        <p className="text-muted-foreground text-lg">Start tracking a new habit</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative space-y-6">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Habit Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 border-2 rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="e.g., Daily Exercise, Reading, Meditation..."
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 border-2 rounded-xl bg-background min-h-[150px] focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-y"
                placeholder="Describe your habit (optional)..."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Activity Type</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(Number(e.target.value))}
                className="w-full px-4 py-3 border-2 rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              >
                <option value={1}>🏃 Exercise</option>
                <option value={2}>📚 Reading</option>
                <option value={3}>🧘 Meditation</option>
                <option value={4}>✍️ Writing</option>
                <option value={5}>🎓 Learning</option>
                <option value={6}>🔖 Other</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={isCreating || fhevmStatus !== "ready"}
            className="flex-1 px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold text-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {isCreating ? (
              <>
                <span className="inline-block w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></span>
                <span>Creating...</span>
              </>
            ) : fhevmStatus !== "ready" ? (
              <>
                <span className="inline-block w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></span>
                <span>Loading FHEVM...</span>
              </>
            ) : (
              <>
                <span>➕</span>
                <span>Create Habit</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-8 py-4 border-2 rounded-xl font-semibold hover:bg-accent/50 transition-all"
          >
            Cancel
          </button>
        </div>

        {luminaDiary.message && (
          <div className="p-4 rounded-xl border-2 bg-card/50 backdrop-blur-sm">
            <p className="text-sm text-muted-foreground whitespace-pre-line">{luminaDiary.message}</p>
          </div>
        )}
      </form>
    </div>
  );
}
