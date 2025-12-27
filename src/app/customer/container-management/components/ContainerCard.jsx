"use client";

import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Package,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { formatDate } from "./columns";

// Status badge color classes
const getStatusBadgeColor = (status) => {
  switch (status) {
    case "Good":
      return "bg-green-100 text-green-800 border-green-200";
    case "Empty":
      return "bg-gray-100 text-gray-800 border-gray-200";
    case "Loading":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "Loaded":
      return "bg-purple-100 text-purple-800 border-purple-200";
    case "Damaged":
      return "bg-red-100 text-red-800 border-red-200";
    case "Missing":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "Broken":
      return "bg-red-100 text-red-800 border-red-200";
    case "COR":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "Free":
      return "bg-green-100 text-green-800 border-green-200";
    case "Busy":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

// Get status icon
const getStatusIcon = (status) => {
  switch (status) {
    case "Good":
    case "Free":
      return CheckCircle2;
    case "Damaged":
    case "Broken":
    case "Missing":
      return XCircle;
    case "Loading":
    case "Loaded":
    case "Busy":
    case "COR":
      return AlertCircle;
    default:
      return Package;
  }
};

export function ContainerCard({
  container,
  index,
  onCardClick,
  onDelete,
  className,
}) {
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const cardRef = useRef(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const SWIPE_THRESHOLD = 100;

  const status = container.status || "Good";
  const StatusIcon = getStatusIcon(status);

  // Handle swipe gestures
  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    setIsSwiping(true);
  };

  const handleTouchMove = (e) => {
    if (!isSwiping) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - startXRef.current;
    const deltaY = Math.abs(touch.clientY - startYRef.current);

    // Only handle horizontal swipes (ignore if vertical movement is greater)
    if (Math.abs(deltaX) > deltaY && Math.abs(deltaX) > 10) {
      e.preventDefault();
      setSwipeOffset(deltaX);
    }
  };

  const handleTouchEnd = () => {
    setIsSwiping(false);

    // Swipe left (reveal delete action)
    if (swipeOffset < -SWIPE_THRESHOLD) {
      setSwipeOffset(-120);
    }
    // Snap back
    else {
      setSwipeOffset(0);
    }
  };

  // Reset swipe on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (cardRef.current && !cardRef.current.contains(e.target)) {
        setSwipeOffset(0);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleCardClick = (e) => {
    // Don't trigger card click if clicking on action buttons
    if (
      e.target.closest("button") ||
      e.target.closest("a") ||
      Math.abs(swipeOffset) > 10
    ) {
      return;
    }
    onCardClick(container.id);
  };

  return (
    <div
      ref={cardRef}
      className={cn(
        "relative overflow-hidden",
        className,
        "animate-in slide-in-from-bottom-4 fade-in"
      )}
      style={{
        animationDelay: `${index * 50}ms`,
      }}
    >
      {/* Main Card */}
      <Card
        className={cn(
          "transition-transform duration-200 cursor-pointer",
          isSwiping && "transition-none"
        )}
        style={{
          transform: `translateX(${swipeOffset}px)`,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleCardClick}
      >
        <div className="p-4 space-y-3">
          {/* Line 1: Status pill with icon */}
          <div className="flex items-center justify-between">
            <Badge
              variant="outline"
              className={cn(
                "flex items-center gap-1.5 text-xs font-medium",
                getStatusBadgeColor(status),
                (status === "Loading" || status === "Busy") && "animate-pulse"
              )}
            >
              <StatusIcon className="h-3 w-3" />
              {status}
            </Badge>
          </div>

          {/* Line 2: Container No and ID */}
          <div>
            <div className="font-bold text-base">{container.containerNo || "-"}</div>
            <div className="text-sm text-muted-foreground">
              ID: {container.id}
            </div>
          </div>

          {/* Line 3: Size and Cargo Type */}
          <div className="flex items-center gap-4 text-sm">
            {container.size && (
              <div>
                <span className="text-muted-foreground">Size: </span>
                <span className="font-medium">{container.size}</span>
              </div>
            )}
            {container.cargoType && (
              <div>
                <span className="text-muted-foreground">Cargo: </span>
                <span className="font-medium">{container.cargoType}</span>
              </div>
            )}
          </div>

          {/* Line 4: Created date */}
          <div className="text-xs text-muted-foreground">
            Created: {formatDate(container.created)}
          </div>
        </div>
      </Card>

      {/* Swipe Left Actions (Delete) */}
      <div
        className={cn(
          "absolute right-0 top-0 h-full w-[120px] flex items-center justify-center gap-2 bg-destructive/90 transition-opacity duration-200",
          swipeOffset < -50 ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-white hover:bg-destructive"
          onClick={(e) => {
            e.stopPropagation();
            if (onDelete) {
              onDelete(container.id);
            }
          }}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

