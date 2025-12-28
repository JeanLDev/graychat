import React, { useRef, useEffect, useState } from 'react';
import { ArrowUp, Menu, Zap, Sparkles, Bot } from 'lucide-react';
import MessageBubble from './MessageBubble';
import { Message, GeminiModel } from '../types';
import { MODELS } from '../constants';

interface ChatAreaProps {
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (text: string) => void;
  onModelChange: (model: GeminiModel) => void;
  currentModel: GeminiModel;
  toggleSidebar: () => void;
}

const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  isLoading,
  onSendMessage,
  toggleSidebar
}) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if (!input.trim() || isLoading) return;
    onSendMessage(input);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  return (
    <div className="flex flex-col h-full w-full bg-white dark:bg-gpt-dark transition-colors duration-200 relative">
      {/* Top Bar (Mobile Toggle + Model Select) */}
      <div className="sticky top-0 z-30 flex items-center justify-between p-3 bg-white/90 dark:bg-gpt-dark/90 backdrop-blur-sm text-gray-900 dark:text-gpt-text">
        <div className="flex items-center gap-2">
            <button onClick={toggleSidebar} className="md:hidden p-2 hover:bg-gray-100 dark:hover:bg-gpt-hover rounded-md text-gray-600 dark:text-gray-300">
                <Menu size={20} />
            </button>
            <div className="relative group">
                <button className="flex items-center gap-2 px-3 py-2 text-lg font-medium hover:bg-gray-100 dark:hover:bg-gpt-hover rounded-lg transition-colors text-gray-800 dark:text-white">
                    <span>Fale com a Gray</span>
                </button>
            </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto w-full">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 text-center">
            <div className="w-24 h-24 bg-black dark:bg-white rounded-full flex items-center justify-center mb-6 shadow-lg">
               <img src="../imagens/gray.png" size={48} className="text-white dark:text-black rounded-full" /> 
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mb-2">Eu sou o Gray</h2>
            
          </div>
        ) : (
          <div className="flex flex-col pb-4">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            <div ref={bottomRef} className="h-4" />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 w-full p-4 md:p-6 bg-transparent">
        <div className="max-w-3xl mx-auto">
          <div className="relative flex items-end w-full p-3 bg-[#f4f4f4] dark:bg-gpt-input rounded-3xl border border-transparent focus-within:border-gray-400 dark:focus-within:border-gray-500/50 transition-colors shadow-sm dark:shadow-lg">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Envie uma mensagem para Gray..."
              className="w-full max-h-[200px] bg-transparent border-0 focus:ring-0 text-gray-800 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 resize-none py-2 pr-10 pl-2 scrollbar-hide text-base"
              rows={1}
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className={`
                absolute right-3 bottom-3 p-2 rounded-full transition-colors
                ${input.trim() && !isLoading ? 'bg-black dark:bg-white text-white dark:text-black hover:opacity-80' : 'bg-gray-300 dark:bg-[#424242] text-gray-500 cursor-not-allowed'}
              `}
            >
              <ArrowUp size={20} />
            </button>
          </div>
          <div className="text-center mt-2">
            <p className="text-xs text-gray-500">Gray pode cometer erros. Verifique informações importantes.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatArea;