
import { db } from './database';

export type Folder = {
  id: number;
  name: string;
  parent_id: number | null;
  created_at: string;
};

export type FolderNode = Folder & {
  children: FolderNode[];
};

export function getFolders(): Folder[] {
  return db.getAllSync<Folder>(
    'SELECT * FROM folders ORDER BY name COLLATE NOCASE;'
  );
}

export function getFolderTree(): FolderNode[] {
  const folders = getFolders();

  const folderMap = new Map<number, FolderNode>();

  for (const folder of folders) {
    folderMap.set(folder.id, {
      ...folder,
      children: [],
    });
  }

  const roots: FolderNode[] = [];

  for (const folder of folders) {
    const node = folderMap.get(folder.id)!;

    if (folder.parent_id === null) {
      roots.push(node);
      continue;
    }

    const parent = folderMap.get(folder.parent_id);

    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export function createFolder(
  name: string,
  parentId: number | null = null
): number {
  const cleanName = name.trim();

  if (!cleanName) {
    throw new Error('Название папки не может быть пустым');
  }

  const result = db.runSync(
    'INSERT INTO folders (name, parent_id) VALUES (?, ?);',
    cleanName,
    parentId
  );

  return result.lastInsertRowId;
}

export function renameFolder(id: number, name: string): void {
  const cleanName = name.trim();

  if (!cleanName) {
    throw new Error('Название папки не может быть пустым');
  }

  db.runSync(
    'UPDATE folders SET name = ? WHERE id = ?;',
    cleanName,
    id
  );
}

export function deleteFolder(id: number): void {
  const folder = db.getFirstSync<{ parent_id: number | null }>(
    'SELECT parent_id FROM folders WHERE id = ?;',
    id
  );

  if (!folder) return;

  db.withTransactionSync(() => {
    db.runSync(
      'UPDATE folders SET parent_id = ? WHERE parent_id = ?;',
      folder.parent_id,
      id
    );

    db.runSync(
      'DELETE FROM folders WHERE id = ?;',
      id
    );
  });
}

export function clearFolders(): void {
  db.runSync('DELETE FROM folders;');
}
