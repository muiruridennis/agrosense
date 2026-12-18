import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { NotificationService } from './notifications.service';
import { SendNotificationDto } from './dtos';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';
import { UserRole } from '../users/entities/user.entity';

@Controller('notifications')
@UseGuards(JwtAuthenticationGuard)
export class NotificationsController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post('send')
  @HttpCode(HttpStatus.CREATED)
  async send(@Req() req: RequestWithUser, @Body() dto: SendNotificationDto) {
    return this.notificationService.send(req.user.id, dto);
  }

  /**
   * GET /notifications/user
   */
  @Get('user')
  @HttpCode(HttpStatus.OK)
  async getUserNotifications(@Req() req: RequestWithUser) {
    return this.notificationService.getUserNotifications(req.user.id);
  }

  /**
   * GET /notifications/admin/stats
   */
  @Get('admin/stats')
  @HttpCode(HttpStatus.OK)
  async getStats(@Req() req: RequestWithUser) {
    if (req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can view notification stats');
    }
    return this.notificationService.getDeliveryStats();
  }

  /**
   * GET /notifications/:id/status
   */
  @Get(':id/status')
  @HttpCode(HttpStatus.OK)
  async getStatus(@Req() req: RequestWithUser, @Param('id') id: string) {
    return this.notificationService.getDeliveryStatus(id, req.user.id);
  }

  /**
   * GET /notifications/:id
   */
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getNotification(@Req() req: RequestWithUser, @Param('id') id: string) {
    return this.notificationService.getNotification(id, req.user.id);
  }

  /**
   * DELETE /notifications/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async cancel(@Req() req: RequestWithUser, @Param('id') id: string) {
    await this.notificationService.cancel(id, req.user.id);
    return {
      success: true,
      message: `Notification ${id} cancelled`,
    };
  }
}
