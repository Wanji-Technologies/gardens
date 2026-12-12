'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type SyntheticEvent } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'

type GalleryImage = {
  id: string
  url: string
  caption: string | null
}

function getImageLabel(caption: string | null, index: number, tenantName: string) {
  const trimmedCaption = caption?.trim()
  return trimmedCaption && !/\.[a-z0-9]{2,5}$/i.test(trimmedCaption)
    ? trimmedCaption
    : `Photo ${index + 1} at ${tenantName}`
}

export default function PhotoGallery({
  images,
  tenantName,
}: {
  images: GalleryImage[]
  tenantName: string
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const activeImage = activeIndex === null ? null : images[activeIndex]

  useEffect(() => {
    const dialog = dialogRef.current
    if (activeIndex !== null && dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [activeIndex])

  function openImage(index: number, trigger: HTMLButtonElement) {
    triggerRef.current = trigger
    setActiveIndex(index)
    setZoom(1)
  }

  function closeViewer() {
    if (dialogRef.current?.open) {
      dialogRef.current.close()
    }
    setActiveIndex(null)
    setZoom(1)
    requestAnimationFrame(() => {
      if (triggerRef.current?.isConnected) {
        triggerRef.current.focus()
      }
    })
  }

  function handleDialogClose() {
    setActiveIndex(null)
    setZoom(1)
    if (triggerRef.current?.isConnected) {
      triggerRef.current.focus()
    }
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      closeViewer()
    }
  }

  function handleDialogCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    closeViewer()
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (activeIndex === null) return

    if (event.key === 'Escape') {
      event.preventDefault()
      closeViewer()
    } else if (event.key === 'ArrowLeft' && activeIndex > 0) {
      event.preventDefault()
      setActiveIndex(activeIndex - 1)
      setZoom(1)
    } else if (event.key === 'ArrowRight' && activeIndex < images.length - 1) {
      event.preventDefault()
      setActiveIndex(activeIndex + 1)
      setZoom(1)
    }
  }

  const imageLabel = activeImage && activeIndex !== null
    ? getImageLabel(activeImage.caption, activeIndex, tenantName)
    : ''

  return (
    <section id="gallery" className="mx-auto max-w-6xl scroll-mt-32 px-6 py-16 md:py-20">
      <h2 className="mb-10 text-center text-3xl font-bold text-gray-900">Photo Gallery</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {images.map((image, index) => {
          const accessibleName = `Open ${getImageLabel(image.caption, index, tenantName)}`

          return (
            <button
              key={image.id}
              type="button"
              aria-label={accessibleName}
              aria-haspopup="dialog"
              onClick={(event) => openImage(index, event.currentTarget)}
              className="group relative aspect-square w-full overflow-hidden rounded-xl bg-gray-200 shadow-sm focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-green-700"
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, (min-width: 640px) 50vw, 50vw"
                unoptimized
                loading="lazy"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span aria-hidden="true" className="absolute inset-0 flex items-end justify-end bg-black/0 p-3 transition-colors group-hover:bg-black/15 group-focus-visible:bg-black/15">
                <span className="rounded-full bg-white/95 p-2 text-gray-900 shadow">
                  <ZoomIn className="h-5 w-5" />
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="photo-viewer-title"
        onClose={handleDialogClose}
        onCancel={handleDialogCancel}
        onClick={handleBackdropClick}
        onKeyDown={handleDialogKeyDown}
        className="m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-6xl overflow-hidden rounded-2xl border border-white/10 bg-gray-950 p-0 text-white shadow-2xl backdrop:bg-black/90 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)]"
      >
        {activeImage && activeIndex !== null && (
          <div className="flex max-h-[calc(100dvh-1rem)] flex-col sm:max-h-[calc(100dvh-2rem)]">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-3 py-2 sm:px-5 sm:py-3">
              <div className="min-w-0">
                <h3 id="photo-viewer-title" className="truncate text-sm font-semibold sm:text-base">
                  {imageLabel}
                </h3>
                <p className="text-xs text-gray-400 sm:text-sm">
                  {activeIndex + 1} of {images.length} · {tenantName}
                </p>
              </div>
              <button
                type="button"
                onClick={closeViewer}
                aria-label="Close image viewer"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-black p-2 sm:p-4">
              <div className="relative h-[65vh] min-h-60 max-h-[48rem] w-full">
                <Image
                  src={activeImage.url}
                  alt={imageLabel}
                  fill
                  sizes="100vw"
                  unoptimized
                  loading="eager"
                  className="object-contain transition-transform duration-150"
                  style={{ transform: `scale(${zoom})` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 px-2 py-2 sm:gap-3 sm:px-4">
              <button
                type="button"
                onClick={() => {
                  if (activeIndex > 0) {
                    setActiveIndex(activeIndex - 1)
                    setZoom(1)
                  }
                }}
                aria-disabled={activeIndex === 0}
                aria-label="Previous photo"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm font-medium hover:bg-white/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                <span className="hidden sm:inline">Previous</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (zoom > 1) setZoom((current) => Math.max(1, current - 0.25))
                }}
                aria-disabled={zoom <= 1}
                aria-label="Zoom out"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
              >
                <ZoomOut className="h-5 w-5" aria-hidden="true" />
              </button>
              <output aria-live="polite" aria-label="Zoom level" className="min-w-12 text-center text-sm tabular-nums">
                {Math.round(zoom * 100)}%
              </output>
              <button
                type="button"
                onClick={() => setZoom((current) => Math.min(3, current + 0.25))}
                aria-disabled={zoom >= 3}
                aria-label="Zoom in"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
              >
                <ZoomIn className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (zoom !== 1) setZoom(1)
                }}
                aria-disabled={zoom === 1}
                aria-label="Reset zoom"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeIndex < images.length - 1) {
                    setActiveIndex(activeIndex + 1)
                    setZoom(1)
                  }
                }}
                aria-disabled={activeIndex === images.length - 1}
                aria-label="Next photo"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm font-medium hover:bg-white/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
