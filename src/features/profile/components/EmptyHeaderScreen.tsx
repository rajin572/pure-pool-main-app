import SubScreen from "./SubScreen";

/** Port of widgets/empty_header_screen.dart (header only, content comes with the real design). */
export default function EmptyHeaderScreen({ title }: { title: string }) {
  return <SubScreen title={title} />;
}
