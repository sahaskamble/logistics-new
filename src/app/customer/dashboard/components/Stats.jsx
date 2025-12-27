'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Clock, CheckCircle2, XCircle } from "lucide-react";

export default function DashboardStats({ stats }) {
  const { total = 0, pending = 0, accepted = 0, rejected = 0 } = stats || {};

  const statCards = [
    {
      title: "Total Orders",
      value: total,
      icon: Package,
      className: " bg-gray-100",
    },
    {
      title: "Pending Orders",
      value: pending,
      icon: Clock,
      className: "bg-yellow-100 text-yellow-700",
    },
    {
      title: "Accepted Orders",
      value: accepted,
      icon: CheckCircle2,
      className: "bg-green-100 text-green-700",
    },
    {
      title: "Rejected Orders",
      value: rejected,
      icon: XCircle,
      className: "bg-red-100 text-red-700",
    },
  ];

  return (
    <div className="flex items-center justify-center">
      <div className="mx-auto grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 w-full max-w-6xl h-auto">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className={`transition-shadow hover:shadow-lg`}>
              <CardHeader className="flex flex-row items-center justify-between py-0">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <Icon className={`h-8 w-8 rounded-full p-1.5 ${stat.className}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value.toLocaleString()}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
