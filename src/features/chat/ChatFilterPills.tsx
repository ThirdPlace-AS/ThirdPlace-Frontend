// The pill row under the Chat search (0459): the shared `FilterPills` row
// (extracted in 0460, Varsler uses the same one) over the chat filters.
import { FilterPills } from "@/components/ui";

import type { ChatFilter, ChatFilterKey } from "./chatFilters";

export function ChatFilterPills({
  pills,
  value,
  onChange,
}: {
  pills: readonly ChatFilter[];
  value: ChatFilterKey;
  onChange: (key: ChatFilterKey) => void;
}) {
  // Small pills (user 2026-12-25: «make the pills in the chat page
  // smaller»), so the filters sit under the search, not beside the chats.
  return (
    <FilterPills pills={pills} value={value} onChange={onChange} size="sm" />
  );
}
