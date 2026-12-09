import { MitraAgen, Outlet, TicketRecord, OutletExcelRow } from '../types';
import { getOutletExcelNotes } from './supabaseService';

export async function exportToExcel(
  mitras: MitraAgen[],
  allOutlets: Outlet[]
) {
  if (typeof window === 'undefined') return;
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = (ExcelJSModule as any).default || ExcelJSModule;
  const fileSaverModule = await import('file-saver');
  const saveAs = (fileSaverModule as any).saveAs || (fileSaverModule as any).default || fileSaverModule;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Gas Delivery ERP Gas Non-Subsidi Bandung Raya';
  workbook.created = new Date();

  const mitraIds = new Set(mitras.map(m => m.mitra_id));
  const relevantOutlets = allOutlets.filter(o => o.mitra_id && mitraIds.has(o.mitra_id));

  // --- SHEET 1: DATA AGEN & GUDANG INDUK ---
  const wsAgen = workbook.addWorksheet('Data Agen & Gudang', {
    views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }],
  });

  wsAgen.columns = [
    { header: 'ID Agen', key: 'mitra_id', width: 12 },
    { header: 'Kode Agen', key: 'kode_agen', width: 16 },
    { header: 'Nama Agen', key: 'nama_agen', width: 28 },
    { header: 'Sold To', key: 'sold_to', width: 16 },
    { header: 'SPPBE Asal', key: 'sppbe_asal', width: 28 },
    { header: 'Kota/Kabupaten', key: 'kota_kab', width: 22 },
    { header: 'Kecamatan', key: 'kecamatan', width: 18 },
    { header: 'Nama Manager', key: 'nama_manager', width: 22 },
    { header: 'No HP Manager', key: 'no_hp_manager', width: 18 },
    { header: 'Kapasitas Gudang', key: 'kapasitas', width: 18 },
    { header: 'Stok Isi Gudang', key: 'stok_isi', width: 16 },
    { header: 'Tabung Kosong', key: 'stok_kosong', width: 16 },
    { header: 'Karantina Safety', key: 'stok_karantina', width: 16 },
    { header: 'Jumlah Outlet', key: 'jumlah_outlet', width: 14 },
    { header: 'Status Validasi', key: 'status', width: 16 },
    { header: 'Alamat Lengkap', key: 'alamat_lengkap', width: 40 },
  ];

  mitras.forEach(m => {
    const outletCount =
      m.jumlah_outlet ??
      (m.outlets ? m.outlets.length : relevantOutlets.filter(o => o.mitra_id === m.mitra_id).length);
    wsAgen.addRow({
      mitra_id: m.mitra_id,
      kode_agen: m.kode_agen || `AGN-BDG-00${m.mitra_id}`,
      nama_agen: m.nama_agen,
      sold_to: m.sold_to,
      sppbe_asal: m.sppbe_asal || 'SPPBE Gedebage Bandung',
      kota_kab: m.kota_kab,
      kecamatan: m.kecamatan,
      nama_manager: m.nama_manager,
      no_hp_manager: m.no_hp_manager,
      kapasitas: m.kapasitas_gudang_tabung ?? 2000,
      stok_isi: m.total_ready_stock ?? 0,
      stok_kosong: m.total_empty_stock ?? 0,
      stok_karantina: m.total_quarantined_stock ?? 0,
      jumlah_outlet: outletCount,
      status: m.status,
      alamat_lengkap: m.alamat_lengkap,
    });
  });

  // --- SHEET 2: DATA OUTLET & STOK LIVE PDS ---
  const wsOutlet = workbook.addWorksheet('Data Outlet & Stok PDS', {
    views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }],
  });

  wsOutlet.columns = [
    { header: 'ID Outlet', key: 'outlet_id', width: 12 },
    { header: 'Kode Pangkalan', key: 'id_registrasi', width: 16 },
    { header: 'Nama Pangkalan / Outlet', key: 'nama_outlet', width: 28 },
    { header: 'Agen Pembina', key: 'nama_agen', width: 28 },
    { header: 'Tipe Outlet', key: 'tipe_outlet', width: 16 },
    { header: 'Status Toko', key: 'buka_tutup', width: 14 },
    { header: 'Indikator Stok', key: 'stock_status', width: 16 },
    { header: 'BG 5.5kg Isi', key: 'bg55', width: 14 },
    { header: 'Harga Jual BG 5.5kg', key: 'harga_bg55', width: 18 },
    { header: 'BG 12kg Isi', key: 'bg12', width: 14 },
    { header: 'Harga Jual BG 12kg', key: 'harga_bg12', width: 18 },
    { header: 'LPG 50kg Isi', key: 'lpg50', width: 14 },
    { header: 'Total Siap Jual', key: 'total_ready', width: 16 },
    { header: 'Tabung Karantina', key: 'total_quar', width: 16 },
    { header: 'Laporan Penjualan Excel', key: 'laporan_excel', width: 24 },
    { header: 'Omzet Penjualan Excel', key: 'omzet_excel', width: 20 },
    { header: 'Jam Operasional', key: 'jam_ops', width: 18 },
    { header: 'No WhatsApp PDS', key: 'no_hp_outlet', width: 18 },
    { header: 'Penanggung Jawab', key: 'nama_penanggungjawab', width: 22 },
    { header: 'Kecamatan', key: 'kecamatan', width: 18 },
    { header: 'Kota/Kabupaten', key: 'kota_kabupaten', width: 22 },
    { header: 'Alamat Lengkap', key: 'alamat_lengkap', width: 38 },
  ];

  const mitraMap = new Map(mitras.map(m => [m.mitra_id, m]));

  relevantOutlets.forEach(o => {
    const parent = o.mitra_id ? mitraMap.get(o.mitra_id) : undefined;
    const inv = o.inventory || [];
    const row55 = inv.find(i => i.product_id === 1);
    const row12 = inv.find(i => i.product_id === 2);
    const bg55 = row55?.stock_ready ?? 0;
    const bg12 = row12?.stock_ready ?? 0;
    const lpg50 = inv.find(i => i.product_id === 4)?.stock_ready ?? 0;
    const excelNotes = o.outlet_id
      ? getOutletExcelNotes(o.outlet_id, o.nama_outlet)
      : [];
    const totalSoldTbg = excelNotes.reduce(
      (acc, r) => acc + (Number(r.jumlah) || 0),
      0
    );
    const totalOmzet = excelNotes.reduce(
      (acc, r) => acc + (Number(r.total_harga) || 0),
      0
    );

    wsOutlet.addRow({
      outlet_id: o.outlet_id ?? '',
      id_registrasi: o.id_registrasi,
      nama_outlet: o.nama_outlet,
      nama_agen: parent?.nama_agen ?? o.nama_agen ?? '',
      tipe_outlet: o.tipe_outlet,
      buka_tutup: o.is_open_now ? 'Buka' : 'Tutup',
      stock_status: o.stock_status || 'Tersedia',
      bg55,
      harga_bg55: row55?.harga_jual || row55?.harga_het || 104000,
      bg12,
      harga_bg12: row12?.harga_jual || row12?.harga_het || 218000,
      lpg50,
      total_ready: o.total_ready_stock ?? 0,
      total_quar: o.total_quarantined_stock ?? 0,
      laporan_excel: `${excelNotes.length} Transaksi (${totalSoldTbg} Tabung)`,
      omzet_excel: totalOmzet,
      jam_ops: `${o.jam_buka || '07:30'} - ${o.jam_tutup || '20:00'}`,
      no_hp_outlet: o.no_hp_outlet,
      nama_penanggungjawab: o.nama_penanggungjawab,
      kecamatan: o.kecamatan,
      kota_kabupaten: o.kota_kabupaten,
      alamat_lengkap: o.alamat_lengkap,
    });
  });

  const sheets = [wsAgen, wsOutlet];

  sheets.forEach(ws => {
    const headerRow = ws.getRow(1);
    headerRow.height = 28;
    headerRow.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0B1B3D' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: ws.columns.length },
    };

    ws.eachRow((row: any, rowNumber: number) => {
      if (rowNumber > 1) {
        row.height = 20;
        row.font = { name: 'Arial', size: 9 };
        row.alignment = { vertical: 'middle' };
        row.eachCell((cell: any) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          };
        });
      }
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const timestamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace('T', '_')
    .slice(0, 15);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  saveAs(blob, `Laporan_ERP_Gas_BandungRaya_${timestamp}.xlsx`);
}

