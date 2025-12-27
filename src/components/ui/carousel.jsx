"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function Carousel({ children, className, ...props }) {
  const [currentIndex, setCurrentIndex] = React.useState(0)
  const items = React.Children.toArray(children)
  const totalItems = items.length

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? totalItems - 1 : prev - 1))
  }

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === totalItems - 1 ? 0 : prev + 1))
  }

  React.useEffect(() => {
    if (totalItems <= 1) return

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev === totalItems - 1 ? 0 : prev + 1))
    }, 4000) // Auto-advance every 4 seconds

    return () => clearInterval(interval)
  }, [totalItems])

  if (totalItems === 0) return null

  return (
    <div className={cn("relative w-full", className)} {...props}>
      <div className="overflow-hidden rounded-lg">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {items.map((item, index) => (
            <div key={index} className="min-w-full flex-shrink-0">
              {item}
            </div>
          ))}
        </div>
      </div>

      {totalItems > 1 && (
        <>
          <Button
            variant="secondary"
            size="icon"
            className="absolute left-1 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-black/60 hover:bg-black/80 text-white z-10"
            onClick={goToPrevious}
          >
            <ChevronLeft className="h-3 w-3" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-black/60 hover:bg-black/80 text-white z-10"
            onClick={goToNext}
          >
            <ChevronRight className="h-3 w-3" />
          </Button>
        </>
      )}
    </div>
  )
}

