import { apiFetch } from './api';

export const offersApi = {
  getOffers: () => apiFetch<{ offers: any[] }>('/offers'),
  createOffer: (formData: FormData) =>
    apiFetch<{ offer: any }>('/offers', { method: 'POST', body: formData }),
  distributeOffer: (offerId: string, customMemberIds?: string[]) =>
    apiFetch<{ sentCount: number }>(`/offers/${offerId}/distribute`, {
      method: 'POST',
      body: JSON.stringify({ custom_member_ids: customMemberIds }),
    }),
  deleteOffer: (offerId: string) =>
    apiFetch<{ status: string }>(`/offers/${offerId}`, { method: 'DELETE' }),
};
