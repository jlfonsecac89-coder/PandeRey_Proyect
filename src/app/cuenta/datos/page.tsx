import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { decryptFieldFromStorage } from "@/lib/crypto/encrypt-field";
import { formatRut } from "@/lib/rut";
import { ProfileForm } from "./ProfileForm";
import { DeleteAccountForm } from "./DeleteAccountForm";

export default async function DatosPage() {
  const profile = await getCurrentProfile();
  if (!profile) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: extra } = await supabase
    .from("profiles")
    .select("rut_encrypted, gender, birth_date")
    .eq("id", profile.id)
    .single();
  const rut = extra?.rut_encrypted ? formatRut(decryptFieldFromStorage(extra.rut_encrypted)) : "";

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Perfil</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#FFFFFF] md:text-3xl">
              Mis datos
            </h1>
          </div>
          <span className="text-[12px] text-[#A8A095]">* Campos obligatorios</span>
        </div>
        <div className="mt-5">
          <ProfileForm
            email={user?.email ?? ""}
            fullName={profile.full_name}
            phone={profile.phone}
            rut={rut}
            gender={extra?.gender ?? ""}
            birthDate={extra?.birth_date ?? ""}
          />
        </div>
      </div>

      <div className="border-t border-[#2E2820] pt-6">
        <h2 className="text-[12px] font-semibold uppercase tracking-wider text-red-400">
          Zona de riesgo
        </h2>
        <p className="mt-1 text-[13px] text-[#A8A095]">
          Puedes solicitar la baja de tu cuenta; conservamos solo los comprobantes exigidos por ley.
        </p>
        <div className="mt-3">
          <DeleteAccountForm />
        </div>
      </div>
    </div>
  );
}