export const exportMitraToExcel = exportToExcel;

export type OutletTemplateVariantCode = 'ALL' | 'BG-55' | 'BG-12' | 'BG-220' | 'LPG-50';

export interface OutletTemplateVariantMeta {
  code: 'BG-55' | 'BG-12' | 'BG-220' | 'LPG-50';
  productId: number;
  productName:
    | 'Bright Gas 5.5 kg'
    | 'Bright Gas 12 kg'
    | 'Bright Gas Canister 220 gr'
    | 'Elpiji Non-Subsidi 50 kg';
  label: string;
  defaultPrice: number;
}

export const OUTLET_TEMPLATE_VARIANTS: OutletTemplateVariantMeta[] = [
  {
    code: 'BG-55',
    productId: 1,
    productName: 'Bright Gas 5.5 kg',
    label: 'BG-55 — Bright Gas 5.5 kg',
    defaultPrice: 104000,
  },
  {
    code: 'BG-12',
    productId: 2,
    productName: 'Bright Gas 12 kg',
    label: 'BG-12 — Bright Gas 12 kg',
    defaultPrice: 218000,
  },
  {
    code: 'BG-220',
    productId: 3,
    productName: 'Bright Gas Canister 220 gr',
    label: 'BG-220 — Bright Gas Canister 220 gr',
    defaultPrice: 24000,
  },
  {
    code: 'LPG-50',
    productId: 4,
    productName: 'Elpiji Non-Subsidi 50 kg',
    label: 'LPG-50 — Elpiji Non-Subsidi 50 kg',
    defaultPrice: 890000,
  },
];

