import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive as ArchiveIcon,
  Filter,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { ArchiveLog, Customer, SlotType } from "../backend";
import { useActor } from "../hooks/useActor";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../utils/formatters";

const ARCHIVE_COLS = 10;

export default function Archive() {
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  const isEnabled = !!actor && !isFetching;

  // Filter state
  const [filterCustomer, setFilterCustomer] = useState("ALL");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");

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

  const { data: logs = [], isLoading } = useQuery<ArchiveLog[]>({
    queryKey: ["archiveLogs"],
    queryFn: async () => (actor ? actor.getArchiveLogs() : []),
    enabled: isEnabled,
  });

  // Client-side filtering
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (filterCustomer !== "ALL" && String(log.customerId) !== filterCustomer)
        return false;
      if (filterStart) {
        const logMs = Number(log.date / BigInt(1_000_000));
        const startMs = new Date(filterStart).getTime();
        if (logMs < startMs) return false;
      }
      if (filterEnd) {
        const logMs = Number(log.date / BigInt(1_000_000));
        const endMs = new Date(filterEnd).getTime() + 86_400_000;
        if (logMs > endMs) return false;
      }
      return true;
    });
  }, [logs, filterCustomer, filterStart, filterEnd]);

  const hasFilters =
    filterCustomer !== "ALL" || filterStart !== "" || filterEnd !== "";

  const clearFilters = () => {
    setFilterCustomer("ALL");
    setFilterStart("");
    setFilterEnd("");
  };

  const archiveMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.archiveSettledEntries();
    },
    onSuccess: (count) => {
      toast.success(`Archived ${Number(count)} settled entries`);
      queryClient.invalidateQueries({ queryKey: ["archiveLogs"] });
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
    },
    onError: () => toast.error("Archive failed"),
  });

  const handleArchive = () => {
    if (
      !window.confirm(
        "Move all SETTLED payment log entries to Archive? This cannot be undone.",
      )
    )
      return;
    archiveMutation.mutate();
  };

  const getCustomerName = (id: bigint) =>
    customers.find((c) => c.id === id)?.name ?? String(id);

  const getSlotName = (id: bigint) =>
    slotTypes.find((s) => s.id === id)?.name ?? String(id);

  return (
    <div className="space-y-4" data-ocid="archive.page">
      {/* Actions */}
      <Card className="shadow-card border-0">
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium">Archive Settled Entries</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Move all SETTLED entries from Payment Logs into Archive storage.
              </p>
            </div>
            <Button
              type="button"
              onClick={handleArchive}
              disabled={archiveMutation.isPending}
              className="bg-[#222629] hover:bg-[#3a3f44] text-white"
              data-ocid="archive.run.button"
            >
              {archiveMutation.isPending ? (
                <Loader2 size={14} className="animate-spin mr-2" />
              ) : (
                <ArchiveIcon size={14} className="mr-2" />
              )}
              Archive Now
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                queryClient.invalidateQueries({ queryKey: ["archiveLogs"] })
              }
              data-ocid="archive.refresh.button"
            >
              <RefreshCw size={14} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Filter bar */}
      <Card className="shadow-card border-0">
        <CardContent className="pt-4 pb-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground mr-1">
              <Filter size={13} />
              Filters
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Customer</Label>
              <Select value={filterCustomer} onValueChange={setFilterCustomer}>
                <SelectTrigger
                  className="w-44 text-xs h-8"
                  data-ocid="archive.filter-customer.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Customers</SelectItem>
                  {customers.map((c) => (
                    <SelectItem key={String(c.id)} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">From</Label>
              <Input
                type="date"
                value={filterStart}
                onChange={(e) => setFilterStart(e.target.value)}
                className="text-xs h-8 w-36"
                data-ocid="archive.filter-start.input"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">To</Label>
              <Input
                type="date"
                value={filterEnd}
                onChange={(e) => setFilterEnd(e.target.value)}
                className="text-xs h-8 w-36"
                data-ocid="archive.filter-end.input"
              />
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
                onClick={clearFilters}
                data-ocid="archive.clear-filters.button"
              >
                <X size={12} />
                Clear
              </Button>
            )}

            <div className="ml-auto text-xs text-muted-foreground self-end pb-1">
              {hasFilters
                ? `${filteredLogs.length} of ${logs.length} entries`
                : `${logs.length} total entries`}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Archive table */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">
            Archive ({filteredLogs.length}
            {hasFilters ? ` of ${logs.length}` : ""} entries)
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
                    Archived At
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {isLoading &&
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="border-t border-border">
                      {Array.from({ length: ARCHIVE_COLS }).map((_, j) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders
                        <td key={j} className="px-3 py-2">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))}
                {!isLoading && filteredLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={ARCHIVE_COLS}
                      className="text-center py-10 text-muted-foreground"
                      data-ocid="archive.list.empty_state"
                    >
                      {hasFilters
                        ? "No archived entries match the current filters."
                        : "No archived entries yet"}
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  filteredLogs.map((log, idx) => (
                    <tr
                      key={String(log.id)}
                      className="border-t border-border bg-[#F3E7C0]/60 hover:bg-[#eedda8]/60 transition-colors"
                      data-ocid={`archive.item.${idx + 1}`}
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
                      <td className="px-3 py-2 text-right">
                        {log.status ? (
                          <span className="text-emerald-600 font-semibold">
                            &#8377;0
                          </span>
                        ) : (
                          <span className="text-amber-600 font-semibold">
                            {formatCurrency(log.balance)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Badge className="bg-[#E8D59A] text-amber-800">
                          SETTLED
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {formatDateTime(log.archivedAt)}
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
