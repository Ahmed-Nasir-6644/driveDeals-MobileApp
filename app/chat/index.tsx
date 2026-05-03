import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

const BACKEND_URL = 'https://drive-deals-backend.vercel.app';
const { width } = Dimensions.get('window');

interface Chat {
  chatId: string;
  otherUserId: number;
  otherUserName: string;
  otherUserInitials: string;
  last_message: string;
  updated_at: string;
  unread?: boolean;
}

interface Message {
  id: number;
  senderId: number;
  receiverId: number;
  text: string;
  created_at: string;
  senderEmail: string;
  receiverEmail: string;
}

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

export default function ChatListScreen() {
  const router = useRouter();
  const { user, isLoggedIn } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userCache, setUserCache] = useState<Record<number, User>>({});

  // Utility function to format relative time
  const getRelativeTime = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch (error) {
      return 'Unknown';
    }
  };

  // Utility function to get initials
  const getInitials = (firstName: string, lastName: string): string => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  // Fetch user by ID
  const fetchUserData = async (userId: number): Promise<User | null> => {
    if (userCache[userId]) {
      return userCache[userId];
    }

    try {
      const res = await fetch(`${BACKEND_URL}/users/${userId}`);
      const userData: User = await res.json();
      setUserCache((prev) => ({ ...prev, [userId]: userData }));
      return userData;
    } catch (err) {
      console.error(`Error fetching user ${userId}:`, err);
      return null;
    }
  };

  // Get logged-in user ID
  useEffect(() => {
    if (!user.email) return;
    setLoading(true);
    fetch(`${BACKEND_URL}/users/get-by-email?email=${user.email}`)
      .then((res) => res.json())
      .then((data) => {
        setUserId(data.id);
        setUserCache((prev) => ({ ...prev, [data.id]: data }));
      })
      .catch((err) => {
        console.error('Error fetching user ID:', err);
        setError('Failed to load user info');
        setLoading(false);
      });
  }, [user.email]);

  // Fetch chats (based on web version logic)
  useEffect(() => {
    if (!userId) return;

    fetch(`${BACKEND_URL}/chat/user-chats?userId=${userId}`)
      .then((res) => res.json())
      .then(async (messages: Message[]) => {
        const convMap: Record<number, Message> = {};

        // Group messages by conversation, keeping the most recent one
        messages.forEach((msg) => {
          const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;

          if (!convMap[otherUserId] || new Date(msg.created_at) > new Date(convMap[otherUserId].created_at)) {
            convMap[otherUserId] = msg;
          }
        });

        // Fetch user data for all other users in chats
        const userIds = Object.keys(convMap).map(Number);
        const promises = userIds.map((id) => fetchUserData(id));
        const usersData = await Promise.all(promises);

        // Build chat list
        const chatList: Chat[] = Object.entries(convMap).map(([otherUserId, msg], index) => {
          const userData = usersData[index];
          const fullName = userData
            ? `${userData.first_name} ${userData.last_name}`
            : msg.senderId === userId
            ? msg.receiverEmail
            : msg.senderEmail;
          const initials = userData ? getInitials(userData.first_name, userData.last_name) : '??';

          return {
            chatId: `${Math.min(userId, Number(otherUserId))}-${Math.max(userId, Number(otherUserId))}`,
            otherUserId: Number(otherUserId),
            otherUserName: fullName,
            otherUserInitials: initials,
            last_message: msg.text,
            updated_at: msg.created_at,
            unread: msg.senderId !== userId,
          };
        });

        // Sort by most recent message first
        chatList.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
        setChats(chatList);

        if (chatList.length === 0) {
          setError('No conversations yet. Start a new chat by browsing cars and connecting with sellers!');
        } else {
          setError('');
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching chats:', err);
        setError('Failed to load conversations. Please try again.');
        setLoading(false);
      });
  }, [userId]);

  const handleSelectConversation = (chat: Chat) => {
    router.push({
      pathname: '/chat/[chatId]',
      params: { chatId: chat.chatId },
    });
  };

  // Refresh conversations when screen is focused
  useFocusEffect(
    useCallback(() => {
      if (userId) {
        // Re-fetch chats when returning to screen
        fetch(`${BACKEND_URL}/chat/user-chats?userId=${userId}`)
          .then((res) => res.json())
          .then(async (messages: Message[]) => {
            const convMap: Record<number, Message> = {};

            messages.forEach((msg) => {
              const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;
              if (!convMap[otherUserId] || new Date(msg.created_at) > new Date(convMap[otherUserId].created_at)) {
                convMap[otherUserId] = msg;
              }
            });

            const userIds = Object.keys(convMap).map(Number);
            const promises = userIds.map((id) => fetchUserData(id));
            const usersData = await Promise.all(promises);

            const chatList: Chat[] = Object.entries(convMap).map(([otherUserId, msg], index) => {
              const userData = usersData[index];
              const fullName = userData
                ? `${userData.first_name} ${userData.last_name}`
                : msg.senderId === userId
                ? msg.receiverEmail
                : msg.senderEmail;
              const initials = userData ? getInitials(userData.first_name, userData.last_name) : '??';

              return {
                chatId: `${Math.min(userId, Number(otherUserId))}-${Math.max(userId, Number(otherUserId))}`,
                otherUserId: Number(otherUserId),
                otherUserName: fullName,
                otherUserInitials: initials,
                last_message: msg.text,
                updated_at: msg.created_at,
                unread: msg.senderId !== userId,
              };
            });

            chatList.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
            setChats(chatList);
          })
          .catch((err) => console.error('Error refreshing chats:', err));
      }
    }, [userId])
  );

  if (!user.email || loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Messages</Text>
          <Text style={styles.headerSubtitle}>Chat with buyers and sellers</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#d4ff3a" />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Messages</Text>
          <Text style={styles.headerSubtitle}>
            {chats.length} {chats.length === 1 ? 'conversation' : 'conversations'}
          </Text>
        </View>
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="information-circle" size={20} color="#d4ff3a" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Chat List */}
      <FlatList
        data={chats}
        keyExtractor={(item) => item.chatId}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.chatCard}
            onPress={() => handleSelectConversation(item)}
            activeOpacity={0.7}
          >
            {/* Avatar */}
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.otherUserInitials}</Text>
            </View>

            {/* Content */}
            <View style={styles.cardContent}>
              <View style={styles.cardHeader}>
                <Text style={styles.userName}>{item.otherUserName}</Text>
                <Text style={styles.timeText}>{getRelativeTime(item.updated_at)}</Text>
              </View>
              <Text style={styles.lastMessage} numberOfLines={1}>
                {item.last_message}
              </Text>
            </View>

            {/* Unread Indicator */}
            {item.unread && <View style={styles.unreadIndicator} />}
          </TouchableOpacity>
        )}
        scrollEnabled={true}
        contentContainerStyle={chats.length === 0 ? styles.emptyListContent : {}}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyTitle}>No conversations yet</Text>
              <Text style={styles.emptySubtitle}>
                Start chatting with buyers and sellers to see your conversations here
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: '#0a0a0f',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#f4f4f7',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  refreshBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(212, 255, 58, 0.08)',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(212, 255, 58, 0.1)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#d4ff3a',
  },
  errorText: {
    fontSize: 13,
    color: '#d4ff3a',
    marginLeft: 10,
    flex: 1,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#d4ff3a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0a0a0f',
  },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ff3355',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0a0a0f',
  },
  unreadText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  contentContainer: {
    flex: 1,
  },
  cardContent: {
    flex: 1,
    marginRight: 10,
    paddingLeft:10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#f4f4f7',
    flex: 1,
  },
  timeText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
  },
  lastMessage: {
    fontSize: 13,
    color: '#999',
  },
  unreadIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ff3355',
    marginLeft: 8,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f4f4f7',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#d4ff3a',
  },
});
