import { StageMark } from "@/components/StageMark";
import { displayTitle, stageLabel } from "@/data/records";
import type { DevelopmentRecord } from "@/data/types";

interface Props {
  records: DevelopmentRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function SiteList({ records, selectedId, onSelect }: Props) {
  return (
    <ul className="divide-y divide-border">
      {records.map((r) => {
        const selected = r.id === selectedId;
        return (
          <li key={r.id}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(r.id)}
              className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent ${
                selected ? "bg-accent" : ""
              }`}
            >
              <StageMark stage={r.classification} small />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{displayTitle(r)}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {stageLabel(r.classification)}
                  {selected ? " · Selected" : ""}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function StageLegend() {
  return (
    <ul
      aria-label="Marker key"
      className="flex flex-wrap gap-x-4 gap-y-1.5 px-4 py-2.5 text-xs text-muted-foreground"
    >
      <li className="flex items-center gap-2">
        <StageMark stage="proposal" small /> Proposal
      </li>
      <li className="flex items-center gap-2">
        <StageMark stage="active" small /> Active development
      </li>
      <li className="flex items-center gap-2">
        <StageMark stage={undefined} small /> Not classified
      </li>
    </ul>
  );
}
