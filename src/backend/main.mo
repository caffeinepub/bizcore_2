import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";

import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  // Authorization state
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User Profile Type
  public type UserProfile = {
    name : Text;
  };

  // Data Models
  public type Customer = {
    id : Nat;
    name : Text;
    createdAt : Time.Time;
  };

  public type SlotType = {
    id : Nat;
    name : Text;
  };

  public type DailyEntry = {
    id : Nat;
    date : Time.Time;
    amountPaid : Nat;
    serviceCharge : Nat;
    customerId : Nat;
    slotTypeId : Nat;
    status : Bool; // true = S (settled), false = N (not settled)
    amountReceived : Nat;
    balance : Nat;
    notes : Text;
    createdAt : Time.Time;
    synced : Bool;
  };

  public type PaymentLog = {
    id : Nat;
    date : Time.Time;
    amountPaid : Nat;
    serviceCharge : Nat;
    customerId : Nat;
    slotTypeId : Nat;
    status : Bool;
    amountReceived : Nat;
    balance : Nat;
    notes : Text;
    syncTimestamp : Time.Time;
    settleTimestamp : ?Time.Time;
  };

  public type ArchiveLog = {
    id : Nat;
    date : Time.Time;
    amountPaid : Nat;
    serviceCharge : Nat;
    customerId : Nat;
    slotTypeId : Nat;
    status : Bool;
    amountReceived : Nat;
    balance : Nat;
    notes : Text;
    syncTimestamp : Time.Time;
    settleTimestamp : ?Time.Time;
    archivedAt : Time.Time;
  };

  public type Backup = {
    id : Nat;
    createdAt : Time.Time;
    entryCount : Nat;
    snapshot : [PaymentLog];
  };

  public type DashboardStats = {
    totalSettledCount : Nat;
    totalServiceRevenue : Nat;
    totalPendingAmount : Nat;
    totalCustomers : Nat;
    customerWiseSummary : [(Text, Nat, Nat)]; // (name, total_due, pending_count)
  };

  public type Invoice = {
    customerId : Nat;
    generatedAt : Time.Time;
    totalAmount : Nat;
    entries : [InvoiceItem];
  };

  public type InvoiceItem = {
    id : Nat;
    date : Time.Time;
    amountPaid : Nat;
    serviceCharge : Nat;
    status : Bool;
    balance : Nat;
    amountReceived : Nat;
    notes : Text;
    runningTotal : Nat;
  };

  // Storage
  let userProfiles = Map.empty<Principal, UserProfile>();
  let customers = Map.empty<Nat, Customer>();
  let slotTypes = Map.empty<Nat, SlotType>();
  let dailyEntries = Map.empty<Nat, DailyEntry>();
  let paymentLogs = Map.empty<Nat, PaymentLog>();
  let archiveLogs = Map.empty<Nat, ArchiveLog>();
  let backups = Map.empty<Nat, Backup>();

  // ID counters
  var nextCustomerId : Nat = 1;
  var nextSlotTypeId : Nat = 1;
  var nextDailyEntryId : Nat = 1;
  var nextPaymentLogId : Nat = 1;
  var nextArchiveLogId : Nat = 1;
  var nextBackupId : Nat = 1;

  // Helper: Require authenticated user (non-anonymous only)
  // Any logged-in principal is allowed to perform write operations
  func requireUser(caller : Principal) {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: Must be logged in");
    };
  };

  // Helper: Calculate balance
  func calculateBalance(amountPaid : Nat, serviceCharge : Nat, amountReceived : Nat, status : Bool) : Nat {
    if (status) { 0 } else {
      let total = amountPaid + serviceCharge;
      if (total > amountReceived) { total - amountReceived } else { 0 };
    };
  };

  // Helper: Convert text to uppercase (simplified)
  func toUpperCase(text : Text) : Text {
    text;
  };

  // ============ USER PROFILE FUNCTIONS ============

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (caller.isAnonymous()) {
      return null;
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (caller.isAnonymous()) {
      Runtime.trap("Unauthorized: Must be logged in");
    };
    userProfiles.add(caller, profile);
  };

  // ============ CUSTOMER FUNCTIONS ============

  public shared ({ caller }) func createCustomer(name : Text) : async Nat {
    requireUser(caller);
    let id = nextCustomerId;
    nextCustomerId += 1;
    let customer : Customer = {
      id;
      name = toUpperCase(name);
      createdAt = Time.now();
    };
    customers.add(id, customer);
    id;
  };

  public shared ({ caller }) func updateCustomer(id : Nat, name : Text) : async () {
    requireUser(caller);
    switch (customers.get(id)) {
      case (null) { Runtime.trap("Customer not found") };
      case (?existing) {
        let updated : Customer = {
          existing with name = toUpperCase(name);
        };
        customers.add(id, updated);
      };
    };
  };

  public shared ({ caller }) func deleteCustomer(id : Nat) : async () {
    requireUser(caller);
    switch (customers.get(id)) {
      case (null) { Runtime.trap("Customer not found") };
      case (?_) {
        customers.remove(id);
      };
    };
  };

  public query func getCustomer(id : Nat) : async ?Customer {
    customers.get(id);
  };

  public query func getAllCustomers() : async [Customer] {
    customers.values().toArray();
  };

  // ============ SLOT TYPE FUNCTIONS ============

  public shared ({ caller }) func createSlotType(name : Text) : async Nat {
    requireUser(caller);
    let id = nextSlotTypeId;
    nextSlotTypeId += 1;
    let slotType : SlotType = {
      id;
      name = toUpperCase(name);
    };
    slotTypes.add(id, slotType);
    id;
  };

  public shared ({ caller }) func updateSlotType(id : Nat, name : Text) : async () {
    requireUser(caller);
    switch (slotTypes.get(id)) {
      case (null) { Runtime.trap("Slot type not found") };
      case (?existing) {
        let updated : SlotType = {
          existing with name = toUpperCase(name);
        };
        slotTypes.add(id, updated);
      };
    };
  };

  public shared ({ caller }) func deleteSlotType(id : Nat) : async () {
    requireUser(caller);
    switch (slotTypes.get(id)) {
      case (null) { Runtime.trap("Slot type not found") };
      case (?_) {
        slotTypes.remove(id);
      };
    };
  };

  public query func getAllSlotTypes() : async [SlotType] {
    slotTypes.values().toArray();
  };

  // ============ DAILY ENTRY FUNCTIONS ============

  public shared ({ caller }) func createDailyEntry(
    date : Time.Time,
    amountPaid : Nat,
    serviceCharge : Nat,
    customerId : Nat,
    slotTypeId : Nat,
    status : Bool,
    amountReceived : Nat,
    notes : Text,
  ) : async Nat {
    requireUser(caller);
    let id = nextDailyEntryId;
    nextDailyEntryId += 1;
    let balance = calculateBalance(amountPaid, serviceCharge, amountReceived, status);
    let entry : DailyEntry = {
      id;
      date;
      amountPaid;
      serviceCharge;
      customerId;
      slotTypeId;
      status;
      amountReceived;
      balance;
      notes;
      createdAt = Time.now();
      synced = false;
    };
    dailyEntries.add(id, entry);
    id;
  };

  public shared ({ caller }) func updateDailyEntry(
    id : Nat,
    date : Time.Time,
    amountPaid : Nat,
    serviceCharge : Nat,
    customerId : Nat,
    slotTypeId : Nat,
    status : Bool,
    amountReceived : Nat,
    notes : Text,
  ) : async () {
    requireUser(caller);
    switch (dailyEntries.get(id)) {
      case (null) { Runtime.trap("Daily entry not found") };
      case (?existing) {
        let balance = calculateBalance(amountPaid, serviceCharge, amountReceived, status);
        let updated : DailyEntry = {
          existing with
          date;
          amountPaid;
          serviceCharge;
          customerId;
          slotTypeId;
          status;
          amountReceived;
          balance;
          notes;
          synced = false;
        };
        dailyEntries.add(id, updated);
      };
    };
  };

  public shared ({ caller }) func deleteDailyEntry(id : Nat) : async () {
    requireUser(caller);
    switch (dailyEntries.get(id)) {
      case (null) { Runtime.trap("Daily entry not found") };
      case (?_) {
        dailyEntries.remove(id);
      };
    };
  };

  public shared ({ caller }) func updateDailyEntryStatus(id : Nat, status : Bool) : async () {
    requireUser(caller);
    switch (dailyEntries.get(id)) {
      case (null) { Runtime.trap("Daily entry not found") };
      case (?entry) {
        let balance = calculateBalance(entry.amountPaid, entry.serviceCharge, entry.amountReceived, status);
        let updated : DailyEntry = {
          entry with
          status;
          balance;
        };
        dailyEntries.add(id, updated);
        await syncDailyEntryToPaymentLog(id);
      };
    };
  };

  public query func getAllDailyEntries() : async [DailyEntry] {
    dailyEntries.values().toArray();
  };

  // ============ PAYMENT LOG FUNCTIONS ============

  func syncDailyEntryToPaymentLog(dailyEntryId : Nat) : async () {
    switch (dailyEntries.get(dailyEntryId)) {
      case (null) { Runtime.trap("Daily entry not found") };
      case (?entry) {
        let existingLog = paymentLogs.values().find(
          func(log : PaymentLog) : Bool {
            log.customerId == entry.customerId and log.date == entry.date and log.slotTypeId == entry.slotTypeId;
          },
        );

        switch (existingLog) {
          case (?existing) {
            let settleTimestamp = if (entry.status) { ?Time.now() } else { null };
            let updated : PaymentLog = {
              existing with
              amountPaid = entry.amountPaid;
              serviceCharge = entry.serviceCharge;
              status = entry.status;
              amountReceived = entry.amountReceived;
              balance = entry.balance;
              notes = entry.notes;
              syncTimestamp = Time.now();
              settleTimestamp;
            };
            paymentLogs.add(existing.id, updated);
          };
          case (null) {
            let id = nextPaymentLogId;
            nextPaymentLogId += 1;
            let settleTimestamp = if (entry.status) { ?Time.now() } else { null };
            let newLog : PaymentLog = {
              id;
              date = entry.date;
              amountPaid = entry.amountPaid;
              serviceCharge = entry.serviceCharge;
              customerId = entry.customerId;
              slotTypeId = entry.slotTypeId;
              status = entry.status;
              amountReceived = entry.amountReceived;
              balance = entry.balance;
              notes = entry.notes;
              syncTimestamp = Time.now();
              settleTimestamp;
            };
            paymentLogs.add(id, newLog);
          };
        };

        let syncedEntry : DailyEntry = {
          entry with synced = true;
        };
        dailyEntries.add(dailyEntryId, syncedEntry);
      };
    };
  };

  public shared ({ caller }) func updatePaymentLogStatus(id : Nat, status : Bool) : async () {
    requireUser(caller);
    switch (paymentLogs.get(id)) {
      case (null) { Runtime.trap("Payment log not found") };
      case (?log) {
        let (amountReceived, balance, settleTimestamp) = if (status) {
          (log.amountPaid + log.serviceCharge, 0, ?Time.now());
        } else {
          let bal = calculateBalance(log.amountPaid, log.serviceCharge, log.amountReceived, false);
          (log.amountReceived, bal, null);
        };
        let updated : PaymentLog = {
          log with
          status;
          amountReceived;
          balance;
          settleTimestamp;
        };
        paymentLogs.add(id, updated);
      };
    };
  };

  public shared ({ caller }) func updateInvoiceServiceCharge(id : Nat, serviceCharge : Nat) : async () {
    requireUser(caller);
    switch (paymentLogs.get(id)) {
      case (null) { Runtime.trap("Payment log not found") };
      case (?log) {
        let balance = calculateBalance(log.amountPaid, serviceCharge, log.amountReceived, log.status);
        let updated : PaymentLog = {
          log with
          serviceCharge;
          balance;
        };
        paymentLogs.add(id, updated);
      };
    };
  };

  public shared ({ caller }) func settleInvoiceEntry(id : Nat) : async () {
    requireUser(caller);
    await updatePaymentLogStatus(id, true);
  };

  public query func getPaymentLogs(customerId : ?Nat, startDate : ?Time.Time, endDate : ?Time.Time) : async [PaymentLog] {
    let filtered = paymentLogs.values().filter(
      func(log : PaymentLog) : Bool {
        let customerMatch = switch (customerId) {
          case (null) { true };
          case (?cid) { log.customerId == cid };
        };
        let dateMatch = switch (startDate, endDate) {
          case (null, null) { true };
          case (?start, null) { log.date >= start };
          case (null, ?end) { log.date <= end };
          case (?start, ?end) { log.date >= start and log.date <= end };
        };
        customerMatch and dateMatch;
      },
    );
    filtered.toArray();
  };

  // ============ ARCHIVE FUNCTIONS ============

  public shared ({ caller }) func archiveSettledEntries() : async Nat {
    requireUser(caller);
    await archiveSettledEntriesInternal();
  };

  public query func getArchiveLogs() : async [ArchiveLog] {
    archiveLogs.values().toArray();
  };

  // ============ BACKUP FUNCTIONS ============

  public shared ({ caller }) func createBackup() : async Nat {
    requireUser(caller);
    let id = nextBackupId;
    nextBackupId += 1;
    let snapshot = paymentLogs.values().toArray();
    let backup : Backup = {
      id;
      createdAt = Time.now();
      entryCount = snapshot.size();
      snapshot;
    };
    backups.add(id, backup);
    id;
  };

  public query func getBackups() : async [Backup] {
    backups.values().toArray();
  };

  // ============ DASHBOARD & REPORTING ============

  public query func getDashboardStats() : async DashboardStats {
    var totalSettledCount = 0;
    var totalServiceRevenue = 0;
    var totalPendingAmount = 0;

    let customerSummaryMap = Map.empty<Nat, (Nat, Nat)>();

    for (log in paymentLogs.values()) {
      if (log.status) {
        totalSettledCount += 1;
        totalServiceRevenue += log.serviceCharge;
      } else {
        totalPendingAmount += log.balance;
        let (currentDue, currentCount) = switch (customerSummaryMap.get(log.customerId)) {
          case (null) { (0, 0) };
          case (?data) { data };
        };
        customerSummaryMap.add(log.customerId, (currentDue + log.balance, currentCount + 1));
      };
    };

    let customerWiseSummary = customerSummaryMap.entries().map<(Nat, (Nat, Nat)), (Text, Nat, Nat)>(
        func((customerId, (totalDue, pendingCount)) : (Nat, (Nat, Nat))) : (Text, Nat, Nat) {
          let customerName = switch (customers.get(customerId)) {
            case (null) { "Unknown" };
            case (?c) { c.name };
          };
          (customerName, totalDue, pendingCount);
        },
      ).toArray();

    {
      totalSettledCount;
      totalServiceRevenue;
      totalPendingAmount;
      totalCustomers = customers.size();
      customerWiseSummary;
    };
  };

  public query func generateInvoice(customerId : Nat) : async Invoice {
    let customerLogs = paymentLogs.values().filter(
      func(log : PaymentLog) : Bool {
        log.customerId == customerId and not log.status;
      },
    );

    var runningTotal = 0;
    let items = customerLogs.map(
        func(log : PaymentLog) : InvoiceItem {
          runningTotal += log.balance;
          {
            id = log.id;
            date = log.date;
            amountPaid = log.amountPaid;
            serviceCharge = log.serviceCharge;
            status = log.status;
            balance = log.balance;
            amountReceived = log.amountReceived;
            notes = log.notes;
            runningTotal;
          };
        },
      ).toArray();

    {
      customerId;
      generatedAt = Time.now();
      totalAmount = runningTotal;
      entries = items;
    };
  };

  // ============ AUTOMATION: HEARTBEAT ============

  var lastArchiveCheck : Time.Time = 0;

  system func heartbeat() : async () {
    let now = Time.now();
    let oneHour : Time.Time = 3_600_000_000_000;

    if (now - lastArchiveCheck >= oneHour) {
      lastArchiveCheck := now;

      let currentHour = (now / 3_600_000_000_000) % 24;
      let currentDay = (now / 86_400_000_000_000) % 7;

      if (currentDay == 0 and currentHour == 23) {
        ignore await archiveSettledEntriesInternal();
      };
    };
  };

  func archiveSettledEntriesInternal() : async Nat {
    var count = 0;
    let settled = paymentLogs.values().filter(func(log : PaymentLog) : Bool { log.status });
    for (log in settled) {
      let archiveId = nextArchiveLogId;
      nextArchiveLogId += 1;
      let archive : ArchiveLog = {
        id = archiveId;
        date = log.date;
        amountPaid = log.amountPaid;
        serviceCharge = log.serviceCharge;
        customerId = log.customerId;
        slotTypeId = log.slotTypeId;
        status = log.status;
        amountReceived = log.amountReceived;
        balance = log.balance;
        notes = log.notes;
        syncTimestamp = log.syncTimestamp;
        settleTimestamp = log.settleTimestamp;
        archivedAt = Time.now();
      };
      archiveLogs.add(archiveId, archive);
      paymentLogs.remove(log.id);
      count += 1;
    };
    count;
  };
};
