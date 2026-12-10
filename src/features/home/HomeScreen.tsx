import { Image } from "expo-image";
import { type Href, router, useFocusEffect } from "expo-router";
import { ComponentProps, Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import tw, { colors } from "@/lib/tailwind";
import NewServiceRequestSheet from "@/features/service-request/NewServiceRequestSheet";
import { useGetMeQuery } from "@/api/authApi";
import { baseApi } from "@/api/baseApi";
import { useGetOnboardingQuery } from "@/api/onboardingApi";
import { resumeRegistration } from "@/features/pool-registration/store";
import { store } from "@/store/store";
import { successMsg } from "@/lib/toast";
import { useGetUnreadCountQuery } from "@/api/notificationApi";
import { useGetPoolQuery, useGetPoolsQuery } from "@/api/poolApi";
import QueryState from "@/components/ui/QueryState";
import { money, useOutstanding } from "@/features/payments/invoiceView";
import { CARD_PAYMENTS_ENABLED } from "@/features/payments/usePayInvoice";
import { assetUrl } from "@/lib/asset";
import { MONTHS, MONTHS_LONG, WEEKDAYS, formatDayMonthYear } from "@/lib/format";
import { go } from "@/features/profile/nav";
import { poolAddress, poolPhoto, readingOf, valueText, visitTimeRange } from "@/features/pools/poolView";
import { useGetVisitReportsQuery } from "@/api/visitReportApi";
import type { VisitReportRow } from "@/api/visitReportTypes";
import { dateParts, openReport, reportDate, useRowSubtitle } from "@/features/history/reportView";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { usePullRefresh } from "@/lib/pullRefresh";

/**
 * The pool the Home cards show: the first pool of `GET /pools` (newest first), plus its details
 * (`GET /pools/:id`: latest water, next visit). The design has no pool switcher on Home.
 */
function useHomePool() {
  const pools = useGetPoolsQuery();
  const pool = pools.data?.data[0];
  const details = useGetPoolQuery(pool?._id ?? "", { skip: !pool });
  return { pools, pool, details };
}

/** "Tuesday, 17 May" from the phone's date */
const todayText = () => {
  const d = new Date();
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;
};

/** Port of feature/homepage/home_screen.dart */
export default function HomeScreen() {
  const refreshControl = usePullRefresh();
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <View style={tw`flex-1 bg-screen`}>
      <ScrollView refreshControl={refreshControl} showsVerticalScrollIndicator={false}>
        <Header />
        <View
          style={[
            tw`bg-screen pt-0 px-4 pb-[120px] rounded-t-[28px]`,
            { transform: [{ translateY: -40 }] },
          ]}
        >
          <View style={tw`h-[18px]`} />
          <AccountStatusBanner />
          <MyPoolCard />
          <View style={tw`h-3`} />
          <MaintenanceSection />
          <View style={tw`h-3`} />
          <BalanceSection />
          <View style={tw`h-3`} />
          <RecentActivitySection />
          <View style={tw`h-3`} />
          <QuickActionsSection onRequestService={() => setSheetOpen(true)} />
        </View>
      </ScrollView>
      <NewServiceRequestSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <AppText weight="bold" cls="text-base text-primary">
      {children}
    </AppText>
  );
}

const cardCls = "bg-white rounded-[14px] border border-line";

// ─── Header ───────────────────────────────────────────────────
function Header() {
  const insets = useSafeAreaInsets();
  const { data: me } = useGetMeQuery();
  const { data: unread } = useGetUnreadCountQuery();
  const user = me?.data;
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "";
  return (
    <View style={[tw`w-full px-4 pb-[54px] flex-row items-center`, { paddingTop: insets.top + 16 }]}>
      <Image
        source={ImagesLink.homeBack}
        style={tw`absolute left-0 right-0 top-0 bottom-0`}
        contentFit="cover"
        contentPosition="top"
      />
      {user?.avatarUrl ? (
        <Image source={{ uri: assetUrl(user.avatarUrl) }} style={tw`w-12 h-12 rounded-full`} contentFit="cover" />
      ) : (
        <View style={tw`w-12 h-12 rounded-full bg-white/30 items-center justify-center`}>
          <FlutterIcon name="person-outline" size={24} color="#FFFFFF" />
        </View>
      )}
      <View style={tw`w-1.5`} />
      <View style={tw`flex-1`}>
        <AppText cls="text-xs text-white">{todayText()}</AppText>
        <AppText weight="bold" cls="text-xl text-white">
          {firstName ? `Morning, ${firstName}` : "Morning"}
        </AppText>
      </View>
      <View style={tw`w-10 h-10`}>
        <Pressable
          onPress={() => router.push("/(main)/notifications" as Href)}
          style={tw`w-10 h-10 rounded-full bg-white items-center justify-center`}
        >
          <SvgIcon source={ImagesLink.notification} size={24} />
        </Pressable>
        {(unread?.data.unread ?? 0) > 0 ? (
          <View style={tw`absolute top-px right-0.5 w-2 h-2 rounded-full bg-[#F44336]`} />
        ) : null}
      </View>
    </View>
  );
}

// ─── Account status ───────────────────────────────────────────
/**
 * Tells a new customer where the account stands (GET /auth/me `accountStatus`, GET /onboarding `nextStep`):
 *   pool details not finished -> "Finish your pool setup" with a button back into the wizard;
 *   submitted, waiting for the office -> "Account under review".
 * Nothing is shown once the account is approved. The status is re-read every time Home gets focus, and the
 * moment it turns APPROVED the cached screens (they hold the "being reviewed" 403) are reloaded.
 */
function AccountStatusBanner() {
  const { data: me, refetch: refetchMe } = useGetMeQuery();
  const status = me?.data.accountStatus;
  const pending = status === "PENDING_REVIEW";
  const onboarding = useGetOnboardingQuery(undefined, { skip: !pending, refetchOnMountOrArgChange: true });

  useFocusEffect(
    useCallback(() => {
      refetchMe().catch(() => {});
    }, [refetchMe]),
  );

  const previous = useRef(status);
  useEffect(() => {
    if (previous.current === "PENDING_REVIEW" && status === "APPROVED") {
      successMsg("Account approved", "Your account is active now.");
      store.dispatch(baseApi.util.resetApiState());
    }
    previous.current = status;
  }, [status]);

  if (!pending) return null;
  const onboardingStatus = onboarding.data?.data;
  const step = onboardingStatus?.nextStep;
  const unfinished = step === "POOL_DETAILS" || step === "SUBMIT_FOR_REVIEW";
  return (
    <View style={tw`mb-3 rounded-[14px] border border-[#F5D9A8] bg-[#FFF8EC] p-3`}>
      <AppText weight="bold" cls="text-sm text-ink">
        {unfinished ? "Finish your pool setup" : "Your account is under review"}
      </AppText>
      <View style={tw`h-1`} />
      <AppText weight="medium" cls="text-xs text-muted">
        {unfinished
          ? "Add your pool details so our team can review and approve your account."
          : "Our team is reviewing your account. We'll email you as soon as it's active, usually within one business day."}
      </AppText>
      {unfinished && onboardingStatus ? (
        <Pressable
          onPress={() => router.push(resumeRegistration(onboardingStatus) as Href)}
          style={tw`mt-3 self-start`}
        >
          <GradientView cls="h-9 px-4 rounded-[10px] items-center justify-center">
            <AppText weight="bold" cls="text-[13px] text-white">
              Continue setup
            </AppText>
          </GradientView>
        </Pressable>
      ) : null}
    </View>
  );
}

