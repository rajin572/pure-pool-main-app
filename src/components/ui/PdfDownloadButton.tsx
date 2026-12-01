import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { useDownloadPdf, type PdfKind } from "@/lib/downloadPdf";
import tw, { colors } from "@/lib/tailwind";

interface Props {
  kind: PdfKind;
  /** backend `_id` of the invoice / quote / contract */
  id: string;
  /** document number, used as the file name */
  name?: string;
  /** button text (default "Download PDF") */
  label?: string;
}

/** Outlined "Download PDF" action (same shape as the Decline button of Quote details). */
export default function PdfDownloadButton({ kind, id, name = "", label = "Download PDF" }: Props) {
  const { run, downloading } = useDownloadPdf(kind, id, name);
  return (
    <Pressable
      disabled={downloading}
      onPress={run}
      style={({ pressed }) => [
        tw`mt-4 h-12 rounded-[10px] border border-primary bg-white items-center justify-center`,
        { opacity: pressed || downloading ? 0.6 : 1 },
      ]}
    >
      <View style={tw`flex-row items-center`}>
        <FlutterIcon name="file_download_outlined" size={20} color={colors.primary} style={tw`mr-2`} />
        <AppText weight="bold" cls="text-sm text-primary">
          {downloading ? "Preparing PDF..." : label}
        </AppText>
      </View>
    </Pressable>
  );
}
