
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Markdown from 'react-native-markdown-display';

import {
  createNote,
  getNoteById,
  updateNote,
} from '@/database/notes';
import { Colors } from '@/theme/colors';

export default function NoteEditorScreen() {
  const colors = Colors.light;
  const router = useRouter();

  const { id, folderId } = useLocalSearchParams<{
    id?: string;
    folderId?: string;
  }>();

  const isEditing = Boolean(id);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPreview, setIsPreview] = useState(false);
  const toggleMarkdownTask = useCallback((taskText: string) => {
  setContent((currentContent) => {
    const lines = currentContent.split('\n');

    const index = lines.findIndex((line) =>
      /^\s*[-*+]\s+\[[ xX]\]\s+/.test(line) &&
      line.replace(/^\s*[-*+]\s+\[[ xX]\]\s+/, '') === taskText
    );

    if (index === -1) return currentContent;

    lines[index] = lines[index].replace(
      /\[([ xX])\]/,
      (_match, checked: string) =>
        checked.toLowerCase() === 'x' ? '[ ]' : '[x]'
    );

    return lines.join('\n');
  });
}, []);

  useEffect(() => {
    if (!id) return;

    const note = getNoteById(Number(id));

    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [id]);

  const handleSave = () => {
    try {
      if (isEditing) {
        updateNote(Number(id), title, content);
      } else {
        createNote(
          title,
          content,
          folderId ? Number(folderId) : null
        );
      }

      router.back();
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось сохранить заметку');
    }
  };

  const markdownStyles = {
    body: {
      color: colors.text,
      fontSize: 16,
      lineHeight: 25,
    },
    heading1: {
      color: colors.text,
      fontSize: 26,
      fontWeight: '700' as const,
      marginTop: 16,
      marginBottom: 10,
    },
    heading2: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '700' as const,
      marginTop: 14,
      marginBottom: 8,
    },
    heading3: {
      color: colors.text,
      fontSize: 19,
      fontWeight: '600' as const,
      marginTop: 12,
      marginBottom: 6,
    },
    strong: {
      fontWeight: '700' as const,
    },
    em: {
      fontStyle: 'italic' as const,
    },
    link: {
      color: colors.primary,
    },
    bullet_list: {
      marginVertical: 6,
    },
    ordered_list: {
      marginVertical: 6,
    },
    blockquote: {
      borderLeftColor: colors.primary,
      borderLeftWidth: 3,
      paddingLeft: 12,
      opacity: 0.85,
    },
    code_inline: {
      color: colors.primary,
      backgroundColor: colors.border,
      borderRadius: 4,
    },
    code_block: {
      backgroundColor: colors.border,
      borderRadius: 8,
      padding: 12,
    },
    fence: {
      backgroundColor: colors.border,
      borderRadius: 8,
      padding: 12,
    },
    hr: {
      backgroundColor: colors.border,
      height: 1,
    },
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons
            name="arrow-back"
            size={25}
            color={colors.text}
          />
        </Pressable>

        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {isEditing ? 'Редактирование' : 'Новая заметка'}
        </Text>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => setIsPreview(!isPreview)}
            hitSlop={8}
          >
            <Text style={[styles.actionText, { color: colors.primary }]}>
              {isPreview ? 'Изменить' : 'Просмотр'}
            </Text>
          </Pressable>

          <Pressable onPress={handleSave} hitSlop={8}>
            <Text style={[styles.actionText, { color: colors.primary }]}>
              Сохранить
            </Text>
          </Pressable>
        </View>
      </View>

      <TextInput
        style={[styles.titleInput, { color: colors.text }]}
        placeholder="Название заметки"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
        maxLength={120}
        editable={!isPreview}
      />

      <View
        style={[styles.divider, { backgroundColor: colors.border }]}
      />

      {isPreview ? (
        <ScrollView
          style={styles.preview}
          contentContainerStyle={styles.previewContent}
        >
          {content.trim() ? (
            <Markdown
  style={markdownStyles}
  rules={{
    list_item: (node, children, parent, styles) => {
      const checkbox = node.children.find(
        (child) =>
          child.type === 'text' &&
          /^\s*\[[ xX]\]\s*/.test(child.content)
      );

      if (!checkbox) {
        return (
          <View key={node.key} style={styles.list_item}>
            {children}
          </View>
        );
      }

      const checked = /^\s*\[[xX]\]/.test(checkbox.content);

      return (
        <Pressable
          key={node.key}
          style={styles.list_item}
          onPress={() => {
            const taskText = node.children
              .filter((child) => child.type === 'text')
              .map((child) =>
                child.content.replace(/^\s*\[[ xX]\]\s*/, '')
              )
              .join('')
              .trim();

            toggleMarkdownTask(taskText);
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons
              name={checked ? 'checkbox' : 'square-outline'}
              size={20}
              color={colors.primary}
              style={{ marginRight: 8 }}
            />
            <View style={{ flex: 1 }}>{children}</View>
          </View>
        </Pressable>
      );
    },
  }}
>
  {content}
</Markdown>
          ) : (
            <Text style={{ color: colors.textSecondary }}>
              Здесь пока ничего нет
            </Text>
          )}
        </ScrollView>
      ) : (
        <TextInput
          style={[styles.contentInput, { color: colors.text }]}
          placeholder="Начни записывать свои мысли..."
          placeholderTextColor={colors.textSecondary}
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 55,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  titleInput: {
    fontSize: 25,
    fontWeight: '700',
    paddingVertical: 10,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  contentInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 25,
    paddingTop: 10,
  },
  preview: {
    flex: 1,
  },
  previewContent: {
    paddingTop: 10,
    paddingBottom: 30,
  },
});
