'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'

type GalleryImage = {
  id: string
  url: string
}

export default function HeroSlideshow({ images }: { images: GalleryImage[] }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const currentIndex = images.length > 0 ? activeIndex % images.length : 0

  useEffect(() => {
    if (images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % images.length)
    }, 5000)

    return () => window.clearInterval(intervalId)
  }, [images.length])

  if (images.length === 0) {
    return <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 to-black/60" aria-hidden="true" />
  }

  return (
    <div className="pointer-events-none absolute inset-0">
      {images.map((image, index) => (
        <Image
          key={image.id}
          src={image.url}
          alt=""
          fill
          sizes="100vw"
          loading={index === currentIndex ? 'eager' : 'lazy'}
          unoptimized
          aria-hidden="true"
          className={`object-cover transition-opacity duration-1000 motion-reduce:transition-none ${index === currentIndex ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}

      <div className="absolute inset-0 z-10 bg-gradient-to-b from-black/40 to-black/70" aria-hidden="true" />
    </div>
  )
}