// ─── My Pool + Water Condition ─────────────────────────────────
function MyPoolCard() {
  const [imageFailed, setImageFailed] = useState(false);
  const { pools, pool, details } = useHomePool();
  const photo = assetUrl(poolPhoto(pool?.photos));
  const readings = details.data?.data.latestWater?.readings;
  const stat = (key: "ph" | "chlorine" | "alkalinity" | "temperature") => {
    const r = readingOf(readings, key);
    return r && Number.isFinite(r.value) ? r.value : undefined;
  };
  const ph = stat("ph");
  const chlorine = stat("chlorine");
  const alkalinity = stat("alkalinity");
  const temperature = stat("temperature");
  return (
    <View>
      <View style={tw`flex-row items-center justify-between`}>
        <SectionTitle>My Pool</SectionTitle>
        <Pressable onPress={() => {}}>
          <AppText weight="semibold" cls="text-sm text-primary">
            + Add Pool
          </AppText>
        </Pressable>
      </View>
      <View style={tw`h-1`} />

      <QueryState
        isLoading={pools.isLoading}
        error={pools.error}
        onRetry={pools.refetch}
        isEmpty={!pool}
        emptyText="No pool yet. Your pool appears here once you finish its registration."
      >
        {pool ? (
          <View style={tw`${cardCls} p-2.5`}>
            <Pressable onPress={() => go("/(main)/pool-detail", { poolId: pool._id })}>
              <View style={tw`rounded-[7px] overflow-hidden`}>
                {imageFailed || !photo ? (
                  <View style={tw`h-[160px] bg-line`} />
                ) : (
                  <Image
                    source={{ uri: photo }}
                    style={tw`h-[200px] w-full`}
                    contentFit="cover"
                    onError={() => setImageFailed(true)}
                  />
                )}
                <GradientView
                  direction="vertical"
                  colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.65)"]}
                  cls="absolute left-0 right-0 bottom-0 pl-3 pt-6 pr-[14px] pb-2"
                >
                  <AppText weight="bold" cls="text-lg text-white">
                    {pool.name}
                  </AppText>
                  <AppText weight="medium" cls="text-xs text-white/70">
                    {poolAddress(pool)}
                  </AppText>
                </GradientView>
              </View>
            </Pressable>

            <View style={tw`h-3`} />
            <SectionTitle>Water Condition</SectionTitle>
            <View style={tw`h-2`} />

            <QueryState
              isLoading={details.isLoading}
              error={details.error}
              onRetry={details.refetch}
              isEmpty={!readings || readings.length === 0}
              emptyText="No readings yet"
              cls="py-4"
            >
              <View style={tw`flex-row`}>
                <View style={tw`flex-1`}>
                  <WaterStat value={ph === undefined ? "–" : valueText(ph)} label="pH" />
                </View>
                <StatDivider />
                <View style={tw`flex-1`}>
                  <WaterStat
                    value={chlorine === undefined ? "–" : valueText(chlorine)}
                    unit={chlorine === undefined ? undefined : "mg/L"}
                    label="Chlorine"
                  />
                </View>
                <StatDivider />
                <View style={tw`flex-1`}>
                  <WaterStat
                    value={alkalinity === undefined ? "–" : valueText(alkalinity)}
                    unit={alkalinity === undefined ? undefined : "ppm"}
                    label="Alkalinity"
                  />
                </View>
                <StatDivider />
                <View style={tw`flex-1`}>
                  <WaterStat value={temperature === undefined ? "–" : `${temperature.toFixed(0)}°C`} label="Temperature" />
                </View>
              </View>
            </QueryState>
          </View>
        ) : null}
      </QueryState>
    </View>
  );
}

function StatDivider() {
  return <View style={tw`w-px mx-1 bg-line`} />;
}

function WaterStat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <View style={tw`items-center`}>
      <View style={tw`flex-row items-start`}>
        <AppText weight="bold" cls="text-[22px] text-ink">
          {value}
        </AppText>
        {unit ? (
          <View style={tw`pl-0.5 pt-2`}>
            <AppText weight="medium" cls="text-xs text-body">
              {unit}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={tw`h-0.5`} />
      <AppText weight="medium" cls="text-[11px] text-muted text-center">
        {label}
      </AppText>
    </View>
  );
}

