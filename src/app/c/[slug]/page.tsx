import type { Metadata } from "next";
import { PartnerLanding } from "@/features/appearance/partner-landing";

export const metadata: Metadata = { title: "Bem-vinda ao FORGE" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PartnerLanding slug={slug} />;
}
