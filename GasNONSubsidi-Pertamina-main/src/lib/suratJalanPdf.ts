/**
 * Surat Jalan PDF Background Generator Engine ("Headless / Direct Download")
 * 
 * Modul ini berfungsi sebagai background worker ("backdoor") yang langsung
 * mengompilasi data Surat Jalan menjadi file PDF resmi standar PT Pertamina Patra Niaga
 * dan langsung memicu unduhan file ke perangkat pengguna TANPA membuka window.print(),
 * tanpa preview browser, dan tanpa memicu mobile print spooler.
 */

import { SuratJalanRecord } from "@/types";

export interface AgentPdfMeta {
  nama_agen?: string;
  alamat_lengkap?: string;
  nama_jalan?: string;
  nama_manager?: string;
  no_hp_manager?: string;
}

/**
 * Format tanggal Indonesia dengan format resmi
 */
function formatTanggalId(dateInput: string | Date | undefined): string {
  if (!dateInput) return "-";
  try {
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);
    return d.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";
  } catch {
    return String(dateInput);
  }
}

/**
 * Buat instance jsPDF dan konstruksi dokumen Surat Jalan resmi A4
 */
export async function createSuratJalanPdfDoc(
  sj: SuratJalanRecord,
  agentMeta?: AgentPdfMeta
) {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable: any =
    (autoTableModule as any).default || (autoTableModule as any).autoTable;

  // Ukuran Standar A4 Portrait (210 x 297 mm)
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageW = 210;
  const pageH = 297;
  const margin = 14;
  const contentW = pageW - margin * 2; // 182 mm

  // ==========================================
  // 1. BRAND ACCENT STRIP (PERTAMINA DUAL STRIP)
  // ==========================================
  // Strip Merah Pertamina (#EE2737) & Biru Pertamina (#0037B8)
  doc.setFillColor(238, 39, 55);
  doc.rect(margin, 10, contentW / 2, 1.8, "F");
  doc.setFillColor(0, 55, 184);
  doc.rect(margin + contentW / 2, 10, contentW / 2, 1.8, "F");

  // ==========================================
  // 2. KOP SURAT RESMI PERTAMINA PATRA NIAGA
  // ==========================================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(238, 39, 55);
  doc.text("PT PERTAMINA PATRA NIAGA", margin, 18);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("|   DISTRIBUSI RESMI LPG NON-SUBSIDI", margin + 61, 18);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text("SURAT JALAN PENGIRIMAN LPG NON-SUBSIDI", margin, 25.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("No. Dokumen: ", margin, 31);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 55, 184);
  doc.text(sj.nomor_surat_jalan || sj.id || "SJ-AUTO", margin + 22, 31);

  // Status Badge (Kanan Atas)
  const statusText = `STATUS: ${(sj.status || "SELESAI").toUpperCase()}`;
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.setDrawColor(167, 243, 208); // emerald-200
  doc.setLineWidth(0.3);
  doc.roundedRect(pageW - margin - 38, 14, 38, 7.5, 1.5, 1.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(5, 150, 105); // emerald-700
  doc.text(statusText, pageW - margin - 19, 19, { align: "center" });

  // Tanggal Pengiriman
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Tanggal: ${formatTanggalId(sj.tanggal_pengiriman || sj.created_at)}`,
    pageW - margin,
    27,
    { align: "right" }
  );

  // Garis Pemisah Header
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin, 35, pageW - margin, 35);

  // ==========================================
  // 3. KOTAK INFORMASI PENGIRIM & PENERIMA
  // ==========================================
  const boxY = 38.5;
  const boxSpacing = 5;
  const boxW = (contentW - boxSpacing) / 2;
  const boxH = 43;

  // --- KOTAK KIRI: PENGIRIM (AGEN RESMI) ---
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, boxY, boxW, boxH, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("PENGIRIM (AGEN RESMI PERTAMINA):", margin + 4, boxY + 6);

  const agentName =
    sj.agent_name || agentMeta?.nama_agen || "Agen Resmi Pertamina";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(agentName, margin + 4, boxY + 11.5);

  const agentAddress =
    agentMeta?.alamat_lengkap ||
    agentMeta?.nama_jalan ||
    "Gudang Distribusi Gas Non-Subsidi";
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);

  // Split text address jika panjang
  const splitAgentAddress = doc.splitTextToSize(agentAddress, boxW - 8);
  doc.text(splitAgentAddress[0] || "-", margin + 4, boxY + 16.5);

  const picName = agentMeta?.nama_manager || "-";
  const picPhone = agentMeta?.no_hp_manager ? ` (${agentMeta.no_hp_manager})` : "";
  doc.text(`PIC / Manager: ${picName}${picPhone}`, margin + 4, boxY + 22);

  const armada = sj.armada || "Truk Distribusi Silinder";
  const driver = sj.driver || "Petugas Lapangan Agen";
  doc.text(`Armada: ${armada}`, margin + 4, boxY + 27.5);
  doc.text(`Pengemudi (Driver): ${driver}`, margin + 4, boxY + 33);

  // --- KOTAK KANAN: PENERIMA (PANGKALAN BINAAN) ---
  const box2X = margin + boxW + boxSpacing;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(box2X, boxY, boxW, boxH, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("PENERIMA (PANGKALAN / OUTLET BINAAN):", box2X + 4, boxY + 6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sj.outlet_name || "Pangkalan Mitra", box2X + 4, boxY + 11.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`ID Pangkalan: #${sj.outlet_id}`, box2X + 4, boxY + 16.5);

  const catatan = sj.catatan && sj.catatan !== "-" ? sj.catatan : "Pengiriman reguler pasokan tabung gas non-subsidi.";
  doc.text("Catatan Distribusi:", box2X + 4, boxY + 22);
  const splitCatatan = doc.splitTextToSize(catatan, boxW - 8);
  doc.text(splitCatatan.slice(0, 3), box2X + 4, boxY + 27);

  // ==========================================
  // 4. TABEL RINCIAN MUATAN TABUNG MULTI-PRODUK
  // ==========================================
  const tableStartY = boxY + boxH + 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text("RINCIAN MUATAN TABUNG GAS DALAM 1 SURAT JALAN", margin, tableStartY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "*Multi-Produk Terkonsolidasi Resmi",
    pageW - margin,
    tableStartY,
    { align: "right" }
  );

  const tableBody =
    sj.items && sj.items.length > 0
      ? sj.items.map((it, idx) => [
          String(idx + 1),
          it.kode_sku || "-",
          it.nama_produk || "Bright Gas",
          it.kondisi || "Ready",
          `${it.jumlah} Tabung`,
        ])
      : [["1", "-", "Bright Gas (Multi-Varian)", "Ready", `${sj.total_tabung} Tabung`]];

  autoTable(doc, {
    startY: tableStartY + 2.5,
    margin: { left: margin, right: margin },
    head: [["NO", "KODE SKU", "VARIAN PRODUK", "KONDISI", "JUMLAH (TABUNG)"]],
    body: tableBody,
    foot: [
      [
        {
          content: "TOTAL KESELURUHAN MUATAN:",
          colSpan: 4,
          styles: { halign: "right", fontStyle: "bold" },
        },
        {
          content: `${sj.total_tabung || 0} Tabung`,
          styles: { halign: "right", fontStyle: "bold" },
        },
      ],
    ],
    theme: "plain",
    headStyles: {
      fillColor: [30, 41, 59], // Slate 800
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
      halign: "left",
      cellPadding: 2.8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
      cellPadding: 2.8,
      lineWidth: 0.2,
      lineColor: [226, 232, 240],
    },
    footStyles: {
      fillColor: [239, 246, 255], // Blue-50
      textColor: [0, 55, 184], // Pertamina Blue
      fontSize: 8.5,
      fontStyle: "bold",
      cellPadding: 3.2,
      lineWidth: 0.3,
      lineColor: [191, 219, 254],
    },
    columnStyles: {
      0: { cellWidth: 12, halign: "center" },
      1: { cellWidth: 36, halign: "center", fontStyle: "normal" },
      2: { cellWidth: 70, fontStyle: "bold" },
      3: { cellWidth: 28, halign: "center" },
      4: { cellWidth: 36, halign: "right", fontStyle: "bold" },
    },
  });

  const afterTableY = (doc as any).lastAutoTable?.finalY || 140;

  // ==========================================
  // 5. SYARAT & KETENTUAN SERAH TERIMA
  // ==========================================
  const termsY = afterTableY + 5;
  const termsBoxH = 15;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, termsY, contentW, termsBoxH, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text("KETENTUAN & SYARAT SERAH TERIMA:", margin + 3, termsY + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  const termsText =
    "1. Periksa keutuhan seal cap & valve tabung saat serah terima. " +
    "2. Tabung kosong yang ditarik harus memenuhi standar kelayakan Pertamina. " +
    "3. Dokumen fisik atau digital ini sah sebagai bukti distribusi resmi non-subsidi.";
  doc.text(termsText, margin + 3, termsY + 8, {
    maxWidth: contentW - 6,
    lineHeightFactor: 1.35,
  });

  // ==========================================
  // 6. TANDA TANGAN 3 PIHAK (RESMI DISTRIBUSI)
  // ==========================================
  const signY = termsY + termsBoxH + 5;
  const colW = contentW / 3;

  // Box Signature driver
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Yang Menyerahkan (Driver)", margin + colW * 0.5, signY, {
    align: "center",
  });
  doc.line(margin + 6, signY + 22, margin + colW - 6, signY + 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`( ${driver} )`, margin + colW * 0.5, signY + 26, {
    align: "center",
  });

  // Box Signature Penerima (Pangkalan)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Yang Menerima (Pangkalan)", margin + colW * 1.5, signY, {
    align: "center",
  });
  doc.line(
    margin + colW + 6,
    signY + 22,
    margin + colW * 2 - 6,
    signY + 22
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`( ${sj.outlet_name || "Pangkalan"} )`, margin + colW * 1.5, signY + 26, {
    align: "center",
  });

  // Box Signature Pimpinan Agen
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Mengetahui (Pimpinan Agen)", margin + colW * 2.5, signY, {
    align: "center",
  });
  doc.line(
    margin + colW * 2 + 6,
    signY + 22,
    margin + colW * 3 - 6,
    signY + 22
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const managerName = agentMeta?.nama_manager || agentName;
  doc.text(`( ${managerName} )`, margin + colW * 2.5, signY + 26, {
    align: "center",
  });

  // ==========================================
  // 7. FOOTER RESMI & AUDIT TRAIL
  // ==========================================
  const footerY = pageH - 12;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 4, pageW - margin, footerY - 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "Dokumen digital ini diterbitkan secara otomatis oleh Sistem Distribusi Dalva GASkeun · PT Pertamina Patra Niaga.",
    margin,
    footerY
  );

  doc.text(
    `Dicetak pada ${new Date().toLocaleString("id-ID")} · Dokumen Resmi`,
    pageW - margin,
    footerY,
    { align: "right" }
  );

  return doc;
}

