import type { ModuleId, BusinessType } from '../../core/types/domain';

export type TrainingLesson = {
  id: string;
  module: ModuleId;
  section: string;
  title: string;
  why: string;
  instructions: string[];
  practice: string;
  safety?: string;
};

type ModuleLesson = Omit<TrainingLesson, 'id' | 'module'>;

const lesson = (section: string, title: string, why: string, instructions: string[], practice: string, safety?: string): ModuleLesson =>
  ({ section, title, why, instructions, practice, safety });

const COMMON: Partial<Record<ModuleId, ModuleLesson[]>> = {
  dashboard: [
    lesson('Getting started','Read your workspace dashboard','Understand the business snapshot before changing records.',['Identify the key summary cards and what each measures.','Open the recent activity area and inspect an item.','Use a dashboard shortcut to open its destination.'],'Open a dashboard section and return to the dashboard.'),
    lesson('Navigation','Move between workspace sections','Learn where each feature lives in your workspace.',['Use the left sidebar to open each available section.','Notice which sections are grouped under Operations, Finance & Intelligence and Administration.','Switch workspaces only through the workspace switcher.'],'Open two different sidebar sections, then return to the dashboard.'),
  ],
  inventory: [
    lesson('Create','Add a product or stock item','Create a genuine catalogue record with accurate details.',['Open Inventory and choose the product creation action.','Enter the product name, SKU or code, category, unit and selling price where those fields are available.','Save and confirm the new item appears in the catalogue.'],'Add a real product you currently sell or stock.'),
    lesson('Maintain','Edit product details','Keep product information accurate as prices and descriptions change.',['Open an existing product.','Choose Edit and change a safe field such as its description.','Save and reopen the product to confirm the change.'],'Edit a product description and verify the saved value.'),
    lesson('Find records','Search, filter and sort inventory','Find the right item quickly in a growing catalogue.',['Use the search field with a product name or SKU.','Apply an available category, status or stock filter.','Change the sort order if the page provides one.'],'Search for a product and apply at least one filter.'),
    lesson('Stock control','Record stock received or adjusted','Understand the difference between product setup and actual stock movement.',['Open the stock receiving or adjustment workflow available to your role.','Select the correct item and location.','Enter only quantities supported by a real receipt or verified count.','Review the movement before saving.'],'Use the appropriate workflow to record a real, verified stock movement.','Never invent opening quantities or increase stock just to complete training.'),
    lesson('Remove and recover','Archive, remove or restore an item','Learn the available lifecycle controls for catalogue records.',['Open a non-critical record that is safe to use for practice.','Inspect the available archive or remove action and read its confirmation.','If the page supports restoration, locate the archived/deleted view and restore the practice record.'],'Practice with a disposable test item only, and restore it if the application offers that feature.','Never remove a live product that has sales, stock movements or financial history. If the page has no restore function, read the explanation and ask an Owner before destructive action.'),
    lesson('Output','Export or print inventory information','Learn how to take inventory information outside the workspace.',['Open the inventory list or report.','Set the required date, location or status filters.','Use an export or print action only if it is available to your role.'],'Export or print a filtered inventory view if the feature is available.'),
  ],
  sales: [
    lesson('Create','Record a sale','Learn the normal sales workflow from item selection to confirmation.',['Open Sales or the POS workflow.','Select the correct customer if required.','Add the items and quantities actually being sold.','Review totals, discounts and payment details before confirming.'],'Complete a genuine sale only when authorised; otherwise follow the screen and stop before final confirmation.','Do not create a fake sale or payment for training.'),
    lesson('Review','Find a sale and inspect its details','Understand the transaction record and its receipt.',['Open Sales History or the available transaction list.','Search by a sale number, customer or date.','Open a transaction and review its items and payment status.','Use receipt preview or reprint only where supported.'],'Find an existing sale and open its details.'),
    lesson('Returns','Process a return or refund','Understand the difference between returned goods, cash refunds and debt adjustments.',['Open a genuine sale and locate the return/refund action if your role permits it.','Review the items and quantities being returned.','Choose the correct refund or balance treatment.','Review the final effect before confirming.'],'Study the return workflow; process only a real, authorised return.','Never issue a test refund or alter a real customer's balance to complete training.'),
    lesson('Find records','Search, filter and export sales','Use sales history and reports to answer business questions.',['Search by customer, receipt number or date.','Apply the available status and date filters.','Open the relevant sales report and use export if enabled.'],'Find a sale using a search and a date/status filter.'),
  ],
  customers: [
    lesson('Create','Add a customer','Create a clean customer profile for future transactions.',['Open Customers and choose Add Customer.','Enter the customer's correct name and only the contact details they have provided.','Save and confirm the customer appears in the directory.'],'Add a real customer with permission to store their details.'),
    lesson('Maintain','Edit a customer','Keep customer contact details and profile information up to date.',['Open a customer profile.','Choose Edit and update a verified field.','Save and reopen the profile to confirm the change.'],'Update a verified customer detail.'),
    lesson('Find records','Search, filter and export customers','Find customer profiles without creating duplicates.',['Search by name, phone or email.','Use available filters to narrow the list.','Open a customer record and review its linked activity.','Use export only if it is available and permitted.'],'Find an existing customer using search and an available filter.'),
    lesson('Remove and recover','Archive, remove or restore a customer','Understand how the customer directory handles inactive records.',['Inspect the customer actions menu.','Read the warning before archiving or removing a record.','If restoration is supported, locate the archived list and restore a safe practice record.'],'Use a disposable test customer for lifecycle practice only.','Do not delete a customer with linked sales, refunds or balances.'),
  ],
  purchases: [
    lesson('Create','Create a purchase record','Learn how to record goods bought from a supplier.',['Open Purchases and choose the appropriate new purchase action.','Select the correct supplier and enter the actual goods and quantities.','Review the purchase before saving.'],'Create a purchase only for a genuine supplier transaction.'),
    lesson('Receiving','Receive goods into inventory','Understand that ordered goods are not stock until actually received.',['Open a confirmed purchase or goods-receiving workflow.','Compare the delivery with the supplier document.','Record only quantities physically received and accepted.','Confirm the resulting stock movement.'],'Receive a real delivery that has arrived.','Do not mark ordered or undelivered goods as received.'),
    lesson('Invoice scanner','Upload and review a supplier invoice','Learn how invoice extraction assists data entry.',['Open the AI Invoice Scanner if it is enabled for this plan and role.','Upload a supplier invoice you are authorised to process.','Review every extracted field against the original document.','Save only after correcting any errors.'],'Use a genuine invoice or a clearly labelled sample invoice and review the extraction without posting inaccurate business data.','AI extraction is not proof of goods received and must not create stock or payments by itself.'),
    lesson('Returns','Process a purchase return','Understand supplier credit versus cash refunds.',['Open the relevant purchase or supplier record.','Locate the purchase-return action if available.','Record only goods actually returned.','Review whether the outcome is supplier credit or cash refund.'],'Review the workflow; post only a real, authorised supplier return.'),
    lesson('Find records','Search and filter purchases','Locate a purchase by supplier, reference or date.',['Search the purchase list.','Apply date, supplier or status filters.','Open a record and inspect its receiving/payment status.'],'Find an existing purchase and inspect its details.'),
  ],
  suppliers: [
    lesson('Create','Add a supplier','Create a reliable supplier directory entry.',['Open Suppliers and choose Add Supplier.','Enter the supplier name and verified contact information.','Save and confirm the supplier appears in the list.'],'Add a real supplier your business works with.'),
    lesson('Maintain','Edit supplier details','Keep supplier contacts and payment terms accurate.',['Open a supplier profile.','Edit a verified contact or payment-term field.','Save and confirm the update.'],'Update one verified supplier detail.'),
    lesson('Find records','Search, filter and review supplier activity','Find a supplier and understand linked purchases and balances.',['Search by supplier name or contact.','Apply available status filters.','Open the supplier profile and inspect linked activity.'],'Find a supplier and inspect its profile.'),
    lesson('Remove and recover','Archive or restore a supplier','Understand how inactive suppliers are handled.',['Inspect the supplier actions menu.','Read the archive/remove confirmation.','If supported, locate archived suppliers and restore a safe practice record.'],'Use a disposable test supplier only for lifecycle practice.','Do not remove suppliers with linked purchases or balances.'),
  ],
  expenses: [
    lesson('Create','Record a business expense','Record spending with the correct category and supporting information.',['Open Expenses and choose Add Expense.','Enter the actual amount, date, category and payment method.','Attach a receipt where supported.','Review and save.'],'Record a genuine expense only.','Never invent expenses or use a fake payment to finish this lesson.'),
    lesson('Maintain','Edit or void an expense','Understand the difference between correcting and reversing a posted expense.',['Open an existing expense.','Inspect the available edit or void action.','Read the audit and reversal warning before proceeding.'],'Review the correction workflow; void only an expense that genuinely needs reversal and that you are authorised to change.'),
    lesson('Find records','Search, filter and export expenses','Review spending by date, category and status.',['Search the expense list.','Apply date, category or status filters.','Open the relevant report and export if enabled.'],'Find an expense and apply a date or category filter.'),
  ],
  finance: [
    lesson('Setup','Configure financial accounts and mappings','Ensure each payment method has a real destination before posting transactions.',['Open Finance setup.','Review the cash, bank, POS settlement or mobile-money accounts that your business actually uses.','Map each payment method and expense category to the correct account.','Save and verify the mapping.'],'Review the mappings with the workspace Owner or finance lead.','Never invent account balances or payment destinations. Do not post transactions while required mappings are missing.'),
    lesson('Opening balances','Understand opening balances','Learn how verified starting balances enter the ledger.',['Open the opening-balance area if enabled.','Review the account, date and supporting evidence required.','Compare the proposed balance with verified source records.'],'Inspect the workflow; enter an opening balance only when supported by reconciled records.'),
    lesson('Ledger','Review journals and account activity','Understand how posted transactions appear in financial records.',['Open the chart of accounts or ledger.','Open a journal entry and inspect its debit and credit lines.','Trace a posted sale, expense or payment to its financial account.'],'Inspect an existing journal without editing or deleting it.'),
    lesson('Corrections','Understand reversals and audit history','Learn why posted financial entries are reversed rather than silently edited or deleted.',['Open a posted entry.','Review its source transaction and audit history.','Locate the supported reversal workflow, if your role permits it.'],'Review the reversal process; perform one only for a real, authorised correction.'),
    lesson('Reports','Review financial reports','Read cash, bank, income and expense reporting available to your plan.',['Select a date range.','Open the relevant financial report.','Compare report totals with the underlying transactions.','Export only if enabled.'],'Open a financial report and change its date range.'),
  ],
  reports: [
    lesson('Explore','Choose the correct report','Understand the difference between inventory, sales, purchase and finance reports.',['Open Reports.','Review the available report categories and their descriptions.','Select a report that answers a real business question.'],'Open one report and identify its source period and metrics.'),
    lesson('Analyse','Filter and compare report results','Use dates and supported filters to produce meaningful results.',['Set a date range.','Apply available location, category or status filters.','Compare the result with the underlying operational records.'],'Change the date range and apply one available filter.'),
    lesson('Export','Export or print a report','Take a report outside Velqora when your role and plan allow it.',['Open a report with the required filters.','Use the available export or print control.','Check the exported file before sharing it.'],'Export or print a report if the feature is enabled.'),
  ],
  ai_assistant: [
    lesson('Ask','Ask the AI Assistant a business question','Use the assistant for supported read-only summaries and guidance.',['Open AI Assistant.','Ask a question about your workspace operations.','Review the sources, scope and date range of the response.'],'Ask a real operational question and review the answer.'),
    lesson('History','Find and manage AI conversation history','Return to previous conversations and manage your own history.',['Open the conversation history.','Reopen a previous conversation.','Use delete only for a conversation you no longer need.'],'Reopen a previous conversation if one exists, or start a new one.'),
  ],
  settings: [
    lesson('Workspace profile','Review workspace settings','Understand the business profile and preferences configured for this workspace.',['Open Settings.','Review the organisation profile, currency, timezone and supported preferences.','Change only verified details and save if a change is required.'],'Review the workspace profile and confirm the displayed details are correct.'),
    lesson('Team access','Invite and manage team members','Learn how roles control access to business data and actions.',['Open team or member management.','Review the permissions available to each role.','Invite a teammate only when authorised and using their correct email.','Confirm that managers and staff receive only their intended permissions.'],'Review your current membership and role. Owners/admins may invite a teammate if appropriate.'),
    lesson('Security','Review access and audit history','Understand who can access this workspace and where changes are recorded.',['Review active members and invitations.','Locate the available audit history.','Know how to revoke access when a teammate leaves.'],'Locate the team access controls and audit history.'),
  ],
  billing: [
    lesson('Subscription','Understand your plan and trial','Know the workspace limits and features included in the current subscription.',['Open Subscription & Billing.','Review the current plan, trial or renewal status.','Check workspace and feature limits before creating another workspace.'],'Review the current subscription details.'),
    lesson('Payments','Review payment history','Understand how subscription payments are verified.',['Open billing history.','Review payment statuses and references.','Use the supported payment flow for a genuine subscription payment.'],'Inspect the payment history; do not make a payment solely for training.'),
  ],
};

const SPECIALIST: Partial<Record<BusinessType, Partial<Record<ModuleId, ModuleLesson[]>>>> = {
  restaurant: {
    restaurant_operations: [
      lesson('Menu','Create and maintain menu items','Keep the menu, prices and availability accurate.',['Open Restaurant Operations and locate Menu.','Add or edit a genuine menu item and its price.','Review category and availability settings.'],'Create or update a real menu item.'),
      lesson('Tables','Manage dining tables','Understand table setup and availability.',['Open the tables area.','Review table names/numbers and statuses.','Use the supported action to update a table.'],'Review the table list and update a safe table setting if needed.'),
      lesson('Kitchen','Follow kitchen order workflow','Understand how an order moves from POS to preparation and completion.',['Open the kitchen/order workflow.','Inspect an existing order and its status.','Follow the available status progression without changing a real order unnecessarily.'],'Trace an existing order through its available kitchen statuses.'),
      lesson('Recipes','Review recipes and stock links','Understand how recipe ingredients connect restaurant operations to inventory.',['Open recipes if available.','Inspect ingredient quantities and linked stock items.','Confirm the recipe uses the correct inventory items.'],'Review a recipe and its ingredient links if this feature is enabled.'),
    ],
    restaurant_pos: [
      lesson('Checkout','Take a restaurant order','Learn dine-in, takeaway or delivery checkout.',['Open Restaurant POS.','Choose the correct order type and table/customer details.','Add menu items and quantities.','Review the order total and payment method.'],'Practise the order flow without submitting a fake paid order.'),
      lesson('Receipts','Print and reprint a receipt','Learn the receipt controls and supported printer layout.',['Open a completed genuine order.','Preview its receipt.','Use Print or Reprint where available.','Check printer paper size and browser print settings.'],'Preview or reprint a genuine receipt; use browser print preview to check layout.'),
    ],
  },
  hotel: {
    hotel_rooms: [
      lesson('Rooms','Add and maintain rooms','Keep room numbers, types, rates and readiness accurate.',['Open Room Management.','Add or edit a real room using your hotel’s room details.','Review its availability and status.'],'Review or update a genuine room record.'),
    ],
    hotel_reservations: [
      lesson('Bookings','Create and manage a reservation','Learn how guest stays are scheduled.',['Open Reservations.','Enter verified guest details and stay dates.','Select an available room and review the booking.','Save only a genuine reservation.'],'Review an existing reservation or create a real booking.','Do not invent guest identities or create fake occupancy.'),
      lesson('Guest journey','Understand check-in and check-out','Learn the lifecycle of a guest stay.',['Open a reservation.','Review the supported check-in action and required details.','Review check-out and settlement requirements.'],'Trace an existing reservation; process only a real guest check-in or check-out.'),
    ],
    hotel_housekeeping: [
      lesson('Housekeeping','Update room cleaning status','Understand how housekeeping work is assigned and completed.',['Open Housekeeping.','Review pending and completed tasks.','Open a task and inspect the supported status controls.'],'Review a housekeeping task and update only a real room status.'),
    ],
  },
  car_dealership: {
    dealer_stock: [lesson('Vehicles','Add and maintain vehicle stock','Keep vehicle details and availability accurate.',['Open Vehicle Inventory.','Add or edit a real vehicle using verified details.','Review its status and linked deal activity.'],'Review or update a genuine vehicle record.')],
    dealer_leads: [lesson('Leads','Capture and follow up a lead','Keep customer enquiries and follow-ups organised.',['Open Customers & Leads.','Review lead details and contact permission.','Update its follow-up status using the supported controls.'],'Review a genuine lead and update its follow-up status.')],
    dealer_test_drives: [lesson('Test drives','Schedule and record a test drive','Understand vehicle availability and customer scheduling.',['Open Test Drives.','Review a genuine booking and vehicle assignment.','Inspect the status and follow-up details.'],'Review an existing test drive or schedule a real one.')],
    dealer_deals: [lesson('Deals','Manage a vehicle deal','Understand the deal record and payment milestones.',['Open Sales & Deals.','Inspect the vehicle, customer and agreed deal details.','Review payment and delivery status.'],'Review an existing deal; record payments only when received.')],
    dealer_workshop: [lesson('Workshop','Manage a service job','Understand workshop jobs and service status.',['Open Workshop.','Review a service job and vehicle details.','Inspect available job status and notes.'],'Review a genuine service job.')],
  },
  logistics: {
    logistics_dispatch: [lesson('Dispatch','Create and dispatch a consignment','Learn how a delivery job is registered and assigned.',['Open Dispatch & Deliveries.','Enter the real consignment, recipient and delivery details.','Assign a driver or dispatch resource where supported.','Review the dispatch record before saving.'],'Create or review a genuine consignment.')],
    logistics_tracking: [lesson('Tracking','Update delivery milestones','Understand how delivery status and proof are recorded.',['Open Delivery Tracking.','Find a consignment by its reference.','Review the available in-transit, delivered, failed or returned statuses.','Record proof of delivery only when it exists.'],'Trace a real consignment and inspect its latest milestone.','Never mark a delivery completed without actual delivery evidence.'),
    ],
    logistics_reports: [lesson('Logistics reporting','Analyse delivery performance','Understand pending, in-transit, completed, failed and returned delivery metrics.',['Open Logistics Reports.','Set a reporting period.','Review delivery exceptions and completion metrics.','Export only if the feature is enabled.'],'Open a logistics report and apply a date filter.')],
  },
  real_estate: {
    real_estate_leases: [lesson('Properties and leases','Manage properties, tenants and leases','Understand how units, tenants, rental terms and renewals are connected.',['Open Properties & Leases.','Review a property/unit and its tenant or lease details.','Inspect due dates and renewal information.'],'Review a genuine property or lease record.')],
    real_estate_reports: [lesson('Property reporting','Review rent and lease status','Understand active leases, scheduled rent and renewals.',['Open Property Reports.','Set a date range.','Review upcoming renewals and rent follow-up.'],'Open a property report and filter by date.')],
  },
  manufacturing: {
    manufacturing_orders: [lesson('Production','Create and track a production order','Understand materials, planned output and work in progress.',['Open Production Orders.','Review a genuine work order and its required materials.','Inspect planned versus completed output.'],'Review an existing production order; do not record output that has not been produced.')],
    manufacturing_quality: [lesson('Quality control','Inspect and record quality results','Understand inspection status and approval workflow.',['Open Quality Control.','Review an inspection or quality batch.','Inspect available approve/reject actions and required evidence.'],'Review an existing quality check; approve only verified output.')],
    manufacturing_reports: [lesson('Production reporting','Review production performance','Understand planned output, completed output and active orders.',['Open Production Reports.','Set a reporting period.','Compare output with the source work orders.'],'Open a production report and apply a date filter.')],
  },
};

const WORKSPACE_MODULES: Record<string, ModuleId[]> = {
  retail: ['dashboard','inventory','sales','customers','purchases','suppliers','expenses','finance','reports','ai_assistant','billing','settings'],
  wholesale: ['dashboard','inventory','sales','customers','purchases','suppliers','expenses','finance','reports','ai_assistant','billing','settings'],
  distribution: ['dashboard','inventory','sales','customers','purchases','suppliers','expenses','finance','reports','ai_assistant','billing','settings'],
  services: ['dashboard','sales','customers','purchases','suppliers','expenses','finance','reports','ai_assistant','billing','settings'],
  hybrid: ['dashboard','inventory','sales','customers','purchases','suppliers','expenses','finance','reports','ai_assistant','billing','settings'],
  restaurant: ['dashboard','inventory','restaurant_operations','restaurant_pos','customers','purchases','suppliers','expenses','finance','reports','ai_assistant','billing','settings'],
  hotel: ['dashboard','hotel_reservations','hotel_rooms','hotel_housekeeping','hotel_reports','customers','expenses','finance','reports','ai_assistant','billing','settings'],
  car_dealership: ['dashboard','dealer_stock','dealer_leads','dealer_test_drives','dealer_deals','dealer_workshop','dealer_reports','expenses','finance','reports','ai_assistant','billing','settings'],
  real_estate: ['dashboard','real_estate_leases','real_estate_reports','customers','expenses','finance','reports','ai_assistant','billing','settings'],
  logistics: ['dashboard','inventory','purchases','suppliers','customers','sales','logistics_dispatch','logistics_tracking','logistics_reports','expenses','finance','reports','ai_assistant','billing','settings'],
  manufacturing: ['dashboard','manufacturing_orders','manufacturing_quality','manufacturing_reports','inventory','purchases','suppliers','expenses','finance','reports','ai_assistant','billing','settings'],
};

const MODULE_TITLES: Partial<Record<ModuleId, string>> = {
  dashboard:'Dashboard', inventory:'Inventory', sales:'Sales', customers:'Customers', purchases:'Purchases', suppliers:'Suppliers',
  expenses:'Expenses', finance:'Finance', reports:'Business Reports', ai_assistant:'AI Assistant', billing:'Subscription & Billing', settings:'Settings',
  dealer_stock:'Vehicle Inventory', dealer_leads:'Customers & Leads', dealer_test_drives:'Test Drives', dealer_deals:'Sales & Deals', dealer_workshop:'Workshop', dealer_reports:'Dealership Reports',
  hotel_reservations:'Reservations', hotel_rooms:'Room Management', hotel_housekeeping:'Housekeeping', hotel_reports:'Hotel Reports',
  restaurant_operations:'Restaurant Operations', restaurant_pos:'Restaurant POS',
  real_estate_leases:'Properties & Leases', real_estate_reports:'Property Reports',
  logistics_dispatch:'Dispatch & Deliveries', logistics_tracking:'Delivery Tracking', logistics_reports:'Logistics Reports',
  manufacturing_orders:'Production Orders', manufacturing_quality:'Quality Control', manufacturing_reports:'Production Reports',
};

export function getWorkspaceTraining(businessType: BusinessType, role: string | null): TrainingLesson[] {
  const modules = WORKSPACE_MODULES[businessType] ?? WORKSPACE_MODULES.retail;
  const lessons: TrainingLesson[] = [];
  for (const module of modules) {
    const entries = [...(COMMON[module] ?? []), ...(SPECIALIST[businessType]?.[module] ?? [])];
    if (entries.length === 0) {
      entries.push(
        lesson('Page walkthrough', 'Understand ' + getModuleTitle(module), 'Learn the purpose of this workspace section and how its records connect to the rest of your business.', [
          'Open the section from the workspace sidebar and identify its main areas.',
          'Open an existing record or report and review its details.',
          'Inspect the available actions and read their confirmation messages before using them.',
        ], 'Open this section, inspect one existing record or report, and identify the actions available to your role.'),
        lesson('Search and review', 'Find information in ' + getModuleTitle(module), 'Practise locating and reviewing information in this section.', [
          'Use the search field if the page provides one.',
          'Apply an available filter or date range.',
          'Open a result and review its details.',
        ], 'Find one relevant record or report using the available search and filters.'),
      );
    }
    if (!['dashboard', 'reports', 'ai_assistant', 'billing', 'settings'].includes(module)) {
      entries.push(lesson(
        'Complete action checklist',
        'Learn every available action in ' + getModuleTitle(module),
        'This lesson teaches the complete record lifecycle and the tools available on this page. The exact actions depend on the module and your role.',
        [
          'Inspect the page for Add or Create, then create a genuine record only if the workflow is available and appropriate.',
          'Open a record and review its details. Use Edit or Update on a safe field only when the page supports it.',
          'Practise Search, Filter and Sort using the controls that are actually present.',
          'Inspect Export, Download and Print controls. Use them only when available and permitted.',
          'Inspect Archive, Remove or Delete and read the confirmation carefully. Use a disposable practice record only.',
          'If a Restore or Recover option exists, locate it and practise restoring the disposable record. If no restore option exists, record that it is not supported on this page.',
        ],
        'Identify which of Add, View, Edit, Search, Filter, Sort, Export, Download, Print, Remove/Delete and Restore are supported here, then practise the safe supported actions.',
        'Never delete live financial, stock, customer, supplier, reservation, delivery or production records for training. Never try to bypass role permissions or invent a feature that is not present.'
      ));
    }
    for (const [index, entry] of entries.entries()) {
      if (module === 'billing' && role !== 'owner') continue;
      if (module === 'settings' && role !== 'owner' && role !== 'admin') {
        if (entry.section === 'Team access') continue;
      }
      lessons.push({
        id: module + ':' + entry.section.toLowerCase().replace(/[^a-z0-9]+/g, '-') + ':' + index,
        module,
        ...entry,
      });
    }
  }
  return lessons.map((item) => ({
    ...item,
    title: item.title.replaceAll('Velqora', 'Velqora'),
  }));
}

export function getModuleTitle(module: ModuleId): string {
  return MODULE_TITLES[module] ?? module.replaceAll('_', ' ');
}
