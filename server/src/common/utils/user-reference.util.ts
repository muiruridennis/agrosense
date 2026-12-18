import { EntityManager, In } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UserReferenceDto, toUserReference } from '../dto/user-reference.dto';

export async function resolveUserReferences(
  db: EntityManager,
  ids: Array<string | null | undefined>,
): Promise<Map<string, UserReferenceDto>> {
  const uniqueIds = [...new Set(ids.filter((id): id is string => !!id))];
  if (!uniqueIds.length) return new Map();

  const users = await db.getRepository(User).find({
    where: { id: In(uniqueIds) },
    select: ['id', 'fullName'],
  });

  return new Map(users.map((user) => [user.id, toUserReference(user)!]));
}