// ─── Scheduled Maintenance ────────────────────────────────────
function MaintenanceSection() {
  const { pool, details } = useHomePool();
  const visit = details.data?.data.nextVisit;
  const start = visit ? new Date(visit.scheduledAt) : null;
  const technician = visit?.technicianId;
  const avatar = assetUrl(technician?.avatarUrl);
  // No pool yet (pending customer): nothing to schedule, the pool card already explains it.
  if (!pool) return null;
  return (
    <View>
      <SectionTitle>Scheduled Maintenance</SectionTitle>
      <View style={tw`h-1`} />
      <QueryState
        isLoading={details.isLoading}
        error={details.error}
        onRetry={details.refetch}
        isEmpty={!visit || !start}
        emptyText="No upcoming visit scheduled"
        cls="py-4"
      >
        {visit && start ? (
          <View style={tw`${cardCls} p-2.5 flex-row items-center`}>
            <GradientView cls="w-12 h-12 rounded-lg items-center justify-center">
              <AppText cls="text-[9px] text-[#EEF8FF]">{MONTHS[start.getMonth()].toUpperCase()}</AppText>
              <AppText weight="bold" cls="text-lg text-white">
                {String(start.getDate()).padStart(2, "0")}
              </AppText>
            </GradientView>
            <View style={tw`w-2`} />
            <View style={tw`flex-1`}>
              <AppText weight="bold" cls="text-lg text-ink">
                {visitTimeRange(visit)}
              </AppText>
              {technician?.name ? (
                <>
                  <View style={tw`h-0.5`} />
                  <View style={tw`flex-row items-center`}>
                    {avatar ? (
                      <Image source={{ uri: avatar }} style={tw`w-[14px] h-[14px] rounded-full`} contentFit="cover" />
                    ) : (
                      <FlutterIcon name="person-outline" size={14} color={colors.placeholder} />
                    )}
                    <View style={tw`w-1`} />
                    <AppText weight="medium" cls="text-xs text-muted">
                      {technician.name}
                    </AppText>
                  </View>
                </>
              ) : null}
            </View>
          </View>
        ) : null}
      </QueryState>
    </View>
  );
}

// ─── Balance ──────────────────────────────────────────────────
function BalanceSection() {
  // sum of the outstanding invoices and the earliest due date (the backend has no aggregate); Pay Now opens the invoice due first
  const { isLoading, error, balance, nextDue, next, refetch } = useOutstanding();
  return (
    <View>
      <SectionTitle>Balance</SectionTitle>
      <View style={tw`h-1`} />
      <Pressable
        onPress={() => router.push("/(tabs)/payments" as Href)}
        style={tw`${cardCls} p-2.5 flex-row items-center justify-between`}
      >
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} cls="py-2 flex-none">
          <View>
            <AppText weight="bold" cls="text-xl text-ink">
              {money(balance)}
            </AppText>
            <View style={tw`h-0.5`} />
            <AppText weight="medium" cls="text-sm text-muted">
              {nextDue ? `Due ${formatDayMonthYear(nextDue)}` : "No payments due"}
            </AppText>
          </View>
        </QueryState>
        {CARD_PAYMENTS_ENABLED && next ? (
          <Pressable
            onPress={() => router.push({ pathname: "/(main)/invoice-details", params: { id: next._id } } as unknown as Href)}
          >
            <GradientView cls="h-10 px-[18px] rounded-[10px] items-center justify-center">
              <AppText weight="bold" cls="text-[13px] text-white">
                Pay Now
              </AppText>
            </GradientView>
          </Pressable>
        ) : null}
      </Pressable>
    </View>
  );
}

