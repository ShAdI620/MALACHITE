
import { Ionicons } from '@expo/vector-icons';
import {
    useFocusEffect,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';
import { useCallback, useState } from 'react';
import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import {
    getFolders,
    getFolderTree,
    type Folder,
    type FolderNode,
} from '@/database/folders';
import {
    deleteNote,
    getAllNotes,
    getNotesByFolder,
    moveNote,
    toggleNotePin,
    type Note,
} from '@/database/notes';
import { Colors } from '@/theme/colors';

export default function NotesScreen() {
  const colors = Colors.light;
  const router = useRouter();
  const { folderId } = useLocalSearchParams<{ folderId?: string }>();

  const selectedFolderId = folderId ? Number(folderId) : null;

  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [folderName, setFolderName] = useState<string | null>(null);
  const [moveTarget, setMoveTarget] = useState<Note | null>(null);

  const refreshNotes = () => {
    setNotes(
      folderId
        ? getNotesByFolder(selectedFolderId)
        : getAllNotes()
    );

    const allFolders = getFolders();
    setFolders(allFolders);

    if (folderId) {
      const folder = allFolders.find(
        (item) => item.id === selectedFolderId
      );
      setFolderName(folder?.name ?? 'Папка');
    } else {
      setFolderName(null);
    }
  };

  useFocusEffect(
    useCallback(() => {
      refreshNotes();
    }, [folderId])
  );

  const openEditor = (note?: Note) => {
    if (note) {
      router.push({
        pathname: '/note-editor',
        params: { id: String(note.id) },
      } as any);
    } else {
      router.push({
        pathname: '/note-editor',
        params: folderId ? { folderId } : {},
      } as any);
    }
  };

  const openFolder = (folder: Folder) => {
    router.setParams({ folderId: String(folder.id) });
  };

  const handleDelete = (note: Note) => {
    Alert.alert(
      'Удалить заметку?',
      `Заметка «${note.title}» будет удалена.`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: () => {
            deleteNote(note.id);
            refreshNotes();
          },
        },
      ]
    );
  };

  const handlePin = (note: Note) => {
    toggleNotePin(note.id);
    refreshNotes();
  };

  const handleMove = (folderId: number | null) => {
    if (!moveTarget) return;

    moveNote(moveTarget.id, folderId);
    setMoveTarget(null);
    refreshNotes();
  };

  const getChildFolders = () => {
    if (!selectedFolderId) return [];

    return folders.filter(
      (folder) => folder.parent_id === selectedFolderId
    );
  };

  const renderFolderChoices = (
    items: FolderNode[],
    depth = 0
  ): React.ReactNode[] => {
    return items.flatMap((folder) => [
      <Pressable
        key={folder.id}
        style={[
          styles.folderChoice,
          { borderBottomColor: colors.border },
        ]}
        onPress={() => handleMove(folder.id)}
      >
        <Ionicons
          name="folder-outline"
          size={20}
          color={colors.primary}
        />
        <Text style={[styles.folderChoiceText, { color: colors.text }]}>
          {'　'.repeat(depth)}{folder.name}
        </Text>
      </Pressable>,
      ...renderFolderChoices(folder.children, depth + 1),
    ]);
  };

  const childFolders = getChildFolders();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {folderName ?? 'Заметки'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {notes.length} заметок
          </Text>
        </View>

        <Pressable
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={() => openEditor()}
        >
          <Ionicons name="add" size={25} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {childFolders.map((folder) => (
          <Pressable
            key={folder.id}
            style={[
              styles.folderCard,
              {
                backgroundColor: colors.primaryLight,
                borderColor: colors.border,
              },
            ]}
            onPress={() => openFolder(folder)}
          >
            <Ionicons
              name="folder-outline"
              size={22}
              color={colors.primary}
            />
            <Text style={[styles.folderCardText, { color: colors.text }]}>
              {folder.name}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textSecondary}
            />
          </Pressable>
        ))}

        {notes.length === 0 && childFolders.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons
              name="document-text-outline"
              size={42}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Пока здесь пусто
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Создай заметку кнопкой «+» или добавь папку через боковое меню
            </Text>
          </View>
        ) : (
          notes.map((note) => (
            <View
              key={note.id}
              style={[
                styles.noteCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable onPress={() => openEditor(note)}>
                <Text
                  style={[styles.noteTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {note.title}
                </Text>

                <Text
                  style={[styles.notePreview, { color: colors.textSecondary }]}
                  numberOfLines={3}
                >
                  {note.content || 'Пустая заметка'}
                </Text>
              </Pressable>

              <View style={styles.noteActions}>
                <Pressable
                  hitSlop={8}
                  onPress={() => setMoveTarget(note)}
                >
                  <Ionicons
                    name="folder-open-outline"
                    size={20}
                    color={colors.primary}
                  />
                </Pressable>

                <Pressable
                  hitSlop={8}
                  onPress={() => handlePin(note)}
                >
                  <Ionicons
                    name={note.is_pinned ? 'pin' : 'pin-outline'}
                    size={19}
                    color={colors.primary}
                  />
                </Pressable>

                <Pressable
                  hitSlop={8}
                  onPress={() => handleDelete(note)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={19}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal
        visible={moveTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setMoveTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modal,
              { backgroundColor: colors.surface },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Переместить заметку
              </Text>
              <Pressable onPress={() => setMoveTarget(null)}>
                <Ionicons
                  name="close"
                  size={24}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>

            <ScrollView>
              <Pressable
                style={[
                  styles.folderChoice,
                  { borderBottomColor: colors.border },
                ]}
                onPress={() => handleMove(null)}
              >
                <Ionicons
                  name="document-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text style={[styles.folderChoiceText, { color: colors.text }]}>
                  Без папки
                </Text>
              </Pressable>

              {renderFolderChoices(getFolderTree())}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 5,
  },
  addButton: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingBottom: 30,
    gap: 12,
  },
  folderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 13,
    padding: 15,
    gap: 12,
  },
  folderCardText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  noteCard: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 16,
  },
  noteTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  notePreview: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
  },
  noteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 20,
    marginTop: 14,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 13,
    marginTop: 7,
    textAlign: 'center',
    lineHeight: 19,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modal: {
    maxHeight: '75%',
    borderRadius: 18,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  folderChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  folderChoiceText: {
    fontSize: 15,
  },
});
