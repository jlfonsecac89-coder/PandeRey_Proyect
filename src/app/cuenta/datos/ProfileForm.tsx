"use client";

import { useActionState, useState } from "react";
import { updateProfileInfo, type AccountActionState } from "@/lib/account/actions";
import { FormMessage } from "@/components/auth/AuthCard";
import { formatRut, isValidRut } from "@/lib/rut";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[#2E2820] bg-[#0B0B0B] px-3.5 text-[14px] text-[#FFFFFF] placeholder:text-[#A8A095] outline-none transition focus:border-[#D4AF37]";

export function ProfileForm({
  email,
  fullName,
  phone,
  rut: initialRut,
  gender,
  birthDate,
}: {
  email: string;
  fullName: string;
  phone: string | null;
  rut: string;
  gender: string;
  birthDate: string;
}) {
  const [state, formAction, pending] = useActionState<AccountActionState, FormData>(
    updateProfileInfo,
    null,
  );
  const [rut, setRut] = useState(initialRut);
  const rutError = rut.trim().length > 0 && !isValidRut(rut);

  return (
    <div className="space-y-4">
      <FormMessage error={state?.error} success={state?.success} />
      <form action={formAction} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="email" className="mb-1 block text-[13px] text-[#A8A095]">
              Correo electrónico *
            </label>
            <input
              id="email"
              type="email"
              value={email}
              disabled
              readOnly
              className="min-h-11 w-full cursor-not-allowed rounded-xl border border-[#2E2820] bg-[#0B0B0B]/50 px-3.5 text-[14px] text-[#A8A095] outline-none"
            />
            <p className="mt-1 text-[11.5px] text-[#A8A095]/80">El email no se puede modificar.</p>
          </div>

          <div>
            <label htmlFor="full_name" className="mb-1 block text-[13px] text-[#A8A095]">
              Nombres completos *
            </label>
            <input
              id="full_name"
              name="full_name"
              defaultValue={fullName}
              required
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="phone" className="mb-1 block text-[13px] text-[#A8A095]">
              Teléfono *
            </label>
            <input
              id="phone"
              name="phone"
              defaultValue={phone ?? ""}
              placeholder="+56 9 1234 5678"
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="rut" className="mb-1 block text-[13px] text-[#A8A095]">
              RUT <span className="text-[#A8A095]/70">(opcional)</span>
            </label>
            <input
              id="rut"
              name="rut"
              placeholder="12.345.678-9"
              value={rut}
              onChange={(e) => setRut(e.target.value)}
              onBlur={() => rut && isValidRut(rut) && setRut(formatRut(rut))}
              className={fieldClass}
            />
            {rutError && <p className="mt-1 text-xs text-red-400">RUT inválido.</p>}
          </div>

          <div>
            <label htmlFor="gender" className="mb-1 block text-[13px] text-[#A8A095]">
              Género <span className="text-[#A8A095]/70">(opcional)</span>
            </label>
            <select
              id="gender"
              name="gender"
              defaultValue={gender}
              className={fieldClass}
            >
              <option value="">Prefiero no decir</option>
              <option value="femenino">Femenino</option>
              <option value="masculino">Masculino</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="birth_date" className="mb-1 block text-[13px] text-[#A8A095]">
              Fecha de nacimiento <span className="text-[#A8A095]/70">(opcional)</span>
            </label>
            <input
              id="birth_date"
              name="birth_date"
              type="date"
              defaultValue={birthDate}
              className={fieldClass}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pending || rutError}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#D4AF37] px-6 text-[14px] font-semibold text-[#0B0B0B] transition-colors hover:bg-[#E0BE52] disabled:opacity-50"
        >
          {pending ? "Guardando..." : "Guardar cambios"}
        </button>
      </form>
    </div>
  );
}
