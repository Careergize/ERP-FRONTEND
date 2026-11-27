# Frontend Data Models

MIS summary rows now expose `voucherIds` from the report-owning backend service.
The UI uses these IDs for drill-down, including scoped voucher fetches outside
the current period. IDs are excluded from visible columns and CSV. The report
catalogue in `src/lib/financeReportCatalog.ts` defines all 39 requested views;
stock evidence uses movement IDs/order links and retains item/unit identity.

## AccountERP extension — 25 November 2026

Company selection sends `X-Accounting-Company` on accounting API requests only.
Book-scoped entities include groups, ledgers, parties, documents, cost centres,
budgets, tracked stock masters/items/orders/entries/layers/prices and supplier
quotations. Documents add due date, annual interest rate, original-note reference,
cost centre, purchase-order link and salesperson. Stock entries keep immutable
movement evidence and as-of layer snapshots. Shared Currency definitions are
reference data. API surfaces: `companies`, `company-members`, `planning`,
`outstanding`, `return-options`, `stock-workspace`, `purchase-workspace`, `mis`
and scoped `vouchers/:id` under `/accounting/`.

## Finance demonstration read models — 6 November 2026

`src/finance/types.ts` defines a preview-only FinanceSnapshot with monthly performance, fictional transactions, party outstanding snapshots and cash accounts. DEMO-prefixed IDs, illustrative integer UGX amounts, independently cloned in-memory data; no operational IDs or persistence. These are presentation read models, not a backend schema. See [preview architecture](finance-ui-preview.md).


## Sales approval, QC and print continuation — 28 October 2026

Sales return snapshots now include append-only inspection previews. Review eligibility excludes all creator/editor/submitter profile IDs, including Admin. Invoice company details are frozen for credit-note print projections. Only explicit example state can be handed off across profiles in the same tab; saved-invoice preview data stays account-scoped.

## Sales Management frontend — 28 October 2026

SalesManagement projects existing invoice snapshots into stable invoice-line identities with currency and net/VAT/LED allocations. Returns freeze their source invoice/line, status and browser activity; linked credit notes document the same adjustment. Per-source preview state is isolated from existing shared entries. See [models and calculations](sales-management.md).

## Spares independent opening approval — 28 October 2026

Spares adds immutable opening proposals and independent decisions with submission/command UUIDs, snapshot digest, server actors/times and protected movement linkage. Item responses expose opening_state; capability responses distinguish catalogue versus opening schema readiness. See [implementation, exact files and verification](../../backend/inventory/SPARES_OPENING_APPROVAL.md).

## Catalogue backend integration — 28 October 2026

Catalogue UUID masters retain existing identities and gain optional metadata and request identities. ConsumableStockMovement is separate from SpareStockMovement, raw and finished ledgers. Stock/openings/purchase dates derive from movements; persistent counters/reservations allocate codes, and existing EntryRevision stores audit evidence. See [implementation and validation](../../backend/inventory/CATALOGUE_INTEGRATION.md).

## Separate Spares and Consumables — 28 October 2026

