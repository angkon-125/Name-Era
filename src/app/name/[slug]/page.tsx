import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NameDetails } from "@/components/name-details";
import { getCurrentRecords, getRecordBySlug, getPublicRecords } from "@/lib/data/records";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPublicRecords().map((record) => ({ slug: record.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const record = getRecordBySlug(slug);
  if (!record) return { title: "Name not found" };
  return {
    title: `${record.forms.en} · ${record.forms.bn}`,
    description: `${record.forms.en}: ${record.meaning.en.join(", ")}. Origin: ${record.origin.join(", ")}.`,
    alternates: { canonical: `/name/${record.slug}` },
    openGraph: { title: `${record.forms.en} · Name Era`, description: record.meaning.en.join(", ") },
  };
}

export default async function NamePage({ params }: PageProps) {
  const { slug } = await params;
  const record = getRecordBySlug(slug);
  if (!record) notFound();
  const all = getCurrentRecords();
  const related = record.relatedIds.map((id) => all.find((item) => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  return <NameDetails record={record} related={related} />;
}
