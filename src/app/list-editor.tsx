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
    createList,
    getListById,
    updateList,
} from '@/database/lists';
import { Colors } from '@/theme/colors';

export default function ListEditorScreen() {
  const colors = Colors.light;
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id?: string }>();

  const isEditing = Boolean(id);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!id) return;

    const list = getListById(Number(id));

    if (list) {
      setTitle(list.title);
      setContent(list.content);
    }
  }, [id]);

  const handleSave = () => {
    try {
      if (isEditing) {
        updateList(Number(id), title, content);
      } else {
        createList(title, content);
      }

      router.back();
    } catch {
      Alert.alert('Ошибка', 'Не удалось сохранить чек-лист');
    }
  };

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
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
          {isEditing ? 'Редактирование' : 'Новый чек-лист'}
        </Text>

        <Pressable onPress={handleSave}>
          <Text style={[styles.saveText, { color: colors.primary }]}>
            Сохранить
          </Text>
        </Pressable>
      </View>

      <TextInput
        style={[styles.titleInput, { color: colors.text }]}
        placeholder="Название чек-листа"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
        maxLength={120}
      />

      <View
        style={[
          styles.divider,
          { backgroundColor: colors.border },
        ]}
      />

      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Каждая задача начинается с чекбокса:
        {'\n'}- [ ] Незавершённая задача
        {'\n'}- [x] Выполненная задача
      </Text>

      <TextInput
        style={[styles.contentInput, { color: colors.text }]}
        placeholder={'- [ ] Первая задача\n- [ ] Вторая задача'}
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
    fontSize: 16,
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
  hint: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 10,
  },
  contentInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 25,
    paddingTop: 10,
  },
});