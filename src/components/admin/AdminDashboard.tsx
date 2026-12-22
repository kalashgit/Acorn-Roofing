import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type Status = "NEW" | "REVIEWING" | "CONTACTED" | "INSPECTION SCHEDULED" | "QUOTE SENT" | "COMPLETED" | "CLOSED";
type Enquiry = {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  postcode: string;
  property_type: string;
  issue_zone_id: string;
  issue_name: string;
  urgency: string;
  message: string;
  status: Status;
  created_at: string;
};
type Photo = { id: string; storage_path: string; original_name: string; content_type: string };
type Notification = { id: string; status: "sent" | "failed" | "not_configured"; error_message: string | null; created_at: string };

const STATUSES: Status[] = ["NEW", "REVIEWING", "CONTACTED", "INSPECTION SCHEDULED", "QUOTE SENT", "COMPLETED", "CLOSED"];
const STATUS_LABELS: Record<Status, string> = {
  NEW: "New", REVIEWING: "Reviewing", CONTACTED: "Contacted",
  "INSPECTION SCHEDULED": "Inspection scheduled", "QUOTE SENT": "Quote sent",
  COMPLETED: "Completed", CLOSED: "Closed",
};

function createSupabase(): SupabaseClient | null {
  const url = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined;
  return url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function AdminDashboard() {
  const [client] = useState(createSupabase);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [adminName, setAdminName] = useState("");
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [photos, setPhotos] = useState<Array<Photo & { url?: string }>>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<"ALL" | Status>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const signOut = useCallback(async () => {
    if (client) await client.auth.signOut();
    setAuthenticated(false);
    setAdminName("");
    setEnquiries([]);
    setSelected(null);
  }, [client]);

  const loadEnquiries = useCallback(async (supabase: SupabaseClient) => {
    setLoading(true);
    setError("");
    const { data, error: queryError } = await supabase.from("enquiries").select("*").order("created_at", { ascending: false }).limit(250);
    if (queryError) setError(queryError.message);
    else setEnquiries((data ?? []) as Enquiry[]);
    setLoading(false);
  }, []);

  const verifySession = useCallback(async (supabase: SupabaseClient) => {
    setChecking(true);
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setAuthenticated(false);
      setChecking(false);
      return;
    }
    const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
    if (profileError || profile?.role !== "admin") {
      await supabase.auth.signOut();
      setError("This account does not have administrator access.");
      setAuthenticated(false);
      setChecking(false);
      return;
    }
    setAdminName(userData.user.email ?? "Administrator");
    setAuthenticated(true);
    await loadEnquiries(supabase);
    setChecking(false);
  }, [loadEnquiries]);

  useEffect(() => {
    if (!client) { setChecking(false); return; }
    void verifySession(client);
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setAuthenticated(false);
        setEnquiries([]);
        setSelected(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [client, verifySession]);

  const filtered = useMemo(() => enquiries.filter((item) => {
    const matchesStatus = filter === "ALL" || item.status === filter;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [item.reference, item.name, item.email, item.phone, item.postcode, item.address].some((value) => value.toLowerCase().includes(query));
    return matchesStatus && matchesSearch;
  }), [enquiries, filter, search]);

  async function handleLogin(event: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    event.preventDefault();
    if (!client) return;
    setLoading(true);
    setError("");
    const { error: loginError } = await client.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (loginError) { setError("Sign-in failed. Check your email and password."); return; }
    setPassword("");
    await verifySession(client);
  }

  async function openEnquiry(item: Enquiry) {
    if (!client) return;
    setSelected(item);
    setPhotos([]);
    setNotifications([]);
    setMessage("");
    const [photoResult, notificationResult] = await Promise.all([
      client.from("enquiry_photos").select("id,storage_path,original_name,content_type").eq("enquiry_id", item.id),
      client.from("notification_records").select("id,status,error_message,created_at").eq("enquiry_id", item.id).order("created_at", { ascending: false }).limit(10),
    ]);
    if (photoResult.error) setError(photoResult.error.message);
    if (notificationResult.error) setError(notificationResult.error.message);
    const photoRows = (photoResult.data ?? []) as Photo[];
    const withUrls = await Promise.all(photoRows.map(async (photo) => {
      const { data } = await client.storage.from("enquiry-photos").createSignedUrl(photo.storage_path, 300);
      return { ...photo, url: data?.signedUrl };
    }));
    setPhotos(withUrls);
    setNotifications((notificationResult.data ?? []) as Notification[]);
  }

  async function updateStatus(nextStatus: Status) {
    if (!client || !selected || nextStatus === selected.status) return;
    setLoading(true);
    setError("");
    const previousStatus = selected.status;
    const { error: updateError } = await client.from("enquiries").update({ status: nextStatus, updated_at: new Date().toISOString() }).eq("id", selected.id);
    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }
    const { data: userData } = await client.auth.getUser();
    const { error: historyError } = await client.from("enquiry_status_history").insert({
      enquiry_id: selected.id,
      previous_status: previousStatus,
      new_status: nextStatus,
      changed_by: userData.user?.id ?? null,
      note: "Status updated in admin dashboard.",
    });
    if (historyError) setError(`Status saved, but history entry failed: ${historyError.message}`);
    const updated = { ...selected, status: nextStatus };
    setSelected(updated);
    setEnquiries((current) => current.map((item) => item.id === selected.id ? updated : item));
    setMessage(`Status updated to ${STATUS_LABELS[nextStatus]}.`);
    setLoading(false);
  }

  async function retryNotification() {
    if (!client || !selected) return;
    setLoading(true);
    setError("");
    const { data, error: invokeError } = await client.functions.invoke("admin-retry-notification", { body: { enquiryId: selected.id } });
    if (invokeError || data?.error) setError(invokeError?.message ?? data.error);
    else {
      setMessage(data?.status === "sent" ? "Notification email sent." : "Notification attempt recorded; check the status below.");
      const { data: rows } = await client.from("notification_records").select("id,status,error_message,created_at").eq("enquiry_id", selected.id).order("created_at", { ascending: false }).limit(10);
      setNotifications((rows ?? []) as Notification[]);
    }
    setLoading(false);
  }

  if (!client) return (
    <main className="admin-shell">
      <section className="admin-config-card">
        <span className="admin-eyebrow">ACORN ROOFING / ADMIN</span>
        <h1>Administration is not configured.</h1>
        <p>The dashboard is in the repository, but it needs the public Supabase project URL and anon key in the deployment environment before sign-in can be enabled.</p>
        <a href="/">Return to the public diagnostic →</a>
      </section>
    </main>
  );

  if (checking) return <main className="admin-shell"><p className="admin-loading">VERIFYING ADMIN SESSION…</p></main>;

  if (!authenticated) return (
    <main className="admin-shell">
      <section className="admin-login-card">
        <a className="admin-back-link" href="/">← PUBLIC DIAGNOSTIC</a>
        <span className="admin-eyebrow">ACORN ROOFING / CONTROL ROOM</span>
        <h1>Administrator<br /><span>sign in.</span></h1>
        <p>Access is restricted to authorised Acorn Roofing administrator accounts.</p>
        <form onSubmit={handleLogin}>
          <label htmlFor="admin-email">EMAIL ADDRESS</label>
          <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="admin-password">PASSWORD</label>
          <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading}>{loading ? "VERIFYING…" : "SIGN IN"} <span>→</span></button>
        </form>
      </section>
    </main>
  );

  const counts = STATUSES.reduce((result, status) => {
    result[status] = enquiries.filter((item) => item.status === status).length;
    return result;
  }, {} as Record<Status, number>);

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <a className="admin-brand" href="/"><span className="admin-brand-mark">A</span><span>ACORN ROOFING<small>ADMINISTRATION / 01</small></span></a>
        <div className="admin-user"><span>{adminName}</span><button type="button" onClick={signOut}>SIGN OUT</button></div>
      </header>
      <section className="admin-heading">
        <div><span className="admin-eyebrow">OPERATIONS / ENQUIRY REGISTER</span><h1>Enquiry<br /><span>control room.</span></h1></div>
        <button type="button" className="admin-refresh" onClick={() => void loadEnquiries(client)} disabled={loading}>↻ REFRESH</button>
      </section>
      <section className="admin-metrics" aria-label="Enquiry counts">
        <div><span>TOTAL RECORDS</span><strong>{enquiries.length}</strong></div>
        <div><span>NEW</span><strong>{counts.NEW}</strong></div>
        <div><span>IN PROGRESS</span><strong>{counts.REVIEWING + counts.CONTACTED + counts["INSPECTION SCHEDULED"] + counts["QUOTE SENT"]}</strong></div>
        <div><span>COMPLETED</span><strong>{counts.COMPLETED}</strong></div>
      </section>
      <section className="admin-register">
        <div className="admin-register-head">
          <div><span className="admin-eyebrow">01 / INCOMING WORK</span><h2>Enquiry register</h2></div>
          <span className="admin-record-count">{filtered.length} RECORDS</span>
        </div>
        <div className="admin-tools">
          <input aria-label="Search enquiries" placeholder="Search reference, name, postcode…" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select aria-label="Filter by status" value={filter} onChange={(event) => setFilter(event.target.value as "ALL" | Status)}>
            <option value="ALL">All statuses</option>
            {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
          </select>
        </div>
        {error && <p className="admin-error admin-feedback" role="alert">{error}</p>}
        {message && <p className="admin-success admin-feedback" role="status">{message}</p>}
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>REFERENCE</th><th>CUSTOMER</th><th>ROOF ISSUE</th><th>URGENCY</th><th>STATUS</th><th>RECEIVED</th><th><span className="sr-only">Open record</span></th></tr></thead>
            <tbody>
              {filtered.map((item) => <tr key={item.id} className={selected?.id === item.id ? "is-selected" : ""}>
                <td data-label="REFERENCE"><strong>{item.reference}</strong></td>
                <td data-label="CUSTOMER"><span>{item.name}</span><small>{item.postcode || item.address}</small></td>
                <td data-label="ROOF ISSUE"><span>{item.issue_name}</span><small>ZONE {item.issue_zone_id}</small></td>
                <td data-label="URGENCY">{item.urgency}</td>
                <td data-label="STATUS"><span className={`admin-status status-${item.status.toLowerCase().replaceAll(" ", "-")}`}>{STATUS_LABELS[item.status]}</span></td>
                <td data-label="RECEIVED">{formatDate(item.created_at)}</td>
                <td><button className="admin-open-record" type="button" onClick={() => void openEnquiry(item)} aria-label={`Open enquiry ${item.reference}`}>OPEN →</button></td>
              </tr>)}
              {!filtered.length && <tr><td className="admin-empty" colSpan={7}>{loading ? "Loading enquiries…" : "No enquiries match this view."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <section className="admin-detail" aria-labelledby="admin-detail-title">
          <div className="admin-detail-head">
            <div><span className="admin-eyebrow">02 / RECORD DETAIL</span><h2 id="admin-detail-title">{selected.reference}</h2></div>
            <button type="button" onClick={() => setSelected(null)} className="admin-close-detail">CLOSE ×</button>
          </div>
          <div className="admin-detail-grid">
            <div className="admin-detail-main">
              <h3>Customer details</h3>
              <dl className="admin-detail-list">
                <div><dt>Name</dt><dd>{selected.name}</dd></div><div><dt>Email</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd></div>
                <div><dt>Phone</dt><dd><a href={`tel:${selected.phone.replace(/[^+\d]/g, "")}`}>{selected.phone}</a></dd></div>
                <div><dt>Address</dt><dd>{selected.address}{selected.postcode ? `, ${selected.postcode}` : ""}</dd></div>
                <div><dt>Property</dt><dd>{selected.property_type}</dd></div><div><dt>Received</dt><dd>{formatDate(selected.created_at)}</dd></div>
                <div><dt>Issue</dt><dd>Zone {selected.issue_zone_id} — {selected.issue_name}</dd></div><div><dt>Urgency</dt><dd>{selected.urgency}</dd></div>
              </dl>
              <h3>Customer notes</h3><p className="admin-customer-message">{selected.message || "No additional details supplied."}</p>
              <h3>Photographs <span>{photos.length}</span></h3>
              {photos.length ? <div className="admin-photo-grid">{photos.map((photo) => <a key={photo.id} href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt={photo.original_name} loading="lazy" /><span>{photo.original_name}</span></a>)}</div> : <p className="admin-muted">No photographs attached.</p>}
            </div>
            <aside className="admin-detail-aside">
              <label htmlFor="admin-status">UPDATE STATUS</label>
              <select id="admin-status" value={selected.status} onChange={(event) => void updateStatus(event.target.value as Status)} disabled={loading}>
                {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
              </select>
              <div className="admin-notifications">
                <div className="admin-notification-head"><h3>Email notifications</h3><button type="button" onClick={() => void retryNotification()} disabled={loading}>RETRY →</button></div>
                {notifications.length ? notifications.map((item) => <div className="admin-notification-row" key={item.id}><strong>{item.status.replace("_", " ")}</strong><time>{formatDate(item.created_at)}</time>{item.error_message && <small>{item.error_message}</small>}</div>) : <p className="admin-muted">No notification attempts recorded.</p>}
              </div>
            </aside>
          </div>
        </section>
      )}
      <footer className="admin-footer"><span>ACORN ROOFING / INTERNAL SYSTEM</span><span>SESSION PROTECTED BY SUPABASE AUTH + ROW LEVEL SECURITY</span></footer>
    </main>
  );
}
