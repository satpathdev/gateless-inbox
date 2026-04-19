import emailsData from "../data/emails.json";
import type { Email } from "./types";

const emails = emailsData as Email[];

export function getAllEmails(): Email[] {
  return emails;
}

export function getFreeEmails(): Email[] {
  return emails.filter((e) => e.free === true);
}

export function getPaidEmails(): Email[] {
  return emails.filter((e) => !e.free);
}

export function getRandomPaidEmail(excludeIds: string[] = []): Email {
  const pool = getPaidEmails().filter((e) => !excludeIds.includes(e.id));
  // If the client has somehow seen everything, just pick randomly from all paid.
  const source = pool.length > 0 ? pool : getPaidEmails();
  const index = Math.floor(Math.random() * source.length);
  return source[index]!;
}

export function getEmailById(id: string): Email | undefined {
  return emails.find((e) => e.id === id);
}
