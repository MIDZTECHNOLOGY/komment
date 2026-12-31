import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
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

export function WelcomeScreen({ c, onGuest, onSignIn, onSignUp }) {
  return <Page c={c} brand><Content paddingBottom={30}>
    <View style={{ width: '100%', maxWidth: 620, alignSelf: 'center', justifyContent: 'center', flex: 1, gap: 14, paddingVertical: 24 }}>
      <Card c={c} tint style={{ alignItems: 'center', padding: 24, gap: 15 }}>
        <Illustration c={c} />
        <T c={c} size={25} weight="bold" style={{ textAlign: 'center' }}>Welcome to komment</T>
        <Note c={c}>Discover nearby conversations, join discussions, and stay anonymous in public chats.</Note>
      </Card>
      <Action c={c} label="Continue as guest" onPress={onGuest} />
      <Action c={c} secondary label="Sign in" onPress={onSignIn} />
      <Pressable accessibilityRole="button" onPress={onSignUp} style={{ alignSelf: 'center', padding: 8 }}>
        <T c={c} color={c.primary} weight="medium">Create an account</T>
      </Pressable>
      <T c={c} size={12} color={c.muted} style={{ textAlign: 'center' }}>Guests can browse and join nearby PG conversations.</T>
    </View>
  </Content></Page>;
}

export function LoadingScreen({ c }) {
  return <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 }}>
    <View style={{ minWidth: 220, minHeight: 120, paddingHorizontal: 24, paddingVertical: 20, borderRadius: 24, backgroundColor: c.surface,
      borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', gap: 13 }}>
      <Brand c={c} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
        <ActivityIndicator size="small" color={c.primary} />
        <T c={c} size={12} color={c.muted}>Loading your space</T>
      </View>
    </View>
  </View>;
}

function AuthModalFrame({ c, back, title, brand = false, maxWidth = 540, children }) {
  return <Page c={c} back={back} header={<View style={{ height: 0 }} />}>
    <View style={{ flex: 1, minHeight: 0, justifyContent: 'center', alignItems: 'center', padding: 18,
      backgroundColor: c.dark ? 'rgba(12, 8, 24, 0.58)' : 'rgba(35, 28, 48, 0.30)' }}>
      <View style={{ width: '100%', maxWidth, maxHeight: '100%', overflow: 'hidden', borderRadius: 24,
        backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, elevation: 16,
        shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } }}>
        <View style={{ minHeight: 58, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10,
          borderBottomWidth: 1, borderBottomColor: c.line }}>
          <Pressable accessibilityLabel="Go back" onPress={back} style={{ padding: 6 }}>
            <Icon name="chevron-back" color={c.text} size={24} />
          </Pressable>
          {brand ? <View style={{ flex: 1, alignItems: 'center', paddingRight: 36 }}><Brand c={c} compact /></View> :
            <T c={c} size={18} weight="bold">{title}</T>}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12 }}>
          {children}
        </ScrollView>
      </View>
    </View>
  </Page>;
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
  if (mode === 'signedIn') return <AuthModalFrame c={c} brand back={back} maxWidth={480}>
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 16 }}>
      <Icon name="checkmark-circle" color="#19D3C5" size={64} />
      <T c={c} size={23} weight="bold">You're signed in</T>
      <Note c={c} style={{ textAlign: 'center' }}>Welcome back. You'll appear as a numbered user in public conversations.</Note>
    </View>
    <Card c={c}><Note c={c}>Account</Note><T c={c} weight="medium">{person?.label || 'Demo account'}</T><Badge c={c} label="Email verified · demo" tone="aqua" /></Card>
    <Action c={c} label="Continue" onPress={onContinue} />
  </AuthModalFrame>;
  if (mode === 'code') return <AuthModalFrame c={c} title="Enter your code" back={back} maxWidth={560}>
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
  </AuthModalFrame>;
  const signup = mode === 'signup';
  return <Page c={c} brand back={back}><Content>
    <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingVertical: 10 }}>
      <Card c={c} style={{ gap: 12, borderWidth: 1, borderColor: c.line, padding: 22 }}>
        {!signup && <Illustration c={c} />}
        <View style={{ alignItems: 'center', gap: 4, paddingVertical: 4 }}>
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
          {signup ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}</T></Pressable>
      </Card>
    </View>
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
  if (mode === 'verifyPrompt') return <Sheet c={c} onDismiss={onPromptCancel}>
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