export interface OutletImportSkippedRow {
  sheetName: string;
  rowNumber: number;
  reason: string;
}

export interface OutletImportPreviewResult {
  fileName: string;
  validSheets: string[];
  rejectedSheets: string[];
  importedProductIds: number[];
  rows: OutletExcelRow[];
  skippedRows: OutletImportSkippedRow[];
  sheetRowCounts: Record<string, number>;
}

/**
 * Download Official Outlet Sales Report Template (.xlsx)
 * - Row 1 is strictly the Header Row
 * - Rows 2+ are empty and pre-formatted for direct copy-paste from the outlet's daily Excel sheet
 * - Supports "ALL" (4 sheets: BG-55, BG-12, BG-220, LPG-50) or a single variant code
 */
export async function downloadOutletSalesTemplate(
  outlet: Outlet,
  variantSelection: OutletTemplateVariantCode = 'ALL',
  defaultPrices?: Record<number, number>
) {
  if (typeof window === 'undefined') return;
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = (ExcelJSModule as any).default || ExcelJSModule;
  const fileSaverModule = await import('file-saver');
  const saveAs = (fileSaverModule as any).saveAs || (fileSaverModule as any).default || fileSaverModule;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = outlet.nama_outlet || 'GasDelivery Outlet';
  workbook.created = new Date();

  const targetVariants =
    variantSelection === 'ALL'
      ? OUTLET_TEMPLATE_VARIANTS
      : OUTLET_TEMPLATE_VARIANTS.filter(v => v.code === variantSelection);

  targetVariants.forEach(variant => {
    const ws = workbook.addWorksheet(variant.code, {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }],
    });

    // Row 1 is strictly the Header Row; rows below it are empty until the outlet fills/pastes their sales report
    ws.columns = [
      { header: 'Tanggal', key: 'tanggal', width: 18 },
      { header: 'Nama Pembeli / NamaPembeli', key: 'nama_pelanggan', width: 32 },
      { header: 'Varian Produk / KodeSKU', key: 'varian_produk', width: 26 },
      { header: 'Jumlah Tabung / Jumlah', key: 'jumlah', width: 22 },
      { header: 'Harga Jual Satuan / HargaJual', key: 'harga_jual', width: 26 },
      { header: 'Metode Bayar / MetodeBayar', key: 'metode_bayar', width: 24 },
      { header: 'Keterangan / Catatan', key: 'keterangan', width: 36 },
    ];

    const headerRow = ws.getRow(1);
    headerRow.height = 28;
    headerRow.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F6F43' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Pre-format empty rows 2..51 with clean grid borders so copy-pasting feels native
    const activeUnitPrice =
      defaultPrices?.[variant.productId] || variant.defaultPrice;
    for (let r = 2; r <= 51; r++) {
      const row = ws.getRow(r);
      row.height = 20;
      row.font = { name: 'Arial', size: 10 };
      for (let c = 1; c <= 7; c++) {
        const cell = row.getCell(c);
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
        if (c === 1) {
          cell.numFmt = 'yyyy-mm-dd';
        } else if (c === 4 || c === 5) {
          cell.numFmt = '#,##0';
        }
      }
    }

    // Add helpful note on header cell E1 showing the outlet's current active selling price for this variant
    headerRow.getCell(5).note = `Harga Jual aktif ${variant.productName}: Rp ${activeUnitPrice.toLocaleString('id-ID')}. Jika dikosongkan saat copy-paste, sistem otomatis mengisi harga ini.`;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeCode = (outlet.id_registrasi || outlet.nama_outlet || 'OUTLET').replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );
  const suffix = variantSelection === 'ALL' ? 'ALL_VARIANTS' : variantSelection;
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  saveAs(blob, `Template_Laporan_Penjualan_${safeCode}_${suffix}.xlsx`);
}

/**
 * Export Catatan Excel spesifik milik masing-masing Outlet (.xlsx)
 * - Generates sheets per variant code (BG-55, BG-12, BG-220, LPG-50) with Row 1 as Header so exported files can also be re-imported seamlessly!
 */
