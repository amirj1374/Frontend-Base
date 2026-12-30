import { type AxiosInstance } from 'axios';
import type { CustomizerDTO, PersonDTO } from '@/types/models/person';
import type { UserInfoResponse } from '@/types/models/userInfo';
import runtimeConfig from '@/config/runtime';

const userApi = (axiosInstance: AxiosInstance) => ({
  getUserInfo(signal?: AbortSignal): Promise<{ data: UserInfoResponse }> {
    return axiosInstance.get('api/v1/token', { signal });
  },
  fetch(page: number, limit: number) {
    return axiosInstance.get(`api/v1/person-requests`, { params: { page, limit } });
  },
  create(data: PersonDTO) {
    return axiosInstance.post('api/v1/personTransaction-requests', data);
  },
  update(id: string, data: PersonDTO) {
    return axiosInstance.put(`api/v1/personTransaction-requests/${id}`, data);
  },
  delete(id: string) {
    return axiosInstance.delete(`api/v1/personTransaction-requests/${id}`);
  },
  setCustomizer(data: CustomizerDTO) {
    // The payload comes from UI Kit; the endpoint stays configurable per consumer project.
    return axiosInstance.post(runtimeConfig.customizerEndpoint, data, {
      headers: { 'Content-Type': 'application/json' }
    });
  }
});

export default userApi;
