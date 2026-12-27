import axiosInstance from '@/services/axiosInstance';

export interface CollateralGroupRow {
  collateralTypeId: number;
  collateralTypeName: string;
  collateralTypeCode: string;
  collateralGroupTypeId?: number | null;
  collateralGroupTypeName?: string | null;
}

const base = '/api/v1/lending/gradingbranch';

export async function getCollateralGroups(): Promise<CollateralGroupRow[]> {
  const { data } = await axiosInstance.get<{ collateralTypeAlongWithGroupTypeList: CollateralGroupRow[] }>(
    `${base}/get-all-active-collateral-type-along-with-group-type-message`
  );
  if (!Array.isArray(data.collateralTypeAlongWithGroupTypeList)) throw new Error('Invalid collateral response');
  return data.collateralTypeAlongWithGroupTypeList;
}

export async function addCollateralGroup(collateralTypeId: number, collateralGroupTypeId: number): Promise<boolean> {
  const { data } = await axiosInstance.post<{ isSuccess: boolean }>(`${base}/add-collateral-type-to-group-type-message`, {
    collateralTypeAlongWithGroupTypeList: [{ collateralTypeId, collateralGroupTypeId }]
  });
  return data.isSuccess === true;
}
