'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import type { LocationPickerMapProps } from './LocationPickerMapInner';

export type { LocationPickerMapProps };

export const LocationPickerMap = dynamic<LocationPickerMapProps>(
  () =>
    import('./LocationPickerMapInner').then(
      (mod) => mod.LocationPickerMapInner || mod.default || mod
    ),
  {
    ssr: false,
    loading: () => (
      <div
        data-ui="map-picker-skeleton"
        className="w-full h-[240px] bg-slate-100 rounded-xl flex items-center justify-center text-xs text-slate-500 font-medium animate-pulse border border-slate-200"
      >
        Memuat peta lokasi...
      </div>
    ),
  }
);
