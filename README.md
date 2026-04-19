# Satoshi's Inbox

A retro Outlook-Express pastiche of Satoshi's 2009 email drafts folder. Each email costs 21 sats to open, paid over Lightning directly from your browser using **Nostr Wallet Connect**. Built entirely on `@satpath/gateless` - it's the first deployed demo that runs Gateless on both sides of the wire (client _and_ server).

All email content is fictional. Characters are invented. Satoshi is a pseudonym by definition; nobody is being impersonated.

## How it works

```
Browser                                          Your API route            Our Alby Hub
(user's NWC wallet via Nostr relay)
    │
    │  GET /api/email                                  │
    ├─────────────────────────────────────────────────▶│
    │                                                  │ L402Server.issueChallenge(21)
    │                                                  │   → NwcClient.createInvoice() ─────────▶│
    │                                                  │                                         │
    │                                                  │◀────── BOLT11 invoice ──────────────────│
    │  HTTP 402 + WWW-Authenticate: L402 ...           │
    │◀─────────────────────────────────────────────────│
    │
    │  NwcClient.payInvoice(invoice) via Nostr relay
    │  ────── pay_invoice ──────▶  user's wallet
    │  ◀───── preimage ──────────
    │
    │  GET /api/email  Authorization: L402 <m>:<p>     │
    ├─────────────────────────────────────────────────▶│ L402Server.verifyAuthorization()
    │                                                  │   ✓ macaroon sig OK
    │                                                  │   ✓ sha256(preimage) == paymentHash
    │  200 OK + { email JSON }                         │
    │◀─────────────────────────────────────────────────│
```

No database. No server-side invoice tracking. The macaroon carries the payment hash as a caveat; verification is a signature check plus a sha256.

## Running locally

```bash
npm install
cp .env.example .env.local
# Edit .env.local:
#   NWC_CONNECTION_STRING  - your Alby Hub NWC string (for receiving)
#   L402_SECRET            - any random hex string
npm run dev
```

Open http://localhost:3000. Paste a _different_ NWC string into the Wallet modal (the user's paying wallet - anything NWC-compatible works).

## Environment variables

| Name                    | Purpose                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `NWC_CONNECTION_STRING` | NWC connection for the wallet that receives payments (server-side)                                                        |
| `L402_SECRET`           | HMAC key used to sign macaroons. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `PRICE_SATS`            | Price per email in satoshis. Default: `21`.                                                                               |

## Deploying to Vercel

1. Push this repo to GitHub.
2. `vercel link` and `vercel env add` for each of the three vars above.
3. `vercel deploy --prod`.

No build configuration needed. The API route runs on Node (not Edge) - required for the `ws` fallback that NwcClient uses server-side.

## Why this exists

The demo is a distribution artefact for [`@satpath/gateless`](https://github.com/satpathdev/gateless): something you can link in a DM that lets someone play with an L402 paywall in 30 seconds. The Satoshi-inbox framing is memetic enough for the Bitcoin community to share without any prose.

## Legal

All senders, correspondents, companies, and scenarios are fictional parody. The tone references real historical context (Bitcoin's 2009–2010 era) but does not attribute statements to real people other than "Satoshi" - which is a pseudonym, not a person.

## License

MIT
