"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLuminaDiary } from "@/hooks/useLuminaDiary";
import { useIPFS } from "@/hooks/useIPFS";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function NewDiaryPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [activities, setActivities] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const { upload, isUploading } = useIPFS();

  // Debug: Log current network and FHEVM status
  useEffect(() => {
    console.log("Diary creation page - Network info:", {
      chainId,
      contractAddress: luminaDiary.contractAddress,
      isDeployed: luminaDiary.isDeployed,
      fhevmStatus,
      accounts: ethersSigner?.address,
    });
  }, [chainId, luminaDiary.contractAddress, luminaDiary.isDeployed, fhevmStatus, ethersSigner]);

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleToggleActivity = (activityId: number) => {
    if (activities.includes(activityId)) {
      setActivities(activities.filter((a) => a !== activityId));
    } else {
      setActivities([...activities, activityId]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert("Please fill in title and content");
      return;
    }

    if (!luminaDiary.contractAddress) {
      alert("Contract not deployed on this network");
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload to IPFS
      const ipfsHash = await upload({
        title,
        content,
        tags,
        createdAt: Date.now(),
      });

      // Create diary on chain
      const txHash = await luminaDiary.createDiary(ipfsHash, mood, activities);

      if (txHash) {
        router.push("/diary");
      }
    } catch (error) {
      console.error("Failed to create diary:", error);
      alert(`Failed to create diary: ${error}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!luminaDiary.isDeployed) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            Contract not deployed on this network. Please deploy the contract first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold gradient-text mb-2">Write New Diary</h1>
        <p className="text-muted-foreground text-lg">Record your thoughts and feelings</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative space-y-6">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 border-2 rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="Enter diary title..."
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Content</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-4 py-3 border-2 rounded-xl bg-background min-h-[300px] focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-y"
                placeholder="Write your thoughts here..."
                required
              />
            </div>
          </div>
        </div>

        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative">
            <label className="block text-sm font-semibold text-foreground mb-4 uppercase tracking-wide">
              Mood Score: <span className="text-2xl font-bold gradient-text">{mood}/10</span>
            </label>
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <span className="text-sm text-muted-foreground">😢 Very Bad</span>
                <span className="text-sm text-muted-foreground">Excellent 😊</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                value={mood}
                onChange={(e) => setMood(Number(e.target.value))}
                className="w-full h-4 slider"
                style={{
                  background: `linear-gradient(to right, hsl(var(--primary)) 0%, hsl(var(--primary)) ${(mood / 10) * 100}%, hsl(var(--muted)) ${(mood / 10) * 100}%, hsl(var(--muted)) 100%)`
                }}
              />
              <div className="flex justify-between text-xs text-muted-foreground px-2">
                {[0, 2, 4, 6, 8, 10].map((value) => (
                  <span key={value} className={value === mood ? "font-bold text-primary" : ""}>{value}</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative">
            <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Tags</label>
            <div className="flex gap-3 mb-4">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
                className="flex-1 px-4 py-3 border-2 rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="Add a tag and press Enter"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-6 py-3 bg-gradient-to-r from-secondary to-accent text-secondary-foreground rounded-xl font-semibold hover:scale-105 transition-transform shadow-lg"
              >
                Add
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-4 py-2 bg-gradient-to-r from-primary/20 to-secondary/20 text-primary rounded-full text-sm font-medium border border-primary/30 flex items-center gap-2"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-destructive transition-colors font-bold"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative">
            <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">Activities</label>
            <p className="text-sm text-muted-foreground mb-4">
              Select activities you did today (multiple selection allowed)
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { id: 1, name: "Exercise", icon: "🏃" },
                { id: 2, name: "Reading", icon: "📚" },
                { id: 3, name: "Meditation", icon: "🧘" },
                { id: 4, name: "Writing", icon: "✍️" },
                { id: 5, name: "Learning", icon: "🎓" },
                { id: 6, name: "Social", icon: "👥" },
              ].map((activity) => (
                <label
                  key={activity.id}
                  className={`group flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                    activities.includes(activity.id)
                      ? "bg-gradient-to-r from-primary/20 to-secondary/20 border-primary shadow-md"
                      : "bg-background hover:bg-accent/50 hover:border-primary/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={activities.includes(activity.id)}
                    onChange={() => handleToggleActivity(activity.id)}
                    className="w-5 h-5 rounded border-2 border-primary text-primary focus:ring-2 focus:ring-primary"
                  />
                  <span className="text-2xl">{activity.icon}</span>
                  <span className="font-medium">{activity.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={isSubmitting || isUploading || fhevmStatus !== "ready"}
            className="flex-1 px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold text-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {isSubmitting || isUploading ? (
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
                <span>💾</span>
                <span>Create Diary</span>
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
      </form>
    </div>
  );
}

