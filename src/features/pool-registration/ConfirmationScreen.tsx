import { Image } from "expo-image";
import { Fragment, ReactNode } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useGetMeQuery } from "@/api/authApi";
import QueryState from "@/components/ui/QueryState";
import { assetUrl } from "@/lib/asset";
import tw from "@/lib/tailwind";
import { PageShell, PrimaryButton } from "./components";
import { editSection, submitForReview, usePoolRegistration } from "./store";

/** Section heading (title + Edit) - outside any card. */
function SectionTitle({ title, onEdit }: { title: string; onEdit: () => void }) {
  return (
    <View style={tw`flex-row items-center justify-between`}>
      <AppText weight="bold" cls="text-base text-primary">
        {title}
      </AppText>
      <Pressable onPress={onEdit}>
        <AppText weight="medium" cls="text-sm text-primary">
          Edit
        </AppText>
      </Pressable>
    </View>
  );
}

/** Bordered white card holding rows, with dividers between rows. */
function FieldsCard({ rows }: { rows: ReactNode[] }) {
  return (
    <View style={tw`w-full bg-white rounded-xl border border-nav-line`}>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {row}
          {i !== rows.length - 1 ? <View style={tw`h-px mx-[10px] bg-nav-line`} /> : null}
        </Fragment>
      ))}
    </View>
  );
}

function InfoRow({ label, value, isMultiline = false }: { label: string; value: string; isMultiline?: boolean }) {
  return (
    <View style={tw`px-[14px] py-3`}>
      {isMultiline ? (
        <View>
          <AppText weight="medium" cls="text-sm text-body">
            {label}
          </AppText>
          <View style={tw`h-1`} />
          <AppText weight="bold" cls="text-sm text-body leading-[19.6px]">
            {value}
          </AppText>
        </View>
      ) : (
        <View style={tw`flex-row items-start justify-between`}>
          <AppText weight="medium" cls="text-sm text-body">
            {label}
          </AppText>
          <View style={tw`w-3`} />
          <View style={tw`flex-1`}>
            <AppText weight="bold" cls="text-sm text-body text-right">
              {value}
            </AppText>
          </View>
        </View>
      )}
    </View>
  );
}

export default function ConfirmationScreen() {
  const s = usePoolRegistration();
  // name / email / phone come from the signed-in account
  const { data: meRes, isLoading: meLoading, error: meError, refetch } = useGetMeQuery();
  const me = meRes?.data;
  const { width } = useWindowDimensions();
  // GridView: 2 columns, 10 spacing, childAspectRatio 1.5
  const cellW = (width - 32 - 10) / 2;
  const cellH = cellW / 1.5;

  const volume = s.volume;
  const l = s.length;
  const w = s.width;
  const d = s.depth;
  const size = [
    ...(volume.length > 0 ? [`${volume} L`] : []),
    ...(l.length > 0 || w.length > 0 || d.length > 0
      ? [`${l.length === 0 ? "-" : l}m × ${w.length === 0 ? "-" : w}m × ${d.length === 0 ? "-" : d}m`]
      : []),
  ].join(" • ");

  return (
    <PageShell title="Does this look right?" subtitle="Please review your details before submitting.">
      <View style={tw`h-[14px]`} />

      <SectionTitle title="Your Details" onEdit={() => editSection("/(main)/edit-profile")} />
      <View style={tw`h-2`} />
      <QueryState isLoading={meLoading} error={meError} onRetry={refetch} cls="flex-none">
        <FieldsCard
          rows={[
            <InfoRow key="n" label="Name" value={me?.name ?? ""} />,
            <InfoRow key="e" label="Email" value={me?.email ?? ""} />,
            <InfoRow key="p" label="Phone" value={me?.phone ?? ""} />,
          ]}
        />
      </QueryState>

      <View style={tw`h-5`} />

      <SectionTitle title="Pool Location" onEdit={() => editSection("/(auth)/pool-location")} />
      <View style={tw`h-2`} />
      <FieldsCard
        rows={[
          <InfoRow key="a" label="Address" value={`${s.address}, ${s.selectedCity}`} />,
          <InfoRow key="c" label="City / Province" value={`${s.selectedCity} (${s.postalCode})`} />,
          ...(s.accessInstructions.length > 0
            ? [<InfoRow key="i" label="Access Instructions" value={s.accessInstructions} isMultiline />]
            : []),
        ]}
      />

      <View style={tw`h-5`} />

      <SectionTitle title="Pool Specifications" onEdit={() => editSection("/(auth)/pool-specifications")} />
      <View style={tw`h-2`} />
      <FieldsCard
        rows={[
          <InfoRow key="t" label="Type" value={s.selectedPoolType} />,
          <InfoRow key="v" label="Volume / Size" value={size.length === 0 ? "-" : size} />,
          <InfoRow key="w" label="Water Treatment" value={s.selectedWaterTreatment} />,
          <InfoRow key="s" label="Surface Finish" value={s.selectedSurfaceFinish} />,
        ]}
      />

      <View style={tw`h-5`} />

      <SectionTitle title="Photos & Equipment" onEdit={() => editSection("/(auth)/pool-photos")} />
      <View style={tw`h-[10px]`} />

      {/* Photos grid - not inside a bordered card */}
      {s.poolPhotos.length > 0 ? (
        <View style={tw`flex-row flex-wrap justify-between`}>
          {s.poolPhotos.map((uri, index) => (
            <Image
              key={`${uri}-${index}`}
              source={{ uri: assetUrl(uri) }}
              contentFit="cover"
              style={[tw`rounded-xl`, { width: cellW, height: cellH, marginBottom: index < s.poolPhotos.length - 2 ? 10 : 0 }]}
            />
          ))}
        </View>
      ) : null}

      <View style={tw`h-4`} />

      <AppText weight="medium" cls="text-sm text-body">
        Equipment Summary
      </AppText>
      <View style={tw`h-[6px]`} />

      {/* Equipment notes - its own small bordered box */}
      <View style={tw`w-full p-[14px] bg-white rounded-xl border border-line`}>
        <AppText cls="text-[13px] text-ink-dark leading-[18.2px]">
          {s.equipmentNotes.length === 0 ? "No equipment notes added" : s.equipmentNotes}
        </AppText>
      </View>

      <View style={tw`h-7`} />

      <PrimaryButton text="Submit For Review" onPress={submitForReview} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
