// flock-records/egg-collection.mapper.ts
import { EggCollection, EGGS_PER_TRAY } from './entities/egg-collection.entity';
import { EggCollectionResponseDto } from './dto/egg-collection-response.dto';

export function toEggCollectionResponse(
  egg: EggCollection,
): EggCollectionResponseDto {
  const totalEggs = egg.morningEggs + egg.afternoonEggs + egg.eveningEggs;

  const fullTrays = Math.floor(totalEggs / EGGS_PER_TRAY);
  const looseEggs = totalEggs % EGGS_PER_TRAY;

  return {
    id: egg.id,
    flockRecordId: egg.flockRecordId,
    createdAt: egg.createdAt,
    updatedAt: egg.updatedAt,

    morningEggs: egg.morningEggs,
    afternoonEggs: egg.afternoonEggs,
    eveningEggs: egg.eveningEggs,

    totalEggs,

    trayBreakdown: {
      fullTrays,
      looseEggs,
      display: buildDisplay(totalEggs, fullTrays, looseEggs),
    },
  };
}

function buildDisplay(
  totalEggs: number,
  fullTrays: number,
  looseEggs: number,
): string {
  if (totalEggs === 0) return 'No eggs collected';

  const trayLabel = fullTrays === 1 ? 'tray' : 'trays';

  if (looseEggs === 0) {
    return `${totalEggs} ${totalEggs === 1 ? 'egg' : 'eggs'} = ${fullTrays} ${trayLabel}`;
  }

  return `${totalEggs} eggs = ${fullTrays} ${trayLabel} + ${looseEggs} loose ${looseEggs === 1 ? 'egg' : 'eggs'}`;
}
