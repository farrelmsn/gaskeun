import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { createSuratJalanPdfDoc } from "@/lib/suratJalanPdf";
import type { SuratJalanRecord } from "@/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const { id } = await context.params;

  try {
    // 1. Ambil data surat jalan dari database Supabase
    let query = supabase
      .from("surat_jalan")
      .select("*, items:surat_jalan_items(*)");

    if (!isNaN(Number(id))) {
      query = query.or(`id.eq.${id},nomor_surat_jalan.eq.${id}`);
    } else {
      query = query.eq("nomor_surat_jalan", id);
    }

    const { data, error } = await query.maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: "Dokumen Surat Jalan tidak ditemukan." },
        { status: 404 }
      );
    }

    const sj: SuratJalanRecord = {
      id: String(data.id),
      nomor_surat_jalan: data.nomor_surat_jalan || data.id,
      tanggal_pengiriman: data.tanggal_pengiriman || data.created_at,
      agent_id: Number(data.agent_id),
      agent_name: data.agent_name,
      outlet_id: Number(data.outlet_id),
      outlet_name: data.outlet_name,
      total_tabung:
        Number(data.total_tabung) ||
        (data.items || []).reduce(
          (acc: number, it: any) => acc + (Number(it.jumlah) || 0),
          0
        ),
      status: data.status || "Selesai",
      armada: data.armada || "-",
      driver: data.driver || "-",
      catatan: data.catatan || "-",
      items: (data.items || []).map((it: any) => ({
        id: it.id,
        surat_jalan_id: it.surat_jalan_id,
        product_id: Number(it.product_id),
        kode_sku: it.kode_sku || "bright_gas",
        nama_produk: it.nama_produk,
        jumlah: Number(it.jumlah) || 0,
        satuan: it.satuan || "Tabung",
        kondisi: it.kondisi || "Ready",
      })),
      created_at: data.created_at,
    };

    // 2. Generate PDF secara headless via background engine
    const doc = await createSuratJalanPdfDoc(sj);
    const pdfArrayBuffer = doc.output("arraybuffer");
    const cleanFilename = `Surat_Jalan_${sj.nomor_surat_jalan.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;

    return new NextResponse(pdfArrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${cleanFilename}"`,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (err: any) {
    console.error("[ApiSuratJalanPdf] Error generating PDF:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Gagal membuat dokumen PDF surat jalan.",
        detail: err?.message || String(err),
      },
      { status: 500 }
    );
  }
}
