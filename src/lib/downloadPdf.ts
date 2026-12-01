import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useCallback, useState } from "react";
import { authApi } from "@/api/authApi";
import { ENDPOINTS } from "@/api/endpoints";
import { API_URL } from "@/config/env";
import { errorMsg } from "@/lib/toast";
import { store } from "@/store/store";
import { getAuthToken } from "@/utils/authStorage";

export type PdfKind = "invoice" | "quote" | "contract" | "report";

const PATH: Record<PdfKind, (id: string) => string> = {
  invoice: ENDPOINTS.invoicePdf,
  quote: ENDPOINTS.quotePdf,
  contract: ENDPOINTS.contractPdf,
  report: ENDPOINTS.visitReportPdf,
};

const LABEL: Record<PdfKind, string> = { invoice: "invoice", quote: "quote", contract: "contract", report: "report" };

const fileName = (name: string, fallback: string) => `${(name || fallback).replace(/[^A-Za-z0-9._-]+/g, "_")}.pdf`;

const download = async (url: string, target: File) => {
  const token = await getAuthToken();
  return File.downloadFileAsync(url, target, {
    headers: { Authorization: `Bearer ${token ?? ""}`, Accept: "application/pdf" },
    idempotent: true,
  });
};

/**
 * GET /{invoices|quotes|contracts|visit-reports}/:id/pdf(Bearer header) -> cache directory -> system share sheet, so the
 * customer can open or save the PDF. On a 401 the access token is refreshed once (a forced GET /auth/me goes
 * through the app's refresh logic in baseApi) and the download is retried.
 */
export async function downloadPdf(kind: PdfKind, id: string, name: string): Promise<void> {
  const url = `${API_URL}/${PATH[kind](id)}`;
  const target = new File(new Directory(Paths.cache), fileName(name, `${kind}-${id}`));
  let file: File;
  try {
    try {
      file = await download(url, target);
    } catch (e) {
      if (!/\b401\b/.test(String((e as Error)?.message))) throw e;
      await store.dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true })).unwrap();
      file = await download(url, target);
    }
  } catch (e) {
    const msg = String((e as Error)?.message ?? "");
    const detail = /\b404\b/.test(msg)
      ? `This ${LABEL[kind]} is not available as a PDF.`
      : /\b40[13]\b/.test(msg)
        ? "Please sign in again and retry."
        : "Check your connection and try again.";
    errorMsg("Could not download the PDF", detail);
    return;
  }

  try {
    if (!(await Sharing.isAvailableAsync())) {
      errorMsg("Could not open the PDF", "Sharing is not available on this device.");
      return;
    }
    await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: fileName(name, kind) });
  } catch {
    errorMsg("Could not open the PDF", "Try again in a moment.");
  }
}

/** Button state for `downloadPdf`: `run()` ignores taps while a download is running. */
export function useDownloadPdf(kind: PdfKind, id: string, name: string) {
  const [downloading, setDownloading] = useState(false);
  const run = useCallback(async () => {
    if (downloading || !id) return;
    setDownloading(true);
    try {
      await downloadPdf(kind, id, name);
    } finally {
      setDownloading(false);
    }
  }, [downloading, kind, id, name]);
  return { run, downloading };
}
