import { useRef, useState } from "react";

interface EnquiryFormProps {
  issueZoneId: string;
  issueName: string;
  propertyType: string;
  urgency: string;
  postcode: string;
}

interface SubmissionResult {
  reference?: string;
  emailStatus?: "sent" | "failed" | "not_configured";
  photoErrors?: string[];
}

const MAX_FILES = 5;
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function EnquiryForm({
  issueZoneId,
  issueName,
  propertyType,
  urgency,
  postcode,
}: EnquiryFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    event.preventDefault();
    setError("");
    setResult(null);

    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const files = Array.from(fileInput.current?.files ?? []);
    if (files.length > MAX_FILES) {
      setError(`Please attach no more than ${MAX_FILES} photos.`);
      return;
    }
    const invalidFile = files.find((file) => !ALLOWED_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES);
    if (invalidFile) {
      setError("Photos must be JPG, PNG or WebP, with each file no larger than 8 MB.");
      return;
    }

    const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
    const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined;
    if (!supabaseUrl || !anonKey) {
      setError("The enquiry service is not configured yet. Please call 01634 778 933.");
      return;
    }

    const data = new FormData(form);
    data.set("issueZoneId", issueZoneId);
    data.set("issueName", issueName);
    data.set("propertyType", propertyType);
    data.set("urgency", urgency);
    data.set("postcode", postcode.trim());

    setIsSubmitting(true);
    try {
      const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/functions/v1/create-enquiry`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        body: data,
      });
      const payload = await response.json() as SubmissionResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "The enquiry could not be submitted. Please try again.");
      setResult(payload);
      form.reset();
      if (fileInput.current) fileInput.current.value = "";
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "The enquiry could not be submitted. Please call 01634 778 933.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="enquiry-section" id="enquiry" aria-labelledby="enquiry-heading">
      <div className="triage-heading">
        <div><span className="eyebrow">03 / SECURE ENQUIRY</span><h2 id="enquiry-heading">Send the details.<br /><span>Start the review.</span></h2></div>
        <p>Submit your contact details and optional photographs. The information will be used to review this roofing enquiry and respond to you.</p>
      </div>

      {result?.reference ? (
        <div className="enquiry-result" role="status" aria-live="polite">
          <span className="enquiry-result-label">ENQUIRY RECEIVED</span>
          <strong>{result.reference}</strong>
          <p>Your enquiry has been recorded. Keep this reference for any follow-up.</p>
          {result.emailStatus === "sent" && <p>A notification has been sent to the roofing team.</p>}
          {result.emailStatus !== "sent" && <p>The enquiry is saved. The team notification is pending configuration or retry.</p>}
          {result.photoErrors?.length ? <p>Some photographs could not be attached. You can call the team and quote the reference above.</p> : null}
        </div>
      ) : (
        <form className="enquiry-form" onSubmit={handleSubmit}>
          <div className="enquiry-form-fields">
            <div className="triage-field">
              <label htmlFor="enquiry-name"><span>CONTACT</span> FULL NAME</label>
              <input id="enquiry-name" name="name" autoComplete="name" maxLength={100} required />
            </div>
            <div className="triage-field">
              <label htmlFor="enquiry-phone"><span>CONTACT</span> PHONE NUMBER</label>
              <input id="enquiry-phone" name="phone" type="tel" autoComplete="tel" maxLength={30} required />
            </div>
            <div className="triage-field">
              <label htmlFor="enquiry-email"><span>CONTACT</span> EMAIL ADDRESS</label>
              <input id="enquiry-email" name="email" type="email" autoComplete="email" maxLength={254} required />
            </div>
            <div className="triage-field">
              <label htmlFor="enquiry-address"><span>PROPERTY</span> PROPERTY ADDRESS</label>
              <input id="enquiry-address" name="address" autoComplete="street-address" maxLength={240} required />
            </div>
            <div className="triage-field enquiry-message-field">
              <label htmlFor="enquiry-message"><span>PROJECT DETAILS</span> DESCRIBE THE ISSUE</label>
              <textarea id="enquiry-message" name="message" rows={5} maxLength={3000} placeholder="Tell us what you have noticed, when it started and any relevant access details." />
            </div>
            <div className="triage-field enquiry-upload-field">
              <label htmlFor="enquiry-photos"><span>OPTIONAL</span> PHOTOGRAPHS</label>
              <input ref={fileInput} id="enquiry-photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple />
              <small>Up to 5 photos. JPG, PNG or WebP. Maximum 8 MB each.</small>
            </div>
          </div>

          <label className="enquiry-consent">
            <input type="checkbox" name="consent" value="yes" required />
            <span>I agree that Acorn Roofing may use these details to respond to this enquiry. I have not included sensitive personal or payment information.</span>
          </label>
          <div className="enquiry-honeypot" aria-hidden="true">
            <label htmlFor="enquiry-website">Website</label>
            <input id="enquiry-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {error && <p className="enquiry-error" role="alert">{error}</p>}
          <button className="enquiry-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "SUBMITTING ENQUIRY…" : "SUBMIT ENQUIRY"}
            <span aria-hidden="true">→</span>
          </button>
          <p className="enquiry-privacy">Do not use this form for an immediate emergency. For urgent assistance call 01634 778 933. If water is near electrical fittings, do not touch the fittings or wet area.</p>
        </form>
      )}
    </section>
  );
}
