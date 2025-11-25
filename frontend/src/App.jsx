import { useState, useEffect, useRef } from 'react'
import './App.css'

const StreamLangchain = () => {
  const [input, setInput] = useState('');
  const [responses, setResponses] = useState([]);
  const ws = useRef(null);
  const messagesEndRef = useRef(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const maxReconnectAttempts = 5;

  const setupWebSocket = () => {
    ws.current = new WebSocket('ws://127.0.0.1:8000/ws/chat/');
    let ongoingStream = null;

    ws.current.onopen = () => {
      console.log("WebSocket connected!");
      setReconnectAttempts(0);
    };

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      let sender = data.name;

      if (data.event == 'on_parser_start') {
        ongoingStream = { id: data.run_id, content: ''};
        setResponses(prevResponses => [...prevResponses, { sender, message: '', id: data.run_id }]);
      } else if (data.event === 'on_parser_stream' && ongoingStream && data.run_id === ongoingStream.id) {
        setResponses(prevResponses => prevResponses.map(msg => msg.id === data.run_id ? {...msg, message: msg.message + data.data.chunk} : msg));
      }
    };

    ws.current.onerror = (event) => {
      console.error("WebSocket error observed:", event);
    };

    ws.current.onclose = (event) => {
      console.log(`WebSocket is closed now. Code: ${event.code}, Reason: ${event.reason}`);
      handleReconnect();
    };
  };

  const handleReconnect = () => {
    if (reconnectAttempts < maxReconnectAttempts) {
      let timeout = Math.pow(2, reconnectAttempts) * 1000;

      setTimeout(() => {
        setupWebSocket();
      }, timeout);
    } else {
      console.log("Max reconnect attempts reached, not attempting further reconnects.");
    }
  };

  useEffect(() => {
    setupWebSocket();

    return() => {
      if (ws.current.readyState === WebSocket.OPEN) {
        ws.current.close();
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [responses]);

  const renderMessage = (response, index) => (
    <div key={index} className={`message ${response.sender}`}>
      <strong>{response.sender}</strong> <p>{response.message}</p>
    </div>
  );

  const handleInputChange = (e) => {
    setInput(e.target.value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const userMessage = { sender: "You", message: input };
    setResponses(prevResponses => [...prevResponses, userMessage]);
    ws.current.send(JSON.stringify({message: input}));
    setInput('');
  }

  return (
    <div className="chat-container">
      <div className="messages-container">
          {responses.map((response, index) => renderMessage(response, index))}
          <div ref={messagesEndRef} /> {/* Invisible element to help scroll into view */}
      </div>
      <form onSubmit={handleSubmit} className="input-form">
          <input
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder="Type your message here..."
          />
          <button type="submit">Send</button>
      </form>
    </div>
  )
}

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Vite + React</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Edit <code>src/App.jsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>
  )
}

export default App
