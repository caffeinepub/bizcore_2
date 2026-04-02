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
import { Loader2, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { SlotType } from "../backend";
import { useActor } from "../hooks/useActor";

export default function SlotTypes() {
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  const [newName, setNewName] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editSlotType, setEditSlotType] = useState<SlotType | null>(null);
  const [editName, setEditName] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<bigint | null>(null);

  const isEnabled = !!actor && !isFetching;

  const { data: slotTypes = [], isLoading } = useQuery<SlotType[]>({
    queryKey: ["slotTypes"],
    queryFn: async () => (actor ? actor.getAllSlotTypes() : []),
    enabled: isEnabled,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.createSlotType(newName.toUpperCase());
    },
    onSuccess: () => {
      toast.success("Slot type added");
      queryClient.invalidateQueries({ queryKey: ["slotTypes"] });
      setNewName("");
    },
    onError: () => toast.error("Failed to add slot type"),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !editSlotType) throw new Error("No actor");
      return (actor as any).updateSlotType(
        editSlotType.id,
        editName.toUpperCase(),
      );
    },
    onSuccess: () => {
      toast.success("Slot type updated");
      queryClient.invalidateQueries({ queryKey: ["slotTypes"] });
      setEditDialogOpen(false);
    },
    onError: () => toast.error("Failed to update slot type"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return (actor as any).deleteSlotType(id);
    },
    onSuccess: () => {
      toast.success("Slot type removed");
      queryClient.invalidateQueries({ queryKey: ["slotTypes"] });
      setDeleteConfirmId(null);
    },
    onError: () => {
      toast.error("Failed to remove slot type");
      setDeleteConfirmId(null);
    },
  });

  const openEdit = (s: SlotType) => {
    setEditSlotType(s);
    setEditName(s.name);
    setEditDialogOpen(true);
  };

  return (
    <div className="space-y-5" data-ocid="slot-types.page">
      {/* Add form */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Plus size={15} className="text-[#3E8F73]" />
            Add New Slot Type
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 max-w-md">
            <div className="flex-1 space-y-1">
              <Label htmlFor="slot-name" className="text-xs">
                Slot Type Name *
              </Label>
              <Input
                id="slot-name"
                placeholder="SLOT TYPE NAME"
                value={newName}
                onChange={(e) => setNewName(e.target.value.toUpperCase())}
                onKeyDown={(e) =>
                  e.key === "Enter" && newName && createMutation.mutate()
                }
                className="text-sm uppercase"
                data-ocid="slot-types.name.input"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!newName || createMutation.isPending}
                className="bg-[#222629] hover:bg-[#3a3f44] text-white"
                data-ocid="slot-types.add.button"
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

      {/* Slot types list */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Tag size={15} className="text-[#3E8F73]" />
            All Slot Types ({slotTypes.length})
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
                  <th className="text-right px-4 py-2.5 text-xs font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading &&
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="px-4 py-2.5">
                        <Skeleton className="h-4 w-8" />
                      </td>
                      <td className="px-4 py-2.5">
                        <Skeleton className="h-4 w-36" />
                      </td>
                      <td className="px-4 py-2.5">
                        <Skeleton className="h-4 w-20 ml-auto" />
                      </td>
                    </tr>
                  ))}
                {!isLoading && slotTypes.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="text-center py-10 text-muted-foreground text-sm"
                      data-ocid="slot-types.list.empty_state"
                    >
                      No slot types yet. Add your first slot type above.
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  slotTypes.map((s, idx) => (
                    <tr
                      key={String(s.id)}
                      className="border-t border-border hover:bg-muted/40 transition-colors"
                      data-ocid={`slot-types.item.${idx + 1}`}
                    >
                      <td className="px-4 py-2.5 text-muted-foreground text-xs">
                        {String(s.id)}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <Tag size={12} className="text-[#3E8F73]" />
                          {s.name}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(s)}
                            data-ocid={`slot-types.edit.button.${idx + 1}`}
                          >
                            <Pencil size={12} className="mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteConfirmId(s.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            data-ocid={`slot-types.delete.button.${idx + 1}`}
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
        <DialogContent data-ocid="slot-types.edit.dialog">
          <DialogHeader>
            <DialogTitle>Edit Slot Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label htmlFor="edit-slot-name" className="text-xs">
              Slot Type Name
            </Label>
            <Input
              id="edit-slot-name"
              value={editName}
              onChange={(e) => setEditName(e.target.value.toUpperCase())}
              className="uppercase"
              data-ocid="slot-types.edit-name.input"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              data-ocid="slot-types.edit.cancel.button"
            >
              Cancel
            </Button>
            <Button
              onClick={() => updateMutation.mutate()}
              disabled={!editName || updateMutation.isPending}
              className="bg-[#222629] hover:bg-[#3a3f44] text-white"
              data-ocid="slot-types.edit.save.button"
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
        <AlertDialogContent data-ocid="slot-types.delete.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Slot Type?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the slot type. This action cannot be
              undone. Any related entries may also be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setDeleteConfirmId(null)}
              data-ocid="slot-types.delete.cancel.button"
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
              data-ocid="slot-types.delete.confirm.button"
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
