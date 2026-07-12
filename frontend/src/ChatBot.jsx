import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { motion } from 'framer-motion';

const ChatBot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { sender: 'Binny', text: "Hi there! I'm Binny! 🤖 How can I assist you with EcoTrack today?" }
    ]);
    const [inputText, setInputText] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const toggleChat = () => {
        setIsOpen(!isOpen);
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen]);

    const handleSend = async () => {
        if (!inputText.trim()) return;

        const userMsg = { sender: 'user', text: inputText };
        const newMessages = [...messages, userMsg];
        setMessages(newMessages);
        setInputText("");
        setIsLoading(true);

        try {
            const response = await fetch("http://localhost:5000/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: newMessages })
            });
            const data = await response.json();
            
            if (data.reply) {
                setMessages([...newMessages, { sender: 'Binny', text: data.reply }]);
            } else {
                setMessages([...newMessages, { sender: 'Binny', text: "Oops, something went wrong on my end!" }]);
            }
        } catch (error) {
            console.error("Chat error:", error);
            setMessages([...newMessages, { sender: 'Binny', text: "Sorry, I can't reach the server right now." }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleSend();
        }
    };

    return (
        <motion.div 
            drag
            dragMomentum={false}
            className="fixed bottom-6 left-6 z-50 flex flex-col items-start"
        >
            {/* Pop-up message */}
            {!isOpen && (
                <div className="mb-4 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xl border border-slate-100 flex items-start gap-3 animate-bounce">
                    <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">Hi, I'm Binny! 👋</p>
                        <p className="text-xs text-slate-500 mt-1">Do you need any help?</p>
                    </div>
                </div>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div 
                    className="mb-4 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-96 cursor-auto" 
                    onPointerDownCapture={(e) => e.stopPropagation()}
                >
                    <div className="bg-brand p-4 text-white flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center font-bold">B</div>
                            <div>
                                <h3 className="font-bold">Binny Support</h3>
                                <p className="text-[10px] text-white/80">Online</p>
                            </div>
                        </div>
                        <button onClick={toggleChat} className="text-white/80 hover:text-white">
                            <X size={20} />
                        </button>
                    </div>
                    
                    <div className="flex-1 p-4 bg-slate-50 dark:bg-slate-900/50 overflow-y-auto flex flex-col gap-3">
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`p-3 rounded-2xl shadow-sm border max-w-[85%] text-sm ${
                                    msg.sender === 'user' 
                                    ? 'bg-brand text-white border-brand rounded-br-none' 
                                    : 'bg-white dark:bg-slate-800 dark:text-white border-slate-100 rounded-bl-none'
                                }`}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl rounded-bl-none shadow-sm border border-slate-100 max-w-[80%] text-sm flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                    
                    <div className="p-3 bg-white dark:bg-slate-800 border-t border-slate-100 flex gap-2 items-center">
                        <input 
                            type="text" 
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Type your message..." 
                            className="flex-1 bg-slate-100 dark:bg-slate-900 px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-brand"
                        />
                        <button 
                            onClick={handleSend}
                            disabled={isLoading}
                            className={`bg-brand text-white p-2 rounded-xl flex items-center justify-center transition-colors ${isLoading ? 'opacity-50' : 'hover:bg-brand/90'}`}
                        >
                            <Send size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Floating Button */}
            <button 
                onClick={toggleChat}
                className="w-14 h-14 bg-brand hover:bg-brand/90 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-110 cursor-grab active:cursor-grabbing"
            >
                {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
            </button>
        </motion.div>
    );
};

export default ChatBot;