Consumables offers seven new-entry categories while retaining legacy office/spare classifications in existing records. Spare-classified demo records stay in state with linked history and are exposed read-only for review; API contracts are unchanged. See [scope and verification](consumables-frontend.md#spares--consumables-separation--28-october-2026).

## Consumables auto-code and audit preparation — 28 October 2026

DemoItem has optional create/update metadata; DemoMovement has a provisional reference. DemoState retains used codes/references and typed DemoActivity records locally. Persisted API payloads are unchanged. See [scope and verification](consumables-frontend.md#auto-code-and-audit-preparation-follow-up--28-october-2026).

## Consumables frontend — 28 October 2026

Consumables DemoItem and DemoMovement are isolated page-session types in lib/consumablesDemo.ts. They do not extend the persisted RegisterItem API contract. See [scope and validation](consumables-frontend.md).


## Accounting — 27 October 2026

The accounting API supplies Book, Account, Party, Document/DocumentLine, JournalLine,
Allocation, StockValue/ValueMovement and PostingEvent records. Decimal money is sent
as strings. Accounting is not stored in shared-entry browser state. Shared invoice
and stock saves enqueue canonical source events on the backend. See
[model/API scope](../../../Backend/accounting/README.md).

## Recycling Module 2 — 26 October 2026

`recycled-material-entries` stores `{id, date, material, bags, pricePerKg, currency,
notes, status, correctionReason}`; numeric inputs are decimal strings. The server
derives kg/amount and monthly daily summaries. `recycled-material-catalog` stores
append-only custom `{id, name}` rows. Both retain immutable shared-entry revisions.
See [contract](recycled-materials.md).

## Recycling Module 1 — 25 October 2026

`recycling-materials` stores append-only custom `{id, name}` catalog rows alongside built-in workbook choices. `recycling-purchases` stores `{id, date, material, supplier, quantity, unit, unitPrice, currency, notes, status, correctionReason}`; quantities/prices are decimal strings. Server-calculated amounts and grouped monthly summaries come from the purchase report endpoint. Both keys retain immutable accepted revisions. See [details](recycling-purchases.md).

## Supporting-record persistence — 25 October 2026

Added SharedEntry (key/content/version/updated actor/time) and append-only EntryRevision (version/content/authenticated actor/server time/command UUID/digest). Quotation workspaces are author-scoped. Operational transaction models are not replaced by these supporting snapshots.

Scope, pending authority proposal, verification and limitations: [persistence status](../../../Backend/PERSISTENCE_STATUS.md).

## Local workflow and registers update — 23 October 2026

Added separate SpareItem/Consumable masters and an append-only SpareStockMovement ledger with Decimal quantities, explicit unknown opening and no Consumable balance/ledger.

See [implementation, checks and blockers](spares-consumables-implementation.md).

## Quotation-first orders and Sales Order approval — 23 October 2026

Current flow: saved Quotation → Sales Order awaiting approval → Production Manager
or Admin approval → automatic manufacturing Job Card and planned costing sheet.
This replaces the earlier order-first automatic quotation/allocation behavior.
The existing quotation review and customer-response UI still precedes conversion.
Manual selling prices may be entered without a preliminary costing estimate;
linked estimates retain their approval/model checks. Job Card costing is reviewed
after creation, before production approval and Store material issue.

New orders must identify an exact saved quotation revision and retain its lines,
prices, units, customer, tax/discount and LED snapshot. Direct order creation is
rejected by the API. Order approval is persisted with actor/time, limited to
Production Manager/Admin, atomic with job creation and safe to retry. Stock-only
orders create no Job Card. Existing-item manufacture still requires known zero
stock, rechecked at approval. Standalone manual production Job Cards remain allowed.

Sales Orders offers “Start with quotation”; the old new-order route opens Quotations.
Stock OUT new-sale entry saves a quotation first. Dispatch against an existing
order requires Sales Order approval. Finished-goods dispatch remains browser-session
state; this change does not add database persistence to dispatch or customer responses.
Migration erp.0015 grants the Sales Order approval permission to PM/Admin roles.


ProductionMachine stores name and JSON configuration (department, type, active,
processIds). Machines use existing process-master view/add permissions. SalesOrderItem
jobRouting optionally snapshots the manually chosen per-order stages. Stage processId
identifies a reusable process; machineId references a saved compatible active machine.
Each occurrence retains a unique step ID, including repeated processes.

## Shared production workflow — 21 October 2026

Active adjacent Backend/erp adds ProductionProcess (reusable process definition),
ProductionModelRevision (unique model ID/revision and frozen configuration),
WorkflowOrder (unique creation UUID, creator and order snapshot) and WorkflowJob
(one parent per order, versioned manufacturing-item/material/process/audit snapshot).
New Model fields productionBatchQuantity/productionBatchUnit explicitly describe output
for one recipe batch. Job Card fields persistedWorkflow/workflowKey/workflowVersion
identify the shared handoff; storeIssueComplete marks fully issued parent requirements.
JSON snapshots preserve existing UI shapes without replacing legacy order/job APIs.
Stock IN/OUT remains owned by inventory: issue writes authenticated RawMovement OUT;
Sales Order creation itself does not reserve, deduct or manufacture stock lines.

## Goods Received Notes — 21 October 2026

PurchaseOrder.receipt_method records grn or immediate; existing orders retain
immediate while API-created orders default to grn. Status is awaiting_receipt,
partially_received or received. Purchase line output includes quantity_received,
quantity_remaining and a full stock-variant label. Immediate lines retain stock_posted.
GoodsReceivedNote stores unique number/request UUID, PO, receipt date, supplier
snapshot, authenticated receiver/name snapshot, optional authorized-person name and
notes. GoodsReceivedLine stores its PO line, previously received snapshot, received,
damaged/missing quantities and remarks. Accepted quantity is computed as received
minus damaged. Each accepted line is returned as one stable Stock IN receipt by
finished-stock, linked to both GRN and PO. Existing purchase receipts are preserved.

## Purchase orders — 21 October 2026

Active adjacent Backend/erp now persists PurchaseOrder (server PO number, UUID request,
supplier/contact/reference/address snapshots, dates, delivery address, currency, payment
terms, notes, status and creator/time) and ordered PurchaseOrderLine rows
(description, unit, decimal quantity/price, stock_mode, stock_item, stock_details and
stock_posted). Immediate receipts use received status; GRN orders await receiving and legacy drafts remain unposted. Each
posted immutable receipt line is its own Stock IN receipt, returned with a stable line ID by
finished-stock. FinishedStockItem preserves the full source variant identity/metadata,
exact unit and nullable opening, and stores new manual variants with zero opening.
Decimal server totals exclude tax/freight. Frontend list/create/detail and Stock views
use authenticated purchase-orders and finished-stock APIs.

## Manual procurement tracking — 21 October 2026

ProcurementPlan retains stock_in_store, as_of_date, monthly/days/lead/comment/version.
API stock and currentStock both return the manually saved stock, including null/zero;
remaining_stock(date) no longer calculates deductions. Revisions preserve manual
entries. Date-based calculations are forecast-only; the schema is unchanged.

## Raw Material and Procurement database models - 17 October 2026

The active adjacent Backend/inventory owns RawMaterial, RawMovement, ProcurementPlan,
ProcurementDelivery and ProcurementPlanRevision. Materials/openings/units and immutable
receipt/consumption quantities are stored as database records. Plans hold decimal monthly
overrides, consumption days, lead days and comments. Each expected delivery is a separate
row linked to its plan with supplier/date/decimal quantity/creator/editor timestamps.
Each changed save retains a versioned full plan snapshot, including delivery contents;
identical retries do not add history. Saved delivery JSON migrates without changing IDs,
quantities or units. Stock remaining and consumption/coverage/reorder metrics are derived
from these saved records, rather than a second stale stock field. Admin provides read-only
inspection of all five models. Existing API response shapes are preserved.

## Persistent quotation drafts — 16 October 2026

QuotationDraft stores client UUID primary key, created_by, validated editor_data JSON, positive version and timestamps. Draft schemas preserve editable public fields and source identity metadata, exclude caller-supplied approval/status/audits, support blank customer/zero lines, and validate entered line units/quantities/prices. Saved editor decimals are strings and restored to numeric frontend fields. Frontend Quotation adds optional draftVersion. Snapshot review status remains derived from backend Quotation decisions.


## User roles and quotation rejection — 16 October 2026

accounts.Role stores unique supported role code, name, active flag and permission M2M. User.assigned_role references Role with PROTECT; legacy role text remains as a fallback. effective_role resolves active assignment; JWT profile emits its code. Quotation adds rejected_by, rejected_at and rejection_reason; approval and rejection are mutually exclusive through locked review actions. Responses expose reviewed_by and rejection state.


## Editable quotation selling price — 16 October 2026

QuotationLine adds optional manualPriceOverride for explicit manual custom selling-price edits. It bypasses only equality to the calculated public costing price, not costing approval/currency/revision/source checks. It is excluded from the customer public projection.


## Quotation units and line totals — 16 October 2026

erp.Unit extends Record with unique code (max 30), name (max 100), is_active and a case-insensitive code constraint. QuotationLine optionally stores frontend unitId; public requests send unit_id. Backend resolves active master IDs/codes, rejects mismatches and snapshots canonical code/id. Derived lineTotal and unitPriceInclVat are server-controlled decimal strings. Historical snapshot unit strings remain unchanged if the unit is later deactivated.


## Quotation manager approval and saved customers — 16 October 2026

Added Quotation.submitted_at and manager-role approval checks. Customer adds contact_person, delivery_address, tin, customer_type, unique nullable creation_key and generated code default. Quotation.customer_master optionally references erp.Customer using PROTECT; public contact snapshots remain independent. Frontend backend customer IDs use db:{id}.


## Persisted quotation PDF slice — 15 October 2026

Sibling Django models `quotations.Quotation` (immutable validated public document JSON, content fingerprint, creator, server approval actor/time) and `quotations.Delivery` (request UUID, selected channel, recipient, provider submission result and actor/time) persist independently of session-only commercial frontend records. Server totals use decimal arithmetic; client approval/status/private costing are not adopted. Unique snapshot fingerprint and quotation/request/channel constraints prevent exact replay duplication. See `../Backend/quotations/README.md` for boundaries.


These are current TypeScript/frontend or mock models, not database schemas. API consumer types are not proof of implemented backend contracts.

## Sales orders (src/types/index.ts; src/lib/salesOrders.ts)

SalesOrder: id, orderNumber, customerName, date, Open/Completed status and jobCardIds; optional customerId, marketingPersonName, B2B/B2C customerType, requisitionOrder, items and orderTotal support legacy seed records.
SalesOrderItem: id, optional itemId (finished-goods variant reference), itemName, quantity, unit, unitPrice and totalPrice.
SalesOrderDraft contains form customer/date/marketing/type/requisition fields and items; customerType temporarily permits an empty value.
New orders get a UUID-derived ID and locally generated SO number (maximum numeric suffix + 1).
totalPrice = round(quantity x unitPrice, 2); orderTotal = round(sum of rounded line totals, 2). orderSummary returns the pre-tax subtotal; buildSalesOrder applies transaction tax to the order total. Direct-order invoice discounts/tax are calculated on selected dispatches. Quotation-origin orders retain optional inclusive/exclusive/discount/rounding snapshots, which the order builder and invoices honour rather than applying VAT twice.

## Finished goods (src/lib/finishedGoodsData.ts)

FinishedGood identifies a variant with id, category (carrier-bags/flat-bags/packing), subgroup, customer, itemDetails, size, brand, packingSize and unit.
Optional pieces is a positive whole-number count per package; existing reference records leave it unrecorded. InventoryContext holds navigation-safe finishedPieces overrides by variant ID. Pieces never changes the ledger unit or quantity.
openingStock is number or null; openingDate anchors the reference ledger. sourceSheet, sourceRow, sourceCustomer, customerInherited, sourceUnit, sourceClosingStock and dataNotes preserve provenance and ambiguity.

FinishedGoodsMovement: id, productId -> FinishedGood.id, date, type (IN/OUT), quantity, unit; optional customer, reference and remarks.
InventoryContext validates product existence, matching unit and positive finite quantity on additions.

## Raw material (src/lib/rawMaterialData.ts)

RawMaterial: id, name, family, category (virgin/recycled/ink), unit, nullable openingStock and openingDate; optional minLevel, sourceRow and nullable sourceClosingStock.
RawMaterialMovement: id, date, materialId -> RawMaterial.id, materialName, category, movementType (IN/OUT), quantity, unit, reference and remarks.
InventoryContext validates material/category/unit and positive finite quantity; it takes materialName from the master.

Both balance helpers return openingStock, stockIn, stockOut and currentStock. For known openings, currentStock = openingStock + stockIn - stockOut (six-decimal rounding).
Monthly opening adds signed movements before month start; monthly totals use dates starting with the selected month.
Unknown reference opening or a month before openingDate returns null opening/current balances while retaining movement totals.

## Demand projection (src/pages/Stocks/SalesOrderDemand.tsx)

There is no named SalesOrderDemand interface. A derived row extends an open SalesOrderItem with product, available, required, status, orderNumber and customer.
Product links by variant ID, with unique legacy-name/unit fallback. available is null if unlinked, mismatched or unrecorded.
required = max(0, quantity - max(0, available)) when available is known. Rows independently compare physical stock; demand creation itself neither reserves nor posts OUT. Optional allocations and direct confirmed dispatch share InventoryContext.

## Production and trace (src/types/index.ts)

JobCard retains id, jobCardNumber, salesOrderId, modelName, qty, status, department and legacy stages. Optional salesOrderNumber, customerName, product, specifications, productionRequirements, unit, createdDate, requiredDate, approval, requiredMaterials, productionStages, activityHistory, acceptedQuantity and stockTransfer support manufacturing tracking. Missing API quantities remain unrecorded; order references are resolved from existing SalesOrdersContext when available.
JobCardStatus additionally supports StoreIssuePending, MaterialIssued, OnHold and ReadyForStock; legacy Issued is displayed as Material Issued. Delayed is derived from requiredDate and is not stored as a replacement status.
JobCardMaterial contains id, optional exact raw materialId, name, requiredQuantity, issuedQuantity and unit. Availability is read only for an exact material/unit match; issue actions do not modify inventory.
JobProductionStage contains id, free-form name/department, sequence, required, production/stock kind, optional legacyStage mapping, Pending/Received/InProgress/Completed/OnHold status, nullable input/output/waste quantities, independent input/output/waste units, startedAt/completedAt, operator, remarks, optional handover source/quantity/unit, wasteType, wasteReason and sentToRecycling. Waste rows, current location and final produced quantity are derived from these records, avoiding duplicate quantities and incompatible-unit totals.
JobCardActivity contains id, timestamp, action, user, department and description. Stock transfer retains accepted quantity/unit, batch date, confirmation user/time, and job/sales-order/customer/model/product references. Neither is a permanent audit or inventory transaction.
Legacy JobCardStageEntry remains stage, sequenceOrder, required and Pending/InProgress/Complete status. Stage still enumerates Extrusion/Printing/Packaging/Stock/Ready to Sale for existing modules; dynamic manufacturing stage names do not extend or hard-code this shared enum. Required flags and completed statuses stay synchronized for mapped legacy stages.
TraceResult: traceId, SalesOrder/JobCard/MaterialBatch/GranulesBatch type, currentStatus, optional currentStage and label/timestamp history. Lookup results are API/mock data, not computed from Context records.

## Recycling and costing (src/types/index.ts)

WasteEntry: id, jobCardNumber (text reference), stage, wasteQty, kg unit, wasteType, sentToRecycling and date.
GranulesBatch: id, batchNumber, date, inputWasteQty, granulesProducedKg and destination; optional reEnteredQty, soldQty, soldTo. These fields do not automatically change inventory.
Recycling summaries sum unsent wasteQty and all loaded granulesProducedKg; despite month labels, there is no month filter.

CostingRecord: id, itemOrModel, rawMaterialCost, productionCost, otherCost, USD/NGN/GHS/ZAR currency, exchangeRateUsed, totalCostLocal and lastUpdated. totalCostLocal is supplied data; CostingPage does not calculate it.
ExchangeRate: id, currency, rate, date, enteredBy. New local entries prepend to history; existing costs are unchanged.

## Masters and user (src/types/index.ts)

Item: id, name, unit, category. This generic demo master is separate from FinishedGood.
Model: id, name, billOfMaterials (text), stages.
Customer: id, name, contactPerson, phone.
Supplier: id, name, materialSupplied, phone.
Department: id, name, assignedProductionManager (text).
MasterUser: id, name, email, role, optional department.
User: id, name, role, optional department; held by AuthContext.
Role: receptionist, production_manager, store_keeper, production_operator, recycling_operator, accounts, qc_inspector, qc_supervisor or admin.
Customer master state is shared via CommercialContext and models via ModelsContext; other Master page edits remain local. Name fields are not backend foreign-key enforcement.

## Consumables (src/lib/consumableData.ts; ConsumablesContext)

Consumable: id, name, imported/local category, Each/Both/Litres/Kilos unit, openingStock, openingDate and optional minLevel. ConsumableMovement: id, materialId, date, IN/OUT type, quantity, reference and remarks. ConsumablesContext owns empty initial masters and movements, validates additions and locks posted units/openings. State survives navigation and resets on refresh.

## Sales fulfillment extensions

See [sales-fulfillment.md](sales-fulfillment.md) for extended line/order/job/movement fields and Allocation, Dispatch, FulfillmentLedger, Invoice and receipt interfaces. Tax/currency are transaction fields; invoice snapshots are separate from physical stock events. InventoryContext owns all finished movements/reservations/dispatches. Multiple receipt batches retain stable source/request IDs.

## Custom costing and routing additions

Revisioned Model recipes/processes/routing and CostEstimate input/totals/approval/customer-response snapshots are session models. Order lines retain model/revision/specification/delivery/estimate references; Job Cards retain model/estimate/routing revisions, approved material/route snapshots and reapproval history. Production stages carry machine, expected quantities/units, planned waste and instructions. Unmapped QC output may retain stockReceiptPending until an exact finished variant is selected. See [field and formula details](custom-costing-routing.md).

## Parent Job Cards — 13 October 2026

New JobCard headers contain `origin: sales_order` and `manufacturingItems`; each item reuses the existing JobCard workflow fields with a distinct stable `id`, `parentJobCardId`, `salesOrderItemId`, product/model/estimate revisions, quantities/units, materials, approved routing, stages and receipts. Headers do not expose a summed production quantity: compatibility `qty` is zero, and views use item quantities. Header status/due date/activity derive from items. JobCardActivity adds parent `jobCardId` and `manufacturingItemId`; FinishedGoodsMovement adds `manufacturingItemId` while `jobCardId` points to the parent for new receipts. Old records keep their existing IDs and shape. `production_for_stock` is a prepared origin value only; its workflow remains pending. See the phase boundary in sales-fulfillment.md.

## Quality Control frontend models

`src/lib/quality.ts` defines QCItem, QCTemplate, QCResponse, QCSubject, QCInspection, QCApproval, QCRelease, QCNonConformance and QCEvent. Templates and inspections retain exact revision snapshots, independent samples/measurements/tolerances/units, typed source IDs, assignment, immutable submission/review/reinspection history and purpose-specific release references. The live session NC stores corrective action/verification plus append-only events; separate action/attachment persistence is a future contract.

JobProductionStage adds optional `qcTemplateIds` and `machineId`, preserved in approved routing. JobCard adds `productionBatches` inspection-lot records (stable ID/number/stage/quantity/unit/time); these partition existing output and are not independent execution runs. FinishedGoodsMovement adds `qualityReleaseId` and `stockApprovalId`, alongside parent/manufacturing-item references. ModelsContext owns shared Machine records (UUID, name, department, extruder/recycle_extruder type, active). QualityContext owns configurable area IDs, versioned templates, inspections/releases and NCs. Raw inward IDs remain source references; missing supplier identity is not fabricated.

[quality.md](quality.md) is the canonical proposed Django/DRF data contract, including UUID/FK/field/status/validation/unique/audit/lifecycle/permission requirements for all eleven requested entities and audit integration. No backend schema was created.

## Quotations / commercial additions

`src/lib/quotations.ts`: Quotation family/revision identity, type/dates/validity/delivery, party/company/terms/price/tax snapshots, exact lines/product/model/costing references, status, approvals, responses and events. CompanySettings includes multiple BankAccount records and editable commercial defaults. QuotationCustomer retains customer/prospect/contact/billing/delivery/TIN/type; QuotationTerms stores optional advance/credit/tolerance clauses. CommercialContext reuses Customer and adds CustomerProspect with explicit linkedCustomerId; no duplicate customer store remains on Masters.

CostingInput adds optional quotationId with logical quotation-line itemId and no fabricated order ID; CostEstimate adds salesOrderReferences for immutable source adoption. `estimateMatchesOrder` resolves original/adopted order-line sources. SalesOrder/Draft add quotation family/revision IDs/number, prospect/contact/terms and commercialPricing (taxMode/discount/rounding); items preserve quotationLineId and original quotationCostEstimateId/revision. Invoices add taxMode, allocated quotationDiscount and explicit roundingAdjustment for final billed reconciliation. Public projection excludes internal costing inputs/source actor IDs.

Future Django sales entities, relationships/constraints/precision/status/permissions/audit and proposed DRF contracts are defined once in [quotations.md](quotations.md); no schema was implemented.

## Integrated operations — 15 October 2026

InventoryContext adds append-only ProductConversion (product/model/unit, KG-per-CTR, pieces, effective date/version), StockThreshold (ordered levels, exact unit, observation window, optional lead/consumption/replenishment settings). New FinishedGoodsMovement saves QuantitySnapshot original quantity/unit, nullable KG and exact rule/version/product/model, plus explicit movementPurpose. Old movements remain unchanged. Direct confirmed dispatch reuses closed allocation provenance with zero reservation.

CostingContext adds StockPriceSnapshot: batch/product/model/date/quantity/unit/UGX amount; immutable PricePolicy VAT/LED/base/FX/profit settings; QuantitySnapshot; computed breakdown; optional evidenced actual COP; revision/author/time. No cost estimate or commercial order snapshot is rewritten. JobCard adds append-only productionRuns with stage ID, execution quantities/approved units/times/operator/remarks and completesStage; existing stage aggregates/handover remain authoritative.

Quotation adds generationKey, session emailDrafts and distinct Internally Rejected/Revision Requested states. Generate source key survives ordinary revisions; deliberate duplicates start a new family. Email drafts retain exact number/revision/recipient/CC/subject/message/manual attachment note, author/time and Draft — not sent status, never public projection. QC template frequencies extend without changing existing seeds; QCSchedule references exact subject/latest template/configured frequency/date range/assignment/shift/active state/creator/time. QCInspection.scheduleKey deduplicates occurrences. KSEC starts inactive pending defined checks/category.

Canonical formulas, field semantics, ownership, role checks, server capabilities and transaction boundaries are in [the integrated report](sales-fulfillment.md#integrated-operations-update--15-october-2026). These are frontend state models, not migrations.

## Confirmed LED / finance follow-up

Optional CostingInput.led and QuotationLine.led capture applicability, provisional percentage base, eligible KG, conversion, FX/date and VAT-on-LED. CostingTotals.led, QuotationLine.ledSnapshot and SalesOrderItem.ledSnapshot retain LEDSnapshot (confirmed higher method/rates, base value/choice, KG, both comparison amounts, selected raw/rounded amount/branch, FX/date, conversion identity/version, VAT flag). CommercialTotals optionally adds led/ledTax; accepted order totals include them. Invoice retains apportioned per-line snapshots/LED total and final reconciliation. Existing historical records without LED fields retain prior behavior; no migration/backend model was added. Finance uses the existing accounts Role/User; no parallel user entity.
# Manual production references — 23 October 2026

JobCard.salesOrderId and stockTransfer.salesOrderId are optional for
origin=production_for_stock. Manual parent/child references use stable Job Card IDs
without order-line IDs. Backend WorkflowJob.order is nullable; an optional unique
request_id supports manual creation retries (migration 0014).

# Generated Sales Order quotations — 23 October 2026

SalesOrder.generatedQuotationId/generatedQuotationNumber identify the automatically
created QuotationDraft. They are distinct from quotationId/quotationRevisionId, which
identify an accepted quotation used as the source of an order. QuotationDraft editor
data retains salesOrderId and per-line LED input/snapshot JSON. SalesOrderDraft may
carry quotationTemplate company/validity settings for the saved commercial snapshot.

# Job Card planned costing snapshot — 23 October 2026

WorkflowJob.data manufacturing items may contain plannedCosting with revision,
Draft/Approved status, planned basis, input, calculated totals, validationError,
approval actor/time and previous revision history. Inputs carry exact material and
stage IDs, job quantities/units, purchase currency/price/price unit/VAT basis/FX,
process cost basis/rate/quantity, overheads, sales tax and LED weight/base/dated FX.
Totals include per-material/process costs, production cost/per-output-unit and four
markup scenarios. actualCost remains null. Costing is JSON within the existing job
record; no new table/migration is required.

# Stock sale dispatch snapshot — 23 October 2026

Dispatch.sale and FinishedGoodsMovement.sale may retain a StockSaleSnapshot with
document ID/order number, customer/type, marketing/requisition, currency/tax basis,
subtotal/discount/VAT/LED/total and exact selected item/product/quantity/unit/rate/
amount/LED snapshots. This metadata shares the existing session ledger lifecycle;
it is not a new persisted invoice or dispatch model.


## 29 October 2026 — Labour Job

Labour Job entries: id, date, direction (IN/OUT), customer, material, color, quantity (kg decimal string), notes, status and correctionReason. Persisted as `labour-job-entries`; report balances group exact customer/material/colour values.


### 29 October 2026 - Labour Job options

Labour Job options use labour-job-options: list of {id, kind (material/color), name}, immutable after save. Names are unique per kind ignoring case.


## 29 October 2026 - In-house waste delivery

Added inhouse-waste-entries (date, eight kg fields, notes/status/reason) and inhouse-waste-rates (month, currency, four rates, reason), using versioned SharedEntry storage. See [scope](inhouse-waste.md).


### 29 October 2026 - Custom waste items

Module 4 adds inhouse-waste-items ({id,name}), optional entry.extraQuantities and rate.customRates maps keyed by item ID. Legacy shapes remain valid.

### Finance analysis contract — 30 October 2026

The active Backend adds immutable CostAssignment(document one-to-one, source JournalLine FK, positive reporting-currency amount). JournalLine.party carries optional customer income/cost attribution. Reversal journals preserve tags. Document projections include journal {id,account,accountName,cash,party,partyName,debit,credit} and optional costSource {line,document}.

Accounting Report adds customerProfit {rows,details,unassignedIncome,unassignedCosts,unassignedNet,companyNetProfit}, assignableCosts [{line,document,date,account,remaining}], and orderCommitments {asOf,sales,purchases,totals,issues,basis}. All additions come from actual saved records. Frontend view models are in FinanceInsights.tsx; accounting persistence is in the adjacent Backend, not frontend local storage.

### Accounting master models — 30 October 2026

Added AccountGroup(name,kind,parent), CostCategory(name), Currency(code PK,name,symbol) and VoucherType(name,base_kind). Group/category/type names have database case-insensitive uniqueness. Account and Party have nullable protected group references; Document has nullable protected voucher_type/cost_category references. No master rename/delete endpoints exist; ledger group membership is the only mutable classification command.

Bootstrap adds groups/costCategories/currencies/voucherTypes and group_id on ledgers/parties. Command payloads accept optional voucherType/costCategory IDs. Reports add groupSummary, partyGroupSummary, costCategorySummary, and custom names/categories on document/ledger/transaction projections. Frontend authoring lives in FinanceMasters.tsx. Backend migration 0006 seeds existing ledger classifications, base voucher definitions and historical currency codes without changing journals.


## Dispatch settlement snapshots — 31 October 2026

StockSaleSnapshot.payment optionally stores cash/credit, explicit FX, cash-account code and invoice header/billing inputs. Successful settlement creates a retained shared Invoice with dispatchPayment metadata (kind, FX and receiptId for Cash), linked dispatch IDs and server-calculated commercial values. Existing accounting Document/JournalLine/Allocation and shared EntryRevision tables retain the invoice, receipt, allocation and evidence; no model migration. Customer identity is derived from the approved WorkflowOrder.customerId rather than submitted display names.


## Currency display metadata — 31 October 2026

Currency adds decimal_places (0–6, default 2), show_in_millions/suffix_symbol/space_between (default false), decimal_word (up to 100 chars, optional) and words_decimal_places (0–6, default 2). Existing code/name/symbol identities remain. Migration accounting.0007_currency_display_fields adds defaults without changing posted journal values. Display metadata is separate from FX and the fixed two-decimal posting engine.


## P&L account classification — 31 October 2026

Account.pnl_section is optional presentation metadata (sales, cost_of_sales, direct_expense, indirect_expense, other_income, or unclassified blank), added by accounting.0008_account_pnl_section. Standard posting-purpose accounts retain fixed report classification. No journal amounts or party references change. Detailed P&L reads existing immutable journals, valuation movements, supplier bills and dispatch invoice payment metadata.


## Finance preview Batch 2 — 6 November 2026

`finance/masterData.ts` defines typed demo setup and master records, independent fixture factories and pure validation. `FinanceMastersContext` owns session-only setup/account/tax/party/bank drafts under the existing demo provider. Master ledger and parent links use DEMO IDs. Refresh, reset and exit discard drafts; no operational model or backend schema changes.


## Finance preview Batch 3 — 6 November 2026

`transactionData.ts` defines discriminated invoice, receipt/payment, journal and note documents, amount/journal lines, allocations, fictional operational references and local history. `transactionMath.ts` calculates zero-decimal UGX sample amounts with scaled quantities/rates. `transactionService.ts` owns independent snapshots, clones reads and validates the candidate document graph atomically before replacing memory state. `FinanceTransactionsContext` is nested under the existing resettable masters provider. Fictional historical settlements are read-only reference values; planned entries never update operational documents or the Batch 1 balance snapshots. No API or backend model was introduced.


## Finance preview Batch 4 — 6 November 2026

`reportData.ts` owns one independent fictional report dataset: a typed account hierarchy, balanced document/ledger lines, explicit invoice due dates and dated settlement references. It imports the exact two immutable Batch 3 invoice snapshots; editable draft state is excluded. `reportMath.ts` derives ledger, Trial Balance, P&L, Balance Sheet and aging from those same lines. No report uses independent Batch 1 Dashboard or Batch 2 master balances. Each report page reads an identical isolated fixture copy. No backend model or persistence changes.


## Finance preview Batch 5 — 6 November 2026

`administrationData.ts` centralizes fictional banks/statements, report-derived bank movements, demo company/year/persona/role data, opening scenario types and CA checklist fields. `administrationService.ts` owns clone-on-read snapshots of local matches, company/year-keyed opening drafts, checklist values and append-only local event sequences. Opening stages are Draft, Awaiting demo review and Correction requested; no approved/posted/active state exists. `FinanceAdministrationContext` is nested in the original reset lifecycle. Report data and existing transaction/master services remain unchanged.


## Finance Preview Batch 6 — 6 November 2026

`mockData.createDemoSnapshot` now derives monthly revenue/cost/expense, cash, aging and recent reference snapshots from `reportData`/`reportMath`; old independent Dashboard values are superseded. Seeded party balances and the master-page balance cards now derive from the same report baseline. Editable master/transaction/opening/reconciliation/CA state never mutates that baseline. No live DTO or API was introduced. The module-by-module [readiness matrix](finance-integration-readiness.md) describes proposed future boundaries only.
