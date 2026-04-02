import type {
  DashboardFilters,
  GetDashboardSummaryResponse,
} from "./dashboard.types";

export async function fetchDashboardSummary(
  filters: DashboardFilters
): Promise<GetDashboardSummaryResponse | null> {
  const params = new URLSearchParams();

  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  if (filters.groupBy) params.set("groupBy", filters.groupBy);
  if (typeof filters.topCustomerLimit === "number") {
    params.set("topCustomerLimit", String(filters.topCustomerLimit));
  }

  const qs = params.toString();
  const url = `/api/report/dashboard${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, { cache: "no-store" });

  if (res.status === 401 || res.status === 403) {
    return null;
  }
  if (!res.ok) {
    // eslint-disable-next-line no-console
    console.error("fetchDashboardSummary failed", await res.text());
    return null;
  }

  const data = (await res.json()) as GetDashboardSummaryResponse;
  return data;
}

