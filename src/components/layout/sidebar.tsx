import {
  createFolder,
  deleteFolder,
  getFolderTree,
  renameFolder,
  type Folder,
  type FolderNode,
} from '@/database/folders';
import { getAllNotes, type Note } from '@/database/notes';
import { Colors } from '@/theme/colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

const SCREEN_WIDTH = Dimensions.get('window').width;
export const PANEL_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 340);
export const ANIMATION_DURATION = 220;

type SidebarProps = {
  translateX: SharedValue<number>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type MenuItemProps = {
  title: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
};

function MenuItem({ title, icon, onPress }: MenuItemProps) {
  const colors = Colors.light;
  const scale = useSharedValue(1);
  const highlight = useSharedValue(0);

  const handlePress = () => {
    scale.value = withSequence(
      withTiming(0.95, { duration: 90 }),
      withTiming(1, { duration: 150 })
    );
    highlight.value = withSequence(
      withTiming(0.14, { duration: 90 }),
      withTiming(0, { duration: 220 })
    );
    onPress();
  };

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const highlightStyle = useAnimatedStyle(() => ({
    opacity: highlight.value,
  }));

  return (
    <Pressable onPress={handlePress}>
      <Animated.View style={[styles.menuItem, scaleStyle]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.menuHighlight,
            { backgroundColor: colors.primary },
            highlightStyle,
          ]}
        />
        <Ionicons name={icon} size={21} color={colors.primary} />
        <Text style={[styles.menuText, { color: colors.text }]}>{title}</Text>
      </Animated.View>
    </Pressable>
  );
}

type FolderTreeItemProps = {
  folder: FolderNode;
  depth: number;
  notesByFolder: Map<number, Note[]>;
  onMenu: (folder: Folder) => void;
  onOpenNote: (note: Note) => void;
  onNewNote: (folder: Folder) => void;
};

function FolderTreeItem({
  folder,
  depth,
  notesByFolder,
  onMenu,
  onOpenNote,
  onNewNote,
}: FolderTreeItemProps) {
  const colors = Colors.light;
  const [expanded, setExpanded] = useState(false);

  const notes = notesByFolder.get(folder.id) ?? [];
  const hasContent = folder.children.length > 0 || notes.length > 0;

  return (
    <>
      <View style={[styles.folderRow, { paddingLeft: depth * 18 }]}>
        <Pressable
          style={styles.folderMain}
          onPress={() => setExpanded(!expanded)}
        >
          {hasContent ? (
            <Ionicons
              name={expanded ? 'chevron-down' : 'chevron-forward'}
              size={16}
              color={colors.textSecondary}
            />
          ) : (
            <Ionicons name="folder-outline" size={19} color={colors.primary} />
          )}

          <Text
            style={[styles.menuText, { color: colors.text, flex: 1 }]}
            numberOfLines={1}
          >
            {folder.name}
          </Text>
        </Pressable>

        <Pressable
  onPress={() => onNewNote(folder)}
  hitSlop={10}
  style={styles.folderMenuButton}
>
  <Ionicons name="add" size={21} color={colors.textSecondary} />
</Pressable>

        <Pressable
          onPress={() => onMenu(folder)}
          hitSlop={10}
          style={styles.folderMenuButton}
        >
          <Ionicons
            name="ellipsis-horizontal"
            size={21}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>

      {expanded && (
        <>
          {folder.children.map((child) => (
            <FolderTreeItem
              key={child.id}
              folder={child}
              depth={depth + 1}
              notesByFolder={notesByFolder}
              onMenu={onMenu}
              onOpenNote={onOpenNote}
              onNewNote={onNewNote} //под вопросом
            />
          ))}

          {notes.map((note) => (
            <Pressable
              key={`note-${note.id}`}
              style={[styles.noteRow, { paddingLeft: (depth + 1) * 18 }]}
              onPress={() => onOpenNote(note)}
            >
              <Ionicons
                name="document-text-outline"
                size={17}
                color={colors.textSecondary}
              />
              <Text
                style={[styles.noteText, { color: colors.text }]}
                numberOfLines={1}
              >
                {note.title}
              </Text>
            </Pressable>
          ))}
        </>
      )}
    </>
  );
}

