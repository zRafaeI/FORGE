import type { Metadata } from "next";
import { Suspense } from "react";
import { PalavraPage } from "@/features/palavra/palavra-page";

export const metadata: Metadata = { title: "Palavra de Ferro" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PalavraPage />
    </Suspense>
  );
}
