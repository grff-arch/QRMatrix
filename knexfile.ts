import * as path from 'path';
import type { Knex } from 'knex';

const config: Knex.Config = {
  client: 'pg',
  connection:
    process.env.DATABASE_URL || 'postgres://app:app@localhost:5432/app',
  migrations: {
    directory: path.resolve(process.cwd(), 'migrations'),
    extension: 'ts',
    loadExtensions: ['.ts', '.js'],
  },
};

export default config;
