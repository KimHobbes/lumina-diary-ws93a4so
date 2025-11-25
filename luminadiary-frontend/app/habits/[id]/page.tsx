import HabitDetailPageClient from "./HabitDetailPageClient";

// With standard export (not static), we can handle dynamic routes without generateStaticParams
// The client component will handle all dynamic IDs
export default async function HabitDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HabitDetailPageClient initialId={id} />;
}
