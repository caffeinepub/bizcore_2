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
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Customer } from "../backend";
import { useActor } from "../hooks/useActor";
import { formatDate } from "../utils/formatters";

export default function Clients() {
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  const [newName, setNewName] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [editName, setEditName] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<bigint | null>(null);

  const isEnabled = !!actor && !isFetching;

  const { data: customers = [], isLoading } = useQuery<Customer[]>({
    queryKey: ["customers"],
    queryFn: async () => (actor ? actor.getAllCustomers() : []),
    enabled: isEnabled,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.createCustomer(newName.toUpperCase());
    },
    onSuccess: () => {
      toast.success("Customer added");
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setNewName("");
    },
    onError: () => toast.error("Failed to add customer"),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !editCustomer) throw new Error("No actor");
      return actor.updateCustomer(editCustomer.id, editName.toUpperCase());
    },
    onSuccess: () => {
      toast.success("Customer updated");
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setEditDialogOpen(false);
    },
    onError: () => toast.error("Failed to update customer"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return (actor as any).deleteCustomer(id);
    },
    onSuccess: () => {
      toast.success("Client removed");
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setDeleteConfirmId(null);
    },
    onError: () => {
      toast.error("Failed to remove client");
      setDeleteConfirmId(null);
    },
  });

  const openEdit = (c: Customer) => {
    setEditCustomer(c);
    setEditName(c.name);
    setEditDialogOpen(true);
  };

  return (
    <div className="space-y-5" data-ocid="clients.page">
      {/* Add form */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Plus size={15} className="text-[#3E8F73]" />
            Add New Client
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 max-w-md">
            <div className="flex-1 space-y-1">
              <Label htmlFor="client-name" className="text-xs">
                Client Name *
              </Label>
              <Input
                id="client-name"
                placeholder="CLIENT NAME"
                value={newName}
                onChange={(e) => setNewName(e.target.value.toUpperCase())}
                onKeyDown={(e) =>
                  e.key === "Enter" && newName && createMutation.mutate()
                }
                className="text-sm uppercase"
                data-ocid="clients.name.input"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!newName || createMutation.isPending}
                className="bg-[#222629] hover:bg-[#3a3f44] text-white"
                data-ocid="clients.add.button"
              >
                {createMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Plus size={14} />
                )}
                <span className="ml-1">Add</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Clients table */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Users size={15} className="text-[#3E8F73]" />
            All Clients ({customers.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#CFE7D6]">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold">
                    ID
                  </th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold">
                    Name
                  </th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold">
                    Created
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
                {!isLoading && customers.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-center py-10 text-muted-foreground text-sm"
                      data-ocid="clients.list.empty_state"
                    >
                      No clients yet. Add your first client above.
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  customers.map((c, idx) => (
                    <tr
                      key={String(c.id)}
                      className="border-t border-border hover:bg-muted/40 transition-colors"
                      data-ocid={`clients.item.${idx + 1}`}
                    >
                      <td className="px-4 py-2.5 text-muted-foreground text-xs">
                        {String(c.id)}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">{c.name}</td>
                      <td className="px-4 py-2.5 text-muted-foreground text-xs">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(c)}
                            data-ocid={`clients.edit.button.${idx + 1}`}
                          >
                            <Pencil size={12} className="mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteConfirmId(c.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            data-ocid={`clients.delete.button.${idx + 1}`}
                          >
                            <Trash2 size={12} className="mr-1" />
                            Delete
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
        <DialogContent data-ocid="clients.edit.dialog">
          <DialogHeader>
            <DialogTitle>Edit Client</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label htmlFor="edit-name" className="text-xs">
              Client Name
            </Label>
            <Input
              id="edit-name"
              value={editName}
              onChange={(e) => setEditName(e.target.value.toUpperCase())}
              className="uppercase"
              data-ocid="clients.edit-name.input"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              data-ocid="clients.edit.cancel.button"
            >
              Cancel
            </Button>
            <Button
              onClick={() => updateMutation.mutate()}
              disabled={!editName || updateMutation.isPending}
              className="bg-[#222629] hover:bg-[#3a3f44] text-white"
              data-ocid="clients.edit.save.button"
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
        <AlertDialogContent data-ocid="clients.delete.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Client?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the client. This action cannot be
              undone. Any related entries may also be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setDeleteConfirmId(null)}
              data-ocid="clients.delete.cancel.button"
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
              data-ocid="clients.delete.confirm.button"
            >
              {deleteMutation.isPending ? (
                <Loader2 size={14} className="animate-spin mr-1" />
              ) : null}
              Yes, Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