export async function exportOutletExcelNotes(
  outlet: Outlet,
  rows: OutletExcelRow[]
) {
  if (typeof window === 'undefined') return;
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = (ExcelJSModule as any).default || ExcelJSModule;
  const fileSaverModule = await import('file-saver');
  const saveAs = (fileSaverModule as any).saveAs || (fileSaverModule as any).default || fileSaverModule;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = outlet.nama_outlet;
  workbook.created = new Date();

  OUTLET_TEMPLATE_VARIANTS.forEach(variant => {
    const ws = workbook.addWorksheet(variant.code, {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }],
    });

    ws.columns = [
      { header: 'Tanggal', key: 'tanggal', width: 18 },
      { header: 'Nama Pembeli / NamaPembeli', key: 'nama_pelanggan', width: 32 },
      { header: 'Varian Produk / KodeSKU', key: 'nama_produk', width: 26 },
      { header: 'Jumlah Tabung / Jumlah', key: 'jumlah', width: 20 },
      { header: 'Harga Jual Satuan / HargaJual', key: 'harga_jual', width: 24 },
      { header: 'Metode Bayar / MetodeBayar', key: 'metode_bayar', width: 22 },
      { header: 'Keterangan / Catatan', key: 'keterangan', width: 36 },
    ];

    const variantRows = rows.filter(r => r.product_id === variant.productId);
    variantRows.forEach(r => {
      const parts = (r.keterangan || '').split('·').map(s => s.trim());
      const hasExplicitMethod =
        parts.length > 1 &&
        (parts[0].toLowerCase().includes('tunai') ||
          parts[0].toLowerCase().includes('qris') ||
          parts[0].toLowerCase().includes('transfer'));
      const metode = hasExplicitMethod ? parts[0] : 'Tunai';
      const ket = hasExplicitMethod ? parts.slice(1).join(' · ') : r.keterangan;

      ws.addRow({
        tanggal: r.tanggal,
        nama_pelanggan: r.nama_pelanggan,
        nama_produk: variant.code,
        jumlah: r.jumlah,
        harga_jual: r.harga_jual,
        metode_bayar: metode,
        keterangan: ket,
      });
    });

    const headerRow = ws.getRow(1);
    headerRow.height = 28;
    headerRow.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F6F43' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    ws.eachRow((row: any, rowNumber: number) => {
      if (rowNumber > 1) {
        row.height = 20;
        row.font = { name: 'Arial', size: 9 };
        row.alignment = { vertical: 'middle' };
      }
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeName = (outlet.nama_outlet || 'Outlet').replace(/[^a-zA-Z0-9_-]/g, '_');
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  saveAs(blob, `Laporan_Penjualan_Terisi_${safeName}.xlsx`);
}

export function parseNumericCell(cell: any, fallback = 0): number {
  if (!cell) return fallback;
  const rawVal =
    cell.value && typeof cell.value === 'object' && 'result' in cell.value
      ? cell.value.result
      : cell.value;

  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
    return Math.round(rawVal);
  }

  // Guard against Excel formula error objects like { error: '#REF!' }
  if (rawVal && typeof rawVal === 'object' && 'error' in rawVal) {
    return fallback;
  }

  const text = String(cell.text ?? rawVal ?? '').trim();
  if (!text || text.startsWith('#')) return fallback;

  // Guard against date strings (e.g. "2026-03-15" or "15/03/2026") and SKU codes (e.g. "BG-12", "BG-55", "LPG-50")
  if (
    /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(text) ||
    /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/.test(text) ||
    /\b(bg|lpg|elpiji)\s*[-_]?\s*\d/i.test(text)
  ) {
    return fallback;
  }

  // Strip currency prefix/suffix and common unit words (e.g. "Rp. 104.000,-", "3 Tabung")
  const strippedText = text
    .replace(/rp\.?\s*/gi, '')
    .replace(/,-+$/g, '')
    .replace(/\b(tabung|tbg|pcs|unit|buah|kaleng)\b/gi, '')
    .trim();

  const cleaned = strippedText
    .replace(/[^0-9.,-]/g, '')
    .replace(/^[.,]+|[.,-]+$/g, '');
  if (!cleaned || cleaned === '-') return fallback;

  // 1. Indonesian thousand separator with optional comma decimal: "104.000" or "1.250.000,50"
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    const num = Number(normalized);
    return Number.isFinite(num) ? Math.round(num) : fallback;
  }

  // 2. English thousand separator with optional dot decimal: "104,000" or "1,250,000.5"
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    const normalized = cleaned.replace(/,/g, '');
    const num = Number(normalized);
    return Number.isFinite(num) ? Math.round(num) : fallback;
  }

  // 3. Plain decimal number without thousand separators: "104000.5", "104000.00", "104000,5"
  if (/^-?\d+[.,]\d+$/.test(cleaned)) {
    const normalized = cleaned.replace(',', '.');
    const num = Number(normalized);
    return Number.isFinite(num) ? Math.round(num) : fallback;
  }

  // 4. Plain integer: "104000" or "5"
  if (/^-?\d+$/.test(cleaned)) {
    const num = Number(cleaned);
    return Number.isFinite(num) ? Math.round(num) : fallback;
  }

  return fallback;
}

