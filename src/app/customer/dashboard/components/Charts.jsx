'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useEffect, useState } from "react";

// Helper function to get CSS variable value
function getCSSVariable(variable) {
  if (typeof window === 'undefined') return '';
  return getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim();
}

// Color themes - will be set from CSS variables on client
const useChartColors = () => {
  const [colors, setColors] = useState({
    chart1: 'rgb(59, 130, 246)',
    chart2: 'rgb(37, 99, 235)',
    chart3: 'rgb(29, 78, 216)',
    chart4: 'rgb(30, 64, 175)',
    chart5: 'rgb(30, 58, 138)',
    success: 'rgb(34, 197, 94)', // green-500
  });

  useEffect(() => {
    // Read CSS variables on client side
    setColors({
      chart1: getCSSVariable('--chart-1') || 'rgb(59, 130, 246)',
      chart2: getCSSVariable('--chart-2') || 'rgb(37, 99, 235)',
      chart3: getCSSVariable('--chart-3') || 'rgb(29, 78, 216)',
      chart4: getCSSVariable('--chart-4') || 'rgb(30, 64, 175)',
      chart5: getCSSVariable('--chart-5') || 'rgb(30, 58, 138)',
      success: 'rgb(34, 197, 94)', // Use green for accepted orders
    });
  }, []);

  return colors;
};

export default function DashboardCharts({ orderTrendsData, serviceDistributionData, acceptedOrdersData }) {
  const colors = useChartColors();

  const pieColors = [
    colors.chart1,
    colors.chart2,
    colors.chart3,
    colors.chart4,
    colors.chart5,
    colors.chart1 + '80', // with opacity
    colors.chart2 + '80',
  ];

  // Ensure data arrays are not empty
  const safeOrderTrendsData = Array.isArray(orderTrendsData) && orderTrendsData.length > 0
    ? orderTrendsData
    : [];
  const safeServiceDistributionData = Array.isArray(serviceDistributionData) && serviceDistributionData.length > 0
    ? serviceDistributionData
    : [{ name: 'No Data', value: 0 }];
  const safeAcceptedOrdersData = Array.isArray(acceptedOrdersData) && acceptedOrdersData.length > 0
    ? acceptedOrdersData
    : [];

  // Build config for pie chart
  const pieChartConfig = safeServiceDistributionData.reduce((acc, item, index) => {
    acc[item.name] = {
      label: item.name,
      color: pieColors[index % pieColors.length],
    };
    return acc;
  }, {});

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 w-full p-2 mt-6">
      {/* Total Order Trends Chart */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Total Order Trends</CardTitle>
          <CardDescription>
            Orders over the last 30 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              orders: {
                label: "Orders",
                color: colors.chart1,
              },
            }}
            className="h-[300px] w-full"
          >
            <AreaChart data={safeOrderTrendsData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.chart1} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={colors.chart1} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                allowDecimals={false}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => {
                      const date = new Date(value);
                      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                    }}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="orders"
                stroke={colors.chart1}
                fillOpacity={1}
                fill="url(#colorOrders)"
                name="Orders"
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Service Usage Distribution Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Service Usage Distribution</CardTitle>
          <CardDescription>
            Orders by service type
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={pieChartConfig}
            className="h-[300px] w-full"
          >
            <PieChart>
              <Pie
                data={safeServiceDistributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => {
                  // Only show label if percentage is significant
                  return percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : '';
                }}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                nameKey="name"
              >
                {safeServiceDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                ))}
              </Pie>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => [value, "Orders"]}
                  />
                }
              />
            </PieChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Accepted Orders Chart */}
      <Card className="md:col-span-3">
        <CardHeader>
          <CardTitle>Accepted Orders Trend</CardTitle>
          <CardDescription>
            Accepted orders over the last 30 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              accepted: {
                label: "Accepted Orders",
                color: colors.success,
              },
            }}
            className="h-[300px] w-full"
          >
            <BarChart data={safeAcceptedOrdersData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                allowDecimals={false}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => {
                      const date = new Date(value);
                      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                    }}
                  />
                }
              />
              <Bar
                dataKey="accepted"
                fill={colors.success}
                name="Accepted Orders"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}

