"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useIPFS } from "@/hooks/useIPFS";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function DiaryPage() {
  const [diaries, setDiaries] = useState<Array<{
    id: number;
    title: string;
    timestamp: number;
    ipfsHash: string;
  }>>([]);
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

  const { fetch } = useIPFS();

  useEffect(() => {
    const loadDiaries = async () => {
      if (!luminaDiary.contractAddress || !luminaDiary.diaryCount) {
        setIsLoading(false);
        return;
      }

      try {
        const count = luminaDiary.diaryCount;
        const diaryList = [];

        for (let i = 0; i < count; i++) {
          const diary = await luminaDiary.getDiary(i);
          if (diary) {
            try {
              const content = await fetch(diary.ipfsHash);
              diaryList.push({
                id: diary.id,
                title: content.title || `Diary Entry ${diary.id}`,
                timestamp: diary.timestamp,
                ipfsHash: diary.ipfsHash,
              });
            } catch (error) {
              console.error(`Failed to load IPFS content for diary ${i}:`, error);
              // Still add the diary entry with a fallback title
              diaryList.push({
                id: diary.id,
                title: `Diary Entry ${diary.id} (IPFS: ${diary.ipfsHash.slice(0, 8)}...)`,
                timestamp: diary.timestamp,
                ipfsHash: diary.ipfsHash,
              });
            }
          }
        }

        setDiaries(diaryList);
      } catch (error) {
        console.error("Failed to load diaries:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDiaries();
  }, [luminaDiary.contractAddress, luminaDiary.diaryCount, fhevmInstance]);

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
          <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Diary</h1>
          <p className="text-muted-foreground">Your encrypted diary entries</p>
        </div>
        <Link
          href="/diary/new"
          className="group px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
        >
          <span>✍️</span>
          <span>Write New Diary</span>
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground text-lg">Loading diaries...</p>
        </div>
      ) : diaries.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📔</div>
          <h3 className="text-2xl font-bold mb-2 text-foreground">No diaries yet</h3>
          <p className="text-muted-foreground mb-6">Create your first diary entry to get started!</p>
          <Link
            href="/diary/new"
            className="inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold hover:scale-105 transition-transform"
          >
            Create First Diary
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {diaries.map((diary) => {
            const date = new Date(diary.timestamp * 1000);
            return (
              <Link
                key={diary.id}
                href={`/diary/${diary.id}`}
                className="group p-6 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-primary/10 transition-colors"></div>
                <div className="relative">
                  <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">📝</div>
                  <h3 className="text-xl font-bold mb-3 line-clamp-2 group-hover:text-primary transition-colors">{diary.title}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <span>📅</span>
                    <span>{date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
                  <div className="mt-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-sm font-medium">
                    Read more →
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
