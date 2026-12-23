import { router, useLocalSearchParams, type Href } from "expo-router";
import { Fragment, useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetContractQuery, useSignContractMutation } from "@/api/contractApi";
import type { Contract } from "@/api/contractTypes";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import GradientButton from "@/components/ui/GradientButton";
import LabeledField from "@/components/ui/LabeledField";
import PdfDownloadButton from "@/components/ui/PdfDownloadButton";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { InstalmentSchedule, instalmentState, planSummary } from "@/features/payments/instalmentView";
import { AuthCheckbox } from "@/features/auth/components";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/errors";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import ContractStatusBadge from "./ContractStatusBadge";
import { daysLeftText, planName, planOf, poolOf, priceText, termText } from "./contractView";
import { usePullRefresh } from "@/lib/pullRefresh";

/** New screen (no Flutter design): contract details + the sign form. Opened with `?contractId=` (contract `_id`). */
export default function ContractDetailsScreen() {
  const refreshControl = usePullRefresh();
  const { contractId } = useLocalSearchParams<{ contractId?: string }>();
  const id = contractId ?? "";
  const { data, isLoading, error, refetch } = useGetContractQuery(id, { skip: !id });
  const contract = data?.data;
  const canSign = contract?.status === "AWAITING_SIGNATURE";

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`flex-1`}>
        <View style={tw`px-4 pt-3`}>
          <ScreenHeader title={contract?.number ?? "Contract"} />
        </View>
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={!id || !contract} emptyText="Contract not found">
          {contract ? (
            <ScrollView refreshControl={refreshControl} style={tw`flex-1`} contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
              <Summary contract={contract} />
              <View style={tw`h-4`} />
              <Details contract={contract} />
              <PaymentSchedule contract={contract} />
              <Inclusions contract={contract} />
              {contract.signedAt ? <SignedInfo contract={contract} /> : null}
              {canSign ? <SignForm contract={contract} /> : null}
              <PdfDownloadButton kind="contract" id={contract._id} name={contract.number} />
            </ScrollView>
          ) : null}
        </QueryState>
      </View>
    </SafeAreaView>
  );
}

const cardCls = "bg-white rounded-[14px] border border-line";

function Summary({ contract: c }: { contract: Contract }) {
  const daysLeft = daysLeftText(c);
  return (
    <View style={tw`${cardCls} p-3`}>
      <View style={tw`flex-row items-center`}>
        <AppText weight="bold" cls="flex-1 text-base text-primary" numberOfLines={2}>
          {planName(c)}
        </AppText>
        <View style={tw`w-2`} />
        <ContractStatusBadge status={c.displayStatus ?? c.status} />
      </View>
      <AppText weight="bold" cls="text-[28px] text-ink mt-2">
        {priceText(c)}
        <AppText weight="medium" cls="text-sm text-muted">
          {" / year"}
        </AppText>
      </AppText>
      {daysLeft ? (
        <AppText weight="medium" cls="text-sm text-muted mt-1">
          {daysLeft}
        </AppText>
      ) : null}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={tw`px-3 py-3 flex-row items-start`}>
      <AppText weight="medium" cls="text-[13px] text-muted">
        {label}
      </AppText>
      <View style={tw`w-3`} />
      <AppText weight="bold" cls="flex-1 text-[13px] text-ink text-right">
        {value}
      </AppText>
    </View>
  );
}

function Card({ rows }: { rows: [string, string][] }) {
  return (
    <View style={tw`${cardCls}`}>
      {rows.map(([label, value], i) => (
        <Fragment key={label}>
          <Row label={label} value={value} />
          {i !== rows.length - 1 ? <View style={tw`h-px bg-line`} /> : null}
        </Fragment>
      ))}
    </View>
  );
}

const SectionTitle = ({ text }: { text: string }) => (
  <AppText weight="bold" cls="text-base text-primary">
    {text}
  </AppText>
);

function Details({ contract: c }: { contract: Contract }) {
  const plan = planOf(c);
  const visits = c.visitsIncluded ?? plan?.visitsPerYear;
  const rows: [string, string][] = [
    ["Plan", planName(c)],
    ["Pool", poolOf(c)?.name ?? "—"],
    ["Term", termText(c) || "—"],
    ["Visits included", visits !== undefined ? String(visits) : "—"],
    ["Price", `${priceText(c)} / year`],
    ...(isPlan(c) ? ([["Payment", `${c.instalments?.length} payments`]] as [string, string][]) : []),
  ];
  return (
    <>
      <SectionTitle text="Contract Details" />
      <View style={tw`h-1.5`} />
      <Card rows={rows} />
    </>
  );
}

const isPlan = (c: Contract) => c.paymentPlan === "INSTALMENTS" && (c.instalments?.length ?? 0) > 1;

