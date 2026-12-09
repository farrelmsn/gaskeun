-- Preserve the agent acquisition-price basis observed when an outlet sale is recorded.
-- Existing rows deliberately remain NULL: current prices must not be presented as
-- historical snapshots for transactions recorded before this migration.
ALTER TABLE public.outlet_sales_records
  ADD COLUMN IF NOT EXISTS harga_hpp_agen NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS hpp_snapshot_source TEXT
    CHECK (hpp_snapshot_source IS NULL OR hpp_snapshot_source IN ('AGENT_AT_ENTRY', 'AGENT_AT_IMPORT', 'HET_FALLBACK'));

COMMENT ON COLUMN public.outlet_sales_records.harga_hpp_agen IS
  'Immutable per-sale agent HPP snapshot; NULL means no historical snapshot exists.';
COMMENT ON COLUMN public.outlet_sales_records.hpp_snapshot_source IS
  'Origin of the saved per-sale HPP: agent price at recording time or HET fallback.';
