import type { Metadata } from "next";
import { AdminPreviewShell } from "@/components/preview/admin/AdminPreviewShell";

export const metadata: Metadata = {
  title: "Pan de Rey · CMS Mockup",
};

export default function AdminPreviewLayout({ children }: { children: React.ReactNode }) {
  return <AdminPreviewShell>{children}</AdminPreviewShell>;
}
