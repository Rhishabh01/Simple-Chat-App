// Using Firebase V9 Modular SDK via CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getDatabase, 
    ref, 
    push, 
    onChildAdded, 
    serverTimestamp, 
    onValue, 
    set, 
    onDisconnect 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// ==========================================
// FIREBASE CONFIGURATION
// ==========================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Check if user has set up Firebase yet
const isDemoMode = firebaseConfig.apiKey === "YOUR_API_KEY";

let app, db, messagesRef, connectionsRef, typingRef, connectedRef;

// Only initialize Firebase if configured
if (!isDemoMode) {
    app = initializeApp(firebaseConfig);
    db = getDatabase(app);
    messagesRef = ref(db, 'messages');
    connectionsRef = ref(db, 'connections');
    typingRef = ref(db, 'typing');
    connectedRef = ref(db, '.info/connected');
}

// ==========================================
// DOM ELEMENTS SELECTION
// ==========================================
const loginModal = document.getElementById('login-modal');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username-input');

const chatApp = document.getElementById('chat-app');
const chatMessages = document.getElementById('chat-messages');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const onlineCountNumber = document.getElementById('count-number');
const typingIndicator = document.getElementById('typing-indicator');

const emojiBtn = document.getElementById('emoji-btn');
const emojiPicker = document.getElementById('emoji-picker');

// ==========================================
// APPLICATION STATE
// ==========================================
let currentUser = '';
let isTyping = false;
let typingTimeout = null;
let isInitialLoad = true;

// Demo Mode variables (Allows cross-tab chat without a backend)
const demoChannel = new BroadcastChannel('chat_demo_channel');
let demoOnlineCount = 1;

// ==========================================
// INITIALIZATION
// ==========================================
function init() {
    if (isDemoMode) {
        console.warn("Running in Local Demo Mode (Firebase not configured)");
    }

    // Always ask for a username for easier testing
    // const savedUser = localStorage.getItem('chatUsername');
    // if (savedUser) {
    //     currentUser = savedUser;
    //     showChatApp();
    // } else {
        usernameInput.focus();
    // }
    
    document.documentElement.setAttribute('data-theme', 'dark');
}

// ==========================================
// EVENT LISTENERS
// ==========================================
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    
    if (username.length >= 3) {
        currentUser = username;
        localStorage.setItem('chatUsername', currentUser);
        showChatApp();
    }
});


messageInput.addEventListener('input', () => {
    sendBtn.disabled = messageInput.value.trim().length === 0;
    
    if (!isTyping && currentUser) {
        isTyping = true;
        if (!isDemoMode) {
            set(ref(db, `typing/${currentUser}`), true);
        } else {
            demoChannel.postMessage({ type: 'typing', user: currentUser, isTyping: true });
        }
    }
    
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        isTyping = false;
        if (currentUser) {
            if (!isDemoMode) {
                set(ref(db, `typing/${currentUser}`), null);
            } else {
                demoChannel.postMessage({ type: 'typing', user: currentUser, isTyping: false });
            }
        }
    }, 1500);
});

messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    
    if (text && currentUser) {
        isTyping = false;
        clearTimeout(typingTimeout);
        
        if (!isDemoMode) {
            set(ref(db, `typing/${currentUser}`), null);
            push(messagesRef, {
                user: currentUser,
                text: text,
                timestamp: serverTimestamp()
            });
        } else {
            // Demo mode handles the message locally
            demoChannel.postMessage({ type: 'typing', user: currentUser, isTyping: false });
            const msg = { user: currentUser, text: text, timestamp: Date.now() };
            displayMessage(msg); // Render on self immediately
            demoChannel.postMessage({ type: 'message', data: msg }); // Push to other tabs
        }
        
        messageInput.value = '';
        sendBtn.disabled = true;
        messageInput.focus();
    }
});

if (emojiBtn) {
    emojiBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        emojiPicker.classList.toggle('show');
    });
}

if (emojiPicker) {
    emojiPicker.addEventListener('click', (e) => {
        if (e.target.classList.contains('emoji-item')) {
            const emoji = e.target.textContent;
            messageInput.value += emoji;
            sendBtn.disabled = false;
            emojiPicker.classList.remove('show');
            messageInput.focus();
        }
    });
}

