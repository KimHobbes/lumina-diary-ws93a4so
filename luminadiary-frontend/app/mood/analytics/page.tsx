"use client";

import { useEffect, useState } from "react";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function MoodAnalyticsPage() {
  const [moodRecords, setMoodRecords] = useState<Array<{
    date: string;
    mood: number;
    timestamp: number;
  }>>([]);
  const [averageMood, setAverageMood] = useState<number | undefined>(undefined);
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
    const loadMoodData = async () => {
      if (!luminaDiary.contractAddress || !fhevmInstance || !ethersSigner) {
        setIsLoading(false);
        return;
      }

      try {
        const count = await luminaDiary.getMoodCount();
        if (!count || count === 0) {
          setIsLoading(false);
          return;
        }

        // Load all mood records
        const records = [];
        let totalMood = 0;

        for (let i = 0; i < count; i++) {
          const record = await luminaDiary.getMoodRecord(i);
          if (record) {
            // Decrypt mood
            const decryptedMood = await luminaDiary.decryptMood(
              record.mood,
              luminaDiary.contractAddress
            );
            if (decryptedMood !== undefined) {
              const date = new Date(record.timestamp * 1000);
              records.push({
                date: date.toLocaleDateString(),
                mood: decryptedMood,
                timestamp: record.timestamp,
              });
              totalMood += decryptedMood;
            }
          }
        }

        // Sort by timestamp
        records.sort((a, b) => a.timestamp - b.timestamp);

        setMoodRecords(records);
        setAverageMood(totalMood / count);
      } catch (error) {
        console.error("Failed to load mood analytics:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadMoodData();
  }, [luminaDiary.contractAddress, fhevmInstance, ethersSigner]);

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
        <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Mood Analytics</h1>
        <p className="text-muted-foreground text-lg">Visualize your mood trends over time</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground text-lg">Loading mood data...</p>
        </div>
      ) : moodRecords.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📊</div>
          <h3 className="text-2xl font-bold mb-2 text-foreground">No mood records yet</h3>
          <p className="text-muted-foreground mb-6">Start recording your mood to see analytics!</p>
          <a
            href="/mood"
            className="inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold hover:scale-105 transition-transform"
          >
            Record Mood
          </a>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <div className="relative">
                <div className="text-3xl mb-3">📊</div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Average Mood
                </h3>
                <p className="text-3xl font-bold">
                  {averageMood !== undefined ? (
                    <span className="gradient-text">{averageMood.toFixed(1)}<span className="text-lg text-muted-foreground">/10</span></span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </p>
              </div>
            </div>
            <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <div className="relative">
                <div className="text-3xl mb-3">📝</div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Total Records
                </h3>
                <p className="text-3xl font-bold">{moodRecords.length}</p>
              </div>
            </div>
            <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <div className="relative">
                <div className="text-3xl mb-3">😊</div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                  Latest Mood
                </h3>
                <p className="text-3xl font-bold">
                  {moodRecords.length > 0 ? (
                    <span className="gradient-text">{moodRecords[moodRecords.length - 1].mood}<span className="text-lg text-muted-foreground">/10</span></span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
            <div className="relative">
              <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <span>📈</span>
                <span>Mood Trend</span>
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={moodRecords}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                  <XAxis 
                    dataKey="date" 
                    stroke="hsl(var(--muted-foreground))"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    domain={[0, 10]} 
                    stroke="hsl(var(--muted-foreground))"
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="mood"
                    stroke="url(#moodGradient)"
                    strokeWidth={3}
                    dot={{ fill: 'hsl(var(--primary))', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <defs>
                    <linearGradient id="moodGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="hsl(var(--primary))" />
                      <stop offset="50%" stopColor="hsl(var(--secondary))" />
                      <stop offset="100%" stopColor="hsl(var(--accent))" />
                    </linearGradient>
                  </defs>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
