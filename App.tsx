import React, { useState, useEffect, useRef } from 'react';
import { 
  Menu, Sparkles,
  Zap, Globe, Code2, Plus, Mic, Headphones,
  ArrowUp, Image as ImageIcon, X, ChevronDown, 
  Lightbulb, ShoppingBag, Telescope, Camera, User as UserIcon, Save,
  BrainCircuit, Video, Palette, Check, Flame, Hexagon, Music, Square
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

import { Message, Role, ChatSession, Theme, Persona, Attachment, GenerationMode } from './types';
import Sidebar from './components/Sidebar';
import MarkdownRenderer from './components/MarkdownRenderer';
import ChatIntLogo from './components/ChatIntLogo';
import Signature from './components/Signature';
import { streamChatResponse, generateTitle, generateImage, generateVideo } from './services/geminiService';

const App: React.FC = () => {
  // --- State ---
  const [theme, setTheme] = useState<Theme>(Theme.LIGHT); 
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  // User State
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('Bạn');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Input & Generation State
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [generationMode, setGenerationMode] = useState<GenerationMode>(GenerationMode.FAST);
  
  // UI State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [persona, setPersona] = useState<Persona>('friendly');
  const [showModeSelector, setShowModeSelector] = useState(false);
  
  // Voice State
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Refs
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // --- Effects ---
  
  // Theme Synchronization
  useEffect(() => {
    const savedTheme = localStorage.getItem('chat_int_theme') as Theme;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme(Theme.DARK);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('chat_int_theme', theme);
    if (theme === Theme.DARK) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Load Sessions & User Info
  useEffect(() => {
    const savedSessions = localStorage.getItem('chat_int_sessions');
    if (savedSessions) {
      try { setSessions(JSON.parse(savedSessions)); } catch (e) {}
    }
    const savedAvatar = localStorage.getItem('chat_int_user_avatar');
    if (savedAvatar) setUserAvatar(savedAvatar);
    
    const savedName = localStorage.getItem('chat_int_user_name');
    if (savedName) setUserName(savedName);
  }, []);

  useEffect(() => {
    localStorage.setItem('chat_int_sessions', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, currentSessionId, isGenerating]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // --- Voice Setup ---
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'vi-VN'; // Vietnamese

        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput(prev => prev + " " + transcript);
            setIsListening(false);
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        
        recognitionRef.current = recognition;
    }
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
        recognitionRef.current?.stop();
    } else {
        setIsListening(true);
        recognitionRef.current?.start();
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // Stop current
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'vi-VN';
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === Theme.LIGHT ? Theme.DARK : Theme.LIGHT);
  };

  // --- File Handlers ---
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        
        reader.onload = (event) => {
            const newAttachment: Attachment = {
                id: uuidv4(),
                type: file.type.startsWith('image/') ? 'image' : 'file',
                mimeType: file.type,
                name: file.name,
                url: URL.createObjectURL(file), // For preview
                base64: event.target?.result as string // For API
            };
            setAttachments(prev => [...prev, newAttachment]);
            setShowAttachMenu(false);
        };
        
        reader.readAsDataURL(file);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setUserAvatar(result);
        localStorage.setItem('chat_int_user_avatar', result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = () => {
     localStorage.setItem('chat_int_user_name', userName);
     setIsProfileModalOpen(false);
  };

  const removeAttachment = (id: string) => {
      setAttachments(prev => prev.filter(a => a.id !== id));
  };

  // --- Chat Handlers ---
  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: uuidv4(),
      title: 'New Chat',
      messages: [],
      createdAt: Date.now(),
      lastUpdatedAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setIsSidebarOpen(false);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) setCurrentSessionId(null);
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
    }
    setIsGenerating(false);
  };

  const handleSendMessage = async () => {
    if ((!input.trim() && attachments.length === 0) || isGenerating) return;

    let activeSessionId = currentSessionId;
    let currentSessions = [...sessions];

    if (!activeSessionId) {
      const newSession: ChatSession = {
        id: uuidv4(),
        title: 'New Chat',
        messages: [],
        createdAt: Date.now(),
        lastUpdatedAt: Date.now()
      };
      activeSessionId = newSession.id;
      currentSessions = [newSession, ...currentSessions];
      setSessions(currentSessions);
      setCurrentSessionId(activeSessionId);
    }

    const currentAttachments = [...attachments];
    const userMessage: Message = {
      id: uuidv4(),
      role: Role.USER,
      content: input.trim(),
      timestamp: Date.now(),
      attachments: currentAttachments
    };

    // Optimistic Update
    setSessions(prev => prev.map(s => s.id === activeSessionId ? {
        ...s,
        messages: [...s.messages, userMessage],
        lastUpdatedAt: Date.now()
    } : s));

    const promptText = input.trim();
    setInput('');
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setIsGenerating(true);

    // Create AbortController for stopping
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const aiMessageId = uuidv4();
    const initialAiMessage: Message = {
      id: aiMessageId,
      role: Role.MODEL,
      content: '', // Start empty
      timestamp: Date.now(),
      mode: generationMode
    };

    setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...s.messages, initialAiMessage] } : s));

    try {
      const sessionToUse = currentSessions.find(s => s.id === activeSessionId);
      const history = sessionToUse ? [...sessionToUse.messages, userMessage] : [userMessage];

      // Generate Title if first message
      if (history.length === 1 && userMessage.content) {
        generateTitle(userMessage.content).then(title => {
           setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, title } : s));
        });
      }

      // --- DISPATCH BASED ON MODE ---
      if (generationMode === GenerationMode.IMAGE) {
         // Image Generation
         setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: s.messages.map(m => m.id === aiMessageId ? { ...m, content: "🎨 Đang xử lý yêu cầu vẽ tranh (Imagen)..." } : m) } : s));
         
         const imageResult = await generateImage(promptText);
         
         const imageAttachment: Attachment = {
             id: uuidv4(),
             type: 'image',
             mimeType: 'image/png', // The backend might return JPEG, but we handle the blob in the service or just pass base64
             url: imageResult.url,
             base64: imageResult.base64
         };
         // Note: imageResult.url from generateImage is a data URL (base64)

         setSessions(prev => prev.map(s => s.id === activeSessionId ? { 
             ...s, 
             messages: s.messages.map(m => m.id === aiMessageId ? { 
                 ...m, 
                 content: `Đã tạo hình ảnh theo yêu cầu: "${promptText}"`,
                 attachments: [imageAttachment] 
             } : m) 
         } : s));

      } else if (generationMode === GenerationMode.VIDEO) {
         // Video Generation
         setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: s.messages.map(m => m.id === aiMessageId ? { ...m, content: "🎬 Đang khởi tạo Veo Engine... Vui lòng chờ 1-2 phút để render video." } : m) } : s));
         
         const videoUrl = await generateVideo(promptText);
         
         const videoAttachment: Attachment = {
             id: uuidv4(),
             type: 'video',
             mimeType: 'video/mp4',
             url: videoUrl
         };

         setSessions(prev => prev.map(s => s.id === activeSessionId ? { 
             ...s, 
             messages: s.messages.map(m => m.id === aiMessageId ? { 
                 ...m, 
                 content: `Đã hoàn tất video: "${promptText}"`,
                 attachments: [videoAttachment] 
             } : m) 
         } : s));

      } else {
         // Text Chat (Fast or Deep)
         let accumulatedText = "";
         // Convert attachments for API
         const apiAttachments = currentAttachments.map(att => ({
             base64: att.base64 || "",
             mimeType: att.mimeType
         }));

         await streamChatResponse(
            history, 
            promptText,
            apiAttachments,
            persona,
            userName,
            generationMode, // Pass mode (Fast or Deep)
            (chunk) => {
              accumulatedText += chunk;
              setSessions(prev => prev.map(s => {
                if (s.id === activeSessionId) {
                  const updatedMessages = [...s.messages];
                  const msgIndex = updatedMessages.findIndex(m => m.id === aiMessageId);
                  if (msgIndex !== -1) {
                    updatedMessages[msgIndex] = { ...updatedMessages[msgIndex], content: accumulatedText };
                  }
                  return { ...s, messages: updatedMessages };
                }
                return s;
              }));
            },
            controller.signal // Pass abort signal
         );
      }

    } catch (error: any) {
       console.error(error);
       setSessions(prev => prev.map(s => s.id === activeSessionId ? {
           ...s,
           messages: s.messages.map(m => m.id === aiMessageId ? { 
             ...m, 
             content: s.messages.find(m => m.id === aiMessageId)?.content + `\n\n⚠️ **${error.message || "Đã dừng hoặc xảy ra lỗi."}**` 
           } : m)
       } : s));
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getModeLabel = (mode: GenerationMode) => {
      switch(mode) {
          case GenerationMode.FAST: return "Nhanh";
          case GenerationMode.DEEP: return "Tư duy";
          case GenerationMode.IMAGE: return "Tạo ảnh";
          case GenerationMode.VIDEO: return "Tạo video";
          default: return "Nhanh";
      }
  };

  const currentSession = sessions.find(s => s.id === currentSessionId);
  const messages = currentSession ? currentSession.messages : [];

  return (
    <div className="flex h-screen bg-white dark:bg-[#212121] text-gray-800 dark:text-gray-100 font-sans overflow-hidden transition-colors duration-200">
      
      <Sidebar 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={(id) => { setCurrentSessionId(id); setIsSidebarOpen(false); }}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        theme={theme}
        toggleTheme={toggleTheme}
        userAvatar={userAvatar}
        userName={userName}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <div className="flex-1 flex flex-col h-full relative w-full bg-white dark:bg-[#212121]">
        
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-3 sticky top-0 bg-white dark:bg-[#212121] z-10 transition-colors">
          <div className="flex items-center gap-2">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-[#2f2f2f] md:hidden text-gray-500 dark:text-gray-400">
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-1 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#2f2f2f] cursor-pointer transition-colors group">
                <span className="text-gray-500 dark:text-gray-300 font-semibold text-lg group-hover:text-gray-800 dark:group-hover:text-white transition-colors">ChatINT 5.0 Ultimate</span>
                <ChevronDown size={16} className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300" />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
             <button 
                onClick={() => setIsProfileModalOpen(true)}
                className="w-8 h-8 rounded-full overflow-hidden border border-gray-200 dark:border-gray-600 hover:ring-2 hover:ring-offset-2 hover:ring-indigo-500 transition"
                title="Cài đặt hồ sơ"
             >
                {userAvatar ? (
                  <img src={userAvatar} alt="User" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">U</div>
                )}
             </button>
          </div>
        </header>

        {/* Profile Settings Modal */}
        {isProfileModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
             <div className="bg-white dark:bg-[#1f1f1f] rounded-2xl shadow-2xl p-6 w-full max-w-md m-4 transform scale-100 animate-in zoom-in-95 duration-200 border border-gray-200 dark:border-gray-700">
                <div className="flex justify-between items-center mb-6">
                   <h2 className="text-xl font-bold text-gray-800 dark:text-white">Hồ sơ của bạn</h2>
                   <button onClick={() => setIsProfileModalOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-[#333] transition">
                      <X size={20} className="text-gray-500" />
                   </button>
                </div>

                <div className="flex flex-col items-center gap-4 mb-6">
                   <div className="relative group">
                      <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-gray-100 dark:border-[#333] shadow-md">
                         {userAvatar ? (
                           <img src={userAvatar} alt="Avatar" className="w-full h-full object-cover" />
                         ) : (
                           <div className="w-full h-full bg-indigo-600 flex items-center justify-center text-white text-4xl font-bold">U</div>
                         )}
                      </div>
                      <button 
                         onClick={() => avatarInputRef.current?.click()}
                         className="absolute bottom-0 right-0 bg-black text-white p-2 rounded-full shadow-lg hover:scale-110 transition"
                      >
                         <Camera size={16} />
                      </button>
                      <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                   </div>
                </div>

                <div className="space-y-4">
                   <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tên hiển thị</label>
                      <input 
                        type="text" 
                        value={userName} 
                        onChange={(e) => setUserName(e.target.value)}
                        className="w-full pl-4 pr-4 py-2 bg-gray-50 dark:bg-[#2a2a2a] border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:text-white transition"
                        placeholder="Nhập tên của bạn"
                      />
                   </div>
                   
                   <button 
                      onClick={handleSaveProfile}
                      className="w-full bg-black dark:bg-white text-white dark:text-black font-semibold py-2.5 rounded-xl hover:opacity-90 transition flex items-center justify-center gap-2 mt-4"
                   >
                      <Save size={18} />
                      Lưu thay đổi
                   </button>
                </div>
             </div>
          </div>
        )}

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto w-full scroll-smooth custom-scrollbar">
          {!currentSession || messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-4 pb-48">
               {/* Logo centered */}
               <div className="mb-10 transform hover:scale-105 transition duration-500 opacity-80">
                   <ChatIntLogo size={120} />
               </div>
               
               {/* Suggestions Grid */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl px-4">
                  <button onClick={() => { setGenerationMode(GenerationMode.IMAGE); setInput("Vẽ một thành phố Cyberpunk"); }} className="p-3 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-[#2f2f2f] text-left text-sm text-gray-600 dark:text-gray-300 transition bg-transparent">
                      <div className="mb-1 text-pink-500"><Palette size={20}/></div>
                      <div>Tạo hình ảnh</div>
                  </button>
                  <button onClick={() => { setGenerationMode(GenerationMode.DEEP); setInput("Phân tích hợp âm bài hát mới nhất của Sơn Tùng MTP"); }} className="p-3 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-[#2f2f2f] text-left text-sm text-gray-600 dark:text-gray-300 transition bg-transparent">
                      <div className="mb-1 text-purple-500"><Music size={20}/></div>
                      <div>Phân tích âm nhạc</div>
                  </button>
                  <button onClick={() => setInput("Giải thích về thuyết tương đối hẹp")} className="p-3 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-[#2f2f2f] text-left text-sm text-gray-600 dark:text-gray-300 transition bg-transparent">
                      <div className="mb-1 text-blue-500"><BrainCircuit size={20}/></div>
                      <div>Tư duy chuyên sâu</div>
                  </button>
                  <button onClick={() => { setGenerationMode(GenerationMode.VIDEO); setInput("Mèo lái xe ô tô neon"); }} className="p-3 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-[#2f2f2f] text-left text-sm text-gray-600 dark:text-gray-300 transition bg-transparent">
                      <div className="mb-1 text-green-500"><Video size={20}/></div>
                      <div>Tạo video ngắn</div>
                  </button>
               </div>
            </div>
          ) : (
            <div className="flex flex-col pb-40 pt-4 w-full px-2 md:px-0">
              {messages.map((msg, idx) => (
                <div key={msg.id} className={`w-full py-4 flex px-4 md:px-6 ${msg.role === Role.USER ? 'justify-end' : 'justify-start'}`}>
                  
                  {/* Message Container */}
                  <div className={`flex flex-col max-w-[90%] md:max-w-[80%] gap-1 ${msg.role === Role.USER ? 'items-end' : 'items-start'}`}>
                    
                    {/* Avatars & Name */}
                    <div className="mb-1 flex items-center gap-2">
                      {msg.role === Role.USER ? (
                         <>
                             <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 ring-2 ring-white dark:ring-[#212121]">
                                 {userAvatar ? <img src={userAvatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center bg-indigo-600 text-white text-xs">U</div>}
                             </div>
                         </>
                      ) : (
                        <>
                            <div className="w-8 h-8 rounded-full overflow-hidden border border-gray-100 dark:border-gray-700 shadow-sm bg-white dark:bg-[#303030]">
                               <ChatIntLogo size={32} />
                            </div>
                            <span className="text-xs text-gray-400 font-medium">
                                ChatINT {msg.mode === GenerationMode.DEEP ? '(Pro)' : msg.mode === GenerationMode.VIDEO ? '(Veo)' : '5.0'}
                            </span>
                        </>
                      )}
                    </div>
                    
                    {/* Message Bubble */}
                    <div className="flex flex-col min-w-0">
                      
                      {/* Attachments */}
                      {msg.attachments && msg.attachments.length > 0 && (
                          <div className={`flex gap-2 mb-2 flex-wrap ${msg.role === Role.USER ? 'justify-end' : ''}`}>
                              {msg.attachments.map(att => {
                                  if (att.type === 'video') {
                                      return (
                                          <video key={att.id} controls autoPlay loop muted className="max-w-full h-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm w-[320px]">
                                              <source src={att.url} type={att.mimeType} />
                                          </video>
                                      );
                                  }
                                  return (
                                      <img key={att.id} src={att.url} alt="attachment" className="max-w-full h-auto max-h-[400px] rounded-xl object-cover border border-gray-200 dark:border-gray-700 shadow-sm" />
                                  );
                              })}
                          </div>
                      )}

                      <div className={`
                         text-[15px] leading-relaxed px-5 py-3 rounded-3xl max-w-full shadow-sm border border-transparent
                         ${msg.role === Role.USER 
                           ? 'bg-[#f4f4f4] dark:bg-[#2f2f2f] text-[#0d0d0d] dark:text-gray-100 rounded-tr-none' 
                           : 'bg-transparent text-gray-800 dark:text-gray-100 pl-0'}
                      `}>
                         {msg.content === '' && isGenerating && idx === messages.length - 1 ? (
                            <div className="flex items-center gap-1.5 h-6">
                              <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce"></span>
                              <span className="w-2 h-2 bg-gray-500 dark:bg-gray-300 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                            </div>
                         ) : (
                           <div className={msg.role === Role.USER ? "" : ""}>
                               <MarkdownRenderer content={msg.content} />
                           </div>
                         )}
                      </div>

                      {msg.role === Role.MODEL && !isGenerating && (
                        <div className="flex items-center gap-2 mt-1 px-1">
                           <button onClick={() => speakText(msg.content)} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition">
                               <Headphones size={14} />
                           </button>
                        </div>
                      )}

                    </div>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input Area - Premium Gemini Style */}
        <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-white via-white to-transparent dark:from-[#212121] dark:via-[#212121] dark:to-transparent pt-10 pb-6 px-4 z-20 transition-colors">
          <div className="max-w-3xl mx-auto">
            
            {/* Attachments Preview */}
            {attachments.length > 0 && (
                <div className="flex gap-3 mb-2 px-2 overflow-x-auto">
                    {attachments.map(att => (
                        <div key={att.id} className="relative group">
                            <img src={att.url} alt="preview" className="h-16 w-16 rounded-xl object-cover border border-gray-200 dark:border-gray-700 shadow-sm" />
                            <button 
                                onClick={() => removeAttachment(att.id)}
                                className="absolute -top-1.5 -right-1.5 bg-gray-900 text-white rounded-full p-0.5 shadow-md hover:scale-110 transition"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Main Input Container */}
            <div className={`
              relative w-full p-3
              bg-[#f0f4f9] dark:bg-[#303030]
              rounded-[32px] 
              border border-transparent
              transition-all duration-200
            `}>
                
                {/* Top Row (Optional if needed) */}
                
                <div className="flex items-end gap-2">
                    {/* Plus Button */}
                    <div className="relative pb-1">
                        <button 
                            onClick={() => setShowAttachMenu(!showAttachMenu)}
                            className="w-10 h-10 rounded-full bg-gray-200 dark:bg-[#424242] text-gray-600 dark:text-gray-300 flex items-center justify-center hover:bg-gray-300 dark:hover:bg-[#505050] transition"
                        >
                            <Plus size={20} strokeWidth={2} />
                        </button>
                        
                         {/* Attach Menu */}
                        {showAttachMenu && (
                            <div className="absolute bottom-14 left-0 w-64 bg-white dark:bg-[#1e1e1e] rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-200 origin-bottom-left">
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex items-center gap-3 w-full p-3 hover:bg-gray-50 dark:hover:bg-[#333] rounded-xl text-left transition-colors"
                                >
                                    <div className="p-2 bg-gray-100 dark:bg-[#333] rounded-lg"><ImageIcon size={18} className="text-gray-600 dark:text-gray-300"/></div>
                                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Thêm ảnh và tệp</span>
                                </button>
                            </div>
                        )}
                         <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
                    </div>

                    {/* Text Area */}
                    <textarea
                        ref={textareaRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Hỏi ChatINT 5.0"
                        className="flex-1 max-h-[150px] bg-transparent border-0 focus:ring-0 focus:outline-none resize-none py-3 text-base text-gray-800 dark:text-gray-100 placeholder-gray-500 leading-relaxed"
                        rows={1}
                        disabled={isGenerating}
                        style={{ minHeight: '48px' }}
                    />
                </div>

                {/* Bottom Row: Mode Selector & Actions */}
                <div className="flex items-center justify-between mt-1 pl-12 pr-1">
                    
                    {/* Mode Selector Button (Left side of bottom row) */}
                    <div className="relative">
                        <button 
                            onClick={() => setShowModeSelector(!showModeSelector)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-[#424242] transition text-sm font-medium text-gray-600 dark:text-gray-300"
                        >
                            {generationMode === GenerationMode.FAST && <Zap size={16} className="text-blue-600" />}
                            {generationMode === GenerationMode.DEEP && <BrainCircuit size={16} className="text-purple-600" />}
                            {generationMode === GenerationMode.IMAGE && <Palette size={16} className="text-pink-600" />}
                            {generationMode === GenerationMode.VIDEO && <Video size={16} className="text-green-600" />}
                            
                            <span>{getModeLabel(generationMode)}</span>
                            <ChevronDown size={14} className="opacity-70" />
                        </button>

                         {/* Premium Mode Dropdown */}
                        {showModeSelector && (
                            <div className="absolute bottom-10 left-0 w-[300px] bg-white dark:bg-[#1e1e1e] rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
                                <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                                    <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Gemini 3</h3>
                                    
                                    <button onClick={() => { setGenerationMode(GenerationMode.FAST); setShowModeSelector(false); }} className="flex items-start gap-3 w-full p-2 hover:bg-gray-50 dark:hover:bg-[#333] rounded-xl transition text-left group">
                                        <div className="mt-1"><Zap size={20} className="text-blue-500 group-hover:scale-110 transition" /></div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <div className="font-semibold text-gray-800 dark:text-white">Nhanh</div>
                                                <span className="bg-blue-100 text-blue-600 text-[10px] px-1.5 py-0.5 rounded-full font-bold">Mới</span>
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">Trả lời nhanh</div>
                                        </div>
                                        {generationMode === GenerationMode.FAST && <Check size={16} className="ml-auto text-blue-600" />}
                                    </button>

                                    <button onClick={() => { setGenerationMode(GenerationMode.DEEP); setShowModeSelector(false); }} className="flex items-start gap-3 w-full p-2 hover:bg-gray-50 dark:hover:bg-[#333] rounded-xl transition text-left mt-1 group">
                                        <div className="mt-1"><BrainCircuit size={20} className="text-purple-500 group-hover:scale-110 transition" /></div>
                                        <div>
                                            <div className="font-semibold text-gray-800 dark:text-white">Tư duy</div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">Giải quyết các vấn đề phức tạp</div>
                                        </div>
                                        {generationMode === GenerationMode.DEEP && <Check size={16} className="ml-auto text-purple-600" />}
                                    </button>
                                </div>
                                <div className="p-2 bg-gray-50 dark:bg-[#252525]">
                                    <button onClick={() => { setGenerationMode(GenerationMode.IMAGE); setShowModeSelector(false); }} className="flex items-center gap-3 w-full p-2 hover:bg-white dark:hover:bg-[#333] rounded-lg transition text-left text-sm text-gray-700 dark:text-gray-200">
                                        <Palette size={16} className="text-pink-500" />
                                        <span>Tạo ảnh (Imagen)</span>
                                    </button>
                                    <button onClick={() => { setGenerationMode(GenerationMode.VIDEO); setShowModeSelector(false); }} className="flex items-center gap-3 w-full p-2 hover:bg-white dark:hover:bg-[#333] rounded-lg transition text-left text-sm text-gray-700 dark:text-gray-200">
                                        <Video size={16} className="text-green-500" />
                                        <span>Tạo video (Veo)</span>
                                    </button>
                                </div>
                                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-center">
                                    <button className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                                        Nâng cấp lên Google AI Plus
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Actions */}
                    <div className="flex items-center gap-2">
                        {isGenerating ? (
                            <button
                                onClick={handleStopGeneration}
                                className="w-10 h-10 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center hover:opacity-90 transition-all shadow-md group"
                                title="Dừng trả lời"
                            >
                                <Square size={16} fill="currentColor" className="group-hover:scale-110 transition-transform" />
                            </button>
                        ) : (
                            (input.trim() || attachments.length > 0) ? (
                                <button
                                    onClick={handleSendMessage}
                                    className="w-10 h-10 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center hover:opacity-90 transition-all shadow-md"
                                >
                                    <ArrowUp size={20} strokeWidth={2.5} />
                                </button>
                            ) : (
                                <button 
                                    onClick={toggleVoiceInput}
                                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all hover:bg-gray-200 dark:hover:bg-[#424242] ${isListening ? 'bg-red-100 text-red-600 animate-pulse' : 'text-gray-600 dark:text-gray-300'}`}
                                >
                                    {isListening ? <Mic size={20} /> : <Mic size={22} />}
                                </button>
                            )
                        )}
                    </div>
                </div>

            </div>
            
            <div className="text-center mt-3 text-[11px] text-gray-400 dark:text-gray-500">
              ChatINT có thể mắc lỗi. Hãy kiểm tra các thông tin quan trọng.
            </div>
          </div>
        </div>

        {/* Footer Signature */}
        <div className="fixed bottom-2 right-4 z-50 pointer-events-none hidden md:block">
           <Signature className="transform scale-90 opacity-90" />
        </div>

      </div>
    </div>
  );
};

export default App;