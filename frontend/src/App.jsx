import { useEffect, useRef, useState } from 'react';
import { connectWS } from './ws';
import './App.css';

export default function App() {
    const timer = useRef(null);
    const socket = useRef(null);
    const [userName, setUserName] = useState('');
    const [showNamePopup, setShowNamePopup] = useState(true);
    const [inputName, setInputName] = useState('');
    const [groupName, setGroupName] = useState('');
    const [typers, setTypers] = useState([]);

    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');

    useEffect(() => {
        socket.current = connectWS();

        socket.current.on('connect', () => {
            
            socket.current.on('roomNotice', (userName, groupName) => {
                console.log(`${userName} joined to group ${groupName}!`);
            });

            socket.current.on('chatMessage', (msg) => {
                setMessages((prev) => [...prev, msg]);
            });

            socket.current.on('typing', (userName) => {
                setTypers((prev) => {
                    const isExist = prev.find((typer) => typer === userName);
                    if (!isExist) {
                        return [...prev, userName];
                    }

                    return prev;
                });
            });

            socket.current.on('stopTyping', (userName) => {
                setTypers((prev) => prev.filter((typer) => typer !== userName));
            });
        });

        return () => {
            socket.current.off('roomNotice');
            socket.current.off('chatMessage');
            socket.current.off('typing');
            socket.current.off('stopTyping');
        };
    }, []);

    useEffect(() => {
        if (text) {
            socket.current.emit('typing', userName);
            clearTimeout(timer.current);
        }

        timer.current = setTimeout(() => {
            socket.current.emit('stopTyping', userName);
        }, 1000);

        return () => {
            clearTimeout(timer.current);
        };
    }, [text, userName]);

    // FORMAT TIMESTAMP TO HH:MM FOR MESSAGES
    function formatTime(ts) {
        const d = new Date(ts);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${hh}:${mm}`;
    }

    // SUBMIT NAME TO GET STARTED, OPEN CHAT WINDOW WITH INITIAL MESSAGE
    function handleNameSubmit(e) {
        e.preventDefault();
        const trimmedInputName = inputName.trim();
        const trimmedGroupName = groupName.trim();
        if (!trimmedInputName || !trimmedGroupName) return;

        // join room
        socket.current.emit('joinRoom', trimmedInputName, trimmedGroupName);

        setUserName(trimmedInputName);
        setGroupName(trimmedGroupName);
        setShowNamePopup(false);
    }

    // SEND MESSAGE FUNCTION
    function sendMessage() {
        const t = text.trim();
        if (!t) return;

        // USER MESSAGE
        const msg = {
            id: Date.now(),
            sender: userName,
            text: t,
            ts: Date.now(),
        };
        setMessages((m) => [...m, msg]);

        // emit
        socket.current.emit('chatMessage', msg);

        setText('');
    }

    // HANDLE ENTER KEY TO SEND MESSAGE
    function handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    }

    return (
        <div className="app-root">
            {/* ENTER YOUR NAME TO START CHATTING */}
            {showNamePopup && (
                <div className="overlay-center">
                    <div className="modal">
                        <h1 className="modal-title">Enter your name</h1>
                        <p className="modal-sub">Enter your name to start chatting. This will be used to identify</p>
                        <form onSubmit={handleNameSubmit} className="modal-form">
                            <input
                                autoFocus
                                value={inputName}
                                onChange={(e) => setInputName(e.target.value)}
                                className="input-name"
                                placeholder="Your name (e.g. John Doe)"
                            />

                            <input
                                autoFocus
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                                className="input-name"
                                placeholder="Group name Friend Circle.."
                            />
                            <button
                                type="submit"
                                className="btn-continue">
                                Continue
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* CHAT WINDOW */}
            {!showNamePopup && (
                <div className="chat-window">
                    {/* CHAT HEADER */}
                    <div className="chat-header">
                        <div className="avatar">R</div>
                        <div className="chat-header-main">
                            <div className="chat-title">Realtime group chat</div>
                            {typers.length ? (
                                <div className="typing-note">{typers.join(', ')} is typing...</div>
                            ) : (
                                ''
                            )}
                        </div>
                        <div className="signed-in">Signed in as <span className="signed-name">{userName}</span></div>
                    </div>

                    {/* CHAT MESSAGE LIST */}
                    <div className="message-list">
                        {messages.map((m) => {
                            const mine = m.sender === userName;
                            return (
                                <div key={m.id} className={mine ? 'message-row mine' : 'message-row'}>
                                    <div className={mine ? 'message-bubble mine-bubble' : 'message-bubble'}>
                                        <div className="message-text">{m.text}</div>
                                        <div className="message-meta">
                                            <div className="meta-sender">  {m?.sender?.[0]?.toUpperCase()}</div>
                                            <div className="meta-time">{formatTime(m.ts)}</div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* CHAT TEXTAREA */}
                    <div className="composer">
                        <div className="composer-inner">
                            <textarea
                                rows={1}
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Type a message..."
                                className="composer-textarea"
                            />
                            <button onClick={sendMessage} className="btn-send">Send</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
