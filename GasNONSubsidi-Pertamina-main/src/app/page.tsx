import React from "react";
import { Navbar } from "@/components/common/navbar";
import { HeroBanner } from "@/components/features/hero-banner";
import { NearestMerchants } from "@/components/features/nearest-merchants";
import { ProductShowcase } from "@/components/features/product-showcase";
import { GasMapExplorer } from "@/components/features/gas-map-explorer";
import { CoverageStats } from "@/components/features/coverage-stats";
import { FaqSection } from "@/components/features/faq-section";
import { Footer } from "@/components/common/footer";
import { BottomNav } from "@/components/common/bottom-nav";

export default function Home() {
  return (
    <div suppressHydrationWarning className="w-full lg:max-w-full min-h-screen relative overflow-hidden bg-white flex flex-col font-sans pb-16 md:pb-0">
      {/* Background decorative gradients from pds.mypertamina.id */}
      <div
        className="absolute top-0 right-0 w-[200px] h-[357px] pointer-events-none z-0"
        style={{
          backgroundImage: "url('/images/bg-gradient.svg')",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "top right",
          backgroundSize: "200px 357px",
        }}
      />
      <div
        className="hidden lg:block absolute top-[1000px] right-0 w-[200px] h-[357px] pointer-events-none z-0"
        style={{
          backgroundImage: "url('/images/bg-gradient.svg')",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "top right",
          backgroundSize: "200px 357px",
        }}
      />
      <div
        className="hidden lg:block absolute top-[2000px] right-0 w-[200px] h-[357px] pointer-events-none z-0"
        style={{
          backgroundImage: "url('/images/bg-gradient.svg')",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "top right",
          backgroundSize: "200px 357px",
        }}
      />
      <div
        className="hidden lg:block absolute top-[500px] left-0 w-[200px] h-[357px] pointer-events-none z-0"
        style={{
          backgroundImage: "url('/images/bg-gradient.svg')",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "top left",
          backgroundSize: "200px 357px",
          transform: "scale(-1, -1)",
        }}
      />
      <div
        className="hidden lg:block absolute top-[1500px] left-0 w-[200px] h-[357px] pointer-events-none z-0"
        style={{
          backgroundImage: "url('/images/bg-gradient.svg')",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "top left",
          backgroundSize: "200px 357px",
          transform: "scale(-1, -1)",
        }}
      />

      <Navbar />
      <main className="flex-1 relative z-10">
        <HeroBanner />
        <NearestMerchants />
        <GasMapExplorer />
        {/* <ProductShowcase />
        <CoverageStats />
        <FaqSection /> */}
        {/* in above commented nothing changing the comment */}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
