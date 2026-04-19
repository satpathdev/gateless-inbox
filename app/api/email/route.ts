import { NextResponse } from "next/server";

import { getL402Server, getPriceSats } from "../../../lib/l402";
import { getRandomPaidEmail } from "../../../lib/emails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * L402-protected endpoint. First request: return 402 with a fresh challenge.
 * Second request (with valid L402 auth): return a random paid email.
 *
 * The client sends `X-Seen-Ids: id1,id2,id3` so we don't repeat what it's read.
 */
export async function GET(request: Request): Promise<Response> {
  const l402 = getL402Server();
  const auth = request.headers.get("authorization");

  if (auth) {
    const result = l402.verifyAuthorization(auth);
    if (result.ok) {
      const seenHeader = request.headers.get("x-seen-ids") ?? "";
      // Cap input to avoid header-size CPU amplification attacks.
      const seenIds = seenHeader
        .slice(0, 4000)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 200);
      const email = getRandomPaidEmail(seenIds);
      return NextResponse.json(email);
    }
  }

  const challenge = await l402.issueChallenge(getPriceSats());
  return new NextResponse("Payment Required", {
    status: 402,
    headers: {
      "WWW-Authenticate": challenge.wwwAuthenticate,
      "Content-Type": "text/plain",
    },
  });
}
