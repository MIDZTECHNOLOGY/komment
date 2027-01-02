import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View, StyleSheet, Switch } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import tokens from './tokens';
import { playVoiceNote, pauseVoiceNote, releaseVoiceNote } from './voicePlayback';

export const colors = dark => dark ? {
  dark: true, bg: tokens.dark, surface: tokens.darkSurface, text: tokens.darkInk, muted: '#B5ABC9',
  line: '#3B3151', soft: '#302448', primary: '#A58BFF', button: tokens.violet,
  danger: tokens.darkDanger, tint: '#302448', live: tokens.aqua,
} : {
  dark: false, bg: tokens.light, surface: '#FFFFFF', text: tokens.ink, muted: '#706780',
  line: '#E8E1F1', soft: tokens.lavender, primary: tokens.violet, button: tokens.violet,
  danger: tokens.danger, tint: tokens.lavender, live: tokens.aqua,
};

export function T({ c, size = 14, weight = 'regular', color, style, children, ...props }) {
  const fontFamily = { regular: 'Poppins_400Regular', medium: 'Poppins_600SemiBold', bold: 'Poppins_700Bold' }[weight];
  return <Text {...props} style={[{ color: color || c?.text, fontFamily, fontSize: size, lineHeight: Math.round(size * 1.4) }, style]}>{children}</Text>;
}

export function Brand({ c, compact = false }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
    <View style={{ width: compact ? 28 : 36, height: compact ? 28 : 36, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: 1, top: 3, width: '77%', height: '77%', borderRadius: 10, backgroundColor: tokens.violet }} />
      <View style={{ position: 'absolute', right: 0, bottom: 3, width: '43%', height: '43%', borderRadius: 12, backgroundColor: tokens.pink }} />
    </View>
    <T c={c} size={compact ? 20 : 27} weight="bold" style={{ letterSpacing: -1.1 }}>komment</T>
  </View>;
}

export function Card({ c, tint = false, style, children }) {
  return <View style={[{ backgroundColor: tint ? c.tint : c.surface, borderRadius: 22, padding: 16, gap: 8 }, style]}>{children}</View>;
}
export function Badge({ c, label, tone = 'violet' }) {
  const bg = tone === 'aqua' ? (c.dark ? '#164A48' : '#C9F6EF') : tone === 'pink' ? (c.dark ? '#50263F' : '#FFE0EE') : c.soft;
  const fg = tone === 'aqua' ? (c.dark ? tokens.aqua : '#08786E') : tone === 'pink' ? (c.dark ? tokens.pink : '#A52B65') : c.primary;
  return <View style={{ alignSelf: 'flex-start', backgroundColor: bg, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 }}>
    <T c={c} size={12} weight="medium" color={fg}>{label}</T></View>;
}
export function Avatar({ c, number = 1, size = 38 }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: tokens.avatars[(Math.max(1, number) - 1) % tokens.avatars.length] }}>
    <T c={c} size={size * .38} weight="bold" color={number % 8 === 3 ? '#173B42' : '#FFFFFF'}>{number}</T>
  </View>;
}
export function Field({ c, label, style, ...props }) {
  return <View style={{ gap: 6 }}>
    {!!label && <T c={c} size={14} weight="medium">{label}</T>}
    <TextInput placeholderTextColor={c.muted} selectionColor={c.primary} {...props} style={[{
      color: c.text, backgroundColor: c.surface, borderRadius: 20, paddingHorizontal: 18,
      paddingVertical: 12, fontFamily: 'Poppins_400Regular', fontSize: 15, minHeight: 48,
    }, style]} />
  </View>;
}
export function SettingRow({ c, label, value, onPress, last = false, icon = 'ellipse' }) {
  return <Pressable onPress={onPress} disabled={!onPress} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
    <View style={{ width: 25, height: 25, borderRadius: 8, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={c.primary} size={13} /></View>
    <T c={c} size={14} weight="medium" style={{ flex: 1 }}>{label}</T>
    {!!value && <T c={c} size={12} color={c.muted}>{value}</T>}
    {!!onPress && <Icon name="chevron-forward" size={17} color={c.muted} />}
  </Pressable>;
}
export function Toggle({ c, label, value, onChange }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 48 }}>
    <T c={c} size={14} weight="medium" style={{ flex: 1 }}>{label}</T>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: tokens.violet, false: c.line }} thumbColor="#fff" />
  </View>;
}

export function Icon({ name, size = 22, color = '#6842DB' }) {
  return <Ionicons name={name} size={size} color={color} />;
}

