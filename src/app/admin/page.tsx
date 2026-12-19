import { loadReyosAdminState } from "@/lib/reyos/queries";
import { Reyos2Workspace } from "@/components/preview/admin/Reyos2Workspace";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { profile, initialState } = await loadReyosAdminState();
  return <Reyos2Workspace initialServerState={initialState} staffDisplayName={profile.full_name} />;
}
