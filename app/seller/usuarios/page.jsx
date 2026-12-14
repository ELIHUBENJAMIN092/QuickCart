"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Mail, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useAppContext } from "@/context/AppContext";
import PageHeader from "@/components/seller/PageHeader";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { isValidAdminEmail, normalizeAdminEmail, normalizeAdminName } from "@/lib/adminUsers";

const inputClass = "mt-2 w-full rounded-xl border border-brand-line bg-white px-4 py-3 text-base text-brand-ink outline-none transition placeholder:text-brand-muted focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/10 sm:text-sm";

export default function UsersAdmin() {
  const { getToken, user } = useAppContext();
  const confirm = useConfirm();
  const [admins, setAdmins] = useState(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [sending, setSending] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const load = useCallback(async () => {
    const token = await getToken();
    const { data } = await axios.get("/api/admins", { headers: { Authorization: `Bearer ${token}` } });
    setAdmins(data.admins);
  }, [getToken]);

  useEffect(() => { load().catch(() => toast.error("No se pudo cargar los administradores.")); }, [load]);

  const normalizedEmail = normalizeAdminEmail(email);
  const emailValid = isValidAdminEmail(normalizedEmail);

  const invite = async (event) => {
    event.preventDefault();
    if (!emailValid) {
      toast.error("Ingresa un correo válido.");
      return;
    }

    setSending(true);
    try {
      const token = await getToken();
      const { data } = await axios.post(
        "/api/admins",
        { email: normalizedEmail, name: normalizeAdminName(name) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      setEmail("");
      setName("");
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo invitar al administrador.");
    } finally {
      setSending(false);
    }
  };

  const removeAccess = async (admin) => {
    const accepted = await confirm({
      title: "¿Quitar acceso al panel?",
      message: `${admin.email} ya no podrá entrar al panel de administración. Su cuenta de cliente no se borra.`,
      confirmText: "Quitar acceso",
      tone: "danger",
    });
    if (!accepted) return;

    setRemovingId(admin.id);
    try {
      const token = await getToken();
      const { data } = await axios.delete(`/api/admins/${admin.id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo quitar el acceso.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full flex-1 p-4 md:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <PageHeader
          eyebrow="Administración · Cuenta"
          title="Usuarios administradores"
          description="Invita a las personas que pueden entrar al panel de administración. Recibirán un correo para elegir su contraseña."
        />

        <form onSubmit={invite} className="mt-6 rounded-2xl border border-brand-line bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-accent-soft text-brand-accent"><UserPlus size={18} /></span>
            <div>
              <p className="text-sm font-semibold text-brand-ink">Agregar administrador</p>
              <p className="text-xs text-brand-muted">Si el correo ya tiene una cuenta, solo se le dará acceso al panel.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="block text-xs font-medium text-brand-charcoal">Correo
              <input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="persona@empresa.com" aria-invalid={Boolean(email) && !emailValid} className={inputClass} />
            </label>
            <label className="block text-xs font-medium text-brand-charcoal">Nombre <span className="font-normal text-brand-muted">(opcional)</span>
              <input maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre y apellido" className={inputClass} />
            </label>
            <button
              type="submit"
              disabled={sending || !emailValid}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-accent px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Mail size={16} /> {sending ? "Enviando..." : "Enviar invitación"}
            </button>
          </div>
        </form>

        <section className="mt-8" aria-labelledby="admins-list-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="admins-list-title" className="font-display text-xl text-brand-ink">Administradores con acceso</h2>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              {admins ? `${admins.length} ${admins.length === 1 ? "cuenta" : "cuentas"}` : "Cargando"}
            </p>
          </div>

          <div className="mt-3 space-y-3">
            {admins === null && <p className="rounded-2xl border border-brand-line bg-white p-6 text-sm text-brand-muted">Cargando administradores...</p>}
            {admins?.map((admin) => {
              const isSelf = admin.id === user?.id;
              return (
                <article key={admin.id} className="flex items-center gap-4 rounded-2xl border border-brand-line bg-white p-4 shadow-sm">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-sand text-brand-accent"><ShieldCheck size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brand-ink">
                      {admin.name || admin.email}
                      {isSelf && <span className="ml-2 rounded-full bg-brand-accent-soft px-2 py-0.5 text-[10px] font-semibold text-brand-accent">Tú</span>}
                    </p>
                    {admin.name && <p className="truncate text-xs text-brand-muted">{admin.email}</p>}
                  </div>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => removeAccess(admin)}
                      disabled={removingId === admin.id}
                      className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-brand-line px-3 py-2 text-xs font-semibold text-brand-sale transition hover:border-brand-sale hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
                    >
                      <Trash2 size={14} /> {removingId === admin.id ? "Quitando..." : "Quitar acceso"}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