/**
 * Generate Blob PDF untuk keperluan server API atau custom streaming
 */
export async function generateSuratJalanPdfBlob(
  sj: SuratJalanRecord,
  agentMeta?: AgentPdfMeta
): Promise<{ blob: Blob; filename: string }> {
  const doc = await createSuratJalanPdfDoc(sj, agentMeta);
  const cleanSjNumber = (sj.nomor_surat_jalan || sj.id || "SJ")
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `Surat_Jalan_${cleanSjNumber}.pdf`;
  const blob = doc.output("blob");
  return { blob, filename };
}

/**
 * Trigger download file PDF langsung ke perangkat (Mobile & Desktop)
 * Tanpa window.print() dan tanpa preview browser!
 */
export async function downloadSuratJalanPdf(
  sj: SuratJalanRecord,
  agentMeta?: AgentPdfMeta
): Promise<string> {
  const doc = await createSuratJalanPdfDoc(sj, agentMeta);
  const cleanSjNumber = (sj.nomor_surat_jalan || sj.id || "SJ")
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `Surat_Jalan_${cleanSjNumber}.pdf`;

  // Gunakan metode download langsung dari jsPDF
  try {
    doc.save(filename);
    return filename;
  } catch (err) {
    console.warn("[SuratJalanPDF] doc.save fallback ke Blob saver:", err);
    // Fallback: Menggunakan HTML5 <a> blob download jika doc.save terhambat
    const blob = doc.output("blob");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 1000);
    return filename;
  }
}
