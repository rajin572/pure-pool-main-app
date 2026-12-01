import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment, ReactNode, useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetPoolWaterQuery } from "@/api/poolApi";
import { useGetVisitReportQuery } from "@/api/visitReportApi";
import type { VisitReport } from "@/api/visitReportTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import PdfDownloadButton from "@/components/ui/PdfDownloadButton";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { toChemistryReading } from "@/features/pools/poolView";
import { go } from "@/features/profile/nav";
import { assetUrl } from "@/lib/asset";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import BeforeAfter from "./BeforeAfter";
import type { ChemistryReading } from "./chemistryReading";
import RangeBar from "./RangeBar";
import { evaluateReport, timeText } from "./reportView";

const GREEN = "#22C55E";

const fmt = (v: number) => (v === Math.round(v) ? String(Math.trunc(v)) : String(v));

function SectionTitle({ text }: { text: string }) {
  return (
    <AppText weight="bold" cls="text-base text-primary">
      {text}
    </AppText>
  );
}

const Gap = ({ h }: { h: number }) => <View style={{ height: h }} />;

function Card({ children, radius = 14 }: { children: ReactNode; radius?: number }) {
  return <View style={[tw`bg-white border border-line`, { borderRadius: radius }]}>{children}</View>;
}

const InsetDivider = () => <View style={tw`h-px mx-3 bg-line`} />;

