import { Linking } from "react-native";
import { useGetDocumentsQuery } from "@/api/poolApi";
import { assetUrl } from "@/lib/asset";
import { formatDayMonthYear } from "@/lib/format";
import { errorMsg } from "@/lib/toast";
import FileListScaffold from "../components/FileListScaffold";
import LegalScaffold from "../components/LegalScaffold";
import { LEGAL_SECTIONS } from "../data";
import type { FileItem } from "../types";

/** "WARRANTY" -> "Warranty" */
const kindLabel = (kind: string) => kind.charAt(0) + kind.slice(1).toLowerCase();

/** screen/documents_screen.dart + controller: GET /documents; the download action opens the file URL. */
export function DocumentsScreen() {
  const { data, isLoading, error, refetch } = useGetDocumentsQuery();
  const items: FileItem[] = (data?.data ?? []).map((d) => ({
    title: d.title,
    date: formatDayMonthYear(d.createdAt),
    kind: kindLabel(d.kind),
    url: d.url,
  }));
  const open = async (item: FileItem) => {
    const url = assetUrl(item.url);
    try {
      if (!url) throw new Error("No file");
      await Linking.openURL(url);
    } catch {
      errorMsg("Could not open this document.");
    }
  };
  return (
    <FileListScaffold
      title="Document"
      items={items}
      onDownload={open}
      isLoading={isLoading}
      error={error}
      onRetry={refetch}
    />
  );
}

/** screen/terms_screen.dart */
export const TermsScreen = () => <LegalScaffold title="Terms of Service" sections={LEGAL_SECTIONS} />;

/** screen/privacy_screen.dart */
export const PrivacyScreen = () => <LegalScaffold title="Privacy Policy" sections={LEGAL_SECTIONS} />;