export default function Sidebar({
  translateX,
  open,
  onOpenChange,
}: SidebarProps) {
  const colors = Colors.light;
  const router = useRouter();
  const navigating = useRef(false);
  const [notesByFolder, setNotesByFolder] = useState<Map<number, Note[]>>(
  new Map()
);

  const [folders, setFolders] = useState<FolderNode[]>([]);
  const [parentFolderId, setParentFolderId] = useState<number | null>(null);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<number | null>(null);
  const [menuFolder, setMenuFolder] = useState<Folder | null>(null);

  const refreshFolders = () => {
  setFolders(getFolderTree());

  const map = new Map<number, Note[]>();
  for (const note of getAllNotes()) {
    if (note.folder_id === null) continue;
    const list = map.get(note.folder_id) ?? [];
    list.push(note);
    map.set(note.folder_id, list);
  }
  setNotesByFolder(map);
};

  // загрузка папок: при создании компонента и при каждом открытии
  useEffect(() => {
    try {
      refreshFolders();
    } catch {}
  }, []);

  useEffect(() => {
    if (open) {
      navigating.current = false;
      refreshFolders();
    }
  }, [open]);

  const closeSidebar = () => {
    translateX.value = withTiming(-PANEL_WIDTH, {
      duration: ANIMATION_DURATION,
    });
    onOpenChange(false);
  };

  // кнопка «Назад» на Android
  useEffect(() => {
    if (!open) return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        closeSidebar();
        return true;
      }
    );

    return () => subscription.remove();
  }, [open]);

  // закрытие свайпом: панель идёт за пальцем
  const closeGesture = Gesture.Pan()
    .activeOffsetX(-10)
    .failOffsetY([-15, 15])
    .onUpdate((event) => {
      translateX.value = Math.min(
        0,
        Math.max(-PANEL_WIDTH, event.translationX)
      );
    })
    .onEnd((event) => {
      const shouldOpen =
        event.velocityX > 600
          ? true
          : event.velocityX < -600
          ? false
          : translateX.value > -PANEL_WIDTH / 2;

      translateX.value = withTiming(shouldOpen ? 0 : -PANEL_WIDTH, {
        duration: ANIMATION_DURATION,
      });
      runOnJS(onOpenChange)(shouldOpen);
    });

  // нажатие на затемнение закрывает сайдбар
  const backdropTap = Gesture.Tap().onEnd(() => {
    runOnJS(closeSidebar)();
  });

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: (translateX.value + PANEL_WIDTH) / PANEL_WIDTH,
  }));

  const navigate = (path: string) => {
    if (navigating.current) return;
    navigating.current = true;

    closeSidebar();
    router.push(path as any);
  };

  const openNote = (note: Note) => {
  if (navigating.current) return;
  navigating.current = true;

  closeSidebar();
  router.push({
    pathname: '/note-editor',
    params: { id: String(note.id) },
  } as any);
};

