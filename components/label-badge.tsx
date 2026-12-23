import { LevelMeter } from "@/components/level-meter";
import { type Language, LANGUAGES, type Level } from "@/lib/problems/options";

/** 正解して獲得した、言語とレベルのラベル */
export function LabelBadge({ language, level }: { language: Language; level: Level }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium">
      {LANGUAGES[language].name} Lv.{level}
      <LevelMeter level={level} />
    </span>
  );
}
