
import { db } from './database';

export type Note = {
  id: number;
  title: string;
  content: string;
  folder_id: number | null;
  is_pinned: number;
  created_at: string;
  updated_at: string;
};

export function getAllNotes(): Note[] {
  return db.getAllSync<Note>(
    `SELECT * FROM notes
     ORDER BY is_pinned DESC, updated_at DESC;`
  );
}

export function getNotesByFolder(folderId: number | null): Note[] {
  if (folderId === null) {
    return db.getAllSync<Note>(
      `SELECT * FROM notes
       WHERE folder_id IS NULL
       ORDER BY is_pinned DESC, updated_at DESC;`
    );
  }

  return db.getAllSync<Note>(
    `SELECT * FROM notes
     WHERE folder_id = ?
     ORDER BY is_pinned DESC, updated_at DESC;`,
    folderId
  );
}

export function getNoteById(id: number): Note | null {
  return db.getFirstSync<Note>(
    'SELECT * FROM notes WHERE id = ?;',
    id
  ) ?? null;
}

export function createNote(
  title: string,
  content: string,
  folderId: number | null = null
): number {
  const result = db.runSync(
    `INSERT INTO notes (title, content, folder_id)
     VALUES (?, ?, ?);`,
    title.trim() || 'Без названия',
    content,
    folderId
  );

  return result.lastInsertRowId;
}

export function updateNote(
  id: number,
  title: string,
  content: string
): void {
  db.runSync(
    `UPDATE notes
     SET title = ?,
         content = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?;`,
    title.trim() || 'Без названия',
    content,
    id
  );
}

export function toggleNotePin(id: number): void {
  db.runSync(
    `UPDATE notes
     SET is_pinned = CASE
       WHEN is_pinned = 1 THEN 0
       ELSE 1
     END,
     updated_at = CURRENT_TIMESTAMP
     WHERE id = ?;`,
    id
  );
}

export function deleteNote(id: number): void {
  db.runSync(
    'DELETE FROM notes WHERE id = ?;',
    id
  );
}

export function moveNote(
  noteId: number,
  folderId: number | null
): void {
  db.runSync(
    `UPDATE notes
     SET folder_id = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?;`,
    folderId,
    noteId
  );
}
