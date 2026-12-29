"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge } from "@/components/preview/admin/AdminStatusBadge";
import type { DemoStaffUser } from "@/components/preview/admin/Reyos2SecondaryModules";
import {
  createStaffUserAction,
  resetStaffUserPasswordAction,
  toggleStaffUserActiveAction,
  updateStaffUserRoleAction,
} from "@/lib/reyos/actions";
import {
  ROLE_MODULE_GROUPS,
  normalizeRoleMatrix,
  validateUserRoleAssignment,
  type AccessLevel,
  type CustomRoleDef,
  type ModulePermission,
  type ReyosRole,
} from "@/lib/preview/reyos-rbac";

const CARD = "rounded-2xl border border-[#2E2820] bg-[#161616] p-5";
const INPUT =
  "w-full rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-2 text-xs text-[#FFFFFF] outline-none focus:border-[#D4AF37]";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]";

function emptyMatrix(): Record<string, ModulePermission> {
  const out: Record<string, ModulePermission> = {};
  for (const grp of ROLE_MODULE_GROUPS) {
    for (const item of grp.items) {
      out[item.key] = { view: false, edit: false };
    }
  }
  return out;
}

function matrixToLegacyPermissions(matrix: Record<string, ModulePermission>): Record<string, AccessLevel> {
  const perms: Record<string, AccessLevel> = {};
  for (const [k, v] of Object.entries(matrix)) {
    perms[k] = v.edit ? "Completo" : v.view ? "Parcial" : "Sin acceso";
  }
  return perms;
}

