import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, User, Bot, Loader2, Trophy } from 'lucide-react';
import './App.css';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

function App() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your Soccer Expert. Ask me anything about goals, rules, or players!" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await axios.post('http://localhost:3001/api/chat', { message: userMessage });
      setMessages((prev) => [...prev, { role: 'assistant', content: response.data.response }]);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Is the RAG server running?' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-icon">
          <Trophy className="icon-main" />
        </div>
        <div className="header-text">
          <h1 className="title-gradient">Soccer AI Expert</h1>
          <p className="subtitle">Powered by Qwen 3.5 & Ollama</p>
        </div>
      </header>

      <main className="chat-main">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message-row ${msg.role}`}>
            <div className={`message-wrapper ${msg.role}`}>
              <div className={`avatar ${msg.role}`}>
                {msg.role === 'user' ? <User /> : <Bot />}
              </div>
              <div className={`bubble ${msg.role}`}>
                <p className="text-content">{msg.content}</p>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message-row assistant thinking">
            <div className="message-wrapper assistant">
              <div className="avatar assistant pulse">
                <Loader2 className="spin" />
              </div>
              <div className="bubble assistant placeholder">
               Thinking...
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      <footer className="app-footer">
        <div className="input-container">
          <input
            type="text"
            placeholder="Ask about soccer rules, positions, or goals..."
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="send-button"
          >
            <Send />
          </button>
        </div>
        <p className="footer-note">Only soccer knowledge is supported. If I don't know, I'll say it!</p>
      </footer>
    </div>
  );
}

export default App;