document.addEventListener('click', (e) => {
    if (emojiPicker && emojiPicker.classList.contains('show') && e.target !== emojiBtn && !emojiPicker.contains(e.target)) {
        emojiPicker.classList.remove('show');
    }
});

// ==========================================
// HELPER FUNCTIONS
// ==========================================
function showChatApp() {
    loginModal.classList.add('hidden');
    chatApp.classList.remove('hidden');
    messageInput.focus();
    
    setupPresence();
    listenForMessages();
    listenForTyping();
}



function setupPresence() {
    if (!isDemoMode) {
        const myConnectionRef = push(connectionsRef);
        onValue(connectedRef, (snap) => {
            if (snap.val() === true) {
                set(myConnectionRef, true);
                onDisconnect(myConnectionRef).remove();
                onDisconnect(ref(db, `typing/${currentUser}`)).remove();
            }
        });
        onValue(connectionsRef, (snap) => {
            onlineCountNumber.textContent = snap.size || 0;
        });
    } else {
        // Mock presence for demo
        demoChannel.postMessage({ type: 'join' });
        demoChannel.addEventListener('message', (e) => {
            if (e.data.type === 'join') {
                demoOnlineCount++;
                onlineCountNumber.textContent = demoOnlineCount;
                demoChannel.postMessage({ type: 'sync_count', count: demoOnlineCount });
            } else if (e.data.type === 'sync_count') {
                demoOnlineCount = Math.max(demoOnlineCount, e.data.count);
                onlineCountNumber.textContent = demoOnlineCount;
            } else if (e.data.type === 'leave') {
                demoOnlineCount = Math.max(1, demoOnlineCount - 1);
                onlineCountNumber.textContent = demoOnlineCount;
            }
        });
        window.addEventListener('beforeunload', () => {
            demoChannel.postMessage({ type: 'leave' });
        });
    }
}

function listenForMessages() {
    if (!isDemoMode) {
        onChildAdded(messagesRef, (snapshot) => {
            const message = snapshot.val();
            displayMessage(message);
        });
        setTimeout(() => { isInitialLoad = false; }, 1500);
    } else {
        // Mock receive from other tabs
        demoChannel.addEventListener('message', (e) => {
            if (e.data.type === 'message') {
                displayMessage(e.data.data);
            }
        });
    }
}

function displayMessage(message) {
    const messageWrapper = document.createElement('div');
    const isMe = message.user === currentUser;
    
    messageWrapper.classList.add('message-wrapper');
    messageWrapper.classList.add(isMe ? 'sent' : 'received');
    
    const timeString = message.timestamp 
        ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
        : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    messageWrapper.innerHTML = `
        <div class="message-info">
            <span class="user">${isMe ? 'You' : escapeHTML(message.user)}</span>
            <span class="time">${timeString}</span>
        </div>
        <div class="message-bubble">${escapeHTML(message.text)}</div>
    `;
    
    chatMessages.appendChild(messageWrapper);
    scrollToBottom();
}

let activeTypists = new Set();
function listenForTyping() {
    if (!isDemoMode) {
        onValue(typingRef, (snapshot) => {
            const typists = [];
            snapshot.forEach((child) => {
                if (child.key !== currentUser && child.val() === true) {
                    typists.push(child.key);
                }
            });
            updateTypingUI(typists);
        });
    } else {
        demoChannel.addEventListener('message', (e) => {
            if (e.data.type === 'typing') {
                if (e.data.user === currentUser) return;
                if (e.data.isTyping) activeTypists.add(e.data.user);
                else activeTypists.delete(e.data.user);
                updateTypingUI(Array.from(activeTypists));
            }
        });
    }
}

function updateTypingUI(typists) {
    if (typists.length > 0) {
        let text = '';
        if (typists.length === 1) text = `${typists[0]} is typing...`;
        else if (typists.length === 2) text = `${typists[0]} and ${typists[1]} are typing...`;
        else text = `Multiple people are typing...`;
        typingIndicator.querySelector('span').textContent = text;
        typingIndicator.classList.remove('hidden');
        scrollToBottom();
    } else {
        typingIndicator.classList.add('hidden');
    }
}

function scrollToBottom() {
    setTimeout(() => {
        chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
    }, 10);
}



function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

init();
