import "server-only";

import { NwcClient } from "@satpath/gateless";
import { L402Server } from "@satpath/gateless/server";

let _l402: L402Server | undefined;

export function getL402Server(): L402Server {
  if (_l402) return _l402;

  const connectionString = process.env["NWC_CONNECTION_STRING"];
  const secret = process.env["L402_SECRET"];

  if (!connectionString) {
    throw new Error("NWC_CONNECTION_STRING env var is required");
  }
  if (!secret) {
    throw new Error("L402_SECRET env var is required");
  }

  const nwc = new NwcClient({ connectionString });

  _l402 = new L402Server({
    secret,
    invoiceProvider: nwc,
    defaultMemo: "Satoshi's inbox",
    defaultExpirySeconds: 900,
  });

  return _l402;
}

export function getPriceSats(): number {
  const raw = process.env["PRICE_SATS"];
  if (!raw) return 21;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : 21;
}