const openNewNote = (folder: Folder) => {
  if (navigating.current) return;
  navigating.current = true;

  closeSidebar();
  router.push({
    pathname: '/note-editor',
    params: { folderId: String(folder.id) },
  } as any);
};

  // ---------- папки ----------

  const resetFolderForm = () => {
    setCreateModalVisible(false);
    setNewFolderName('');
    setEditingFolderId(null);
    setParentFolderId(null);
  };

  const handleSaveFolder = () => {
    const name = newFolderName.trim();

    if (!name) {
      Alert.alert('Пустое название', 'Введи название папки');
      return;
    }

    try {
      if (editingFolderId !== null) {
        renameFolder(editingFolderId, name);
      } else {
        createFolder(name, parentFolderId);
      }

      refreshFolders();
      resetFolderForm();
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось сохранить папку');
    }
  };

  const openRenameFolder = (folder: Folder) => {
    setEditingFolderId(folder.id);
    setParentFolderId(null);
    setNewFolderName(folder.name);
    setCreateModalVisible(true);
  };

  const openCreateSubfolder = (folder: Folder) => {
    setEditingFolderId(null);
    setParentFolderId(folder.id);
    setNewFolderName('');
    setCreateModalVisible(true);
  };

  const confirmDeleteFolder = (folder: Folder) => {
    Alert.alert(
      'Удалить папку?',
      `Папка «${folder.name}» будет удалена. Вложенные папки переместятся на уровень выше, заметки сохранятся.`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: () => {
            deleteFolder(folder.id);
            refreshFolders();
          },
        },
      ],
      { cancelable: true }
    );
  };

  const openFolderMenu = (folder: Folder) => setMenuFolder(folder);
  const closeFolderMenu = () => setMenuFolder(null);

  const runMenuAction = (action: (folder: Folder) => void) => {
    if (!menuFolder) return;
    const folder = menuFolder;
    closeFolderMenu();
    action(folder);
  };

  const menuItems = [
    { title: 'Главная', icon: 'home-outline', path: '/(tabs)' },
    { title: 'Заметки', icon: 'document-text-outline', path: '/(tabs)/notes' },
    { title: 'Задачи', icon: 'checkbox-outline', path: '/(tabs)/tasks' },
  ] as const;

  return (
    <>
      <GestureDetector gesture={closeGesture}>
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={open ? 'auto' : 'none'}
          collapsable={false}
        >
          <GestureDetector gesture={backdropTap}>
            <Animated.View style={[styles.backdrop, backdropStyle]} />
          </GestureDetector>

          <Animated.View
            style={[
              styles.panel,
              { backgroundColor: colors.surface, width: PANEL_WIDTH },
              panelStyle,
            ]}
          >
            <View style={styles.header}>
              <Text style={[styles.logo, { color: colors.primary }]}>
                MALACHITE
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              ПРОСТРАНСТВО
            </Text>

            {menuItems.map((item) => (
              <MenuItem
                key={item.title}
                title={item.title}
                icon={item.icon}
                onPress={() => navigate(item.path)}
              />
            ))}

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.folderHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.textSecondary, marginBottom: 0 },
                ]}
              >
                ПАПКИ
              </Text>

              <Pressable
                onPress={() => {
                  setEditingFolderId(null);
                  setParentFolderId(null);
                  setNewFolderName('');
                  setCreateModalVisible(true);
                }}
              >
                <Ionicons name="add" size={24} color={colors.primary} />
              </Pressable>
            </View>

            {folders.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Пока нет папок
              </Text>
            ) : (
              folders.map((folder) => (
                <FolderTreeItem
  key={folder.id}
  folder={folder}
  depth={0}
  notesByFolder={notesByFolder}
  onMenu={openFolderMenu}
  onOpenNote={openNote}
  onNewNote={openNewNote}
/>
              ))
            )}
          </Animated.View>
        </View>
      </GestureDetector>

      {/* создание / переименование папки */}
      <Modal
        visible={createModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={resetFolderForm}
      >
        <View style={styles.createOverlay}>
          <View style={[styles.createModal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.createTitle, { color: colors.text }]}>
              {editingFolderId !== null ? 'Переименовать папку' : 'Новая папка'}
            </Text>

            <TextInput
              style={[
                styles.folderInput,
                { color: colors.text, borderColor: colors.border },
              ]}
              placeholder="Название папки"
              placeholderTextColor={colors.textSecondary}
              value={newFolderName}
              onChangeText={setNewFolderName}
              autoFocus
              maxLength={50}
            />

            <View style={styles.createActions}>
              <Pressable onPress={resetFolderForm}>
                <Text style={{ color: colors.textSecondary }}>Отмена</Text>
              </Pressable>

              <Pressable onPress={handleSaveFolder}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>
                  {editingFolderId !== null ? 'Сохранить' : 'Создать'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* меню папки */}
      <Modal
        visible={menuFolder !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeFolderMenu}
      >
        <View style={styles.createOverlay}>
          <Pressable style={styles.backdropButton} onPress={closeFolderMenu} />

          <View style={[styles.createModal, { backgroundColor: colors.surface }]}>
            <Text
              style={[styles.createTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              {menuFolder?.name}
            </Text>

            <Pressable
              style={styles.actionItem}
              onPress={() => runMenuAction(openRenameFolder)}
            >
              <Text style={[styles.menuText, { color: colors.text }]}>
                Переименовать
              </Text>
            </Pressable>

            <Pressable
              style={styles.actionItem}
              onPress={() => runMenuAction(openCreateSubfolder)}
            >
              <Text style={[styles.menuText, { color: colors.text }]}>
                Создать вложенную папку
              </Text>
            </Pressable>

            <Pressable
              style={styles.actionItem}
              onPress={() => runMenuAction(confirmDeleteFolder)}
            >
              <Text style={[styles.menuText, { color: '#D32F2F' }]}>Удалить</Text>
            </Pressable>

            <Pressable style={styles.actionItem} onPress={closeFolderMenu}>
              <Text style={[styles.menuText, { color: colors.textSecondary }]}>
                Отмена
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  backdropButton: {
    ...StyleSheet.absoluteFill,
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    paddingTop: 55,
    paddingHorizontal: 22,
    paddingBottom: 30,
  },
  header: {
    marginBottom: 38,
  },
  logo: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 14,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingVertical: 13,
  },
  menuText: {
    fontSize: 16,
  },
  menuHighlight: {
    ...StyleSheet.absoluteFill,
    left: -10,
    right: -10,
    borderRadius: 10,
  },
  divider: {
    height: 1,
    marginVertical: 24,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 4,
  },
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  folderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  folderMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  folderMenuButton: {
    padding: 5,
    marginRight: -5,
  },
  createOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  createModal: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 18,
    padding: 22,
  },
  createTitle: {
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 18,
  },
  folderInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 16,
  },
  createActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 24,
    marginTop: 22,
  },
  actionItem: {
    paddingVertical: 13,
  },
  noteRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
  paddingVertical: 8,
},
noteText: {
  fontSize: 15,
  flex: 1,
},
});