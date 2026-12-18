import { PartialType, OmitType } from '@nestjs/mapped-types';

import { CreateDispatchDto } from './create-dispatch.dto';

export class UpdateDispatchDto extends PartialType(
  OmitType(CreateDispatchDto, ['clientRequestId'] as const),
) {}