import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { Fragment } from "react";
import { RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetWarrantyClaimQuery } from "@/api/warrantyApi";
import type { WarrantyClaim, WarrantyClaimEvent } from "@/api/warrantyTypes";
import { AppText } from "@/components/ui/AppText";
import { Previewable } from "@/components/ui/ImageViewer";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { assetUrl } from "@/lib/asset";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { claimPoolName, ClaimStatusBadge, dateTime, statusText, WarrantyChip } from "./warrantyView";

const cardCls = "bg-white rounded-[14px] border border-line";

/** New screen (`GET /warranty-claims/:id`), laid out like Request details; opened from My claims and from the notification. */
export default function WarrantyClaimDetailsScreen() {
  const params = useLocalSearchParams<{ claimId?: string }>();
  const claimId = typeof params.claimId === "string" ? params.claimId : "";
  const { data, isLoading, isFetching, error, refetch } = useGetWarrantyClaimQuery(claimId, { skip: !claimId });
  const claim = data?.data;

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title={claim?.number || "Warranty claim"} />
      </View>
      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={!claim} emptyText="Claim not found">
        {claim ? (
          <ScrollView
            style={tw`flex-1`}
            contentContainerStyle={tw`p-4 pb-8`}
            refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />}
          >
            <Summary claim={claim} />
            <MachineDetails claim={claim} />

            <SectionTitle>What is wrong</SectionTitle>
            <View style={tw`p-3 ${cardCls}`}>
              <AppText weight="medium" cls="text-[13px] text-ink">
                {claim.description}
              </AppText>
            </View>

            {claim.photos && claim.photos.length > 0 ? (
              <>
                <SectionTitle>Photos</SectionTitle>
                <Photos photos={claim.photos} />
              </>
            ) : null}

            {claim.resolution ? (
              <>
                <SectionTitle>Resolution</SectionTitle>
                <View style={tw`p-3 ${cardCls}`}>
                  <AppText weight="medium" cls="text-[13px] text-ink">
                    {claim.resolution}
                  </AppText>
                  {claim.resolvedAt ? (
                    <AppText weight="medium" cls="text-xs text-placeholder mt-1.5">
                      {`Resolved ${formatDayMonthYear(claim.resolvedAt)}`}
                    </AppText>
                  ) : null}
                </View>
              </>
            ) : null}

            {claim.events && claim.events.length > 0 ? (
              <>
                <SectionTitle>History</SectionTitle>
                <View style={tw`${cardCls}`}>
                  {claim.events.map((e, i) => (
                    <Fragment key={`${e.at}-${i}`}>
                      {i > 0 ? <View style={tw`h-px bg-line`} /> : null}
                      <EventRow event={e} />
                    </Fragment>
                  ))}
                </View>
              </>
            ) : null}
          </ScrollView>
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

function Summary({ claim }: { claim: WarrantyClaim }) {
  const pool = claimPoolName(claim);
  return (
    <View style={tw`w-full py-4 px-3 items-center ${cardCls}`}>
      <AppText weight="bold" cls="text-[17px] text-primary text-center">
        {claim.machine}
      </AppText>
      {pool ? (
        <AppText weight="semibold" cls="text-[13px] text-ink mt-1 text-center">
          {pool}
        </AppText>
      ) : null}
      <View style={tw`mt-3`}>
        <ClaimStatusBadge status={claim.status} />
      </View>
      <View style={tw`mt-2`}>
        <WarrantyChip within={claim.withinWarranty} endsAt={claim.warrantyEndsAt} />
      </View>
      <AppText weight="medium" cls="text-xs text-placeholder mt-3 text-center">
        {`Sent ${formatDayMonthYear(claim.createdAt)}`}
      </AppText>
    </View>
  );
}

function MachineDetails({ claim }: { claim: WarrantyClaim }) {
  const rows: [string, string][] = [
    ...(claim.model ? ([["Model", claim.model]] as [string, string][]) : []),
    ...(claim.serialNumber ? ([["Serial number", claim.serialNumber]] as [string, string][]) : []),
    ...(claim.installedAt ? ([["Installed", formatDayMonthYear(claim.installedAt)]] as [string, string][]) : []),
    ...(claim.warrantyEndsAt ? ([["Warranty ends", formatDayMonthYear(claim.warrantyEndsAt)]] as [string, string][]) : []),
  ];
  if (rows.length === 0) return null;
  return (
    <>
      <SectionTitle>Machine</SectionTitle>
      <View style={tw`${cardCls}`}>
        {rows.map(([label, value], i) => (
          <Fragment key={label}>
            {i > 0 ? <View style={tw`h-px bg-line`} /> : null}
            <View style={tw`px-3 py-3 flex-row items-start`}>
              <AppText weight="medium" cls="text-[13px] text-muted">
                {label}
              </AppText>
              <View style={tw`w-3`} />
              <AppText weight="bold" cls="flex-1 text-[13px] text-ink text-right">
                {value}
              </AppText>
            </View>
          </Fragment>
        ))}
      </View>
    </>
  );
}

const eventTitle = (e: WarrantyClaimEvent) =>
  e.type === "OPENED" ? "Claim received" : e.type === "NOTE" ? "Note from the office" : e.status ? statusText(e.status) : "Update";

function EventRow({ event: e }: { event: WarrantyClaimEvent }) {
  const by = e.by?.role === "CUSTOMER" ? "You" : e.by?.name;
  return (
    <View style={tw`px-3 py-3`}>
      <View style={tw`flex-row items-center justify-between`}>
        <AppText weight="bold" cls="flex-1 text-[13px] text-ink">
          {eventTitle(e)}
        </AppText>
        <AppText weight="medium" cls="ml-2 text-xs text-placeholder">
          {dateTime(e.at)}
        </AppText>
      </View>
      {by ? (
        <AppText weight="medium" cls="text-xs text-muted mt-0.5">
          {by}
        </AppText>
      ) : null}
      {e.note ? (
        <AppText weight="medium" cls="text-[13px] text-body mt-1">
          {e.note}
        </AppText>
      ) : null}
    </View>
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
