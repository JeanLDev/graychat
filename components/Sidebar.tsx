import React from 'react';
import { Plus, MessageSquare, Trash2, Sun, Moon, Users, MessageCircle, LogIn, LogOut, Settings, X, Loader2 } from 'lucide-react';
import { ChatSession, ViewMode, UserProfile } from '../types';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (e: React.MouseEvent, id: string) => void;
  isOpen: boolean;
  toggleSidebar: () => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  currentView: ViewMode;
  onChangeView: (view: ViewMode) => void;
  user: any; // Objeto user do Supabase
  userProfile: UserProfile | null;
  onAuthClick: () => void;
  onLogout: () => void;
  onEditProfile: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  sessions, currentSessionId, onNewChat, onSelectChat, onDeleteChat, isOpen, toggleSidebar, theme, toggleTheme, currentView, onChangeView, user, userProfile, onAuthClick, onLogout, onEditProfile
}) => {
  return (
    <div className={`fixed inset-y-0 left-0 z-40 w-[260px] bg-gray-50 dark:bg-gpt-sidebar transform transition-all duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 flex flex-col h-full border-r border-black/5 dark:border-white/5 shadow-2xl md:shadow-none z-50`}>
      <div className="p-4 flex items-center justify-between md:hidden">
          <span className="font-black text-xl tracking-tighter text-indigo-600 dark:text-indigo-400">GRAY</span>
          <button onClick={toggleSidebar} className="p-2 text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
      </div>

      <div className="p-3 space-y-1">
        <button onClick={() => { onChangeView('chat'); if (window.innerWidth < 768) toggleSidebar(); }} className={`flex items-center gap-3 w-full px-3 py-2.5 text-sm rounded-xl transition-all border text-left font-semibold ${currentView === 'chat' ? 'bg-white dark:bg-gpt-hover text-gray-900 dark:text-white border-gray-200 dark:border-transparent shadow-sm' : 'text-gray-600 dark:text-gpt-text hover:bg-gray-200 dark:hover:bg-gpt-hover border-transparent'}`}>
          <MessageCircle size={18} /> <span>Chat Inteligente</span>
        </button>
        <button onClick={() => { onChangeView('social'); if (window.innerWidth < 768) toggleSidebar(); }} className={`flex items-center gap-3 w-full px-3 py-2.5 text-sm rounded-xl transition-all border text-left font-semibold ${currentView === 'social' ? 'bg-white dark:bg-gpt-hover text-gray-900 dark:text-white border-gray-200 dark:border-transparent shadow-sm' : 'text-gray-600 dark:text-gpt-text hover:bg-gray-200 dark:hover:bg-gpt-hover border-transparent'}`}>
          <Users size={18} /> <span>Comunidade Gray</span>
        </button>
      </div>

      <div className="h-[1px] bg-black/5 dark:bg-white/5 mx-3 my-1"></div>

      {currentView === 'chat' && (
        <div className="p-3 pt-1">
          <button onClick={onNewChat} className="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-gray-700 dark:text-gpt-text bg-transparent hover:bg-gray-200 dark:hover:bg-gpt-hover rounded-xl transition-all border border-black/10 dark:border-white/10 text-left hover:border-indigo-500/50">
            <Plus size={16} /> <span className="font-medium">Nova conversa</span>
          </button>
        </div>
      )}

      {currentView === 'chat' && (
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 scrollbar-hide">
          {sessions.length > 0 ? (
            sessions.map((session) => (
              <div key={session.id} onClick={() => onSelectChat(session.id)} className={`group flex items-center gap-3 px-3 py-3 text-sm rounded-xl cursor-pointer transition-all relative ${currentSessionId === session.id ? 'bg-gray-200 dark:bg-gpt-hover text-gray-900 dark:text-white font-medium' : 'text-gray-600 dark:text-gpt-text hover:bg-gray-200 dark:hover:bg-gpt-hover'}`}>
                <MessageSquare size={16} className={`shrink-0 ${currentSessionId === session.id ? 'text-indigo-500' : 'text-gray-400'}`} />
                <div className="flex-1 truncate pr-6">{session.title}</div>
                <button onClick={(e) => onDeleteChat(e, session.id)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={14} /></button>
              </div>
            ))
          ) : (
             <p className="text-[11px] text-gray-400 px-3 py-10 text-center italic">Nenhum histórico</p>
          )}
        </div>
      )}

      <div className="p-3 border-t border-black/5 dark:border-white/10 mt-auto space-y-1 bg-gray-50/50 dark:bg-gpt-sidebar/50">
        <button 
          onClick={(e) => { e.preventDefault(); toggleTheme(); }} 
          className="flex items-center gap-3 w-full px-3 py-3 text-sm text-gray-700 dark:text-gpt-text hover:bg-gray-200 dark:hover:bg-gpt-hover rounded-xl transition-all font-medium active:scale-95 cursor-pointer select-none"
        >
          {theme === 'dark' ? <Sun size={18} className="text-yellow-500" /> : <Moon size={18} className="text-indigo-600" />}
          <span>{theme === 'dark' ? 'Tema Claro' : 'Tema Escuro'}</span>
        </button>

        {user ? (
          userProfile ? (
            <div className="flex items-center justify-between gap-2 px-3 py-3 hover:bg-gray-200 dark:hover:bg-gpt-hover rounded-xl group cursor-pointer border border-transparent hover:border-black/5 dark:hover:border-white/5 transition-all" onClick={onEditProfile}>
               <div className="flex items-center gap-3 overflow-hidden">
                  <div className={`w-9 h-9 rounded-full ${userProfile.avatar_color} flex items-center justify-center text-white font-black flex-shrink-0 shadow-lg`}>{userProfile.name.charAt(0)}</div>
                  <div className="flex flex-col truncate">
                    <span className="font-bold text-sm text-gray-900 dark:text-white truncate">{userProfile.name}</span>
                    <span className="text-[10px] text-gray-500 font-bold truncate flex items-center gap-1 uppercase tracking-widest"><Settings size={10}/> Perfil</span>
                  </div>
               </div>
               <button onClick={(e) => { e.stopPropagation(); onLogout(); }} className="text-gray-400 hover:text-red-500 transition-all p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg" title="Sair"><LogOut size={16} /></button>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-3 py-3 text-sm text-gray-500 italic">
              <Loader2 size={16} className="animate-spin" />
              <span>Carregando perfil...</span>
            </div>
          )
        ) : (
          <button onClick={onAuthClick} className="flex items-center gap-3 w-full px-3 py-4 text-sm text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all font-bold shadow-lg shadow-indigo-500/20 justify-center">
            <LogIn size={18} /> <span>Entrar / Cadastrar</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default Sidebar;