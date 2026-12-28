import React, { useState } from 'react';
import { BackHandler, Keyboard, Pressable, TextInput, View } from 'react-native';
import { Action, Card, Icon, T } from './ui';
import { Content, Note, Page } from './layout';
import { PEOPLE } from './model';

const labelFor = id => {
  const number = PEOPLE.findIndex(person => person.id === id);
  return number < 0 ? 'Anonymous participant' : `User ${number + 1}`;
};

export function HomeNavigation({ c, active, onSelect }) {
  const items = [
    ['map', 'home-outline', 'Home'],
    ['dms', 'chatbubble-ellipses-outline', 'DMs'],
    ['conversations', 'chatbubbles-outline', 'Conversations'],
    ['profile', 'person-circle-outline', 'Profile'],
  ];
  return <View style={{ position: 'absolute', left: 15, right: 15, bottom: 8, minHeight: 58, padding: 5,
    borderRadius: 32, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: c.line, elevation: 12 }}>
    {items.map(([id, icon, label]) => {
      const selected = active === id;
      return <Pressable key={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
        onPress={() => onSelect(id)} style={{ flex: selected ? 1.65 : 1, minWidth: 0, height: 48, borderRadius: 25,
          backgroundColor: selected ? c.soft : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
        <Icon name={selected ? icon.replace('-outline', '') : icon} size={selected ? 20 : 21} color={selected ? c.primary : c.muted} />
        {selected && <T c={c} size={11} weight="medium" numberOfLines={1}>{label}</T>}
      </Pressable>;
    })}
  </View>;
}

export function ConversationListScreen({ c, topics, onBack, onOpen, onCreate }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  React.useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (searchOpen) {
        Keyboard.dismiss(); setQuery(''); setSearchOpen(false);
        return true;
      }
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [searchOpen, onBack]);
  const normalized = query.trim().toLowerCase();
  const results = normalized ? topics.filter(topic => [topic.title, topic.category, ...(topic.tags || [])]
    .join(' ').toLowerCase().includes(normalized)) : topics;
  const suggestions = topics.slice().sort((a, b) => (b.members?.length || 0) - (a.members?.length || 0)
    || (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 5);
  const displayedTopics = searchOpen && !normalized ? suggestions : results;
  const actions = <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Search topics"
      onPress={() => { setQuery(''); setSearchOpen(true); }}
      style={{ width: 42, height: 42, borderRadius: 22, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="search" color={c.primary} size={20} />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Create a conversation" onPress={onCreate}
      style={{ width: 42, height: 42, borderRadius: 22, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="add" color="#fff" size={24} />
    </Pressable>
  </View>;
  const searchHeader = searchOpen ? <View style={{ minHeight: 68, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to conversations" onPress={() => {
      Keyboard.dismiss(); setQuery(''); setSearchOpen(false);
    }} style={{ paddingVertical: 8 }}>
      <Icon name="chevron-back" color={c.text} size={27} />
    </Pressable>
    <View style={{ flex: 1, height: 44, borderRadius: 12, paddingLeft: 12, paddingRight: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: c.soft }}>
      <Icon name="search" color={c.muted} size={19} />
      <TextInput autoFocus value={query} onChangeText={setQuery} placeholder="Search topics"
        placeholderTextColor={c.muted} returnKeyType="search" accessibilityLabel="Search conversation topics"
        onSubmitEditing={() => Keyboard.dismiss()}
        style={{ flex: 1, height: 44, paddingHorizontal: 8, color: c.text, fontFamily: 'Poppins_400Regular' }} />
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Search conversations"
      onPress={() => Keyboard.dismiss()} style={{ paddingVertical: 10, paddingLeft: 2 }}>
      <T c={c} size={14} weight="medium" color={c.primary}>Search</T>
    </Pressable>
  </View> : null;
  return <Page c={c} title="Conversations" subtitle="Topics you can join" back={onBack} actions={actions} header={searchHeader}>
    <Content paddingBottom={100}>
      {searchOpen && !normalized && <T c={c} size={15} weight="bold">Top conversations</T>}
      {displayedTopics.length ? displayedTopics.map(topic => <Pressable key={topic.id} onPress={() => onOpen(topic.id)}>
        <Card c={c}>
          <T c={c} size={16} weight="medium">{topic.title}</T>
          <Note c={c}>{topic.category} · {topic.rating} · {topic.members.length} members</Note>
          {!!topic.messages?.length && <T c={c} size={13} color={c.muted} numberOfLines={2}>
            {topic.messages.at(-1).uri ? 'Voice note' : topic.messages.at(-1).text || 'Image'}
          </T>}
        </Card>
      </Pressable>) : <Card c={c}><T c={c} weight="medium">{normalized ? 'No matching topics' : 'No conversations to show'}</T>
        <Note c={c}>{normalized ? 'Try another search.' : 'Conversations near UNILAG will appear here.'}</Note></Card>}
    </Content>
  </Page>;
}

export function DmInboxScreen({ c, actor, dms, onBack, onResolve, onOpen }) {
  const incoming = dms.filter(dm => dm.dmStatus === 'pending' && dm.recipient === actor);
  const outgoing = dms.filter(dm => dm.dmStatus === 'pending' && dm.requester === actor);
  const active = dms.filter(dm => dm.dmStatus === 'active' && dm.members.includes(actor));
  return <Page c={c} title="Inbox" subtitle="Direct messages" back={onBack}>
    <Content paddingBottom={100}>
      {!!incoming.length && <T c={c} size={16} weight="bold">Message requests</T>}
      {incoming.map(dm => <Card key={dm.id} c={c}>
        <T c={c} weight="medium">{labelFor(dm.requester)}</T>
        <Note c={c} numberOfLines={2}>{dm.messages?.[0]?.text || 'Sent you a message request.'}</Note>
        <Note c={c}>Accept to move this conversation into your inbox.</Note>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Action c={c} label="Accept" onPress={() => onResolve(dm.id, true)} /></View>
          <View style={{ flex: 1 }}><Action c={c} secondary label="Decline" onPress={() => onResolve(dm.id, false)} /></View>
        </View>
      </Card>)}

      {!!active.length && <T c={c} size={16} weight="bold">Private chats</T>}
      {active.map(dm => <Pressable key={dm.id} onPress={() => onOpen(dm.id)}>
        <Card c={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="person" color={c.primary} size={20} />
          </View>
          <View style={{ flex: 1 }}><T c={c} weight="medium">{labelFor(dm.requester === actor ? dm.recipient : dm.requester)}</T>
            <Note c={c}>{dm.messages?.length ? (dm.messages.at(-1).uri ? 'Voice note' : dm.messages.at(-1).text || 'Image') : 'Start a private conversation'}</Note></View>
          <Icon name="chevron-forward" color={c.muted} size={17} />
        </Card>
      </Pressable>)}

      {!!outgoing.length && <T c={c} size={16} weight="bold">Sent requests</T>}
      {outgoing.map(dm => <Card key={dm.id} c={c}>
        <T c={c} weight="medium">Request to {labelFor(dm.recipient)} · pending</T>
        {!!dm.messages?.[0]?.text && <Note c={c} numberOfLines={2}>{dm.messages[0].text}</Note>}
      </Card>)}
    </Content>
  </Page>;
}

export function DmRequestComposeScreen({ c, recipientId, onBack, onSend }) {
  const [message, setMessage] = useState('');
  const recipient = labelFor(recipientId);
  return <Page c={c} title={`Message ${recipient}`} subtitle="This will appear as a message request" back={onBack}>
    <Content>
      <Card c={c} tint>
        <T c={c} weight="medium">Start a private conversation</T>
        <Note c={c}>Your first message goes to their DM requests. If they accept, the chat opens for both of you.</Note>
        <TextInput value={message} onChangeText={setMessage} placeholder="Write a message…" placeholderTextColor={c.muted}
          multiline maxLength={1000} accessibilityLabel="First direct message"
          style={{ minHeight: 100, maxHeight: 180, color: c.text, backgroundColor: c.bg, borderRadius: 16,
            padding: 14, textAlignVertical: 'top', fontFamily: 'Poppins_400Regular' }} />
        <Action c={c} label="Send message request" icon="send" disabled={!message.trim()} onPress={() => onSend(message.trim())} />
      </Card>
    </Content>
  </Page>;
}
