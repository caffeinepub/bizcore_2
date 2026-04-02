import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  IndianRupee,
  TrendingUp,
  Users,
} from "lucide-react";
import { useCallback, useEffect } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useActor } from "../hooks/useActor";
import { formatCurrency } from "../utils/formatters";

export default function Dashboard() {
  const { actor, isFetching } = useActor();

  const fetchStats = useCallback(async () => {
    if (!actor) return null;
    return actor.getDashboardStats();
  }, [actor]);

  const {
    data: stats,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["dashboardStats"],
    queryFn: fetchStats,
    enabled: !!actor && !isFetching,
    refetchInterval: 30 * 60 * 1000,
  });

  useEffect(() => {
    const interval = setInterval(
      () => {
        refetch();
      },
      30 * 60 * 1000,
    );
    return () => clearInterval(interval);
  }, [refetch]);

  const chartData =
    stats?.customerWiseSummary.map(([name, totalDue]) => ({
      name: name.length > 12 ? `${name.slice(0, 12)}\u2026` : name,
      totalDue: Number(totalDue),
    })) ?? [];

  const kpis = [
    {
      title: "Total Customers",
      value: stats ? Number(stats.totalCustomers).toString() : "\u2014",
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Settled Entries",
      value: stats ? Number(stats.totalSettledCount).toString() : "\u2014",
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      title: "Total Pending Due",
      value: stats ? formatCurrency(stats.totalPendingAmount) : "\u2014",
      icon: AlertCircle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      title: "Service Revenue",
      value: stats ? formatCurrency(stats.totalServiceRevenue) : "\u2014",
      icon: IndianRupee,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
  ];

  return (
    <div className="space-y-6" data-ocid="dashboard.page">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.title} className="shadow-card border-0">
              <CardContent className="pt-5 pb-4 px-5">
                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-7 w-16" />
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">
                        {kpi.title}
                      </p>
                      <p className="text-xl font-bold text-foreground">
                        {kpi.value}
                      </p>
                    </div>
                    <div className={`${kpi.bg} ${kpi.color} p-2 rounded-lg`}>
                      <Icon size={18} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Chart + Summary */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Bar chart */}
        <Card className="lg:col-span-3 shadow-card border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp size={16} className="text-[#3E8F73]" />
              Customer-wise Pending Balance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : chartData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                No pending entries to chart
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={chartData}
                  margin={{ top: 4, right: 8, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) =>
                      `\u20b9${(v / 1000).toFixed(0)}k`
                    }
                  />
                  <Tooltip
                    formatter={(val: number) => [
                      `\u20b9${val.toLocaleString("en-IN")}`,
                      "Total Due",
                    ]}
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  />
                  <Bar
                    dataKey="totalDue"
                    fill="#3E8F73"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Customer summary table */}
        <Card className="lg:col-span-2 shadow-card border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">
              Customer Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#CFE7D6]">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-foreground">
                        Customer
                      </th>
                      <th className="text-right px-4 py-2.5 text-xs font-semibold text-foreground">
                        Pending
                      </th>
                      <th className="text-right px-4 py-2.5 text-xs font-semibold text-foreground">
                        Entries
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats?.customerWiseSummary.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="text-center py-8 text-muted-foreground text-xs"
                          data-ocid="dashboard.summary.empty_state"
                        >
                          No pending entries
                        </td>
                      </tr>
                    )}
                    {stats?.customerWiseSummary.map(
                      ([name, totalDue, count]) => (
                        <tr
                          key={name}
                          className="border-t border-border hover:bg-muted/40 transition-colors"
                        >
                          <td className="px-4 py-2.5 font-medium text-xs">
                            {name}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs text-amber-700 font-semibold">
                            {formatCurrency(totalDue)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs text-muted-foreground">
                            {Number(count)}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
