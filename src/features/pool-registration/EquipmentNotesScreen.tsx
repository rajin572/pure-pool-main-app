import { View } from "react-native";
import tw from "@/lib/tailwind";
import { CheckRow, FieldLabel, PageShell, PrimaryButton, TextArea } from "./components";
import { continueFromEquipmentNotes, EQUIPMENT_CHECKLIST, setEquipmentNotes, toggleEquipment, usePoolRegistration } from "./store";

export default function EquipmentNotesScreen() {
  const s = usePoolRegistration();

  return (
    <PageShell
      step={5}
      title="Equipment notes"
      subtitle="Any known pump models, filter types, heating systems, or chlorinator details."
    >
      <View style={tw`h-5`} />

      <FieldLabel text="Equipment details (optional)" />
      <View style={tw`h-[6px]`} />
      <TextArea
        value={s.equipmentNotes}
        onChangeText={setEquipmentNotes}
        hint="e.g. AstralPool 1HP pump, sand filter, electric heat pump, automatic pool cover…"
        height={120}
      />

      <View style={tw`h-5`} />

      <FieldLabel text="Quick equipment checklist:" />
      <View style={tw`h-2`} />
      <View style={tw`gap-[10px]`}>
        {EQUIPMENT_CHECKLIST.map((item) => (
          <CheckRow key={item.key} text={item.text} checked={s[item.key]} onPress={() => toggleEquipment(item.key)} />
        ))}
      </View>

      <View style={tw`h-7`} />

      <PrimaryButton text="Review Registration" onPress={continueFromEquipmentNotes} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
