import { request } from '../shared/http-client.ts';
import type { User } from './user.model.ts';

export const userApi = {
  list: () => request<User[]>('/users'),
};
