import { formatFollowUpAt } from "@/services/visit/VisitFlow";
import type { VisitFlow } from "@/types";

interface SupabaseLeadResult {
  leadId?: string;
}

function configValue(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function extractLeadId(body: string): string | undefined {
  if (!body) return undefined;
  try {
    const parsed = JSON.parse(body) as unknown;
    const row = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!row || typeof row !== "object") return undefined;
    const candidate = row as Record<string, unknown>;
    const id = candidate.id ?? candidate.lead_id ?? candidate.p_lead_id;
    return typeof id === "string" || typeof id === "number"
      ? String(id)
      : undefined;
  } catch {
    return undefined;
  }
}

export async function submitVisitLead(flow: VisitFlow): Promise<SupabaseLeadResult> {
  const url = configValue("SUPABASE_URL");
  const key = configValue("SUPABASE_SERVICE_ROLE_KEY");
  const rpc = configValue("SUPABASE_LEAD_RPC") || "insert_full_lead";

  if (!url || !key) {
    throw new Error("Supabase CRM is not configured.");
  }

  const { name, mobile, city, interest, date, time, place } = flow.details;
  const note = [
    "AI assistant site visit request",
    place ? `Visit at: ${place}` : "",
    interest ? `Interested in: ${interest}` : "",
  ]
    .filter(Boolean)
    .join(". ");

  const payload = {
    p_name: name,
    p_mobile: mobile,
    p_city: city,
    p_profession: "",
    p_project_id:
      configValue("SUPABASE_PROJECT_ID") ||
      "be388a6c-1520-42e3-bd23-5f647c7e427e",
    p_status: "Unassigned",
    p_note: note,
    p_budget: "",
    p_property: interest === "Villa" || interest === "Plots" ? interest : "",
    p_property_type: "Residential",
    p_location_prefer: "",
    p_lead_source: "AI Assistant",
    p_assigned_to_user_id: "",
    p_follow_up_at: formatFollowUpAt(date, time),
  };

  const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${rpc}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      "[supabase] lead insert failed",
      response.status,
      detail.slice(0, 500),
    );
    throw new Error("CRM_SAVE_FAILED");
  }

  return { leadId: extractLeadId(await response.text()) };
}
