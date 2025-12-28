import React from 'react';
import { User, Sparkles, Copy, ThumbsUp, ThumbsDown, Bot } from 'lucide-react';
import { Role, Message } from '../types';

interface MessageBubbleProps {
  message: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === Role.USER;

  // Simple formatter to handle basic markdown like code blocks and bold text
  const formatContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```|\*\*[^*]+\*\*|`[^`]+`)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('```')) {
        const code = part.replace(/```[a-z]*\n?|```$/g, '');
        return (
          <div key={index} className="my-4 rounded-md bg-[#0d0d0d] overflow-x-auto border border-black/10 dark:border-white/10">
            <div className="flex items-center justify-between px-4 py-2 bg-[#2a2a2a] dark:bg-[#1a1a1a] border-b border-white/5">
                <span className="text-xs text-gray-400">Code</span>
                <button className="text-xs text-gray-400 cursor-pointer hover:text-white flex items-center gap-1">
                    <Copy size={12} /> Copy
                </button>
            </div>
            <pre className="p-4 text-sm font-mono text-gray-200 dark:text-gray-300">
              {code}
            </pre>
          </div>
        );
      }
      if (part.startsWith('`')) {
          return <code key={index} className="bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded text-sm font-mono text-red-600 dark:text-[#eb9f9f]">{part.replace(/`/g, '')}</code>
      }
      if (part.startsWith('**')) {
        return <strong key={index} className="font-bold text-gray-900 dark:text-white">{part.replace(/\*\*/g, '')}</strong>;
      }
      return <span key={index} style={{ whiteSpace: 'pre-wrap' }}>{part}</span>;
    });
  };

  return (
    <div className={`w-full py-2 ${isUser ? '' : ''}`}>
      <div className="max-w-3xl mx-auto px-4 lg:px-0 flex gap-4">
        {/* Avatar Area */}
        <div className="flex-shrink-0 flex flex-col relative items-end">
             {isUser ? (
                 <div className="w-8 h-8"></div> // Spacer
             ) : (
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-black dark:bg-white border border-gray-200 dark:border-white/10">
                    <Bot size={18} className="text-white dark:text-black" />
                </div>
             )}
        </div>

        {/* Message Content */}
        <div className="relative flex-1 overflow-hidden">
            <div className="font-semibold text-gray-900 dark:text-white mb-1 select-none">
                {isUser ? "Você" : "Gray"}
            </div>
            <div className={`leading-7 text-[15px] text-gray-800 dark:text-gray-100 ${message.isStreaming ? 'typing-cursor' : ''}`}>
                {formatContent(message.content)}
            </div>

            {!isUser && !message.isStreaming && (
                <div className="flex items-center gap-4 mt-2">
                    <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"><Copy size={16} /></button>
                    <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"><ThumbsUp size={16} /></button>
                    <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"><ThumbsDown size={16} /></button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;