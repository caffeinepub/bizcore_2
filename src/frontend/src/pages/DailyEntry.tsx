import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  CheckCircle2,
  Filter,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  Customer,
  DailyEntry as DailyEntryType,
  SlotType,
} from "../backend";
import { useActor } from "../hooks/useActor";
import {
  dateToTime,
  formatCurrency,
  formatDate,
  todayInputValue,
} from "../utils/formatters";

const COLS = 11;

type EditState = {
  id: bigint;
  date: string;
  customerId: string;
  slotTypeId: string;
  amountPaid: string;
  serviceCharge: string;
  amountReceived: string;
  status: string;
  notes: string;
};

function bigintToDateInput(ts: bigint): string {
  const ms = Number(ts / BigInt(1_000_000));
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function DailyEntry() {
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  // Form state
  const [date, setDate] = useState(todayInputValue());
  const [amountPaid, setAmountPaid] = useState("");
  const [serviceCharge, setServiceCharge] = useState("0");
  const [customerId, setCustomerId] = useState("");
  const [slotTypeId, setSlotTypeId] = useState("");
  const [status, setStatus] = useState("false");
  const [amountReceived, setAmountReceived] = useState("0");
  const [notes, setNotes] = useState("");

  // Filter state
  const [filterCustomer, setFilterCustomer] = useState("ALL");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // Dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editState, setEditState] = useState<EditState | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<bigint | null>(null);

  const isEnabled = !!actor && !isFetching;

  const { data: entries = [], isLoading: entriesLoading } = useQuery<
    DailyEntryType[]
  >({
    queryKey: ["dailyEntries"],
    queryFn: async () => (actor ? actor.getAllDailyEntries() : []),
    enabled: isEnabled,
  });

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

  // Client-side filtering
  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (
        filterCustomer !== "ALL" &&
        String(entry.customerId) !== filterCustomer
      )
        return false;
      if (filterStatus === "PENDING" && entry.status) return false;
      if (filterStatus === "SETTLED" && !entry.status) return false;
      if (filterStart) {
        const entryMs = Number(entry.date / BigInt(1_000_000));
        const startMs = new Date(filterStart).getTime();
        if (entryMs < startMs) return false;
      }
      if (filterEnd) {
        const entryMs = Number(entry.date / BigInt(1_000_000));
        const endMs = new Date(filterEnd).getTime() + 86_400_000;
        if (entryMs > endMs) return false;
      }
      return true;
    });
  }, [entries, filterCustomer, filterStart, filterEnd, filterStatus]);

  const hasFilters =
    filterCustomer !== "ALL" ||
    filterStart !== "" ||
    filterEnd !== "" ||
    filterStatus !== "ALL";

  const clearFilters = () => {
    setFilterCustomer("ALL");
    setFilterStart("");
    setFilterEnd("");
    setFilterStatus("ALL");
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      const dateObj = new Date(date);
      const isSettled = status === "true";
      const paid = BigInt(Number.parseInt(amountPaid) || 0);
      const charge = BigInt(Number.parseInt(serviceCharge) || 0);
      const received = BigInt(Number.parseInt(amountReceived) || 0);
      return actor.createDailyEntry(
        dateToTime(dateObj),
        paid,
        charge,
        BigInt(customerId),
        BigInt(slotTypeId),
        isSettled,
        received,
        notes.toUpperCase(),
      );
    },
    onSuccess: () => {
      toast.success("Entry created successfully");
      queryClient.invalidateQueries({ queryKey: ["dailyEntries"] });
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
      setAmountPaid("");
      setServiceCharge("0");
      setAmountReceived("0");
      setNotes("");
      setStatus("false");
    },
    onError: () => toast.error("Failed to create entry"),
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      newStatus,
    }: { id: bigint; newStatus: boolean }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateDailyEntryStatus(id, newStatus);
    },
    onSuccess: () => {
      toast.success("Status updated");
      queryClient.invalidateQueries({ queryKey: ["dailyEntries"] });
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
    },
    onError: () => toast.error("Failed to update status"),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !editState) throw new Error("No actor");
      const dateObj = new Date(editState.date);
      const isSettled = editState.status === "true";
      const paid = BigInt(Number.parseInt(editState.amountPaid) || 0);
      const charge = BigInt(Number.parseInt(editState.serviceCharge) || 0);
      const received = BigInt(Number.parseInt(editState.amountReceived) || 0);
      return (actor as any).updateDailyEntry(
        editState.id,
        dateToTime(dateObj),
        paid,
        charge,
        BigInt(editState.customerId),
        BigInt(editState.slotTypeId),
        isSettled,
        received,
        editState.notes.toUpperCase(),
      );
    },
    onSuccess: () => {
      toast.success("Entry updated");
      queryClient.invalidateQueries({ queryKey: ["dailyEntries"] });
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
      setEditDialogOpen(false);
    },
    onError: () => toast.error("Failed to update entry"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return (actor as any).deleteDailyEntry(id);
    },
    onSuccess: () => {
      toast.success("Entry deleted");
      queryClient.invalidateQueries({ queryKey: ["dailyEntries"] });
      setDeleteConfirmId(null);
    },
    onError: () => {
      toast.error("Failed to delete entry");
      setDeleteConfirmId(null);
    },
  });

  const openEdit = (entry: DailyEntryType) => {
    setEditState({
      id: entry.id,
      date: bigintToDateInput(entry.date),
      customerId: String(entry.customerId),
      slotTypeId: String(entry.slotTypeId),
      amountPaid: String(entry.amountPaid),
      serviceCharge: String(entry.serviceCharge),
      amountReceived: String(entry.amountReceived),
      status: entry.status ? "true" : "false",
      notes: entry.notes,
    });
    setEditDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || !slotTypeId || !amountPaid || !date) {
      toast.error("Please fill all required fields");
      return;
    }
    createMutation.mutate();
  };

  const getCustomerName = (id: bigint) =>
    customers.find((c) => c.id === id)?.name ?? String(id);

  const getSlotName = (id: bigint) =>
    slotTypes.find((s) => s.id === id)?.name ?? String(id);

  const previewBalance = () => {
    const paid = Number.parseInt(amountPaid) || 0;
    const charge = Number.parseInt(serviceCharge) || 0;
    const received = Number.parseInt(amountReceived) || 0;
    if (status === "true") return 0;
    return paid + charge - received;
  };

  return (
    <div className="space-y-6" data-ocid="daily-entry.page">
      {/* Add form */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Plus size={16} className="text-[#3E8F73]" />
            New Daily Entry
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="space-y-1">
              <Label htmlFor="de-date" className="text-xs">
                Date *
              </Label>
              <Input
                id="de-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="text-sm"
                data-ocid="daily-entry.date.input"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="de-customer" className="text-xs">
                Customer *
              </Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger
                  className="text-sm"
                  data-ocid="daily-entry.customer.select"
                >
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={String(c.id)} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="de-slot" className="text-xs">
                Slot Type *
              </Label>
              <Select value={slotTypeId} onValueChange={setSlotTypeId}>
                <SelectTrigger
                  className="text-sm"
                  data-ocid="daily-entry.slot.select"
                >
                  <SelectValue placeholder="Select slot" />
                </SelectTrigger>
                <SelectContent>
                  {slotTypes.map((s) => (
                    <SelectItem key={String(s.id)} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="de-amount" className="text-xs">
                Amount Paid (&#8377;) *
              </Label>
              <Input
                id="de-amount"
                type="number"
                min="0"
                placeholder="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="text-sm"
                data-ocid="daily-entry.amount.input"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="de-charge" className="text-xs">
                Service Charge (&#8377;)
              </Label>
              <Input
                id="de-charge"
                type="number"
                min="0"
                placeholder="0"
                value={serviceCharge}
                onChange={(e) => setServiceCharge(e.target.value)}
                className="text-sm"
                data-ocid="daily-entry.service-charge.input"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="de-received" className="text-xs">
                Amount Received (&#8377;)
              </Label>
              <Input
                id="de-received"
                type="number"
                min="0"
                placeholder="0"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
                className="text-sm"
                data-ocid="daily-entry.received.input"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="de-status" className="text-xs">
                Status
              </Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger
                  className="text-sm"
                  data-ocid="daily-entry.status.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="false">N &mdash; Pending</SelectItem>
                  <SelectItem value="true">S &mdash; Settled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="de-notes" className="text-xs">
                Notes
              </Label>
              <Input
                id="de-notes"
                placeholder="NOTES"
                value={notes}
                onChange={(e) => setNotes(e.target.value.toUpperCase())}
                className="text-sm"
                data-ocid="daily-entry.notes.input"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Balance preview:{" "}
                <span
                  className={`font-semibold ${
                    previewBalance() > 0 ? "text-amber-600" : "text-emerald-600"
                  }`}
                >
                  {formatCurrency(BigInt(previewBalance()))}
                </span>
              </p>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="bg-[#222629] hover:bg-[#3a3f44] text-white"
                data-ocid="daily-entry.submit.button"
              >
                {createMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin mr-2" />
                ) : (
                  <Plus size={14} className="mr-2" />
                )}
                Add Entry
              </Button>
            </div>
          </form>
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
                  data-ocid="daily-entry.filter-customer.select"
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
                data-ocid="daily-entry.filter-start.input"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">To</Label>
              <Input
                type="date"
                value={filterEnd}
                onChange={(e) => setFilterEnd(e.target.value)}
                className="text-xs h-8 w-36"
                data-ocid="daily-entry.filter-end.input"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger
                  className="w-36 text-xs h-8"
                  data-ocid="daily-entry.filter-status.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="SETTLED">Settled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
                onClick={clearFilters}
                data-ocid="daily-entry.clear-filters.button"
              >
                <X size={12} />
                Clear
              </Button>
            )}

            <div className="ml-auto text-xs text-muted-foreground self-end pb-1">
              {hasFilters
                ? `${filteredEntries.length} of ${entries.length} entries`
                : `${entries.length} total entries`}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Entries table */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center justify-between">
            <span>Entries{hasFilters ? " (filtered)" : ""}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                queryClient.invalidateQueries({ queryKey: ["dailyEntries"] })
              }
              data-ocid="daily-entry.refresh.button"
            >
              <RefreshCw size={14} />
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
                  <th className="text-left px-3 py-2.5 font-semibold">Notes</th>
                  <th className="text-right px-3 py-2.5 font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {entriesLoading &&
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="border-t border-border">
                      {Array.from({ length: COLS }).map((_, j) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders
                        <td key={j} className="px-3 py-2">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))}
                {!entriesLoading && filteredEntries.length === 0 && (
                  <tr>
                    <td
                      colSpan={COLS}
                      className="text-center py-10 text-muted-foreground"
                      data-ocid="daily-entry.list.empty_state"
                    >
                      {hasFilters
                        ? "No entries match the current filters."
                        : "No entries yet. Add your first entry above."}
                    </td>
                  </tr>
                )}
                {!entriesLoading &&
                  filteredEntries.map((entry, idx) => (
                    <tr
                      key={String(entry.id)}
                      className={`border-t border-border transition-colors ${
                        entry.status
                          ? "bg-[#F3E7C0] hover:bg-[#eedda8]"
                          : "hover:bg-muted/40"
                      }`}
                      data-ocid={`daily-entry.item.${idx + 1}`}
                    >
                      <td className="px-3 py-2">{formatDate(entry.date)}</td>
                      <td className="px-3 py-2 font-medium">
                        {getCustomerName(entry.customerId)}
                      </td>
                      <td className="px-3 py-2">
                        {getSlotName(entry.slotTypeId)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(entry.amountPaid)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(entry.serviceCharge)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(entry.amountReceived)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {entry.status ? (
                          <span className="text-emerald-600">&#8377;0</span>
                        ) : (
                          <span className="text-amber-600">
                            {formatCurrency(entry.balance)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            statusMutation.mutate({
                              id: entry.id,
                              newStatus: !entry.status,
                            })
                          }
                          disabled={statusMutation.isPending}
                          data-ocid={`daily-entry.status.toggle.${idx + 1}`}
                        >
                          {entry.status ? (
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
                      <td className="px-3 py-2 text-muted-foreground max-w-[120px] truncate">
                        {entry.notes}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {!entry.status && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                              title="Quick Settle"
                              onClick={() =>
                                statusMutation.mutate({
                                  id: entry.id,
                                  newStatus: true,
                                })
                              }
                              disabled={statusMutation.isPending}
                              data-ocid={`daily-entry.settle.button.${idx + 1}`}
                            >
                              <CheckCircle2 size={13} />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => openEdit(entry)}
                            data-ocid={`daily-entry.edit.button.${idx + 1}`}
                          >
                            <Pencil size={11} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => setDeleteConfirmId(entry.id)}
                            data-ocid={`daily-entry.delete.button.${idx + 1}`}
                          >
                            <Trash2 size={11} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Edit dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent
          className="max-w-2xl"
          data-ocid="daily-entry.edit.dialog"
        >
          <DialogHeader>
            <DialogTitle>Edit Daily Entry</DialogTitle>
          </DialogHeader>
          {editState && (
            <div className="grid gap-4 py-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Date *</Label>
                <Input
                  type="date"
                  value={editState.date}
                  onChange={(e) =>
                    setEditState((prev) =>
                      prev ? { ...prev, date: e.target.value } : prev,
                    )
                  }
                  className="text-sm"
                  data-ocid="daily-entry.edit-date.input"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Customer *</Label>
                <Select
                  value={editState.customerId}
                  onValueChange={(v) =>
                    setEditState((prev) =>
                      prev ? { ...prev, customerId: v } : prev,
                    )
                  }
                >
                  <SelectTrigger
                    className="text-sm"
                    data-ocid="daily-entry.edit-customer.select"
                  >
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={String(c.id)} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Slot Type *</Label>
                <Select
                  value={editState.slotTypeId}
                  onValueChange={(v) =>
                    setEditState((prev) =>
                      prev ? { ...prev, slotTypeId: v } : prev,
                    )
                  }
                >
                  <SelectTrigger
                    className="text-sm"
                    data-ocid="daily-entry.edit-slot.select"
                  >
                    <SelectValue placeholder="Select slot" />
                  </SelectTrigger>
                  <SelectContent>
                    {slotTypes.map((s) => (
                      <SelectItem key={String(s.id)} value={String(s.id)}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Amount Paid (&#8377;) *</Label>
                <Input
                  type="number"
                  min="0"
                  value={editState.amountPaid}
                  onChange={(e) =>
                    setEditState((prev) =>
                      prev ? { ...prev, amountPaid: e.target.value } : prev,
                    )
                  }
                  className="text-sm"
                  data-ocid="daily-entry.edit-amount.input"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Service Charge (&#8377;)</Label>
                <Input
                  type="number"
                  min="0"
                  value={editState.serviceCharge}
                  onChange={(e) =>
                    setEditState((prev) =>
                      prev ? { ...prev, serviceCharge: e.target.value } : prev,
                    )
                  }
                  className="text-sm"
                  data-ocid="daily-entry.edit-service-charge.input"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Amount Received (&#8377;)</Label>
                <Input
                  type="number"
                  min="0"
                  value={editState.amountReceived}
                  onChange={(e) =>
                    setEditState((prev) =>
                      prev ? { ...prev, amountReceived: e.target.value } : prev,
                    )
                  }
                  className="text-sm"
                  data-ocid="daily-entry.edit-received.input"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Status</Label>
                <Select
                  value={editState.status}
                  onValueChange={(v) =>
                    setEditState((prev) =>
                      prev ? { ...prev, status: v } : prev,
                    )
                  }
                >
                  <SelectTrigger
                    className="text-sm"
                    data-ocid="daily-entry.edit-status.select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="false">N &mdash; Pending</SelectItem>
                    <SelectItem value="true">S &mdash; Settled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Notes</Label>
                <Input
                  placeholder="NOTES"
                  value={editState.notes}
                  onChange={(e) =>
                    setEditState((prev) =>
                      prev
                        ? { ...prev, notes: e.target.value.toUpperCase() }
                        : prev,
                    )
                  }
                  className="text-sm"
                  data-ocid="daily-entry.edit-notes.input"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              data-ocid="daily-entry.edit.cancel.button"
            >
              Cancel
            </Button>
            <Button
              onClick={() => updateMutation.mutate()}
              disabled={
                !editState?.amountPaid ||
                !editState?.customerId ||
                !editState?.slotTypeId ||
                updateMutation.isPending
              }
              className="bg-[#222629] hover:bg-[#3a3f44] text-white"
              data-ocid="daily-entry.edit.save.button"
            >
              {updateMutation.isPending ? (
                <Loader2 size={14} className="animate-spin mr-1" />
              ) : null}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={deleteConfirmId !== null}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}
      >
        <AlertDialogContent data-ocid="daily-entry.delete.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this daily entry. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setDeleteConfirmId(null)}
              data-ocid="daily-entry.delete.cancel.button"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                deleteConfirmId !== null &&
                deleteMutation.mutate(deleteConfirmId)
              }
              disabled={deleteMutation.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
              data-ocid="daily-entry.delete.confirm.button"
            >
              {deleteMutation.isPending ? (
                <Loader2 size={14} className="animate-spin mr-1" />
              ) : null}
              Yes, Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
