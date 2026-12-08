"use client";

import { useState, type FormEvent } from "react";

interface FormState {
  nombre: string;
  empresa: string;
  correo: string;
  operacion: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LEN = 120;

function validate(f: FormState): string | null {
  if (!f.nombre.trim() || !f.empresa.trim()) return "Escribe tu nombre y el de tu empresa.";
  if (!EMAIL_RE.test(f.correo)) return "Escribe un correo válido.";
  if (Object.values(f).some((v) => v.length > MAX_LEN)) return `Cada campo admite hasta ${MAX_LEN} caracteres.`;
  return null;
}

/** Formulario de interés sin cobro. En esta demo no se envía ni almacena información. */
export function InterestForm({ cta }: { cta: string }) {
  const [form, setForm] = useState<FormState>({ nombre: "", empresa: "", correo: "", operacion: "export" });
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const err = validate(form);
    setError(err);
    if (!err) setSent(true);
  }

  if (sent) {
    return (
      <div role="status" className="rounded-2xl bg-pm-paper/10 p-6 text-center">
        <p className="text-xl font-semibold">Gracias, {form.nombre.trim()}.</p>
        <p className="mt-2 text-pm-paper/80">Registro demostrativo: esta versión no envía ni guarda datos. No hay cobro.</p>
      </div>
    );
  }

  const input = "mt-1 w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-pm-paper placeholder:text-pm-paper/50 outline-none focus:ring-2 focus:ring-pm-accent";
  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2" aria-label="Formulario de interés">
      <label className="block text-sm">Nombre<input className={input} maxLength={MAX_LEN} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} autoComplete="name" /></label>
      <label className="block text-sm">Empresa<input className={input} maxLength={MAX_LEN} value={form.empresa} onChange={(e) => setForm({ ...form, empresa: e.target.value })} autoComplete="organization" /></label>
      <label className="block text-sm">Correo<input type="email" className={input} maxLength={MAX_LEN} value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} autoComplete="email" /></label>
      <label className="block text-sm">
        Operación
        <select className={input} value={form.operacion} onChange={(e) => setForm({ ...form, operacion: e.target.value })}>
          <option value="export" className="text-black">Exporto</option>
          <option value="import" className="text-black">Importo</option>
          <option value="ambas" className="text-black">Ambas</option>
        </select>
      </label>
      {error && <p role="alert" className="text-sm text-red-300 sm:col-span-2">{error}</p>}
      <div className="sm:col-span-2">
        <button type="submit" className="rounded-xl bg-pm-accent px-6 py-3 font-semibold text-pm-ink hover:brightness-110">{cta}</button>
        <p className="mt-2 text-xs text-pm-paper/70">Sin cobro. Demo: no se envía información.</p>
      </div>
    </form>
  );
}
