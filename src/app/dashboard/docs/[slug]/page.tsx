import { notFound } from "next/navigation";
import { getDoc } from "@/lib/docs/registry";
import DocViewer from "./DocViewer";

export default async function DocPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = getDoc(slug);
  if (!doc) notFound();
  return <DocViewer doc={doc} />;
}
