
import React, { useState } from 'react';
import { X, User, Briefcase, FileText, Loader2, Save } from 'lucide-react';
import { UserProfile } from '../types';
import { supabase } from '../services/supabaseClient';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  onUpdate: (updated: UserProfile) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, profile, onUpdate }) => {
  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    setLoading(true);
    const updated = { ...profile, name, role, bio };
    const { error } = await supabase.from('profiles').update({ name, role, bio }).eq('id', profile.id);
    
    if (!error) {
      onUpdate(updated);
      onClose();
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#242526] w-full max-w-md rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold dark:text-white">Editar Perfil</h2>
            <button onClick={onClose} className="text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 p-1 rounded-full"><X size={20}/></button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome</label>
              <div className="relative">
                <User className="absolute left-3 top-3 text-gray-400" size={18} />
                <input value={name} onChange={e => setName(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-[#18191a] border border-gray-200 dark:border-gray-700 rounded-xl dark:text-white" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cargo / Especialidade</label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-3 text-gray-400" size={18} />
                <input value={role} onChange={e => setRole(e.target.value)} placeholder="Ex: Desenvolvedor, Estudante..." className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-[#18191a] border border-gray-200 dark:border-gray-700 rounded-xl dark:text-white" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bio</label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 text-gray-400" size={18} />
                <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-[#18191a] border border-gray-200 dark:border-gray-700 rounded-xl dark:text-white resize-none" />
              </div>
            </div>
          </div>

          <button onClick={handleSave} disabled={loading} className="w-full mt-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
            {loading ? <Loader2 className="animate-spin" size={20}/> : <><Save size={18}/> Salvar Alterações</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