function ProfileAvatar({ c, photo, onEditPhoto, size = 59 }) {
  return <View style={{ width: size, height: size, position: 'relative' }}>
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: '#6842DB', alignItems: 'center', justifyContent: 'center' }}>
      {photo ? <Image source={{ uri: photo }} contentFit="cover" style={{ width: size, height: size }} /> : <Icon name="person" color="#fff" size={size * .48} />}
    </View>
    {!!onEditPhoto && <Pressable accessibilityRole="button" accessibilityLabel="Edit profile picture" onPress={onEditPhoto}
      style={{ position: 'absolute', right: -4, bottom: -3, width: Math.max(28, size * .34), height: Math.max(28, size * .34), borderRadius: 20,
        backgroundColor: c.button, borderWidth: 2, borderColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="camera" color="#fff" size={Math.max(13, size * .17)} />
    </Pressable>}
  </View>;
}

export function Profile({ c, back, person, theme, settings, onDetail, onSignIn, onSignOut, onVerify, onAdvance, photo, onEditPhoto,
  profileVisibility = 'private', onToggleProfileVisibility }) {
  const appearance = { device: 'Follow device', light: 'Light', dark: 'Dark' }[theme];
  const group = (title, children) => <><Section c={c}>{title}</Section><Card c={c} style={{ paddingVertical: 4, gap: 0 }}>{children}</Card></>;
  return <Page c={c} title={person ? 'My profile' : 'Settings'} back={back}><Content paddingBottom={100}>
    <Card c={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <ProfileAvatar c={c} photo={photo} onEditPhoto={onEditPhoto} />
      <View style={{ flex: 1, gap: 4 }}>
        <T c={c} size={17} weight="bold">{person ? 'Komment Member' : 'Browsing as a guest'}</T>
        <Note c={c}>{person ? 'Account · anonymous' : 'Join nearby PG conversations.'}</Note>
        {person && <Badge c={c} label={person.verified ? 'Identity verified' : 'Unverified'} tone={person.verified ? 'aqua' : 'violet'} />}
      </View>
    </Card>
    <Section c={c}>About you</Section>
    <Card c={c} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14 }}>
        <View style={{ flex: 1, gap: 3 }}><T c={c} weight="medium">Display name</T><Note c={c}>Your name is private in public conversations.</Note></View>
        <T c={c} size={13} style={{ maxWidth: '45%', textAlign: 'right' }}>{person?.label || 'Guest'}</T>
      </View>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14 }}>
        <View style={{ flex: 1, gap: 3 }}><T c={c} weight="medium">Public identity</T><Note c={c}>How you appear in conversations.</Note></View>
        <T c={c} size={13}>Numbered user</T>
      </View>
    </Card>
    <Section c={c}>Account verification</Section>
    <Card c={c} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T c={c} style={{ flex: 1 }}>Sign-in contact</T><T c={c} size={12} color={c.muted}>{person ? 'Private' : 'Add after sign in'}</T></View>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T c={c} style={{ flex: 1 }}>Age eligibility</T><T c={c} size={12} color={c.muted}>{person?.verified ? 'Confirmed · 18+' : 'Not confirmed'}</T></View>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T c={c} style={{ flex: 1 }}>Identity verification</T><T c={c} size={12} color={person?.verified ? c.live : c.muted}>{person?.verified ? 'Verified' : 'Not verified'}</T></View>
    </Card>
    {person && <><T c={c} size={11} color={c.muted} weight="medium">PRIVATE ACCOUNT INFORMATION</T>
      <Note c={c}>Your group identity remains numbered. Public profile details appear only after someone opens your profile.</Note>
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
      <SettingRow c={c} label="Profile visibility" value={profileVisibility === 'public' ? 'Public' : 'Private'}
        icon={profileVisibility === 'public' ? 'eye' : 'lock-closed'} onPress={onToggleProfileVisibility} />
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

export function WebProfilePane({ c, person, onBack, onSignIn, onVerify, onSignOut, photo, onEditPhoto,
  profileVisibility = 'private', onToggleProfileVisibility }) {
  const verified = Boolean(person?.verified);
  const identityRows = [
    ['Display name', person?.label || 'Guest', 'Shown on your profile'],
    ['Sign-in contact', person ? 'Managed during sign in' : 'Not linked', 'Never shown in conversations'],
    ['Age eligibility', person ? (verified ? 'Confirmed · 18+' : 'Needs confirmation') : 'Confirm when you create an account', 'Your full birth date is not shown'],
    ['Identity verification', person ? (verified ? 'Verified' : 'Not verified') : 'Available after sign in', 'Verification status only is shown'],
  ];
  return <Page c={c} header={<View style={{ minHeight: 68, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: c.line }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" onPress={onBack} style={{ width: 30, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="close" color={c.text} size={22} />
    </Pressable>
    <T c={c} size={19} weight="medium">Profile</T>
  </View>}>
    <Content paddingHorizontal={30} paddingBottom={40}>
      <View style={{ width: '100%', maxWidth: 820, alignSelf: 'center', gap: 16, paddingTop: 8 }}>
        <Card c={c} style={{ minHeight: 190, justifyContent: 'flex-end', padding: 22, overflow: 'hidden', backgroundColor: c.soft }}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 92, backgroundColor: c.tint }} />
          <View style={{ marginTop: 34, marginBottom: 10 }}><ProfileAvatar c={c} photo={photo} onEditPhoto={onEditPhoto} size={92} /></View>
          <T c={c} size={22} weight="bold">{person?.label || 'Guest profile'}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 }}>
            <T c={c} size={13} color={c.muted}>{person ? 'Komment account' : 'Browsing as a guest'}</T>
            {person && <Badge c={c} label={verified ? 'Verified' : 'Verification needed'} tone={verified ? 'aqua' : 'violet'} />}
          </View>
        </Card>

        <View style={{ gap: 8 }}>
          <T c={c} size={17} weight="bold">About</T>
          <Card c={c}><T c={c}>Your numbered identity stays in group conversations. People can open your profile to see the details you share.</T></Card>
        </View>

        {person && <View style={{ gap: 8 }}>
          <T c={c} size={17} weight="bold">Profile visibility</T>
          <Card c={c}>
            <Toggle c={c} label={profileVisibility === 'public' ? 'Public profile' : 'Private profile'}
              value={profileVisibility === 'public'} onChange={onToggleProfileVisibility} />
            <T c={c} size={13} color={c.muted}>{profileVisibility === 'public'
              ? 'Your profile picture and details can be opened from a conversation.'
              : 'Your picture and details stay hidden. People can still send you a message request.'}</T>
          </Card>
        </View>}

        <View style={{ gap: 8 }}>
          <T c={c} size={17} weight="bold">Account information</T>
          <Card c={c} style={{ paddingVertical: 5, gap: 0 }}>
            {identityRows.map(([label, value, help], index) => <View key={label} style={{ minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12,
              borderBottomWidth: index === identityRows.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
              <View style={{ flex: 1, gap: 2 }}><T c={c} weight="medium">{label}</T><T c={c} size={11} color={c.muted}>{help}</T></View>
              <T c={c} size={12} color={label === 'Identity verification' && verified ? c.live : c.muted} style={{ maxWidth: '48%', textAlign: 'right' }}>{value}</T>
            </View>)}
          </Card>
        </View>

        {!person ? <Action c={c} label="Sign in or create account" onPress={onSignIn} /> : <>
          {!verified && <Action c={c} label="Verify identity" onPress={onVerify} />}
          <Action c={c} secondary label="Sign out" onPress={onSignOut} />
        </>}
      </View>
    </Content>
  </Page>;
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
