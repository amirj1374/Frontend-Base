import { computed, shallowRef } from 'vue';
import { messages } from '@/messages';
import { tableSubmit } from '@/forms';
import { type CollateralGroupRow, parseCollateralPage, fetchCollateralTypes, saveCollateral } from '@/services/modules/collateral';

const submitHandler = tableSubmit(saveCollateral, ['collateralTypeId', 'collateralGroupTypeId'], messages.collateral.saveError);

function choicesFor(rows: CollateralGroupRow[]) {
  const choices = new Map(rows.map((row) => [row.collateralTypeId, row.collateralTypeName] as const));
  return Array.from(choices, ([value, title]) => ({ title, value }));
}
const loadTypes = async (signal: AbortSignal) => choicesFor(await fetchCollateralTypes(signal));

export function useCollateralTable() {
  // AtlasTable invokes the mapper only for current reads. Keep options stable across validation and save.
  const page = shallowRef<ReturnType<typeof parseCollateralPage>>();
  function responseMapper(body: unknown) {
    const result = parseCollateralPage(body);
    page.value = result;
    return result;
  }
  const formProps = computed(() => ({
    types: choicesFor(page.value?.content ?? []),
    loadTypes: (page.value?.page.totalPages ?? 0) > 1 ? loadTypes : undefined
  }));
  return { responseMapper, formProps, submitHandler };
}
