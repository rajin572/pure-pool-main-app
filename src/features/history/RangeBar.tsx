import { useState } from "react";
import { View } from "react-native";
import tw from "@/lib/tailwind";
import type { ChemistryReading } from "./chemistryReading";

const MARKER_WIDTH = 3;

/** Port of _RangeBar: grey track + green optimal zone + marker with two drop shadows. */
export default function RangeBar({ reading }: { reading: ChemistryReading }) {
  const [w, setW] = useState(0);
  const span = reading.max - reading.min;
  const f = (v: number) => Math.min(1, Math.max(0, (v - reading.min) / span));
  const markerColor = reading.status === "low" ? "#EF9A3C" : "#1B1C1C";

  const marker = (shadowBlur: number) => ({
    position: "absolute" as const,
    left: f(reading.value) * w - MARKER_WIDTH / 2,
    top: 0,
    width: MARKER_WIDTH,
    height: 22,
    borderRadius: 1,
    backgroundColor: markerColor,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: shadowBlur / 2,
    shadowOffset: { width: 0, height: 2 },
  });

  return (
    <View style={tw`h-4`} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {/* Track */}
      <View style={tw`absolute left-0 right-0 top-1 h-[14px] bg-line rounded`} />
      {/* Optimal zone */}
      <View
        style={[
          tw`absolute top-1 h-[14px] bg-success rounded-sm`,
          { left: f(reading.optimalMin) * w, width: (f(reading.optimalMax) - f(reading.optimalMin)) * w },
        ]}
      />
      {/* Current value marker (two stacked shadows, like the two BoxShadows in Flutter) */}
      <View style={marker(2)} />
      <View style={marker(3)} />
    </View>
  );
}
