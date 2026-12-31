import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { T } from './ui';

let currentDialog = null;
const queue = [];
const listeners = new Set();

function publish(dialog) {
  currentDialog = dialog;
  listeners.forEach(listener => listener(currentDialog));
}

export function showAppAlert(title, message, buttons = []) {
  const dialog = {
    id: `${Date.now()}-${Math.random()}`,
    title: String(title || ''),
    message: String(message || ''),
    buttons: buttons.length ? buttons : [{ text: 'OK' }],
  };
  if (currentDialog) queue.push(dialog);
  else publish(dialog);
}

export function dismissAppAlert() {
  publish(queue.shift() || null);
}

export function AppDialog({ c }) {
  const [dialog, setDialog] = useState(currentDialog);
  useEffect(() => {
    listeners.add(setDialog);
    setDialog(currentDialog);
    return () => listeners.delete(setDialog);
  }, []);

  if (!dialog) return null;
  const buttons = dialog.buttons;
  const row = buttons.length === 2;
  return <Modal visible transparent animationType="fade" statusBarTranslucent
    onRequestClose={dismissAppAlert}>
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24,
      backgroundColor: 'rgba(8, 6, 17, 0.62)' }}>
      <Pressable accessibilityLabel="Dismiss alert" style={StyleSheet.absoluteFill} onPress={dismissAppAlert} />
      <View accessibilityRole="alert" accessibilityViewIsModal
        style={{ width: '100%', maxWidth: 420, borderRadius: 24, padding: 22, gap: 12,
          backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, elevation: 20 }}>
        {!!dialog.title && <T c={c} size={18} weight="bold">{dialog.title}</T>}
        {!!dialog.message && <T c={c} size={14} color={c.muted}>{dialog.message}</T>}
        <View style={{ flexDirection: row ? 'row' : 'column', gap: 9, marginTop: 4 }}>
          {buttons.map((button, index) => {
            const cancel = button.style === 'cancel';
            const destructive = button.style === 'destructive';
            return <Pressable key={`${button.text || 'action'}-${index}`} accessibilityRole="button"
              onPress={() => { dismissAppAlert(); button.onPress?.(); }}
              style={{ flex: row ? 1 : undefined, minHeight: 46, paddingHorizontal: 13, paddingVertical: 11,
                borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                backgroundColor: cancel ? c.soft : destructive ? c.danger : c.button }}>
              <T c={c} size={14} weight="medium" color={cancel ? c.text : '#FFFFFF'} style={{ textAlign: 'center' }}>
                {button.text || 'OK'}
              </T>
            </Pressable>;
          })}
        </View>
      </View>
    </View>
  </Modal>;
}
