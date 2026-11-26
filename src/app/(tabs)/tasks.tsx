import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    Alert,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { Colors } from '@/theme/colors';

import {
    getAllNotes,
    getNoteById,
    updateNote,
    type Note,
} from '@/database/notes';

import {
    getAllLists,
    getListById,
    updateList,
    type List,
} from '@/database/lists';

type TaskItem = {
  id: string;
  sourceType: 'note' | 'list';
  sourceId: number;
  lineIndex: number;
  title: string;
  sourceTitle: string;
  text: string;
  checked: boolean;
};

const TASK_PATTERN = /^\s*(?:[-*+]|\d+[.)])\s+\[([ xX])\]\s+(.+)$/;

function extractTasks(
  content: string,
  sourceType: 'note' | 'list',
  sourceId: number,
  sourceTitle: string
): TaskItem[] {
  return content.split(/\r?\n/).flatMap((line, lineIndex) => {
    const match = line.match(TASK_PATTERN);

    if (!match) return [];

    return [{
      id: `${sourceType}-${sourceId}-${lineIndex}`,
      sourceType,
      sourceId,
      lineIndex,
      title: sourceTitle,
      sourceTitle:
        sourceType === 'note' ? 'Из заметки' : 'Отдельный чек-лист',
      text: match[2].trim(),
      checked: match[1].toLowerCase() === 'x',
    }];
  });
}
export default function TasksScreen() {
  const colors = Colors.light;
  const router = useRouter();

  const [tasks, setTasks] = useState<TaskItem[]>([]);

  const loadTasks = useCallback(() => {
    const noteTasks = getAllNotes().flatMap((note: Note) =>
      extractTasks(note.content, 'note', note.id, note.title)
    );

    const listTasks = getAllLists().flatMap((list: List) =>
      extractTasks(list.content, 'list', list.id, list.title)
    );

    const allTasks = [...noteTasks, ...listTasks];

    allTasks.sort((a, b) => Number(a.checked) - Number(b.checked));

    setTasks(allTasks);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  const toggleTask = (task: TaskItem) => {
    try {
      if (task.sourceType === 'note') {
        const note = getNoteById(task.sourceId);
        if (!note) return;

        const lines = note.content.split('\n');
        const line = lines[task.lineIndex];

        if (!line || !TASK_PATTERN.test(line)) return;

        lines[task.lineIndex] = line.replace(
          TASK_PATTERN,
          (_match, before, checked, after) =>
            `${before}${checked.toLowerCase() === 'x' ? ' ' : 'x'}${after}`
        );

        updateNote(note.id, note.title, lines.join('\n'));
      } else {
        const list = getListById(task.sourceId);
        if (!list) return;

        const lines = list.content.split('\n');
        const line = lines[task.lineIndex];

        if (!line || !TASK_PATTERN.test(line)) return;

        lines[task.lineIndex] = line.replace(
          TASK_PATTERN,
          (_match, before, checked, after) =>
            `${before}${checked.toLowerCase() === 'x' ? ' ' : 'x'}${after}`
        );

        updateList(list.id, list.title, lines.join('\n'));
      }

      loadTasks();
    } catch {
      Alert.alert('Ошибка', 'Не удалось изменить задачу');
    }
  };

  const openTaskSource = (task: TaskItem) => {
    if (task.sourceType === 'note') {
      router.push({
        pathname: '/note-editor',
        params: { id: String(task.sourceId) },
      });
    } else {
      router.push({
        pathname: '/list-editor',
        params: { id: String(task.sourceId) },
      });
    }
  };

  const openNewChecklist = () => {
    router.push('/list-editor');
  };

  const completedCount = tasks.filter((task) => task.checked).length;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>
            Задачи
          </Text>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {completedCount} из {tasks.length} выполнено
          </Text>
        </View>

        <Pressable
          onPress={openNewChecklist}
          style={[
            styles.addButton,
            { backgroundColor: colors.primary },
          ]}
        >
          <Ionicons name="add" size={25} color="#FFFFFF" />
        </Pressable>
      </View>

      {tasks.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons
            name="checkbox-outline"
            size={48}
            color={colors.textSecondary}
          />

          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Пока нет задач
          </Text>

          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Добавь чекбоксы в заметку или создай отдельный чек-лист.
          </Text>

          <Pressable
            onPress={openNewChecklist}
            style={[
              styles.emptyButton,
              { backgroundColor: colors.primary },
            ]}
          >
            <Text style={styles.emptyButtonText}>
              Создать чек-лист
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.taskList}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View
              style={[
                styles.taskCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                onPress={() => toggleTask(item)}
                hitSlop={8}
                style={styles.checkboxButton}
              >
                <Ionicons
                  name={
                    item.checked
                      ? 'checkbox'
                      : 'square-outline'
                  }
                  size={23}
                  color={
                    item.checked
                      ? colors.primary
                      : colors.textSecondary
                  }
                />
              </Pressable>

              <Pressable
                style={styles.taskInfo}
                onPress={() => openTaskSource(item)}
              >
                <Text
                  style={[
                    styles.taskText,
                    { color: colors.text },
                    item.checked && styles.completedTask,
                  ]}
                >
                  {item.text}
                </Text>

                <Text
                  style={[
                    styles.sourceText,
                    { color: colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {item.sourceTitle}: {item.title}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => openTaskSource(item)}
                hitSlop={8}
                style={styles.openButton}
              >
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>
          )}
        />
      )}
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
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 27,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 5,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskList: {
    paddingBottom: 30,
    gap: 9,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    gap: 10,
  },
  checkboxButton: {
    padding: 3,
  },
  taskInfo: {
    flex: 1,
    gap: 5,
  },
  taskText: {
    fontSize: 15,
    lineHeight: 21,
  },
  completedTask: {
    textDecorationLine: 'line-through',
    opacity: 0.55,
  },
  sourceText: {
    fontSize: 12,
  },
  openButton: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  emptyButton: {
    marginTop: 20,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});