"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";
import { LuminaDiaryAddresses } from "@/abi/LuminaDiaryAddresses";
import { LuminaDiaryABI } from "@/abi/LuminaDiaryABI";

type LuminaDiaryInfoType = {
  abi: typeof LuminaDiaryABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

// Get LuminaDiary contract info by chain ID
function getLuminaDiaryByChainId(
  chainId: number | undefined
): LuminaDiaryInfoType {
  if (!chainId) {
    return { abi: LuminaDiaryABI.abi };
  }

  const entry =
    LuminaDiaryAddresses[chainId.toString() as keyof typeof LuminaDiaryAddresses];

  // Return default if entry not found or address is zero
  if (!entry || entry.address === ethers.ZeroAddress) {
    return { abi: LuminaDiaryABI.abi, chainId };
  }

  return {
    address: entry.address as `0x${string}`,
    chainId: entry.chainId ?? chainId,
    chainName: entry.chainName,
    abi: LuminaDiaryABI.abi,
  };
}

export const useLuminaDiary = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [diaryCount, setDiaryCount] = useState<number | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEncrypting, setIsEncrypting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const luminaDiaryRef = useRef<LuminaDiaryInfoType | undefined>(undefined);
  const isLoadingRef = useRef<boolean>(false);

  const luminaDiary = useMemo(() => {
    const c = getLuminaDiaryByChainId(chainId);
    luminaDiaryRef.current = c;
    if (!c.address) {
      setMessage(`LuminaDiary deployment not found for chainId=${chainId}.`);
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!luminaDiary) {
      return undefined;
    }
    return (
      Boolean(luminaDiary.address) &&
      luminaDiary.address !== ethers.ZeroAddress
    );
  }, [luminaDiary]);

  // Refresh diary count
  const refreshDiaryCount = useCallback(() => {
    if (isLoadingRef.current) {
      return;
    }

    if (
      !luminaDiaryRef.current ||
      !luminaDiaryRef.current?.chainId ||
      !luminaDiaryRef.current?.address ||
      !ethersReadonlyProvider
    ) {
      setDiaryCount(undefined);
      return;
    }

    isLoadingRef.current = true;
    setIsLoading(true);

    const thisChainId = luminaDiaryRef.current.chainId;
    const thisAddress = luminaDiaryRef.current.address;

    const contract = new ethers.Contract(
      thisAddress,
      luminaDiaryRef.current.abi,
      ethersReadonlyProvider
    );

    contract
      .getDiaryCount()
      .then((value: bigint) => {
        if (
          sameChain.current(thisChainId) &&
          thisAddress === luminaDiaryRef.current?.address
        ) {
          setDiaryCount(Number(value));
        }
        isLoadingRef.current = false;
        setIsLoading(false);
      })
      .catch((e: unknown) => {
        setMessage(`LuminaDiary.getDiaryCount() call failed! error=${e}`);
        isLoadingRef.current = false;
        setIsLoading(false);
      });
  }, [ethersReadonlyProvider, sameChain]);

  useEffect(() => {
    refreshDiaryCount();
  }, [refreshDiaryCount]);

  // Create diary
  const createDiary = useCallback(
    async (
      ipfsHash: string,
      mood: number,
      activities: number[]
    ): Promise<string | undefined> => {
      if (isLoadingRef.current || isEncrypting) {
        return undefined;
      }

      if (
        !luminaDiary.address ||
        !instance ||
        !ethersSigner ||
        mood < 0 ||
        mood > 10
      ) {
        return undefined;
      }

      const thisChainId = chainId;
      const thisAddress = luminaDiary.address;
      const thisEthersSigner = ethersSigner;

      setIsEncrypting(true);
      setMessage("Encrypting mood and activities...");

      const run = async () => {
        const isStale = () =>
          thisAddress !== luminaDiaryRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          await new Promise((resolve) => setTimeout(resolve, 100));

          // Validate contract address
          if (!thisAddress || thisAddress === ethers.ZeroAddress) {
            setMessage("Invalid contract address");
            return undefined;
          }

          // Validate user address
          if (!thisEthersSigner.address || thisEthersSigner.address === ethers.ZeroAddress) {
            setMessage("Invalid user address");
            return undefined;
          }

          // Log encryption details for debugging
          console.log("Encrypting with:", {
            contractAddress: thisAddress,
            userAddress: thisEthersSigner.address,
            mood,
            activitiesCount: activities.length,
          });

          // Encrypt mood
          setMessage("Encrypting mood...");
          const moodInput = instance.createEncryptedInput(
            thisAddress,
            thisEthersSigner.address
          );
          moodInput.add8(mood);
          const encryptedMood = await moodInput.encrypt();
          
          console.log("Mood encrypted:", {
            hasHandles: !!encryptedMood?.handles,
            handlesLength: encryptedMood?.handles?.length,
            hasProof: !!encryptedMood?.inputProof,
          });

          if (!encryptedMood || !encryptedMood.handles || encryptedMood.handles.length === 0) {
            setMessage("Failed to encrypt mood");
            return undefined;
          }

          if (isStale()) {
            setMessage("Operation cancelled");
            return undefined;
          }

          // Encrypt activities (handle empty array)
          setMessage(`Encrypting ${activities.length} activities...`);
          const activityInputs = await Promise.all(
            activities.map(async (activity, index) => {
              try {
                const input = instance.createEncryptedInput(
                  thisAddress,
                  thisEthersSigner.address
                );
                input.add8(activity);
                const encrypted = await input.encrypt();
                if (!encrypted || !encrypted.handles || encrypted.handles.length === 0) {
                  throw new Error(`Failed to encrypt activity ${index + 1}`);
                }
                return encrypted;
              } catch (err) {
                throw new Error(`Failed to encrypt activity ${index + 1}: ${err}`);
              }
            })
          );

          if (isStale()) {
            setMessage("Operation cancelled");
            return undefined;
          }

          setMessage("Calling contract...");

          const contract = new ethers.Contract(
            thisAddress,
            luminaDiary.abi,
            thisEthersSigner
          );

          // Ensure arrays match - activities can be empty
          const activityHandles = activityInputs.map((a) => a.handles[0]);
          const activityProofs = activityInputs.map((a) => a.inputProof);

          // Validate arrays match
          if (activityHandles.length !== activityProofs.length) {
            setMessage("Error: Activity handles and proofs length mismatch");
            return undefined;
          }

          // Validate encrypted inputs
          if (!encryptedMood.handles[0] || !encryptedMood.inputProof) {
            setMessage("Error: Invalid mood encryption");
            return undefined;
          }

          // Log contract call details
          console.log("Calling contract with:", {
            contractAddress: thisAddress,
            ipfsHash,
            moodHandle: encryptedMood.handles[0],
            moodProofLength: encryptedMood.inputProof?.length,
            activitiesCount: activityHandles.length,
            activityHandles: activityHandles.map(h => h.slice(0, 10) + "..."),
            activityProofsLength: activityProofs.map(p => p?.length),
          });

          // Try to estimate gas first to catch errors early
          setMessage("Estimating gas...");
          try {
            const estimatedGas = await contract.createDiary.estimateGas(
              ipfsHash,
              encryptedMood.handles[0],
              encryptedMood.inputProof,
              activityHandles,
              activityProofs
            );
            console.log("Gas estimation successful:", estimatedGas.toString());
          } catch (estimateError: any) {
            console.error("Gas estimation failed:", estimateError);
            console.error("Error details:", {
              code: estimateError?.code,
              reason: estimateError?.reason,
              data: estimateError?.data,
              message: estimateError?.message,
            });
            
            // Check for FHEVM-specific errors
            if (estimateError?.data) {
              const errorData = estimateError.data;
              if (typeof errorData === 'string' && errorData.includes('0x9de3392c')) {
                // This is a FHEVM encryption validation error
                // Common causes:
                // 1. Using real relayer but relayer is not running/configured
                // 2. Contract address mismatch between encryption and call
                // 3. Using mock mode but Hardhat node is not running
                const isLocalhost = thisChainId === 31337;
                const errorMsg = isLocalhost
                  ? "FHEVM encryption validation failed. " +
                    "You're using localhost (chainId 31337). " +
                    "Please ensure:\n" +
                    "1. Hardhat node is running: `npx hardhat node`\n" +
                    "2. Contract is deployed to localhost\n" +
                    "3. You're using `npm run dev:mock` to start the frontend"
                  : "FHEVM encryption validation failed. " +
                    "You're using a real network (not mock). " +
                    "Please ensure:\n" +
                    "1. FHEVM Relayer is running and properly configured\n" +
                    "2. Contract is deployed to the correct network\n" +
                    "3. Network configuration matches the relayer";
                
                throw new Error(errorMsg);
              }
              throw new Error(`Gas estimation failed: ${errorData}`);
            }
            throw estimateError;
          }

          setMessage("Sending transaction...");
          const tx = await contract.createDiary(
            ipfsHash,
            encryptedMood.handles[0],
            encryptedMood.inputProof,
            activityHandles,
            activityProofs
          );

          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();

          if (isStale()) {
            setMessage("Operation cancelled");
            return undefined;
          }

          setMessage(`Diary created! Status: ${receipt?.status}`);
          refreshDiaryCount();

          return receipt.hash;
        } catch (err: any) {
          // Extract more detailed error information
          let errorMessage = "Create diary failed!";
          
          if (err?.reason) {
            errorMessage += ` Reason: ${err.reason}`;
          } else if (err?.message) {
            errorMessage += ` Error: ${err.message}`;
          } else if (typeof err === "string") {
            errorMessage += ` ${err}`;
          }
          
          // Check for common FHEVM errors
          if (err?.data) {
            console.error("Contract error data:", err.data);
            if (err.data.includes("0x9de3392c")) {
              errorMessage += " - FHEVM encryption validation failed. Please check your encrypted inputs.";
            } else if (err.data.includes("0x428838c4")) {
              errorMessage += " - Invalid proof or handle. Encryption may have failed.";
            }
          }
          
          setMessage(errorMessage);
          console.error("Create diary error details:", err);
          return undefined;
        } finally {
          setIsEncrypting(false);
        }
      };

      return await run();
    },
    [
      luminaDiary.address,
      luminaDiary.abi,
      instance,
      ethersSigner,
      chainId,
      refreshDiaryCount,
      sameChain,
      sameSigner,
      isEncrypting,
    ]
  );

  // Record mood
  const recordMood = useCallback(
    async (mood: number): Promise<string | undefined> => {
      if (isLoadingRef.current || isEncrypting) {
        return undefined;
      }

      if (
        !luminaDiary.address ||
        !instance ||
        !ethersSigner ||
        mood < 0 ||
        mood > 10
      ) {
        return undefined;
      }

      const thisChainId = chainId;
      const thisAddress = luminaDiary.address;
      const thisEthersSigner = ethersSigner;

      setIsEncrypting(true);
      setMessage("Encrypting mood...");

      const run = async () => {
        const isStale = () =>
          thisAddress !== luminaDiaryRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          await new Promise((resolve) => setTimeout(resolve, 100));

          // Validate contract address
          if (!thisAddress || thisAddress === ethers.ZeroAddress) {
            setMessage("Invalid contract address");
            return undefined;
          }

          // Validate user address
          if (!thisEthersSigner.address || thisEthersSigner.address === ethers.ZeroAddress) {
            setMessage("Invalid user address");
            return undefined;
          }

          // Log encryption details for debugging
          console.log("Recording mood - Encrypting with:", {
            contractAddress: thisAddress,
            userAddress: thisEthersSigner.address,
            mood,
          });

          const moodInput = instance.createEncryptedInput(
            thisAddress,
            thisEthersSigner.address
          );
          moodInput.add8(mood);
          const encryptedMood = await moodInput.encrypt();

          console.log("Mood encrypted:", {
            hasHandles: !!encryptedMood?.handles,
            handlesLength: encryptedMood?.handles?.length,
            hasProof: !!encryptedMood?.inputProof,
          });

          if (!encryptedMood || !encryptedMood.handles || encryptedMood.handles.length === 0) {
            setMessage("Failed to encrypt mood");
            return undefined;
          }

          if (isStale()) {
            setMessage("Operation cancelled");
            return undefined;
          }

          setMessage("Calling contract...");

          const contract = new ethers.Contract(
            thisAddress,
            luminaDiary.abi,
            thisEthersSigner
          );

          // Log contract call details
          console.log("Calling recordMood with:", {
            contractAddress: thisAddress,
            moodHandle: encryptedMood.handles[0],
            moodProofLength: encryptedMood.inputProof?.length,
          });

          // Try to estimate gas first to catch errors early
          setMessage("Estimating gas...");
          try {
            const estimatedGas = await contract.recordMood.estimateGas(
              encryptedMood.handles[0],
              encryptedMood.inputProof
            );
            console.log("Gas estimation successful:", estimatedGas.toString());
          } catch (estimateError: any) {
            console.error("Gas estimation failed:", estimateError);
            console.error("Error details:", {
              code: estimateError?.code,
              reason: estimateError?.reason,
              data: estimateError?.data,
              message: estimateError?.message,
            });
            
            // Check for FHEVM-specific errors
            if (estimateError?.data) {
              const errorData = estimateError.data;
              if (typeof errorData === 'string' && errorData.includes('0x9de3392c')) {
                // This is a FHEVM encryption validation error
                const isLocalhost = thisChainId === 31337;
                const errorMsg = isLocalhost
                  ? "FHEVM encryption validation failed. " +
                    "You're using localhost (chainId 31337). " +
                    "Please ensure:\n" +
                    "1. Hardhat node is running: `npx hardhat node`\n" +
                    "2. Contract is deployed to localhost\n" +
                    "3. You're using `npm run dev:mock` to start the frontend"
                  : "FHEVM encryption validation failed. " +
                    "You're using a real network (not mock). " +
                    "Please ensure:\n" +
                    "1. FHEVM Relayer is running and properly configured\n" +
                    "2. Contract is deployed to the correct network\n" +
                    "3. Network configuration matches the relayer";
                
                throw new Error(errorMsg);
              }
              throw new Error(`Gas estimation failed: ${errorData}`);
            }
            throw estimateError;
          }

          setMessage("Sending transaction...");
          const tx = await contract.recordMood(
            encryptedMood.handles[0],
            encryptedMood.inputProof
          );

          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();

          if (isStale()) {
            setMessage("Operation cancelled");
            return undefined;
          }

          setMessage(`Mood recorded! Status: ${receipt?.status}`);

          return receipt.hash;
        } catch (err: any) {
          // Extract more detailed error information
          let errorMessage = "Record mood failed!";
          
          if (err?.reason) {
            errorMessage += ` Reason: ${err.reason}`;
          } else if (err?.message) {
            errorMessage += ` Error: ${err.message}`;
          } else if (typeof err === "string") {
            errorMessage += ` ${err}`;
          }
          
          // Check for common FHEVM errors
          if (err?.data) {
            console.error("Contract error data:", err.data);
            if (err.data.includes("0x9de3392c")) {
              errorMessage += " - FHEVM encryption validation failed. Please check your encrypted inputs.";
            } else if (err.data.includes("0x428838c4")) {
              errorMessage += " - Invalid proof or handle. Encryption may have failed.";
            }
          }
          
          setMessage(errorMessage);
          console.error("Record mood error details:", err);
          return undefined;
        } finally {
          setIsEncrypting(false);
        }
      };

      return await run();
    },
    [
      luminaDiary.address,
      luminaDiary.abi,
      instance,
      ethersSigner,
      chainId,
      sameChain,
      sameSigner,
      isEncrypting,
    ]
  );

  // Decrypt mood (works for both euint8 and euint32)
  const decryptMood = useCallback(
    async (
      encryptedMood: string,
      contractAddress: string
    ): Promise<number | undefined> => {
      if (!instance || !ethersSigner) {
        console.warn("Decrypt mood: Missing instance or signer");
        return undefined;
      }

      try {
        console.log("Decrypt mood: Creating new decryption signature (no cache)...", {
          contractAddress,
          handle: encryptedMood.slice(0, 20) + "...",
        });

        // Always create a new signature without using cache
        const sig = await FhevmDecryptionSignature.sign(
          instance,
          [contractAddress as `0x${string}`],
          ethersSigner
        );

        if (!sig) {
          console.error("Decrypt mood: Unable to build FHEVM decryption signature");
          setMessage("Unable to build FHEVM decryption signature");
          return undefined;
        }

        console.log("Decrypt mood: Calling userDecrypt...", {
          handle: encryptedMood.slice(0, 20) + "...",
          contractAddress,
        });

        const result = await instance.userDecrypt(
          [{ handle: encryptedMood, contractAddress: contractAddress as `0x${string}` }],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        console.log("Decrypt mood: userDecrypt result:", {
          resultKeys: Object.keys(result),
          hasHandle: encryptedMood in result,
          value: (result as Record<string, unknown>)[encryptedMood],
        });

        // Type-safe access to result
        const resultValue = (result as Record<string, unknown>)[encryptedMood];
        if (resultValue === undefined || resultValue === null) {
          console.error("Decrypt mood: Result does not contain the handle");
          setMessage("Decrypt mood failed: Result does not contain the handle");
          return undefined;
        }

        const decryptedValue = Number(resultValue);
        console.log("Decrypt mood: Decrypted value:", decryptedValue);

        if (isNaN(decryptedValue)) {
          console.error("Decrypt mood: Decrypted value is NaN");
          setMessage("Decrypt mood failed: Invalid decrypted value");
          return undefined;
        }

        return decryptedValue;
      } catch (err: any) {
        console.error("Decrypt mood error:", err);
        const errorMessage = err?.message || err?.toString() || "Unknown error";
        setMessage(`Decrypt mood failed! ${errorMessage}`);
        return undefined;
      }
    },
    [instance, ethersSigner, fhevmDecryptionSignatureStorage]
  );

  // Get diary
  const getDiary = useCallback(
    async (diaryId: number) => {
      if (!luminaDiary.address || !ethersReadonlyProvider) {
        return undefined;
      }

      try {
        const contract = new ethers.Contract(
          luminaDiary.address,
          luminaDiary.abi,
          ethersReadonlyProvider
        );

        const diary = await contract.getDiary(diaryId);
        return {
          id: Number(diary.id),
          timestamp: Number(diary.timestamp),
          ipfsHash: diary.ipfsHash,
          mood: diary.mood,
          activitiesCount: Number(diary.activitiesCount),
        };
      } catch (err) {
        setMessage(`Get diary failed! ${err}`);
        return undefined;
      }
    },
    [luminaDiary.address, luminaDiary.abi, ethersReadonlyProvider]
  );

  // Get mood count
  const getMoodCount = useCallback(async (): Promise<number | undefined> => {
    if (!luminaDiary.address || !ethersReadonlyProvider) {
      return undefined;
    }

    try {
      const contract = new ethers.Contract(
        luminaDiary.address,
        luminaDiary.abi,
        ethersReadonlyProvider
      );
      const count = await contract.getMoodCount();
      return Number(count);
    } catch (err) {
      setMessage(`Get mood count failed! ${err}`);
      return undefined;
    }
  }, [luminaDiary.address, luminaDiary.abi, ethersReadonlyProvider]);

  // Get mood record
  const getMoodRecord = useCallback(
    async (index: number) => {
      if (!luminaDiary.address || !ethersReadonlyProvider) {
        return undefined;
      }

      try {
        const contract = new ethers.Contract(
          luminaDiary.address,
          luminaDiary.abi,
          ethersReadonlyProvider
        );
        const record = await contract.getMoodRecord(index);
        return {
          timestamp: Number(record.timestamp),
          mood: record.mood,
        };
      } catch (err) {
        setMessage(`Get mood record failed! ${err}`);
        return undefined;
      }
    },
    [luminaDiary.address, luminaDiary.abi, ethersReadonlyProvider]
  );

  // Get total mood sum (encrypted)
  const getTotalMoodSum = useCallback(async () => {
    if (!luminaDiary.address || !ethersReadonlyProvider) {
      return undefined;
    }

    try {
      const contract = new ethers.Contract(
        luminaDiary.address,
        luminaDiary.abi,
        ethersReadonlyProvider
      );
      return await contract.getTotalMoodSum();
    } catch (err) {
      setMessage(`Get total mood sum failed! ${err}`);
      return undefined;
    }
  }, [luminaDiary.address, luminaDiary.abi, ethersReadonlyProvider]);

  // Record habit activity
  const recordHabitActivity = useCallback(
    async (habitId: number, activityType: number): Promise<string | undefined> => {
      if (isLoadingRef.current || isEncrypting) {
        return undefined;
      }

      if (
        !luminaDiary.address ||
        !instance ||
        !ethersSigner ||
        activityType < 0 ||
        activityType > 255
      ) {
        return undefined;
      }

      const thisChainId = chainId;
      const thisAddress = luminaDiary.address;
      const thisEthersSigner = ethersSigner;

      setIsEncrypting(true);
      setMessage("Encrypting activity...");

      const run = async () => {
        const isStale = () =>
          thisAddress !== luminaDiaryRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          await new Promise((resolve) => setTimeout(resolve, 100));

          const activityInput = instance.createEncryptedInput(
            thisAddress,
            thisEthersSigner.address
          );
          activityInput.add8(activityType);
          const encryptedActivity = await activityInput.encrypt();

          if (isStale()) {
            setMessage("Operation cancelled");
            return undefined;
          }

          setMessage("Calling contract...");

          const contract = new ethers.Contract(
            thisAddress,
            luminaDiary.abi,
            thisEthersSigner
          );

          const tx = await contract.recordHabitActivity(
            habitId,
            encryptedActivity.handles[0],
            encryptedActivity.inputProof
          );

          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();

          if (isStale()) {
            setMessage("Operation cancelled");
            return undefined;
          }

          setMessage(`Habit activity recorded! Status: ${receipt?.status}`);

          return receipt.hash;
        } catch (err) {
          setMessage(`Record habit activity failed! ${err}`);
          return undefined;
        } finally {
          setIsEncrypting(false);
        }
      };

      return await run();
    },
    [
      luminaDiary.address,
      luminaDiary.abi,
      instance,
      ethersSigner,
      chainId,
      sameChain,
      sameSigner,
      isEncrypting,
    ]
  );

  // Get habit record count
  const getHabitRecordCount = useCallback(
    async (habitId: number): Promise<number | undefined> => {
      if (!luminaDiary.address || !ethersReadonlyProvider) {
        return undefined;
      }

      try {
        const contract = new ethers.Contract(
          luminaDiary.address,
          luminaDiary.abi,
          ethersReadonlyProvider
        );
        const count = await contract.getHabitRecordCount(habitId);
        return Number(count);
      } catch (err) {
        setMessage(`Get habit record count failed! ${err}`);
        return undefined;
      }
    },
    [luminaDiary.address, luminaDiary.abi, ethersReadonlyProvider]
  );

  // Get total habit record count
  const getTotalHabitRecordCount = useCallback(async (): Promise<number | undefined> => {
    if (!luminaDiary.address || !ethersReadonlyProvider) {
      return undefined;
    }

    try {
      const contract = new ethers.Contract(
        luminaDiary.address,
        luminaDiary.abi,
        ethersReadonlyProvider
      );
      const count = await contract.getTotalHabitRecordCount();
      return Number(count);
    } catch (err) {
      setMessage(`Get total habit record count failed! ${err}`);
      return undefined;
    }
  }, [luminaDiary.address, luminaDiary.abi, ethersReadonlyProvider]);

  return {
    contractAddress: luminaDiary.address,
    isDeployed,
    diaryCount,
    isLoading,
    isEncrypting,
    message,
    createDiary,
    recordMood,
    decryptMood,
    getDiary,
    refreshDiaryCount,
    getMoodCount,
    getMoodRecord,
    getTotalMoodSum,
    recordHabitActivity,
    getHabitRecordCount,
    getTotalHabitRecordCount,
  };
};

