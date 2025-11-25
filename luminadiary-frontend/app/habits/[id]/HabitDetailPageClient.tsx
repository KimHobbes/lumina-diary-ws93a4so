"use client";

import { usePathname, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import HabitDetailClient from "./HabitDetailClient";

// Client component that extracts the actual ID from the URL
// This allows any ID to be accessed without needing to pre-generate all pages
export default function HabitDetailPageClient({ initialId }: { initialId: string }) {
  const pathname = usePathname();
  const params = useParams();
  const [id, setId] = useState<string>(initialId || "0");

  useEffect(() => {
    // Extract ID from pathname: /habits/382179/ -> 382179
    // This works for any ID, even if not in generateStaticParams
    const pathParts = pathname.split("/").filter(Boolean);
    const paramId = params?.id;
    const extractedId = pathParts[1] || (typeof paramId === 'string' ? paramId : Array.isArray(paramId) ? paramId[0] : undefined) || initialId || "0";
    setId(extractedId);
  }, [pathname, params, initialId]);
  
  return <HabitDetailClient habitId={id} />;
}

