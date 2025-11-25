"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitStats, setHabitStats] = useState<Record<number, number>>({});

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
    // Load habits from localStorage
    const storedHabits = JSON.parse(localStorage.getItem("habits") || "[]");
    setHabits(storedHabits);

    // Load habit stats from contract
    const loadStats = async () => {
      if (!luminaDiary.contractAddress) {
        return;
      }

      const stats: Record<number, number> = {};
      for (const habit of storedHabits) {
        const count = await luminaDiary.getHabitRecordCount(habit.id);
        if (count !== undefined) {
          stats[habit.id] = count;
        }
      }
      setHabitStats(stats);
    };

    loadStats();
  }, [luminaDiary.contractAddress]);

  if (!luminaDiary.isDeployed) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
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
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Habits</h1>
          <p className="text-muted-foreground">Track your daily habits</p>
        </div>
        <Link
          href="/habits/new"
          className="group px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
        >
          <span>➕</span>
          <span>Add Habit</span>
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </Link>
      </div>

      {habits.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🎯</div>
          <h3 className="text-2xl font-bold mb-2 text-foreground">No habits yet</h3>
          <p className="text-muted-foreground mb-6">Create your first habit to start tracking!</p>
          <Link
            href="/habits/new"
            className="inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold hover:scale-105 transition-transform"
          >
            Create First Habit
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {habits.map((habit) => {
            const activityTypes = [
              "",
              "🏃 Exercise",
              "📚 Reading",
              "🧘 Meditation",
              "✍️ Writing",
              "🎓 Learning",
              "🔖 Other",
            ];
            const count = habitStats[habit.id] ?? 0;

            return (
              <Link
                key={habit.id}
                href={`/habits/${habit.id}`}
                className="group p-6 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-primary/10 transition-colors"></div>
                <div className="relative">
                  <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">🎯</div>
                  <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">{habit.name}</h3>
                  {habit.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {habit.description}
                    </p>
                  )}
                  <div className="flex justify-between items-center pt-4 border-t border-border/50">
                    <span className="text-sm font-medium text-muted-foreground">
                      {activityTypes[habit.activityType] || "Unknown"}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold">
                      {count} {count === 1 ? "record" : "records"}
                    </span>
                  </div>
                  <div className="mt-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-sm font-medium">
                    View details →
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
