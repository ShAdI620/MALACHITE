
import {
    createFolder,
    deleteFolder,
    getFolderTree,
    renameFolder,
    type Folder,
    type FolderNode,
} from '@/database/folders';
import { getNotesByFolder, type Note } from '@/database/notes';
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
import {
    Gesture,
    GestureDetector,
    GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withTiming,
} from 'react-native-reanimated';

const SCREEN_WIDTH = Dimensions.get('window').width;
const PANEL_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 340);
const ANIMATION_DURATION = 400;

type SidebarProps = {
  visible: boolean;
  onClose: () => void;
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
        <Text style={[styles.menuText, { color: colors.text }]}>
          {title}
        </Text>
      </Animated.View>
    </Pressable>
  );
}


type FolderTreeItemProps = {
  folder: FolderNode;
  depth: number;
  onMenu: (folder: Folder) => void;
  onOpenNote: (note: Note) => void;
};



function FolderTreeItem({
  folder,
  depth,
  onMenu,
  onOpenNote,
}: FolderTreeItemProps) {
  const colors = Colors.light;
  const [expanded, setExpanded] = useState(false);

  const notes = getNotesByFolder(folder.id);
  const hasContents = folder.children.length > 0 || notes.length > 0;

  return (
    <>
      <View
        style={[
          styles.folderRow,
          { paddingLeft: depth * 18 },
        ]}
      >
        <View style={styles.folderMain}>
          <View style={styles.folderNameButton}>
            <Ionicons
              name="folder-outline"
              size={19}
              color={colors.primary}
            />

            <Text
              style={[styles.menuText, { color: colors.text, flex: 1 }]}
              numberOfLines={1}
            >
              {folder.name}
            </Text>
          </View>

          {hasContents && (
            <Pressable
              onPress={() => setExpanded(!expanded)}
              hitSlop={10}
              style={styles.expandButton}
            >
              <Ionicons
                name={expanded ? 'chevron-down' : 'chevron-forward'}
                size={16}
                color={colors.textSecondary}
              />
            </Pressable>
          )}
        </View>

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
              onMenu={onMenu}
              onOpenNote={onOpenNote}
            />
          ))}

          {notes.map((note) => (
            <Pressable
              key={note.id}
              style={[
                styles.noteTreeRow,
                { paddingLeft: (depth + 1) * 18 + 10 },
              ]}
              onPress={() => onOpenNote(note)}
            >
              <Ionicons
                name="document-text-outline"
                size={17}
                color={colors.textSecondary}
              />

              <Text
                style={[styles.noteTreeText, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {note.title || 'Без названия'}
              </Text>
            </Pressable>
          ))}
        </>
      )}
    </>
  );
}