/** Instalment plan: payment 1 when the contract is signed, then monthly; each is invoiced 7 days before it is due. */
function PaymentSchedule({ contract: c }: { contract: Contract }) {
  if (!isPlan(c)) return null;
  const list = c.instalments ?? [];
  const afterFirst = list[0] && instalmentState(list[0]) !== "PAID" && !list.some((i) => i.dueAt);
  return (
    <>
      <View style={tw`h-4`} />
      <SectionTitle text="Payment Schedule" />
      <AppText weight="semibold" cls="text-[13px] text-body mt-1">
        {planSummary(list, c.currency, c.signedAt ? "first" : "when you sign")}
      </AppText>
      <View style={tw`h-2`} />
      <InstalmentSchedule
        instalments={list}
        currency={c.currency}
        onOpenInvoice={(id) => router.push({ pathname: "/(main)/invoice-details", params: { id } } as unknown as Href)}
      />
      <AppText weight="medium" cls="text-xs text-placeholder mt-1.5">
        {afterFirst
          ? "The due dates of payments 2 to 6 are set once your first payment is made. Amounts include VAT."
          : "Each payment is invoiced 7 days before it is due. Amounts include VAT."}
      </AppText>
    </>
  );
}

function Inclusions({ contract: c }: { contract: Contract }) {
  const items = planOf(c)?.inclusions ?? [];
  if (items.length === 0) return null;
  return (
    <>
      <View style={tw`h-4`} />
      <SectionTitle text="What's Included" />
      <View style={tw`h-1.5`} />
      <View style={tw`${cardCls} p-3`}>
        {items.map((item, i) => (
          <View key={i} style={tw`flex-row items-start ${i > 0 ? "mt-2" : ""}`}>
            <View style={tw`pt-px`}>
              <FlutterIcon name="check" size={16} color={colors.success} />
            </View>
            <AppText weight="medium" cls="flex-1 ml-2 text-[13px] text-body">
              {item}
            </AppText>
          </View>
        ))}
      </View>
    </>
  );
}

function SignedInfo({ contract: c }: { contract: Contract }) {
  const rows: [string, string][] = [["Signed on", formatDayMonthYear(c.signedAt) || "—"]];
  if (c.signerName) rows.push(["Signed by", c.signerName]);
  if (c.signerTitle) rows.push(["Title", c.signerTitle]);
  return (
    <>
      <View style={tw`h-4`} />
      <SectionTitle text="Signature" />
      <View style={tw`h-1.5`} />
      <Card rows={rows} />
    </>
  );
}

/** Sign form: `POST /contracts/:id/sign {agree:true, signerName, signerTitle?}` (backend validator is strict). */
function SignForm({ contract }: { contract: Contract }) {
  const { user } = useAuth();
  const [signContract, { isLoading: isSigning }] = useSignContractMutation();
  // prefilled from /auth/me until the customer edits the field
  const [typedName, setTypedName] = useState<string | null>(null);
  const [signerTitle, setSignerTitle] = useState("");
  const [agree, setAgree] = useState(false);
  const signerName = typedName ?? user?.name ?? "";

  const onSign = async () => {
    if (isSigning) return;
    if (!signerName.trim()) return errorMsg("Error", "Please enter your full name.");
    if (!agree) return errorMsg("Error", "Please confirm that you agree to the contract.");
    try {
      const res = await signContract({
        id: contract._id,
        body: { agree: true, signerName: signerName.trim(), ...(signerTitle.trim() ? { signerTitle: signerTitle.trim() } : null) },
      }).unwrap();
      // the sign response carries the issued invoice (it also appears in Payments)
      successMsg("Contract signed", res.data?.invoice ? "Your invoice is ready." : undefined);
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    }
  };

  return (
    <>
      <View style={tw`h-4`} />
      <SectionTitle text="Sign to Confirm" />
      <View style={tw`h-1.5`} />
      <View style={tw`${cardCls} p-3`}>
        <LabeledField label="Full Name" value={signerName} onChangeText={setTypedName} icon="person-outline" hint="Your full name" />
        <View style={tw`h-3`} />
        <LabeledField
          label="Title (optional)"
          value={signerTitle}
          onChangeText={setSignerTitle}
          icon="assignment_outlined"
          hint="e.g. Owner"
        />
        <View style={tw`h-3`} />
        <View style={tw`flex-row items-start`}>
          <AuthCheckbox checked={agree} onPress={() => setAgree((v) => !v)} radius={4} uncheckedBorderColor="#4C444C" checkedBorder={false} />
          <AppText cls="flex-1 ml-[5px] text-[13px] text-[#4B4B4B] leading-[18.2px]">
            I agree to the terms of this contract and authorise Pure Pool to invoice me accordingly.
          </AppText>
        </View>
        <View style={tw`h-4`} />
        <GradientButton text={isSigning ? "Signing..." : "Sign contract"} height={48} onPress={onSign} />
      </View>
    </>
  );
}
