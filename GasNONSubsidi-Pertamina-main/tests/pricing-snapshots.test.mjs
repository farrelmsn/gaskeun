import test from "node:test";
import assert from "node:assert/strict";
import { captureAgentHpp, resolveAgentHpp } from "../src/lib/salesPricing.ts";
import { hasWebsiteOrderRow, summarizeSavedPhysicalSales } from "../src/lib/salesClosingSummary.ts";

test("captures current agent HPP with snapshot provenance", () => {
  assert.deepEqual(captureAgentHpp(112000, 104000), {
    harga_hpp_agen: 112000,
    hpp_snapshot_source: "AGENT_AT_ENTRY",
  });
});

test("captures HET and marks it when the agent price is missing", () => {
  assert.deepEqual(captureAgentHpp(undefined, 104000), {
    harga_hpp_agen: 104000,
    hpp_snapshot_source: "HET_FALLBACK",
  });
});

test("prefers an immutable transaction snapshot over changed live prices", () => {
  assert.deepEqual(resolveAgentHpp(109000, "AGENT_AT_ENTRY", 120000, 104000), {
    unitPrice: 109000,
    source: "SNAPSHOT_AGENT_ENTRY",
  });
});

test("prefers an import-time snapshot over changed live prices", () => {
  assert.deepEqual(resolveAgentHpp(109000, "AGENT_AT_IMPORT", 120000, 104000), {
    unitPrice: 109000,
    source: "SNAPSHOT_AGENT_IMPORT",
  });
});

test("uses current agent price only when a transaction has no snapshot", () => {
  assert.deepEqual(resolveAgentHpp(undefined, undefined, 120000, 104000), {
    unitPrice: 120000,
    source: "CURRENT_AGENT",
  });
});

test("uses HET instead of outlet retail when agent pricing is unavailable", () => {
  assert.deepEqual(resolveAgentHpp(undefined, undefined, undefined, 104000), {
    unitPrice: 104000,
    source: "HET_FALLBACK",
  });
});

test("does not mislabel an already-fallback current price as an agent price", () => {
  assert.deepEqual(resolveAgentHpp(undefined, undefined, 104000, 104000, "HET"), {
    unitPrice: 104000,
    source: "HET_FALLBACK",
  });
});

test("returns zero rather than inventing a retail HPP", () => {
  assert.deepEqual(resolveAgentHpp(undefined, undefined, undefined, undefined), {
    unitPrice: 0,
    source: "UNAVAILABLE",
  });
});

test("daily closing includes saved manual physical sales but excludes web orders", () => {
  const rows = [
    { id: "manual-1", tanggal: "2026-11-14", product_id: 1, jumlah: 2, harga_jual: 120000, total_harga: 240000, keterangan: "Tunai · Manual" },
    { id: "web-138", tanggal: "2026-11-14", product_id: 3, jumlah: 3, harga_jual: 24000, total_harga: 72000, keterangan: "Website [Order #138] (TRANSFER)" },
    { id: "manual-2", tanggal: "2026-11-13", product_id: 2, jumlah: 1, harga_jual: 218000, total_harga: 218000, keterangan: "Walk-in" },
  ];

  assert.deepEqual(summarizeSavedPhysicalSales(rows, "2026-11-14"), {
    totalQty: 2,
    totalRev: 240000,
    perProduct: { 1: { qty: 2, revenue: 240000 } },
  });
});

test("daily closing recognizes existing website rows so completed orders are not counted twice", () => {
  const rows = [
    { id: "x", keterangan: "Website [Order #138] (TRANSFER)" },
    { id: "y", keterangan: "Website [Order #136] (COD)" },
  ];

  assert.equal(hasWebsiteOrderRow(rows, 138), true);
  assert.equal(hasWebsiteOrderRow(rows, 13), false);
  assert.equal(hasWebsiteOrderRow(rows, 999), false);
});
