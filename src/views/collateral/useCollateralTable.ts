import { computed, ref, type Ref } from 'vue';
import { CustomDataTable as AtlasTable } from '@amirjalili1374/ui-kit';
import { messages } from '@/messages';
import { tableSubmit } from '@/forms';
import { useCreateBindings } from '@/forms/tableCompatibility';
import { type CollateralGroupRow, createCollateralTableClient, fetchCollateralTypes, saveCollateral } from '@/services/modules/collateral';

const submitHandler = tableSubmit(saveCollateral, ['collateralTypeId', 'collateralGroupTypeId'], messages.collateral.saveError);
type Table = InstanceType<typeof AtlasTable>;

export function useCollateralTable(table: Ref<Table | null>) {
  const multiple = ref(false);
  function choicesFor(rows: (Record<string, unknown> | CollateralGroupRow)[]) {
    const choices = new Map<number, { title: string; value: number }>();
    for (const row of rows) {
      const { collateralTypeId: value, collateralTypeName: title } = row;
      if (typeof value === 'number' && typeof title === 'string') choices.set(value, { title, value });
    }
    return [...choices.values()];
  }
  const types = computed(() => choicesFor(table.value?.getItems() ?? []));
  const loadTypes = async (signal: AbortSignal) => choicesFor(await fetchCollateralTypes(signal));
  const { bindings, retry } = useCreateBindings(table, {
    submitHandler,
    createClient: (read) =>
      createCollateralTableClient(read, (value) => {
        multiple.value = value;
      }),
    formProps: () => ({ types: types.value, loadTypes: multiple.value ? loadTypes : undefined })
  });
  return { retry, bindings };
}
