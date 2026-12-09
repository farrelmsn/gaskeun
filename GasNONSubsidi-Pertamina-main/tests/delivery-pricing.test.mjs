import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_DELIVERY_FEE_12,
  DEFAULT_DELIVERY_FEE_55,
  calculateConsumerDeliveryFee,
  isFreeDeliveryConfig,
  resolveDeliveryFee,
} from "../src/lib/deliveryPricing.ts";

test("resolveDeliveryFee preserves explicit 0 and values below 5000/10000", () => {
  assert.equal(resolveDeliveryFee(0, DEFAULT_DELIVERY_FEE_55), 0);
  assert.equal(resolveDeliveryFee("0", DEFAULT_DELIVERY_FEE_12), 0);
  assert.equal(resolveDeliveryFee("0.00", DEFAULT_DELIVERY_FEE_55), 0);
  assert.equal(resolveDeliveryFee(2000, DEFAULT_DELIVERY_FEE_55), 2000);
  assert.equal(resolveDeliveryFee(3500, DEFAULT_DELIVERY_FEE_12), 3500);
});

test("resolveDeliveryFee falls back to default only for null, undefined, blank, or invalid input", () => {
  assert.equal(resolveDeliveryFee(null, DEFAULT_DELIVERY_FEE_55), 5000);
  assert.equal(resolveDeliveryFee(undefined, DEFAULT_DELIVERY_FEE_12), 10000);
  assert.equal(resolveDeliveryFee("", DEFAULT_DELIVERY_FEE_55), 5000);
  assert.equal(resolveDeliveryFee("   ", DEFAULT_DELIVERY_FEE_12), 10000);
  assert.equal(resolveDeliveryFee(Number.NaN, DEFAULT_DELIVERY_FEE_55), 5000);
  assert.equal(resolveDeliveryFee(-2500, DEFAULT_DELIVERY_FEE_55), 0);
});

test("isFreeDeliveryConfig detects free shipping only when all fee components are 0", () => {
  assert.equal(
    isFreeDeliveryConfig({ base_fee_55: 0, base_fee_12: 0, cost_per_km: 0 }),
    true
  );
  assert.equal(
    isFreeDeliveryConfig({ base_fee_55: "0", base_fee_12: "0.00", cost_per_km: null }),
    true
  );
  assert.equal(
    isFreeDeliveryConfig({ base_fee_55: 0, base_fee_12: 0, cost_per_km: 2000 }),
    false
  );
  assert.equal(
    isFreeDeliveryConfig({ base_fee_55: 2500, base_fee_12: 0, cost_per_km: 0 }),
    false
  );
  assert.equal(
    isFreeDeliveryConfig({ base_fee_55: null, base_fee_12: null, cost_per_km: 0 }),
    false
  );
});

test("calculateConsumerDeliveryFee supports Rp 0 free delivery and custom low fees without snapping to 5000/10000", () => {
  const freeCourier = calculateConsumerDeliveryFee({
    isPickup: false,
    is55: true,
    baseFee55: 0,
    baseFee12: 0,
    fallbackFee55: 5000,
    fallbackFee12: 10000,
    costPerKm: 0,
    distanceKm: 3.2,
  });
  assert.equal(freeCourier.courierDeliveryFee, 0);
  assert.equal(freeCourier.deliveryFee, 0);
  assert.equal(freeCourier.isFreeCourierDelivery, true);

  const lowCustomFee = calculateConsumerDeliveryFee({
    isPickup: false,
    is55: false,
    baseFee55: 2000,
    baseFee12: 4000,
    fallbackFee55: 5000,
    fallbackFee12: 10000,
    costPerKm: 0,
    distanceKm: 2.5,
  });
  assert.equal(lowCustomFee.courierDeliveryFee, 4000);
  assert.equal(lowCustomFee.deliveryFee, 4000);
  assert.equal(lowCustomFee.isFreeCourierDelivery, false);

  const pickupPreservesCourierPreview = calculateConsumerDeliveryFee({
    isPickup: true,
    is55: true,
    baseFee55: 3000,
    baseFee12: 6000,
    costPerKm: 1000,
    distanceKm: 2.0,
  });
  assert.equal(pickupPreservesCourierPreview.courierDeliveryFee, 4000);
  assert.equal(pickupPreservesCourierPreview.deliveryFee, 0);
  assert.equal(pickupPreservesCourierPreview.isFreeCourierDelivery, false);
});
