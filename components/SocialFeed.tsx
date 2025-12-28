import React, { useEffect, useState, useRef } from 'react';
import { SocialPost, SocialComment, UserProfile, Attachment } from '../types';
import { Heart, MessageCircle, Send, Search, ArrowLeft, Paperclip, X, FileText, Loader2, MessageSquare, Plus, Trash2, AlertTriangle, Sun, Moon, Menu } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface SocialFeedProps {
  onAuthRequired: () => void;
  currentUserProfile: UserProfile | null;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  toggleSidebar: () => void;
}

const SocialFeed: React.FC<SocialFeedProps> = ({ onAuthRequired, currentUserProfile, theme, toggleTheme, toggleSidebar }) => {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [comments, setComments] = useState<Record<string, SocialComment[]>>({});
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'feed' | 'profile'>('feed');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [newPostContent, setNewPostContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [postLikesMap, setPostLikesMap] = useState<Record<string, boolean>>({});
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estados para Modal de Exclusão
  const [postToDelete, setPostToDelete] = useState<SocialPost | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => { loadData(); }, [currentUserProfile]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: profiles, error: profError } = await supabase.from('profiles').select('*');
      if (profError) throw profError;
      setUsers(profiles || []);
      
      const { data: postsData, error: postError } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
      if (postError) throw postError;
      setPosts(postsData || []);
      
      const { data: comms, error: commError } = await supabase.from('comments').select('*').order('created_at', { ascending: true });
      if (commError) throw commError;
      const grouped: Record<string, SocialComment[]> = {};
      (comms || []).forEach(c => {
        if(!grouped[c.post_id]) grouped[c.post_id] = [];
        grouped[c.post_id].push(c);
      });
      setComments(grouped);

      if (currentUserProfile) {
        const { data: myLikes, error: likeError } = await supabase.from('post_likes').select('post_id').eq('user_id', currentUserProfile.id);
        if (likeError) throw likeError;
        const map: Record<string, boolean> = {};
        myLikes?.forEach(l => map[l.post_id] = true);
        setPostLikesMap(map);
      }
    } catch (err: any) {
      console.error("Erro ao carregar dados do feed:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file: File): Promise<Attachment | null> => {
    if (!currentUserProfile) return null;
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `posts/${currentUserProfile.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('attachments')
        .upload(filePath, file, { cacheControl: '3600', upsert: false });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('attachments')
        .getPublicUrl(filePath);

      return {
        name: file.name,
        type: file.type.startsWith('image/') ? 'image' : 'file',
        url: publicUrl
      };
    } catch (error: any) {
      console.error("Erro no upload:", error.message);
      return null;
    }
  };

  const createPost = async () => {
    if (!currentUserProfile) return onAuthRequired();
    if (!newPostContent.trim() && !selectedFile) return;

    setIsUploading(true);
    let currentAttachment: Attachment | undefined = undefined;

    if (selectedFile) {
      const result = await uploadFile(selectedFile);
      if (result) {
        currentAttachment = result;
      } else {
        setIsUploading(false);
        return;
      }
    }

    const postToInsert: any = {
      user_id: currentUserProfile.id,
      content: newPostContent.trim(),
      author_name: currentUserProfile.name,
      likes: 0,
      created_at: new Date().toISOString()
    };

    if (currentAttachment) {
      postToInsert.attachment = currentAttachment;
    }

    const { data, error } = await supabase.from('posts').insert(postToInsert).select().single();
    
    if (error) {
      console.error("Erro ao salvar post:", error.message);
      alert("Erro ao publicar: " + error.message);
    } else if (data) {
      setPosts([data, ...posts]);
      setNewPostContent('');
      setSelectedFile(null);
    }
    setIsUploading(false);
  };

  const confirmDelete = async () => {
    if (!postToDelete || !currentUserProfile) return;
    setIsDeleting(true);

    try {
      // 1. Se tiver anexo, deletar do storage primeiro
      if (postToDelete.attachment?.url) {
        try {
          // Extrair o path do bucket 'attachments' da URL pública
          // URL ex: .../storage/v1/object/public/attachments/posts/USER_ID/filename.ext
          const urlParts = postToDelete.attachment.url.split('/attachments/');
          if (urlParts.length > 1) {
            const filePath = urlParts[1];
            await supabase.storage.from('attachments').remove([filePath]);
          }
        } catch (storageErr) {
          console.warn("Aviso: Falha ao remover arquivo físico do storage", storageErr);
        }
      }

      // 2. Deletar do banco de dados (cascateia para likes/comentários se configurado no DB)
      const { error } = await supabase.from('posts').delete().eq('id', postToDelete.id).eq('user_id', currentUserProfile.id);
      
      if (error) throw error;
      
      setPosts(posts.filter(p => p.id !== postToDelete.id));
      setPostToDelete(null);
    } catch (err: any) {
      console.error("Erro ao excluir post:", err.message);
      alert("Erro ao excluir: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLike = async (post: SocialPost) => {
    if (!currentUserProfile) return onAuthRequired();
    const isLiked = postLikesMap[post.id];
    
    try {
        if (isLiked) {
          await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', currentUserProfile.id);
          const newLikes = Math.max(0, post.likes - 1);
          await supabase.from('posts').update({ likes: newLikes }).eq('id', post.id);
          setPosts(posts.map(p => p.id === post.id ? { ...p, likes: newLikes } : p));
          setPostLikesMap(prev => ({ ...prev, [post.id]: false }));
        } else {
          await supabase.from('post_likes').insert({ post_id: post.id, user_id: currentUserProfile.id });
          const newLikes = post.likes + 1;
          await supabase.from('posts').update({ likes: newLikes }).eq('id', post.id);
          setPosts(posts.map(p => p.id === post.id ? { ...p, likes: newLikes } : p));
          setPostLikesMap(prev => ({ ...prev, [post.id]: true }));
        }
    } catch (err: any) {
        console.error("Erro ao processar curtida:", err.message);
    }
  };

  const submitComment = async (postId: string, content: string) => {
    if (!currentUserProfile) return onAuthRequired();
    if (!content.trim()) return;

    const commentToInsert = {
      post_id: postId,
      user_id: currentUserProfile.id,
      content: content,
      author_name: currentUserProfile.name,
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabase.from('comments').insert(commentToInsert).select().single();
    if (data) {
      setComments(prev => ({ ...prev, [postId]: [...(prev[postId] || []), data] }));
    }
  };

  const filteredPosts = posts.filter(p => p.content.toLowerCase().includes(searchQuery.toLowerCase()));
  const selectedProfile = users.find(u => u.id === selectedUserId);
  const userPosts = posts.filter(p => p.user_id === selectedUserId);

  return (
    <div className="flex flex-col h-full w-full bg-white dark:bg-gpt-dark overflow-y-auto transition-colors duration-200">
      {/* Modal de Confirmação de Exclusão */}
      {postToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#242526] w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-white/10 p-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-red-500 mb-4">
              <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-full">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-lg font-bold dark:text-white">Excluir publicação?</h3>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              Esta ação não pode ser desfeita. {postToDelete.attachment ? 'O arquivo anexado também será removido definitivamente.' : ''}
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setPostToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 bg-gray-100 dark:bg-gpt-input hover:bg-gray-200 dark:hover:bg-white/10 text-gray-700 dark:text-white rounded-xl font-semibold transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
              >
                {isDeleting ? <Loader2 size={18} className="animate-spin" /> : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto w-full py-8 px-4 md:px-10">
        {view === 'feed' ? (
          <>
            <header className="mb-8 sticky top-0 z-20 bg-white/95 dark:bg-gpt-dark/95 backdrop-blur pt-2 pb-4 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button onClick={toggleSidebar} className="md:hidden p-2 hover:bg-gray-100 dark:hover:bg-gpt-hover rounded-md text-gray-600 dark:text-gray-300">
                    <Menu size={20} />
                  </button>
                  <h1 className="text-2xl font-semibold dark:text-white">Comunidade Gray</h1>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => { e.preventDefault(); toggleTheme(); }} 
                    className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl transition-all"
                    title={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                  >
                    {theme === 'dark' ? <Sun size={20} className="text-yellow-500" /> : <Moon size={20} className="text-indigo-600" />}
                  </button>
                  {currentUserProfile && (
                    <button 
                      onClick={() => { setSelectedUserId(currentUserProfile.id); setView('profile'); }}
                      className={`w-9 h-9 rounded-full ${currentUserProfile.avatar_color} flex items-center justify-center text-white font-bold text-sm shadow-md transition-all hover:ring-2 hover:ring-indigo-500`}
                    >
                      {currentUserProfile.name.charAt(0)}
                    </button>
                  )}
                </div>
              </div>
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input 
                  type="text" 
                  className="block w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gpt-input border-none rounded-2xl dark:text-white outline-none focus:ring-1 focus:ring-gray-300 dark:focus:ring-gray-600 text-sm placeholder-gray-500" 
                  placeholder="Pesquisar na comunidade..." 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                />
              </div>
            </header>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="animate-spin text-gray-400" size={32} />
              </div>
            ) : (
              <div className="space-y-4">
                {currentUserProfile ? (
                  <div className="bg-gray-50 dark:bg-gpt-input rounded-2xl p-4 border border-black/5 dark:border-white/5 mb-8 shadow-sm">
                    <textarea 
                      value={newPostContent} 
                      onChange={(e) => setNewPostContent(e.target.value)} 
                      placeholder="Comece uma discussão ou compartilhe algo..." 
                      className="w-full bg-transparent border-none focus:ring-0 text-gray-800 dark:text-white resize-none h-20 text-base placeholder-gray-500" 
                    />
                    
                    {selectedFile && (
                      <div className="flex items-center gap-3 p-2 bg-white dark:bg-gpt-dark rounded-xl mb-4 border border-black/5 dark:border-white/5 animate-in fade-in zoom-in-95">
                        <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg text-indigo-500">
                           <FileText size={16} />
                        </div>
                        <span className="text-xs truncate flex-1 font-medium dark:text-gray-300">{selectedFile.name}</span>
                        <button onClick={() => setSelectedFile(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors text-gray-400 hover:text-red-500"><X size={14}/></button>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/10">
                      <button 
                        onClick={() => fileInputRef.current?.click()} 
                        className="p-2 text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-all"
                        title="Anexar arquivo"
                      >
                        <Paperclip size={20} />
                      </button>
                      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
                      <button 
                        onClick={createPost} 
                        disabled={(!newPostContent.trim() && !selectedFile) || isUploading} 
                        className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm disabled:opacity-40 transition-all flex items-center gap-2 shadow-sm"
                      >
                        {isUploading ? <Loader2 size={16} className="animate-spin" /> : <><Send size={16} /> Publicar</>}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-10 bg-gray-50 dark:bg-gpt-input rounded-2xl border border-black/5 dark:border-white/5 mb-8">
                    <p className="text-gray-500 dark:text-gray-400 mb-5 text-sm">Participe da Comunidade Gray para interagir com outros membros.</p>
                    <button onClick={onAuthRequired} className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-all shadow-md">Entrar Agora</button>
                  </div>
                )}
                
                {filteredPosts.length > 0 ? (
                    filteredPosts.map(post => (
                    <PostItem 
                        key={post.id} 
                        post={post} 
                        authorProfile={users.find(u => u.id === post.user_id)} 
                        comments={comments[post.id] || []} 
                        onLike={handleLike} 
                        isLiked={postLikesMap[post.id]} 
                        onSubmitComment={submitComment} 
                        onDelete={(p: SocialPost) => setPostToDelete(p)}
                        isOwner={currentUserProfile?.id === post.user_id}
                        onUserClick={(uid: string) => { setSelectedUserId(uid); setView('profile'); }} 
                    />
                    ))
                ) : (
                    <div className="py-20 text-center text-gray-400 flex flex-col items-center gap-3">
                        <MessageSquare size={48} className="opacity-10" />
                        <p className="text-sm">Nenhum post encontrado.</p>
                    </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="animate-in fade-in slide-in-from-left-4 duration-300">
            <button onClick={() => setView('feed')} className="mb-8 flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-medium hover:underline transition-all">
                <ArrowLeft size={18} /> Voltar ao feed
            </button>
            
            {selectedProfile ? (
              <div className="bg-gray-50 dark:bg-gpt-input rounded-2xl p-8 border border-black/5 dark:border-white/5 shadow-sm text-center mb-10">
                <div className={`w-24 h-24 rounded-full ${selectedProfile.avatar_color} mx-auto flex items-center justify-center text-3xl text-white font-bold mb-5 shadow-lg`}>
                  {selectedProfile.name.charAt(0)}
                </div>
                <h2 className="text-2xl font-bold dark:text-white mb-1">{selectedProfile.name}</h2>
                <p className="text-indigo-500 dark:text-indigo-400 font-medium text-xs uppercase tracking-widest mb-4">{selectedProfile.role || 'Membro'}</p>
                <div className="max-w-md mx-auto mb-10 text-gray-600 dark:text-gray-400 text-sm leading-relaxed italic">
                  "{selectedProfile.bio || 'Este usuário ainda não definiu uma bio.'}"
                </div>
                
                <div className="space-y-4 text-left border-t border-black/5 dark:border-white/10 pt-8">
                    <h3 className="font-semibold dark:text-white text-lg px-2">Publicações recentes</h3>
                    {userPosts.length > 0 ? (
                      userPosts.map(post => (
                        <PostItem 
                            key={post.id} 
                            post={post} 
                            authorProfile={selectedProfile} 
                            comments={comments[post.id] || []} 
                            onLike={handleLike} 
                            isLiked={postLikesMap[post.id]} 
                            onSubmitComment={submitComment} 
                            onDelete={(p: SocialPost) => setPostToDelete(p)}
                            isOwner={currentUserProfile?.id === post.user_id}
                            onUserClick={() => {}} 
                        />
                      ))
                    ) : (
                      <p className="py-10 text-center text-gray-400 text-sm italic">Ainda não publicou nada.</p>
                    )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 size={32} className="animate-spin text-gray-400" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const PostItem: React.FC<any> = ({ post, authorProfile, comments, onLike, isLiked, onSubmitComment, onDelete, isOwner, onUserClick }) => {
  const [commentInput, setCommentInput] = useState('');
  const [showComments, setShowComments] = useState(false);

  const handleSend = () => {
    if(!commentInput.trim()) return;
    onSubmitComment(post.id, commentInput);
    setCommentInput('');
  };

  return (
    <div className="bg-white dark:bg-gpt-dark rounded-2xl border border-black/5 dark:border-white/10 p-5 shadow-sm hover:shadow-md transition-all animate-in fade-in duration-300">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => onUserClick(post.user_id)}>
          <div className={`w-9 h-9 rounded-full ${authorProfile?.avatar_color || 'bg-gray-500'} flex items-center justify-center text-white font-bold group-hover:scale-105 transition-all text-sm`}>
              {post.author_name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm dark:text-white truncate group-hover:text-indigo-500 transition-colors">{post.author_name}</div>
            <div className="text-[10px] text-gray-400 font-medium uppercase tracking-tighter">{new Date(post.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        {isOwner && (
          <button 
            onClick={() => onDelete(post)} 
            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all"
            title="Excluir publicação"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      
      <div className="text-gray-700 dark:text-gray-200 text-[15px] mb-4 whitespace-pre-wrap leading-relaxed">
        {post.content}
      </div>
      
      {post.attachment && (
        <div className="mb-4 rounded-xl overflow-hidden border border-black/5 dark:border-white/5">
          {post.attachment.type === 'image' ? (
            <img src={post.attachment.url} className="w-full h-auto max-h-[500px] object-cover hover:opacity-95 transition-opacity cursor-zoom-in" alt="Anexo" />
          ) : (
            <a href={post.attachment.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gpt-input hover:bg-gray-100 dark:hover:bg-white/10 transition-all">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg text-indigo-500">
                <FileText size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium dark:text-white truncate">{post.attachment.name}</div>
                <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Documento</div>
              </div>
            </a>
          )}
        </div>
      )}

      <div className="flex gap-6 pt-3 border-t border-black/5 dark:border-white/10">
        <button onClick={() => onLike(post)} className={`flex items-center gap-1.5 text-xs transition-all ${isLiked ? 'text-red-500 font-bold' : 'text-gray-500 hover:text-red-400'}`}>
          <Heart size={18} className={isLiked ? 'fill-current' : ''} /> <span>{post.likes}</span>
        </button>
        <button onClick={() => setShowComments(!showComments)} className={`flex items-center gap-1.5 text-xs transition-all ${showComments ? 'text-indigo-500 font-bold' : 'text-gray-500 hover:text-indigo-500'}`}>
          <MessageCircle size={18} /> <span>{comments.length}</span>
        </button>
      </div>
      
      {showComments && (
        <div className="mt-4 pt-4 border-t border-black/5 dark:border-white/10 space-y-4 animate-in slide-in-from-top-2 duration-300">
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {comments.map((c: any) => (
              <div key={c.id} className="flex gap-2 items-start">
                <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gpt-input flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-gray-500 dark:text-gray-400 border border-black/5 dark:border-white/5">{c.author_name.charAt(0)}</div>
                <div className="bg-gray-50 dark:bg-gpt-input p-3 rounded-2xl flex-1 shadow-sm border border-black/5 dark:border-white/5">
                  <div className="flex justify-between items-center mb-1">
                    <div className="text-[10px] font-bold dark:text-gray-200">{c.author_name}</div>
                    <div className="text-[9px] text-gray-400">{new Date(c.created_at).toLocaleDateString()}</div>
                  </div>
                  <div className="text-xs dark:text-gray-300 leading-normal">{c.content}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 items-center bg-gray-100 dark:bg-gpt-input rounded-xl p-1.5 pl-3 border border-black/5 dark:border-white/5 focus-within:ring-1 focus-within:ring-gray-300 dark:focus-within:ring-gray-600 transition-all">
            <input 
              type="text" 
              value={commentInput} 
              onChange={(e) => setCommentInput(e.target.value)} 
              placeholder="Escreva um comentário..." 
              className="flex-1 bg-transparent border-none py-1 text-xs dark:text-white outline-none placeholder-gray-500" 
              onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
            />
            <button 
              onClick={handleSend}
              disabled={!commentInput.trim()}
              className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all shadow-sm disabled:opacity-40"
            >
              <Send size={14}/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SocialFeed;