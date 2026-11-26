import { db } from './database';

export type List = {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export function getAllLists(): List[] {
  return db.getAllSync<List>(
    'SELECT * FROM lists ORDER BY updated_at DESC;'
  );
}

export function getListById(id: number): List | null {
  return db.getFirstSync<List>(
    'SELECT * FROM lists WHERE id = ?;',
    id
  ) ?? null;
}

export function createList(title: string, content: string): number {
  const result = db.runSync(
    'INSERT INTO lists (title, content) VALUES (?, ?);',
    title.trim() || 'Без названия',
    content
  );

  return result.lastInsertRowId;
}

export function updateList(
  id: number,
  title: string,
  content: string
): void {
  db.runSync(
    `UPDATE lists
     SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?;`,
    title.trim() || 'Без названия',
    content,
    id
  );
}

export function deleteList(id: number): void {
  db.runSync('DELETE FROM lists WHERE id = ?;', id);
}