/**
 * Backend paths, relative to EXPO_PUBLIC_API_URL (`{host}/api/v1`).
 * Contract: ../project-docs/05-delivery/endpoints.md (App column CA). Methods and body fields live in the *Api.ts files.
 */
export const ENDPOINTS = {
  // auth (public)
  login: "auth/login",
  register: "auth/register",
  verifyEmail: "auth/verify-email",
  resendVerification: "auth/resend-verification",
  forgotPassword: "auth/forgot-password",
  verifyResetCode: "auth/verify-reset-code",
  resetPassword: "auth/reset-password",
  refresh: "auth/refresh",

  // auth (signed in)
  logout: "auth/logout",
  me: "auth/me",
  changePassword: "auth/change-password",
  deletionRequest: "auth/me/deletion-request",

  // onboarding (pool registration wizard)
  onboarding: "onboarding",
  onboardingPool: "onboarding/pool",

  // catalog
  plans: "plans",

  // sales (contracts)
  contracts: "contracts",
  contract: (id: string) => `contracts/${id}`,
  contractSign: (id: string) => `contracts/${id}/sign`,
  contractPdf: (id: string) => `contracts/${id}/pdf`,

  // pools
  pools: "pools",
  pool: (id: string) => `pools/${id}`,
  poolWater: (id: string) => `pools/${id}/water`,
  poolEquipment: (id: string) => `pools/${id}/equipment`,
  documents: "documents",

  // files
  uploads: "uploads",

  // notifications
  notifications: "notifications",
  notificationsUnreadCount: "notifications/unread-count",
  notificationsReadAll: "notifications/read-all",
  notificationRead: (id: string) => `notifications/${id}/read`,

  // quotes
  quotes: "quotes",
  quote: (id: string) => `quotes/${id}`,
  quoteRespond: (id: string) => `quotes/${id}/respond`,
  quoteRepairSign: (id: string) => `quotes/${id}/repair-sign`,
  quoteReopen: (id: string) => `quotes/${id}/reopen`,
  quotePdf: (id: string) => `quotes/${id}/pdf`,

  // billing
  invoices: "invoices",
  invoice: (id: string) => `invoices/${id}`,
  invoicePdf: (id: string) => `invoices/${id}/pdf`,
  invoicePaymentIntent: (id: string) => `invoices/${id}/payment-intent`,

  // visit reports (history)
  visitReports: "visit-reports",
  visitReport: (id: string) => `visit-reports/${id}`,
  visitReportPdf: (id: string) => `visit-reports/${id}/pdf`,

  // service requests
  serviceRequests: "service-requests",
  serviceRequest: (id: string) => `service-requests/${id}`,
  serviceRequestCancel: (id: string) => `service-requests/${id}/cancel`,

  // warranty claims
  warrantyClaims: "warranty-claims",
  warrantyClaim: (id: string) => `warranty-claims/${id}`,

  // support chat
  conversations: "conversations",
  conversationMessages: (id: string) => `conversations/${id}/messages`,
  conversationRead: (id: string) => `conversations/${id}/read`,
  conversationAiReply: (id: string) => `conversations/${id}/ai-reply`,
  conversationHandoff: (id: string) => `conversations/${id}/handoff`,
} as const;
