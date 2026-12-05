import { Image } from "expo-image";
import { Fragment, ReactNode } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { assetUrl } from "@/lib/asset";
import tw, { colors } from "@/lib/tailwind";
import { PageShell, PrimaryButton } from "./components";
import { EQUIPMENT_CHECKLIST, NOT_SURE, editSection, poolShapeOptions, submitForReview, usePoolRegistration } from "./store";

const NOT_PROVIDED = "Not provided";

/** "I don't know" reads "Not sure" here, like the website's review step. */
const pretty = (value: string) => (!value ? NOT_PROVIDED : value === NOT_SURE ? "Not sure" : value);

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

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={tw`px-[14px] py-3 flex-row items-start justify-between`}>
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
  );
}

/** Same four cards as the website's "Does this look right?" step. */
export default function ConfirmationScreen() {
  const s = usePoolRegistration();

  const litres = Number(s.volume.replace(/[^\d]/g, ""));
  const hasDimensions = [s.length, s.width, s.depth].some((v) => v.trim().length > 0);
  const shape = poolShapeOptions.find((o) => o.id === s.selectedPoolShape)?.label ?? NOT_PROVIDED;
  const equipment = EQUIPMENT_CHECKLIST.filter((c) => s[c.key]).map((c) => c.label);

  return (
    <PageShell title="Does this look right?" subtitle="Please review your details before submitting. You can edit any section.">
      <View style={tw`h-[14px]`} />

      <SectionTitle title="Pool Location" onEdit={() => editSection("/(auth)/pool-location")} />
      <View style={tw`h-2`} />
      <FieldsCard
        rows={[
          <InfoRow key="a" label="Address" value={s.address.trim() || NOT_PROVIDED} />,
          <InfoRow
            key="c"
            label="Postal & City"
            value={[s.postalCode.trim(), s.city.trim()].filter(Boolean).join(" ") || NOT_PROVIDED}
          />,
          <InfoRow key="g" label="Gate Code" value={s.gateCode.trim() || NOT_PROVIDED} />,
        ]}
      />

      <View style={tw`h-5`} />

      <SectionTitle title="Pool Specifications" onEdit={() => editSection("/(auth)/pool-specifications")} />
      <View style={tw`h-2`} />
      <FieldsCard
        rows={[
          <InfoRow key="t" label="Type" value={pretty(s.selectedPoolType)} />,
          <InfoRow key="v" label="Approx. Volume" value={litres > 0 ? `${litres.toLocaleString("en-GB")} L` : NOT_PROVIDED} />,
          <InfoRow
            key="d"
            label="Dimensions (LxWxD)"
            value={
              hasDimensions
                ? `${s.length.trim() || "?"} × ${s.width.trim() || "?"} × ${s.depth.trim() || "?"} m`
                : NOT_PROVIDED
            }
          />,
          <InfoRow key="w" label="Water Treatment" value={pretty(s.selectedWaterTreatment)} />,
        ]}
      />

      <View style={tw`h-5`} />

      <SectionTitle title="Shape & Outline" onEdit={() => editSection("/(auth)/pool-shape")} />
      <View style={tw`h-2`} />
      <FieldsCard
        rows={[
          <InfoRow key="o" label="Selected Outline" value={shape} />,
          <InfoRow key="f" label="Finish Material" value={pretty(s.selectedSurfaceFinish)} />,
        ]}
      />

      <View style={tw`h-5`} />

      <SectionTitle title="Equipment & Photos" onEdit={() => editSection("/(auth)/pool-photos")} />
      <View style={tw`h-2`} />
      <View style={tw`w-full p-[14px] bg-white rounded-xl border border-nav-line`}>
        <View style={tw`flex-row items-center flex-wrap`}>
          {s.poolPhotos.map((uri, index) => (
            <Image
              key={`${uri}-${index}`}
              source={{ uri: assetUrl(uri) }}
              contentFit="cover"
              style={tw`w-14 h-14 rounded-xl mr-2 mb-1`}
            />
          ))}
          <AppText weight="medium" cls="flex-1 text-xs text-muted">
            {s.poolPhotos.length
              ? `${s.poolPhotos.length} site photo${s.poolPhotos.length > 1 ? "s" : ""} attached for technician`
              : "No photos added"}
          </AppText>
        </View>
        <View style={tw`h-2`} />
        <AppText cls="text-[13px] text-ink-dark leading-[18.2px]">
          <AppText weight="bold" cls="text-[13px] text-ink-dark">
            Installed equipment:
          </AppText>{" "}
          {equipment.length ? `${equipment.join(", ")}.` : NOT_PROVIDED}
        </AppText>
        {s.equipmentNotes.trim() ? (
          <>
            <View style={tw`h-1`} />
            <AppText cls="text-[13px] text-ink-dark leading-[18.2px]">
              <AppText weight="bold" cls="text-[13px] text-ink-dark">
                Notes:
              </AppText>{" "}
              {s.equipmentNotes.trim()}
            </AppText>
          </>
        ) : null}
      </View>

      <View style={tw`h-5`} />

      {/* Website's "once you submit" banner */}
      <View style={tw`flex-row items-center p-[14px] rounded-2xl bg-[#EEF5FF] border border-[#D5E5FB]`}>
        <FlutterIcon name="check_circle" size={22} color={colors.primary} />
        <View style={tw`w-3`} />
        <AppText weight="medium" cls="flex-1 text-[13px] text-ink-dark">
          Once you submit, our team reviews your details and emails you as soon as your account is active.
        </AppText>
      </View>

      <View style={tw`h-7`} />

      <PrimaryButton text="Submit for review" onPress={submitForReview} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
