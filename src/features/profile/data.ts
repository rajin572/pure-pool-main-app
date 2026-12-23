import type { Locale } from "@/api/types";
import { FaqItem, LegalSection } from "./types";

// Static/dummy data - ported as-is from the GetX controllers (invoices, FAQ, legal and contact are still to be wired in later tasks).

export const APP_VERSION = "1.0.0";

export const FAQS: FaqItem[] = Array.from({ length: 5 }, () => ({
  question: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do e",
  answer: "Show the code on your pass to staff at the venue entrance. They'll scan it and let you in.",
}));

const LOREM1 =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod " +
  "tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim " +
  "veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea " +
  "commodo consequat. Duis aute irure dolor in reprehenderit in voluptate " +
  "velit esse cillum dolore eu fugiat nulla pariatur.";

const LOREM2 =
  "Magna etiam tempor orci eu lobortis elementum nibh. Vulputate enim nulla " +
  "aliquet porttitor lacus. Orci sagittis eu volutpat odio. Cras semper " +
  "auctor neque vitae tempus quam pellentesque nec. Non quam lacus " +
  "suspendisse faucibus interdum posuere lorem ipsum dolor.";

const LOREM3 =
  "Consequat id porta nibh venenatis cras sed. Ipsum nunc aliquet bibendum " +
  "enim facilisis gravida neque. Nibh tellus molestie nunc non blandit " +
  "massa. Quam pellentesque nec nam aliquam sem et tortor consequat id.";

export const LEGAL_SECTIONS: LegalSection[] = [
  { title: "1. Types of Data We Collect", body: LOREM1 },
  { title: "2. Use of Your Personal Data", body: LOREM2 },
  { title: "3. Disclosure of Your Personal Data", body: LOREM3 },
];

export const LANGUAGES = ["English", "Spanish", "German", "French", "Dutch"];

/** Language name shown in the app -> backend `preferredLocale` */
export const LANGUAGE_LOCALE: Record<string, Locale> = {
  English: "en",
  Spanish: "es",
  German: "de",
  French: "fr",
  Dutch: "nl",
};

/** Backend `preferredLocale` -> language name ("" when unknown) */
export const languageOf = (locale?: Locale | null) => LANGUAGES.find((l) => LANGUAGE_LOCALE[l] === locale) ?? "";

/**
 * Contact details for the Contact us screen - change them here only. The call, WhatsApp and mail links are built from
 * these three. Phone and email are the client's (23 December 2026); the office name and address below are still the
 * Flutter design's placeholders (qa.md Q-43).
 */
export const CONTACT = {
  hotlineText: "For urgent pipe leaks, electrical pump failures, or severe pool overflow.",
  phone: "+34 645 26 12 72",
  whatsapp: "+34 645 26 12 72",
  email: "infopurepool@gmail.com",
  hours: [
    { day: "Monday – Friday", time: "08:00 – 19:00" },
    { day: "Saturday", time: "09:00 – 14:00" },
    { day: "Sunday & Holidays", time: "Emergency Hotline Only" },
  ],
  officeName: "Pure Pool Services S.L.",
  officeAddress: "Paseo de la Castellana 200, 28046 Madrid, Spain",
};

/** Device intents for the Contact us buttons (`tel:`, WhatsApp `https://wa.me/<digits>`, `mailto:`). */
export const contactLinks = {
  call: `tel:${CONTACT.phone.replace(/[^\d+]/g, "")}`,
  whatsapp: `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`,
  email: `mailto:${CONTACT.email}`,
};
