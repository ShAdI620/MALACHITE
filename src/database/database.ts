import * as SQLite from 'expo-sqlite';

import {
    CREATE_FOLDERS_TABLE,
    CREATE_LISTS_TABLE,
    CREATE_NOTES_TABLE,
} from './schema';

export const db = SQLite.openDatabaseSync('malachite.db');

export function initializeDatabase() {
  db.execSync('PRAGMA foreign_keys = ON;');

  db.execSync(CREATE_FOLDERS_TABLE);
  db.execSync(CREATE_NOTES_TABLE);
  db.execSync(CREATE_LISTS_TABLE);

  const result = db.getAllSync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
  );

  console.log('Таблицы MALACHITE:', result);
}