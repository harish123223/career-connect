import {resolveImageUrl} from '../../utils/imageUrl';
// ChatWidget.jsx
// This is the floating chat box that appears on every page.
// It has two views:
//   1. Contacts list  - shows who you can chat with
//   2. Conversation   - shows messages between you and one person

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { chatAPI } from '../../services/api';
import styles from './ChatWidget.module.css';

// Helper: if image is a local server path, add the server URL in front
// If it already starts with "http" (like Google photos), leave it as is
function getImageUrl(src) {
  if (!src) return null;
  if (src.startsWith('http')) return src;
  return resolveImageUrl(src);
}

// Helper: format a date into "HH:MM" time string
function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ─────────────────────────────────────────────────────────────
// CONTACTS LIST
// Shows all the people this user can chat with
// ─────────────────────────────────────────────────────────────
function ContactsList({ onSelectContact }) {
  const { isOnline, contactUnread } = useChat();

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');

  // Load contacts from the server when this component first shows
  useEffect(() => {
    chatAPI.getContacts()
      .then(({ data }) => setContacts(data.contacts || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Filter contacts by search text
  const filteredContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <p className={styles.centerMsg}>Loading...</p>;

  return (
    <div className={styles.contactsPanel}>

      {/* Search box */}
      <div className={styles.searchWrap}>
        <input
          className={styles.searchInput}
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Contact list */}
      {filteredContacts.length === 0 ? (
        <p className={styles.centerMsg}>No contacts found</p>
      ) : (
        <ul className={styles.contactList}>
          {filteredContacts.map((contact) => {

            // Show unread badge: use live count from socket, or fallback to server count
            const unreadCount = contactUnread[contact._id] ?? contact.unread ?? 0;

            return (
              <li
                key={contact._id}
                className={styles.contactItem}
                onClick={() => onSelectContact(contact)}
              >
                {/* Avatar circle with initials or photo */}
                <div className={styles.avatar} style={{ width: 40, height: 40, fontSize: 15 }}>
                  {getImageUrl(contact.profileImage)
                    ? <img src={getImageUrl(contact.profileImage)} alt={contact.name} />
                    : contact.name.slice(0, 2).toUpperCase()
                  }
                  {/* Green dot if online */}
                  {isOnline(contact._id) && <span className={styles.onlineDot} />}
                </div>

                {/* Name and role */}
                <div className={styles.contactInfo}>
                  <span className={styles.contactName}>{contact.name}</span>
                  <span className={styles.contactSub}>
                    {contact.role === 'jobseeker' ? 'Job Seeker' : 'Recruiter'}
                  </span>
                </div>

                {/* Red badge showing unread message count */}
                {unreadCount > 0 && (
                  <span className={styles.unreadBadge}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// CONVERSATION
// Shows the chat between the logged-in user and one contact
// ─────────────────────────────────────────────────────────────
function Conversation({ contact, onBack }) {
  const { user } = useAuth();
  const { messages, setMessages, sendMessage, emitTypingStart, emitTypingStop, typingFrom, markRead, isOnline } = useChat();

  const [inputText, setInputText] = useState('');
  const [loading, setLoading]     = useState(true);
  const bottomRef                 = useRef(null);       // ref to scroll to bottom
  const typingTimer               = useRef(null);       // timer for typing indicator
  const firstLoad                 = useRef(false);      // track if we already scrolled on first load

  // Load chat history when this conversation opens
  useEffect(() => {
    firstLoad.current = false;
    setLoading(true);
    chatAPI.getHistory(contact._id)
      .then(({ data }) => {
        setMessages(data.messages || []);
        markRead(contact._id); // mark all messages from this contact as read
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [contact._id,setMessages,markRead]);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    if (loading) return;
    if (!firstLoad.current) {
      // First time: jump instantly so user sees latest message right away
      bottomRef.current?.scrollIntoView({ behavior: 'instant' });
      firstLoad.current = true;
    } else {
      // New message received: smooth scroll
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  // Send message when user clicks Send or presses Enter
  function handleSend() {
    if (!inputText.trim()) return;
    sendMessage(inputText.trim());
    setInputText('');
    emitTypingStop();
  }

  // Allow Enter key to send (Shift+Enter adds a new line)
  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // Tell the other person you are typing, then stop after 1.5 seconds of no typing
  function handleInputChange(e) {
    setInputText(e.target.value);
    emitTypingStart();
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(emitTypingStop, 1500);
  }

  // Only show messages between me and this contact (filter out others)
  const convoMessages = messages.filter((m) => {
    const senderId   = String(m.sender?._id   || m.sender);
    const receiverId = String(m.receiver?._id || m.receiver);
    const myId       = String(user?._id);
    const contactId  = String(contact._id);
    return (
      (senderId === myId && receiverId === contactId) ||
      (senderId === contactId && receiverId === myId)
    );
  });

  return (
    <div className={styles.convoPanel}>

      {/* Header: back button + contact info */}
      <div className={styles.convoHeader}>
        <button className={styles.backBtn} onClick={onBack}>←</button>

        {/* Contact avatar */}
        <div className={styles.avatar} style={{ width: 34, height: 34, fontSize: 13 }}>
          {getImageUrl(contact.profileImage)
            ? <img src={getImageUrl(contact.profileImage)} alt={contact.name} />
            : contact.name.slice(0, 2).toUpperCase()
          }
          {isOnline(contact._id) && <span className={styles.onlineDot} />}
        </div>

        {/* Contact name and online status */}
        <div className={styles.convoHeaderInfo}>
          <span className={styles.convoName}>{contact.name}</span>
          <span className={styles.convoStatus}>
            {isOnline(contact._id) ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Messages area */}
      <div className={styles.messageList}>
        {loading ? (
          <p className={styles.centerMsg}>Loading messages...</p>
        ) : convoMessages.length === 0 ? (
          <p className={styles.centerMsg}>No messages yet. Say hello! 👋</p>
        ) : (
          convoMessages.map((message) => {
            const isMine = String(message.sender?._id || message.sender) === String(user?._id);
            return (
              <div
                key={message._id}
                className={`${styles.messageBubble} ${isMine ? styles.mine : styles.theirs}`}
              >
                <p>{message.content}</p>
                <span className={styles.msgTime}>{formatTime(message.createdAt)}</span>
              </div>
            );
          })
        )}

        {/* Typing indicator - shows animated dots when other person is typing */}
        {typingFrom === String(contact._id) && (
          <div className={`${styles.messageBubble} ${styles.theirs} ${styles.typingBubble}`}>
            <span className={styles.typingDots}>
              <span /><span /><span />
            </span>
          </div>
        )}

        {/* Invisible div at the bottom - used for scrolling to latest message */}
        <div ref={bottomRef} />
      </div>

      {/* Input area: text box + send button */}
      <div className={styles.inputRow}>
        <textarea
          className={styles.msgInput}
          placeholder="Type a message..."
          value={inputText}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          rows={1}
        />
        <button
          className={styles.sendBtn}
          onClick={handleSend}
          disabled={!inputText.trim()}
        >
          ➤
        </button>
      </div>

    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// CHAT WIDGET (Main component)
// The floating chat button and panel rendered on every page
// ─────────────────────────────────────────────────────────────
function ChatWidget() {
  const { isAuthenticated, user } = useAuth();
  const { isOpen, toggleOpen, totalUnread, activeContact, openChat, closeChat } = useChat();

  // Don't show the chat button if user is not logged in
  if (!isAuthenticated) return null;

  return (
    <div className={styles.widget}>

      {/* Floating chat button (bottom right corner) */}
      <button
        className={`${styles.fab} ${isOpen ? styles.fabOpen : ''}`}
        onClick={toggleOpen}
        aria-label="Open chat"
      >
        {/* Show X when open, chat emoji when closed */}
        {isOpen ? '✕' : '💬'}

        {/* Red badge showing total unread messages */}
        {!isOpen && totalUnread > 0 && (
          <span className={styles.fabBadge}>
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
      </button>

      {/* Chat panel - only shown when isOpen is true */}
      {isOpen && (
        <div className={styles.panel}>

          {/* Panel header */}
          <div className={styles.panelHeader}>
            <span>
              {activeContact
                ? 'Chat'
                : user?.role === 'recruiter' || user?.role === 'admin'
                  ? 'Message a Job Seeker'
                  : 'Messages'}
            </span>
            <button
              className={styles.closeBtn}
              onClick={activeContact ? closeChat : toggleOpen}
            >
              ✕
            </button>
          </div>

          {/* Show conversation if a contact is selected, otherwise show contacts list */}
          {activeContact
            ? <Conversation contact={activeContact} onBack={() => openChat(null)} />
            : <ContactsList onSelectContact={openChat} />
          }

        </div>
      )}

    </div>
  );
}

export default ChatWidget;
