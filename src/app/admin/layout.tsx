import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Links admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-[100dvh] bg-black">{children}</div>;
}
