export type HppSnapshotSource = "AGENT_AT_ENTRY" | "AGENT_AT_IMPORT" | "HET_FALLBACK";
export type HppReportSource =
  | "SNAPSHOT_AGENT_ENTRY"
  | "SNAPSHOT_AGENT_IMPORT"
  | "SNAPSHOT_HET"
  | "CURRENT_AGENT"
  | "HET_FALLBACK"
  | "UNAVAILABLE";

export interface AgentHppSnapshot {
  harga_hpp_agen: number;
  hpp_snapshot_source: HppSnapshotSource;
}

export interface ResolvedAgentHpp {
  unitPrice: number;
  source: HppReportSource;
}

export type CurrentAgentPriceSource = "AGENT" | "HET";

export function captureAgentHpp(
  agentPrice: number | null | undefined,
  hetPrice: number | null | undefined,
  source: "AGENT_AT_ENTRY" | "AGENT_AT_IMPORT" = "AGENT_AT_ENTRY"
): AgentHppSnapshot | undefined {
  const agent = Number(agentPrice);
  if (Number.isFinite(agent) && agent > 0) {
    return { harga_hpp_agen: agent, hpp_snapshot_source: source };
  }

  const het = Number(hetPrice);
  if (Number.isFinite(het) && het > 0) {
    return { harga_hpp_agen: het, hpp_snapshot_source: "HET_FALLBACK" };
  }

  return undefined;
}

export function resolveAgentHpp(
  snapshotPrice: number | null | undefined,
  snapshotSource: string | null | undefined,
  currentAgentPrice: number | null | undefined,
  hetPrice: number | null | undefined,
  currentAgentSource: CurrentAgentPriceSource = "AGENT"
): ResolvedAgentHpp {
  const snapshot = Number(snapshotPrice);
  if (Number.isFinite(snapshot) && snapshot > 0) {
    const source: HppReportSource = snapshotSource === "HET_FALLBACK"
      ? "SNAPSHOT_HET"
      : snapshotSource === "AGENT_AT_IMPORT"
        ? "SNAPSHOT_AGENT_IMPORT"
        : "SNAPSHOT_AGENT_ENTRY";
    return { unitPrice: snapshot, source };
  }

  const agent = currentAgentSource === "AGENT" ? Number(currentAgentPrice) : 0;
  if (Number.isFinite(agent) && agent > 0) {
    return { unitPrice: agent, source: "CURRENT_AGENT" };
  }

  const het = Number(hetPrice);
  if (Number.isFinite(het) && het > 0) {
    return { unitPrice: het, source: "HET_FALLBACK" };
  }

  return { unitPrice: 0, source: "UNAVAILABLE" };
}

export const PRODUCT_HET: Record<number, number> = {
  1: 104000,
  2: 218000,
  3: 24000,
  4: 890000,
};
