import type { OutletExcelRow } from "@/types";

export type PhysicalSalesSummary = {
  totalQty: number;
  totalRev: number;
  perProduct: Record<number, { qty: number; revenue: number }>;
};

/** Summarize persisted non-website sales for a closing date. */
export function summarizeSavedPhysicalSales(
  rows: OutletExcelRow[],
  date: string
): PhysicalSalesSummary {
  const perProduct: PhysicalSalesSummary["perProduct"] = {};

  for (const row of rows) {
    const note = String(row.keterangan || "");
    if (row.tanggal !== date || /website\s*\[?\s*order\s*#|\bORD-\d+\b|\bweb-\d+\b/i.test(note)) {
      continue;
    }

    const qty = Number(row.jumlah) || 0;
    const revenue = Number(row.total_harga) || qty * (Number(row.harga_jual) || 0);
    const item = perProduct[row.product_id] || { qty: 0, revenue: 0 };
    item.qty += qty;
    item.revenue += revenue;
    perProduct[row.product_id] = item;
  }

  const totals = Object.values(perProduct).reduce(
    (sum, item) => ({ totalQty: sum.totalQty + item.qty, totalRev: sum.totalRev + item.revenue }),
    { totalQty: 0, totalRev: 0 }
  );

  return { ...totals, perProduct };
}

/** True when a sale row already represents a completed website order. */
export function hasWebsiteOrderRow(rows: OutletExcelRow[], orderId: number): boolean {
  const escapedId = String(orderId).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const orderPattern = new RegExp(`(?:Website\\s*\\[?\\s*Order\\s*#|\\bORD-|\\bweb-)${escapedId}\\b`, "i");
  return rows.some((row) => orderPattern.test(String(row.keterangan || "")));
}