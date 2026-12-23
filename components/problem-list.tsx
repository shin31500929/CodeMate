import Link from "next/link";
import { LevelMeter } from "@/components/level-meter";
import { type Language, LANGUAGES, type Level } from "@/lib/problems/options";

type Props = {
  problems: {
    id: string;
    title: string;
    language: Language;
    level: Level;
    solved: boolean;
  }[];
};

export function ProblemList({ problems }: Props) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {problems.map((problem) => (
        <li key={problem.id}>
          <Link
            href={`/problems/${problem.id}`}
            className="group flex flex-col gap-1.5 py-3"
          >
            <span className="leading-6 font-medium underline-offset-4 wrap-anywhere group-hover:underline">
              {problem.title}
            </span>
            <span className="flex items-center gap-2 text-sm text-muted">
              {LANGUAGES[problem.language].name} Lv.{problem.level}
              <LevelMeter level={problem.level} />
              {problem.solved && <span className="text-success">正解済み</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
