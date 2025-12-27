"use client";

import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Clock,
  CheckCircle2,
  Loader2,
  XCircle,
  FileText,
  Trash2,
  Download,
  Share2,
} from "lucide-react";
import { formatDate } from "./columns";

// Status badge color classes
const getStatusBadgeColor = (status) => {
  switch (status) {
    case "Pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "Accepted":
      return "bg-green-100 text-green-800 border-green-200";
    case "In Progress":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "Rejected":
      return "bg-red-100 text-red-800 border-red-200";
    case "Completed":
      return "bg-gray-100 text-gray-800 border-gray-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

// Get status icon
const getStatusIcon = (status) => {
  switch (status) {
    case "Pending":
      return Clock;
    case "Accepted":
      return CheckCircle2;
    case "In Progress":
      return Loader2;
    case "Rejected":
      return XCircle;
    default:
      return Clock;
  }
};

export function ServiceRequestCard({
  request,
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

  const status = request.status || "Pending";
  const StatusIcon = getStatusIcon(status);
  const order = request.expand?.order || request.order;
  const orderId = typeof order === "object" ? order.id : order || "-";

  // Get files
  let files = [];
  if (request.files) {
    if (Array.isArray(request.files)) {
      files = request.files;
    } else {
      files = [request.files];
    }
  }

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

    // Swipe left (reveal actions)
    if (swipeOffset < -SWIPE_THRESHOLD) {
      setSwipeOffset(-120);
    }
    // Swipe right (reveal secondary actions)
    else if (swipeOffset > SWIPE_THRESHOLD) {
      setSwipeOffset(120);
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
    onCardClick(request.id);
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
                status === "In Progress" && "animate-pulse"
              )}
            >
              <StatusIcon
                className={cn(
                  "h-3 w-3",
                  status === "In Progress" && "animate-spin"
                )}
              />
              {status}
            </Badge>
          </div>

          {/* Line 2: Request ID and Order ID */}
          <div>
            <div className="font-bold text-base">{request.id}</div>
            <div className="text-sm text-muted-foreground">
              Order - {orderId}
            </div>
          </div>

          {/* Line 3: Created date and customer remarks */}
          <div className="text-xs text-muted-foreground truncate">
            Created: {formatDate(request.created)}
            {request.customerRemarks && (
              <span className="ml-2">· {request.customerRemarks}</span>
            )}
          </div>

          {/* Line 4: Files attachment strip */}
          {files.length > 0 && (
            <div className="flex items-center gap-2 pt-1 animate-in fade-in duration-300">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {files.length} file{files.length > 1 ? "s" : ""}
              </span>
            </div>
          )}
        </div>
      </Card>

      {/* Swipe Left Actions (Accept, Reject, Delete) */}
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
              onDelete(request.id);
            }
          }}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Swipe Right Actions (Download, Share) */}
      <div
        className={cn(
          "absolute left-0 top-0 h-full w-[120px] flex items-center justify-center gap-2 bg-primary/90 transition-opacity duration-200",
          swipeOffset > 50 ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {files.length > 0 && (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-white hover:bg-primary/80"
              onClick={(e) => {
                e.stopPropagation();
                if (files[0]) {
                  const fileUrl =
                    typeof files[0] === "string"
                      ? files[0]
                      : files[0].url || files[0];
                  window.open(fileUrl, "_blank");
                }
              }}
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-white hover:bg-primary/80"
              onClick={(e) => {
                e.stopPropagation();
                // Share functionality
                if (navigator.share) {
                  navigator.share({
                    title: `Service Request ${request.id}`,
                    text: `Check out this service request: ${request.id}`,
                  });
                }
              }}
            >
              <Share2 className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

