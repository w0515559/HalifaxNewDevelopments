import type { Classification } from "@/data/types";

const LETTER = { proposal: "P", active: "A", unclassified: "?" } as const;

/** Stage symbol: a different shape and letter per stage, so colour is never the only cue. */
export function StageMark({ stage, small }: { stage: Classification | undefined; small?: boolean }) {
  const key = stage ?? "unclassified";
  return (
    <span
      aria-hidden="true"
      className={`hdm-marker hdm-marker--${key}${small ? " hdm-marker--small" : ""}`}
    >
      <span>{LETTER[key]}</span>
    </span>
  );
}
