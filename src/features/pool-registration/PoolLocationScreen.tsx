import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, Text, useWindowDimensions, View } from "react-native";
import { autocompleteAddress, getPlaceDetails, newSessionToken, PLACES_ENABLED, type PlaceSuggestion } from "@/lib/places";
import tw, { colors } from "@/lib/tailwind";
import { ErrorText, FLUTTER_RED, FieldLabel, InputField, PageShell, PrimaryButton, TextArea } from "./components";
import {
  applyPickedPlace,
  cityOptions,
  continueFromPoolLocation,
  setAccessInstructions,
  setAddress,
  setCity,
  setPostalCode,
  usePoolRegistration,
} from "./store";
import FlutterIcon from "@/components/ui/FlutterIcon";

const MENU_ITEM_HEIGHT = 48;

/** Flutter DropdownButton(hint 'Select City') in a 48px bordered container. */
function CityDropdown() {
  const s = usePoolRegistration();
  const boxRef = useRef<View>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; w: number } | null>(null);
  const { height: screenH } = useWindowDimensions();

  const open = () => {
    boxRef.current?.measureInWindow((x, y, w) => setMenu({ x, y, w }));
  };

  // Flutter lays the menu out so the selected item (or the first one) sits over the button.
  // Measured against the Flutter build: the menu has 8px vertical padding and is 7px wider than the field.
  const MENU_PAD = 8;
  const selectedIndex = Math.max(0, cityOptions.indexOf(s.selectedCity));
  const menuHeight = cityOptions.length * MENU_ITEM_HEIGHT + MENU_PAD * 2;
  let top = menu ? menu.y - selectedIndex * MENU_ITEM_HEIGHT - MENU_PAD : 0;
  top = Math.max(8, Math.min(top, screenH - menuHeight - 8));

  return (
    <View>
      <Pressable
        ref={boxRef}
        onPress={open}
        style={[tw`h-12 px-4 bg-white rounded-xl border flex-row items-center`, { borderColor: s.cityError ? FLUTTER_RED : colors.line }]}
      >
        <Text style={tw`flex-1 text-sm ${s.selectedCity ? "text-ink-dark" : "text-placeholder"}`} numberOfLines={1}>
          {s.selectedCity || "Select City"}
        </Text>
        <FlutterIcon name="keyboard-arrow-down" size={24} color={colors.body} />
      </Pressable>
      <ErrorText text={s.cityError} />

      <Modal visible={menu !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMenu(null)}>
        <Pressable style={tw`flex-1`} onPress={() => setMenu(null)}>
          {menu ? (
            <View
              style={[
                // M3 menu surface of ColorScheme.fromSeed(0xFFF5E6F3), sampled from the Flutter build
                tw`absolute bg-[#FFF7FB] rounded-[4px] py-2`,
                { left: menu.x, top, width: menu.w + 7 },
                { shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
              ]}
            >
              {cityOptions.map((city) => (
                <Pressable
                  key={city}
                  onPress={() => {
                    setCity(city);
                    setMenu(null);
                  }}
                  style={[tw`px-4 justify-center`, { height: MENU_ITEM_HEIGHT }]}
                >
                  <Text style={tw`text-sm text-ink-dark`}>{city}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
}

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
    <PageShell step={1} title="Pool location">
      <View style={tw`h-5`} />

      <FieldLabel text="Pool Address" />
      <View style={tw`h-[6px]`} />
      <AddressField />

      <View style={tw`h-[14px]`} />

      <View style={tw`flex-row items-start`}>
        <View style={tw`flex-1`}>
          <FieldLabel text="City" />
          <View style={tw`h-[6px]`} />
          <CityDropdown />
        </View>
        <View style={tw`w-3`} />
        <View style={tw`flex-1`}>
          <FieldLabel text="Postal Code" />
          <View style={tw`h-[6px]`} />
          <InputField
            value={s.postalCode}
            onChangeText={setPostalCode}
            hint="Enter Postal Code"
            error={s.postalCodeError}
            keyboardType="number-pad"
          />
        </View>
      </View>

      <View style={tw`h-[14px]`} />

      <FieldLabel text="Access instructions" />
      <View style={tw`h-[6px]`} />
      <TextArea
        value={s.accessInstructions}
        onChangeText={setAccessInstructions}
        hint="Access instructions (e.g. gate code, key under mat, dog on premises...)"
        height={110}
      />

      <View style={tw`h-7`} />

      <PrimaryButton text="Continue" onPress={continueFromPoolLocation} loading={s.isLoading} />

      <View style={tw`h-8`} />
    </PageShell>
  );
}
