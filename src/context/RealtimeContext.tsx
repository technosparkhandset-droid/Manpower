import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import { ChatConversation, ChatMessage } from '../types';

export interface GuestIdentity {
  guestId: string;
  guestName: string;
}

export function ensureGuestIdentity(): GuestIdentity {
  let guestId = localStorage.getItem('guestId') || '';
  if (!guestId || !guestId.startsWith('guest_')) {
    guestId = `guest_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    localStorage.setItem('guestId', guestId);
  }
  const guestName = localStorage.getItem('guestName') || '';
  return { guestId, guestName };
}

export function setStoredGuestName(name: string) {
  const clean = name.trim();
  if (clean) {
    localStorage.setItem('guestName', clean);
  }
}

export function getActorHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = localStorage.getItem('authToken');
  const { guestId, guestName } = ensureGuestIdentity();
  const headers: Record<string, string> = {
    ...extra,
    'x-guest-id': guestId,
  };
  if (guestName) {
    headers['x-guest-name'] = guestName;
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

type ChatMessageListener = (msg: ChatMessage, conversation?: ChatConversation) => void;
type ChatPermissionListener = (conversation: ChatConversation) => void;
type OrderListener = (order: any) => void;

interface RealtimeContextValue {
  liveVisitors: number;
  connected: boolean;
  unreadChatCount: number;
  refreshChats: () => Promise<void>;
  subscribeChatMessages: (listener: ChatMessageListener) => () => void;
  subscribeChatPermission: (listener: ChatPermissionListener) => () => void;
  subscribeOrderUpdates: (listener: OrderListener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  liveVisitors: 0,
  connected: false,
  unreadChatCount: 0,
  refreshChats: async () => {},
  subscribeChatMessages: () => () => {},
  subscribeChatPermission: () => () => {},
  subscribeOrderUpdates: () => () => {},
});

export const useRealtime = () => useContext(RealtimeContext);

export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [liveVisitors, setLiveVisitors] = useState<number>(0);
  const [connected, setConnected] = useState<boolean>(false);
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const chatListenersRef = useRef<Set<ChatMessageListener>>(new Set());
  const chatPermListenersRef = useRef<Set<ChatPermissionListener>>(new Set());
  const orderListenersRef = useRef<Set<OrderListener>>(new Set());

  const refreshChats = useCallback(async () => {
    try {
      const res = await fetch('/api/chats', {
        headers: getActorHeaders(),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const actorId: string = data.actorId || ensureGuestIdentity().guestId;
        const unread = (data.data as ChatConversation[]).reduce((sum, conv) => {
          return sum + (conv.unreadCount?.[actorId] || 0);
        }, 0);
        setUnreadChatCount(unread);
      }
    } catch {
      // ignore network error
    }
  }, []);

  const subscribeChatMessages = useCallback((listener: ChatMessageListener) => {
    chatListenersRef.current.add(listener);
    return () => {
      chatListenersRef.current.delete(listener);
    };
  }, []);

  const subscribeChatPermission = useCallback((listener: ChatPermissionListener) => {
    chatPermListenersRef.current.add(listener);
    return () => {
      chatPermListenersRef.current.delete(listener);
    };
  }, []);

  const subscribeOrderUpdates = useCallback((listener: OrderListener) => {
    orderListenersRef.current.add(listener);
    return () => {
      orderListenersRef.current.delete(listener);
    };
  }, []);

  const sendWsAuth = useCallback((ws: WebSocket) => {
    if (ws.readyState !== WebSocket.OPEN) return;
    const token = localStorage.getItem('authToken') || undefined;
    const { guestId } = ensureGuestIdentity();
    ws.send(JSON.stringify({ type: 'auth', token, guestId }));
  }, []);

  useEffect(() => {
    ensureGuestIdentity();
    refreshChats();

    let isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        sendWsAuth(ws);
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'live:count' && typeof payload.count === 'number') {
            setLiveVisitors(payload.count);
          } else if (payload.type === 'stats:liveVisitors' && typeof payload.liveVisitors === 'number') {
            setLiveVisitors(payload.liveVisitors);
          } else if (payload.type === 'auth:ack' && typeof payload.liveVisitors === 'number') {
            setLiveVisitors(payload.liveVisitors);
          } else if (payload.type === 'chat:message' && payload.message) {
            const msg: ChatMessage = payload.message;
            const conv: ChatConversation | undefined = payload.conversation;
            chatListenersRef.current.forEach((cb) => cb(msg, conv));
            refreshChats();
          } else if (payload.type === 'chat:permission_updated' && payload.conversation) {
            chatPermListenersRef.current.forEach((cb) => cb(payload.conversation));
          } else if (
            (payload.type === 'order:created' || payload.type === 'order:updated') &&
            payload.order
          ) {
            orderListenersRef.current.forEach((cb) => cb(payload.order));
          }
        } catch {
          // ignore invalid ws payload
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!isUnmounted) {
          reconnectTimerRef.current = window.setTimeout(connect, 3500);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    const handleAuthChanged = () => {
      if (wsRef.current) {
        sendWsAuth(wsRef.current);
      }
      refreshChats();
    };

    window.addEventListener('auth-changed', handleAuthChanged);
    window.addEventListener('storage', handleAuthChanged);

    return () => {
      isUnmounted = true;
      window.removeEventListener('auth-changed', handleAuthChanged);
      window.removeEventListener('storage', handleAuthChanged);
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [refreshChats, sendWsAuth]);

  return (
    <RealtimeContext.Provider
      value={{
        liveVisitors,
        connected,
        unreadChatCount,
        refreshChats,
        subscribeChatMessages,
        subscribeChatPermission,
        subscribeOrderUpdates,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
};
