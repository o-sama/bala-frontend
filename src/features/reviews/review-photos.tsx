import { useEffect, useRef, useState } from "react"
import { ImagePlus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MAX_PHOTOS, PHOTO_TYPES, ReviewError, toReviewErrorCode, validatePhotoFiles, type ReviewErrorCode, type ReviewPhoto } from "./review-data"
import type { ReviewCopy } from "./review-copy"
import { Notice } from "@/components/bala/notice"

export function PhotoPreview({ photo, alt }: { photo: ReviewPhoto; alt: string }) {
  const imageRef = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const objectUrl = URL.createObjectURL(photo.blob)
    const image = imageRef.current
    if (image) image.src = objectUrl
    return () => { image?.removeAttribute("src"); URL.revokeObjectURL(objectUrl) }
  }, [photo.blob])
  return <img ref={imageRef} alt={alt} className="aspect-square w-full rounded-xl object-cover" loading="lazy" />
}

async function readPhoto(file: File): Promise<ReviewPhoto> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return { id: crypto.randomUUID(), blob: file }
  } catch (cause) {
    throw new ReviewError("photoUnreadable", { cause })
  } finally {
    URL.revokeObjectURL(url)
  }
}

interface ReviewPhotosProps {
  photos: ReviewPhoto[]
  onChange: (photos: ReviewPhoto[]) => void
  onBusyChange: (busy: boolean) => void
  copy: ReviewCopy
}

export function ReviewPhotos({ photos, onChange, onBusyChange, copy }: ReviewPhotosProps) {
  const [error, setError] = useState<ReviewErrorCode | null>(null)
  const [busy, setBusy] = useState(false)
  async function addPhotos(files: File[]) {
    setError(null)
    const validation = validatePhotoFiles(files, photos.length)
    if (validation) { setError(validation); return }
    setBusy(true)
    onBusyChange(true)
    try {
      const newPhotos = await Promise.all(files.map(readPhoto))
      onChange([...photos, ...newPhotos])
    } catch (cause) {
      setError(toReviewErrorCode(cause, "photoUnreadable"))
    } finally {
      setBusy(false)
      onBusyChange(false)
    }
  }
  return (
    <div className="space-y-3">
      <div><label htmlFor="review-photos" className="text-sm font-semibold">{copy.photosLabel} <span className="font-normal text-muted-foreground">{copy.optional}</span></label><p id="photo-help" className="mt-1 text-xs text-muted-foreground">{copy.photoHelp}</p></div>
      <label className={`focus-within:ring-2 focus-within:ring-ring flex min-h-24 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/50 p-4 text-sm font-semibold text-primary transition-colors hover:bg-muted ${busy ? "opacity-50" : ""}`}>
        <ImagePlus className="size-5" aria-hidden="true" />{busy ? copy.readingPhotos : copy.addPhotos}
        <input id="review-photos" className="sr-only" type="file" accept={PHOTO_TYPES.join(",")} multiple disabled={busy || photos.length >= MAX_PHOTOS} aria-describedby="photo-help" onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ""
          if (files.length) void addPhotos(files)
        }} />
      </label>
      {error && <Notice tone="danger">{copy.errors[error]}</Notice>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {photos.map((photo, index) => (
          <div key={photo.id} className="relative">
            <PhotoPreview photo={photo} alt={copy.photoAlt(index + 1)} />
            <Button type="button" size="icon" variant="outline" disabled={busy} aria-label={copy.removePhoto(index + 1)} className="absolute end-1 top-1 size-7 rounded-full" onClick={() => onChange(photos.filter((item) => item.id !== photo.id))}><X className="size-3" /></Button>
          </div>
        ))}
      </div>
    </div>
  )
}
