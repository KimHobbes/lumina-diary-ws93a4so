/**
 * CDN URL for Zama Relayer SDK (for production mode)
 * IMPORTANT: Use UMD format (.umd.cjs) for browser loading
 * ES module format (.js) contains import.meta and cannot be loaded as a regular script
 */
export const SDK_CDN_URL =
  "https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs";

/**
 * Local path for Relayer SDK (fallback)
 * Download: curl -o public/relayer-sdk-js.umd.cjs "https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs"
 */
export const SDK_LOCAL_URL = "/relayer-sdk-js.umd.cjs";
