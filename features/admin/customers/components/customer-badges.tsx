import { Badge } from "@/components/ui/badge";

import { type Segment, SEGMENT_LABELS } from "../segments";

const segmentTone = { vip: "accent", "at-risk": "warning", new: "info" } as const;

/** Computed segments first (colored), then manual tags (neutral). */
export function CustomerBadges({ segments, tags }: { segments: Segment[]; tags: string[] }) {
  // A manual "VIP" tag next to the computed VIP segment would say the same thing twice.
  const shown = new Set(segments.map((segment) => SEGMENT_LABELS[segment].toLowerCase()));
  const extraTags = tags.filter((tag) => !shown.has(tag.toLowerCase()));
  if (segments.length === 0 && extraTags.length === 0) return <span className="text-ink-muted">None</span>;
  return (
    <ul className="flex flex-wrap gap-1" aria-label="Segments and tags">
      {segments.map((segment) => (
        <li key={segment}>
          <Badge tone={segmentTone[segment]}>{SEGMENT_LABELS[segment]}</Badge>
        </li>
      ))}
      {extraTags.map((tag) => (
        <li key={tag}>
          <Badge>{tag}</Badge>
        </li>
      ))}
    </ul>
  );
}
