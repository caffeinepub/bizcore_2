import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileDown, FileText, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Customer, Invoice, InvoiceItem } from "../backend";
import { useActor } from "../hooks/useActor";
import { formatCurrency, formatDate } from "../utils/formatters";

export default function Invoices() {
  const { actor, isFetching } = useActor();
  const queryClient = useQueryClient();

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [editingServiceCharge, setEditingServiceCharge] = useState<
    Record<string, string>
  >({});

  const isEnabled = !!actor && !isFetching;

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["customers"],
    queryFn: async () => (actor ? actor.getAllCustomers() : []),
    enabled: isEnabled,
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !selectedCustomer) throw new Error("Select a customer");
      return actor.generateInvoice(BigInt(selectedCustomer));
    },
    onSuccess: (data) => {
      setInvoice(data);
      setEditingServiceCharge({});
      toast.success("Invoice generated");
    },
    onError: () => toast.error("Failed to generate invoice"),
  });

  const serviceChargeMutation = useMutation({
    mutationFn: async ({ id, charge }: { id: bigint; charge: bigint }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateInvoiceServiceCharge(id, charge);
    },
    onSuccess: () => {
      toast.success("Service charge updated");
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
      if (selectedCustomer) generateMutation.mutate();
    },
    onError: () => toast.error("Failed to update service charge"),
  });

  const settleMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.settleInvoiceEntry(id);
    },
    onSuccess: () => {
      toast.success("Entry settled");
      queryClient.invalidateQueries({ queryKey: ["paymentLogs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      if (selectedCustomer) generateMutation.mutate();
    },
    onError: () => toast.error("Failed to settle entry"),
  });

  const handleServiceChargeBlur = (item: InvoiceItem, value: string) => {
    const newCharge = BigInt(Number.parseInt(value) || 0);
    if (newCharge !== item.serviceCharge) {
      serviceChargeMutation.mutate({ id: item.id, charge: newCharge });
    }
  };

  const getCustomerName = (id: bigint) =>
    customers.find((c) => c.id === id)?.name ?? String(id);

  const runningTotals: bigint[] = [];
  if (invoice) {
    let running = 0n;
    for (const item of invoice.entries) {
      running += item.balance;
      runningTotals.push(running);
    }
  }

  const handleDownloadPDF = () => {
    if (!invoice) return;
    const customerName = getCustomerName(invoice.customerId);
    const generatedDate = new Date(
      Number(invoice.generatedAt / 1_000_000n),
    ).toLocaleDateString("en-IN");

    const rows = invoice.entries
      .map((item, idx) => {
        let running = 0n;
        for (let i = 0; i <= idx; i++) running += invoice.entries[i].balance;
        return `<tr>
        <td>${idx + 1}</td>
        <td>${new Date(Number(item.date / 1_000_000n)).toLocaleDateString("en-IN")}</td>
        <td style="text-align:right">&#8377;${Number(item.amountPaid).toLocaleString("en-IN")}</td>
        <td style="text-align:right">&#8377;${Number(item.serviceCharge).toLocaleString("en-IN")}</td>
        <td style="text-align:right">&#8377;${Number(item.amountReceived).toLocaleString("en-IN")}</td>
        <td style="text-align:right;font-weight:bold;color:#b45309">&#8377;${Number(item.balance).toLocaleString("en-IN")}</td>
        <td style="text-align:right">&#8377;${Number(running).toLocaleString("en-IN")}</td>
        <td>${item.notes}</td>
      </tr>`;
      })
      .join("");

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
  <title>Invoice - ${customerName}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 12px; margin: 20px; color: #111; }
    h1 { font-size: 22px; margin: 0; }
    .header { display: flex; justify-content: space-between; margin-bottom: 20px; border-bottom: 2px solid #3E8F73; padding-bottom: 12px; }
    .header-left h1 { color: #222629; }
    .header-right { text-align: right; }
    .total-due { font-size: 20px; font-weight: bold; color: #b45309; }
    .meta { margin-bottom: 16px; font-size: 12px; color: #555; }
    .meta span { font-weight: bold; color: #111; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { background: #CFE7D6; padding: 8px 10px; text-align: left; font-size: 11px; border: 1px solid #ccc; }
    td { padding: 7px 10px; border: 1px solid #ddd; }
    .total-row { background: #E9ECEB; font-weight: bold; }
    @media print { body { margin: 0; } }
  </style></head><body>
  <div class="header">
    <div class="header-left"><h1>INVOICE</h1><div style="color:#3E8F73;font-weight:bold;font-size:13px">BizCore</div></div>
    <div class="header-right"><div>Generated: ${generatedDate}</div><div class="total-due">Total Due: &#8377;${Number(invoice.totalAmount).toLocaleString("en-IN")}</div></div>
  </div>
  <div class="meta">Customer: <span>${customerName}</span></div>
  <table>
    <thead><tr><th>S.No</th><th>Date</th><th>Paid</th><th>S.Charge</th><th>Received</th><th>Balance</th><th>Running Total</th><th>Notes</th></tr></thead>
    <tbody>${rows}
    <tr class="total-row"><td colspan="5" style="text-align:right">GRAND TOTAL</td><td style="text-align:right;color:#b45309">&#8377;${Number(invoice.totalAmount).toLocaleString("en-IN")}</td><td></td><td></td></tr>
    </tbody>
  </table>
  </body></html>`;

    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Please allow popups to download PDF");
      return;
    }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 500);
  };

  return (
    <div className="space-y-5" data-ocid="invoices.page">
      {/* Generator */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileText size={15} className="text-[#3E8F73]" />
            Generate Invoice
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 flex-wrap">
            <Select
              value={selectedCustomer}
              onValueChange={setSelectedCustomer}
            >
              <SelectTrigger
                className="w-64 text-sm"
                data-ocid="invoices.customer.select"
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
            <Button
              type="button"
              onClick={() => generateMutation.mutate()}
              disabled={!selectedCustomer || generateMutation.isPending}
              className="bg-[#222629] hover:bg-[#3a3f44] text-white"
              data-ocid="invoices.generate.button"
            >
              {generateMutation.isPending ? (
                <Loader2 size={14} className="animate-spin mr-2" />
              ) : (
                <FileText size={14} className="mr-2" />
              )}
              Generate
            </Button>
            {invoice && (
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadPDF}
                className="ml-auto gap-2"
                data-ocid="invoices.download-pdf.button"
              >
                <FileDown size={14} />
                Download PDF
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Invoice Table */}
      {invoice && (
        <Card className="shadow-card border-0">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-base font-bold">INVOICE</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Customer:{" "}
                  <span className="font-semibold text-foreground">
                    {getCustomerName(invoice.customerId)}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Generated:{" "}
                  {new Date(
                    Number(invoice.generatedAt / 1_000_000n),
                  ).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">
                  Total Amount Due
                </p>
                <p className="text-2xl font-bold text-amber-600">
                  {formatCurrency(invoice.totalAmount)}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#CFE7D6]">
                    <th className="text-left px-3 py-2.5 font-semibold">
                      S.No
                    </th>
                    <th className="text-left px-3 py-2.5 font-semibold">
                      Date
                    </th>
                    <th className="text-right px-3 py-2.5 font-semibold">
                      Paid
                    </th>
                    <th className="text-right px-3 py-2.5 font-semibold">
                      S. Charge
                    </th>
                    <th className="text-right px-3 py-2.5 font-semibold">
                      Received
                    </th>
                    <th className="text-right px-3 py-2.5 font-semibold">
                      Balance
                    </th>
                    <th className="text-right px-3 py-2.5 font-semibold">
                      Running Total
                    </th>
                    <th className="text-center px-3 py-2.5 font-semibold">
                      Status
                    </th>
                    <th className="text-left px-3 py-2.5 font-semibold">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.entries.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="text-center py-10 text-muted-foreground"
                        data-ocid="invoices.list.empty_state"
                      >
                        No pending entries for this customer
                      </td>
                    </tr>
                  )}
                  {invoice.entries.map((item, idx) => (
                    <tr
                      key={String(item.id)}
                      className={`border-t border-border ${
                        item.status ? "bg-[#F3E7C0]" : "hover:bg-muted/30"
                      }`}
                      data-ocid={`invoices.item.${idx + 1}`}
                    >
                      <td className="px-3 py-2 text-muted-foreground">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2">{formatDate(item.date)}</td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(item.amountPaid)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          className="w-20 text-right border border-border rounded px-1 py-0.5 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-ring"
                          value={
                            editingServiceCharge[String(item.id)] ??
                            String(item.serviceCharge)
                          }
                          onChange={(e) =>
                            setEditingServiceCharge((prev) => ({
                              ...prev,
                              [String(item.id)]: e.target.value,
                            }))
                          }
                          onBlur={(e) =>
                            handleServiceChargeBlur(item, e.target.value)
                          }
                          data-ocid={`invoices.service-charge.input.${idx + 1}`}
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(item.amountReceived)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-amber-600">
                        {formatCurrency(item.balance)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {formatCurrency(runningTotals[idx] ?? 0n)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {item.status ? (
                          <Badge className="bg-[#E8D59A] text-amber-800">
                            SETTLED
                          </Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={() => settleMutation.mutate(item.id)}
                            disabled={settleMutation.isPending}
                            data-ocid={`invoices.settle.button.${idx + 1}`}
                          >
                            <Badge
                              variant="outline"
                              className="cursor-pointer hover:bg-emerald-50 hover:border-emerald-400 text-muted-foreground"
                            >
                              SETTLE
                            </Badge>
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {item.notes}
                      </td>
                    </tr>
                  ))}
                  {invoice.entries.length > 0 && (
                    <tr className="bg-[#E9ECEB] font-semibold border-t-2 border-border">
                      <td
                        colSpan={5}
                        className="px-3 py-2.5 text-right text-xs"
                      >
                        GRAND TOTAL
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm text-amber-700">
                        {formatCurrency(invoice.totalAmount)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm">
                        {formatCurrency(
                          runningTotals[runningTotals.length - 1] ?? 0n,
                        )}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
