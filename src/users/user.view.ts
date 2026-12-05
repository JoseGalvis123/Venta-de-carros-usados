import type { User } from './user.model.ts';

export function renderUserBadge(user: User): string {
  return `${user.fullName} (${user.role})`;
}
