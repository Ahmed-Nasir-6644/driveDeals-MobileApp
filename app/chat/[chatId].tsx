import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  KeyboardEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BACKEND_URL = 'https://drive-deals-backend.vercel.app';

interface Message {
  id?: number;
  senderId: number;
  receiverId: number;
  text: string;
  created_at?: string;
}

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

export default function ChatScreen() {
  const router = useRouter();
  const { chatId } = useLocalSearchParams();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [userId, setUserId] = useState<number | null>(null);
  const [receiverId, setReceiverId] = useState<number | null>(null);
  const [receiverData, setReceiverData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const pollingIntervalRef = useRef<any>(null);
  const lastMessageCountRef = useRef(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Get logged-in user ID
  useEffect(() => {
    const fetchUserId = async () => {
      try {
        if (!user.token) {
          Alert.alert('Error', 'Not authenticated');
          router.back();
          return;
        }

        const res = await fetch(`${BACKEND_URL}/users/get-by-email?email=${user.email}`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        const userData = await res.json();
        setUserId(userData.id);
      } catch (err) {
        console.error('Error fetching user:', err);
        Alert.alert('Error', 'Failed to load user info');
      }
    };

    fetchUserId();
  }, [user.token, user.email]);

  // Parse receiver ID from chatId
  useEffect(() => {
    if (!userId || !chatId) return;
    const [id1, id2] = String(chatId).split('-').map(Number);
    const receiverId = id1 === userId ? id2 : id1;
    setReceiverId(receiverId);
  }, [chatId, userId]);

  // Fetch receiver data
  useEffect(() => {
    if (!receiverId) return;

    const fetchReceiverData = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/users/${receiverId}`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        const data = await res.json();
        setReceiverData(data);
      } catch (err) {
        console.error('Error fetching receiver:', err);
      }
    };

    fetchReceiverData();
  }, [receiverId, user.token]);

  // Load chat history
  useEffect(() => {
    if (!userId || !receiverId) return;

    const fetchHistory = async () => {
      try {
        const res = await fetch(
          `${BACKEND_URL}/chat/history?user1=${userId}&user2=${receiverId}`,
          { headers: { Authorization: `Bearer ${user.token}` } }
        );
        const msgs: Message[] = await res.json();
        setMessages(msgs);
        lastMessageCountRef.current = msgs.length;
      } catch (err) {
        console.error('Error fetching history:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [userId, receiverId, user.token]);

  // Polling setup for production
  useEffect(() => {
    if (!userId || !receiverId) return;

    const pollMessages = async () => {
      try {
        const res = await fetch(
          `${BACKEND_URL}/chat/history?user1=${userId}&user2=${receiverId}`,
          { headers: { Authorization: `Bearer ${user.token}` } }
        );
        const msgs: Message[] = await res.json();

        if (msgs.length > lastMessageCountRef.current) {
          setMessages(msgs);
          lastMessageCountRef.current = msgs.length;
          // Auto scroll to bottom
          setTimeout(() => {
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }, 100);
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    };

    // Start polling every 2 seconds
    pollingIntervalRef.current = setInterval(pollMessages, 2000);

    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    };
  }, [userId, receiverId, user.token]);

  // Auto scroll when messages change
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  // Track keyboard frame for a hard guarantee that input stays visible.
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (event: KeyboardEvent) => {
      setKeyboardHeight(event.endCoordinates.height);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 50);
    };

    const onHide = () => {
      setKeyboardHeight(0);
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const keyboardOffset = Math.max(0, keyboardHeight - insets.bottom);
  const composerOffset = keyboardOffset > 0 ? keyboardOffset + 30 : 0;

  // Send message
  const sendMessage = async () => {
    if (!userId || !receiverId || !input.trim()) return;

    const messageText = input;
    setInput('');

    // Optimistic update
    const optimisticMsg: Message = {
      senderId: userId,
      receiverId,
      text: messageText,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    lastMessageCountRef.current += 1;

    try {
      setSending(true);
      const res = await fetch(`${BACKEND_URL}/chat/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          senderId: userId,
          receiverId,
          text: messageText,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to send message');
      }
    } catch (err) {
      console.error('Error sending:', err);
      Alert.alert('Error', 'Failed to send message');
      // Remove optimistic message
      setMessages((prev) => prev.slice(0, -1));
      lastMessageCountRef.current -= 1;
      setInput(messageText);
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (dateString?: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const formatMessageDate = (dateString?: string): string => {
    if (!dateString) return '';

    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isSameDay = (left: Date, right: Date) =>
      left.getFullYear() === right.getFullYear() &&
      left.getMonth() === right.getMonth() &&
      left.getDate() === right.getDate();

    if (isSameDay(date, today)) return 'Today';
    if (isSameDay(date, yesterday)) return 'Yesterday';

    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getInitials = (firstName: string, lastName: string): string => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#d4ff3a" />
          <Text style={styles.loadingText}>Loading chat...</Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color="#d4ff3a" />
        </TouchableOpacity>
        <View style={styles.headerAvatar}>
          <Text style={styles.avatarText}>
            {receiverData
              ? getInitials(receiverData.first_name, receiverData.last_name)
              : '??'}
          </Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>
            {receiverData ? `${receiverData.first_name} ${receiverData.last_name}` : 'Loading...'}
          </Text>
          <Text style={styles.headerStatus}>Active now</Text>
        </View>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messageContainer}
        contentContainerStyle={[
          styles.messageContent,
          {
            paddingBottom: 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {messages.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>💬</Text>
            <Text style={styles.emptyText}>Start a conversation!</Text>
          </View>
        ) : (
          messages.map((msg, idx) => {
            const currentDate = msg.created_at ? new Date(msg.created_at) : null;
            const previousDate = idx > 0 && messages[idx - 1].created_at ? new Date(messages[idx - 1].created_at as string) : null;
            const showDateSeparator =
              !!currentDate &&
              (!previousDate ||
                currentDate.getFullYear() !== previousDate.getFullYear() ||
                currentDate.getMonth() !== previousDate.getMonth() ||
                currentDate.getDate() !== previousDate.getDate());

            return (
              <React.Fragment key={msg.id ?? idx}>
                {showDateSeparator && (
                  <View style={styles.dateSeparator}>
                    <Text style={styles.dateSeparatorText}>{formatMessageDate(msg.created_at)}</Text>
                  </View>
                )}
                <View
                  style={[
                    styles.messageWrapper,
                    msg.senderId === userId ? styles.sentWrapper : styles.receivedWrapper,
                  ]}
                >
                  <View
                    style={[
                      styles.message,
                      msg.senderId === userId ? styles.sentMessage : styles.receivedMessage,
                    ]}
                  >
                    <Text
                      style={[
                        styles.messageText,
                        msg.senderId === userId ? styles.sentMessageText : styles.receivedMessageText,
                      ]}
                    >
                      {msg.text}
                    </Text>
                  </View>
                  <Text style={styles.messageTime}>{formatMessageTime(msg.created_at)}</Text>
                </View>
              </React.Fragment>
            );
          })
        )}
      </ScrollView>

      {/* Input Area */}
      <View
        style={[
          styles.inputArea,
          {
            paddingBottom: Math.max(insets.bottom, 10),
            marginBottom: composerOffset,
          },
        ]}
      >
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#666"
          value={input}
          onChangeText={setInput}
          editable={!sending}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!input.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#0a0a0f" />
          ) : (
            <Ionicons name="send" size={20} color="#0a0a0f" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#ccc',
  },
  // Header
  header: {
    backgroundColor: '#1D3D47',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 20,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#d4ff3a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0a0a0f',
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  headerStatus: {
    fontSize: 12,
    color: '#d4ff3a',
    marginTop: 2,
  },
  // Messages
  messageContainer: {
    flex: 1,
  },
  messageContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    fontWeight: '600',
  },
  messageWrapper: {
    marginBottom: 12,
    flexDirection: 'column',
  },
  dateSeparator: {
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#16171f',
    borderWidth: 1,
    borderColor: '#222',
    marginBottom: 12,
  },
  dateSeparatorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#999',
  },
  sentWrapper: {
    alignItems: 'flex-end',
  },
  receivedWrapper: {
    alignItems: 'flex-start',
  },
  message: {
    maxWidth: '85%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  sentMessage: {
    backgroundColor: '#d4ff3a',
  },
  receivedMessage: {
    backgroundColor: '#1d202b',
    color: '#cbd5e1',
    borderWidth: 1,
    borderColor: '#222',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  sentMessageText: {
    color: '#0a0a0f',
  },
  receivedMessageText: {
    color: '#ccc',
  },
  messageTime: {
    fontSize: 11,
    color: '#666',
    marginTop: 4,
    marginHorizontal: 4,
  },
  // Input
  inputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#222',
    backgroundColor: '#0a0a0f',
  },
  input: {
    flex: 1,
    backgroundColor: '#16171f',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: '#fff',
    fontSize: 14,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#d4ff3a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
