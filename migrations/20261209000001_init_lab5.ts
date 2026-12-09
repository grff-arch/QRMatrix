import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS qr_codes (
      id SERIAL PRIMARY KEY,
      title VARCHAR(120) NOT NULL,
      content TEXT NOT NULL,
      color VARCHAR(20) NOT NULL DEFAULT '#000000',
      is_private BOOLEAN NOT NULL DEFAULT FALSE,
      data_url TEXT NOT NULL,
      created_at VARCHAR(20) NOT NULL
    );
  `);

  await knex.raw(`
    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      qr_code_id INTEGER NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
      qr_title VARCHAR(120) NOT NULL,
      event_type VARCHAR(60) NOT NULL,
      message TEXT NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'новое',
      created_at VARCHAR(20) NOT NULL
    );
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('DROP TABLE IF EXISTS notifications;');
  await knex.raw('DROP TABLE IF EXISTS qr_codes;');
}
