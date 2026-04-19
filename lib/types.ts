export interface Email {
  id: string;
  from: string;
  to?: string;
  subject: string;
  date: string;
  body: string;
  /** Emails marked free are shown on load without payment. */
  free?: boolean;
}
