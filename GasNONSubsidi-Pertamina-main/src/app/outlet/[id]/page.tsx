import { Metadata } from "next";
import { Suspense } from "react";
import { OutletDetailClient } from "./outlet-detail-client";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const cleanId = decodeURIComponent(id).replace(/-/g, " ").toUpperCase();
  return {
    title: `${cleanId} - Detail Outlet Resmi GASkeun`,
    description:
      "Detail ketersediaan stok, harga resmi, alamat, jam operasional, dan layanan antar Bright Gas Pertamina Delivery Service.",
  };
}

async function OutletContent({ params }: PageProps) {
  const { id } = await params;
  return <OutletDetailClient id={id} />;
}

export default function OutletDetailPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="size-12 border-4 border-[#0037B8] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">
              Memuat detail outlet...
            </p>
          </div>
        </div>
      }
    >
      <OutletContent params={params} />
    </Suspense>
  );
}