// ─── Recent Activity ──────────────────────────────────────────
function RecentActivitySection() {
  const { data, isLoading, error, refetch } = useGetVisitReportsQuery({ limit: 3 });
  const items = data?.data ?? [];
  return (
    <View>
      <View style={tw`flex-row items-center justify-between`}>
        <SectionTitle>Recent Activity</SectionTitle>
        <Pressable onPress={() => router.push("/(tabs)/history" as Href)}>
          <AppText weight="semibold" cls="text-sm text-primary">
            View All
          </AppText>
        </Pressable>
      </View>
      <View style={tw`h-2.5`} />
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        isEmpty={items.length === 0}
        emptyText="No visit reports yet"
        cls="py-4"
      >
        <View style={tw`bg-white rounded-2xl border border-line`}>
          {items.map((activity, i) => (
            <Fragment key={activity.id}>
              <ActivityRow activity={activity} />
              {i !== items.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
            </Fragment>
          ))}
        </View>
      </QueryState>
    </View>
  );
}

function ActivityRow({ activity }: { activity: VisitReportRow }) {
  const parts = dateParts(reportDate(activity));
  const subtitle = useRowSubtitle(activity);
  return (
    <Pressable onPress={() => openReport(activity)}>
      <View style={tw`px-3 py-2.5 flex-row`}>
        <View style={tw`w-14 items-center justify-center`}>
          <AppText weight="bold" cls="text-base text-ink">
            {parts?.day ?? ""}
          </AppText>
          <AppText cls="text-xs text-muted">{parts?.month ?? ""}</AppText>
        </View>
        <View style={tw`w-px mx-3 bg-line`} />
        <View style={tw`flex-1 justify-center`}>
          <AppText weight="bold" cls="text-sm text-ink">
            {activity.poolName ?? "Visit report"}
          </AppText>
          {subtitle ? (
            <>
              <View style={tw`h-0.5`} />
              <AppText weight="medium" cls="text-xs text-muted">
                {subtitle}
              </AppText>
            </>
          ) : null}
        </View>
        <View style={tw`justify-center`}>
          <FlutterIcon name="chevron-right" size={20} color={colors.ink} />
        </View>
      </View>
    </Pressable>
  );
}

// ─── Quick Actions ────────────────────────────────────────────
type QuickActionProps = {
  icon: ComponentProps<typeof FlutterIcon>["name"];
  label: string;
  onPress: () => void;
};

/** One GridView cell: childAspectRatio 1.5 of the cell width the grid gives it (not of the screen). */
function QuickAction({ icon, label, onPress }: QuickActionProps) {
  return (
    <Pressable onPress={onPress} style={[tw`flex-1 ${cardCls} p-[14px] justify-between`, { aspectRatio: 1.5 }]}>
      <FlutterIcon name={icon} size={24} color={colors.primary} />
      <AppText weight="bold" cls="text-base text-ink">
        {label}
      </AppText>
    </Pressable>
  );
}

/** Flutter GridView.count(crossAxisCount: 2, mainAxisSpacing: 12, crossAxisSpacing: 12, childAspectRatio: 1.5) */
function QuickActionsSection({ onRequestService }: { onRequestService: () => void }) {
  return (
    <View>
      <SectionTitle>Quick Actions</SectionTitle>
      <View style={tw`h-1`} />
      <View style={tw`gap-3`}>
        <View style={tw`flex-row gap-3`}>
          <QuickAction icon="build_outlined" label="Request Service" onPress={onRequestService} />
          <QuickAction icon="receipt_long_outlined" label="Quotes" onPress={() => router.push("/(main)/quotes" as Href)} />
        </View>
        <View style={tw`flex-row gap-3`}>
          <QuickAction icon="description_outlined" label="Documents" onPress={() => router.push("/(main)/documents")} />
          <QuickAction icon="assignment_outlined" label="My Request" onPress={() => router.push("/(main)/my-requests")} />
        </View>
      </View>
    </View>
  );
}
