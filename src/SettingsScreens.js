import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Action, Badge, Brand, Card, Chip, Field, Icon, SettingRow, T, Toggle } from './ui';
import { Content, Note, Page, Section, Sheet, Wrap } from './layout';
import { PEOPLE } from './model';

function Illustration({ c, kind = 'map' }) {
  return <View style={{ height: 155, borderRadius: 24, overflow: 'hidden', backgroundColor: kind === 'map' ? '#DFEDDA' : c.tint }}>
    {kind === 'map' ? <>
      <View style={{ position: 'absolute', left: '5%', top: '10%', width: '36%', height: '42%', borderRadius: 16, backgroundColor: '#C4E3C7' }} />
      <View style={{ position: 'absolute', right: '7%', bottom: '9%', width: '33%', height: '38%', borderRadius: 16, backgroundColor: '#C4E3C7' }} />
      <View style={{ position: 'absolute', top: '58%', left: '-3%', width: '110%', height: 10, backgroundColor: '#FAFAF4', transform: [{ rotate: '-6deg' }] }} />
      <View style={{ position: 'absolute', top: '-10%', left: '47%', height: '125%', width: 9, backgroundColor: '#FAFAF4', transform: [{ rotate: '7deg' }] }} />
      {[[18, 22, '#6842DB'], [49, 34, '#6842DB'], [72, 18, '#FF70B8'], [66, 61, '#19D3C5']].map(([x, y, color], i) =>
        <View key={i} style={{ position: 'absolute', left: x + '%', top: y + '%', width: 33, height: 31, borderRadius: 12, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chatbubble-ellipses" color="#fff" size={18} /></View>)}
    </> : <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: 130, height: 82, borderRadius: 15, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#CEC3EC' }} />
        <View style={{ gap: 6 }}>{[60, 46, 55].map((w, i) => <View key={i} style={{ width: w, height: 6, borderRadius: 4, backgroundColor: '#CEC3EC' }} />)}</View>
      </View>
      <View style={{ width: 47, height: 75, borderRadius: 16, backgroundColor: '#19D3C5', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="checkmark" color="#fff" size={34} /></View>
    </View>}
  </View>;
}

export function AuthFlow({ c, mode, back, onMode, onBegin, onComplete, onContinue, person }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [account, setAccount] = useState('a');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const codeInput = useRef(null);
  const copiedTimer = useRef(null);
  useEffect(() => { setError(''); }, [mode]);
  useEffect(() => () => { if (copiedTimer.current) clearTimeout(copiedTimer.current); }, []);
  const copyDemoCode = async () => {
    try {
      await Clipboard.setStringAsync('482190');
      setCopied(true);
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch { setError('Could not copy the code. Please enter it manually.'); }
  };
  const begin = () => {
    if (!identifier.trim() || password.length < 4) { setError('Enter a demo email or phone and a password of at least four characters.'); return; }
    onBegin(account, identifier.trim());
  };
  if (mode === 'signedIn') return <Page c={c} brand back={back}><Content>
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 35 }}>
      <Icon name="checkmark-circle" color="#19D3C5" size={72} />
      <T c={c} size={23} weight="bold">You're signed in</T>
      <Note c={c}>Welcome back. You'll appear as a numbered user in public conversations.</Note>
    </View>
    <Card c={c}><Note c={c}>Account</Note><T c={c} weight="medium">{person?.label || 'Demo account'}</T><Badge c={c} label="Email verified · demo" tone="aqua" /></Card>
    <Action c={c} label="Continue" onPress={onContinue} />
  </Content></Page>;
  if (mode === 'code') return <Page c={c} title="Enter your code" back={back}><Content>
    <Note c={c}>Enter the six-digit demo code for {identifier || 'your account'}. The code expires in 5 minutes.</Note>
    <Pressable accessibilityRole="button" accessibilityLabel="Enter the six digit verification code" onPress={() => codeInput.current?.focus()}
      style={{ flexDirection: 'row', gap: 7, marginVertical: 15 }}>
      {Array.from({ length: 6 }, (_, i) => <View key={i} style={{ flex: 1, height: 58, borderRadius: 12,
        backgroundColor: code.length === i ? c.button : c.soft, alignItems: 'center', justifyContent: 'center' }}>
        <T c={c} size={23} weight="bold" color={code.length === i ? '#fff' : c.text}>{code[i] || ' '}</T></View>)}
    </Pressable>
    <TextInput ref={codeInput} value={code} onChangeText={t => setCode(t.replace(/\D/g, '').slice(0, 6))}
      keyboardType="number-pad" inputMode="numeric" maxLength={6} returnKeyType="done" selectTextOnFocus
      accessibilityLabel="Six digit verification code" placeholder="Tap to enter your 6 digit code"
      placeholderTextColor={c.muted} selectionColor={c.primary}
      style={{ minHeight: 54, backgroundColor: c.surface, borderColor: c.line, borderWidth: 1,
        borderRadius: 20, paddingHorizontal: 16, color: c.text, fontFamily: 'Poppins_600SemiBold',
        fontSize: 17, textAlign: 'center' }} />
    <Pressable accessibilityRole="button" accessibilityLabel="Copy demo code 482190 to clipboard"
      onPress={copyDemoCode} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 7, padding: 10 }}>
      <Icon name={copied ? 'checkmark-circle' : 'copy-outline'} color={copied ? '#08786E' : c.primary} size={17} />
      <T c={c} size={13} color={copied ? '#08786E' : c.primary} weight="medium">
        {copied ? 'Copied to clipboard' : 'Copy demo code · 482190'}
      </T>
    </Pressable>
    <Action c={c} secondary label="Change email or phone number" onPress={() => onMode('signin')} />
    {!!error && <T c={c} color={c.danger}>{error}</T>}
    <Action c={c} label="Verify" onPress={() => { if (code === '482190') onComplete(); else setError('Enter the demo code 482190.'); }} />
    <Card c={c} tint><Note c={c}>This code only signs you in. Identity verification is a separate check for restricted conversations.</Note></Card>
  </Content></Page>;
  const signup = mode === 'signup';
  return <Page c={c} brand back={back}><Content>
    <Illustration c={c} />
    <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}>
      <T c={c} size={23} weight="bold">{signup ? 'Create your account' : 'Welcome to komment'}</T>
      <Note c={c}>Discover conversations. Join discussions. Stay anonymous.</Note>
    </View>
    <Field c={c} label="Email or phone number" value={identifier} onChangeText={setIdentifier} placeholder="you@example.com or +234 …" autoCapitalize="none" />
    <View style={{ gap: 6 }}><Field c={c} label="Password" value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="Demo password" />
      <Pressable onPress={() => setShow(!show)} style={{ alignSelf: 'flex-end' }}><T c={c} color={c.primary} size={12}>{show ? 'Hide' : 'Show'}</T></Pressable></View>
    <Section c={c}>Demo account</Section>
    <Wrap>{PEOPLE.map(p => <Chip c={c} key={p.id} label={p.label} active={account === p.id} onPress={() => setAccount(p.id)} />)}</Wrap>
    <Note c={c}>Use sample details. This prototype does not create a real account.</Note>
    {!!error && <T c={c} color={c.danger}>{error}</T>}
    <Action c={c} label={signup ? 'Create account' : 'Sign in'} onPress={begin} />
    <Pressable onPress={() => onMode(signup ? 'signin' : 'signup')}><T c={c} color={c.primary} weight="medium" style={{ textAlign: 'center' }}>
      {signup ? 'Already registered? Sign in' : 'New here? Create an account'}</T></Pressable>
    <Action c={c} secondary label="Continue as guest" onPress={onContinue} />
    <Note c={c}>Guests can join nearby PG conversations.</Note>
  </Content></Page>;
}

export function VerificationFlow({ c, mode, draft, back, onMode, onVerified, onReturn, onPromptCancel }) {
  const docs = [
    ['National ID card', 'Government-issued, front and back'],
    ['International passport', 'Photo page with your details'],
    ["Driver's licence", 'Current, not expired'],
    ["Voter's card", 'Current registration card'],
  ];
  const [doc, setDoc] = useState(0);
  const [captured, setCaptured] = useState(false);
  if (mode === 'verifyPrompt') return <Sheet c={c}>
    <T c={c} size={21} weight="bold">Verify your age to publish</T>
    <Note c={c}>Restricted conversations need a private ID check before they go live.</Note>
    {['Add a photo of your ID', 'Take a quick selfie to match it', 'Checked privately, never shown publicly'].map((t, i) =>
      <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T c={c} color={c.primary} weight="bold">{i + 1}</T><T c={c} weight="medium">{t}</T></View>)}
    <Action c={c} label="Verify with ID" onPress={() => onMode('verifyIntro')} />
    <Action c={c} secondary label="Not now" onPress={onPromptCancel} />
  </Sheet>;
  if (mode === 'verifyIntro') return <Page c={c} brand back={back}><Content>
    <Illustration c={c} kind="id" />
    <T c={c} size={23} weight="bold" style={{ textAlign: 'center', marginTop: 8 }}>Verify your identity</T>
    <Note c={c}>To publish this conversation, you need to verify your identity.</Note>
    <Card c={c}><Note c={c}>Conversation classification</Note><Wrap>
      <Badge c={c} label={draft?.rating === 'Adult' ? 'Adult 18+' : 'PG'} tone="pink" />
      <Badge c={c} label={draft?.audience && draft.audience !== 'Everyone' ? draft.audience + ' only' : 'Everyone'} tone="pink" />
    </Wrap></Card>
    <Note c={c}>Restricted conversations require a private eligibility check before they go live.</Note>
    <Card c={c} tint><T c={c} weight="medium">Your identity stays private</T>
      <Note c={c}>Documents and legal names never appear on the map or in chats.</Note></Card>
    <Action c={c} label="Verify identity" onPress={() => onMode('verifyDocs')} />
    <Action c={c} secondary label="Back to draft" onPress={back} />
  </Content></Page>;
  if (mode === 'verifyDocs') return <Page c={c} title="Choose an ID document" subtitle="Pick one valid document. We check it privately." back={back}>
    <Content>{docs.map(([label, detail], i) => <Pressable key={label} onPress={() => setDoc(i)}>
      <Card c={c} tint={doc === i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ backgroundColor: c.soft, borderRadius: 12, padding: 10 }}><Icon name="card-outline" color={c.primary} /></View>
        <View style={{ flex: 1 }}><T c={c} weight="medium">{label}</T><Note c={c}>{detail}</Note></View>
        {doc === i && <Icon name="checkmark-circle" color={c.primary} />}</Card>
    </Pressable>)}
    <Note c={c}>Demo only. No documents or selfies are collected.</Note>
    <Action c={c} label="Continue" onPress={() => { setCaptured(false); onMode('verifyCapture'); }} />
    </Content></Page>;
  if (mode === 'verifyCapture') return <Page c={c} title="Capture your ID" back={back}><Content>
    <View style={{ height: 300, borderRadius: 24, backgroundColor: '#151124', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Badge c={c} label="Live camera · simulation" />
      <View style={{ width: '78%', height: 125, borderWidth: 2, borderColor: '#19D3C5', borderRadius: 15, backgroundColor: '#302448', justifyContent: 'center', padding: 20, gap: 9 }}>
        {[70, 110, 85].map((w, i) => <View key={i} style={{ width: w, height: 6, borderRadius: 5, backgroundColor: '#52466D' }} />)}
      </View>
    </View>
    <T c={c} weight="medium">Place your document inside the frame.</T>
    <Note c={c}>This prototype simulates capture and a selfie check. No camera or ID is uploaded.</Note>
    {captured ? <>
      <Action c={c} label="Simulate successful verification" onPress={onVerified} />
      <Action c={c} secondary label="Simulate unsuccessful check" onPress={() => onMode('verifyFailed')} />
      <Action c={c} secondary label="Retake" onPress={() => setCaptured(false)} />
    </> : <Action c={c} label="Capture photo · demo" onPress={() => setCaptured(true)} />}
  </Content></Page>;
  const failed = mode === 'verifyFailed';
  return <Page c={c} brand back={back}><Content>
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
      <Icon name={failed ? 'close-circle' : 'checkmark-circle'} color={failed ? c.danger : '#19D3C5'} size={70} />
      <T c={c} size={23} weight="bold">{failed ? "We couldn't verify this document." : 'Identity verified'}</T>
      <Note c={c}>{failed ? 'Your draft is saved, and nothing has been published.' : 'Your draft is safe. Your details stay private.'}</Note>
    </View>
    <Card c={c}>{failed ? <>
      <T c={c} weight="medium">What might have happened</T>
      <Note c={c}>The photo was blurry or cut off. The document may be expired or covered by glare.</Note>
    </> : <>
      <SettingRow c={c} label="Verification" value="Complete" icon="checkmark" />
      <SettingRow c={c} label="Shown publicly" value="Numbered user" icon="person" last />
    </>}</Card>
    <Action c={c} label={failed ? 'Try again' : 'Return to conversation'} onPress={failed ? () => onMode('verifyDocs') : onReturn} />
    {failed && <Action c={c} secondary label="Back to draft" onPress={back} />}
  </Content></Page>;
}

export function Profile({ c, back, person, theme, settings, onDetail, onSignIn, onSignOut, onVerify, onAdvance }) {
  const appearance = { device: 'Follow device', light: 'Light', dark: 'Dark' }[theme];
  const group = (title, children) => <><Section c={c}>{title}</Section><Card c={c} style={{ paddingVertical: 4, gap: 0 }}>{children}</Card></>;
  return <Page c={c} title={person ? 'My profile' : 'Settings'} back={back}><Content paddingBottom={100}>
    <Card c={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 59, height: 59, borderRadius: 30, backgroundColor: '#6842DB', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="person" color="#fff" size={28} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <T c={c} size={17} weight="bold">{person ? 'Komment Member' : 'Browsing as a guest'}</T>
        <Note c={c}>{person ? 'Account · anonymous' : 'Join nearby PG conversations.'}</Note>
        {person && <Badge c={c} label={person.verified ? 'Identity verified' : 'Unverified'} tone={person.verified ? 'aqua' : 'violet'} />}
      </View>
    </Card>
    {person && <><T c={c} size={11} color={c.muted} weight="medium">PRIVATE ACCOUNT INFORMATION</T>
      <Note c={c}>Your identity stays private in conversations. You appear as a numbered user.</Note>
      {group('Account', <>
        <SettingRow c={c} label="Identity verification" value={person.verified ? 'Verified' : 'Unverified'} icon="checkmark-circle" onPress={onVerify} />
        <SettingRow c={c} label="Age eligibility" value={person.verified ? '18+' : 'Unverified'} icon="calendar" onPress={() => onDetail('Age eligibility')} />
        <SettingRow c={c} label="Account details" value="Private" icon="person" onPress={() => onDetail('Account details')} last />
      </>)}</>}
    {group('Preferences', <>
      <SettingRow c={c} label="Appearance" value={appearance} icon="contrast" onPress={() => onDetail('Appearance')} />
      <SettingRow c={c} label="Voice playback" value={settings.auto ? 'Auto-play on' : 'Auto-play off'} icon="volume-medium" onPress={() => onDetail('Voice playback')} />
      <SettingRow c={c} label="Notifications" value={settings.notifications ? 'On' : 'Off'} icon="notifications" onPress={() => onDetail('Notifications')} />
      <SettingRow c={c} label="Location permissions" value="While using" icon="location" onPress={() => onDetail('Location & privacy')} last />
    </>)}
    {person && group('Privacy & safety', <>
      <SettingRow c={c} label="Blocked users" icon="ban" onPress={() => onDetail('Blocked users')} />
      <SettingRow c={c} label="Report history" value="None" icon="flag" onPress={() => onDetail('Report history')} />
      <SettingRow c={c} label="Privacy information" icon="lock-closed" onPress={() => onDetail('Privacy information')} last />
    </>)}
    {person ? <Action c={c} secondary label="Sign out" onPress={onSignOut} /> : <Action c={c} label="Sign in or create account" onPress={onSignIn} />}
    <Card c={c} tint><T c={c} weight="medium">Prototype tools</T>
      <Action c={c} secondary label="Advance to voting window" onPress={() => onAdvance('day')} />
      <Action c={c} secondary label="Advance 10 minutes" onPress={() => onAdvance('vote')} />
      <Action c={c} secondary label="Reset demo location" onPress={() => onDetail('Reset location')} />
    </Card>
  </Content></Page>;
}

export function SettingsDetail({ c, detail, back, theme, setTheme, settings, setSettings, onReset }) {
  const update = patch => setSettings(old => ({ ...old, ...patch }));
  return <Page c={c} title={detail} back={back}><Content>
    {detail === 'Appearance' ? <>
      <Note c={c}>Choose how komment looks on the map and in chats.</Note>
      {[['light', 'Light', 'Bright map and chat'], ['dark', 'Dark', 'Night map and chat'], ['device', 'Follow device', 'Matches your phone setting']].map(([id, label, text]) =>
        <Pressable key={id} onPress={() => setTheme(id)}><Card c={c} tint={theme === id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 110 }}>
          <View style={{ width: 90, height: 80, borderRadius: 14, backgroundColor: id === 'dark' ? '#151124' : '#DFEDDA', padding: 10, gap: 8 }}>
            <View style={{ width: 58, height: 15, borderRadius: 8, backgroundColor: id === 'dark' ? '#302448' : '#fff' }} />
            <View style={{ width: 42, height: 15, borderRadius: 8, backgroundColor: '#6842DB' }} />
          </View>
          <View style={{ flex: 1 }}><T c={c} weight="medium">{label}</T><Note c={c}>{text}</Note></View>
          {theme === id && <Icon name="checkmark-circle" color={c.primary} />}</Card></Pressable>)}
      <Note c={c}>Your choice applies to the map, conversations and profile.</Note>
    </> : detail === 'Voice playback' ? <>
      <Note c={c}>Settings for voice notes in map previews.</Note>
      <Card c={c}><Section c={c}>Playback</Section>
        <Toggle c={c} label="Auto-play latest voice note" value={settings.auto} onChange={auto => update({ auto })} />
        <Toggle c={c} label="Mute voice previews" value={settings.muted} onChange={muted => update({ muted })} />
      </Card>
      <Card c={c}><T c={c} weight="medium">Playback volume</T>
        <Wrap>{[.25, .65, 1].map(v => <Chip key={v} c={c} label={Math.round(v * 100) + '%'} active={settings.volume === v} onPress={() => update({ volume: v })} />)}</Wrap>
        <Note c={c}>Only one preview plays at a time.</Note></Card>
    </> : detail === 'Location & privacy' ? <>
      <Card c={c}><T c={c} weight="medium">Location permission</T><Note c={c}>Manage location access in Android settings.</Note>
        <Action c={c} secondary label="Open device settings" onPress={() => Linking.openSettings()} /></Card>
      <Card c={c} tint><T c={c} weight="medium">Nearby discovery</T><Note c={c}>Shows conversations within 1 km using internet connectivity. The planned Bluetooth mode will use an approximate 10 m proximity.</Note></Card>
    </> : detail === 'Notifications' ? <Card c={c}><Toggle c={c} label="Demo notification preference" value={settings.notifications} onChange={notifications => update({ notifications })} />
      <Note c={c}>This local prototype does not send push notifications.</Note></Card> :
      detail === 'Reset location' ? <Card c={c}><Note c={c}>Return to the simulated UNILAG location.</Note><Action c={c} label="Reset demo location" onPress={onReset} /></Card> :
        <Card c={c}><T c={c} weight="medium">{detail}</T><Note c={c}>This prototype keeps account details private and stores no real identity documents or reports.</Note></Card>}
  </Content></Page>;
}
