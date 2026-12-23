import { Image } from "expo-image";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, TextInput, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetMeQuery } from "@/api/authApi";
import { useGetQuoteQuery, useReopenQuoteMutation, useRepairSignQuoteMutation, useRespondQuoteMutation } from "@/api/quoteApi";
import type { Quote, QuoteDeclineReason } from "@/api/quoteTypes";
import { AppText, fontFamily } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import GradientButton from "@/components/ui/GradientButton";
import PdfDownloadButton from "@/components/ui/PdfDownloadButton";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { AuthCheckbox } from "@/features/auth/components";
import { assetUrl } from "@/lib/asset";
import { getErrorMessage } from "@/lib/errors";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import { formatDayMonthYear } from "@/lib/format";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import { planSummary } from "@/features/payments/instalmentView";
import DeclineQuoteDialog from "./DeclineQuoteDialog";
import QuoteTermsDialog from "./QuoteTermsDialog";
import { daysLeftText, declineReasonLabel, KIND_LABEL, money, poolName, QuoteStatusBadge, quoteTitle } from "./quoteView";
import { Previewable } from "@/components/ui/ImageViewer";

/** New screen (GET /quotes/:id + respond / repair-sign / reopen), laid out like Invoice details; data and actions follow the website quote page. */
export default function QuoteDetailsScreen() {
  const params = useLocalSearchParams<{ quoteId?: string }>();
  const quoteId = typeof params.quoteId === "string" ? params.quoteId : "";
  const { data, isLoading, isFetching, error, refetch } = useGetQuoteQuery(quoteId, { skip: !quoteId });
  const quote = data?.data;

  const [respond, { isLoading: responding }] = useRespondQuoteMutation();
  const [reopen, { isLoading: reopening }] = useReopenQuoteMutation();
  const [declineOpen, setDeclineOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const daysLeft = quote?.daysLeft ?? null;
  // an expired deadline can no longer be answered or reopened (the backend would answer 409 "Quote expired")
  const open = daysLeft === null || daysLeft >= 0;
  const waiting = quote?.status === "SENT";
  const canReopen = quote?.status === "DECLINED" && daysLeft !== null && daysLeft >= 0;
  const showActions = !!quote && ((waiting && open) || canReopen);

  const onAccept = async () => {
    if (!quote || responding) return;
    if (quote.terms && !termsAccepted) {
      errorMsg("Terms and conditions", "Tick the box to accept the terms and conditions first.");
      return;
    }
    try {
      await respond({ id: quoteId, body: { accept: true, ...(quote.terms ? { termsAccepted: true as const } : {}) } }).unwrap();
      successMsg("Quote accepted");
    } catch (e) {
      errorMsg("Could not accept the quote", getErrorMessage(e));
    }
  };

  const onDecline = async (reason: QuoteDeclineReason | undefined, note: string) => {
    try {
      await respond({
        id: quoteId,
        body: { accept: false, ...(reason ? { reason } : {}), ...(note ? { note } : {}) },
      }).unwrap();
      setDeclineOpen(false);
      successMsg("Quote declined", "You can reopen it any time before it expires.");
    } catch (e) {
      errorMsg("Could not decline the quote", getErrorMessage(e));
    }
  };

  const onReopen = async () => {
    if (reopening) return;
    try {
      await reopen(quoteId).unwrap();
      successMsg("Quote reopened", "You can now accept or decline it.");
    } catch (e) {
      errorMsg("Could not reopen the quote", getErrorMessage(e));
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <View style={tw`px-4 pt-3`}>
        <ScreenHeader title={quote?.number || "Quote"} />
      </View>

      <QueryState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={!quote}>
        {quote ? (
          <>
            <ScrollView
              style={tw`flex-1`}
              contentContainerStyle={tw`p-4`}
              keyboardShouldPersistTaps="handled"
              refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />}
            >
              <TotalCard quote={quote} />
              <StatusNote quote={quote} />

              {quote.status === "ACCEPTED" && quote.contractId ? (
                <ContractLink
                  contractId={quote.contractId}
                  hasInvoice={!!quote.invoiceId}
                  paid={quote.invoice?.status === "PAID"}
                />
              ) : null}
              {needsRepairSignature(quote) ? <RepairSignForm quote={quote} /> : null}

              <SectionTitle>Quote breakdown</SectionTitle>
              <Breakdown quote={quote} />
              {hasPlan(quote) ? <PaymentPlan quote={quote} /> : null}

              {quote.photos && quote.photos.length > 0 ? (
                <>
                  <SectionTitle>Photos</SectionTitle>
                  <Photos photos={quote.photos} />
                </>
              ) : null}

              {quote.message || quote.customerNote ? (
                <>
                  <SectionTitle>Notes</SectionTitle>
                  <View style={tw`p-3 bg-white rounded-[14px] border border-line gap-2`}>
                    {quote.message ? <NoteText label="From the office" text={quote.message} /> : null}
                    {quote.customerNote ? <NoteText label="From the technician" text={quote.customerNote} /> : null}
                  </View>
                </>
              ) : null}

              {quote.technician ? (
                <>
                  <SectionTitle>Your technician</SectionTitle>
                  <View style={tw`p-3 bg-white rounded-[14px] border border-line flex-row items-center`}>
                    <View style={tw`w-10 h-10 rounded-full bg-primary-soft items-center justify-center overflow-hidden`}>
                      {quote.technician.avatarUrl ? (
                        <Image source={{ uri: assetUrl(quote.technician.avatarUrl) }} style={tw`w-full h-full`} contentFit="cover" />
                      ) : (
                        <FlutterIcon name="person-outline" size={20} color={colors.primary} />
                      )}
                    </View>
                    <View style={tw`flex-1 ml-3`}>
                      <AppText weight="bold" cls="text-sm text-ink">
                        {quote.technician.name}
                      </AppText>
                      {quote.technician.jobTitle || quote.technician.area ? (
                        <AppText weight="medium" cls="text-xs text-muted mt-0.5">
                          {[quote.technician.jobTitle, quote.technician.area].filter(Boolean).join(" · ")}
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                </>
              ) : null}

              <PdfDownloadButton kind="quote" id={quote._id} name={quote.number} />
            </ScrollView>

            {showActions ? (
              <View style={tw`px-4 pt-2 pb-4`}>
                {waiting && quote.terms ? (
                  <View style={tw`mb-3 flex-row items-center`}>
                    <AuthCheckbox
                      checked={termsAccepted}
                      onPress={() => setTermsAccepted((v) => !v)}
                      radius={6}
                      uncheckedBorderColor="#1668D6"
                      checkedBorder
                    />
                    <Pressable onPress={() => setTermsAccepted((v) => !v)} style={tw`ml-2`}>
                      <AppText weight="medium" cls="text-[13px] text-body">
                        I accept the
                      </AppText>
                    </Pressable>
                    <Pressable onPress={() => setTermsOpen(true)} hitSlop={8} style={tw`ml-1`}>
                      <AppText weight="bold" cls="text-[13px] text-primary underline">
                        terms and conditions
                      </AppText>
                    </Pressable>
                  </View>
                ) : null}
                {waiting ? (
                  <View style={tw`flex-row`}>
                    <Pressable
                      disabled={responding}
                      onPress={() => setDeclineOpen(true)}
                      style={tw`flex-1 h-12 rounded-[10px] border border-danger bg-white items-center justify-center`}
                    >
                      <AppText weight="bold" cls="text-sm text-danger">
                        Decline
                      </AppText>
                    </Pressable>
                    <View style={tw`w-3`} />
                    <View style={tw`flex-1`}>
                      <GradientButton text={responding ? "Accepting..." : "Accept quote"} height={48} onPress={onAccept} />
                    </View>
                  </View>
                ) : (
                  <GradientButton text={reopening ? "Reopening..." : "Reopen quote"} height={48} onPress={onReopen} />
                )}
              </View>
            ) : null}

            {termsOpen && quote.terms ? <QuoteTermsDialog terms={quote.terms} onClose={() => setTermsOpen(false)} /> : null}
            {declineOpen ? (
              <DeclineQuoteDialog
                visible
                validUntil={quote.validUntil ? formatDayMonthYear(quote.validUntil) : undefined}
                isSubmitting={responding}
                onCancel={() => setDeclineOpen(false)}
                onConfirm={onDecline}
              />
            ) : null}
          </>
        ) : null}
      </QueryState>
    </SafeAreaView>
  );
}

const needsRepairSignature = (q: Quote) =>
  q.status === "ACCEPTED" && !!q.signatureRequired && q.repairBillingStatus === "AWAITING_SIGNATURE";

function SectionTitle({ children }: { children: string }) {
  return (
    <View style={tw`pt-4 pb-1`}>
      <AppText weight="bold" cls="text-base text-primary">
        {children}
      </AppText>
    </View>
  );
}

/** Same card as the Invoice details total, with the quote kind, status and deadline. */
function TotalCard({ quote }: { quote: Quote }) {
  const waiting = quote.status === "SENT";
  const left = waiting ? daysLeftText(quote.daysLeft) : "";
  const pool = poolName(quote);
  return (
    <View style={tw`w-full py-4 px-3 items-center bg-[#FAEFE6] rounded-[14px] border border-[#F0A860]`}>
      <AppText weight="bold" cls="text-[15px] text-ink text-center">
        {quoteTitle(quote)}
      </AppText>
      <AppText weight="medium" cls="text-xs text-muted mt-0.5 text-center">
        {[KIND_LABEL[quote.kind], pool].filter(Boolean).join(" · ")}
      </AppText>
      <AppText weight="semibold" cls="text-[15px] text-body mt-3">
        {waiting ? "TOTAL TO APPROVE" : "QUOTE TOTAL"}
      </AppText>
      <AppText weight="bold" cls="text-[34px] text-warning mt-1">
        {money(quote.total, quote.currency)}
      </AppText>
      {quote.validUntil ? (
        <AppText weight="medium" cls="text-[15px] text-muted mt-1 text-center">
          {`Valid until ${formatDayMonthYear(quote.validUntil)}${left ? ` · ${left}` : ""}`}
        </AppText>
      ) : null}
      {hasPlan(quote) ? (
        <AppText weight="semibold" cls="text-[13px] text-body mt-2 text-center">
          {planSummary(quote.instalments, quote.currency)}
        </AppText>
      ) : null}
      <View style={tw`mt-3`}>
        <QuoteStatusBadge status={quote.status} />
      </View>
    </View>
  );
}

/** A quote paid in instalments (payment 1 when the contract is signed, then monthly). */
const hasPlan = (q: Quote) => q.paymentPlan === "INSTALMENTS" && (q.instalments?.length ?? 0) > 1;

/** Small list of the payments (amounts include VAT). */
function PaymentPlan({ quote }: { quote: Quote }) {
  const list = quote.instalments ?? [];
  return (
    <>
      <SectionTitle>Payment plan</SectionTitle>
      <View style={tw`bg-white rounded-[14px] border border-line`}>
        {list.map((i, idx) => (
          <View key={i.number}>
            {idx > 0 ? <View style={tw`h-px bg-line`} /> : null}
            <View style={tw`px-3 py-3 flex-row items-center`}>
              <View style={tw`flex-1`}>
                <AppText weight="semibold" cls="text-[13px] text-ink">
                  {`Payment ${i.number} of ${list.length}`}
                </AppText>
                <AppText weight="medium" cls="text-xs text-muted mt-0.5">
                  {`${i.percent}% · ${i.number === 1 ? "when you sign" : "monthly"}`}
                </AppText>
              </View>
              <AppText weight="bold" cls="ml-2 text-sm text-ink">
                {money(i.amount, quote.currency)}
              </AppText>
            </View>
          </View>
        ))}
      </View>
      <AppText weight="medium" cls="text-xs text-placeholder mt-1.5">
        Amounts include VAT.
      </AppText>
    </>
  );
}

/** Repairs are paid in two parts: a deposit when the quote is accepted, the rest once the repair is done. */
const repairBillingNote = (status?: string) =>
  status === "DEPOSIT_INVOICED"
    ? "You pay a deposit now (see Invoices). The rest of the total is invoiced after the repair is completed."
    : status === "COMPLETE"
      ? "The repair is completed. The deposit and the balance invoice are in Invoices."
      : status === "PENDING_CLIENT_POLICY"
        ? "We are preparing your invoice."
        : "An invoice has been issued for this work.";

/** Banner text of the website's status banner (accepted / declined / expired). */
function StatusNote({ quote }: { quote: Quote }) {
  let text = "";
  if (quote.status === "ACCEPTED") {
    const on = quote.acceptedAt ? ` on ${formatDayMonthYear(quote.acceptedAt)}` : "";
    text =
      quote.kind === "INSTALLATION"
        ? quote.invoice?.status === "PAID"
          ? quote.paymentPlan === "INSTALMENTS"
            ? `Quote accepted${on}. Your first payment is received and your plan is active. Your installation and visits are booked; the next payments are in Invoices.`
            : `Quote accepted${on}. Your plan is paid and active. Your installation and visits are booked.`
          : quote.invoiceId
          ? `Quote accepted${on}. Your contract is signed. Pay your invoice to confirm the plan and book the installation.`
          : `Quote accepted${on}. Next, sign your contract to confirm your maintenance plan. After you sign, you pay the invoice and we book the installation.`
        : needsRepairSignature(quote)
          ? `Quote accepted${on}. Sign below to confirm the work and get your invoice.`
          : `Quote accepted${on}. ${repairBillingNote(quote.repairBillingStatus)}`;
  } else if (quote.status === "DECLINED") {
    const on = quote.declinedAt ? ` on ${formatDayMonthYear(quote.declinedAt)}` : "";
    const why = quote.declineReason ? ` Reason: ${declineReasonLabel(quote.declineReason)}.` : "";
    const reopen =
      quote.daysLeft !== null && quote.daysLeft >= 0 && quote.validUntil
        ? ` You can reopen it until ${formatDayMonthYear(quote.validUntil)} at the same price.`
        : "";
    text = `Quote declined${on}.${why}${reopen}`;
  } else if (quote.status === "EXPIRED") {
    text = "This quote has expired.";
  } else if (quote.status === "CANCELLED") {
    text = "This quote was withdrawn by Pure Pool. Nothing is due and no payment is needed. If it is replaced, we will send you a new quote.";
  } else if (quote.daysLeft !== null && quote.daysLeft < 0) {
    text = "This quote has expired and can no longer be accepted.";
  }
  if (!text) return null;
  return (
    <View style={tw`mt-3 p-3 bg-white rounded-[14px] border border-line`}>
      <AppText weight="medium" cls="text-[13px] text-body">
        {text}
      </AppText>
    </View>
  );
}

/**
 * After an installation quote is accepted the backend creates the contract that has to be signed;
 * once it is signed the invoice exists and has to be paid.
 */
function ContractLink({ contractId, hasInvoice, paid }: { contractId: string; hasInvoice: boolean; paid: boolean }) {
  return (
    <View style={tw`mt-3`}>
      <GradientButton
        text={hasInvoice ? (paid ? "View invoices" : "View and pay invoice") : "Sign your contract"}
        height={48}
        icon="description_outlined"
        onPress={() =>
          hasInvoice
            ? router.push("/(main)/invoices" as Href)
            : router.push({ pathname: "/(main)/contract-details", params: { contractId } } as unknown as Href)
        }
      />
    </View>
  );
}

function Breakdown({ quote }: { quote: Quote }) {
  const items = quote.items ?? [];
  const cur = quote.currency;
  return (
    <View style={tw`bg-white rounded-[14px] border border-line`}>
      {items.map((item, i) => (
        <View key={`${item.description}-${i}`}>
          <View style={tw`px-3 py-3 flex-row items-start`}>
            <View style={tw`flex-1`}>
              <AppText weight="semibold" cls="text-[13px] text-ink">
                {item.description}
              </AppText>
              {item.details ? (
                <AppText weight="medium" cls="text-xs text-muted mt-0.5">
                  {item.details}
                </AppText>
              ) : null}
              <AppText weight="medium" cls="text-xs text-placeholder mt-0.5">
                {`${item.quantity} x ${money(item.unitPrice, cur)}`}
              </AppText>
              {item.discount ? (
                <AppText weight="medium" cls="text-xs text-success mt-0.5">
                  {`${item.discountPercent}% discount (-${money(item.discount, cur)})`}
                </AppText>
              ) : null}
            </View>
            <AppText weight="bold" cls="ml-2 text-sm text-ink">
              {money(item.total, cur)}
            </AppText>
          </View>
          <View style={tw`h-px bg-line`} />
        </View>
      ))}
      <SumRow label="Subtotal" value={money(quote.subtotal, cur)} />
      <SumRow label={`VAT ${quote.taxRate ?? 21}%`} value={money(quote.taxAmount, cur)} />
      <View style={tw`h-px bg-line`} />
      <SumRow label="Total" value={money(quote.total, cur)} isTotal />
    </View>
  );
}

function SumRow({ label, value, isTotal = false }: { label: string; value: string; isTotal?: boolean }) {
  return (
    <View style={tw`px-3 py-2.5 flex-row items-center justify-between`}>
      <AppText weight={isTotal ? "bold" : "medium"} cls="flex-1 text-[13px] text-ink">
        {label}
      </AppText>
      <AppText weight="bold" cls={`ml-2 ${isTotal ? "text-lg text-primary" : "text-sm text-ink"}`}>
        {value}
      </AppText>
    </View>
  );
}

function NoteText({ label, text }: { label: string; text: string }) {
  return (
    <View>
      <AppText weight="semibold" cls="text-xs text-muted">
        {label}
      </AppText>
      <AppText weight="medium" cls="text-[13px] text-ink mt-0.5">
        {text}
      </AppText>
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

/** Repair quote that needs a signature before the deposit invoice (POST /quotes/:id/repair-sign). */
function RepairSignForm({ quote }: { quote: Quote }) {
  const { data: me } = useGetMeQuery();
  const [name, setName] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [focused, setFocused] = useState(false);
  const [sign, { isLoading }] = useRepairSignQuoteMutation();
  // prefilled from the account; editable
  const signerName = name ?? me?.data?.name ?? "";

  const onSign = async () => {
    if (isLoading) return;
    if (!signerName.trim()) return errorMsg("Name required", "Enter your full name to sign.");
    if (!agree) return errorMsg("Consent required", "Tick the box to confirm you agree.");
    try {
      await sign({ id: quote._id, signerName: signerName.trim() }).unwrap();
      successMsg("Signed", "Your invoice is ready.");
    } catch (e) {
      errorMsg("Could not sign the quote", getErrorMessage(e));
    }
  };

  return (
    <View style={tw`mt-3 p-3 bg-white rounded-[14px] border border-line`}>
      <AppText weight="bold" cls="text-sm text-ink">
        Sign to confirm the work
      </AppText>
      <AppText weight="medium" cls="text-xs text-muted mt-1">
        Your invoice is issued once you sign.
      </AppText>
      <TextInput
        value={signerName}
        onChangeText={setName}
        editable={!isLoading}
        placeholder="Your full name"
        placeholderTextColor={colors.placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          FLUTTER_INPUT,
          tw`mt-3 h-12 px-3 py-0 bg-white rounded-xl border text-[13px] text-ink`,
          { fontFamily: fontFamily(signerName ? "semibold" : "regular"), borderColor: focused ? colors.primary : colors.line },
        ]}
      />
      <Pressable onPress={() => setAgree((v) => !v)} style={tw`mt-3 flex-row items-center`}>
        <AuthCheckbox checked={agree} onPress={() => setAgree((v) => !v)} radius={6} uncheckedBorderColor="#1668D6" checkedBorder />
        <AppText weight="medium" cls="flex-1 ml-2 text-[13px] text-body">
          I agree to this quote and confirm the work.
        </AppText>
      </Pressable>
      <View style={tw`mt-3`}>
        <GradientButton text={isLoading ? "Signing..." : "Sign & get invoice"} height={44} onPress={onSign} />
      </View>
    </View>
  );
}
