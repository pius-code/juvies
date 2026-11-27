import { WatchPlayer } from "@/components/WatchPlayer";

export default async function WatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <WatchPlayer videoId={id} />;
}
