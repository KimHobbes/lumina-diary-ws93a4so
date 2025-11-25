"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useIPFS } from "@/hooks/useIPFS";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function DiaryDetailClient({ diaryId }: { diaryId: string }) {
  const router = useRouter();
  const id = Number(diaryId);

  const [diaryData, setDiaryData] = useState<{
    id: number;
    timestamp: number;
    ipfsHash: string;
    mood: string;
    activitiesCount: number;
  } | null>(null);
  const [ipfsContent, setIpfsContent] = useState<{
    title: string;
    content: string;
    tags: string[];
    createdAt: number;
  } | null>(null);
  const [decryptedMood, setDecryptedMood] = useState<number | undefined>(undefined);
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
    const loadDiary = async () => {
      if (!luminaDiary.contractAddress) {
        setIsLoading(false);
        return;
      }

      try {
        const diary = await luminaDiary.getDiary(id);
        if (diary) {
          setDiaryData({
            id: diary.id,
            timestamp: diary.timestamp,
            ipfsHash: diary.ipfsHash,
            mood: diary.mood,
            activitiesCount: diary.activitiesCount,
          });

          // Load IPFS content with error handling
          try {
            const content = await fetch(diary.ipfsHash);
            setIpfsContent(content);
          } catch (ipfsError) {
            console.error("Failed to load IPFS content:", ipfsError);
            // Set fallback content if IPFS fails
            setIpfsContent({
              title: `Diary Entry ${diary.id}`,
              content: `Unable to load content from IPFS.\n\nIPFS Hash: ${diary.ipfsHash}\n\nPlease try refreshing the page or check your internet connection.`,
              tags: [],
              createdAt: diary.timestamp * 1000,
            });
          }

          // Decrypt mood
          if (diary.mood && fhevmInstance && ethersSigner) {
            try {
              const mood = await luminaDiary.decryptMood(
                diary.mood,
                luminaDiary.contractAddress
              );
              setDecryptedMood(mood);
            } catch (decryptError) {
              console.error("Failed to decrypt mood:", decryptError);
            }
          }
        }
      } catch (error) {
        console.error("Failed to load diary:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDiary();
  }, [id, luminaDiary.contractAddress, fhevmInstance, ethersSigner]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground text-lg">Loading diary...</p>
        </div>
      </div>
    );
  }

  if (!diaryData) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📔</div>
          <h2 className="text-2xl font-bold mb-2">Diary not found</h2>
          <p className="text-muted-foreground mb-6">The diary entry you're looking for doesn't exist.</p>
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

  // Use fallback content if IPFS content is not loaded
  const displayContent = ipfsContent || {
    title: `Diary Entry ${diaryData.id}`,
    content: `Loading content from IPFS...\n\nIPFS Hash: ${diaryData.ipfsHash}`,
    tags: [],
    createdAt: diaryData.timestamp * 1000,
  };

  const date = new Date(diaryData.timestamp * 1000);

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
          <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-4">{displayContent.title}</h1>
          <div className="flex items-center gap-4 text-muted-foreground">
            <span className="flex items-center gap-2">
              <span>📅</span>
              <span>{date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </span>
            <span className="flex items-center gap-2">
              <span>🕐</span>
              <span>{date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative prose prose-lg max-w-none dark:prose-invert">
            <p className="whitespace-pre-wrap leading-relaxed text-foreground">{displayContent.content}</p>
          </div>
          {!ipfsContent && (
            <div className="mt-6 p-4 bg-yellow-100 dark:bg-yellow-900/20 border-2 border-yellow-300 dark:border-yellow-700 rounded-xl text-sm text-yellow-800 dark:text-yellow-200">
              ⚠️ Unable to load content from IPFS. Please check your internet connection or try again later.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="text-3xl mb-3">😊</div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                Mood Score
              </h3>
              <p className="text-3xl font-bold">
                {decryptedMood !== undefined ? (
                  <span className="gradient-text">{decryptedMood}<span className="text-lg text-muted-foreground">/10</span></span>
                ) : (
                  <span className="text-muted-foreground">Decrypting...</span>
                )}
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl border-2 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm card-hover relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="text-3xl mb-3">🎯</div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                Activities
              </h3>
              <p className="text-3xl font-bold">{diaryData.activitiesCount}</p>
            </div>
          </div>
        </div>

        {displayContent.tags && displayContent.tags.length > 0 && (
          <div className="p-6 rounded-2xl border-2 bg-card/50 backdrop-blur-sm">
            <h3 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wide">
              Tags
            </h3>
            <div className="flex flex-wrap gap-3">
              {displayContent.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-4 py-2 bg-gradient-to-r from-primary/20 to-secondary/20 text-primary rounded-full text-sm font-medium border border-primary/30"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

