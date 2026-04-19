"use client";

import { useEffect, useState, type JSX } from "react";

import type { Email } from "../lib/types";

interface InboxProps {
  initialEmails: Email[];
  priceSats: number;
}

const NWC_STORAGE_KEY = "gateless-inbox-nwc";

export default function Inbox({
  initialEmails,
  priceSats,
}: InboxProps): JSX.Element {
  const [emails, setEmails] = useState<Email[]>(initialEmails);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEmails[0]?.id ?? null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nwcString, setNwcString] = useState<string>("");
  const [showModal, setShowModal] = useState(false);
  // Mobile swap between list and reading views. Desktop ignores this via CSS.
  const [viewingEmail, setViewingEmail] = useState<boolean>(
    initialEmails.length > 0,
  );

  useEffect(() => {
    const saved = window.localStorage.getItem(NWC_STORAGE_KEY);
    if (saved) setNwcString(saved);
  }, []);

  async function handleGetNextEmail(): Promise<void> {
    if (!nwcString) {
      setShowModal(true);
      return;
    }
    await payAndFetch(nwcString);
  }

  async function payAndFetch(connectionString: string): Promise<void> {
    setLoading(true);
    setError(null);

    // Dynamic import from the /nwc subpath pulls in only the NWC module,
    // not the full barrel (which would drag LndClient → node:fs into the
    // browser bundle and fail to resolve).
    const { NwcClient } = await import("@satpath/gateless/nwc");
    const nwc = new NwcClient({ connectionString, timeoutMs: 30_000 });

    try {
      const seenIds = emails.map((e) => e.id).join(",");

      // Step 1: get the 402 challenge
      const challengeRes = await fetch("/api/email", {
        headers: { "X-Seen-Ids": seenIds },
      });

      if (challengeRes.status !== 402) {
        throw new Error(
          `Server did not issue a challenge (got ${challengeRes.status})`,
        );
      }

      const wwwAuth = challengeRes.headers.get("www-authenticate");
      if (!wwwAuth) {
        throw new Error("Missing WWW-Authenticate header");
      }
      const macaroonMatch = wwwAuth.match(/macaroon="([^"]+)"/);
      const invoiceMatch = wwwAuth.match(/invoice="([^"]+)"/);
      if (!macaroonMatch?.[1] || !invoiceMatch?.[1]) {
        throw new Error("Malformed WWW-Authenticate header");
      }
      const macaroon = macaroonMatch[1];
      const invoice = invoiceMatch[1];

      // Step 2: pay via NWC
      const { preimage } = await nwc.payInvoice(invoice);

      // Step 3: replay with the L402 token
      const emailRes = await fetch("/api/email", {
        headers: {
          Authorization: `L402 ${macaroon}:${preimage}`,
          "X-Seen-Ids": seenIds,
        },
      });

      if (!emailRes.ok) {
        const text = await emailRes.text().catch(() => "");
        throw new Error(`Server returned ${emailRes.status}: ${text}`);
      }

      const email = (await emailRes.json()) as Email;
      setEmails((prev) => [email, ...prev]);
      setSelectedId(email.id);
      setViewingEmail(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      nwc.close();
      setLoading(false);
    }
  }

  function handleSaveNwc(value: string): void {
    const trimmed = value.trim();
    setNwcString(trimmed);
    window.localStorage.setItem(NWC_STORAGE_KEY, trimmed);
    setShowModal(false);
    void payAndFetch(trimmed);
  }

  function handleForgetWallet(): void {
    setNwcString("");
    window.localStorage.removeItem(NWC_STORAGE_KEY);
    setError(null);
  }

  const selected = emails.find((e) => e.id === selectedId);

  return (
    <>
      <div className={`window ${viewingEmail ? "reading" : "list-view"}`}>
        <div className="titlebar">
          <span>📧 Satoshi&apos;s Inbox - Outlook Express</span>
          <div className="controls">
            <span>_</span>
            <span>□</span>
            <span>×</span>
          </div>
        </div>
        <div className="menubar">
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
          <span>Tools</span>
          <span>Message</span>
          <span>Help</span>
        </div>
        <div className="toolbar">
          <button
            className="back-button"
            onClick={() => setViewingEmail(false)}
            aria-label="Back to inbox"
          >
            ← Inbox
          </button>
          <button
            className="primary"
            onClick={() => void handleGetNextEmail()}
            disabled={loading}
          >
            {loading
              ? "⏳ Paying over Lightning..."
              : `✉ Open next email (${priceSats} sats)`}
          </button>
          <button onClick={() => setShowModal(true)} disabled={loading}>
            ⚙ Wallet
          </button>
          <span className="status">
            {emails.length} item{emails.length !== 1 ? "s" : ""} · paid via L402
            + NWC
          </span>
        </div>

        <div className="body">
          <aside className="folders">
            <div className="tree-item inbox selected">
              Inbox ({emails.length})
            </div>
            <div className="tree-item">Outbox</div>
            <div className="tree-item">Sent Items</div>
            <div className="tree-item">Drafts</div>
            <div className="tree-item">Deleted Items</div>
          </aside>

          <div className="main">
            <div className="list">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: "30%" }}>From</th>
                    <th style={{ width: "50%" }}>Subject</th>
                    <th style={{ width: "20%" }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {emails.map((e) => (
                    <tr
                      key={e.id}
                      className={selectedId === e.id ? "selected" : "read"}
                      onClick={() => {
                        setSelectedId(e.id);
                        setViewingEmail(true);
                      }}
                    >
                      <td className="from">{e.from}</td>
                      <td className="subject">{e.subject}</td>
                      <td className="date">{shortDate(e.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {error && !showModal && (
                <div
                  className="loading-bar"
                  style={{ color: "#a00", padding: 8 }}
                >
                  Error: {error}
                </div>
              )}
            </div>

            <div className="pane">
              {selected ? (
                <EmailPane email={selected} />
              ) : (
                <div className="empty">No email selected.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="site-credit">
        Built with{" "}
        <a
          href="https://github.com/satpathdev/gateless"
          target="_blank"
          rel="noopener noreferrer"
        >
          @satpath/gateless
        </a>
        {" · "}
        <a
          href="https://github.com/satpathdev/gateless"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        {" · "}
        <a
          href="https://www.npmjs.com/package/@satpath/gateless"
          target="_blank"
          rel="noopener noreferrer"
        >
          npm
        </a>
      </footer>

      {showModal && (
        <NwcModal
          initialValue={nwcString}
          error={error}
          onSave={handleSaveNwc}
          onForget={handleForgetWallet}
          onCancel={() => setShowModal(false)}
        />
      )}
    </>
  );
}

function EmailPane({ email }: { email: Email }): JSX.Element {
  return (
    <>
      <div className="header">
        <div className="subject">{email.subject}</div>
        <div className="field">
          <span className="label">From:</span>
          <span>{email.from}</span>
        </div>
        {email.to ? (
          <div className="field">
            <span className="label">To:</span>
            <span>{email.to}</span>
          </div>
        ) : null}
        <div className="field">
          <span className="label">Date:</span>
          <span>{email.date}</span>
        </div>
      </div>
      <div className="body-text">{email.body}</div>
    </>
  );
}

function NwcModal({
  initialValue,
  error,
  onSave,
  onForget,
  onCancel,
}: {
  initialValue: string;
  error: string | null;
  onSave: (v: string) => void;
  onForget: () => void;
  onCancel: () => void;
}): JSX.Element {
  const [value, setValue] = useState(initialValue);

  function handleForget(): void {
    setValue("");
    onForget();
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="titlebar">
          <span>🔌 Connect Wallet - Nostr Wallet Connect</span>
        </div>
        <div className="content">
          <label htmlFor="nwc">NWC connection string</label>
          <textarea
            id="nwc"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="nostr+walletconnect://<pubkey>?relay=wss://...&secret=<hex>"
            rows={3}
          />
          <div className="help">
            Paste from your NWC-compatible wallet (Alby Hub, Mutiny, Primal,
            etc.) under <em>App Connections</em> or <em>Wallet Connect</em>.
            Stored only in your browser&apos;s localStorage - never sent to our
            server. Payments go straight from your wallet to ours over the Nostr
            relay specified in the string. Click <strong>Forget wallet</strong>{" "}
            to clear it.
          </div>
          {error ? <div className="error">{error}</div> : null}
          <div className="actions">
            {initialValue ? (
              <button
                onClick={handleForget}
                style={{ marginRight: "auto" }}
                title="Clear saved wallet from this browser"
              >
                Forget wallet
              </button>
            ) : null}
            <button onClick={onCancel}>Cancel</button>
            <button onClick={() => onSave(value)} disabled={!value.trim()}>
              Save &amp; pay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}
