import { handleDateRangeFields, hasDateBound, type FilterModel } from '@/utils/helpers/filterHelpers';
export interface CriteriaFieldConfig {
  field?: string;
  operator?: 'equals' | 'contains' | 'in' | 'notIn' | 'greaterThan' | 'lessThan' | 'greaterThanOrEqual' | 'lessThanOrEqual';
  transform?: (value: unknown) => unknown; // UI → API
  parse?: (value: unknown) => unknown; // API → UI

  /** برای فیلدهای پیچیده */
  build?: (model: FilterModel) => FilterModel | undefined;
  parseCriteria?: (criteria: FilterModel) => unknown;
}

export type CriteriaConfig = Record<string, CriteriaFieldConfig>;

export function useCriteriaBuilder(config: CriteriaConfig) {
  /**
   * UI → API
   */
  const buildCriteria = (filters: FilterModel) => {
    const criteria: FilterModel = {};

    Object.keys(config).forEach((key) => {
      const fieldConfig = config[key];
      const value = filters[key];

      if (fieldConfig.build) {
        const built = fieldConfig.build(filters);
        if (built && typeof built === 'object') {
          Object.assign(criteria, built);
        }
        return;
      }

      // ----- حالت‌های معمول -----
      if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) {
        return;
      }

      const apiField = fieldConfig.field || key;
      let transformedValue = fieldConfig.transform ? fieldConfig.transform(value) : value;

      if ((fieldConfig.operator === 'in' || fieldConfig.operator === 'notIn') && Array.isArray(transformedValue)) {
        transformedValue = transformedValue.join(',');
      }

      const operator = fieldConfig.operator || 'equals';
      const criteriaKey = `${apiField}.${operator}`;
      criteria[criteriaKey] = transformedValue;
    });

    return criteria;
  };

  /**
   * API → UI
   */
  const parseCriteria = (criteria: FilterModel) => {
    const filters: FilterModel = {};

    Object.keys(config).forEach((key) => {
      const fieldConfig = config[key];

      // ✳️ اگر فیلد custom parser دارد
      if (fieldConfig.parseCriteria) {
        const parsed = fieldConfig.parseCriteria(criteria);
        if (parsed !== undefined) filters[key] = parsed;
        return;
      }

      const apiField = fieldConfig.field || key;
      const operator = fieldConfig.operator || 'equals';
      const criteriaKey = `${apiField}.${operator}`;
      const value = criteria[criteriaKey];

      if (value === undefined) return;

      let parsedValue: unknown = value;

      if (operator === 'in' || operator === 'notIn') {
        parsedValue = typeof value === 'string' ? value.split(',') : value;
      }

      if (fieldConfig.parse) {
        parsedValue = fieldConfig.parse(parsedValue);
      }

      filters[key] = parsedValue;
    });

    return filters;
  };

  /**
   * تبدیل API → UI برای فیلدهای تاریخ
   */
  const parseDateRanges = (criteria: FilterModel, fields: string[]) => {
    const parsed: FilterModel = {};

    fields.forEach((f) => {
      const start = criteria[`${f}.greaterThanOrEqual`];
      const end = criteria[`${f}.lessThanOrEqual`];
      if (hasDateBound(start) || hasDateBound(end)) parsed[f] = [start ?? null, end ?? null];
    });

    return parsed;
  };

  /**
   * تبدیل UI → API برای فیلدهای تاریخ
   */
  const buildDateRanges = (filters: FilterModel, fields: string[]) => {
    return handleDateRangeFields({}, filters, fields);
  };

  return { buildCriteria, parseCriteria, buildDateRanges, parseDateRanges };
}
