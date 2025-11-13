"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function DashboardPage() {
  const [totalDiaries, setTotalDiaries] = useState<number | undefined>(undefined);
  const [averageMood, setAverageMood] = useState<number | undefined>(undefined);
  const [moodCount, setMoodCount] = useState<number | undefined>(undefined);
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

  // Load dashboard statistics when contract and FHEVM are ready
  useEffect(() => {
    const loadData = async () => {
      if (!luminaDiary.contractAddress || fhevmStatus !== "ready") {
        setIsLoading(false);
        return;
      }

      if (!fhevmInstance || !ethersSigner) {
        setIsLoading(false);
        return;
      }

      try {
        // Load diary count
        if (luminaDiary.diaryCount !== undefined) {
          setTotalDiaries(luminaDiary.diaryCount);
        }

        // Load mood count (independent mood records only)
        const moodRecordCountValue = await luminaDiary.getMoodCount();
        setMoodCount(moodRecordCountValue);
        console.log("Dashboard - Mood record count:", moodRecordCountValue);
        console.log("Dashboard - Diary count:", luminaDiary.diaryCount);

        // Calculate total mood count: independent mood records + diary entries (each diary has a mood)
        const totalMoodCountValue = (moodRecordCountValue || 0) + (luminaDiary.diaryCount || 0);
        console.log("Dashboard - Total mood count (records + diaries):", totalMoodCountValue);
        console.log("Dashboard - Breakdown:", {
          moodRecords: moodRecordCountValue || 0,
          diaries: luminaDiary.diaryCount || 0,
          total: totalMoodCountValue,
        });

        // Calculate average mood
        if (totalMoodCountValue && totalMoodCountValue > 0) {
          console.log("Dashboard - Getting total mood sum...");
          const totalMoodSumHandle = await luminaDiary.getTotalMoodSum();
          console.log("Dashboard - Total mood sum handle:", totalMoodSumHandle);
          
          if (totalMoodSumHandle && totalMoodSumHandle !== "0x0000000000000000000000000000000000000000000000000000000000000000") {
            console.log("Dashboard - Decrypting total mood sum...");
            // Decrypt total mood sum
            const totalMoodSum = await luminaDiary.decryptMood(
              totalMoodSumHandle,
              luminaDiary.contractAddress
            );
            console.log("Dashboard - Decrypted total mood sum:", totalMoodSum);
            
            if (totalMoodSum !== undefined && !isNaN(totalMoodSum)) {
              // Validate: totalMoodSum should not exceed totalMoodCountValue * 10
              const maxPossibleSum = totalMoodCountValue * 10;
              if (totalMoodSum > maxPossibleSum) {
                console.error("Dashboard - Invalid totalMoodSum:", {
                  totalMoodSum,
                  totalMoodCountValue,
                  maxPossibleSum,
                  message: "totalMoodSum exceeds maximum possible value (count * 10)",
                });
                setAverageMood(undefined);
                return;
              }

              // Calculate average (division is done off-chain)
              // totalMoodSum includes moods from both diaries and independent mood records
              const avg = totalMoodSum / totalMoodCountValue;
              console.log("Dashboard - Average mood calculation:", {
                totalMoodSum,
                totalMoodCountValue,
                average: avg,
                formula: `${totalMoodSum} / ${totalMoodCountValue} = ${avg}`,
              });
              
              // Clamp average to 0-10 range (sanity check)
              const clampedAvg = Math.max(0, Math.min(10, avg));
              if (clampedAvg !== avg) {
                console.warn("Dashboard - Average mood out of range, clamped:", avg, "->", clampedAvg);
              }
              setAverageMood(clampedAvg);
            } else {
              console.warn("Dashboard - Failed to decrypt mood sum or result is NaN");
              setAverageMood(undefined);
            }
          } else {
            console.warn("Dashboard - Total mood sum handle is zero or invalid");
            setAverageMood(undefined);
          }
        } else {
          // No mood records or diaries, set average to undefined
          console.log("Dashboard - No mood data available");
          setAverageMood(undefined);
        }
      } catch (error) {
        console.error("Failed to load dashboard data:", error);
        setAverageMood(undefined);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [
    luminaDiary.contractAddress,
    luminaDiary.diaryCount,
    luminaDiary.getMoodCount,
    luminaDiary.getTotalMoodSum,
    luminaDiary.decryptMood,
    fhevmInstance,
    ethersSigner,
    fhevmStatus,
  ]);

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
        <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Dashboard</h1>
        <p className="text-muted-foreground text-lg">Overview of your encrypted diary journey</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="group p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
          <div className="relative">
            <div className="text-3xl mb-3">📔</div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Total Diaries</h3>
            <p className="text-3xl font-bold text-foreground">
              {isLoading ? (
                <span className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></span>
              ) : (
                totalDiaries ?? 0
              )}
            </p>
          </div>
        </div>
        
        <div className="group p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
          <div className="relative">
            <div className="text-3xl mb-3">😊</div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Average Mood</h3>
            <p className="text-3xl font-bold text-foreground">
              {isLoading ? (
                <span className="inline-block w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin"></span>
              ) : averageMood !== undefined ? (
                <span className="gradient-text">{averageMood.toFixed(1)}<span className="text-lg text-muted-foreground">/10</span></span>
              ) : moodCount === 0 ? (
                <span className="text-muted-foreground">No data</span>
              ) : (
                <span className="text-muted-foreground">Calculating...</span>
              )}
            </p>
          </div>
        </div>
        
        <div className="group p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
          <div className="relative">
            <div className="text-3xl mb-3">📊</div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Mood Records</h3>
            <p className="text-3xl font-bold text-foreground">
              {isLoading ? (
                <span className="inline-block w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin"></span>
              ) : (
                moodCount ?? 0
              )}
            </p>
          </div>
        </div>
        
        <div className="group p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
          <div className="relative">
            <div className="text-3xl mb-3">📅</div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Active Days</h3>
            <p className="text-3xl font-bold text-foreground">
              {isLoading ? (
                <span className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></span>
              ) : (
                totalDiaries ?? 0
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/diary/new"
          className="group p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-primary/10 transition-colors"></div>
          <div className="relative">
            <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">✍️</div>
            <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">Write New Diary</h3>
            <p className="text-sm text-muted-foreground">
              Record your thoughts and feelings
            </p>
            <div className="mt-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity">
              Start writing →
            </div>
          </div>
        </Link>
        
        <Link
          href="/mood"
          className="group p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-40 h-40 bg-accent/5 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-accent/10 transition-colors"></div>
          <div className="relative">
            <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">😊</div>
            <h3 className="text-xl font-bold mb-2 group-hover:text-accent transition-colors">Record Mood</h3>
            <p className="text-sm text-muted-foreground">
              Track your daily mood score
            </p>
            <div className="mt-4 text-accent opacity-0 group-hover:opacity-100 transition-opacity">
              Track mood →
            </div>
          </div>
        </Link>
        
        <Link
          href="/habits/new"
          className="group p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-40 h-40 bg-secondary/5 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-secondary/10 transition-colors"></div>
          <div className="relative">
            <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">🎯</div>
            <h3 className="text-xl font-bold mb-2 group-hover:text-secondary transition-colors">Add Habit</h3>
            <p className="text-sm text-muted-foreground">
              Create a new habit to track
            </p>
            <div className="mt-4 text-secondary opacity-0 group-hover:opacity-100 transition-opacity">
              Add habit →
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
