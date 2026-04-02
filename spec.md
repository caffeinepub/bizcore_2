# BizCore

## Current State
BizCore is a full-stack business management system on ICP with 8 modules: Dashboard, Daily Entry, Payment Logs, Invoices, Clients, Slot Types, Archive, and Backup. The Motoko backend has all CRUD operations. The frontend uses React + TanStack Query. All edit/delete features are present. Authorization uses MixinAuthorization with `requireUser()` that blocks anonymous principals.

Known critical bug: `useActor.ts` calls `actor._initializeAccessControlWithSecret(adminToken)` with an empty string on every actor creation. This call may be failing or causing side effects that break subsequent write operations like `createCustomer` and `createSlotType`. The backend's `requireUser` function only checks `isAnonymous()` -- non-anonymous authenticated users should be allowed, but the auth init call before writes appears to be corrupting actor state.

## Requested Changes (Diff)

### Add
- **PDF download for invoices**: Proper PDF generation using browser print API with a dedicated print stylesheet that renders a clean, professional invoice. Add a "Download PDF" button that triggers a focused print-to-PDF with only the invoice area visible.
- **Search & filter on Daily Entries**: Add client filter dropdown, date range (start/end), and status filter (All/Pending/Settled) above the entries table. Filter happens client-side.
- **Search & filter on Archive page**: Add customer and date range filters.
- **Settlement quick action**: Add a green "Settle" button in each Daily Entry table row (only visible for pending entries) that calls `updateDailyEntryStatus(id, true)` in one click without opening dialog.
- **Auto-sync on entry creation**: After `createDailyEntry` succeeds, immediately call `syncToPaymentLog` by invalidating both `dailyEntries` and `paymentLogs` queries so payment logs update automatically.
- **Fix client/slot creation bug**: Remove the `_initializeAccessControlWithSecret` call from `useActor.ts`. This call is failing silently and blocking all write operations. Authenticated users do not need this call -- the backend `requireUser` only checks `isAnonymous()`.

### Modify
- **useActor.ts**: Remove the `_initializeAccessControlWithSecret(adminToken)` call entirely. Authenticated users are already allowed to write by the backend's `requireUser` check.
- **Invoices page**: Add proper PDF styling with `@media print` CSS, "Download PDF" button that calls `window.print()` with a focused print view showing only the invoice table. Add customer name, date, and total prominently in the print layout.
- **DailyEntry page**: Add filter bar (customer dropdown, date range, status select), filter entries client-side. Add "Settle" quick action button per row.
- **Archive page**: Add filter bar for customer and date range.

### Remove
- `getSecretParameter` import and usage in `useActor.ts` (the adminToken retrieval)

## Implementation Plan
1. Fix `useActor.ts` -- remove `_initializeAccessControlWithSecret` call and `getSecretParameter` import. This is the root fix for client/slot creation.
2. Update `Invoices.tsx` -- add print CSS classes and a PDF-focused print button. Add `@media print` stylesheet in `index.css` to hide everything except the invoice area when printing.
3. Update `DailyEntry.tsx` -- add search/filter bar (client, date range, status), filter entries client-side, add settlement quick action button per row.
4. Update `Archive.tsx` -- add customer and date range filters.
5. Ensure payment log auto-syncs: after daily entry creation, invalidate paymentLogs query.
