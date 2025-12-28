import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import SocialFeed from './components/SocialFeed';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import { Message, ChatSession, Role, GeminiModel, ViewMode, UserProfile } from './types';
import { DEFAULT_MODEL } from './constants';
import { streamMessage, generateTitle } from './services/geminiService';
import { supabase } from './services/supabaseClient';

const generateId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36);

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentModel, setCurrentModel] = useState<GeminiModel>(DEFAULT_MODEL);
  const [isLoading, setIsLoading] = useState(false);
  
  // Inicializa o tema do localStorage ou padrão 'dark'
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('gray-theme');
    return (saved as 'dark' | 'light') || 'dark';
  });
  
  const [currentView, setCurrentView] = useState<ViewMode>('chat');
  const [user, setUser] = useState<any>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Efeito para gerenciar a classe dark no elemento HTML (necessário para Tailwind darkMode: 'class')
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('gray-theme', theme);
  }, [theme]);

  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setIsInitialLoading(false);
    };
    
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const fetchProfile = async () => {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (error) {
          console.error("Erro ao carregar perfil:", error.message);
        }

        if (data) {
          setUserProfile(data);
        } else {
          const newProfile = {
            id: user.id,
            name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Usuário',
            avatar_color: 'bg-indigo-500',
            role: 'Membro',
            joined_at: new Date().toISOString()
          };
          
          const { error: insertError } = await supabase.from('profiles').insert(newProfile);
          if (!insertError) setUserProfile(newProfile as UserProfile);
        }
      };

      fetchProfile();
      loadChats();
    } else {
      setUserProfile(null);
      setSessions([]);
      setCurrentSessionId(null);
    }
  }, [user]);

  const loadChats = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    
    if (error) {
      console.error("Erro ao carregar chats:", error.message);
      return;
    }

    if (data && data.length > 0) {
      setSessions(data);
      setCurrentSessionId(data[0].id);
    } else {
      createNewChat();
    }
  };

  const createNewChat = async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return null;
    }

    const newSession: ChatSession = { 
      id: generateId(), 
      title: 'Nova conversa', 
      messages: [], 
      updated_at: new Date().toISOString() 
    };

    const { error } = await supabase.from('chat_sessions').insert({ 
      id: newSession.id, 
      user_id: user.id, 
      title: newSession.title, 
      updated_at: newSession.updated_at, 
      messages: [] 
    });

    if (error) {
      console.error("Erro ao criar chat no Supabase:", error.message);
      return null;
    }

    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setCurrentView('chat');
    return newSession.id;
  };

  const syncChatToSupabase = async (sessionId: string, title: string, messages: Message[]) => {
    const { error } = await supabase
      .from('chat_sessions')
      .update({ 
        messages, 
        title, 
        updated_at: new Date().toISOString() 
      })
      .eq('id', sessionId);
    
    if (error) console.error("Erro ao sincronizar chat:", error.message);
  };

  const handleSendMessage = async (text: string) => {
    if (!user) return setIsAuthModalOpen(true);
    
    let sessionId = currentSessionId;
    if (!sessionId) {
      sessionId = await createNewChat();
      if (!sessionId) return;
    }

    const userMessage: Message = { id: generateId(), role: Role.USER, content: text, timestamp: Date.now() };
    
    let currentMsgs: Message[] = [];
    setSessions(prev => {
      const updated = prev.map(s => {
        if (s.id === sessionId) {
          currentMsgs = [...s.messages, userMessage];
          return { ...s, messages: currentMsgs, updated_at: new Date().toISOString() };
        }
        return s;
      });
      return updated;
    });

    const currentSession = sessions.find(s => s.id === sessionId);
    const currentTitle = currentSession?.title || "Nova conversa";
    await syncChatToSupabase(sessionId, currentTitle, currentMsgs);

    setIsLoading(true);
    const modelMessageId = generateId();
    const modelPlaceholder: Message = { id: modelMessageId, role: Role.MODEL, content: '', timestamp: Date.now(), isStreaming: true };
    
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, messages: [...s.messages, modelPlaceholder]} : s));

    try {
      const responseText = await streamMessage(sessionId!, currentModel, text, currentMsgs, (chunk) => {
        setSessions(prev => prev.map(s => s.id === sessionId ? { 
          ...s, 
          messages: s.messages.map(m => m.id === modelMessageId ? { ...m, content: chunk } : m) 
        } : s));
      });

      let finalTitle = currentTitle;
      if (currentMsgs.length === 1 && (currentTitle === "Nova conversa" || currentTitle === "Nova Conversa")) {
          finalTitle = await generateTitle(text);
      }

      const finalModelMsg: Message = { id: modelMessageId, role: Role.MODEL, content: responseText, timestamp: Date.now(), isStreaming: false };
      const finalMsgs = [...currentMsgs, finalModelMsg];
      
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, title: finalTitle, messages: finalMsgs, updated_at: new Date().toISOString() } : s));
      await syncChatToSupabase(sessionId!, finalTitle, finalMsgs);

    } catch (err) {
      console.error("Erro na comunicação:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`flex h-screen w-full font-sans overflow-hidden bg-white dark:bg-[#212121]`}>
      <div className="flex h-screen w-full text-gray-900 dark:text-white transition-colors duration-200">
        <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        {userProfile && <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} profile={userProfile} onUpdate={setUserProfile} />}
        
        {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} />}
        
        <Sidebar 
          sessions={sessions} 
          currentSessionId={currentSessionId} 
          onNewChat={createNewChat} 
          onSelectChat={(id) => { setCurrentSessionId(id); setCurrentView('chat'); }} 
          onDeleteChat={async (e, id) => { e.stopPropagation(); const { error } = await supabase.from('chat_sessions').delete().eq('id', id); if (error) console.error(error.message); setSessions(prev => prev.filter(s => s.id !== id)); }} 
          isOpen={sidebarOpen} 
          toggleSidebar={() => setSidebarOpen(!sidebarOpen)} 
          theme={theme} 
          toggleTheme={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')} 
          currentView={currentView} 
          onChangeView={setCurrentView} 
          user={user}
          userProfile={userProfile} 
          onAuthClick={() => setIsAuthModalOpen(true)} 
          onLogout={() => { supabase.auth.signOut(); setUser(null); setUserProfile(null); }}
          onEditProfile={() => setIsProfileModalOpen(true)}
        />

        <main className="flex-1 h-full relative overflow-hidden">
          {currentView === 'chat' ? (
            <ChatArea messages={sessions.find(s => s.id === currentSessionId)?.messages || []} isLoading={isLoading} onSendMessage={handleSendMessage} onModelChange={setCurrentModel} currentModel={currentModel} toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
          ) : (
            <SocialFeed 
              onAuthRequired={() => setIsAuthModalOpen(true)} 
              currentUserProfile={userProfile} 
              theme={theme}
              toggleTheme={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
              toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;