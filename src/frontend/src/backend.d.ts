import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface SlotType {
    id: bigint;
    name: string;
}
export interface InvoiceItem {
    id: bigint;
    status: boolean;
    balance: bigint;
    date: Time;
    serviceCharge: bigint;
    amountPaid: bigint;
    runningTotal: bigint;
    notes: string;
    amountReceived: bigint;
}
export interface ArchiveLog {
    id: bigint;
    status: boolean;
    balance: bigint;
    date: Time;
    serviceCharge: bigint;
    syncTimestamp: Time;
    amountPaid: bigint;
    slotTypeId: bigint;
    notes: string;
    settleTimestamp?: Time;
    customerId: bigint;
    amountReceived: bigint;
    archivedAt: Time;
}
export type Time = bigint;
export interface PaymentLog {
    id: bigint;
    status: boolean;
    balance: bigint;
    date: Time;
    serviceCharge: bigint;
    syncTimestamp: Time;
    amountPaid: bigint;
    slotTypeId: bigint;
    notes: string;
    settleTimestamp?: Time;
    customerId: bigint;
    amountReceived: bigint;
}
export interface Backup {
    id: bigint;
    snapshot: Array<PaymentLog>;
    entryCount: bigint;
    createdAt: Time;
}
export interface DailyEntry {
    id: bigint;
    status: boolean;
    balance: bigint;
    date: Time;
    serviceCharge: bigint;
    createdAt: Time;
    amountPaid: bigint;
    slotTypeId: bigint;
    notes: string;
    customerId: bigint;
    amountReceived: bigint;
    synced: boolean;
}
export interface Invoice {
    generatedAt: Time;
    entries: Array<InvoiceItem>;
    totalAmount: bigint;
    customerId: bigint;
}
export interface DashboardStats {
    customerWiseSummary: Array<[string, bigint, bigint]>;
    totalPendingAmount: bigint;
    totalServiceRevenue: bigint;
    totalSettledCount: bigint;
    totalCustomers: bigint;
}
export interface UserProfile {
    name: string;
}
export interface Customer {
    id: bigint;
    name: string;
    createdAt: Time;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    archiveSettledEntries(): Promise<bigint>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createBackup(): Promise<bigint>;
    createCustomer(name: string): Promise<bigint>;
    createDailyEntry(date: Time, amountPaid: bigint, serviceCharge: bigint, customerId: bigint, slotTypeId: bigint, status: boolean, amountReceived: bigint, notes: string): Promise<bigint>;
    createSlotType(name: string): Promise<bigint>;
    generateInvoice(customerId: bigint): Promise<Invoice>;
    getAllCustomers(): Promise<Array<Customer>>;
    getAllDailyEntries(): Promise<Array<DailyEntry>>;
    getAllSlotTypes(): Promise<Array<SlotType>>;
    getArchiveLogs(): Promise<Array<ArchiveLog>>;
    getBackups(): Promise<Array<Backup>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCustomer(id: bigint): Promise<Customer | null>;
    getDashboardStats(): Promise<DashboardStats>;
    getPaymentLogs(customerId: bigint | null, startDate: Time | null, endDate: Time | null): Promise<Array<PaymentLog>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    settleInvoiceEntry(id: bigint): Promise<void>;
    updateCustomer(id: bigint, name: string): Promise<void>;
    updateDailyEntryStatus(id: bigint, status: boolean): Promise<void>;
    updateInvoiceServiceCharge(id: bigint, serviceCharge: bigint): Promise<void>;
    updatePaymentLogStatus(id: bigint, status: boolean): Promise<void>;
}
