import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE qr_codes
    ADD COLUMN IF NOT EXISTS category VARCHAR(60) NOT NULL DEFAULT 'Общее';
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE qr_codes
    DROP COLUMN IF EXISTS category;
  `);
}