function formatPlaybackTime(value) {
  const seconds = Math.floor(Math.max(0, Number(value) || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function Action({ label, onPress, c, secondary = false, disabled = false, icon }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={[s.action, { backgroundColor: secondary ? c.soft : c.button, opacity: disabled ? .5 : 1 }]}>
    {icon && <Icon name={icon} size={19} color={secondary ? c.text : '#fff'} />}
    <T c={c} color={secondary ? c.text : '#fff'} weight="medium" size={15}>{label}</T>
  </Pressable>;
}

export function Chip({ label, active, onPress, c }) {
  return <Pressable onPress={onPress} accessibilityRole="button" style={[s.chip, {
    backgroundColor: active ? c.button : c.surface, borderColor: active ? c.button : c.line,
  }]}><T c={c} color={active ? '#fff' : c.text} weight="medium" size={13}>{label}</T></Pressable>;
}

export function Pin({ selected }) {
  return <View style={{ alignItems: 'center' }}>
    <LinearGradient colors={['#6842DB', '#FF70B8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[s.pin, selected && { transform: [{ scale: 1.15 }] }]}>
      <Icon name="chatbubble-ellipses" color="#fff" size={23} />
    </LinearGradient>
    <View style={s.tip} />
  </View>;
}

function Player({ uri, c, autoplay = false, volume = 1, onLongPress, sent = false, style }) {
  const player = useAudioPlayer({ uri }, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const playing = status.playing;
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState('');
  const activePlayer = useRef(null);
  const pending = useRef(false);
  useEffect(() => {
    activePlayer.current = player;
    return () => {
      // useAudioPlayer owns disposal. Cleanup must not call the released player.
      releaseVoiceNote(player);
      if (activePlayer.current === player) activePlayer.current = null;
    };
  }, [player]);
  useEffect(() => { player.volume = volume; }, [player, volume]);
  useEffect(() => {
    try {
      if (autoplay) {
        void playVoiceNote(player, status, () => activePlayer.current === player).catch(() => {
          if (activePlayer.current === player) setError('Could not play this voice note.');
        });
      } else {
        pauseVoiceNote(player);
      }
    } catch {
      setError('Could not play this voice note.');
    }
  }, [player, autoplay]);
  const duration = Math.max(0, Number(status.duration) || 0);
  const currentTime = Math.max(0, Number(status.currentTime) || 0);
  const progress = duration ? Math.min(1, currentTime / duration) : 0;
  const shownTime = currentTime > 0 || playing ? currentTime : duration;
  const toggle = async () => {
    if (pending.current || activePlayer.current !== player) return;
    pending.current = true;
    setError('');
    try {
      if (playing) pauseVoiceNote(player);
      else await playVoiceNote(player, status, () => activePlayer.current === player);
    } catch {
      if (activePlayer.current === player) setError('Could not play this voice note.');
    } finally {
      pending.current = false;
    }
  };
  const voiceColor = sent ? '#FFFFFF' : c.primary;
  return <View style={[s.audio, { backgroundColor: sent ? c.button : c.soft, width: '100%' }, style]}>
    <Pressable onPress={toggle} onLongPress={onLongPress} delayLongPress={450}
      onKeyDown={event => {
        if (Platform.OS !== 'web' || event.repeat || ![' ', 'Spacebar'].includes(event.key) && event.code !== 'Space') return;
        event.preventDefault();
        void toggle();
      }}
      accessibilityRole="button" accessibilityLabel={playing ? 'Pause voice note' : 'Play voice note'}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Icon name={playing ? 'pause-circle' : 'play-circle'} color={voiceColor} size={30} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ height: 30, justifyContent: 'center' }}>
          <View style={[s.wave, { position: 'relative', justifyContent: 'space-between', gap: 0, overflow: 'visible' }]}>{[8, 15, 23, 12, 19, 26, 13, 20, 9, 16, 23, 11, 18, 8,
            17, 10, 24, 14, 20, 9, 16, 25, 12, 19].map((h, i, bars) =>
            <View key={i} style={{ height: h, width: 3, borderRadius: 3,
              backgroundColor: (i + 0.5) / bars.length <= progress ? voiceColor : sent ? '#BCA6FF' : c.line }} />)}
            <View pointerEvents="none" style={{ position: 'absolute', left: `${progress * 100}%`, top: 11,
              width: 8, height: 8, borderRadius: 4, marginLeft: -4, backgroundColor: '#2580F7' }} />
          </View>
        </View>
        <T c={c} size={10} color={sent ? '#FFFFFF' : c.muted}>{formatPlaybackTime(shownTime)}</T>
      </View>
    </Pressable>
    {autoplay && <Pressable accessibilityLabel={muted ? 'Unmute' : 'Mute'} onLongPress={onLongPress} delayLongPress={450}
      onPress={() => { player.muted = !muted; setMuted(!muted); }}>
      <Icon name={muted ? 'volume-mute' : 'volume-medium'} color={voiceColor} size={20} />
    </Pressable>}
    {!!error && <Text style={{ color: c.danger, fontSize: 11, flexShrink: 1 }}>{error}</Text>}
  </View>;
}

export function VoiceNote(props) { return props.uri ? <Player key={props.uri} {...props} /> : null; }

export const Recorder = React.forwardRef(function Recorder({ c, onSend, onStateChange, canStart }, ref) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: 'document', isMeteringEnabled: true });
  const state = useAudioRecorderState(recorder);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pendingUri, setPendingUri] = useState(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const pending = useRef(null);
  const session = useRef(false);
  const pausedState = useRef(false);
  const busyState = useRef(false);
  useEffect(() => {
    onStateChange?.({ active: sessionActive, paused, durationMillis: state.durationMillis || 0, metering: state.metering ?? -60 });
  }, [onStateChange, sessionActive, paused, state.durationMillis, state.metering]);
  const finishAndSend = async () => {
    if (busyState.current) return false;
    if (!pending.current && !session.current) return null;
    busyState.current = true;
    setBusy(true);
    setError('');
    try {
      let uri = pending.current;
      if (!uri) {
        await recorder.stop();
        uri = recorder.uri;
        session.current = false;
        pausedState.current = false;
        setSessionActive(false);
        setPaused(false);
        if (uri) { pending.current = uri; setPendingUri(uri); }
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      }
      if (!uri) throw new Error('No recording was saved. Try recording again.');
      pending.current = uri;
      setPendingUri(uri);
      const sent = await onSend(uri);
      if (sent) {
        pending.current = null;
        setPendingUri(null);
        setError('');
      } else setError('Voice note not sent. Tap send to retry or discard it.');
      return !!sent;
    } catch (sendError) {
      setError(sendError.message || 'Could not send this voice note.');
      return false;
    } finally {
      busyState.current = false;
      setBusy(false);
    }
  };
  const toggle = async () => {
    if (busyState.current || pending.current) return;
    busyState.current = true;
    setBusy(true);
    setError('');
    try {
      if (session.current && !pausedState.current) {
        recorder.pause();
        pausedState.current = true;
        setPaused(true);
      } else if (session.current) {
        recorder.record();
        pausedState.current = false;
        setPaused(false);
      } else {
        if (canStart && !(await canStart())) return;
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) { setError('Microphone permission is needed for voice notes.'); return; }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        recorder.record();
        session.current = true;
        pausedState.current = false;
        setSessionActive(true);
        setPaused(false);
      }
    } catch { setError('Could not record audio. Check microphone access.'); }
    finally { busyState.current = false; setBusy(false); }
  };
  useImperativeHandle(ref, () => ({ sendIfReady: finishAndSend, toggleRecording: toggle }), [finishAndSend, toggle]);
  return <View>
    <Pressable onPress={toggle} disabled={busy || !!pendingUri}
      onKeyDown={event => {
        if (Platform.OS !== 'web' || event.repeat || ![' ', 'Spacebar'].includes(event.key) && event.code !== 'Space') return;
        event.preventDefault();
        event.stopPropagation();
        void toggle();
      }}
      accessibilityRole="button" accessibilityLabel={pendingUri ? 'Voice note ready to retry with send' : sessionActive ? paused ? 'Resume recording' : 'Pause recording' : 'Record voice note'}
      style={[s.mic, { backgroundColor: sessionActive && !paused ? '#D64568' : c.soft }]}>
      <Icon name={pendingUri ? 'cloud-upload-outline' : sessionActive ? paused ? 'play' : 'pause' : 'mic'}
        color={sessionActive && !paused ? '#fff' : c.primary} />
    </Pressable>
    {sessionActive && <Text style={{ color: c.muted, fontSize: 10, textAlign: 'center' }}>{paused ? 'Paused' : Math.floor((state.durationMillis || 0) / 1000) + 's'}</Text>}
    {pendingUri && !busy && <Pressable onPress={() => { pending.current = null; setPendingUri(null); setError(''); }}><Text style={{ color: c.danger, fontSize: 11 }}>Discard</Text></Pressable>}
    {!!error && <Text style={{ color: '#D64568', fontSize: 12 }}>{error}</Text>}
  </View>;
});

export function MessageImage({ uri, style, accessibilityLabel = 'Attached image' }) {
  if (!uri) return null;
  return <Image source={{ uri }} accessibilityLabel={accessibilityLabel} contentFit="cover" cachePolicy="memory-disk" transition={100}
    style={[{ width: 210, height: 170, borderRadius: 16, backgroundColor: '#D9D1E8' }, style]} />;
}

const s = StyleSheet.create({
  action: { minHeight: 50, borderRadius: 28, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 22, paddingHorizontal: 13, paddingVertical: 9 },
  pin: { width: 41, height: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', elevation: 4 },
  tip: { width: 9, height: 9, backgroundColor: '#A44BDD', transform: [{ rotate: '45deg' }], marginTop: -5, borderBottomWidth: 1, borderRightWidth: 1, borderColor: '#fff' },
  audio: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 16, padding: 8 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 3, flex: 1, overflow: 'hidden' },
  mic: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
