import { request } from '../shared/http-client.ts';
import type { Comparison } from './comparison.model.ts';

export const comparisonApi = {
  list: () => request<Comparison[]>('/comparisons'),
};
