import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const siteOrigin = Deno.env.get("SITE_ORIGIN") ?? "";
const corsHeaders = {
  "Access-Control-Allow-Origin": siteOrigin || "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const clean = (value: FormDataEntryValue | null, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const escapeText = (value: string) => {
  const entities: Record<string, string> = {
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
};

async function fingerprint(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request) => {
  const requestOrigin = request.headers.get("Origin");
  if (!siteOrigin || (requestOrigin && requestOrigin !== siteOrigin)) {
    return json({ error: "The service origin is not authorised." }, 403);
  }
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ error: "The enquiry service is not configured." }, 503);

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 42 * 1024 * 1024) return json({ error: "The submission is too large. Reduce the photo sizes and try again." }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Invalid enquiry submission." }, 400);
  }

  if (clean(form.get("website"), 200)) return json({ error: "Unable to process this enquiry." }, 400);

  const name = clean(form.get("name"), 100);
  const email = clean(form.get("email"), 254).toLowerCase();
  const phone = clean(form.get("phone"), 30);
  const address = clean(form.get("address"), 240);
  const postcode = clean(form.get("postcode"), 10).toUpperCase();
  const propertyType = clean(form.get("propertyType"), 80);
  const issueZoneId = clean(form.get("issueZoneId"), 2);
  const issueName = clean(form.get("issueName"), 100);
  const urgency = clean(form.get("urgency"), 40);
  const message = clean(form.get("message"), 3000);
  const consent = clean(form.get("consent"), 10) === "yes";

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validPhone = /^[+\d\s().-]{7,30}$/.test(phone);
  const validZone = ["01", "02", "03", "04", "05"].includes(issueZoneId);
  const validProperty = ["Terraced", "Semi-Detached", "Detached", "Flat Extension / Commercial"].includes(propertyType);
  const validUrgency = ["Active Leak (ASAP)", "Planning Repair", "Routine Inspection"].includes(urgency);

  if (name.length < 2 || !validEmail || !validPhone || address.length < 5 || !validZone || !validProperty || !validUrgency || !consent) {
    return json({ error: "Check the required contact, property and consent fields." }, 422);
  }

  const files = form.getAll("photos").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length > 5) return json({ error: "Attach no more than five photos." }, 422);
  for (const file of files) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      return json({ error: "Photos must be JPG, PNG or WebP and no larger than 8 MB each." }, 422);
    }
  }

  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const allowed = await client.rpc("consume_enquiry_rate_limit", {
    p_fingerprint: await fingerprint(ip),
  });
  if (allowed.error) return json({ error: "The enquiry service is temporarily unavailable." }, 503);
  if (!allowed.data) return json({ error: "Too many submissions. Please wait 15 minutes or call 01634 778 933." }, 429);

  const { data: enquiry, error: insertError } = await client
    .from("enquiries")
    .insert({
      name, email, phone, address, postcode, property_type: propertyType,
      issue_zone_id: issueZoneId, issue_name: issueName, urgency, message,
    })
    .select("id, reference")
    .single();

  if (insertError || !enquiry) {
    return json({ error: "The enquiry could not be saved. Please try again or call 01634 778 933." }, 500);
  }

  await client.from("enquiry_status_history").insert({
    enquiry_id: enquiry.id,
    previous_status: null,
    new_status: "NEW",
    note: "Enquiry submitted through the public diagnostic form.",
  });

  const photoErrors: string[] = [];
  for (const file of files) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "photo";
    const path = `${enquiry.id}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await client.storage.from("enquiry-photos").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      photoErrors.push(safeName);
      continue;
    }
    const { error: photoRecordError } = await client.from("enquiry_photos").insert({
      enquiry_id: enquiry.id,
      storage_path: path,
      original_name: safeName,
      content_type: file.type,
      size_bytes: file.size,
    });
    if (photoRecordError) {
      photoErrors.push(safeName);
      await client.storage.from("enquiry-photos").remove([path]);
    }
  }

  const recipient = Deno.env.get("ENQUIRY_NOTIFICATION_TO");
  const from = Deno.env.get("EMAIL_FROM");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  let emailStatus: "sent" | "failed" | "not_configured" = "not_configured";
  let providerMessageId: string | null = null;
  let notificationError: string | null = null;

  if (recipient && from && resendKey) {
    try {
      const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [recipient],
          subject: `New Acorn Roofing enquiry — ${enquiry.reference}`,
          text: [
            `Reference: ${enquiry.reference}`,
            `Name: ${name}`,
            `Email: ${email}`,
            `Phone: ${phone}`,
            `Address: ${address}`,
            `Postcode: ${postcode || "Not supplied"}`,
            `Property: ${propertyType}`,
            `Issue: ${issueZoneId} — ${issueName}`,
            `Urgency: ${urgency}`,
            `Message: ${message || "No additional message"}`,
            `Photos uploaded: ${files.length - photoErrors.length}`,
          ].join("\n"),
          html: `<h2>New roofing enquiry: ${escapeText(enquiry.reference)}</h2><p><strong>${escapeText(name)}</strong></p><p>${escapeText(email)} · ${escapeText(phone)}</p><p>${escapeText(address)} · ${escapeText(postcode)}</p><p>${escapeText(propertyType)} · ${escapeText(issueZoneId)} — ${escapeText(issueName)}</p><p>Urgency: ${escapeText(urgency)}</p><p>${escapeText(message || "No additional message")}</p>`,
        }),
      });
      const emailPayload = await emailResponse.json().catch(() => ({}));
      if (emailResponse.ok) {
        emailStatus = "sent";
        providerMessageId = typeof emailPayload.id === "string" ? emailPayload.id : null;
      } else {
        emailStatus = "failed";
        notificationError = typeof emailPayload.message === "string" ? emailPayload.message.slice(0, 500) : "Email provider rejected the request.";
      }
    } catch (error) {
      emailStatus = "failed";
      notificationError = error instanceof Error ? error.message.slice(0, 500) : "Email provider request failed.";
    }
  }

  await client.from("notification_records").insert({
    enquiry_id: enquiry.id,
    channel: "email",
    provider: "resend",
    recipient: recipient ?? null,
    status: emailStatus,
    provider_message_id: providerMessageId,
    error_message: notificationError,
  });

  return json({
    reference: enquiry.reference,
    emailStatus,
    photoErrors,
  }, 201);
});
