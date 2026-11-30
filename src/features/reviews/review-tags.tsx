import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MAX_TAG_LENGTH, MAX_TAGS, normalizeTags } from "./review-data"
import type { ReviewCopy } from "./review-copy"

interface ReviewTagsProps {
  tags: string[]
  pending: string
  onPendingChange: (value: string) => void
  onChange: (tags: string[]) => void
  copy: ReviewCopy
}

export function ReviewTags({ tags, pending, onPendingChange, onChange, copy }: ReviewTagsProps) {
  function addTag() {
    if (!pending.trim()) return
    const next = normalizeTags([...tags, pending])
    if (next.length > MAX_TAGS) return
    onChange(next)
    onPendingChange("")
  }
  return (
    <div className="space-y-2">
      <label htmlFor="review-tag" className="text-sm font-semibold">{copy.tagsLabel} <span className="font-normal text-muted-foreground">{copy.optional}</span></label>
      <div className="flex gap-2">
        <input id="review-tag" className="review-input min-w-0 flex-1" value={pending} maxLength={MAX_TAG_LENGTH} aria-describedby="tag-help" placeholder={copy.tagPlaceholder} onChange={(event) => onPendingChange(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter") { event.preventDefault(); addTag() }
        }} />
        <Button type="button" variant="outline" disabled={!pending.trim() || tags.length >= MAX_TAGS} onClick={addTag}>{copy.addTag}</Button>
      </div>
      <p id="tag-help" className="text-xs text-muted-foreground">{copy.tagHelp}</p>
      <ul className="flex flex-wrap gap-2" aria-label={copy.tagsListLabel}>
        {tags.map((tag) => (
          <li key={tag.toLowerCase()} className="inline-flex max-w-full items-center gap-1 rounded-full bg-selected py-0.5 ps-3 pe-0.5 text-sm font-medium text-primary">
            <span className="min-w-0 [overflow-wrap:anywhere]">{tag}</span>
            <button type="button" aria-label={copy.removeTag(tag)} className="grid size-8 shrink-0 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-ring" onClick={() => onChange(tags.filter((item) => item !== tag))}><X aria-hidden="true" className="size-3" /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}
