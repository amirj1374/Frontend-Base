export type FilterModel = Record<string, unknown>;
export const hasDateBound = (value: unknown) => value === 0 || Boolean(value);
export const handleDateRangeFields = (
  criteria: FilterModel,
  filters: FilterModel,
  dateRangeFields: string[] = ['grantDate', 'dueDate']
) => {
  dateRangeFields.forEach((field) => {
    const value = filters[field];

    if (!Array.isArray(value) || value.length !== 2) return;

    const [start, end] = value;

    if (hasDateBound(start)) criteria[`${field}.greaterThanOrEqual`] = start;

    if (hasDateBound(end)) criteria[`${field}.lessThanOrEqual`] = end;
  });

  return criteria;
};
