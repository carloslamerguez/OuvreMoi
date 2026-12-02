import { useEffect, useState } from 'react';
import { TextInput } from 'react-native';

import { useTheme } from '@/theme/useTheme';

/** Champ texte enregistré à la sortie du champ (clavier facultatif : uniquement pour les fiches). */
export function Field({
  value,
  onSave,
  placeholder,
  multiline,
}: {
  value: string | null;
  onSave: (v: string | null) => void;
  placeholder: string;
  multiline?: boolean;
}) {
  const t = useTheme();
  const [text, setText] = useState(value ?? '');
  useEffect(() => setText(value ?? ''), [value]);
  return (
    <TextInput
      value={text}
      onChangeText={setText}
      onEndEditing={() => {
        const v = text.trim() || null;
        if (v !== (value ?? null)) onSave(v);
      }}
      onBlur={() => {
        const v = text.trim() || null;
        if (v !== (value ?? null)) onSave(v);
      }}
      placeholder={placeholder}
      placeholderTextColor={t.textDim}
      multiline={multiline}
      style={{
        minHeight: multiline ? 96 : 56,
        borderWidth: 1,
        borderColor: t.border,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: multiline ? 12 : 0,
        color: t.text,
        backgroundColor: t.surfaceAlt,
        fontSize: 17 * t.fontScale,
        textAlignVertical: multiline ? 'top' : 'center',
      }}
    />
  );
}
