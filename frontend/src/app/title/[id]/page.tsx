import { TitleDetailClient } from "@/components/TitleDetailClient";

export default async function TitlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TitleDetailClient videoId={id} />;
}
