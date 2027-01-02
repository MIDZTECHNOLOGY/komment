import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { Action, Badge, Brand, Card, Chip, Field, Icon, SettingRow, T, Toggle } from './ui';
import { Content, Note, Page, Section, Sheet, Wrap } from './layout';
import { PEOPLE } from './model';
import moderationPolicy from './moderationPolicy';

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

export function AgeEligibilityScreen({ c, onContinue, onBlocked, initiallyBlocked = false }) {
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(initiallyBlocked);
  const checkAge = () => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth.trim());
    if (!match) { setError('Enter your date of birth as YYYY-MM-DD.'); return; }
    const [, year, month, day] = match;
    const birthDate = new Date(Number(year), Number(month) - 1, Number(day));
    if (Number(year) < 1900 || birthDate.getFullYear() !== Number(year) || birthDate.getMonth() !== Number(month) - 1 || birthDate.getDate() !== Number(day) || birthDate > new Date()) {
      setError('Enter a valid date of birth.'); return;
    }
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) age -= 1;
    setError('');
    if (age < 18) { setBlocked(true); onBlocked?.(); return; }
    onContinue?.();
  };
  return <Page c={c} brand><Content>
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
      <Icon name="shield-checkmark" color={c.primary} size={54} />
      <T c={c} size={24} weight="bold" style={{ textAlign: 'center' }}>Age eligibility</T>
      <Note c={c} style={{ textAlign: 'center' }}>Komment is an adult pilot for people aged 18 or older. Enter your date of birth to continue.</Note>
    </View>
    {blocked ? <Card c={c} tint>
      <T c={c} weight="bold">You can’t use Komment yet</T>
      <Note c={c}>This pilot is limited to adults 18 and older. Chat and profile features are unavailable for this account.</Note>
    </Card> : <>
      <Card c={c} style={{ gap: 8 }}>
        <T c={c} weight="medium">Date of birth</T>
        <TextInput value={dateOfBirth} onChangeText={value => { setDateOfBirth(value); setError(''); }}
          accessibilityLabel="Date of birth, year month day" placeholder="YYYY-MM-DD" placeholderTextColor={c.muted}
          keyboardType="numbers-and-punctuation" maxLength={10}
          style={{ minHeight: 52, paddingHorizontal: 16, borderRadius: 15, backgroundColor: c.bg, color: c.text, borderWidth: 1, borderColor: c.line, fontSize: 16 }} />
        {!!error && <T c={c} size={12} color={c.danger}>{error}</T>}
      </Card>
      <Action c={c} label="Continue" onPress={checkAge} />
    </>}
    <Note c={c}>Pilot demo: only the 18+ eligibility result is saved on this device; the date itself is discarded. This self-reported demo gate is not production age verification and does not satisfy Google Play’s required age-blocking tools.</Note>
  </Content></Page>;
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
    <Card c={c} tint><Note c={c}>This code only signs you in. Restricted conversations use a separate demo eligibility simulation.</Note></Card>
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
    <T c={c} size={21} weight="bold">Check eligibility to publish</T>
    <Note c={c}>Adult conversations require an 18+ eligibility check. This pilot flow is simulated; it does not verify your identity or age.</Note>
    {['Demo document selection', 'Simulated eligibility decision', 'No ID or selfie is collected'].map((t, i) =>
      <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T c={c} color={c.primary} weight="bold">{i + 1}</T><T c={c} weight="medium">{t}</T></View>)}
    <Action c={c} label="View demo check" onPress={() => onMode('verifyIntro')} />
    <Action c={c} secondary label="Not now" onPress={onPromptCancel} />
  </Sheet>;
  if (mode === 'verifyIntro') return <Page c={c} brand back={back}><Content>
    <Illustration c={c} kind="id" />
    <T c={c} size={23} weight="bold" style={{ textAlign: 'center', marginTop: 8 }}>Adult eligibility check · demo</T>
    <Note c={c}>Only people marked as 18+ eligible can publish an Adult 18+ conversation. The check on this screen is a simulation.</Note>
    <Card c={c}><Note c={c}>Conversation classification</Note><Wrap>
      <Badge c={c} label={draft?.rating === 'Adult' ? 'Adult 18+' : 'PG'} tone="pink" />
      <Badge c={c} label={draft?.audience && draft.audience !== 'Everyone' ? draft.audience + ' only' : 'Everyone'} tone="pink" />
    </Wrap></Card>
    <Note c={c}>Production age verification and server-side enforcement are still required before store release.</Note>
    <Card c={c} tint><T c={c} weight="medium">Your identity stays private</T>
      <Note c={c}>Documents and legal names never appear on the map or in chats.</Note></Card>
    <Action c={c} label="Verify identity" onPress={() => onMode('verifyDocs')} />
    <Action c={c} secondary label="Back to draft" onPress={back} />
  </Content></Page>;
  if (mode === 'verifyDocs') return <Page c={c} title="Choose a demo document" subtitle="This selection is only part of the pilot simulation." back={back}>
    <Content>{docs.map(([label, detail], i) => <Pressable key={label} onPress={() => setDoc(i)}>
      <Card c={c} tint={doc === i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ backgroundColor: c.soft, borderRadius: 12, padding: 10 }}><Icon name="card-outline" color={c.primary} /></View>
        <View style={{ flex: 1 }}><T c={c} weight="medium">{label}</T><Note c={c}>{detail}</Note></View>
        {doc === i && <Icon name="checkmark-circle" color={c.primary} />}</Card>
    </Pressable>)}
    <Note c={c}>Demo only. No documents or selfies are collected.</Note>
    <Action c={c} label="Continue" onPress={() => { setCaptured(false); onMode('verifyCapture'); }} />
    </Content></Page>;
  if (mode === 'verifyCapture') return <Page c={c} title="Simulated eligibility check" back={back}><Content>
    <View style={{ height: 300, borderRadius: 24, backgroundColor: '#151124', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Badge c={c} label="Live camera · simulation" />
      <View style={{ width: '78%', height: 125, borderWidth: 2, borderColor: '#19D3C5', borderRadius: 15, backgroundColor: '#302448', justifyContent: 'center', padding: 20, gap: 9 }}>
        {[70, 110, 85].map((w, i) => <View key={i} style={{ width: w, height: 6, borderRadius: 5, backgroundColor: '#52466D' }} />)}
      </View>
    </View>
    <T c={c} weight="medium">This is a visual mock-up only.</T>
    <Note c={c}>No camera opens, no document or selfie is captured, and nothing is uploaded.</Note>
    {captured ? <>
      <Action c={c} label="Simulate eligible result" onPress={onVerified} />
      <Action c={c} secondary label="Simulate ineligible result" onPress={() => onMode('verifyFailed')} />
      <Action c={c} secondary label="Retake" onPress={() => setCaptured(false)} />
    </> : <Action c={c} label="Capture photo · demo" onPress={() => setCaptured(true)} />}
  </Content></Page>;
  const failed = mode === 'verifyFailed';
  return <Page c={c} brand back={back}><Content>
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
      <Icon name={failed ? 'close-circle' : 'checkmark-circle'} color={failed ? c.danger : '#19D3C5'} size={70} />
      <T c={c} size={23} weight="bold">{failed ? 'Demo eligibility check failed' : 'Demo eligibility recorded'}</T>
      <Note c={c}>{failed ? 'Your draft is saved, and nothing has been published.' : 'This simulated result is for the pilot only. It is not an identity or age verification.'}</Note>
    </View>
    <Card c={c}>{failed ? <>
      <T c={c} weight="medium">What might have happened</T>
      <Note c={c}>The photo was blurry or cut off. The document may be expired or covered by glare.</Note>
    </> : <>
      <SettingRow c={c} label="Demo eligibility" value="Complete" icon="checkmark" />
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
  profileVisibility = 'private', onToggleProfileVisibility, blockedUsers = [], reportHistory = [], appealHistory = [],
  accountRestricted = false, isModerator = false, moderatorId = null }) {
  const appearance = { device: 'Follow device', light: 'Light', dark: 'Dark' }[theme];
  const group = (title, children) => <><Section c={c}>{title}</Section><Card c={c} style={{ paddingVertical: 4, gap: 0 }}>{children}</Card></>;
  return <Page c={c} title={person ? 'My profile' : 'Settings'} back={back}><Content paddingBottom={100}>
    <Card c={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <ProfileAvatar c={c} photo={photo} onEditPhoto={onEditPhoto} />
      <View style={{ flex: 1, gap: 4 }}>
        <T c={c} size={17} weight="bold">{person ? 'Komment Member' : 'Browsing as a guest'}</T>
        <Note c={c}>{person ? 'Account · anonymous' : 'Join nearby PG conversations.'}</Note>
        {person && <Badge c={c} label={person.verified ? 'Restricted-topic check · demo' : 'Restricted-topic check needed'} tone={person.verified ? 'aqua' : 'violet'} />}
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
    <Section c={c}>Eligibility status</Section>
    <Card c={c} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T c={c} style={{ flex: 1 }}>Sign-in contact</T><T c={c} size={12} color={c.muted}>{person ? 'Private' : 'Add after sign in'}</T></View>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T c={c} style={{ flex: 1 }}>Age eligibility</T><T c={c} size={12} color={c.muted}>18+ entry gate active</T></View>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T c={c} style={{ flex: 1 }}>Restricted-topic check</T><T c={c} size={12} color={person?.verified ? c.live : c.muted}>{person?.verified ? 'Demo only' : 'Not checked'}</T></View>
    </Card>
    {person && <><T c={c} size={11} color={c.muted} weight="medium">PRIVATE ACCOUNT INFORMATION</T>
      <Note c={c}>Your group identity remains numbered. Public profile details appear only after someone opens your profile.</Note>
      {group('Account', <>
        <SettingRow c={c} label="Restricted-topic check" value={person.verified ? 'Demo only' : 'Not checked'} icon="checkmark-circle" onPress={onVerify} />
        <SettingRow c={c} label="Age eligibility" value="18+ entry gate active" icon="calendar" onPress={() => onDetail('Age eligibility')} />
        <SettingRow c={c} label="Account details" value="Private" icon="person" onPress={() => onDetail('Account details')} last />
      </>)}</>}
    {group('Preferences', <>
      <SettingRow c={c} label="Appearance" value={appearance} icon="contrast" onPress={() => onDetail('Appearance')} />
      <SettingRow c={c} label="Voice playback" value={settings.auto ? 'Auto-play on' : 'Auto-play off'} icon="volume-medium" onPress={() => onDetail('Voice playback')} />
      <SettingRow c={c} label="Notifications" value={settings.notifications ? 'On' : 'Off'} icon="notifications" onPress={() => onDetail('Notifications')} />
      <SettingRow c={c} label="Location permissions" value="While using" icon="location" onPress={() => onDetail('Location & privacy')} last />
    </>)}
    {group('Privacy & safety', <>
      <SettingRow c={c} label="Support" icon="help-circle-outline" onPress={() => onDetail('Support')} />
      <SettingRow c={c} label="Account deletion" icon="trash-outline" onPress={() => onDetail('Account deletion')} />
      {person && <SettingRow c={c} label="Profile visibility" value={profileVisibility === 'public' ? 'Public' : 'Private'}
        icon={profileVisibility === 'public' ? 'eye' : 'lock-closed'} onPress={onToggleProfileVisibility} />}
      <SettingRow c={c} label="Blocked users" value={blockedUsers.length ? String(blockedUsers.length) : 'None'} icon="ban" onPress={() => onDetail('Blocked users')} />
      <SettingRow c={c} label="Report history" value={reportHistory.length ? String(reportHistory.length) : 'None'} icon="flag" onPress={() => onDetail('Report history')} />
      <SettingRow c={c} label="Community rules" icon="document-text-outline" onPress={() => onDetail('Community rules')} />
      <SettingRow c={c} label="Child safety standards" icon="shield-checkmark" onPress={() => onDetail('Child safety standards')} />
      <SettingRow c={c} label="Safety contact" icon="mail" onPress={() => onDetail('Safety contact')} />
      {accountRestricted && <SettingRow c={c} label="Appeal posting restriction" value="Action required" icon="document-text" onPress={() => onDetail('Appeal posting restriction')} />}
      <SettingRow c={c} label="Appeal history" value={appealHistory.length ? String(appealHistory.length) : 'None'} icon="receipt" onPress={() => onDetail('Appeal history')} />
      <SettingRow c={c} label="Moderator access" value={isModerator ? (moderatorId ? 'Active' : 'Demo mode') : 'Staff only'} icon="shield-checkmark" onPress={() => onDetail('Moderator access')} />
      {isModerator && <SettingRow c={c} label="Moderation queue" value="Pilot tools" icon="shield-checkmark" onPress={() => onDetail('Moderation queue')} />}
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
    ['Age eligibility', '18+ entry gate active', 'Your birth date is discarded after the local check'],
    ['Restricted-topic check', person ? (verified ? 'Demo only' : 'Not checked') : 'Not available for guests', 'This prototype does not verify identity or age'],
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
            {person && <Badge c={c} label={verified ? 'Restricted-topic check · demo' : 'Restricted-topic check needed'} tone={verified ? 'aqua' : 'violet'} />}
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
              <T c={c} size={12} color={label === 'Restricted-topic check' && verified ? c.live : c.muted} style={{ maxWidth: '48%', textAlign: 'right' }}>{value}</T>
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

export function SettingsDetail({ c, detail, back, theme, setTheme, settings, setSettings, onReset,
  blockedUsers = [], reportHistory = [], appealHistory = [], moderationQueue = [], isModerator = false, moderatorId = null,
  accountRestricted = false, safetyContact = '', childSafetyContact = '', safetyContactIsDemo = false, childSafetyContactIsDemo = false,
  accountDeletionContact = '', accountDeletionContactIsDemo = false, hasAccount = false,
  privacyContact = '', privacyContactIsDemo = false,
  onNavigate, onOpenPublicDeletion, onOpenPrivacy, onDeleteAccount, onUnblockUser, onReviewReport, onReviewAppeal, onSubmitAppeal, onModeratorSignIn, onModeratorSignOut }) {
  const [appealDetails, setAppealDetails] = useState('');
  const [staffIdInput, setStaffIdInput] = useState('');
  const [staffTokenInput, setStaffTokenInput] = useState('');
  const [staffAccessError, setStaffAccessError] = useState('');
  const update = patch => setSettings(old => ({ ...old, ...patch }));
  const labelFor = id => {
    const index = PEOPLE.findIndex(person => person.id === id);
    return index >= 0 ? `User ${index + 1}` : 'Guest account';
  };
  const reportLabel = report => report.targetType === 'message' ? `Message · ${labelFor(report.targetAuthor)}`
    : report.targetType === 'conversation' ? report.conversationTitle || 'Conversation' : labelFor(report.targetId);
  const reasonLabel = reason => String(reason || 'other').replace(/-/g, ' ');
  const reviewerLabel = id => moderationPolicy.DEMO_REVIEWERS.find(reviewer => reviewer.id === (id === 'a' ? moderationPolicy.DEMO_REVIEWERS[0].id : id))?.name || id || 'Not assigned';
  const scheduleNote = item => {
    const fallbackHours = item.queueType === 'appeal' ? moderationPolicy.DEMO_RESPONSE_TARGETS.appealHours : moderationPolicy.reportTargetHours(item.reason);
    const hours = item.responseTargetHours || fallbackHours;
    const dueAt = item.reviewDueAt || item.createdAt + hours * moderationPolicy.HOUR_MS;
    const target = `Demo target: initial review within ${hours} hour${hours === 1 ? '' : 's'}`;
    const targetMet = typeof item.reviewTargetMet === 'boolean' ? item.reviewTargetMet : Number(item.reviewedAt) <= dueAt;
    const state = item.reviewedAt
      ? (targetMet ? 'target met' : 'target missed')
      : (Date.now() > dueAt ? 'target passed' : `due by ${new Date(dueAt).toLocaleString()}`);
    const assignee = reviewerLabel(item.assignedReviewerId || moderationPolicy.DEMO_REVIEWERS[0].id);
    const backup = reviewerLabel(item.backupReviewerId || moderationPolicy.DEMO_REVIEWERS[1].id);
    const responseTime = item.reviewedAt
      ? ` · actual response ${moderationPolicy.formatResponseDuration(item.reviewedAt - item.createdAt)}` : '';
    return `${target} · assigned ${assignee} · backup ${backup} · ${state}${responseTime}`;
  };
  const reviewerStats = moderationPolicy.reviewerMetrics(moderationQueue);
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
      <Card c={c}><T c={c} weight="medium">Location permission</T>
        <Note c={c}>Location helps you find nearby conversations and choose a location when creating one.</Note>
        <Note c={c}>Komment sends current coordinates only for conversation creation and join/access checks. A join request includes your coordinates and simulated age for the conversation admin to review. Map providers receive map requests and may receive viewport coordinates.</Note>
        {Platform.OS === 'web' ? <Note c={c}>To change access, open your browser’s site settings for Komment.</Note> :
          <Action c={c} secondary label="Open device settings" onPress={() => Linking.openSettings()} />}</Card>
      <Card c={c} tint><T c={c} weight="medium">Nearby discovery</T><Note c={c}>Online discovery uses a 1 km radius. Bluetooth discovery is planned for a future release.</Note></Card>
    </> : detail === 'Support' ? <>
      <Card c={c}><T c={c} weight="medium">Get support</T>
        <Note c={c}>For a message or participant concern, use Report message from the message menu or Report user from their profile. Reports go to the pilot moderation queue.</Note>
        {safetyContactIsDemo ? <Note c={c}>Demo support address: {safetyContact}. This address is not monitored; use in-app reports for pilot safety concerns.</Note> : safetyContact ? <Action c={c} label="Email support" icon="mail" onPress={async () => {
          try { await Linking.openURL(`mailto:${safetyContact}`); } catch {}
        }} /> : <Note c={c}>The support email has not been configured.</Note>}
        <Note c={c}>{childSafetyContactIsDemo ? 'Child safety demo contact' : 'Child safety contact'}: {childSafetyContact}{childSafetyContactIsDemo ? ' · not monitored' : ''}</Note>
        <Action c={c} secondary label="Safety contacts" onPress={() => onNavigate?.('Safety contact')} />
        <Action c={c} secondary label="Child safety standards" onPress={() => onNavigate?.('Child safety standards')} />
        <Action c={c} secondary label="Privacy information and policy" icon="lock-closed" onPress={() => onNavigate?.('Privacy information')} />
        <Action c={c} secondary label="Account deletion" icon="trash-outline" onPress={() => onNavigate?.('Account deletion')} />
      </Card>
      <Card c={c}><T c={c} weight="medium">Appeals</T>
        <Note c={c}>If posting is restricted, explain why you believe the decision should be reviewed. Posting stays restricted while the appeal is open.</Note>
        <Action c={c} label="Appeal a posting restriction" onPress={() => onNavigate?.('Appeal posting restriction')} />
        <Action c={c} secondary label="View appeal history" onPress={() => onNavigate?.('Appeal history')} />
      </Card>
    </> : detail === 'Account deletion' ? <>
      <Card c={c}><T c={c} weight="medium">{hasAccount ? 'Delete your account' : 'Delete guest data'}</T>
        <>
          <Note c={c}>{hasAccount
            ? 'Deleting this signed-in pilot account immediately removes its profile and profile photo, group messages and membership, private conversations, join requests, reactions, blocks, read markers, and account-linked report or appeal records from active app state. This cannot be undone.'
            : 'Deleting guest data removes this guest session’s messages, memberships, private conversations, join requests, reactions, blocks, read markers, and linked app records from active app state. A fresh guest session starts afterward.'}</Note>
          <Note c={c}>The pilot removes account-linked report and appeal records from active app state. No legal-retention exception, external-request processing window, or backup-expiry schedule is configured; decide and publish those before launch.</Note>
          <Action c={c} label={hasAccount ? 'Delete this account' : 'Delete guest data'} icon="trash-outline" onPress={onDeleteAccount} />
        </>
      </Card>
      <Card c={c}><T c={c} weight="medium">Can’t access the account?</T>
        <Note c={c}>Request account deletion through the public page. Account ownership must be verified before a request is processed.</Note>
        {accountDeletionContactIsDemo ? <Note c={c}>Demo deletion contact: {accountDeletionContact}. This address is not monitored and must be replaced before launch.</Note> : accountDeletionContact ? <Note c={c}>Account-deletion contact: {accountDeletionContact}</Note> : <Note c={c}>The account-deletion contact has not been configured.</Note>}
        <Action c={c} label="Open public deletion request page" icon="open-outline" onPress={onOpenPublicDeletion} />
      </Card>
    </> : detail === 'Community rules' ? <>
      <Card c={c}><T c={c} weight="medium">Community rules · version 2027-01-02-v2</T>
      <Note c={c}>Do not harass or threaten people, encourage self-harm or targeted violence, promote sexual exploitation or non-consensual intimate content, impersonate others, expose someone’s private information or location, or spam. Child sexual abuse and exploitation (CSAE), including child sexual abuse material (CSAM), is prohibited.</Note>
        <Note c={c}>Use Report for harmful content. Use Block to stop private contact and hide that person’s group posts for your account.</Note>
        <Note c={c}>The text filter checks conversation titles, messages, DM requests, and captions for child-safety terms, direct threats and self-harm encouragement, targeted calls for violence, sexual exploitation, obvious spam, and public contact details. It can miss harmful text and may block some harmless text.</Note>
        <T c={c} weight="medium">Image and voice screening · Demo placeholder</T>
        <Note c={c}>Image and voice sharing remains available during the pilot, but this demo does not automatically scan media before it is shared. Use Report on a message or profile to send a concern to the pilot moderation queue. Automated media screening and its server-side credentials are deferred until after the pilot launch.</Note>
      </Card>
    </> : detail === 'Child safety standards' ? <>
      <Card c={c}><T c={c} weight="medium">Child safety standards</T>
        <Note c={c}>Komment prohibits child sexual abuse and exploitation (CSAE), including child sexual abuse material (CSAM), grooming, sexual solicitation or extortion, trafficking, and any content or conduct that sexually exploits, abuses, or endangers a child.</Note>
        <Note c={c}>Do not create, upload, request, share, or facilitate this content or conduct. Suspected abuse material must not be copied or forwarded through the app.</Note>
        <T c={c} weight="medium">How to report</T>
        <Note c={c}>Use Report on the relevant message or profile and choose Child safety. These reports are marked urgent and placed first in the pilot moderator queue. Demo response target: initial review within {moderationPolicy.DEMO_RESPONSE_TARGETS.childSafetyReportHours} hour. This is a placeholder, not a live response promise. The pilot queue is manually reviewed and is not continuously staffed.</Note>
        <Note c={c}>When a report is confirmed, moderators may remove content and restrict accounts. Confirmed CSAM must be escalated through the applicable legal reporting process. This pilot does not provide emergency response; contact local emergency services if someone is in immediate danger.</Note>
        <T c={c} weight="medium">Demo representatives</T>
        {moderationPolicy.DEMO_REVIEWERS.map(reviewer => <Note key={reviewer.id} c={c}>{reviewer.name} · {reviewer.role}</Note>)}
        <Note c={c}>Other reports: demo target within {moderationPolicy.DEMO_RESPONSE_TARGETS.otherReportHours} hours. Appeals: demo target within {moderationPolicy.DEMO_RESPONSE_TARGETS.appealHours} hours. These targets are dummy values and are not service commitments.</Note>
        {childSafetyContactIsDemo ? <Note c={c}>Demo child-safety contact: {childSafetyContact}. This address is not monitored. Replace it with the designated real contact before store submission.</Note> : childSafetyContact ? <>
          <T c={c} weight="medium">Child safety point of contact</T><T c={c} color={c.primary}>{childSafetyContact}</T>
          <Action c={c} label="Email child safety contact" icon="mail" onPress={async () => {
            try { await Linking.openURL(`mailto:${childSafetyContact}`); } catch {}
          }} />
        </> : <Note c={c}>A real child safety point of contact has not been configured. This is a release blocker; configure EXPO_PUBLIC_CHILD_SAFETY_CONTACT before publishing these standards or submitting the app.</Note>}
        {Platform.OS === 'web' && <Action c={c} secondary label="Open public standards page" onPress={async () => {
          try { await Linking.openURL(`${window.location.origin}/child-safety`); } catch {}
        }} />}
      </Card>
    </> : detail === 'Safety contact' ? <>
      {[
        { label: 'Safety support', contact: safetyContact, variable: 'EXPO_PUBLIC_SAFETY_CONTACT', isDemo: safetyContactIsDemo },
        { label: 'Child safety contact', contact: childSafetyContact, variable: 'EXPO_PUBLIC_CHILD_SAFETY_CONTACT', isDemo: childSafetyContactIsDemo },
      ].map(({ label, contact, variable, isDemo }) =>
        <Card key={label} c={c}><T c={c} weight="medium">{label}{isDemo ? ' · demo' : ''}</T>
          {contact && isDemo ? <>
            <Note c={c}>Demo address: {contact}. This address is not monitored and cannot receive real safety reports.</Note>
          </> : contact ? <>
            <Note c={c}>Use this contact to raise a safety concern or follow up on a report.</Note>
            <T c={c} color={c.primary}>{contact}</T>
            <Action c={c} label={`Email ${label.toLowerCase()}`} onPress={async () => {
              try { await Linking.openURL(`mailto:${contact}`); } catch {}
            }} />
          </> : <Note c={c}>{label} has not been configured for this prototype. Set {variable} before sharing this build or submitting it to a store.</Note>}
        </Card>)}
    </> : detail === 'Moderator access' ? <>
      {isModerator && moderatorId ? <Card c={c}>
        <T c={c} weight="medium">Staff session active</T>
        <Note c={c}>Signed in as {moderatorId}. Review actions are attributed to this staff ID in the report record.</Note>
        <Action c={c} secondary label="Sign out of staff access" onPress={() => {
          onModeratorSignOut?.(); setStaffTokenInput(''); setStaffAccessError('');
        }} />
      </Card> : isModerator ? <Card c={c}>
        <T c={c} weight="medium">Demo moderator active</T>
        <Note c={c}>This pilot moderator identity is for testing only. Secure staff access must be configured before launch.</Note>
      </Card> : <Card c={c}>
        <T c={c} weight="medium">Staff-only access</T>
        <Note c={c}>Enter the individual staff ID and token configured in the server-only KOMMENT_MODERATOR_TOKENS setting. The token stays in memory for this session and is not saved on this device.</Note>
        {moderationPolicy.DEMO_REVIEWERS.map(reviewer => <Note key={reviewer.id} c={c}>{reviewer.name} · {reviewer.role} · staff ID {reviewer.id}</Note>)}
        <Note c={c}>Dummy review targets: child safety {moderationPolicy.DEMO_RESPONSE_TARGETS.childSafetyReportHours} hour, other reports {moderationPolicy.DEMO_RESPONSE_TARGETS.otherReportHours} hours, appeals {moderationPolicy.DEMO_RESPONSE_TARGETS.appealHours} hours.</Note>
        <TextInput value={staffIdInput} onChangeText={setStaffIdInput} autoCapitalize="none" autoCorrect={false}
          placeholder="Staff ID" placeholderTextColor={c.muted} accessibilityLabel="Moderator staff ID"
          style={{ borderWidth: 1, borderColor: c.line, borderRadius: 14, backgroundColor: c.bg, color: c.text,
            paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Poppins_400Regular' }} />
        <TextInput value={staffTokenInput} onChangeText={setStaffTokenInput} autoCapitalize="none" autoCorrect={false}
          secureTextEntry placeholder="Staff access token" placeholderTextColor={c.muted} accessibilityLabel="Moderator access token"
          style={{ borderWidth: 1, borderColor: c.line, borderRadius: 14, backgroundColor: c.bg, color: c.text,
            paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Poppins_400Regular' }} />
        {!!staffAccessError && <Note c={c}>{staffAccessError}</Note>}
        <Action c={c} label="Verify staff access" onPress={async () => {
          setStaffAccessError('');
          const result = await onModeratorSignIn?.(staffIdInput.trim(), staffTokenInput);
          if (result?.ok) { setStaffIdInput(''); setStaffTokenInput(''); }
          else setStaffAccessError(result?.error || 'Staff access could not be verified.');
        }} />
      </Card>}
      <Note c={c}>Before launch, set KOMMENT_MODERATION_MODE=secure and configure an individual high-entropy token for every authorized reviewer. The current demo moderator remains available only for pilot testing.</Note>
    </> : detail === 'Appeal posting restriction' ? <>
      <Card c={c}><T c={c} weight="medium">{accountRestricted ? 'Posting is restricted' : 'No active posting restriction'}</T>
        <Note c={c}>{accountRestricted
          ? 'You can still read conversations and contact the safety team. A moderator will review an appeal; posting stays restricted while it is open.'
          : 'A moderator has restored posting access or cleared the restriction.'}</Note>
      </Card>
      {accountRestricted && appealHistory.some(item => item.status === 'open') ? <Card c={c}>
        <T c={c} weight="medium">Appeal pending</T><Note c={c}>Your appeal is waiting for moderator review.</Note>
      </Card> : accountRestricted ? <Card c={c}>
        <T c={c} weight="medium">Explain why this restriction should be reviewed</T>
        <TextInput value={appealDetails} onChangeText={setAppealDetails} multiline maxLength={500}
          placeholder="Describe the context for the moderator…" placeholderTextColor={c.muted}
          accessibilityLabel="Appeal details"
          style={{ minHeight: 120, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg,
            color: c.text, padding: 14, textAlignVertical: 'top', fontFamily: 'Poppins_400Regular', fontSize: 14 }} />
        <Note c={c}>Use at least 10 characters. Keep private information out of the appeal.</Note>
        <Action c={c} label="Submit appeal" onPress={async () => {
          const submitted = await onSubmitAppeal?.(appealDetails);
          if (submitted) setAppealDetails('');
        }} />
      </Card> : null}
    </> : detail === 'Appeal history' ? <>
      <Note c={c}>Appeals and their review outcomes are private to your account and the moderation team.</Note>
      {appealHistory.slice().reverse().map(appeal => <Card key={appeal.id} c={c}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T c={c} weight="medium" style={{ flex: 1 }}>Posting restriction appeal</T>
          <Badge c={c} label={appeal.status || 'open'} tone={appeal.status === 'open' ? 'pink' : 'aqua'} />
        </View>
        <Note c={c}>Submitted {new Date(appeal.createdAt).toLocaleString()}</Note>
        <Note c={c}>{scheduleNote({ ...appeal, queueType: 'appeal' })}</Note>
        <Note c={c}>{appeal.details}</Note>
        {appeal.reviewedAt && <Note c={c}>Reviewed by {reviewerLabel(appeal.reviewedBy)} · {new Date(appeal.reviewedAt).toLocaleString()}</Note>}
        {!!appeal.actions?.length && appeal.actions.map((action, index) => <Note key={`${appeal.id}-action-${index}`} c={c}>
          {reasonLabel(action.outcome)}{action.createdAt ? ` · ${new Date(action.createdAt).toLocaleString()}` : ''}
        </Note>)}
      </Card>)}
      {!appealHistory.length && <Card c={c}><T c={c} weight="medium">No appeals yet</T><Note c={c}>If posting is restricted, you can submit an appeal from this page.</Note></Card>}
    </> : detail === 'Privacy information' ? <>
      <Card c={c}><T c={c} weight="medium">Pilot privacy notice</T>
        <Note c={c}>This prototype stores demo account or guest IDs, profile visibility and optional profile photos, conversation topics and locations, messages, replies, reactions, images, voice notes, join requests, blocks, read markers, reports, and appeals. Reports include the selected reason, details, and limited message or conversation context.</Note>
        <Note c={c}>The current location is sent to the service only for conversation creation and join/access checks. A join request stores the requester's coordinates and simulated age so the admin can review eligibility. The conversation's selected location is shared with people who can see that conversation.</Note>
        <Note c={c}>Group content is visible to conversation participants; accepted private chats are visible to the two participants. Reports are visible to the pilot moderation process and authorized reviewers. Netlify hosts the app/API and Supabase stores the shared pilot state and uploaded media. Map providers receive map requests and may receive viewport coordinates and technical connection data.</Note>
        <Note c={c}>Use sample details in the demo sign-in form. Its email/phone and password fields are not sent to or stored by this prototype. The 18+ entry check is self-reported and local; the entered date is discarded and only the result is stored. Restricted-topic eligibility is simulated. Do not upload real personal or sensitive content.</Note>
        <Note c={c}>Location and microphone access are user-initiated. Voice notes and images are uploaded only when you choose to send them, and this pilot does not automatically screen those media files.</Note>
        <Note c={c}>The pilot has no fixed retention or backup-expiry schedule. Deleting an account or guest data removes linked records from active app state; offline caches on other devices may remain until they sync. Media screening is not automatic. The hosted demo token is shared client configuration, not production authentication.</Note>
        {privacyContactIsDemo ? <Note c={c}>Demo privacy contact: {privacyContact}. This address is not monitored and must be replaced before launch.</Note> : <Note c={c}>Privacy contact: {privacyContact}</Note>}
        <Action c={c} label="Open public privacy policy" icon="open-outline" onPress={onOpenPrivacy} />
      </Card>
    </> : detail === 'Blocked users' ? <>
      <Note c={c}>Blocked accounts cannot send you private requests or messages. Their group posts appear as “Message hidden” for you.</Note>
      {blockedUsers.length ? blockedUsers.map(id => <Card key={id} c={c} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><T c={c} weight="medium">{labelFor(id)}</T><Note c={c}>Blocked account</Note></View>
        <Action c={c} secondary label="Unblock" onPress={() => onUnblockUser?.(id)} />
      </Card>) : <Card c={c}><T c={c} weight="medium">No blocked accounts</T><Note c={c}>Accounts you block will appear here.</Note></Card>}
    </> : detail === 'Report history' ? <>
      <Note c={c}>Reports are private to you and the moderation team.</Note>
      {reportHistory.slice().reverse().map(report => <Card key={report.id} c={c}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T c={c} weight="medium" style={{ flex: 1 }}>{reportLabel(report)}</T>
          <Badge c={c} label={report.status || 'open'} tone={report.status === 'open' ? 'pink' : 'aqua'} /></View>
        <Note c={c}>{reasonLabel(report.reason)} · {new Date(report.createdAt).toLocaleString()}</Note>
        <Note c={c}>{scheduleNote(report)}</Note>
        {!!report.targetPreview && <Note c={c}>Context: {report.targetPreview}</Note>}
        {!!report.details && <Note c={c}>{report.details}</Note>}
        {!!report.actions?.length && report.actions.map((action, index) => <Note key={`${report.id}-action-${index}`} c={c}>
          {reasonLabel(action.outcome)}{action.reviewedBy ? ` · reviewed by ${action.reviewedBy}` : ''}{action.createdAt ? ` · ${new Date(action.createdAt).toLocaleString()}` : ''}
        </Note>)}
      </Card>)}
      {!reportHistory.length && <Card c={c}><T c={c} weight="medium">No reports yet</T><Note c={c}>Reports you submit will appear here with their review status.</Note></Card>}
    </> : detail === 'Moderation queue' && isModerator ? <>
      <Note c={c}>Demo staffing and timing dashboard. Every response target below is a dummy pilot value, not a staffed service commitment.</Note>
      <Card c={c}>
        <T c={c} weight="medium">Reviewer activity</T>
        {reviewerStats.map(reviewer => <View key={reviewer.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line }}>
          <T c={c} weight="medium">{reviewer.name} · {reviewer.role}</T>
          <Note c={c}>Open assigned: {reviewer.assignedOpenCount} · reviewed: {reviewer.reviewedCount}</Note>
          <Note c={c}>Average response: {moderationPolicy.formatResponseDuration(reviewer.averageResponseMs)} · demo targets met: {reviewer.responseTargetMetCount} · missed: {reviewer.responseTargetMissedCount}</Note>
        </View>)}
        <Note c={c}>Primary and backup representatives are demo identities. Replace both identities, access credentials, coverage, targets, and escalation ownership before launch.</Note>
      </Card>
      <Note c={c}>Open items need review. Resolved items remain here with their action history.</Note>
      {moderationQueue.slice().sort((left, right) => {
        const urgent = item => item.queueType !== 'appeal' && item.reason === 'child-safety' && item.status === 'open' ? 0 : 1;
        return urgent(left) - urgent(right) || Number(left.createdAt || 0) - Number(right.createdAt || 0);
      }).map(item => item.queueType === 'appeal' ? <Card key={item.id} c={c}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T c={c} weight="bold" style={{ flex: 1 }}>Posting restriction appeal · {labelFor(item.actor)}</T>
          <Badge c={c} label={item.status || 'open'} tone={item.status === 'open' ? 'pink' : 'aqua'} />
        </View>
        <Note c={c}>Submitted {new Date(item.createdAt).toLocaleString()}</Note>
        <Note c={c}>{scheduleNote(item)}</Note>
        <Note c={c}>{item.details}</Note>
        {!!item.actions?.length && item.actions.map((action, index) => <Note key={`${item.id}-action-${index}`} c={c}>
          {reasonLabel(action.outcome)}{action.reviewedBy ? ` · reviewed by ${action.reviewedBy}` : ''}{action.createdAt ? ` · ${new Date(action.createdAt).toLocaleString()}` : ''}
        </Note>)}
        {item.reviewedAt && <Note c={c}>Reviewed by {reviewerLabel(item.reviewedBy)} · {new Date(item.reviewedAt).toLocaleString()}</Note>}
        {item.status === 'open' && <View style={{ gap: 7, marginTop: 4 }}>
          <Action c={c} secondary label="Uphold restriction" onPress={() => onReviewAppeal?.(item.id, 'uphold')} />
          <Action c={c} label="Restore posting access" onPress={() => onReviewAppeal?.(item.id, 'restore')} />
        </View>}
      </Card> : <Card key={item.id} c={c}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T c={c} weight="bold" style={{ flex: 1 }}>{reportLabel(item)}</T>
          {item.reason === 'child-safety' && item.status === 'open' && <Badge c={c} label="Urgent" tone="pink" />}
          <Badge c={c} label={item.status || 'open'} tone={item.status === 'open' ? 'pink' : 'aqua'} />
        </View>
        {item.reason === 'child-safety' && item.status === 'open' && <Note c={c}>Priority child-safety review · do not download or forward suspected abuse material.</Note>}
        <Note c={c}>{reasonLabel(item.reason)} · reported {new Date(item.createdAt).toLocaleString()}</Note>
        <Note c={c}>{scheduleNote(item)}</Note>
        {!!item.targetPreview && <Note c={c}>Reported content: {item.targetPreview}</Note>}
        {!!item.details && <Note c={c}>{item.details}</Note>}
        {!!item.actions?.length && item.actions.map((action, index) => <Note key={`${item.id}-action-${index}`} c={c}>
          {reasonLabel(action.outcome)}{action.reviewedBy ? ` · reviewed by ${action.reviewedBy}` : ''}{action.createdAt ? ` · ${new Date(action.createdAt).toLocaleString()}` : ''}
        </Note>)}
        {item.reviewedAt && <Note c={c}>Reviewed by {reviewerLabel(item.reviewedBy)} · {new Date(item.reviewedAt).toLocaleString()}</Note>}
        {item.status === 'open' && <View style={{ gap: 7, marginTop: 4 }}>
          <Action c={c} secondary label="Dismiss report" onPress={() => onReviewReport?.(item.id, 'dismiss')} />
          {(item.targetType === 'message' || item.targetType === 'conversation') &&
            <Action c={c} secondary label="Remove reported content" onPress={() => onReviewReport?.(item.id, 'remove-content')} />}
          {item.targetType !== 'conversation' && <Action c={c} label="Restrict reported account" onPress={() => onReviewReport?.(item.id, 'restrict-user')} />}
        </View>}
      </Card>)}
      {!moderationQueue.length && <Card c={c}><T c={c} weight="medium">Queue is clear</T><Note c={c}>New reports will appear here for review.</Note></Card>}
    </> : detail === 'Notifications' ? <Card c={c}><Toggle c={c} label="Demo notification preference" value={settings.notifications} onChange={notifications => update({ notifications })} />
      <Note c={c}>This local prototype does not send push notifications.</Note></Card> :
      detail === 'Restricted-topic check' ? <Card c={c}>
        <T c={c} weight="medium">Restricted conversation eligibility · demo</T>
        <Note c={c}>This pilot can simulate an eligible or ineligible result for topics with extra restrictions. It does not check an identity document, date of birth, or selfie.</Note>
        <Note c={c}>Production eligibility checks must be secure, server-enforced, and consistent with the final store audience and age-rating declarations.</Note>
      </Card> : detail === 'Age eligibility' ? <Card c={c}>
        <T c={c} weight="medium">Adult pilot · 18+</T>
        <Note c={c}>The app asks for a date of birth on this device, checks whether the person is 18 or older, then discards the date. Only the eligibility result is saved locally.</Note>
        <Note c={c}>This is a self-reported pilot screen, not production age assurance. Google Play’s age-restricted functionality tools and server-enforced access controls still need to be integrated before release.</Note>
      </Card> :
      detail === 'Reset location' ? <Card c={c}><Note c={c}>Return to the simulated UNILAG location.</Note><Action c={c} label="Reset demo location" onPress={onReset} /></Card> :
        <Card c={c}><T c={c} weight="medium">{detail}</T><Note c={c}>This prototype stores demo account and report data in shared demo state. It does not collect real identity documents.</Note></Card>}
  </Content></Page>;
}
