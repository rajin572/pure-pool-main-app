import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCancelServiceRequestMutation, useGetServiceRequestQuery } from "@/api/serviceRequestApi";
import type { ServiceRequestDetail } from "@/api/serviceRequestTypes";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import DialogShell from "@/features/profile/components/DialogShell";
import { assetUrl } from "@/lib/asset";
import { getErrorMessage } from "@/lib/errors";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import { RequestStatusBadge, requestPoolName, requestTitle, URGENCY_LABEL } from "./requestView";
import { Previewable } from "@/components/ui/ImageViewer";

/** "15 Nov 2026, 14:30" (device time zone) */
const dateTime = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${formatDayMonthYear(d)}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** New screen (GET /service-requests/:id + cancel), laid out like Quote details; opened from My requests. */
export default function RequestDetailsScreen() {
  const params = useLocalSearchParams<{ requestId?: string }>();
  const requestId = typeof params.requestId === "string" ? params.requestId : "";
  const { data, isLoading, isFetching, error, refetch } = useGetServiceRequestQuery(requestId, { skip: !requestId });
  const request = data?.data;

  const [cancel, { isLoading: cancelling }] = useCancelServiceRequestMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);

  // the backend lets the customer cancel while the request is New or Assigned (and the technician has not left yet)
  const canCancel = request?.status === "NEW" || request?.status === "ASSIGNED";

  const onCancel = async () => {
    if (cancelling) return;
    try {
      await cancel({ id: requestId }).unwrap();
      setConfirmOpen(false);
      successMsg("Request cancelled");
    } catch (e) {
      setConfirmOpen(false);
      errorMsg("Could not cancel the request", getErrorMessage(e));
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title={request?.number || "Request"} />
      </View>

      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={!request}>
        {request ? (
          <>
            <ScrollView
              style={tw`flex-1`}
              contentContainerStyle={tw`p-4`}
              refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />}
            >
              <SummaryCard request={request} />

              {request.status === "CANCELLED" && request.cancelReason ? (
                <View style={tw`mt-3 p-3 bg-white rounded-[14px] border border-line`}>
                  <AppText weight="medium" cls="text-[13px] text-body">
                    {`Cancelled. Reason: ${request.cancelReason}`}
                  </AppText>
                </View>
              ) : null}

              <SectionTitle>Description</SectionTitle>
              <View style={tw`p-3 bg-white rounded-[14px] border border-line`}>
                <AppText weight="medium" cls="text-[13px] text-ink">
                  {request.description}
                </AppText>
              </View>

              {request.attachments && request.attachments.length > 0 ? (
                <>
                  <SectionTitle>Photos</SectionTitle>
                  <Photos photos={request.attachments} />
                </>
              ) : null}

              <Visit request={request} />
            </ScrollView>

            {canCancel ? (
              <View style={tw`px-4 pt-2 pb-4`}>
                <Pressable
                  disabled={cancelling}
                  onPress={() => setConfirmOpen(true)}
                  style={tw`h-12 rounded-[10px] border border-danger bg-white items-center justify-center`}
                >
                  <AppText weight="bold" cls="text-sm text-danger">
                    Cancel request
                  </AppText>
                </Pressable>
              </View>
            ) : null}

            <DialogShell visible={confirmOpen} onDismiss={() => !cancelling && setConfirmOpen(false)}>
              <View style={tw`pt-6 px-5 pb-5`}>
                <AppText weight="bold" cls="text-xl text-ink">
                  Cancel this request?
                </AppText>
                <AppText weight="medium" cls="text-sm text-muted mt-2">
                  {request.status === "ASSIGNED"
                    ? "The scheduled visit will be cancelled too. This cannot be undone."
                    : "The office will no longer work on it. This cannot be undone."}
                </AppText>
                <View style={tw`flex-row mt-5`}>
                  <Pressable
                    disabled={cancelling}
                    onPress={() => setConfirmOpen(false)}
                    style={tw`flex-1 h-[46px] rounded-xl border border-line items-center justify-center`}
                  >
                    <AppText weight="bold" cls="text-sm text-ink">
                      Keep request
                    </AppText>
                  </Pressable>
                  <View style={tw`w-3`} />
                  <Pressable
                    disabled={cancelling}
                    onPress={onCancel}
                    style={[tw`flex-1 h-[46px] rounded-xl items-center justify-center`, { backgroundColor: colors.danger }]}
                  >
                    {cancelling ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <AppText weight="bold" cls="text-sm text-white">
                        Cancel request
                      </AppText>
                    )}
                  </Pressable>
                </View>
              </View>
            </DialogShell>
          </>
        ) : null}
      </QueryState>
    </SafeAreaView>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <View style={tw`pt-4 pb-1`}>
      <AppText weight="bold" cls="text-base text-primary">
        {children}
      </AppText>
    </View>
  );
}

