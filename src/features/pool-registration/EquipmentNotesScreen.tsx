import { View } from "react-native";
import tw from "@/lib/tailwind";
import { PageShell, PrimaryButton, TextArea } from "./components";
import { continueFromEquipmentNotes, setEquipmentNotes, usePoolRegistration } from "./store";

export default function EquipmentNotesScreen() {
  const s = usePoolRegistration();

  return (
    <PageShell
      step={5}
      title="Equipment notes"
      subtitle="Any known pump models, filter types, heating systems, or chlorinator details."
    >
      <View style={tw`h-5`} />

      <TextArea
        value={s.equipmentNotes}
        onChangeText={setEquipmentNotes}
        hint="e.g. AstralPool 1HP pump, sand filter, electric heat pump, automatic pool cover... (optional)"
        height={120}
      />

      <View style={tw`h-7`} />

      <PrimaryButton text="Review Registration" onPress={continueFromEquipmentNotes} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
