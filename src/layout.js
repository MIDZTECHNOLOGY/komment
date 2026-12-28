import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Brand, Icon, T } from './ui';

export function Page({ c, title, back, brand = false, children, subtitle, actions, header }) {
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior="padding">
    {header || <View style={{ minHeight: 68, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {back && <Pressable accessibilityLabel="Go back" onPress={back} style={{ paddingVertical: 8, paddingRight: 5 }}>
        <Icon name="chevron-back" color={c.text} size={27} /></Pressable>}
      {brand ? <View style={{ flex: 1, alignItems: 'center', paddingRight: back ? 27 : 0 }}><Brand c={c} compact /></View> :
        <View style={{ flex: 1, minWidth: 0 }}><T c={c} size={21} weight="bold">{title}</T>
          {!!subtitle && <T c={c} size={12} color={c.muted}>{subtitle}</T>}</View>}
      {actions}
    </View>}
    {children}
  </KeyboardAvoidingView>;
}

export function Content({ children, paddingBottom = 32 }) {
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom, gap: 12 }}>
    {children}
  </ScrollView>;
}
export function Section({ c, children }) {
  return <T c={c} size={14} weight="medium" style={{ marginTop: 4 }}>{children}</T>;
}
export function Note({ c, children }) {
  return <T c={c} size={13} color={c.muted}>{children}</T>;
}
export function Wrap({ children }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}
export function Sheet({ c, children }) {
  return <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'flex-end', backgroundColor: '#100C2080' }}>
    <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, gap: 12 }}>
      <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 5, backgroundColor: c.muted, marginBottom: 4 }} />
      {children}
    </View>
  </View>;
}