/** Same card as the Quote details total: kind, pool, status, urgency, sent date. */
function SummaryCard({ request }: { request: ServiceRequestDetail }) {
  const pool = requestPoolName(request);
  const property = request.poolId?.propertyId;
  const address = [property?.address, property?.city].filter(Boolean).join(", ");
  return (
    <View style={tw`w-full py-4 px-3 items-center bg-white rounded-[14px] border border-line`}>
      <AppText weight="bold" cls="text-[17px] text-primary text-center">
        {requestTitle(request)}
      </AppText>
      {pool ? (
        <AppText weight="semibold" cls="text-[13px] text-ink mt-1 text-center">
          {pool}
        </AppText>
      ) : null}
      {address ? (
        <AppText weight="medium" cls="text-xs text-muted mt-0.5 text-center">
          {address}
        </AppText>
      ) : null}
      <View style={tw`mt-3`}>
        <RequestStatusBadge status={request.customerStatus} />
      </View>
      <AppText weight="medium" cls="text-xs text-placeholder mt-3 text-center">
        {`${URGENCY_LABEL[request.urgency] ?? request.urgency} urgency · Sent ${formatDayMonthYear(request.createdAt)}`}
      </AppText>
    </View>
  );
}

/** Technician and appointment once the office has assigned the request; what was done once it is completed. */
function Visit({ request }: { request: ServiceRequestDetail }) {
  const summary = request.visitSummary;
  const technician = request.technicianId?.name;
  const scheduledAt = summary?.scheduledAt ?? request.visitId?.scheduledAt;
  const rows: { label: string; value: string }[] = [
    ...(technician ? [{ label: "Technician", value: technician }] : []),
    ...(scheduledAt ? [{ label: "Scheduled for", value: dateTime(scheduledAt) }] : []),
    ...(summary?.arrivedAt ? [{ label: "Arrived", value: dateTime(summary.arrivedAt) }] : []),
    ...(summary?.leftAt ? [{ label: "Left", value: dateTime(summary.leftAt) }] : []),
  ];
  if (rows.length === 0 && !summary?.whatWasDone) return null;
  return (
    <>
      <SectionTitle>Visit</SectionTitle>
      <View style={tw`p-3 bg-white rounded-[14px] border border-line gap-2`}>
        {rows.map((r) => (
          <View key={r.label} style={tw`flex-row items-center justify-between`}>
            <AppText weight="medium" cls="text-[13px] text-muted">
              {r.label}
            </AppText>
            <AppText weight="semibold" cls="ml-2 text-[13px] text-ink">
              {r.value}
            </AppText>
          </View>
        ))}
        {summary?.whatWasDone ? (
          <View>
            <AppText weight="semibold" cls="text-xs text-muted">
              What was done
            </AppText>
            <AppText weight="medium" cls="text-[13px] text-ink mt-0.5">
              {summary.whatWasDone}
            </AppText>
          </View>
        ) : null}
      </View>
    </>
  );
}

/** Photos tiles in the 4-column layout of the service request form. */
function Photos({ photos }: { photos: string[] }) {
  const { width } = useWindowDimensions();
  const cell = (width - 32 - 3 * 10) / 4;
  return (
    <View style={tw`flex-row flex-wrap gap-2.5`}>
      {photos.map((p, i) => (
        <Previewable key={`${p}-${i}`} uri={assetUrl(p)} gallery={photos.map((x) => assetUrl(x))} style={{ width: cell, height: cell }}>
          <Image source={{ uri: assetUrl(p) }} style={tw`w-full h-full rounded-[10px]`} contentFit="cover" />
        </Previewable>
      ))}
    </View>
  );
}
