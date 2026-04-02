import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Database,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Backup as BackupType, PaymentLog } from "../backend";
import { useActor } from "../hooks/useActor";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../utils/formatters";

export default function Backup() {
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  const [viewBackup, setViewBackup] = useState<BackupType | null>(null);

  const isEnabled = !!actor && !isFetching;

  const { data: backups = [], isLoading } = useQuery<BackupType[]>({
    queryKey: ["backups"],
    queryFn: async () => (actor ? actor.getBackups() : []),
    enabled: isEnabled,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.createBackup();
    },
    onSuccess: (id) => {
      toast.success(`Backup #${Number(id)} created successfully`);
      queryClient.invalidateQueries({ queryKey: ["backups"] });
    },
    onError: () => toast.error("Failed to create backup"),
  });

  const handleCreate = () => {
    if (
      !window.confirm("Create a backup snapshot of all current Payment Logs?")
    )
      return;
    createMutation.mutate();
  };

  return (
    <div className="space-y-5" data-ocid="backup.page">
      {/* Actions */}
      <Card className="shadow-card border-0">
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-[#3E8F73]" />
                <p className="text-sm font-medium">Create Backup Snapshot</p>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 ml-6">
                Creates a full mirror snapshot of all Payment Logs for
                safekeeping.
              </p>
            </div>
            <Button
              onClick={handleCreate}
              disabled={createMutation.isPending}
              className="bg-[#222629] hover:bg-[#3a3f44] text-white"
              data-ocid="backup.create.button"
            >
              {createMutation.isPending ? (
                <Loader2 size={14} className="animate-spin mr-2" />
              ) : (
                <Plus size={14} className="mr-2" />
              )}
              Create Backup
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                queryClient.invalidateQueries({ queryKey: ["backups"] })
              }
              data-ocid="backup.refresh.button"
            >
              <RefreshCw size={14} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Backups list */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Database size={14} className="text-[#3E8F73]" />
            Backup History ({backups.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#CFE7D6]">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold">
                    Backup ID
                  </th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold">
                    Created At
                  </th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold">
                    Entry Count
                  </th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading &&
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="border-t border-border">
                      {[1, 2, 3, 4].map((j) => (
                        <td key={j} className="px-4 py-2.5">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))}
                {!isLoading && backups.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-center py-10 text-muted-foreground text-sm"
                      data-ocid="backup.list.empty_state"
                    >
                      No backups yet. Create your first backup above.
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  backups.map((b, idx) => (
                    <tr
                      key={String(b.id)}
                      className="border-t border-border hover:bg-muted/40 transition-colors"
                      data-ocid={`backup.item.${idx + 1}`}
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                        #{String(b.id)}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {formatDateTime(b.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {Number(b.entryCount)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewBackup(b)}
                          data-ocid={`backup.view.button.${idx + 1}`}
                        >
                          <Eye size={12} className="mr-1" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Backup detail dialog */}
      <Dialog
        open={!!viewBackup}
        onOpenChange={(o) => !o && setViewBackup(null)}
      >
        <DialogContent
          className="max-w-4xl max-h-[80vh] overflow-auto"
          data-ocid="backup.detail.dialog"
        >
          <DialogHeader>
            <DialogTitle>
              Backup #{viewBackup ? String(viewBackup.id) : ""}
            </DialogTitle>
          </DialogHeader>
          {viewBackup && (
            <div className="overflow-x-auto">
              <p className="text-xs text-muted-foreground mb-3">
                Created: {formatDateTime(viewBackup.createdAt)} &mdash;{" "}
                {Number(viewBackup.entryCount)} entries
              </p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#CFE7D6]">
                    <th className="text-left px-3 py-2 font-semibold">Date</th>
                    <th className="text-right px-3 py-2 font-semibold">Paid</th>
                    <th className="text-right px-3 py-2 font-semibold">
                      S. Charge
                    </th>
                    <th className="text-right px-3 py-2 font-semibold">
                      Received
                    </th>
                    <th className="text-right px-3 py-2 font-semibold">
                      Balance
                    </th>
                    <th className="text-center px-3 py-2 font-semibold">
                      Status
                    </th>
                    <th className="text-left px-3 py-2 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {viewBackup.snapshot.map((log: PaymentLog, idx: number) => (
                    <tr
                      key={String(log.id)}
                      className={`border-t border-border ${
                        log.status ? "bg-[#F3E7C0]" : "hover:bg-muted/30"
                      }`}
                      data-ocid={`backup.snapshot.item.${idx + 1}`}
                    >
                      <td className="px-3 py-1.5">{formatDate(log.date)}</td>
                      <td className="px-3 py-1.5 text-right">
                        {formatCurrency(log.amountPaid)}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {formatCurrency(log.serviceCharge)}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {formatCurrency(log.amountReceived)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-semibold">
                        {log.status ? (
                          <span className="text-emerald-600">₹0</span>
                        ) : (
                          <span className="text-amber-600">
                            {formatCurrency(log.balance)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 text-center">
                        {log.status ? (
                          <span className="bg-[#E8D59A] text-amber-800 rounded-full px-2 py-0.5 text-xs font-semibold uppercase">
                            S
                          </span>
                        ) : (
                          <span className="bg-gray-100 text-gray-600 rounded-full px-2 py-0.5 text-xs font-semibold uppercase">
                            N
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 text-muted-foreground">
                        {log.notes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
