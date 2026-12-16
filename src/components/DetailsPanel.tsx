import { ExternalLink, Info, TriangleAlert, X } from "lucide-react";
import type { ReactNode, Ref } from "react";

import { StageMark } from "@/components/StageMark";
import {
  AVAILABILITY_NOTICE,
  PROPOSAL_NOTICE,
  displayTitle,
  formatCheckDate,
  stageLabel,
} from "@/data/records";
import type { DevelopmentRecord } from "@/data/types";

interface Props {
  record: DevelopmentRecord;
  headingRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

export function DetailsPanel({ record, headingRef, onClose }: Props) {
  const sample = record.isSample;
  const title = displayTitle(record);

  return (
    <section aria-labelledby="site-details-heading" className="px-4 pb-5 pt-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          {sample && (
            <p className="mb-1.5 inline-block rounded-sm bg-demo px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-demo-foreground">
              Sample record · fictional
            </p>
          )}
          <h2
            id="site-details-heading"
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-lg font-semibold leading-snug"
          >
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close site details"
          className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-card hover:bg-accent"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <dl className="mt-3 space-y-3">
        <Field label="Site location">{record.location}</Field>
        {record.address && record.address !== title && (
          <Field label="Street address">{record.address}</Field>
        )}
        {record.description && <Field label="Description">{record.description}</Field>}
      </dl>

      <div className="mt-4 rounded-lg border border-border bg-card p-3">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {sample ? "Sample status (fictional, not reported by HRM)" : "Status reported by HRM"}
        </p>
        <p className="mt-1 text-base font-semibold" data-testid="reported-status">
          {record.reportedStatus}
        </p>
        <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <StageMark stage={record.classification} small />
          <span>
            {sample ? "Sample classification" : "Team classification"}:{" "}
            <span className="font-semibold text-foreground">{stageLabel(record.classification)}</span>
          </span>
        </p>

        <ul className="mt-3 space-y-2">
          {record.classification === "proposal" && (
            <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-md border border-notice-border bg-notice p-2.5 text-sm font-medium text-notice-foreground">
              <TriangleAlert className="mt-0.5 size-4" aria-hidden="true" />
              <span>{PROPOSAL_NOTICE}</span>
            </li>
          )}
          <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-md border border-notice-border bg-notice p-2.5 text-sm font-medium text-notice-foreground">
            <Info className="mt-0.5 size-4" aria-hidden="true" />
            <span>{AVAILABILITY_NOTICE}</span>
          </li>
        </ul>
      </div>

      <dl className="mt-4">
        <Field label="Last checked by the team">
          {record.lastChecked ? (
            <>
              <time dateTime={record.lastChecked} className="font-semibold">
                {formatCheckDate(record.lastChecked)}
              </time>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                The date a teammate last confirmed this record against HRM. It is not today's date, and
                HRM may have updated the record on a different day.
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">
              Not checked. Sample records are fictional and have no verification date.
            </span>
          )}
        </Field>
      </dl>

      <div className="mt-4">
        {record.sourceUrl ? (
          <a
            href={record.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            View original HRM record
            <ExternalLink className="size-4" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <>
            <button
              type="button"
              aria-disabled="true"
              aria-describedby="source-disabled-reason"
              className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted px-4 text-sm font-semibold text-muted-foreground"
            >
              View original HRM record
              <ExternalLink className="size-4" aria-hidden="true" />
            </button>
            <p id="source-disabled-reason" className="mt-1.5 text-xs text-muted-foreground">
              Link disabled: this is a fictional sample record, so there is no HRM record to open.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
