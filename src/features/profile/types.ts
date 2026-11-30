/** Port of feature/profile/model/*.dart */
export interface FileItem {
  title: string;
  date: string;
  /** invoices only (documents have no size on the backend) */
  size?: string;
  /** documents: "Warranty", "Manual", ... */
  kind?: string;
  url?: string;
}

export interface LegalSection {
  title: string;
  body: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}
