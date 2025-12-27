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

export function OrderCard({
  order,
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

  const status = order.status || "Pending";
  const StatusIcon = getStatusIcon(status);
  const createdBy = order.expand?.createdBy || order.createdBy;
  
  // Get user display name
  const getUserDisplayName = (user) => {
    if (!user) return "-";
    if (typeof user === "object" && user !== null) {
      return (
        user.name ||
        user.username ||
        `${(user.firstname || "").trim()} ${(user.lastname || "").trim()}`.trim() ||
        user.email ||
        user.id ||
        "-"
      );
    }
    return user || "-";
  };

  // Get files count - handle both array and single file
  let filesCount = 0;
  if (order.files) {
    if (Array.isArray(order.files)) {
      filesCount = order.files.length;
    } else if (order.files) {
      filesCount = 1;
    }
  }
  // Also include confirmShippingLine if present
  if (order.confirmShippingLine) {
    filesCount += 1;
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
    onCardClick(order.id);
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
                "flex items-center gap-1.5 text-xs font-medium transition-all",
                getStatusBadgeColor(status),
                status === "In Progress" && "animate-pulse"
              )}
            >
              <StatusIcon
                className={cn(
                  "h-3 w-3 transition-transform",
                  status === "In Progress" && "animate-spin"
                )}
              />
              {status}
            </Badge>
          </div>

          {/* Line 2: Order ID and IGM/BL/Item No */}
          <div>
            <div className="font-bold text-base">{order.id}</div>
            <div className="text-sm text-muted-foreground">
              {order.igmNo && `IGM: ${order.igmNo}`}
              {order.blNo && ` • BL: ${order.blNo}`}
              {order.itemNo && ` • Item: ${order.itemNo}`}
              {!order.igmNo && !order.blNo && !order.itemNo && "No details"}
            </div>
          </div>

          {/* Line 3: Created date and created by */}
          <div className="text-xs text-muted-foreground truncate">
            Created: {formatDate(order.created)}
            {createdBy && (
              <span className="ml-2">· {getUserDisplayName(createdBy)}</span>
            )}
          </div>

          {/* Line 4: Delivery Type and Files */}
          <div className="flex items-center justify-between pt-1">
            {order.deliveryType && (
              <div className="text-xs text-muted-foreground">
                {order.deliveryType}
              </div>
            )}
            {filesCount > 0 && (
              <div className="flex items-center gap-2 animate-in fade-in duration-300">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {filesCount} file{filesCount > 1 ? "s" : ""}
                </span>
              </div>
            )}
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
              onDelete(order.id);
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
        {filesCount > 0 && (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-white hover:bg-primary/80"
              onClick={(e) => {
                e.stopPropagation();
                // Download first file if available
                let fileUrl = null;
                if (order.files) {
                  const files = Array.isArray(order.files) ? order.files : [order.files];
                  if (files[0]) {
                    fileUrl = typeof files[0] === "object" && files[0] !== null
                      ? (files[0].url || files[0])
                      : files[0];
                  }
                } else if (order.confirmShippingLine) {
                  fileUrl = typeof order.confirmShippingLine === "object" && order.confirmShippingLine !== null
                    ? (order.confirmShippingLine.url || order.confirmShippingLine)
                    : order.confirmShippingLine;
                }
                if (fileUrl) {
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
                    title: `Order ${order.id}`,
                    text: `Check out this order: ${order.id}`,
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

