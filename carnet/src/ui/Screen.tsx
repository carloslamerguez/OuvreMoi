import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/useTheme';

import { Txt } from './Txt';

/** Fond plein écran thémé. `scroll` pour le contenu long ; `footer` reste collé en bas (zone du pouce). */
export function Screen({
  children,
  scroll,
  footer,
  edges = ['top'],
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  edges?: Edge[];
}) {
  const t = useTheme();
  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: t.bg }]}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.pad]}>{children}</View>
      )}
      {footer ? <View style={[styles.footer, { borderColor: t.border, backgroundColor: t.bg }]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: t.surface, borderColor: t.border, borderWidth: t.borderWidth }]}>
      {title ? <SectionTitle>{title}</SectionTitle> : null}
      {children}
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Txt v="small" dim style={{ textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
      {children}
    </Txt>
  );
}

export const Row = ({ children, gap = 8, wrap }: { children: ReactNode; gap?: number; wrap?: boolean }) => (
  <View style={{ flexDirection: 'row', gap, flexWrap: wrap ? 'wrap' : 'nowrap', alignItems: 'center' }}>{children}</View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, gap: 12 },
  footer: { padding: 12, paddingBottom: 16, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  section: { borderRadius: 16, padding: 14, gap: 10 },
});
