import type { Metadata } from "next";
import { ChallengesMaintenance } from "@/features/challenges/challenges-maintenance";

export const metadata: Metadata = { title: "Desafios" };

// Os desafios estão sendo repensados; os dados de quem já participa ficam guardados.
export default function Page() {
  return <ChallengesMaintenance />;
}
