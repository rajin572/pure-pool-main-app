import { FlatList, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import tw, { colors } from "@/lib/tailwind";
import { FileItem } from "../types";
import SubScreen from "./SubScreen";
import FlutterIcon from "@/components/ui/FlutterIcon";

interface Props {
  title: string;
  items: FileItem[];
  onDownload: (item: FileItem) => void;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/** Port of widgets/file_list_scaffold.dart */
export default function FileListScaffold({ title, items, onDownload, isLoading, error, onRetry }: Props) {
  return (
    <SubScreen title={title}>
      <QueryState isLoading={isLoading} error={error} onRetry={onRetry}>
        {items.length === 0 ? (
          <View style={tw`flex-1 items-center justify-center`}>
            <AppText cls="text-sm text-nav-muted">Nothing here yet</AppText>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(_, i) => String(i)}
            contentContainerStyle={tw`px-4 pt-4 pb-6`}
            ItemSeparatorComponent={() => <View style={tw`h-2`} />}
            renderItem={({ item }) => (
              <View style={tw`p-[10px] bg-white rounded-xl border border-line flex-row items-center`}>
                <View style={tw`w-8 h-8 rounded-lg bg-primary-soft items-center justify-center`}>
                  <FlutterIcon name="description_outlined" size={18} color={colors.primary} />
                </View>
                <View style={tw`flex-1 ml-[10px]`}>
                  <AppText weight="bold" cls="text-[13px] text-ink" numberOfLines={1}>
                    {item.title}
                  </AppText>
                  <AppText weight="medium" cls="text-[11px] text-muted mt-0.5">
                    {[item.date, item.kind, item.size].filter(Boolean).join(" · ")}
                  </AppText>
                </View>
                <Pressable onPress={() => onDownload(item)} style={tw`min-w-8 min-h-8 items-center justify-center`}>
                  {/* Flutter Icons.file_download_outlined (arrow over a bar) */}
                  <FlutterIcon name="file_download_outlined" size={20} color={colors.primary} />
                </Pressable>
              </View>
            )}
          />
        )}
      </QueryState>
    </SubScreen>
  );
}
