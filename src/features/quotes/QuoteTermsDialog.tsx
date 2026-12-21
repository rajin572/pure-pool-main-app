import { ScrollView, View, useWindowDimensions } from "react-native";
import type { QuoteTerms } from "@/api/quoteTypes";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import DialogShell from "@/features/profile/components/DialogShell";
import tw from "@/lib/tailwind";

/** The service terms sent with the quote, in the company's own wording (Spanish), same text as in the quote PDF. */
export default function QuoteTermsDialog({ terms, onClose }: { terms: QuoteTerms; onClose: () => void }) {
  const { height } = useWindowDimensions();
  return (
    <DialogShell visible onDismiss={onClose}>
      <View style={tw`pt-6 px-5 pb-5`}>
        <AppText weight="bold" cls="text-xl text-ink">
          Terms and conditions
        </AppText>
        <ScrollView style={[tw`mt-3`, { maxHeight: height * 0.55 }]}>
          {terms.clauses.map((clause) => (
            <View key={clause.title} style={tw`mb-3`}>
              <AppText weight="bold" cls="text-sm text-ink">
                {clause.title}
              </AppText>
              {clause.paragraphs.map((text) => (
                <AppText key={text} weight="medium" cls="text-[13px] text-body mt-1">
                  {text}
                </AppText>
              ))}
            </View>
          ))}
        </ScrollView>
        <View style={tw`mt-3`}>
          <GradientButton text="Close" height={46} onPress={onClose} />
        </View>
      </View>
    </DialogShell>
  );
}
