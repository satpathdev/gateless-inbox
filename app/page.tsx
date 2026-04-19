import type { JSX } from "react";

import Inbox from "../components/Inbox";
import { getFreeEmails } from "../lib/emails";
import { getPriceSats } from "../lib/l402";

export default function Home(): JSX.Element {
  const initialEmails = getFreeEmails();
  const priceSats = getPriceSats();
  return <Inbox initialEmails={initialEmails} priceSats={priceSats} />;
}
