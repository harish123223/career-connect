import {demoRole,demoSend} from '../services/demo';
// src/context/ChatContext.jsx
import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { chatAPI } from '../services/api';

const ChatContext = createContext(null);

import {SERVER_URL as SOCKET_URL} from '../config/network';

export const ChatProvider = ({ children }) => {
  const { isAuthenticated, token, user } = useAuth();
  const socketRef = useRef(null);

  const [isOpen,        setIsOpen]        = useState(false);
  const [activeContact, setActiveContact] = useState(null);
  const [messages,      setMessages]      = useState([]);
  const [onlineUsers,   setOnlineUsers]   = useState([]);
  const [typingFrom,    setTypingFrom]    = useState(null);
  const [totalUnread,   setTotalUnread]   = useState(0);
  // Per-contact unread counts: { contactId: count }
  const [contactUnread, setContactUnread] = useState({});

  // ── Fetch real unread count from server on login/mount ─────────────────
  useEffect(() => {
    if (!isAuthenticated) {
      setTotalUnread(0);
      setContactUnread({});
      return;
    }
    chatAPI.getUnreadCount()
      .then(({ data }) => {
        setTotalUnread(data.count || 0);
        if (data.perContact) setContactUnread(data.perContact);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  // ── Connect / disconnect socket when auth changes ───────────────────────
  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('💬 Chat socket connected');
    });

    socket.on('online_users', (users) => {
      setOnlineUsers(users);
    });

    socket.on('receive_message', (message) => {
      const senderId = String(message.sender?._id || message.sender);
      const myId     = String(user?._id);

      // Add to messages if in active convo
      setMessages((prev) => {
        if (prev.find((m) => m._id === message._id)) return prev;
        return [...prev, message];
      });

      // If the message is FROM someone else (not my own echo)
      if (senderId !== myId) {
        // Check if panel is open AND this convo is active
        setActiveContact((current) => {
          const isActiveConvo = current && String(current._id) === senderId;
          if (!isActiveConvo) {
            // Increment total badge
            setTotalUnread((n) => n + 1);
            // Increment per-contact badge
            setContactUnread((prev) => ({
              ...prev,
              [senderId]: (prev[senderId] || 0) + 1,
            }));
          }
          return current;
        });
      }
    });

    socket.on('typing_start', ({ senderId }) => {
      setTypingFrom(senderId);
    });

    socket.on('typing_stop', ({ senderId }) => {
      setTypingFrom((cur) => (cur === senderId ? null : cur));
    });

    socket.on('chat_error', ({ message: msg }) => {
      console.error('Chat error:', msg);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token, user?._id]);

  // ── Open chat with a specific contact ──────────────────────────────────
  const openChat = useCallback((contact) => {
    if (!contact) {
      setActiveContact(null);
      setMessages([]);
      return;
    }
    setActiveContact(contact);
    setMessages([]);
    setIsOpen(true);
  }, []);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    setActiveContact(null);
    setMessages([]);
  }, []);

  const toggleOpen = useCallback(() => {
    setIsOpen((v) => {
      if (v) {
        // closing
        setActiveContact(null);
        setMessages([]);
      }
      return !v;
    });
  }, []);

  // ── Send a message via socket ───────────────────────────────────────────
  const sendMessage = useCallback((content) => {
    if (demoRole && activeContact && content.trim()) {
      const message = demoSend(activeContact._id,content.trim());
      setMessages(prev => [...prev,message]);
      return;
    }
    if (!socketRef.current || !activeContact || !content.trim()) return;
    socketRef.current.emit('send_message', {
      receiverId: activeContact._id,
      content,
    });
  }, [activeContact]);

  // ── Typing indicators ───────────────────────────────────────────────────
  const emitTypingStart = useCallback(() => {
    if (!socketRef.current || !activeContact) return;
    socketRef.current.emit('typing_start', { receiverId: activeContact._id });
  }, [activeContact]);

  const emitTypingStop = useCallback(() => {
    if (!socketRef.current || !activeContact) return;
    socketRef.current.emit('typing_stop', { receiverId: activeContact._id });
  }, [activeContact]);

  // ── Mark all messages from a contact as read ────────────────────────────
  const markRead = useCallback((senderId) => {
    if (!socketRef.current) return;
    socketRef.current.emit('mark_read', { senderId });
    // Subtract that contact's exact unread count from total
    setContactUnread((prev) => {
      const count = prev[senderId] || 0;
      setTotalUnread((n) => Math.max(0, n - count));
      return { ...prev, [senderId]: 0 };
    });
  }, []);

  const isOnline = useCallback((userId) => {
    return onlineUsers.includes(String(userId));
  }, [onlineUsers]);

  return (
    <ChatContext.Provider value={{
      isOpen, activeContact, messages, onlineUsers, typingFrom,
      totalUnread, contactUnread,
      openChat, closeChat, toggleOpen, sendMessage,
      emitTypingStart, emitTypingStop, markRead, isOnline,
      setMessages, setTotalUnread,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
};

export default ChatContext;
