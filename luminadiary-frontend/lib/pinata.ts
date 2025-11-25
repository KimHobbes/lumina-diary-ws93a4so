export const PINATA_CONFIG = {
  apiKey: "c02bc9312d1f884a6679",
  apiSecret: "48db881154d0e3e5367955ff0691e9e4670df498bdd15d8ccc4f8a13c404be22",
  jwt: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiIzOGY2ZTA3NS1hMTc4LTQ5ZWItOTBlMC1jMDYwNWU3MmJiZjMiLCJlbWFpbCI6ImdhbGF4eWluYmx1ZUBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiYzAyYmM5MzEyZDFmODg0YTY2NzkiLCJzY29wZWRLZXlTZWNyZXQiOiI0OGRiODgxMTU0ZDBlM2U1MzY3OTU1ZmYwNjkxZTllNDY3MGRmNDk4YmRkMTVkOGNjYzRmOGExM2M0MDRiZTIyIiwiZXhwIjoxNzkyNzE3Mjc4fQ.b4h89GpGK-TU65lP30jTnDhHrjkx--ss8TCIGePCaB8",
};

export async function uploadToIPFS(data: {
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
}): Promise<string> {
  const formData = new FormData();
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  formData.append("file", blob, "diary-entry.json");

  const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PINATA_CONFIG.jwt}`,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Failed to upload to IPFS: ${response.statusText}`);
  }

  const result = await response.json();
  return result.IpfsHash;
}

export async function fetchFromIPFS(cid: string): Promise<{
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
}> {
  // Try multiple gateways with fallback (in order of preference)
  const gateways = [
    `https://ipfs.io/ipfs/${cid}`, // Start with public gateway (CORS-friendly)
    `https://dweb.link/ipfs/${cid}`, // Protocol Labs gateway
    `https://cloudflare-ipfs.com/ipfs/${cid}`, // Cloudflare gateway
    `https://gateway.pinata.cloud/ipfs/${cid}`, // Pinata as last resort (may have CORS issues)
  ];

  let lastError: Error | null = null;

  for (const gateway of gateways) {
    let timeoutId: NodeJS.Timeout | null = null;
    try {
      // Create AbortController for timeout
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch(gateway, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      });

      if (timeoutId) clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return data;
      } else if (response.status === 429) {
        // Rate limited, try next gateway
        console.warn(`Gateway ${gateway} rate limited, trying next...`);
        continue;
      } else {
        lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
        continue;
      }
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);
      
      lastError = err instanceof Error ? err : new Error(String(err));
      // If it's a CORS error, try next gateway
      if (err instanceof TypeError && err.message.includes('CORS')) {
        console.warn(`Gateway ${gateway} blocked by CORS, trying next...`);
        continue;
      }
      // If it's an abort error (timeout), try next gateway
      if (err instanceof Error && err.name === 'AbortError') {
        console.warn(`Gateway ${gateway} timeout, trying next...`);
        continue;
      }
      // For other errors, continue to next gateway
      continue;
    }
  }

  // All gateways failed
  throw new Error(`Failed to fetch from IPFS after trying ${gateways.length} gateways: ${lastError?.message || 'Unknown error'}`);
}

