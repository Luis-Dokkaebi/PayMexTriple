/** Costo puesto en México (demostrativo). IVA de importación se muestra aparte por ser acreditable. */

export interface Supplier {
  id: string;
  region: string;
  country: string;
  unitUsd: number;
  moq: number;
  quality: number;
  leadDays: number;
}

export interface FreightMode {
  id: "maritimo" | "aereo" | "terrestre";
  label: string;
  usdPerKg: number;
  transitDays: number;
  risk: string;
}

export interface LandedInput {
  unitUsd: number;
  qty: number;
  kgPerUnit: number;
  freight: FreightMode;
  tariffPct: number;
  fxRate: number;
  /** Proveedor nacional: sin arancel, DTA, agente aduanal ni IVA de importación. */
  domestic?: boolean;
}

export const DTA_PCT = 0.008;
export const IVA_PCT = 0.16;
export const BROKER_FEE_MXN = 6500;
export const INSURANCE_PCT = 0.004;

export interface LandedCost {
  goodsUsd: number;
  freightUsd: number;
  insuranceUsd: number;
  customsValueMxn: number;
  tariffMxn: number;
  dtaMxn: number;
  brokerMxn: number;
  ivaMxn: number;
  totalMxn: number;
  perUnitMxn: number;
}

export function landedCost(i: LandedInput): LandedCost {
  if (!(i.qty > 0) || !(i.unitUsd > 0)) throw new Error("Cantidad y precio deben ser positivos");
  const goodsUsd = i.unitUsd * i.qty;
  const freightUsd = i.kgPerUnit * i.qty * i.freight.usdPerKg;
  const insuranceUsd = goodsUsd * INSURANCE_PCT;
  const customsValueMxn = (goodsUsd + freightUsd + insuranceUsd) * i.fxRate;
  const tariffMxn = i.domestic ? 0 : customsValueMxn * i.tariffPct;
  const dtaMxn = i.domestic ? 0 : customsValueMxn * DTA_PCT;
  const brokerMxn = i.domestic ? 0 : BROKER_FEE_MXN;
  const ivaMxn = i.domestic ? 0 : (customsValueMxn + tariffMxn + dtaMxn) * IVA_PCT;
  const totalMxn = customsValueMxn + tariffMxn + dtaMxn + brokerMxn;
  return { goodsUsd, freightUsd, insuranceUsd, customsValueMxn, tariffMxn, dtaMxn, brokerMxn, ivaMxn, totalMxn, perUnitMxn: totalMxn / i.qty };
}

/** Margen bruto sobre precio de venta sin IVA. */
export function grossMargin(retailPriceWithIvaMxn: number, perUnitCostMxn: number): number {
  const net = retailPriceWithIvaMxn / (1 + IVA_PCT);
  return (net - perUnitCostMxn) / net;
}

/** ¿Llega para Navidad? Devuelve fecha de llegada y la Navidad objetivo alcanzable. */
export function christmasCheck(today: Date, leadDays: number, transitDays: number) {
  const arrival = new Date(today.getTime() + (leadDays + transitDays) * 86_400_000);
  const thisXmas = new Date(Date.UTC(today.getUTCFullYear(), 11, 15));
  const onTime = arrival <= thisXmas;
  const target = onTime ? thisXmas : new Date(Date.UTC(today.getUTCFullYear() + 1, 11, 15));
  const orderBy = new Date(target.getTime() - (leadDays + transitDays) * 86_400_000);
  return { arrival, onTime, targetYear: target.getUTCFullYear(), orderBy };
}
