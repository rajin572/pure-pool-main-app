import { View } from "react-native";
import { GradientView } from "@/components/ui/Gradient";
import tw from "@/lib/tailwind";

/** Port of feature/authentication/screen/step_progress_indicator.dart (currentStep is 1-indexed). */
export default function StepProgressIndicator({ currentStep, totalSteps = 5 }: { currentStep: number; totalSteps?: number }) {
  return (
    <View style={tw`flex-row`}>
      {Array.from({ length: totalSteps }).map((_, index) => {
        const done = index + 1 <= currentStep;
        const style = [tw`flex-1 h-3 rounded-[7px]`, index === totalSteps - 1 ? null : tw`mr-[5px]`];
        return done ? <GradientView key={index} style={style} /> : <View key={index} style={[...style, tw`bg-line`]} />;
      })}
    </View>
  );
}
