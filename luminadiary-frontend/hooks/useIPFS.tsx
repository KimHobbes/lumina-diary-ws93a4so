"use client";

import { useState, useCallback } from "react";
import { uploadToIPFS, fetchFromIPFS } from "@/lib/pinata";

export function useIPFS() {
  const [isUploading, setIsUploading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const upload = useCallback(
    async (data: {
      title: string;
      content: string;
      tags: string[];
      createdAt: number;
    }) => {
      setIsUploading(true);
      setError(null);
      try {
        const cid = await uploadToIPFS(data);
        return cid;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  const fetch = useCallback(async (cid: string) => {
    setIsFetching(true);
    setError(null);
    try {
      const data = await fetchFromIPFS(cid);
      return data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      throw error;
    } finally {
      setIsFetching(false);
    }
  }, []);

  return {
    upload,
    fetch,
    isUploading,
    isFetching,
    error,
  };
}



