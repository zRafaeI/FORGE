import { ThemeLink } from "@/features/appearance/theme-link";

export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ThemeLink id={id} />;
}
