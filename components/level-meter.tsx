import { LEVEL_IDS, type Level } from "@/lib/problems/options";

/** レベルを5本の棒で表す。文字の「Lv.」と並べて使う */
export function LevelMeter({ level }: { level: Level }) {
  return (
    <span aria-hidden="true" className="flex items-end gap-0.5">
      {LEVEL_IDS.map((id) => (
        <span
          key={id}
          style={{ height: 4 + id * 2 }}
          className={`w-1 rounded-[1px] ${id <= level ? "bg-current" : "bg-current/25"}`}
        />
      ))}
    </span>
  );
}
