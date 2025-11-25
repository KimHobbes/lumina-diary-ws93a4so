"use client";

import { useEffect, useState } from "react";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function AnalyticsPage() {
  const [stats, setStats] = useState<{
    totalDiaries: number;
    totalMoodRecords: number;
    averageMood: number | undefined;
    totalHabitRecords: number;
  }>({
    totalDiaries: 0,
    totalMoodRecords: 0,
    averageMood: undefined,
    totalHabitRecords: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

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
    const loadStats = async () => {
      if (!luminaDiary.contractAddress) {
        setIsLoading(false);
        return;
      }

      try {
        const totalDiaries = luminaDiary.diaryCount ?? 0;
        const totalMoodRecords = (await luminaDiary.getMoodCount()) ?? 0;

        // Calculate total mood count: independent mood records + diary entries (each diary has a mood)
        const totalMoodCount = totalMoodRecords + totalDiaries;
        console.log("Analytics - Mood count breakdown:", {
          moodRecords: totalMoodRecords,
          diaries: totalDiaries,
          total: totalMoodCount,
        });

        // Calculate average mood
        let averageMood: number | undefined = undefined;
        if (totalMoodCount > 0 && fhevmInstance && ethersSigner) {
          const totalMoodSumHandle = await luminaDiary.getTotalMoodSum();
          if (totalMoodSumHandle && totalMoodSumHandle !== "0x0000000000000000000000000000000000000000000000000000000000000000") {
            const totalMoodSum = await luminaDiary.decryptMood(
              totalMoodSumHandle,
              luminaDiary.contractAddress
            );
            if (totalMoodSum !== undefined && !isNaN(totalMoodSum)) {
              // Validate: totalMoodSum should not exceed totalMoodCount * 10
              const maxPossibleSum = totalMoodCount * 10;
              if (totalMoodSum > maxPossibleSum) {
                console.error("Analytics - Invalid totalMoodSum:", {
                  totalMoodSum,
                  totalMoodCount,
                  maxPossibleSum,
                  message: "totalMoodSum exceeds maximum possible value (count * 10)",
                });
                averageMood = undefined;
              } else {
                // Calculate average: totalMoodSum includes moods from both diaries and independent mood records
                averageMood = totalMoodSum / totalMoodCount;
                console.log("Analytics - Average mood calculation:", {
                  totalMoodSum,
                  totalMoodCount,
                  average: averageMood,
                  formula: `${totalMoodSum} / ${totalMoodCount} = ${averageMood}`,
                });
                
                // Clamp average to 0-10 range (sanity check)
                averageMood = Math.max(0, Math.min(10, averageMood));
              }
            }
          }
        }

        // Get total habit records count
        const totalHabitRecords = (await luminaDiary.getTotalHabitRecordCount()) ?? 0;

        setStats({
          totalDiaries,
          totalMoodRecords,
          averageMood,
          totalHabitRecords,
        });
      } catch (error) {
        console.error("Failed to load analytics:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();
  }, [luminaDiary.contractAddress, luminaDiary.diaryCount, fhevmInstance, ethersSigner]);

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
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Analytics</h1>
        <p className="text-muted-foreground text-lg">Insights from your encrypted diary data</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground text-lg">Loading statistics...</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <div className="relative">
                <div className="text-3xl mb-3">📔</div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Total Diaries
                </h3>
                <p className="text-3xl font-bold">{stats.totalDiaries}</p>
              </div>
            </div>
            <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <div className="relative">
                <div className="text-3xl mb-3">😊</div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Mood Records
                </h3>
                <p className="text-3xl font-bold">{stats.totalMoodRecords}</p>
              </div>
            </div>
            <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <div className="relative">
                <div className="text-3xl mb-3">📊</div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Average Mood
                </h3>
                <p className="text-3xl font-bold">
                  {stats.averageMood !== undefined ? (
                    <span className="gradient-text">{stats.averageMood.toFixed(1)}<span className="text-lg text-muted-foreground">/10</span></span>
                  ) : (
                    <span className="text-muted-foreground">N/A</span>
                  )}
                </p>
              </div>
            </div>
            <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <div className="relative">
                <div className="text-3xl mb-3">🎯</div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Habit Records
                </h3>
                <p className="text-3xl font-bold">{stats.totalHabitRecords}</p>
              </div>
            </div>
          </div>

          <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
            <div className="relative">
              <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <span>📈</span>
                <span>Statistics Summary</span>
              </h3>
              <div className="space-y-4 text-lg text-muted-foreground">
                <p>
                  You have recorded <strong className="text-foreground">{stats.totalDiaries}</strong> diary entries
                  and <strong className="text-foreground">{stats.totalMoodRecords}</strong> mood records.
                </p>
                {stats.averageMood !== undefined && (
                  <p>
                    Your average mood score is <strong className="gradient-text">{stats.averageMood.toFixed(1)}/10</strong>.
                  </p>
                )}
                {stats.totalHabitRecords > 0 && (
                  <p>
                    You've tracked <strong className="text-foreground">{stats.totalHabitRecords}</strong> habit activities.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
