import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const siteOrigin = Deno.env.get("SITE_ORIGIN") ?? "";
const corsHeaders = {
  "Access-Control-Allow-Origin": siteOrigin || "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const escapeText = (value: string) => {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
};

Deno.serve(async (request) => {
  const requestOrigin = request.headers.get("Origin");
  if (!siteOrigin || (requestOrigin && requestOrigin !== siteOrigin)) {
    return json({ error: "The service origin is not authorised." }, 403);
  }
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const authorization = request.headers.get("Authorization");
  const token = authorization?.replace(/^Bearer\s+/i, "");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const recipient = Deno.env.get("ENQUIRY_NOTIFICATION_TO");
  const from = Deno.env.get("EMAIL_FROM");
  if (!token || !url || !serviceKey) return json({ error: "Unauthorised." }, 401);
  if (!resendKey || !recipient || !from) return json({ error: "Email provider is not configured." }, 503);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Unauthorised." }, 401);
  const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", authData.user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") return json({ error: "Administrator access required." }, 403);

  let body: { enquiryId?: string };
  try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  if (!body.enquiryId || !/^[0-9a-f-]{36}$/i.test(body.enquiryId)) return json({ error: "A valid enquiry ID is required." }, 422);

  const { data: enquiry, error: enquiryError } = await admin.from("enquiries").select("*").eq("id", body.enquiryId).maybeSingle();
  if (enquiryError || !enquiry) return json({ error: "Enquiry not found." }, 404);

  let status: "sent" | "failed" = "failed";
  let providerMessageId: string | null = null;
  let errorMessage: string | null = null;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: [recipient],
        subject: `New Acorn Roofing enquiry — ${enquiry.reference}`,
        text: [
          `Reference: ${enquiry.reference}`, `Name: ${enquiry.name}`, `Email: ${enquiry.email}`,
          `Phone: ${enquiry.phone}`, `Address: ${enquiry.address}`, `Postcode: ${enquiry.postcode || "Not supplied"}`,
          `Property: ${enquiry.property_type}`, `Issue: ${enquiry.issue_zone_id} — ${enquiry.issue_name}`,
          `Urgency: ${enquiry.urgency}`, `Message: ${enquiry.message || "No additional message"}`,
        ].join("\n"),
        html: `<h2>Enquiry ${escapeText(enquiry.reference)}</h2><p>${escapeText(enquiry.name)} · ${escapeText(enquiry.phone)}</p><p>${escapeText(enquiry.email)}</p><p>${escapeText(enquiry.address)} · ${escapeText(enquiry.postcode || "")}</p><p>${escapeText(enquiry.property_type)} / ${escapeText(enquiry.issue_name)} / ${escapeText(enquiry.urgency)}</p><p>${escapeText(enquiry.message || "No additional details")}</p>`,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok) {
      status = "sent";
      providerMessageId = typeof result.id === "string" ? result.id : null;
    } else {
      errorMessage = typeof result.message === "string" ? result.message.slice(0, 500) : "Email provider rejected the request.";
    }
  } catch (error) {
    errorMessage = error instanceof Error ? error.message.slice(0, 500) : "Email provider request failed.";
  }

  const { error: recordError } = await admin.from("notification_records").insert({
    enquiry_id: enquiry.id, channel: "email", provider: "resend", recipient,
    status, provider_message_id: providerMessageId, error_message: errorMessage,
  });
  if (recordError) return json({ error: "Notification result could not be recorded." }, 500);
  return json({ status, error: errorMessage });
});
