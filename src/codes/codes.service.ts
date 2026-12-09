import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as path from 'path';
import knex, { Knex } from 'knex';
import * as QRCode from 'qrcode';

export interface QrItem {
  id: string;
  title: string;
  content: string;
  color: string;
  category: string;
  isPrivate: boolean;
  dataUrl: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  qrCodeId: string;
  qrTitle: string;
  eventType: string;
  message: string;
  status: string;
  createdAt: string;
}

interface QrCodeRow {
  id: number;
  title: string;
  content: string;
  color: string;
  category: string;
  is_private: boolean;
  data_url: string;
  created_at: string;
}

interface NotificationRow {
  id: number;
  qr_code_id: number;
  qr_title: string;
  event_type: string;
  message: string;
  status: string;
  created_at: string;
}

@Injectable()
export class CodesService implements OnModuleInit, OnModuleDestroy {
  private readonly db: Knex;

  constructor() {
    this.db = knex({
      client: 'pg',
      connection:
        process.env.DATABASE_URL || 'postgres://app:app@localhost:5432/app',
      migrations: {
        directory: path.resolve(process.cwd(), 'migrations'),
        extension: 'ts',
        loadExtensions: ['.ts', '.js'],
      },
    });
  }

  async onModuleInit() {
    await this.connectWithRetry();
    await this.db.migrate.latest();
  }

  async onModuleDestroy() {
    await this.db.destroy();
  }

  private async connectWithRetry(retries = 15, delayMs = 1500): Promise<void> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        await this.db.raw('SELECT 1');
        return;
      } catch (err) {
        if (attempt === retries) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  private mapRow(row: QrCodeRow): QrItem {
    return {
      id: String(row.id),
      title: row.title,
      content: row.content,
      color: row.color,
      category: row.category || 'Общее',
      isPrivate: row.is_private,
      dataUrl: row.data_url,
      createdAt: row.created_at,
    };
  }

  private mapNotificationRow(row: NotificationRow): NotificationItem {
    return {
      id: String(row.id),
      qrCodeId: String(row.qr_code_id),
      qrTitle: row.qr_title,
      eventType: row.event_type,
      message: row.message,
      status: row.status,
      createdAt: row.created_at,
    };
  }

  private async generateQrDataUrl(text: string, darkColor: string): Promise<string> {
    return QRCode.toDataURL(text, {
      width: 260,
      margin: 2,
      color: {
        dark: darkColor,
        light: '#ffffff',
      },
    });
  }

  private normalizeCategory(category?: string): string {
    const trimmed = (category ?? '').trim();
    return trimmed.length > 0 ? trimmed.slice(0, 60) : 'Общее';
  }

  async readCategories(): Promise<string[]> {
    const rows = await this.db<QrCodeRow>('qr_codes')
      .distinct('category')
      .orderBy('category', 'asc');
    return rows.map((row) => row.category);
  }

  async readAll(category?: string): Promise<QrItem[]> {
    const query = this.db<QrCodeRow>('qr_codes');
    if (category) {
      query.where({ category });
    }
    const rows = await query
      .select(
        'id',
        'title',
        'content',
        'color',
        'category',
        'is_private',
        'data_url',
        'created_at',
      )
      .orderBy('id', 'asc');
    return rows.map((row) => this.mapRow(row));
  }

  async findById(id: string): Promise<QrItem | undefined> {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return undefined;
    }

    const row = await this.db<QrCodeRow>('qr_codes')
      .select(
        'id',
        'title',
        'content',
        'color',
        'category',
        'is_private',
        'data_url',
        'created_at',
      )
      .where({ id: numericId })
      .first();
    return row ? this.mapRow(row) : undefined;
  }

  async create(
    title: string,
    content: string,
    color: string,
    category = 'Общее',
  ): Promise<QrItem> {
    const validColor = /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#000000';
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    const cleanCategory = this.normalizeCategory(category);
    const dataUrl = await this.generateQrDataUrl(cleanContent, validColor);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const [inserted] = await this.db<QrCodeRow>('qr_codes')
      .insert({
        title: cleanTitle,
        content: cleanContent,
        color: validColor,
        category: cleanCategory,
        is_private: false,
        data_url: dataUrl,
        created_at: createdAt,
      })
      .returning([
        'id',
        'title',
        'content',
        'color',
        'category',
        'is_private',
        'data_url',
        'created_at',
      ]);

    const item = this.mapRow(inserted);

    await this.db('notifications').insert({
      qr_code_id: Number(item.id),
      qr_title: item.title,
      event_type: 'QR_CREATED',
      message: `Создан новый QR-код «${item.title}» в категории «${item.category}» (запись #${item.id}).`,
      status: 'новое',
      created_at: createdAt,
    });

    return item;
  }

  async readNotifications(): Promise<NotificationItem[]> {
    const rows = await this.db<NotificationRow>('notifications')
      .select(
        'id',
        'qr_code_id',
        'qr_title',
        'event_type',
        'message',
        'status',
        'created_at',
      )
      .orderBy('id', 'desc');
    return rows.map((row) => this.mapNotificationRow(row));
  }

  async markAllRead(): Promise<void> {
    await this.db('notifications')
      .where({ status: 'новое' })
      .update({ status: 'прочитано' });
  }
}