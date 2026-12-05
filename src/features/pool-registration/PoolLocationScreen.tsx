import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { autocompleteAddress, getPlaceDetails, newSessionToken, PLACES_ENABLED, type PlaceSuggestion } from "@/lib/places";
import tw from "@/lib/tailwind";
import { FieldLabel, InputField, PageShell, PrimaryButton, TextArea } from "./components";
import {
  applyPickedPlace,
  continueFromPoolLocation,
  setAccessNotes,
  setAddress,
  setCity,
  setGateCode,
  setPostalCode,
  usePoolRegistration,
} from "./store";

/**
 * Pool address input with Google Places suggestions (debounced 300 ms). Picking one fills address, postal code and
 * city and keeps its coordinates; typing by hand still works and sends no coordinates. Without a key, or when a
 * call fails, it is just the plain input.
 */
function AddressField() {
  const s = usePoolRegistration();
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [query, setQuery] = useState("");
  const session = useRef(newSessionToken());

  useEffect(() => {
    if (!PLACES_ENABLED) return;
    if (query.trim().length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      const found = await autocompleteAddress(query, session.current, ctrl.signal);
      if (!ctrl.signal.aborted) setSuggestions(found);
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const onChange = (v: string) => {
    setAddress(v);
    setQuery(v);
    if (v.trim().length < 3) setSuggestions([]);
  };

  const pick = async (item: PlaceSuggestion) => {
    setQuery("");
    setSuggestions([]);
    const details = await getPlaceDetails(item.placeId, session.current);
    session.current = newSessionToken(); // the session ends with the details call
    if (details) applyPickedPlace(details);
    else setAddress(item.main); // details failed: keep the plain text, no coordinates
  };

  return (
    <View>
      <InputField value={s.address} onChangeText={onChange} hint="Enter Pool Address" error={s.addressError} />
      {suggestions.length > 0 ? (
        <View style={tw`mt-1 bg-white rounded-xl border border-line overflow-hidden`}>
          {suggestions.map((item, i) => (
            <Pressable key={item.placeId} onPress={() => pick(item)} style={tw`px-4 py-3 ${i > 0 ? "border-t border-line" : ""}`}>
              <Text style={tw`text-sm text-ink-dark`} numberOfLines={1}>
                {item.main}
              </Text>
              {item.secondary ? (
                <Text style={tw`text-xs text-muted mt-0.5`} numberOfLines={1}>
                  {item.secondary}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      {PLACES_ENABLED && !s.coords && s.address.trim().length > 0 && suggestions.length === 0 ? (
        <Text style={tw`mt-1 pl-1 text-xs text-muted`}>Pick a suggestion so our technicians can find the pool faster</Text>
      ) : null}
    </View>
  );
}

export default function PoolLocationScreen() {
  const s = usePoolRegistration();

  return (
    <PageShell step={1} title="Pool location" subtitle="Where is the pool we'll be looking after?">
      <View style={tw`h-5`} />

      <FieldLabel text="Pool Address" />
      <View style={tw`h-[6px]`} />
      <AddressField />

      <View style={tw`h-[14px]`} />

      <View style={tw`flex-row items-start`}>
        <View style={tw`flex-1`}>
          <FieldLabel text="Postal Code" />
          <View style={tw`h-[6px]`} />
          <InputField value={s.postalCode} onChangeText={setPostalCode} hint="e.g. 28223" keyboardType="number-pad" />
        </View>
        <View style={tw`w-3`} />
        <View style={tw`flex-1`}>
          <FieldLabel text="City / Province" />
          <View style={tw`h-[6px]`} />
          <InputField value={s.city} onChangeText={setCity} hint="e.g. Pozuelo de Alarcón, Madrid" />
        </View>
      </View>

      <View style={tw`h-[14px]`} />

      <FieldLabel text="Gate Code / Entry Instructions" />
      <View style={tw`h-[6px]`} />
      <InputField value={s.gateCode} onChangeText={setGateCode} hint="e.g. Side gate code is 4920, or ring bell at intercom" />

      <View style={tw`h-[14px]`} />

      <FieldLabel text="Access Notes for Your Certified Technician" />
      <View style={tw`h-[6px]`} />
      <TextArea
        value={s.accessNotes}
        onChangeText={setAccessNotes}
        hint="e.g. The water meter and pump room are around the back garden. Dog will be kept inside on visit days."
        height={110}
      />

      <View style={tw`h-7`} />

      <PrimaryButton text="Continue" onPress={continueFromPoolLocation} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
