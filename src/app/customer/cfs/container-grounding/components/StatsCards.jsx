"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StatsCards({ stats, currentStatus }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleStatusClick = (status) => {
    startTransition(() => {
      const params = new URLSearchParams(window.location.search);
      if (currentStatus === status) {
        params.delete("status");
      } else {
        params.set("status", status);
      }
      params.set("page", "1"); // Always reset to first page on status change
      router.push(`?${params.toString()}`);
    });
  };

  const statCards = [
    {
      title: "Pending Requests",
      value: stats?.pending || 0,
      icon: Clock,
      status: "Pending",
      className: "bg-yellow-50 text-yellow-700 border-yellow-200",
      iconClassName: "bg-yellow-100 text-yellow-700",
    },
    {
      title: "Accepted Requests",
      value: stats?.accepted || 0,
      icon: CheckCircle2,
      status: "Accepted",
      className: "bg-green-50 text-green-700 border-green-200",
      iconClassName: "bg-green-100 text-green-700",
    },
    {
      title: "In Progress",
      value: stats?.inProgress || 0,
      icon: Loader2,
      status: "In Progress",
      className: "bg-blue-50 text-blue-700 border-blue-200",
      iconClassName: "bg-blue-100 text-blue-700",
    },
    {
      title: "Rejected Requests",
      value: stats?.rejected || 0,
      icon: XCircle,
      status: "Rejected",
      className: "bg-red-50 text-red-700 border-red-200",
      iconClassName: "bg-red-100 text-red-700",
    },
  ];

  return (
    <div className={cn("grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4", isPending && "opacity-50 transition-opacity")}>
      {statCards.map((stat, index) => {
        const Icon = stat.icon;
        const isActive = currentStatus === stat.status;

        return (
          <Card
            key={index}
            className={cn(
              "transition-all cursor-pointer hover:shadow-md",
              isActive && "ring-2 ring-primary ring-offset-2",
              stat.className
            )}
            onClick={() => handleStatusClick(stat.status)}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <Icon className={cn("h-8 w-8 rounded-full p-1.5", stat.iconClassName)} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value.toLocaleString()}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