export function ReyosUsuariosRolesModule({
  rolePreview,
  staffUsers,
  setStaffUsers,
  customRoles,
  setCustomRoles,
  logAudit,
  onPersistRole,
}: {
  rolePreview: ReyosRole;
  staffUsers: DemoStaffUser[];
  setStaffUsers: React.Dispatch<React.SetStateAction<DemoStaffUser[]>>;
  customRoles: CustomRoleDef[];
  setCustomRoles: React.Dispatch<React.SetStateAction<CustomRoleDef[]>>;
  logAudit: (module: string, action: string, prev: string, next: string, reason?: string) => void;
  onPersistRole?: (payload: { id?: string; name: string; description: string; permissions: Record<string, { view: boolean; edit: boolean }> }) => void;
}) {
  const isSuperadmin = rolePreview === "Superadmin";
  const canManage = rolePreview === "Superadmin" || rolePreview === "Gerente";

  const [subTab, setSubTab] = useState<"usuarios" | "roles">("usuarios");
  const [rbacError, setRbacError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  // Alta y filtro de usuarios
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<string>("Operaciones");
  const [newStore, setNewStore] = useState("San Diego 699");
  const [newPassword, setNewPassword] = useState("");
  const [newMustChange, setNewMustChange] = useState(true);
  const [userBusy, setUserBusy] = useState(false);
  const [pwModalEmail, setPwModalEmail] = useState<string | null>(null);
  const [pwModalValue, setPwModalValue] = useState("");
  const [pwModalMustChange, setPwModalMustChange] = useState(true);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("Todos");

  const generateStrongTempPassword = () =>
    `Pdr${Math.random().toString(36).slice(2, 6).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`;

  // Editor de roles (crear o editar existente)
  const [selectedRoleId, setSelectedRoleId] = useState<string>(customRoles[0]?.id ?? "new");
  const initialSelected = customRoles.find((r) => r.id === selectedRoleId);
  const [roleName, setRoleName] = useState(initialSelected?.name ?? "");
  const [roleDesc, setRoleDesc] = useState(initialSelected?.description ?? "");
  const [roleMatrix, setRoleMatrix] = useState<Record<string, ModulePermission>>(
    initialSelected ? normalizeRoleMatrix(initialSelected) : emptyMatrix()
  );
  const [focusedModuleKey, setFocusedModuleKey] = useState<string>("Pedidos");

  const selectRoleForEdit = (role: CustomRoleDef | "new") => {
    setRbacError(null);
    setFeedback(null);
    if (role === "new") {
      setSelectedRoleId("new");
      setRoleName("");
      setRoleDesc("");
      const base = emptyMatrix();
      base["Dashboard"] = { view: true, edit: false };
      base["Pedidos"] = { view: true, edit: true };
      setRoleMatrix(base);
    } else {
      setSelectedRoleId(role.id);
      setRoleName(role.name);
      setRoleDesc(role.description);
      setRoleMatrix(normalizeRoleMatrix(role));
    }
  };

  const filteredUsers = useMemo(() => {
    return staffUsers.filter((u) => {
      if (userRoleFilter !== "Todos" && u.role !== userRoleFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q);
      }
      return true;
    });
  }, [staffUsers, userRoleFilter, userSearch]);

  const roleStats = useMemo(() => {
    let viewCount = 0;
    let editCount = 0;
    for (const v of Object.values(roleMatrix)) {
      if (v.view) viewCount += 1;
      if (v.edit) editCount += 1;
    }
    return { viewCount, editCount };
  }, [roleMatrix]);

  if (!canManage) {
    return (
      <div role="alert" className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-5 text-[13px] text-[#F87171]">
        <strong>Acceso bloqueado por RBAC (403):</strong> Solo <strong>Superadmin</strong> y <strong>Gerente</strong> pueden gestionar usuarios y roles.
      </div>
    );
  }

  const toggleModulePermission = (modKey: string, field: "view" | "edit", checked: boolean, adminOnlyForGrant?: boolean) => {
    if (adminOnlyForGrant && !isSuperadmin) {
      setRbacError(`Por seguridad, solo Superadmin puede otorgar permisos en "${modKey}". Gerente no tiene autorización.`);
      logAudit("Usuarios y Roles", "Bloqueo RBAC permiso configuración", modKey, "Gerente intentó habilitar apartado protegido");
      return;
    }
    setRbacError(null);
    setRoleMatrix((prev) => {
      const cur = prev[modKey] ?? { view: false, edit: false };
      if (field === "edit") {
        return { ...prev, [modKey]: { view: checked ? true : cur.view, edit: checked } };
      }
      return { ...prev, [modKey]: { view: checked, edit: checked ? cur.edit : false } };
    });
  };

  const handleSaveRole = () => {
    if (!roleName.trim()) return;
    // Blindaje en capa de datos: si no es Superadmin, forzar adminOnlyForGrant a false
    const sanitizedMatrix: Record<string, ModulePermission> = { ...roleMatrix };
    if (!isSuperadmin) {
      for (const grp of ROLE_MODULE_GROUPS) {
        for (const item of grp.items) {
          if (item.adminOnlyForGrant) {
            sanitizedMatrix[item.key] = { view: false, edit: false };
          }
        }
      }
    }
    const legacyPermissions = matrixToLegacyPermissions(sanitizedMatrix);

    if (selectedRoleId === "new") {
      const id = `role-${Date.now().toString().slice(-4)}`;
      const created: CustomRoleDef = {
        id,
        name: roleName.trim(),
        description: roleDesc.trim() || "Rol personalizado",
        permissions: legacyPermissions,
        moduleMatrix: sanitizedMatrix,
      };
      setCustomRoles((prev) => [...prev, created]);
      setSelectedRoleId(id);
      onPersistRole?.({ name: created.name, description: created.description, permissions: sanitizedMatrix });
      logAudit("Usuarios y Roles", "Creó rol personalizado", "—", `${created.name} (${roleStats.viewCount} ver / ${roleStats.editCount} editar)`);
      setFeedback(`Rol "${created.name}" creado y listo para asignar a usuarios.`);
    } else {
      const oldName = customRoles.find((r) => r.id === selectedRoleId)?.name ?? selectedRoleId;
      setCustomRoles((prev) =>
        prev.map((r) =>
          r.id === selectedRoleId
            ? {
                ...r,
                name: roleName.trim(),
                description: roleDesc.trim() || r.description,
                permissions: legacyPermissions,
                moduleMatrix: sanitizedMatrix,
              }
            : r
        )
      );
      if (oldName !== roleName.trim()) {
        setStaffUsers((prev) => prev.map((u) => (u.role === oldName ? { ...u, role: roleName.trim() } : u)));
      }
      onPersistRole?.({
        id: selectedRoleId.length > 20 ? selectedRoleId : undefined,
        name: roleName.trim(),
        description: roleDesc.trim(),
        permissions: sanitizedMatrix,
      });
      logAudit("Usuarios y Roles", "Editó permisos de rol", oldName, `${roleName.trim()} (${roleStats.viewCount} ver / ${roleStats.editCount} editar)`);
      setFeedback(`Permisos del rol "${roleName.trim()}" actualizados.`);
    }
  };

  const handleReassignUserRole = async (user: DemoStaffUser, nextRole: string) => {
    const targetIsProtected =
      user.role === "Administrador" ||
      user.role === "Superadmin" ||
      user.role === "Gerente" ||
      nextRole === "Superadmin" ||
      nextRole === "Gerente";

    if (targetIsProtected && !isSuperadmin) {
      const err = "Gerente no puede modificar cuentas protegidas ni asignar Superadmin o Gerente.";
      setRbacError(err);
      logAudit("Usuarios y Roles", "Bloqueo RBAC cambio de rol", `${user.email} (${user.role})`, nextRole);
      return;
    }
    setRbacError(null);
    if (onPersistRole) {
      const res = await updateStaffUserRoleAction({ email: user.email, roleLabel: nextRole });
      if (!res.ok) {
        setRbacError(res.error ?? "No se pudo actualizar el rol.");
        return;
      }
    }
    setStaffUsers((prev) => prev.map((u) => (u.email === user.email ? { ...u, role: nextRole } : u)));
    logAudit("Usuarios y Roles", "Asignó rol a usuario", `${user.email}: ${user.role}`, nextRole);
    setFeedback(`Rol de ${user.name} actualizado a ${nextRole}.`);
  };

  return (
    <div className="space-y-5">
      {/* HEADER + KPIs */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">07 · Configuración y Seguridad</p>
          <h1 className="mt-1 text-2xl font-bold text-[#FFFFFF]">Usuarios y Roles</h1>
          <p className="mt-1 text-xs text-[#A8A29E]">
            Crea cuentas de equipo, asigna roles y personaliza exactamente qué apartados puede <strong>Ver</strong> y <strong>Editar</strong> cada rol.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab("usuarios")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${FOCUS} ${
              subTab === "usuarios" ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6] hover:border-[#D4AF37]/60"
            }`}
          >
            1. Usuarios y Asignación ({staffUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("roles")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${FOCUS} ${
              subTab === "roles" ? "bg-[#D4AF37] text-[#0B0B0B]" : "border border-[#2E2820] bg-[#161616] text-[#F5F1E6] hover:border-[#D4AF37]/60"
            }`}
          >
            2. Roles y Permisos Ver / Editar ({customRoles.length})
          </button>
        </div>
      </div>

      {/* KPIs compactos */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#2E2820] bg-[#161616] p-3.5">
          <p className="text-[10.5px] uppercase tracking-wider text-[#B2A996]">Usuarios activos</p>
          <p className="mt-1 text-xl font-bold text-[#FFFFFF]">
            {staffUsers.filter((u) => u.active).length} <span className="text-xs font-normal text-[#78716C]">/ {staffUsers.length}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[#2E2820] bg-[#161616] p-3.5">
          <p className="text-[10.5px] uppercase tracking-wider text-[#B2A996]">Roles personalizables</p>
          <p className="mt-1 text-xl font-bold text-[#D4AF37]">{customRoles.length}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-[#2E2820] bg-[#161616] p-3.5 sm:col-span-1">
          <p className="text-[10.5px] uppercase tracking-wider text-[#B2A996]">Política de Configuración</p>
          <p className="mt-1 text-xs font-semibold text-[#F5F1E6]">
            {isSuperadmin ? "Superadmin: acceso total y asignación libre" : "Gerente: sin acceso a otorgar Configuración"}
          </p>
        </div>
      </div>

      {rbacError && (
        <div role="alert" className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          <strong>Seguridad RBAC:</strong> {rbacError}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-3 text-xs text-[#4ADE80]">
          {feedback}
        </div>
      )}
      {tempPassword && (
        <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3 text-xs text-[#F5F1E6]">
          <p>Contraseña temporal demo — compártela una sola vez:</p>
          <p className="mt-1 font-mono text-sm font-bold text-[#D4AF37]">{tempPassword}</p>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          SUB-TAB 1: USUARIOS Y ASIGNACIÓN DE ROL
         ════════════════════════════════════════════════════════════════════ */}
      {subTab === "usuarios" && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Crear usuario */}
          <div className={`${CARD} space-y-3 lg:col-span-4`}>
            <h2 className="text-sm font-semibold text-[#FFFFFF]">Crear usuario del equipo</h2>
            <p className="text-[11px] text-[#A8A29E]">
              {isSuperadmin
                ? "Puedes asignar cualquier rol base o personalizado."
                : "Como Gerente puedes asignar roles operativos o personalizados (no Superadmin/Gerente)."}
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-[#B2A996]">Nombre completo *</label>
                <input aria-label="Nombre usuario" placeholder="Nombre completo *" value={newName} onChange={(e) => setNewName(e.target.value)} className={INPUT} />
              </div>
              <div>
                <label className="mb-1 block text-[#B2A996]">Usuario de ingreso (sin @) o Email *</label>
                <input
                  aria-label="Usuario o email"
                  placeholder="ej. caja1 o obrador (sin @)"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className={INPUT}
                />
                <p className="mt-1 text-[10.5px] text-[#A8A29E]">
                  Si escribes solo el usuario (ej. <code>caja1</code>), ingresará con ese usuario en <code>/admin-login</code>.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-[#B2A996]">Rol asignado</label>
                <select aria-label="Rol usuario" value={newRole} onChange={(e) => setNewRole(e.target.value)} className={INPUT}>
                  <option value="Operaciones">Operaciones</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Repartidor">Repartidor</option>
                  <option value="Gerente">Gerente (Protegido)</option>
                  <option value="Superadmin">Superadmin (Protegido)</option>
                  {customRoles.map((cr) => (
                    <option key={cr.id} value={cr.name}>{cr.name} (Personalizado)</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[#B2A996]">Contraseña inicial *</label>
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateStrongTempPassword())}
                    className="text-[11px] font-medium text-[#D4AF37] hover:underline"
                  >
                    Generar segura
                  </button>
                </div>
                <input
                  aria-label="Contraseña inicial"
                  type="text"
                  placeholder="Mín. 10 caracteres, letras y números"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={INPUT}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#F5F1E6]">
                <input
                  type="checkbox"
                  checked={newMustChange}
                  onChange={(e) => setNewMustChange(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#D4AF37]"
                />
                <span>Exigir cambio de contraseña en su primer ingreso</span>
              </label>
              <div>
                <label className="mb-1 block text-[#B2A996]">Sucursal</label>
                <select aria-label="Sucursal usuario" value={newStore} onChange={(e) => setNewStore(e.target.value)} className={INPUT}>
                  <option value="San Diego 699">San Diego 699</option>
                  <option value="Todas">Todas las sucursales</option>
                </select>
              </div>
              <button
                type="button"
                disabled={!newName.trim() || !newEmail.trim() || userBusy}
                onClick={async () => {
                  const isBaseProtected = newRole === "Superadmin" || newRole === "Gerente";
                  const check = isBaseProtected ? validateUserRoleAssignment(rolePreview, newRole) : { ok: canManage };
                  if (!check.ok) {
                    const err = "error" in check && check.error ? check.error : "Permiso denegado.";
                    setRbacError(err);
                    logAudit("Usuarios y Roles", "Bloqueo RBAC creación usuario", newRole, err);
                    return;
                  }
                  const chosenPw = newPassword.trim() || generateStrongTempPassword();
                  setRbacError(null);
                  setUserBusy(true);
                  try {
                    let finalEmail = newEmail.trim().toLowerCase();
                    if (onPersistRole) {
                      const res = await createStaffUserAction({
                        fullName: newName.trim(),
                        usernameOrEmail: newEmail.trim(),
                        roleLabel: newRole,
                        password: chosenPw,
                        mustChangePassword: newMustChange,
                      });
                      if (!res.ok) {
                        setRbacError(res.error ?? "No se pudo crear el usuario.");
                        return;
                      }
                      if (res.email) finalEmail = res.email;
                    }
                    setStaffUsers((prev) => [
                      ...prev,
                      { name: newName.trim(), email: finalEmail, role: newRole, store: newStore, active: true },
                    ]);
                    logAudit("Usuarios y Roles", "Creó usuario", "—", `${newName.trim()} (${newRole})`);
                    setTempPassword(chosenPw);
                    setNewName("");
                    setNewEmail("");
                    setNewPassword("");
                    setFeedback(`Usuario creado (${finalEmail.split("@")[0]}) y rol asignado correctamente.`);
                  } finally {
                    setUserBusy(false);
                  }
                }}
                className={`w-full rounded-full bg-[#D4AF37] px-4 py-2 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                {userBusy ? "Creando..." : "+ Crear usuario y asignar rol"}
              </button>
            </div>
          </div>

          {/* Lista de usuarios con cambio rápido de rol */}
          <div className={`${CARD} space-y-3 lg:col-span-8`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#FFFFFF]">Usuarios registrados ({filteredUsers.length})</h2>
              <div className="flex flex-wrap gap-2 text-xs">
                <input
                  aria-label="Buscar usuario"
                  placeholder="Buscar por nombre o email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-3 py-1.5 text-[#FFFFFF]"
                />
                <select
                  aria-label="Filtrar por rol"
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1.5 text-[#FFFFFF]"
                >
                  <option value="Todos">Todos los roles</option>
                  <option value="Administrador">Administrador</option>
                  <option value="Operaciones">Operaciones</option>
                  <option value="Marketing">Marketing</option>
                  {customRoles.map((cr) => (
                    <option key={cr.id} value={cr.name}>{cr.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              {filteredUsers.map((u) => {
                const isProtectedAccount = u.role === "Administrador" || u.role === "Superadmin" || u.role === "Gerente";
                return (
                  <div key={u.email} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2E2820] bg-[#0B0B0B] p-3 text-xs">
                    <div className="min-w-[180px]">
                      <p className="font-semibold text-[#FFFFFF]">{u.name}</p>
                      <p className="text-[#A8A29E]">{u.email} · {u.store}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Cambiar rol de ${u.name}`}
                        value={u.role}
                        disabled={isProtectedAccount && !isSuperadmin}
                        onChange={(e) => handleReassignUserRole(u, e.target.value)}
                        className="rounded-lg border border-[#2E2820] bg-[#161616] px-2.5 py-1 text-[#D4AF37] disabled:opacity-50"
                      >
                        <option value="Administrador">Administrador</option>
                        <option value="Operaciones">Operaciones</option>
                        <option value="Marketing">Marketing</option>
                        <option value="Gerente">Gerente</option>
                        <option value="Superadmin">Superadmin</option>
                        <option value="Repartidor">Repartidor</option>
                        {customRoles.map((cr) => (
                          <option key={cr.id} value={cr.name}>{cr.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={isProtectedAccount && !isSuperadmin}
                        onClick={() => {
                          setPwModalEmail(u.email);
                          setPwModalValue(generateStrongTempPassword());
                          setPwModalMustChange(true);
                          setRbacError(null);
                        }}
                        className="rounded-full border border-[#D4AF37]/50 px-2.5 py-1 text-[11px] text-[#D4AF37] hover:bg-[#D4AF37]/10 disabled:opacity-40"
                      >
                        Cambiar clave
                      </button>
                      <button
                        type="button"
                        disabled={isProtectedAccount && !isSuperadmin}
                        onClick={async () => {
                          const nextActive = !u.active;
                          if (onPersistRole) {
                            const res = await toggleStaffUserActiveAction({ email: u.email, active: nextActive });
                            if (!res.ok) {
                              setRbacError(res.error ?? "No se pudo cambiar el estado.");
                              return;
                            }
                          }
                          setStaffUsers((prev) => prev.map((x) => (x.email === u.email ? { ...x, active: nextActive } : x)));
                          logAudit("Usuarios y Roles", "Editó estado usuario", `${u.email}: ${u.active ? "Activo" : "Inactivo"}`, nextActive ? "Activo" : "Inactivo");
                        }}
                        className="disabled:opacity-50"
                      >
                        <AdminStatusBadge label={u.active ? "Activo" : "Inactivo"} tone={u.active ? "success" : "warning"} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {pwModalEmail && (
              <div className="mt-3 rounded-xl border border-[#D4AF37]/50 bg-[#1B1813] p-4 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#D4AF37]">Cambiar contraseña de {pwModalEmail}</p>
                  <button type="button" onClick={() => setPwModalEmail(null)} className="text-[#A8A29E] hover:text-[#FFFFFF]">✕</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={pwModalValue}
                    onChange={(e) => setPwModalValue(e.target.value)}
                    placeholder="Nueva contraseña (mín. 10 chars, letras y números)"
                    className={`${INPUT} flex-1 min-w-[220px]`}
                  />
                  <button
                    type="button"
                    onClick={() => setPwModalValue(generateStrongTempPassword())}
                    className="rounded-lg border border-[#D4AF37]/50 px-3 py-1.5 text-[#D4AF37]"
                  >
                    Generar
                  </button>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#F5F1E6]">
                  <input
                    type="checkbox"
                    checked={pwModalMustChange}
                    onChange={(e) => setPwModalMustChange(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#D4AF37]"
                  />
                  <span>Exigir que cambie su contraseña en el próximo ingreso</span>
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={userBusy || !pwModalValue.trim()}
                    onClick={async () => {
                      setUserBusy(true);
                      setRbacError(null);
                      try {
                        if (onPersistRole) {
                          const res = await resetStaffUserPasswordAction({
                            email: pwModalEmail,
                            newPassword: pwModalValue.trim(),
                            mustChangePassword: pwModalMustChange,
                          });
                          if (!res.ok) {
                            setRbacError(res.error ?? "No se pudo cambiar la contraseña.");
                            return;
                          }
                        }
                        setTempPassword(pwModalValue.trim());
                        setFeedback(`Contraseña de ${pwModalEmail} actualizada.`);
                        logAudit("Usuarios y Roles", "Cambió contraseña", pwModalEmail, pwModalMustChange ? "Cambio obligatorio activo" : "Directa");
                        setPwModalEmail(null);
                      } finally {
                        setUserBusy(false);
                      }
                    }}
                    className="rounded-full bg-[#D4AF37] px-4 py-1.5 font-semibold text-[#0B0B0B] disabled:opacity-40"
                  >
                    {userBusy ? "Guardando..." : "Guardar contraseña"}
                  </button>
                  <button type="button" onClick={() => setPwModalEmail(null)} className="rounded-full border border-[#2E2820] px-4 py-1.5 text-[#F5F1E6]">
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          SUB-TAB 2: ROLES PERSONALIZABLES + CHECKBOXES VER / EDITAR POR APARTADO
         ════════════════════════════════════════════════════════════════════ */}
      {subTab === "roles" && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Izquierda: Selector de roles */}
          <div className={`${CARD} space-y-3 lg:col-span-4`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#FFFFFF]">Roles personalizados</h2>
              <button
                type="button"
                onClick={() => selectRoleForEdit("new")}
                className={`rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-semibold text-[#0B0B0B] ${FOCUS}`}
              >
                + Nuevo rol
              </button>
            </div>
            <p className="text-[11px] text-[#A8A29E]">Selecciona un rol para modificar sus apartados y permisos de Ver / Editar.</p>

            <div className="space-y-2">
              {customRoles.map((cr) => {
                const selected = selectedRoleId === cr.id;
                const mat = normalizeRoleMatrix(cr);
                const editableCount = Object.values(mat).filter((m) => m.edit).length;
                const viewableCount = Object.values(mat).filter((m) => m.view).length;
                return (
                  <button
                    key={cr.id}
                    type="button"
                    onClick={() => selectRoleForEdit(cr)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition ${FOCUS} ${
                      selected ? "border-[#D4AF37] bg-[#1C1915]" : "border-[#2E2820] bg-[#0B0B0B] hover:border-[#A3835B]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#FFFFFF]">{cr.name}</span>
                      <span className="rounded-full bg-[#2E2820] px-2 py-0.5 text-[10px] text-[#D4AF37]">
                        {viewableCount} ver · {editableCount} edit
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#A8A29E]">{cr.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-[#2E2820] pt-3">
              <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#B2A996]">Roles base del sistema (fijos)</p>
              <div className="space-y-1.5 text-[11px] text-[#A8A29E]">
                <div className="flex justify-between rounded-lg bg-[#0B0B0B] px-2.5 py-1.5"><span>Superadmin</span><span className="text-[#D4AF37]">Acceso total</span></div>
                <div className="flex justify-between rounded-lg bg-[#0B0B0B] px-2.5 py-1.5"><span>Gerente</span><span>Operación + Usuarios (sin Config/Auditoría)</span></div>
                <div className="flex justify-between rounded-lg bg-[#0B0B0B] px-2.5 py-1.5"><span>Operaciones</span><span>Pedidos, Retiros, Comandas</span></div>
                <div className="flex justify-between rounded-lg bg-[#0B0B0B] px-2.5 py-1.5"><span>Marketing</span><span>Catálogo, Campañas, Promociones</span></div>
              </div>
            </div>
          </div>

          {/* Derecha: Editor interactivo del rol seleccionado */}
          <div className={`${CARD} space-y-4 text-xs lg:col-span-8`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2E2820] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#FFFFFF]">
                  {selectedRoleId === "new" ? "Crear nuevo rol personalizado" : `Editando rol: ${roleName || "Sin nombre"}`}
                </h2>
                <p className="text-[11px] text-[#A8A29E]">
                  Apartados habilitados: <strong className="text-[#D4AF37]">{roleStats.viewCount} para Ver</strong> ·{" "}
                  <strong className="text-[#4ADE80]">{roleStats.editCount} para Editar</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...roleMatrix };
                    for (const grp of ROLE_MODULE_GROUPS) {
                      for (const item of grp.items) {
                        if (item.adminOnlyForGrant && !isSuperadmin) continue;
                        next[item.key] = { view: true, edit: false };
                      }
                    }
                    setRoleMatrix(next);
                  }}
                  className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[11px] text-[#F5F1E6] hover:border-[#D4AF37]"
                >
                  Solo Ver todos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...roleMatrix };
                    for (const grp of ROLE_MODULE_GROUPS) {
                      for (const item of grp.items) {
                        if (item.adminOnlyForGrant) {
                          next[item.key] = isSuperadmin ? next[item.key] ?? { view: false, edit: false } : { view: false, edit: false };
                        } else {
                          next[item.key] = { view: true, edit: true };
                        }
                      }
                    }
                    setRoleMatrix(next);
                  }}
                  className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[11px] text-[#D4AF37] hover:border-[#D4AF37]"
                >
                  Operación completa
                </button>
                <button
                  type="button"
                  onClick={() => setRoleMatrix(emptyMatrix())}
                  className="rounded-lg border border-[#2E2820] bg-[#0B0B0B] px-2.5 py-1 text-[11px] text-[#A8A29E] hover:text-white"
                >
                  Limpiar
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[#B2A996]">Nombre del rol *</label>
                <input
                  aria-label="Nombre del rol"
                  placeholder="Ej. Encargado de Obrador"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="mb-1 block text-[#B2A996]">Descripción operativa</label>
                <input
                  aria-label="Descripción del rol"
                  placeholder="Qué tareas cubre este rol..."
                  value={roleDesc}
                  onChange={(e) => setRoleDesc(e.target.value)}
                  className={INPUT}
                />
              </div>
            </div>

            {/* Matriz de apartados agrupada por dominio con checkboxes Ver y Editar */}
            <div className="space-y-3">
              {ROLE_MODULE_GROUPS.map((grp) => (
                <div key={grp.domain} className="overflow-hidden rounded-xl border border-[#2E2820] bg-[#0B0B0B]">
                  <div className="flex items-center justify-between border-b border-[#2E2820] bg-[#12100D] px-3.5 py-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">{grp.domain}</span>
                    <div className="flex items-center gap-6 pr-2 text-[10px] font-semibold uppercase tracking-wider text-[#B2A996]">
                      <span>Estado</span>
                      <span>Ver</span>
                      <span>Editar</span>
                    </div>
                  </div>
                  <div className="divide-y divide-[#2E2820]">
                    {grp.items.map((item) => {
                      const perm = roleMatrix[item.key] ?? { view: false, edit: false };
                      const lockedByGerente = !!item.adminOnlyForGrant && !isSuperadmin;
                      const isFocused = focusedModuleKey === item.key;
                      return (
                        <div
                          key={item.key}
                          onClick={() => setFocusedModuleKey(item.key)}
                          className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 transition cursor-pointer ${
                            isFocused ? "bg-[#1C1915]" : "hover:bg-[#161616]"
                          }`}
                        >
                          <div className="min-w-[190px] flex-1">
                            <p className="font-medium text-[#FFFFFF]">
                              {item.label}
                              {item.adminOnlyForGrant && (
                                <span className="ml-2 rounded bg-[#2E2820] px-1.5 py-0.5 text-[9.5px] text-[#D4AF37]">
                                  {lockedByGerente ? "Bloqueado para Gerente" : "Protegido (Admin)"}
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-5">
                            <span
                              className={`w-20 text-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                perm.edit
                                  ? "bg-[#11311E] text-[#4ADE80]"
                                  : perm.view
                                    ? "bg-[#2C2414] text-[#D4AF37]"
                                    : "bg-[#1C1915] text-[#78716C]"
                              }`}
                            >
                              {perm.edit ? "Ver y editar" : perm.view ? "Solo ver" : "Sin acceso"}
                            </span>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                aria-label={`Ver ${item.key}`}
                                checked={lockedByGerente ? false : perm.view}
                                disabled={lockedByGerente}
                                onChange={(e) => toggleModulePermission(item.key, "view", e.target.checked, item.adminOnlyForGrant)}
                                className="h-4 w-4 accent-[#D4AF37] disabled:opacity-35"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer pr-1">
                              <input
                                type="checkbox"
                                aria-label={`Editar ${item.key}`}
                                checked={lockedByGerente ? false : perm.edit}
                                disabled={lockedByGerente}
                                onChange={(e) => toggleModulePermission(item.key, "edit", e.target.checked, item.adminOnlyForGrant)}
                                className="h-4 w-4 accent-[#22C55E] disabled:opacity-35"
                              />
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2E2820] pt-3">
              <p className="text-[11px] text-[#A8A29E]">
                {isSuperadmin
                  ? "Como Superadmin puedes habilitar o restringir cualquier apartado, incluida Configuración."
                  : "Por seguridad, los permisos de Configuración, Usuarios y Auditoría solo los asigna el Superadmin."}
              </p>
              <button
                type="button"
                disabled={!roleName.trim()}
                onClick={handleSaveRole}
                className={`rounded-full bg-[#D4AF37] px-5 py-2 font-semibold text-[#0B0B0B] disabled:opacity-40 ${FOCUS}`}
              >
                {selectedRoleId === "new" ? "Guardar nuevo rol" : "Guardar cambios del rol"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
