export class UserReferenceDto {
  id!: string;
  name!: string;
}

export interface UserReferenceSource {
  id: string;
  fullName?: string | null;
}

export function toUserReference(
  user: UserReferenceSource | null | undefined,
): UserReferenceDto | null {
  if (!user) return null;
  return {
    id: user.id,
    name: user.fullName?.trim() || 'Unknown',
  };
}
