
import {
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { PhoneVerificationService } from './phone-verification.service';
import {
  ConfirmPhoneVerificationDto,
  RequestPhoneVerificationDto,
} from './dto/phone-verification.dto';

interface AuthenticatedRequest {
  user: {
    id: string;
  };
}

@Controller('phone-verification')
@UseGuards(AuthGuard('jwt'))
export class PhoneVerificationController {
  constructor(
    private readonly phoneVerificationService: PhoneVerificationService,
  ) {}

  @Post('request')
  requestVerification(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RequestPhoneVerificationDto,
  ) {
    return this.phoneVerificationService.requestVerification(
      req.user.id,
      dto.phoneNumber,
    );
  }

  @Post('confirm')
  confirmVerification(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ConfirmPhoneVerificationDto,
  ) {
    return this.phoneVerificationService.confirmVerification(
      req.user.id,
      dto.code,
    );
  }
}
