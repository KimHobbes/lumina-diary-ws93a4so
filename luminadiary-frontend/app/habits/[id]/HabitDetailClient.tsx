"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

type Habit = {
  id: number;
  name: string;
  description: string;
  activityType: number;
  createdAt: number;
};

export default function HabitDetailClient({ habitId }: { habitId: string }) {
  const router = useRouter();
  const id = Number(habitId);
  const [habit, setHabit] = useState<Habit | null>(null);
  const [recordCount, setRecordCount] = useState<number>(0);
  const [activityType, setActivityType] = useState(1);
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

  useEffect(() => {
    // Load habit from localStorage
    const habits = JSON.parse(localStorage.getItem("habits") || "[]");
    const foundHabit = habits.find((h: Habit) => h.id === id);
    setHabit(foundHabit || null);

    // Load record count
    const loadCount = async () => {
      if (luminaDiary.contractAddress) {
        const count = await luminaDiary.getHabitRecordCount(id);
        if (count !== undefined) {
          setRecordCount(count);
        }
      }
    };
    loadCount();
  }, [id, luminaDiary.contractAddress]);

  const handleRecordActivity = async () => {
    if (!luminaDiary.contractAddress) {
      alert("Contract not deployed");
      return;
    }

    setIsRecording(true);
    try {
      const txHash = await luminaDiary.recordHabitActivity(id, activityType);
      if (txHash) {
        // Refresh count
        const count = await luminaDiary.getHabitRecordCount(id);
        if (count !== undefined) {
          setRecordCount(count);
        }
        alert("Activity recorded successfully!");
      }
    } catch (error) {
      console.error("Failed to record activity:", error);
      alert(`Failed to record activity: ${error}`);
    } finally {
      setIsRecording(false);
    }
  };

  if (!habit) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🎯</div>
          <h2 className="text-2xl font-bold mb-2">Habit not found</h2>
          <p className="text-muted-foreground mb-6">The habit you're looking for doesn't exist.</p>
          <button
            onClick={() => router.back()}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold hover:scale-105 transition-transform"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const activityTypes = [
    "",
    "🏃 Exercise",
    "📚 Reading",
    "🧘 Meditation",
    "✍️ Writing",
    "🎓 Learning",
    "🔖 Other",
  ];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <button
          onClick={() => router.back()}
          className="group mb-6 px-4 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all flex items-center gap-2"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span>
          <span>Back</span>
        </button>
        <div className="mb-6">
          <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-4">{habit.name}</h1>
          {habit.description && (
            <p className="text-lg text-muted-foreground">{habit.description}</p>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="text-3xl mb-3">🎯</div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                Activity Type
              </h3>
              <p className="text-2xl font-bold">
                {activityTypes[habit.activityType] || "Unknown"}
              </p>
            </div>
          </div>
          <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="text-3xl mb-3">📊</div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                Total Records
              </h3>
              <p className="text-3xl font-bold">{recordCount}</p>
            </div>
          </div>
        </div>

        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative">
            <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
              <span>➕</span>
              <span>Record Activity</span>
            </h3>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">
                  Activity Type
                </label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(Number(e.target.value))}
                  className="w-full px-4 py-3 border-2 rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                >
                  {activityTypes.slice(1).map((type, index) => (
                    <option key={index + 1} value={index + 1}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleRecordActivity}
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
                    <span>Record Activity</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {luminaDiary.message && (
          <div className="p-4 rounded-xl border-2 bg-card/50 backdrop-blur-sm">
            <p className="text-sm text-muted-foreground whitespace-pre-line">{luminaDiary.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}

