export const ROLE_NAV_ROUTES: Record<string, string> = {
  // Pertamina
  overview: "/dashboard/pertamina",
  "macro-map": "/dashboard/pertamina/map",
  "manage-agents": "/dashboard/pertamina/agents",
  "manage-outlets": "/dashboard/pertamina/outlets",
  "sales-report": "/dashboard/pertamina/sales-report",
  audit: "/dashboard/pertamina/audit",
  accounts: "/dashboard/pertamina/accounts",

  // Agen
  "agent-overview": "/dashboard/agen",
  "sub-outlets": "/dashboard/agen/outlets",
  "stock-transfer": "/dashboard/agen/stock-transfer",
  "outlet-requests": "/dashboard/agen/requests",
  approvals: "/dashboard/agen/approvals",
  "agent-sales-report": "/dashboard/agen/reports",

  // Outlet
  stock: "/dashboard/outlet",
  "stock-requests": "/dashboard/outlet/requests",
  "excel-notes": "/dashboard/outlet/excel-import",
  "outlet-sales-report": "/dashboard/outlet/reports",

  // Shared
  notifications: "/dashboard/notifications",
  settings: "/dashboard/settings",
  profile: "/dashboard/profile",
};

export const ROUTE_TO_NAV: Record<string, string> = Object.entries(
  ROLE_NAV_ROUTES
).reduce(
  (acc, [nav, route]) => ({ ...acc, [route]: nav }),
  {} as Record<string, string>
);
