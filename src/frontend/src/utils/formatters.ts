export const formatCurrency = (amount: bigint): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));

export const timeToDate = (t: bigint): Date => new Date(Number(t / 1_000_000n));

export const dateToTime = (d: Date): bigint => BigInt(d.getTime()) * 1_000_000n;

export const formatDate = (t: bigint): string =>
  timeToDate(t).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const formatDateTime = (t: bigint): string =>
  timeToDate(t).toLocaleString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const calcBalance = (
  amountPaid: number,
  serviceCharge: number,
  amountReceived: number,
  status: boolean,
): number => {
  if (status) return 0;
  return amountPaid + serviceCharge - amountReceived;
};

export const todayInputValue = (): string => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};
