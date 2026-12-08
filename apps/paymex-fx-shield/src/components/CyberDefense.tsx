"use client";

import { useCallback, useEffect, useState } from "react";
import { Tag } from "@/shared/components/Tag";

interface Vault {
  id: string;
  label: string;
  content: string;
  sealedHash: string | null;
  currentHash: string | null;
  quarantined: boolean;
}

const INITIAL: Omit<Vault, "sealedHash" | "currentHash" | "quarantined">[] = [
  { id: "b1", label: "Respaldo #1 · liquidaciones", content: "liquidaciones-2026-12|USD 1,000,000|60d|demo" },
  { id: "b2", label: "Respaldo #2 · coberturas", content: "coberturas-2026-12|permuta 50%|etf 30%|commodity 20%|demo" },
  { id: "b3", label: "Respaldo #3 · bitácora de agentes", content: "auditoria-agentes-2026-12|A1..A5|multifirma 2/2|demo" },
];

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Centro de ciberdefensa (A5): sellado y verificación real con SHA-256 en el navegador sobre respaldos de demo. */
export function CyberDefense() {
  const [vaults, setVaults] = useState<Vault[]>(INITIAL.map((v) => ({ ...v, sealedHash: null, currentHash: null, quarantined: false })));
  const [checkedAt, setCheckedAt] = useState<string>("—");
  const [rotation, setRotation] = useState(0);

  const verify = useCallback(async (list: Vault[]) => {
    const next = await Promise.all(
      list.map(async (v) => {
        const h = await sha256(v.content);
        const sealed = v.sealedHash ?? h;
        return { ...v, sealedHash: sealed, currentHash: h, quarantined: v.quarantined || h !== sealed };
      }),
    );
    setVaults(next);
    setCheckedAt(new Date().toLocaleTimeString("es-MX"));
  }, []);

  useEffect(() => {
    void verify(vaults);
    const id = setInterval(() => setRotation((r) => r + 1), 4000);
    return () => clearInterval(id);
    // Solo al montar: sella los respaldos iniciales.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function tamper() {
    const next = vaults.map((v) => (v.id === "b2" ? { ...v, content: `${v.content}|transferencia-no-autorizada` } : v));
    void verify(next);
  }

  function restore() {
    const next = vaults.map((v) => {
      const original = INITIAL.find((o) => o.id === v.id)!;
      return { ...v, content: original.content, quarantined: false };
    });
    void verify(next);
  }

  const intact = vaults.filter((v) => v.currentHash && v.currentHash === v.sealedHash).length;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <Indicator label="Integridad de bóvedas" value={`${intact}/${vaults.length}`} ok={intact === vaults.length} />
        <Indicator label="Superficie de ataque" value={`rotación #${rotation}`} ok />
        <Indicator label="Zero-Day Shield" value="2 parches en entorno controlado" ok />
        <Indicator label="Multifirma de órdenes" value="2 de 2 firmas humanas" ok />
      </div>
      <ul className="space-y-2">
        {vaults.map((v) => (
          <li key={v.id} className={`rounded-xl border p-3 text-sm ${v.quarantined ? "border-red-500" : "border-zinc-200 dark:border-zinc-800"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{v.label}</span>
              <span className={`font-mono text-xs ${v.quarantined ? "text-red-500" : "text-emerald-500"}`}>{v.quarantined ? "CUARENTENA · hash no coincide" : "sellado · íntegro"}</span>
            </div>
            <p className="mt-1 break-all font-mono text-[11px] text-zinc-500">sello {v.sealedHash?.slice(0, 32) ?? "…"}… · actual {v.currentHash?.slice(0, 32) ?? "…"}…</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void verify(vaults)} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white">Verificar integridad</button>
        <button type="button" onClick={tamper} className="rounded-lg border-2 border-red-500 px-3 py-2 text-sm font-semibold text-red-600 dark:text-red-400">Simular alteración del respaldo #2</button>
        <button type="button" onClick={restore} className="rounded-lg border border-zinc-400 px-3 py-2 text-sm">Restaurar desde copia inmutable</button>
        <span className="text-xs text-zinc-500">Última verificación: {checkedAt}</span>
        <Tag kind="Demostrativo" />
      </div>
      <p className="text-xs text-zinc-500">
        El sellado SHA-256 corre de verdad en tu navegador sobre respaldos de demostración. Los parches y pruebas de penetración se aplican solo con
        autorización y en entornos controlados; ninguna defensa garantiza riesgo cero.
      </p>
    </div>
  );
}

function Indicator({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <p className="flex items-center gap-2 text-xs text-zinc-500">
        <span aria-hidden className={`inline-block h-2 w-2 rounded-full ${ok ? "bg-emerald-500 anim-pulse" : "bg-red-500"}`} />
        {label}
      </p>
      <p className="mt-1 font-mono text-sm font-semibold">{value}</p>
    </div>
  );
}
