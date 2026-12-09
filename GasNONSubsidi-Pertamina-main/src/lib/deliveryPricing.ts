export const DEFAULT_DELIVERY_FEE_55 = 5000;
export const DEFAULT_DELIVERY_FEE_12 = 10000;

/**
 * Resolves a delivery fee while preserving explicit Rp 0 (free shipping) and
 * custom fees below the default (e.g. Rp 2.000, Rp 3.500).
 * Falls back to `defaultFee` only when `value` is null, undefined, blank, or non-finite.
 */
export function resolveDeliveryFee(
  value: number | string | null | undefined,
  defaultFee: number
): number {
  if (value === null || value === undefined) return defaultFee;
  if (typeof value === "string" && value.trim() === "") return defaultFee;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return defaultFee;
  return Math.max(0, Math.round(parsed));
}

function pickPreferredDeliveryFee(
  primary: number | string | null | undefined,
  fallback: number | string | null | undefined,
  defaultFee: number
): number {
  if (
    primary !== null &&
    primary !== undefined &&
    !(typeof primary === "string" && primary.trim() === "")
  ) {
    const parsedPrimary = Number(primary);
    if (Number.isFinite(parsedPrimary)) {
      return Math.max(0, Math.round(parsedPrimary));
    }
  }
  return resolveDeliveryFee(fallback, defaultFee);
}

/**
 * Returns true when an outlet's delivery tariff configuration has Rp 0 across
 * both Bright Gas base fees and the optional per-kilometer surcharge.
 */
export function isFreeDeliveryConfig(fees: {
  base_fee_55: number | string | null | undefined;
  base_fee_12: number | string | null | undefined;
  cost_per_km?: number | string | null | undefined;
}): boolean {
  const fee55 = resolveDeliveryFee(fees.base_fee_55, DEFAULT_DELIVERY_FEE_55);
  const fee12 = resolveDeliveryFee(fees.base_fee_12, DEFAULT_DELIVERY_FEE_12);
  const perKm = resolveDeliveryFee(fees.cost_per_km, 0);
  return fee55 === 0 && fee12 === 0 && perKm === 0;
}

export interface CalculatedConsumerDeliveryFee {
  baseDelivery: number;
  costPerKm: number;
  extraKm: number;
  extraKmFee: number;
  courierDeliveryFee: number;
  deliveryFee: number;
  isFreeCourierDelivery: boolean;
}

/**
 * Computes both the courier delivery preview (`courierDeliveryFee`) and the
 * active checkout delivery fee (`deliveryFee`, which is Rp 0 on store pickup).
 */
export function calculateConsumerDeliveryFee(params: {
  isPickup: boolean;
  is55: boolean;
  baseFee55?: number | string | null;
  baseFee12?: number | string | null;
  fallbackFee55?: number | string | null;
  fallbackFee12?: number | string | null;
  costPerKm?: number | string | null;
  distanceKm?: number | null;
}): CalculatedConsumerDeliveryFee {
  const resolved55 = pickPreferredDeliveryFee(
    params.baseFee55,
    params.fallbackFee55,
    DEFAULT_DELIVERY_FEE_55
  );
  const resolved12 = pickPreferredDeliveryFee(
    params.baseFee12,
    params.fallbackFee12,
    DEFAULT_DELIVERY_FEE_12
  );
  const courierBaseDelivery = params.is55 ? resolved55 : resolved12;
  const costPerKm = resolveDeliveryFee(params.costPerKm, 0);
  const extraKm =
    typeof params.distanceKm === "number" &&
    Number.isFinite(params.distanceKm) &&
    params.distanceKm > 1
      ? params.distanceKm - 1
      : 0;
  const courierExtraKmFee =
    extraKm > 0 && costPerKm > 0 ? Math.round(extraKm * costPerKm) : 0;
  const courierDeliveryFee = courierBaseDelivery + courierExtraKmFee;

  return {
    baseDelivery: params.isPickup ? 0 : courierBaseDelivery,
    costPerKm,
    extraKm: params.isPickup ? 0 : extraKm,
    extraKmFee: params.isPickup ? 0 : courierExtraKmFee,
    courierDeliveryFee,
    deliveryFee: params.isPickup ? 0 : courierDeliveryFee,
    isFreeCourierDelivery: courierDeliveryFee === 0,
  };
}
