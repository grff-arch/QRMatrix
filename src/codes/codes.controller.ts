import { Body, Controller, Get, Param, Post, Query, Render, Res } from '@nestjs/common';
import express from 'express';
import { CodesService } from './codes.service.js';

const APP_VERSION = '0.0.7';

@Controller()
export class CodesController {
  constructor(private readonly codesService: CodesService) {}

  @Get()
  @Render('index')
  async getHome() {
    const items = await this.codesService.readAll();
    const notifications = await this.codesService.readNotifications();
    const unreadCount = notifications.filter((n) => n.status === 'новое').length;
    return { count: items.length, unreadCount, version: APP_VERSION };
  }

  @Get('codes')
  @Render('list')
  async getList(@Query('category') category?: string) {
    const selected = (category || '').trim();
    const items = await this.codesService.readAll(selected || undefined);
    const names = await this.codesService.readCategories();
    const categories = names.map((name) => ({
      name,
      selected: name === selected,
    }));
    return {
      items,
      categories,
      selectedCategory: selected,
      isFiltered: selected.length > 0,
      version: APP_VERSION,
    };
  }

  @Get('codes/new')
  @Render('new')
  getNewForm() {
    return { version: APP_VERSION };
  }

  @Post('codes')
  async createCode(
    @Body('title') title: string,
    @Body('content') content: string,
    @Body('color') color: string,
    @Body('category') category: string,
    @Res() res: express.Response,
  ) {
    const cleanTitle = (title || '').trim();
    const cleanContent = (content || '').trim();

    if (!cleanTitle || !cleanContent) {
      return res.redirect(
        '/access-denied?reason=' +
          encodeURIComponent(
            'Попытка создать QR-код с пустым названием или пустым содержимым. Система отклонила запрос: оба поля обязательны.',
          ),
      );
    }

    if (cleanContent.length > 300) {
      return res.redirect(
        '/access-denied?reason=' +
          encodeURIComponent(
            'Превышена допустимая длина кодируемого текста (более 300 символов). Система отклонила генерацию.',
          ),
      );
    }

    const created = await this.codesService.create(
      cleanTitle,
      cleanContent,
      color || '#000000',
      category || 'Общее',
    );
    return res.redirect(`/codes/${created.id}`);
  }

  @Get('codes/:id')
  async getOne(@Param('id') id: string, @Res() res: express.Response) {
    const item = await this.codesService.findById(id);

    if (!item) {
      return res.redirect(
        '/access-denied?reason=' +
          encodeURIComponent(
            `Запрошена карточка QR-кода с ID «${id}», но такая запись отсутствует в базе данных.`,
          ),
      );
    }

    if (item.isPrivate) {
      return res.redirect(
        '/access-denied?reason=' +
          encodeURIComponent(
            `Попытка открыть закрытый системный QR-код (ID ${item.id}). У роли «Пользователь» недостаточно прав для просмотра.`,
          ),
      );
    }

    return res.render('detail', { item, version: APP_VERSION });
  }

  @Get('notifications')
  @Render('notifications')
  async getNotifications() {
    const notifications = await this.codesService.readNotifications();
    const unreadCount = notifications.filter((n) => n.status === 'новое').length;
    return { notifications, unreadCount, version: APP_VERSION };
  }

  @Post('notifications/read')
  async markNotificationsRead(@Res() res: express.Response) {
    await this.codesService.markAllRead();
    return res.redirect('/notifications');
  }

  @Get('access-denied')
  @Render('access-denied')
  getAccessDenied(@Query('reason') reason?: string) {
    return {
      reason:
        reason ||
        'Попытка выполнить запрещённое действие или открыть недоступный QR-код без прав администратора.',
      version: APP_VERSION,
    };
  }
}