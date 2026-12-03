"use client";

import { useState } from "react";
import { BadgeCheck, Headset, Wrench } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import Container from "@/components/ui/Container";
import { categories } from "@/lib/categories";
import { isValidContactPhone, whatsappHref } from "@/lib/contacts";
import { buildServiceMessage } from "@/lib/serviceMessage";

const SERVICE_PHONE = "098 461 7873";

const services = [
  {
    key: "reparacion",
    icon: Wrench,
    title: "Solicitar una reparación",
    description: "Cuéntanos qué le ocurre a tu equipo y coordinamos la revisión con un técnico autorizado.",
    label: "Solicitud de reparación",
  },
  {
    key: "soporte",
    icon: Headset,
    title: "Soporte técnico al cliente",
    description: "Resolvemos dudas de instalación, configuración y uso de tus equipos con atención directa.",
    label: "Soporte técnico",
  },
];

const inputClass = "w-full border border-brand-line bg-white px-4 py-3 text-base text-brand-ink outline-none transition placeholder:text-brand-muted focus:border-brand-accent sm:text-sm";

export default function TechnicalService() {
  const [form, setForm] = useState({ name: "", phone: "", equipment: "", invoice: "" });
  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const openWhatsApp = (service) => {
    const nextErrors = {};
    if (form.name.trim().length < 3) nextErrors.name = "Escribe tu nombre completo.";
    if (!isValidContactPhone(form.phone)) nextErrors.phone = "Escribe un celular válido (09xxxxxxxx).";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const message = buildServiceMessage({
      label: service.label,
      name: form.name.trim(),
      phone: form.phone,
      equipment: form.equipment.trim(),
      invoice: form.invoice.trim(),
    });
    window.open(`${whatsappHref(SERVICE_PHONE)}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <section id="servicio-tecnico" className="scroll-mt-24 bg-white">
      <Container className="py-14 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-accent">Soporte y reparación</p>
            <h2 className="mt-4 font-display text-4xl leading-[0.96] text-brand-ink md:text-5xl">Servicio técnico autorizado.</h2>
            <p className="mt-5 text-sm leading-7 text-brand-muted">
              Contamos con servicio técnico para todos nuestros equipos, atendido por técnicos autorizados.
            </p>
            <div className="mt-6 flex items-start gap-3 border-l-2 border-brand-accent pl-4">
              <BadgeCheck className="mt-0.5 shrink-0 text-brand-accent" size={18} aria-hidden="true" />
              <p className="text-sm leading-6 text-brand-charcoal">Revisamos impresoras y equipos de todas las categorías que ofrecemos.</p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-muted">Equipos que revisamos</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {categories.map((category) => (
                <li key={category.slug} className="border border-brand-line bg-brand-sand px-4 py-2 text-xs font-medium text-brand-ink">
                  {category.name}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <form onSubmit={(event) => event.preventDefault()} noValidate className="mt-12 border border-brand-line bg-brand-sand/40 p-6 md:p-8">
          <h3 className="font-display text-2xl text-brand-ink">Cuéntanos sobre tu equipo</h3>
          <p className="mt-2 text-sm text-brand-muted">Tus datos se incluyen en el mensaje para que podamos responderte.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="block text-xs font-medium text-brand-charcoal">
              Nombre completo *
              <input name="name" value={form.name} onChange={handleChange} autoComplete="name" aria-invalid={Boolean(errors.name)} className={`${inputClass} mt-2`} placeholder="Ej. Juan Pérez" />
              {errors.name && <span role="alert" className="mt-1 block text-[11px] text-brand-sale">{errors.name}</span>}
            </label>
            <label className="block text-xs font-medium text-brand-charcoal">
              Celular *
              <input name="phone" value={form.phone} onChange={handleChange} type="tel" autoComplete="tel" aria-invalid={Boolean(errors.phone)} className={`${inputClass} mt-2`} placeholder="098 461 7873" />
              {errors.phone && <span role="alert" className="mt-1 block text-[11px] text-brand-sale">{errors.phone}</span>}
            </label>
            <label className="block text-xs font-medium text-brand-charcoal">
              Equipo o modelo <span className="font-normal text-brand-muted">(opcional)</span>
              <input name="equipment" value={form.equipment} onChange={handleChange} className={`${inputClass} mt-2`} placeholder="Ej. Zebra ZD421" />
            </label>
            <label className="block text-xs font-medium text-brand-charcoal">
              N.º de factura <span className="font-normal text-brand-muted">(opcional)</span>
              <input name="invoice" value={form.invoice} onChange={handleChange} className={`${inputClass} mt-2`} placeholder="Ej. 001-001-000123" />
            </label>
          </div>
        </form>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {services.map(({ key, icon: Icon, title, description }) => (
            <article key={key} className="flex flex-col border border-brand-line bg-brand-sand/40 p-7 md:p-8">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-white text-brand-accent">
                <Icon size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-2xl text-brand-ink">{title}</h3>
              <p className="mt-3 flex-1 text-sm leading-7 text-brand-muted">{description}</p>
              <button
                type="button"
                onClick={() => openWhatsApp(services.find((service) => service.key === key))}
                className="mt-7 inline-flex items-center justify-center gap-2 self-start bg-[#25D366] px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#128C7E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
              >
                <FaWhatsapp size={18} aria-hidden="true" /> Solicitar por WhatsApp
              </button>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
