
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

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

        <Pressable onPress={handleSave}>
          <Text style={[styles.saveText, { color: colors.primary }]}>
            Сохранить
          </Text>
        </Pressable>
      </View>

      <TextInput
        style={[styles.titleInput, { color: colors.text }]}
        placeholder="Название заметки"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
        maxLength={120}
      />

      <View
        style={[styles.divider, { backgroundColor: colors.border }]}
      />

      <TextInput
        style={[styles.contentInput, { color: colors.text }]}
        placeholder="Начни записывать свои мысли..."
        placeholderTextColor={colors.textSecondary}
        value={content}
        onChangeText={setContent}
        multiline
        textAlignVertical="top"
      />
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
  saveText: {
    fontSize: 15,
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
});