export default function Sidebar({ visible, onClose }: SidebarProps) {
  const colors = Colors.light;
  const router = useRouter();

  const openNoteFromSidebar = (note: Note) => {
  closeSidebar();

  router.push({
    pathname: '/note-editor',
    params: { id: String(note.id) },
  });
};

  const navigating = useRef(false);

  const [modalVisible, setModalVisible] = useState(visible);
  const [closing, setClosing] = useState(false);

  const [folders, setFolders] = useState<FolderNode[]>([]);
const [parentFolderId, setParentFolderId] = useState<number | null>(null);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<number | null>(null);
  const [menuFolder, setMenuFolder] = useState<Folder | null>(null);

  const translateX = useSharedValue(-PANEL_WIDTH);
  const backdropOpacity = useSharedValue(0);

  const refreshFolders = () => {
  setFolders(getFolderTree());
};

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

 const openFolderMenu = (folder: Folder) => {
  setMenuFolder(folder);
};

const closeFolderMenu = () => {
  setMenuFolder(null);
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

const runMenuAction = (action: (folder: Folder) => void) => {
  if (!menuFolder) return;

  closeFolderMenu();
  action(menuFolder);
};

  const finishClosing = () => {
    setModalVisible(false);
    setClosing(false);
    onClose();
  };

  const closeSidebar = () => {
    if (closing) return;

    setClosing(true);

    translateX.value = withTiming(
      -PANEL_WIDTH,
      { duration: ANIMATION_DURATION }
    );

    backdropOpacity.value = withTiming(
      0,
      { duration: ANIMATION_DURATION },
      (finished) => {
        if (finished) {
          runOnJS(finishClosing)();
        }
      }
    );
  };

  useEffect(() => {
    if (visible) {
      setModalVisible(true);
      setClosing(false);
      navigating.current = false;

setFolders(getFolderTree());

      translateX.value = -PANEL_WIDTH;
      backdropOpacity.value = 0;

      translateX.value = withTiming(0, {
        duration: ANIMATION_DURATION,
      });

      backdropOpacity.value = withTiming(1, {
        duration: ANIMATION_DURATION,
      });
    }
  }, [visible]);

  useEffect(() => {
    if (!modalVisible) return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (createModalVisible) {
          resetFolderForm();
        } else {
          closeSidebar();
        }

        return true;
      }
    );

    return () => subscription.remove();
  }, [modalVisible, closing, createModalVisible]);

  const animatedPanelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const animatedBackdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const closeGesture = Gesture.Pan()
    .activeOffsetX(-15)
    .failOffsetY([-15, 15])
    .onEnd((event) => {
      if (event.translationX < -60) {
        runOnJS(closeSidebar)();
      }
    });

  const navigate = (path: string) => {
    if (navigating.current) return;

    navigating.current = true;

    closeSidebar();
    router.push(path as any);
  };

  const menuItems = [
    { title: 'Главная', icon: 'home-outline', path: '/(tabs)' },
    {
      title: 'Заметки',
      icon: 'document-text-outline',
      path: '/(tabs)/notes',
    },
    {
      title: 'Задачи',
      icon: 'checkbox-outline',
      path: '/(tabs)/tasks',
    },
  ] as const;

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={closeSidebar}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={styles.overlay}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.backdrop,
              animatedBackdropStyle,
            ]}
          />

          <Pressable
            style={styles.backdropButton}
            onPress={closeSidebar}
          />

          <GestureDetector gesture={closeGesture}>
            <Animated.View
              style={[
                styles.panel,
                {
                  backgroundColor: colors.surface,
                  width: PANEL_WIDTH,
                },
                animatedPanelStyle,
              ]}
            >
              <View style={styles.header}>
                <Text style={[styles.logo, { color: colors.primary }]}>
                  MALACHITE
                </Text>
              </View>

              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.textSecondary },
                ]}
              >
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

              <View
                style={[
                  styles.divider,
                  { backgroundColor: colors.border },
                ]}
              />

              <View style={styles.folderHeader}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  ПАПКИ
                </Text>

                <Pressable
                  onPress={() => {
                    setEditingFolderId(null);
                    setNewFolderName('');
                    setCreateModalVisible(true);
                  }}
                >
                  <Ionicons
                    name="add"
                    size={24}
                    color={colors.primary}
                  />
                </Pressable>
              </View>

              {folders.length === 0 ? (
  <Text
    style={[
      styles.emptyText,
      { color: colors.textSecondary },
    ]}
  >
    Пока нет папок
  </Text>
) : (
  folders.map((folder) => (
    <FolderTreeItem
      key={folder.id}
      folder={folder}
      depth={0}
      onOpenNote={openNoteFromSidebar}
      onMenu={openFolderMenu}
    />
  ))
)}
            </Animated.View>
          </GestureDetector>
        </View>
      </GestureHandlerRootView>

      <Modal
        visible={createModalVisible}
        transparent
        animationType="fade"
        onRequestClose={resetFolderForm}
      >
        <View style={styles.createOverlay}>
          <View
            style={[
              styles.createModal,
              { backgroundColor: colors.surface },
            ]}
          >
            <Text style={[styles.createTitle, { color: colors.text }]}>
              {editingFolderId !== null
                ? 'Переименовать папку'
                : 'Новая папка'}
            </Text>

            <TextInput
              style={[
                styles.folderInput,
                {
                  color: colors.text,
                  borderColor: colors.border,
                },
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
                <Text style={{ color: colors.textSecondary }}>
                  Отмена
                </Text>
              </Pressable>

              <Pressable onPress={handleSaveFolder}>
                <Text
                  style={{
                    color: colors.primary,
                    fontWeight: '700',
                  }}
                >
                  {editingFolderId !== null ? 'Сохранить' : 'Создать'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  backdropButton: {
    ...StyleSheet.absoluteFill,
  },
  panel: {
    height: '100%',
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
  divider: {
    height: 1,
    marginVertical: 24,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 4,
  },
  menuHighlight: {
    ...StyleSheet.absoluteFill,
    left: -10,
    right: -10,
    borderRadius: 10,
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
  folderMain: {
  flex: 1,
  minWidth: 0,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
},
actionItem: {
  paddingVertical: 13,
},
folderNameButton: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 9,
},

expandButton: {
  paddingHorizontal: 8,
  paddingVertical: 6,
},
noteTreeRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 9,
  paddingVertical: 8,
},

noteTreeText: {
  fontSize: 14,
  flex: 1,
},
});
