import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Filter, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Customer, PaymentLog, SlotType } from "../backend";
import { useActor } from "../hooks/useActor";
import {
  dateToTime,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../utils/formatters";

const LOG_COLS = 10;

export default function PaymentLogs() {
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  const [filterCustomer, setFilterCustomer] = useState("all");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");

  const isEnabled = !!actor && !isFetching;

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["customers"],
    queryFn: async () => (actor ? actor.getAllCustomers() : []),
    enabled: isEnabled,
  });

  const { data: slotTypes = [] } = useQuery<SlotType[]>({
    queryKey: ["slotTypes"],
    queryFn: async () => (actor ? actor.getAllSlotTypes() : []),
    enabled: isEnabled,
  });

  const { data: logs = [], isLoading } = useQuery<PaymentLog[]>({
    queryKey: ["paymentLogs", filterCustomer, filterStart, filterEnd],
    queryFn: async () => {
      if (!actor) return [];
      const custId = filterCustomer !== "all" ? BigInt(filterCustomer) : null;
      const start = filterStart ? dateToTime(new Date(filterStart)) : null;
      const end = filterEnd
        ? dateToTime(new Date(`${filterEnd}T23:59:59`))
        : null;
      return actor.getPaymentLogs(custId, start, end);
    },
    enabled: isEnabled,
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      newStatus,
    }: { id: bigint; newStatus: boolean }) => {
      if (!actor) throw new Error("No actor");
      return actor.updatePaymentLogStatus(id, newStatus);
    },
    onSuccess: () => {
      toast.success("Status updated");
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    },
    onError: () => toast.error("Failed to update status"),
  });

  const archiveMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.archiveSettledEntries();
    },
    onSuccess: (count) => {
      toast.success(`Archived ${Number(count)} settled entries`);
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
      queryClient.invalidateQueries({ queryKey: ["archiveLogs"] });
    },
    onError: () => toast.error("Archive failed"),
  });

  const handleArchive = () => {
    if (
      !window.confirm(
        "Move all SETTLED entries to Archive? This cannot be undone.",
      )
    )
      return;
    archiveMutation.mutate();
  };

  const getCustomerName = (id: bigint) =>
    customers.find((c) => c.id === id)?.name ?? String(id);

  const getSlotName = (id: bigint) =>
    slotTypes.find((s) => s.id === id)?.name ?? String(id);

  const settledCount = logs.filter((l) => l.status).length;

  return (
    <div className="space-y-4" data-ocid="payment-logs.page">
      {/* Filters */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Filter size={14} className="text-[#3E8F73]" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Select value={filterCustomer} onValueChange={setFilterCustomer}>
                <SelectTrigger
                  className="text-sm"
                  data-ocid="payment-logs.customer.select"
                >
                  <SelectValue placeholder="All Customers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  {customers.map((c) => (
                    <SelectItem key={String(c.id)} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Input
              type="date"
              value={filterStart}
              onChange={(e) => setFilterStart(e.target.value)}
              placeholder="Start date"
              className="text-sm"
              data-ocid="payment-logs.start-date.input"
            />
            <Input
              type="date"
              value={filterEnd}
              onChange={(e) => setFilterEnd(e.target.value)}
              placeholder="End date"
              className="text-sm"
              data-ocid="payment-logs.end-date.input"
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilterCustomer("all");
                  setFilterStart("");
                  setFilterEnd("");
                }}
                className="flex-1 text-xs"
                data-ocid="payment-logs.clear-filter.button"
              >
                Clear
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  queryClient.invalidateQueries({ queryKey: ["paymentLogs"] })
                }
                data-ocid="payment-logs.refresh.button"
              >
                <RefreshCw size={14} />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center justify-between">
            <span>
              Payment Logs{" "}
              <span className="text-muted-foreground font-normal">
                ({logs.length} total, {settledCount} settled)
              </span>
            </span>
            <Button
              type="button"
              size="sm"
              onClick={handleArchive}
              disabled={archiveMutation.isPending || settledCount === 0}
              className="bg-[#222629] hover:bg-[#3a3f44] text-white text-xs"
              data-ocid="payment-logs.archive.button"
            >
              {archiveMutation.isPending ? (
                <Loader2 size={12} className="animate-spin mr-1" />
              ) : (
                <Archive size={12} className="mr-1" />
              )}
              Archive Settled
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#CFE7D6]">
                  <th className="text-left px-3 py-2.5 font-semibold">Date</th>
                  <th className="text-left px-3 py-2.5 font-semibold">
                    Customer
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">Slot</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Paid</th>
                  <th className="text-right px-3 py-2.5 font-semibold">
                    S. Charge
                  </th>
                  <th className="text-right px-3 py-2.5 font-semibold">
                    Received
                  </th>
                  <th className="text-right px-3 py-2.5 font-semibold">
                    Balance
                  </th>
                  <th className="text-center px-3 py-2.5 font-semibold">
                    Status
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">
                    Synced At
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {isLoading &&
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="border-t border-border">
                      {Array.from({ length: LOG_COLS }).map((_, j) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders
                        <td key={j} className="px-3 py-2">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))}
                {!isLoading && logs.length === 0 && (
                  <tr>
                    <td
                      colSpan={LOG_COLS}
                      className="text-center py-10 text-muted-foreground"
                      data-ocid="payment-logs.list.empty_state"
                    >
                      No payment logs found
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  logs.map((log, idx) => (
                    <tr
                      key={String(log.id)}
                      className={`border-t border-border transition-colors ${
                        log.status
                          ? "bg-[#F3E7C0] hover:bg-[#eedda8]"
                          : "hover:bg-muted/40"
                      }`}
                      data-ocid={`payment-logs.item.${idx + 1}`}
                    >
                      <td className="px-3 py-2">{formatDate(log.date)}</td>
                      <td className="px-3 py-2 font-medium">
                        {getCustomerName(log.customerId)}
                      </td>
                      <td className="px-3 py-2">
                        {getSlotName(log.slotTypeId)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(log.amountPaid)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(log.serviceCharge)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(log.amountReceived)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {log.status ? (
                          <span className="text-emerald-600">&#8377;0</span>
                        ) : (
                          <span className="text-amber-600">
                            {formatCurrency(log.balance)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            statusMutation.mutate({
                              id: log.id,
                              newStatus: !log.status,
                            })
                          }
                          disabled={statusMutation.isPending}
                          data-ocid={`payment-logs.status.toggle.${idx + 1}`}
                        >
                          {log.status ? (
                            <Badge className="bg-[#E8D59A] text-amber-800 hover:bg-[#ddc77e] cursor-pointer">
                              SETTLED
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="cursor-pointer hover:bg-accent text-muted-foreground"
                            >
                              PENDING
                            </Badge>
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {formatDateTime(log.syncTimestamp)}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {log.notes}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
