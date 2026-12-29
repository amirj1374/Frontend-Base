import { computed, ref, onBeforeUnmount } from 'vue';
import {
  accountTypes,
  contractForms,
  resolveContract,
  fundsSystems,
  type Facility,
  type Choice,
  type ProductContract
} from '@/services/modules/facility';
import { fetchCollateralTypes } from '@/services/modules/collateral';
import { messages } from '@/messages';
const m = messages.lending;
export function useFacilityOptions(original: Facility) {
  const accounts = ref<Choice[]>([]),
    systems = ref<Choice[]>([]),
    forms = ref<Choice[]>([]),
    collateral = ref<Choice[]>([]);
  const loading = ref(false),
    failed = ref(false),
    records = ref<Facility[]>([original]);
  const controller = new AbortController();
  onBeforeUnmount(() => controller.abort());
  const warn = () => {
    failed.value = true;
  };
  void accountTypes()
    .then((v) => (accounts.value = v))
    .catch(warn);
  void fundsSystems()
    .then((v) => (systems.value = v))
    .catch(warn);
  void fetchCollateralTypes(controller.signal)
    .then((rows) => {
      collateral.value = [
        ...new Map(rows.map((r) => [r.collateralTypeId, { id: r.collateralTypeId, description: r.collateralTypeName }])).values()
      ];
    })
    .catch(warn);
  // Only expose real code/description pairs returned for this contract. Never accept a raw ID from a text field.
  function choices(key: string, description: string, code?: string) {
    const map = new Map<number | string, string>();
    for (const item of records.value) {
      const value = item[key];
      if (typeof value !== 'number' && typeof value !== 'string') continue;
      const label = [code && item[code], item[description]].filter(Boolean).join(' — ');
      if (label) map.set(value, label);
    }
    return Array.from(map, ([value, title]) => ({ value, title }));
  }
  const lookups = computed(() => ({
    targets: [...new Set(records.value.flatMap((r) => r.targetCustomers ?? []))],
    currency: choices('currencyCode', 'currencyCode'),
    ledger: choices('subLedgerId', 'subLedgerDescription', 'subLedgerCode'),
    region: choices('regionId', 'regionDescription', 'regionCode'),
    activity: choices('economicSectionId', 'economicSectionDescription', 'economicSectionCode'),
    penalty: choices('penaltyCalculationBaseId', 'penaltyCalculationBaseDescription', 'penaltyCalculationBaseCode'),
    model: choices('loanInterestModelId', 'loanInterestModelDescription', 'loanInterestModelCode'),
    profile: choices('financialProfileId', 'financialProfileId').map((p) => ({ ...p, title: m.financialCode + ' ' + p.title })),
    commission: choices('commissionCalculationMethodId', 'commissionCalculationMethodId'),
    receipt: choices('commissionReceiptMethodId', 'commissionReceiptMethodId'),
    methods: [...new Set(records.value.flatMap((r) => r.interestCalculationMethodIdList ?? []))],
    leasingBranch: choices('leasingDepositBranchCode', 'leasingDepositBranchCode'),
    leasingLedger: choices('leasingDepositLedgerAlias', 'leasingDepositLedgerDescription', 'leasingDepositLedgerAlias')
  }));
  async function resolve(contract: ProductContract) {
    if (loading.value) return;
    loading.value = true;
    records.value = [original];
    forms.value = [];
    try {
      const { id, records: resolved } = await resolveContract(contract, original);
      records.value = resolved;
      await contractForms(id)
        .then((v) => (forms.value = v))
        .catch(warn);
      return id;
    } finally {
      loading.value = false;
    }
  }
  return { accounts, systems, forms, collateral, loading, failed, lookups, resolve };
}
