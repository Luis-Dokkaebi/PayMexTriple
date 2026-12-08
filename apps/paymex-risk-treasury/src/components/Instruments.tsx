/** Ilustraciones SVG propias de los cuatro instrumentos. */
const common = { width: 120, height: 72, viewBox: "0 0 120 72", "aria-hidden": true } as const;

function Forward() {
  return (
    <svg {...common}>
      <path d="M8 56 C30 20, 50 70, 70 30 S 100 40, 112 14" fill="none" stroke="#ef4444" strokeWidth="2" strokeOpacity=".5" />
      <line x1="8" y1="36" x2="112" y2="36" stroke="#19C37D" strokeWidth="3.5" />
      <circle cx="8" cy="36" r="4" fill="#0B3D2E" />
    </svg>
  );
}
function Option() {
  return (
    <svg {...common}>
      <path d="M8 60 L52 40 L112 14" fill="none" stroke="#ef4444" strokeWidth="2" strokeOpacity=".5" />
      <path d="M8 40 L52 40 L112 14" fill="none" stroke="#C8A24A" strokeWidth="3.5" />
      <text x="20" y="34" fontSize="10" fill="currentColor">piso</text>
    </svg>
  );
}
function Collar() {
  return (
    <svg {...common}>
      <path d="M8 60 L112 10" fill="none" stroke="#ef4444" strokeWidth="2" strokeOpacity=".5" />
      <path d="M8 46 L40 46 L80 26 L112 26" fill="none" stroke="#19C37D" strokeWidth="3.5" />
      <text x="84" y="20" fontSize="10" fill="currentColor">techo</text>
      <text x="10" y="60" fontSize="10" fill="currentColor">piso</text>
    </svg>
  );
}
function Factoring() {
  return (
    <svg {...common}>
      <rect x="10" y="18" width="34" height="40" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <line x1="16" y1="30" x2="38" y2="30" stroke="currentColor" />
      <line x1="16" y1="38" x2="34" y2="38" stroke="currentColor" />
      <path d="M52 38 H 92" stroke="#19C37D" strokeWidth="3" markerEnd="url(#fa)" />
      <defs><marker id="fa" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#19C37D" /></marker></defs>
      <circle cx="104" cy="38" r="10" fill="#C8A24A" />
      <text x="104" y="42" fontSize="11" textAnchor="middle" fill="#0F1115">$</text>
    </svg>
  );
}

export const INSTRUMENTS = [
  { key: "A", name: "Forward de divisas", body: "Fija hoy el tipo de cambio de una operación futura.", tag: "Protección directa", Art: Forward },
  { key: "B", name: "Opción sobre divisas", body: "Paga una prima por el derecho, no la obligación, de cambiar a un tipo determinado.", tag: "Protección con flexibilidad", Art: Option },
  { key: "C", name: "Collar cambiario", body: "Combina opciones para fijar un rango; reduce costo inicial y limita parte del beneficio.", tag: "Rango acotado", Art: Collar },
  { key: "D", name: "Factoraje / cuentas por cobrar", body: "Liquidez antes de que pague el comprador.", tag: "Liquidez", Art: Factoring },
] as const;
