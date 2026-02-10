import React from 'react';
import { Plus, Trash2, X, Search, MoreHorizontal, Sun, Moon } from 'lucide-react';
import { ChatSession, Theme } from '../types';
import ChatIntLogo from './ChatIntLogo';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  theme: Theme;
  toggleTheme: () => void;
  userAvatar: string | null;
  userName: string;
  onOpenProfile: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  theme,
  toggleTheme,
  userAvatar,
  userName,
  onOpenProfile
}) => {
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredSessions = sessions.filter(session => 
    session.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={`
          fixed md:static inset-y-0 left-0 z-40
          w-[260px] flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          bg-[#f9f9f9] dark:bg-[#171717] border-r border-gray-200 dark:border-none
        `}
      >
        {/* Header / New Chat */}
        <div className="p-3 flex items-center justify-between">
            <button
                onClick={onNewChat}
                className="flex-1 flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-[#212121] transition-colors group text-sm"
            >
                <div className="flex items-center gap-3">
                    {/* Fixed: Larger container (w-10 h-10), Black Border (border-black), Larger Logo (size 28) */}
                    <div className="w-10 h-10 bg-white dark:bg-[#333] rounded-full border-2 border-black dark:border-gray-500 flex items-center justify-center shrink-0 shadow-sm">
                        <ChatIntLogo size={28} />
                    </div>
                    <span className="font-medium text-gray-700 dark:text-white text-base">Chat mới</span>
                </div>
                <Plus size={18} className="text-gray-400 group-hover:text-gray-700 dark:group-hover:text-white" />
            </button>
            <button onClick={onClose} className="md:hidden p-2 text-gray-400">
                <X size={20} />
            </button>
        </div>

        {/* Search */}
        {sessions.length > 5 && (
            <div className="px-3 pb-2">
                <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input 
                    type="text"
                    placeholder="Tìm kiếm..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-[#212121] border border-gray-200 dark:border-none rounded-md text-xs text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-gray-300 dark:focus:ring-gray-600 placeholder-gray-500"
                    />
                </div>
            </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto px-2 custom-scrollbar">
            <div className="text-xs font-medium text-gray-500 px-2 py-2">Hôm nay</div>
            {filteredSessions.map((session) => (
              <div
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`
                  group relative flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer text-sm transition-colors
                  ${currentSessionId === session.id 
                    ? 'bg-gray-200 dark:bg-[#212121] text-gray-900 dark:text-white font-medium' 
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#212121]'}
                `}
              >
                <span className="truncate flex-1">{session.title}</span>
                
                {/* Options (visible on hover or active) */}
                <div className={`absolute right-1 flex items-center pl-2 ${currentSessionId === session.id ? 'opacity-100 bg-gray-200 dark:bg-[#212121]' : 'opacity-0 group-hover:opacity-100 group-hover:bg-gray-200 dark:group-hover:bg-[#212121]'}`}>
                    <button
                        onClick={(e) => onDeleteSession(session.id, e)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
              </div>
            ))}
        </div>

        {/* Footer / User Profile & Theme Toggle */}
        <div className="p-3 border-t border-gray-200 dark:border-white/5 space-y-1">
          {/* Theme Toggle Button */}
          <button 
             onClick={toggleTheme}
             className="flex items-center gap-3 w-full px-2 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-[#212121] transition-colors text-sm text-left text-gray-700 dark:text-gray-200"
          >
             {theme === Theme.LIGHT ? <Moon size={18} /> : <Sun size={18} />}
             <span>{theme === Theme.LIGHT ? 'Chế độ tối' : 'Chế độ sáng'}</span>
          </button>

          {/* User Profile */}
          <button 
             onClick={onOpenProfile}
             className="flex items-center gap-3 w-full px-2 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-[#212121] transition-colors text-sm text-left"
          >
             <div className="w-8 h-8 rounded-full overflow-hidden bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                 {userAvatar ? <img src={userAvatar} className="w-full h-full object-cover" /> : 'U'}
             </div>
             <div className="flex-1 truncate">
               <div className="font-medium text-gray-900 dark:text-white truncate">{userName}</div>
               <div className="text-xs text-gray-500 dark:text-gray-400">Thiết lập tài khoản</div>
             </div>
             <MoreHorizontal size={16} className="text-gray-400" />
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