type Params = {
  id?: string;
  poolId?: string;
  poolName?: string;
  technicianName?: string;
  technicianTitle?: string;
  date?: string;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

const photoUrls = (photos?: { url: string }[]) =>
  (photos ?? []).map((p) => assetUrl(p.url)).filter((u): u is string => !!u);

/** Port of feature/history/history_details_screen.dart (GET /visit-reports/:id) */
export default function HistoryDetailsScreen() {
  const params = useLocalSearchParams<Params>();
  const id = str(params.id);
  const { data, isLoading, isFetching, error, refetch } = useGetVisitReportQuery(id, { skip: !id });
  const report = data?.data;

  if (!report) {
    return (
      <SafeAreaView style={tw`flex-1 bg-screen`}>
        <View style={tw`pt-3 px-4`}>
          <ScreenHeader title="Visit report" />
        </View>
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty emptyText="Visit report not found" />
      </SafeAreaView>
    );
  }
  return <ReportDetails report={report} params={params} refreshing={isFetching && !isLoading} onRefresh={refetch} />;
}

function ReportDetails({
  report,
  params,
  refreshing,
  onRefresh,
}: {
  report: VisitReport;
  params: Params;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const insets = useSafeAreaInsets();
  const poolId = str(params.poolId) || report.poolId;
  const water = useGetPoolWaterQuery(poolId, { skip: !poolId });
  const readings = useMemo(
    () =>
      evaluateReport(report.waterReadings ?? [], water.data?.data.ranges)
        .map(toChemistryReading)
        .filter((r): r is ChemistryReading => r !== null),
    [report.waterReadings, water.data],
  );

  const before = photoUrls(report.beforePhotos);
  const after = photoUrls(report.afterPhotos);
  const done = (report.checklist ?? []).filter((c) => c.done && c.task);
  const chemicals = report.chemicals ?? [];
  const notes = report.customerNotes?.trim();
  const recommendation = report.recommendation?.trim();
  const technicianName = report.technician?.name || str(params.technicianName);
  const avatar = assetUrl(report.technician?.avatarUrl);
  const arrival = timeText(report.arrivedAt);
  const departure = timeText(report.departedAt);
  const minutes = report.durationMinutes && report.durationMinutes > 0 ? `${report.durationMinutes} min` : "";
  const technicianLine =
    arrival || departure
      ? [
          [arrival && `Arrival ${arrival}`, departure && `Departure ${departure}`].filter(Boolean).join(" · "),
          minutes && `(${minutes})`,
        ]
          .filter(Boolean)
          .join(" ")
      : [str(params.technicianTitle), minutes].filter(Boolean).join(" · ");
  const poolName = str(params.poolName);
  const date = formatDayMonthYear(str(params.date) || report.approvedAt);
  const hasReadings = (report.waterReadings ?? []).length > 0;

  return (
    <View style={tw`flex-1 bg-screen`}>
      {/* White status bar icons over the photo */}
      <StatusBar style="light" />
      <ScrollView
        style={tw`flex-1`}
        contentContainerStyle={{ paddingBottom: 16 + insets.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <BeforeAfter before={before} after={after} />
        <View style={tw`px-4 pt-3 pb-4`}>
          {/* Pool name and date come from the list row; the technician, arrival and departure from the report */}
          <View>
            {poolName ? (
              <AppText weight="semibold" cls="text-[13px] text-primary">
                {poolName}
              </AppText>
            ) : null}
            {date ? (
              <AppText weight="bold" cls="text-2xl text-ink mt-[2px]">
                {date}
              </AppText>
            ) : null}
            {technicianName ? (
              <View style={tw`mt-[10px] flex-row items-center`}>
                {/* Flutter CircleAvatar(radius 20) */}
                <View style={tw`w-10 h-10 rounded-full bg-[#E5E7EB] items-center justify-center overflow-hidden`}>
                  {avatar ? (
                    <Image source={{ uri: avatar }} style={tw`w-full h-full`} contentFit="cover" />
                  ) : (
                    <FlutterIcon name="person-outline" size={20} color={colors.muted} />
                  )}
                </View>
                <View style={tw`flex-1 ml-[10px]`}>
                  <AppText weight="bold" cls="text-base text-ink">
                    {technicianName}
                  </AppText>
                  {technicianLine ? (
                    <AppText weight="semibold" cls="text-xs text-muted">
                      {technicianLine}
                    </AppText>
                  ) : null}
                </View>
              </View>
            ) : null}
          </View>
          <Gap h={16} />

          {hasReadings ? (
            <>
              <SectionTitle text="Water Chemistry Details" />
              <Gap h={6} />
              <QueryState
                isLoading={water.isLoading}
                error={water.error}
                onRetry={water.refetch}
                isEmpty={readings.length === 0}
                emptyText="No readings to show"
                cls="py-4"
              >
                <Card>
                  {readings.map((r, i) => (
                    <Fragment key={r.label}>
                      <Reading r={r} />
                      {i !== readings.length - 1 ? <InsetDivider /> : null}
                    </Fragment>
                  ))}
                </Card>
              </QueryState>
              <Gap h={16} />
            </>
          ) : null}

          {done.length > 0 ? (
            <>
              <SectionTitle text="Work Performed" />
              <Gap h={6} />
              <Card>
                {done.map((c, i) => (
                  <Fragment key={i}>
                    <View style={tw`px-3 py-3 flex-row items-center`}>
                      <View style={tw`w-7 h-7 rounded-full bg-[#D9F5E5] items-center justify-center`}>
                        <FlutterIcon name="check" size={15} color={GREEN} />
                      </View>
                      <AppText weight="bold" cls="flex-1 ml-[10px] text-sm text-body">
                        {c.task}
                      </AppText>
                    </View>
                    {i !== done.length - 1 ? <InsetDivider /> : null}
                  </Fragment>
                ))}
              </Card>
              <Gap h={16} />
            </>
          ) : null}

          {chemicals.length > 0 ? (
            <>
              <SectionTitle text="Chemicals Added" />
              <Gap h={6} />
              <Card>
                {chemicals.map((c, i) => (
                  <Fragment key={i}>
                    <View style={tw`px-3 py-3 flex-row items-center`}>
                      <View style={tw`flex-1`}>
                        <AppText weight="bold" cls="text-sm text-ink">
                          {c.name}
                        </AppText>
                        {c.description ? (
                          <AppText weight="medium" cls="mt-[2px] text-sm text-[#5E6062]">
                            {c.description}
                          </AppText>
                        ) : null}
                      </View>
                      <AppText weight="bold" cls="ml-2 text-sm text-ink">
                        {[fmt(c.quantity), c.unit].filter(Boolean).join(" ")}
                      </AppText>
                    </View>
                    {i !== chemicals.length - 1 ? <InsetDivider /> : null}
                  </Fragment>
                ))}
              </Card>
              <Gap h={16} />
            </>
          ) : null}

          {notes ? (
            <>
              <SectionTitle text="Technician Obversions" />
              <Gap h={6} />
              <View style={tw`w-full p-3 bg-white border border-line rounded-[10px]`}>
                <AppText weight="semibold" cls="text-sm text-body leading-[19.6px]">
                  {notes}
                </AppText>
              </View>
              <Gap h={16} />
            </>
          ) : null}

          {recommendation ? (
            <>
              <SectionTitle text="Recommend Actions" />
              <Gap h={6} />
            </>
          ) : null}
          {/* The recommendation text (when there is one) sits above the link that opens the service request form for this pool */}
          {recommendation || poolId ? (
            <View style={tw`w-full p-3 bg-white border border-line rounded-[10px]`}>
              {recommendation ? (
                <AppText weight="semibold" cls="text-sm text-body leading-[19.6px]">
                  {recommendation}
                </AppText>
              ) : null}
              {poolId ? (
                <Pressable
                  onPress={() => go("/(main)/service-request-form", { poolId })}
                  style={tw`flex-row items-center self-start ${recommendation ? "mt-3" : ""}`}
                >
                  <AppText weight="bold" cls="text-sm text-primary">
                    Request this service
                  </AppText>
                  <FlutterIcon name="arrow-forward" size={18} color="#1668D6" style={tw`ml-2`} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <PdfDownloadButton kind="report" id={report.id} name={`visit-report-${date || report.id}`} label="Download report" />
        </View>
      </ScrollView>
    </View>
  );
}

function Reading({ r }: { r: ChemistryReading }) {
  return (
    <View style={tw`p-3`}>
      <View style={tw`flex-row items-center justify-between`}>
        <AppText weight="bold" cls="text-[13px] text-body">
          {r.label}
        </AppText>
        <StatusBadge r={r} />
      </View>
      <View style={tw`flex-row items-baseline mt-[2px]`}>
        <AppText weight="bold" cls="text-[26px] text-ink">
          {r.displayValue}
        </AppText>
        {r.unit ? (
          <AppText weight="semibold" cls="ml-1 text-base text-body">
            {r.unit}
          </AppText>
        ) : null}
      </View>
      <Gap h={10} />
      <RangeBar reading={r} />
      <Gap h={6} />
      <View style={tw`flex-row`}>
        <View style={tw`flex-1 items-start`}>
          <AppText weight="medium" cls="text-xs text-muted">
            {fmt(r.min)}
          </AppText>
        </View>
        <View style={[tw`items-center`, { flex: 2 }]}>
          <AppText weight="semibold" cls="text-xs text-body">
            {r.rangeLabel}
          </AppText>
        </View>
        <View style={tw`flex-1 items-end`}>
          <AppText weight="medium" cls="text-xs text-muted">
            {fmt(r.max)}
          </AppText>
        </View>
      </View>
    </View>
  );
}

function StatusBadge({ r }: { r: ChemistryReading }) {
  switch (r.status) {
    case "optimal":
      return (
        <View style={tw`flex-row items-center`}>
          <FlutterIcon name="check" size={16} color={GREEN} />
          <AppText weight="bold" cls="ml-1 text-[13px] text-success">
            {r.statusText}
          </AppText>
        </View>
      );
    case "high":
      return (
        <View style={tw`flex-row items-center`}>
          <FlutterIcon name="arrow-upward" size={16} color="#3B1F1F" />
          <AppText weight="bold" cls="ml-1 text-[13px] text-[#3B1F1F]">
            {r.statusText}
          </AppText>
        </View>
      );
    case "low":
      return (
        <AppText weight="bold" cls="text-[13px] text-warning">
          {r.statusText}
        </AppText>
      );
  }
}