const INDONESIAN_MONTHS: Record<string, string> = {
  jan: '01',
  januari: '01',
  january: '01',
  feb: '02',
  februari: '02',
  february: '02',
  mar: '03',
  maret: '03',
  march: '03',
  apr: '04',
  april: '04',
  mei: '05',
  may: '05',
  jun: '06',
  juni: '06',
  june: '06',
  jul: '07',
  juli: '07',
  july: '07',
  agu: '08',
  ags: '08',
  agst: '08',
  agustus: '08',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  okt: '10',
  oct: '10',
  oktober: '10',
  october: '10',
  nov: '11',
  nop: '11',
  november: '11',
  des: '12',
  dec: '12',
  desember: '12',
  december: '12',
};

export function tryParseDateCell(cell: any): string | null {
  if (!cell) return null;
  const rawVal =
    cell.value && typeof cell.value === 'object' && 'result' in cell.value
      ? cell.value.result
      : cell.value;

  if (rawVal && typeof rawVal === 'object' && 'error' in rawVal) {
    return null;
  }

  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    if (rawVal.getUTCHours() === 0 && rawVal.getUTCMinutes() === 0) {
      return rawVal.toISOString().slice(0, 10);
    }
    const y = rawVal.getFullYear();
    const m = String(rawVal.getMonth() + 1).padStart(2, '0');
    const d = String(rawVal.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Handle Excel serial date numbers (e.g. 30000 .. 70000)
  if (typeof rawVal === 'number' && rawVal > 30000 && rawVal < 70000) {
    const utcDays = Math.floor(rawVal - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }

  const text = String(cell.text ?? rawVal ?? '').trim();
  if (!text || text.startsWith('#')) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s.*)?$/);
  if (isoMatch) {
    const [, y, mRaw, dRaw] = isoMatch;
    const mNum = Number(mRaw);
    const dNum = Number(dRaw);
    if (mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
      return `${y}-${String(mNum).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY (with automatic MM/DD/YYYY swap if second token > 12)
  const dmyMatch = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:\s.*)?$/);
  if (dmyMatch) {
    const [, p1, p2, yRaw] = dmyMatch;
    const y = yRaw.length === 2 ? `20${yRaw}` : yRaw;
    let dNum = Number(p1);
    let mNum = Number(p2);
    if (mNum > 12 && dNum <= 12) {
      const tmp = dNum;
      dNum = mNum;
      mNum = tmp;
    }
    if (mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
      return `${y}-${String(mNum).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
    }
  }

  // Indonesian/English date text e.g. "15 Maret 2026", "Senin, 15 Maret 2026", "15-Mar-2026"
  const indoMatch = text
    .toLowerCase()
    .match(/^(?:[a-z]+[,.\s]+)?(\d{1,2})[\s\-/.]+([a-z]+)[\s\-/.]+(\d{2,4})$/);
  if (indoMatch) {
    const [, dRaw, monthWord, yRaw] = indoMatch;
    const m = INDONESIAN_MONTHS[monthWord];
    const dNum = Number(dRaw);
    if (m && dNum >= 1 && dNum <= 31) {
      const y = yRaw.length === 2 ? `20${yRaw}` : yRaw;
      return `${y}-${m}-${String(dNum).padStart(2, '0')}`;
    }
  }

  return null;
}

export function parseDateCell(cell: any, fallback: string): string {
  return tryParseDateCell(cell) ?? fallback;
}

export function resolveSheetVariant(sheetName: string): OutletTemplateVariantMeta | null {
  const norm = sheetName.trim().toUpperCase().replace(/\s+/g, '');
  if (
    norm === 'BG-55' ||
    norm === 'BG55' ||
    norm === 'BG5.5' ||
    norm === 'BG-5.5' ||
    norm.includes('5.5') ||
    norm.includes('5,5')
  ) {
    return OUTLET_TEMPLATE_VARIANTS[0];
  }
  if (norm === 'BG-12' || norm === 'BG12' || norm.includes('12KG')) {
    return OUTLET_TEMPLATE_VARIANTS[1];
  }
  if (
    norm === 'BG-220' ||
    norm === 'BG220' ||
    norm.includes('220') ||
    norm.includes('CANISTER')
  ) {
    return OUTLET_TEMPLATE_VARIANTS[2];
  }
  if (
    norm === 'LPG-50' ||
    norm === 'LPG50' ||
    norm === 'ELPIJI50' ||
    norm.includes('50KG')
  ) {
    return OUTLET_TEMPLATE_VARIANTS[3];
  }
  return null;
}

function resolveProductFromCellOrSheet(
  cellText: string,
  sheetVariant: OutletTemplateVariantMeta | null
): { pid: number; prodName: string } {
  const lower = cellText.trim().toLowerCase();
  // If cellText is just a bare integer without product keywords and we have a sheetVariant, prefer sheetVariant
  if (/^\d+$/.test(lower) && sheetVariant) {
    return { pid: sheetVariant.productId, prodName: sheetVariant.productName };
  }
  if (
    lower.includes('5.5') ||
    lower.includes('5,5') ||
    lower === 'bg-55' ||
    lower === 'bg55'
  ) {
    return { pid: 1, prodName: 'Bright Gas 5.5 kg' };
  }
  if (lower.includes('12') || lower === 'bg-12' || lower === 'bg12') {
    return { pid: 2, prodName: 'Bright Gas 12 kg' };
  }
  if (
    lower.includes('220') ||
    lower.includes('canister') ||
    lower === 'bg-220' ||
    lower === 'bg220'
  ) {
    return { pid: 3, prodName: 'Bright Gas Canister 220 gr' };
  }
  if (lower.includes('50') || lower === 'lpg-50' || lower === 'lpg50') {
    return { pid: 4, prodName: 'Elpiji Non-Subsidi 50 kg' };
  }
  if (sheetVariant) {
    return { pid: sheetVariant.productId, prodName: sheetVariant.productName };
  }
  return { pid: 2, prodName: 'Bright Gas 12 kg' };
}

interface SheetColumnMap {
  dateCol: number;
  buyerCol: number;
  productCol: number | null;
  qtyCol: number;
  priceCol: number;
  methodCol: number | null;
  totalCol: number | null;
  noteCol: number | null;
}

function detectHeaderColumnMap(row: any): {
  isHeader: boolean;
  map: SheetColumnMap;
} {
  const defaultMap: SheetColumnMap = {
    dateCol: 1,
    buyerCol: 2,
    productCol: 3,
    qtyCol: 4,
    priceCol: 5,
    methodCol: 6,
    totalCol: null,
    noteCol: 7,
  };
  if (!row) return { isHeader: false, map: defaultMap };

  let matchedKeywords = 0;
  let dateCol: number | null = null;
  let buyerCol: number | null = null;
  let productCol: number | null = null;
  let qtyCol: number | null = null;
  let priceCol: number | null = null;
  let methodCol: number | null = null;
  let totalCol: number | null = null;
  let noteCol: number | null = null;
  let hasLeadingNo = false;

  for (let c = 1; c <= 10; c++) {
    const raw = String(row.getCell(c)?.text ?? row.getCell(c)?.value ?? '')
      .trim()
      .toLowerCase();
    if (!raw) continue;

    if (c === 1 && (raw === 'no' || raw === 'no.' || raw === 'nomor' || raw === '#')) {
      hasLeadingNo = true;
      matchedKeywords++;
      continue;
    }
    if (
      dateCol === null &&
      (raw.includes('tanggal') || raw === 'tgl' || raw === 'date' || raw.includes('waktu'))
    ) {
      dateCol = c;
      matchedKeywords++;
      continue;
    }
    if (
      buyerCol === null &&
      (raw.includes('pembeli') ||
        raw.includes('pelanggan') ||
        raw.includes('konsumen') ||
        raw.includes('nama') ||
        raw.includes('customer'))
    ) {
      buyerCol = c;
      matchedKeywords++;
      continue;
    }
    if (
      productCol === null &&
      (raw.includes('varian') ||
        raw.includes('produk') ||
        raw.includes('sku') ||
        raw.includes('jenis'))
    ) {
      productCol = c;
      matchedKeywords++;
      continue;
    }
    if (
      qtyCol === null &&
      (raw.includes('jumlah tabung') ||
        raw === 'jumlah' ||
        raw === 'qty' ||
        raw.includes('kuantitas') ||
        raw === 'jml' ||
        raw.includes('banyak'))
    ) {
      qtyCol = c;
      matchedKeywords++;
      continue;
    }
    if (
      totalCol === null &&
      (raw.includes('total') || raw.includes('omzet') || raw.includes('subtotal') || raw.includes('jumlah harga'))
    ) {
      totalCol = c;
      matchedKeywords++;
      continue;
    }
    if (
      priceCol === null &&
      (raw.includes('harga') || raw.includes('satuan') || raw.includes('het') || raw === 'price')
    ) {
      priceCol = c;
      matchedKeywords++;
      continue;
    }
    if (
      methodCol === null &&
      (raw.includes('metode') || raw.includes('bayar') || raw.includes('pembayaran') || raw.includes('payment'))
    ) {
      methodCol = c;
      matchedKeywords++;
      continue;
    }
    if (
      noteCol === null &&
      (raw.includes('keterangan') || raw.includes('catatan') || raw === 'ket' || raw.includes('note'))
    ) {
      noteCol = c;
      matchedKeywords++;
      continue;
    }
  }

  if (matchedKeywords < 2) {
    return { isHeader: false, map: defaultMap };
  }

  const offset = hasLeadingNo && dateCol === null ? 1 : 0;
  return {
    isHeader: true,
    map: {
      dateCol: dateCol ?? 1 + offset,
      buyerCol: buyerCol ?? 2 + offset,
      productCol,
      qtyCol: qtyCol ?? (productCol !== null ? productCol + 1 : 3 + offset),
      priceCol: priceCol ?? (qtyCol !== null ? qtyCol + 1 : 4 + offset),
      methodCol,
      totalCol,
      noteCol: noteCol ?? 7 + offset,
    },
  };
}

/**
 * Preview & Validate uploaded .xlsx file from an Outlet (Multi-sheet copy-paste aware)
 */
export async function previewOutletExcelImport(
  file: File,
  outletId: number,
  defaultPrices: Record<number, number>
): Promise<OutletImportPreviewResult> {
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = (ExcelJSModule as any).default || ExcelJSModule;
  const workbook = new ExcelJS.Workbook();
  const arrayBuffer = await file.arrayBuffer();
  await workbook.xlsx.load(arrayBuffer);

  const validSheets: string[] = [];
  const rejectedSheets: string[] = [];
  const importedProductIdSet = new Set<number>();
  const parsedRows: OutletExcelRow[] = [];
  const skippedRows: OutletImportSkippedRow[] = [];
  const sheetRowCounts: Record<string, number> = {};
  const today = new Date().toISOString().slice(0, 10);

  workbook.worksheets.forEach((ws: any, wsIndex: number) => {
    const rawName = String(ws.name || `Sheet${wsIndex + 1}`).trim();
    const sheetVariant = resolveSheetVariant(rawName);

    // Strict rule from Reference Image 1:
    // "Each sheet tab uses the code of a module registered for this practicum. Keep those codes. A tab that does not match a module code is rejected"
    if (!sheetVariant) {
      rejectedSheets.push(rawName);
      return;
    }

    validSheets.push(rawName);
    sheetRowCounts[rawName] = 0;

    // Detect header column mapping from Row 1
    let activeMap = detectHeaderColumnMap(ws.getRow(1)).map;

    ws.eachRow((row: any, rowNumber: number) => {
      if (rowNumber === 1) return; // Row 1 is strictly the Header Row

      // 1. Detect horizontally merged title/banner rows (e.g. A2:G2 merged "LAPORAN PENJUALAN HARIAN")
      const cell1 = row.getCell(1);
      const cell2 = row.getCell(2);
      const cell3 = row.getCell(3);
      if (
        cell1?.isMerged &&
        cell2?.isMerged &&
        cell1.master &&
        cell1.master === cell2.master &&
        (!cell3?.isMerged || cell1.master === cell3.master)
      ) {
        const bannerText = String(cell1.text ?? cell1.value ?? '').trim();
        if (bannerText) {
          skippedRows.push({
            sheetName: rawName,
            rowNumber,
            reason: 'Baris judul / sel gabungan (merged banner) dilewati otomatis',
          });
        }
        return;
      }

      // 2. Detect if this row is a repeated/pasted header row (e.g. outlet pasted their own header into Row 2)
      const headerCheck = detectHeaderColumnMap(row);
      if (headerCheck.isHeader) {
        activeMap = headerCheck.map;
        skippedRows.push({
          sheetName: rawName,
          rowNumber,
          reason: 'Baris header berulang dilewati otomatis',
        });
        return;
      }

      // 3. Detect if this data row has an undeclared leading "No" sequence number in Col 1 while Col 2 is a valid date
      let rowOffset = 0;
      if (activeMap.dateCol === 1) {
        const col1Date = tryParseDateCell(row.getCell(1));
        const col1Text = String(row.getCell(1)?.text ?? row.getCell(1)?.value ?? '').trim();
        const col2Date = tryParseDateCell(row.getCell(2));
        if (!col1Date && /^\d{1,4}\.?$/.test(col1Text) && col2Date) {
          rowOffset = 1;
        }
      }

      const c1 = parseDateCell(row.getCell(activeMap.dateCol + rowOffset), '');
      const c2 = String(row.getCell(activeMap.buyerCol + rowOffset)?.text || '').trim();
      let c3 =
        activeMap.productCol !== null
          ? String(row.getCell(activeMap.productCol + rowOffset)?.text || '').trim()
          : '';
      let rawQtyCell = row.getCell(activeMap.qtyCol + rowOffset);
      let rawQtyText = String(rawQtyCell?.text ?? rawQtyCell?.value ?? '').trim();
      let c4 = parseNumericCell(rawQtyCell, 0);
      let c5 = parseNumericCell(row.getCell(activeMap.priceCol + rowOffset), 0);
      let c6Text =
        activeMap.methodCol !== null
          ? String(row.getCell(activeMap.methodCol + rowOffset)?.text || '').trim()
          : '';
      const c6Num =
        activeMap.totalCol !== null
          ? parseNumericCell(row.getCell(activeMap.totalCol + rowOffset), 0)
          : 0;
      let c7 =
        activeMap.noteCol !== null
          ? String(row.getCell(activeMap.noteCol + rowOffset)?.text || '').trim()
          : '';

      // 4. Detect if outlet pasted data rows that omitted the "Varian Produk" column under the default 7-column header
      if (
        activeMap.productCol === 3 &&
        activeMap.qtyCol === 4 &&
        activeMap.priceCol === 5 &&
        /^\d{1,3}$/.test(c3) &&
        c4 >= 10000
      ) {
        const shiftedMethod = String(row.getCell(5 + rowOffset)?.text || '').trim();
        const shiftedNote = String(row.getCell(6 + rowOffset)?.text || '').trim();
        c4 = Number(c3);
        rawQtyText = c3;
        c5 = parseNumericCell(row.getCell(4 + rowOffset), 0);
        c3 = '';
        c6Text = shiftedMethod;
        c7 = shiftedNote;
      }

      // Completely empty row below header -> ignore silently
      if (!c1 && !c2 && !c3 && !rawQtyText && !c5 && !c6Text && !c7) {
        return;
      }

      // Skip summary / TOTAL / JUMLAH rows commonly copy-pasted at the bottom of daily Excel sheets
      const RawCol1Text = String(row.getCell(1)?.text || '').trim().toLowerCase();
      const RawCol2Text = String(row.getCell(2)?.text || '').trim().toLowerCase();
      const combinedMarker = `${RawCol1Text} ${RawCol2Text} ${c1.toLowerCase()} ${c2.toLowerCase()} ${c3.toLowerCase()}`;
      if (
        /\b(total|jumlah|subtotal|grand total|rekap)\b/i.test(combinedMarker)
      ) {
        skippedRows.push({
          sheetName: rawName,
          rowNumber,
          reason: 'Baris rekap / TOTAL dilewati otomatis',
        });
        return;
      }

      // If row only has whitespace or zero quantity without buyer & date, skip
      if (!c2 && c4 <= 0) {
        return;
      }

      const qty = Math.max(1, c4 > 0 ? c4 : 1);
      const { pid, prodName } = resolveProductFromCellOrSheet(c3, sheetVariant);
      importedProductIdSet.add(pid);

      const fallbackPrice =
        defaultPrices[pid] ||
        (pid === 1 ? 104000 : pid === 2 ? 218000 : pid === 3 ? 24000 : 890000);
      const unitPrice = c5 > 0 ? c5 : fallbackPrice;

      let totalPrice = unitPrice * qty;
      let keteranganFinal = c7 || `Import sheet ${rawName} (${file.name})`;

      if (activeMap.totalCol !== null && c6Num > 0 && activeMap.priceCol === null) {
        totalPrice = c6Num;
      } else {
        const metodeBayar =
          c6Text && !/^\d+$/.test(c6Text.replace(/[.,\sRp]/g, ''))
            ? c6Text
            : 'Tunai';
        const noteBody = c7 || `Import sheet ${rawName}`;
        keteranganFinal = noteBody.toLowerCase().includes(metodeBayar.toLowerCase())
          ? noteBody
          : `${metodeBayar} · ${noteBody}`;
      }

      parsedRows.push({
        id: `IMP-${outletId}-${rawName}-${Date.now()}-${rowNumber}`,
        outlet_id: outletId,
        tanggal: c1 || today,
        nama_pelanggan: c2 || `Pembeli Harian #${rowNumber - 1}`,
        product_id: pid,
        nama_produk: prodName,
        jumlah: qty,
        harga_jual: unitPrice,
        total_harga: totalPrice,
        keterangan: keteranganFinal,
        source_file: file.name,
      });
      sheetRowCounts[rawName] = (sheetRowCounts[rawName] || 0) + 1;
    });
  });

  return {
    fileName: file.name,
    validSheets,
    rejectedSheets,
    importedProductIds: Array.from(importedProductIdSet),
    rows: parsedRows,
    skippedRows,
    sheetRowCounts,
  };
}

/**
 * Parse uploaded .xlsx file from an Outlet into OutletExcelRow[]
 */
export async function parseOutletExcelFile(
  file: File,
  outletId: number,
  defaultPrices: Record<number, number>
): Promise<OutletExcelRow[]> {
  const preview = await previewOutletExcelImport(file, outletId, defaultPrices);
  return preview.rows;
}
