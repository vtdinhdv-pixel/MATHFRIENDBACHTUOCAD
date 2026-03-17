/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Trophy, 
  Map, 
  Camera, 
  Send, 
  User, 
  ChevronRight, 
  Star, 
  Zap,
  BookOpen,
  LayoutDashboard,
  Menu,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { cn } from './lib/utils';
import { Message, UserStats, Badge, DailyTask, MATH_TOPICS, QuizQuestion } from './types';
import { getOctopusResponse, generateQuiz } from './services/gemini';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';

const INITIAL_STATS: UserStats = {
  xp: 0,
  level: 1,
  badges: [
    { id: '1', name: 'Người mới', description: 'Bắt đầu hành trình chinh phục Toán học', icon: '🌱', unlockedAt: Date.now() }
  ],
  dailyTasks: [
    { id: 'd1', title: 'Hỏi AD một bài toán khó', completed: false, reward: 50 },
    { id: 'd2', title: 'Hoàn thành 1 bài luyện tập', completed: false, reward: 100 },
  ],
  knowledgeMap: {
    "Số tự nhiên": 20,
    "Số nguyên": 10,
    "Phân số": 5,
    "Số thập phân": 0,
    "Hình học trực quan": 15,
    "Hình học phẳng": 0,
    "Tính toán xác suất": 0
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'dashboard' | 'map'>('chat');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<UserStats>(INITIAL_STATS);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const [isQuizMode, setIsQuizMode] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedStats = localStorage.getItem('math_friend_stats');
    if (savedStats) setStats(JSON.parse(savedStats));

    const savedMessages = localStorage.getItem('math_friend_messages');
    if (savedMessages) setMessages(JSON.parse(savedMessages));
    else {
      setMessages([{
        id: 'welcome',
        role: 'model',
        content: 'Chào em! AD là Bạch tuộc AD đây. Hôm nay có bài Toán lớp 6 nào làm khó em không? Đừng ngần ngại chia sẻ với AD nhé! 🐙✨',
        timestamp: Date.now()
      }]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('math_friend_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('math_friend_messages', JSON.stringify(messages));
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const completeDailyTask = (taskId: string) => {
    setStats(prev => {
      const taskIndex = prev.dailyTasks.findIndex(t => t.id === taskId);
      if (taskIndex === -1 || prev.dailyTasks[taskIndex].completed) return prev;
      
      const newTasks = [...prev.dailyTasks];
      newTasks[taskIndex] = { ...newTasks[taskIndex], completed: true };
      
      const newXP = prev.xp + newTasks[taskIndex].reward;
      const newLevel = Math.floor(newXP / 500) + 1;
      
      const newBadges = [...prev.badges];
      if (newLevel >= 2 && !newBadges.find(b => b.id === '2')) {
        newBadges.push({ id: '2', name: 'Chăm chỉ', description: 'Đạt cấp độ 2', icon: '⭐', unlockedAt: Date.now() });
      }
      
      return { ...prev, xp: newXP, level: newLevel, dailyTasks: newTasks, badges: newBadges };
    });
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!inputText.trim() && !selectedImage) || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText,
      timestamp: Date.now(),
      image: selectedImage || undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setSelectedImage(null);
    setIsLoading(true);

    try {
      const response = await getOctopusResponse([...messages, userMsg], userMsg.image);
      const modelMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: response,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, modelMsg]);
      
      // Award XP for asking
      updateXP(10);
      completeDailyTask('d1');
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateXP = (amount: number) => {
    setStats(prev => {
      const newXP = prev.xp + amount;
      const newLevel = Math.floor(newXP / 500) + 1;
      return { ...prev, xp: newXP, level: newLevel };
    });
  };

  const handleGenerateQuiz = async (topic: string) => {
    setIsGeneratingQuiz(true);
    setQuizQuestions([]);
    setCurrentQuizIndex(0);
    setIsQuizMode(true);
    setActiveTab('chat');
    
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'model',
      content: `AD đang chuẩn bị 3 câu hỏi trắc nghiệm siêu thú vị về phần **${topic}** cho em đây. Đợi AD một lát nhé! 🐙✨`,
      timestamp: Date.now()
    }]);

    const questions = await generateQuiz(topic);
    if (questions && questions.length > 0) {
      setQuizQuestions(questions);
    } else {
      setIsQuizMode(false);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        content: `AD đang gặp chút trục trặc khi tạo câu hỏi. Em thử lại sau nhé! 🐙`,
        timestamp: Date.now()
      }]);
    }
    setIsGeneratingQuiz(false);
  };

  const handleAnswerSubmit = (selectedIndex: number) => {
    const currentQ = quizQuestions[currentQuizIndex];
    const isCorrect = selectedIndex === currentQ.correctAnswerIndex;
    
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'user',
      content: `Em chọn đáp án: ${currentQ.options[selectedIndex]}`,
      timestamp: Date.now()
    }]);

    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: isCorrect 
          ? `**CHÍNH XÁC! 🎉**\n\n${currentQ.explanation}` 
          : `**Chưa chính xác rồi em ơi! 😅**\n\n${currentQ.explanation}`,
        timestamp: Date.now()
      }]);

      if (isCorrect) {
        updateXP(20);
      }

      if (currentQuizIndex + 1 < quizQuestions.length) {
        setCurrentQuizIndex(prev => prev + 1);
      } else {
        setTimeout(() => {
          setIsQuizMode(false);
          setQuizQuestions([]);
          completeDailyTask('d2');
          setMessages(prev => [...prev, {
            id: (Date.now() + 2).toString(),
            role: 'model',
            content: `**Tuyệt vời!** Em đã hoàn thành bài luyện tập. AD đã cộng điểm XP cho em rồi nhé! 🎁`,
            timestamp: Date.now()
          }]);
        }, 1500);
      }
    }, 500);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex h-screen bg-sea-light overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-sea-dark text-white transition-transform duration-300 lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 octopus-gradient rounded-xl flex items-center justify-center text-2xl shadow-lg">
              🐙
            </div>
            <h1 className="font-serif text-xl font-bold tracking-tight">Math Friend</h1>
          </div>

          <nav className="space-y-2 flex-1">
            <SidebarLink 
              icon={<MessageSquare size={20} />} 
              label="Hỏi đáp cùng AD" 
              active={activeTab === 'chat'} 
              onClick={() => { setActiveTab('chat'); setIsSidebarOpen(false); }} 
            />
            <SidebarLink 
              icon={<LayoutDashboard size={20} />} 
              label="Bảng thành tích" 
              active={activeTab === 'dashboard'} 
              onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} 
            />
            <SidebarLink 
              icon={<Map size={20} />} 
              label="Bản đồ kiến thức" 
              active={activeTab === 'map'} 
              onClick={() => { setActiveTab('map'); setIsSidebarOpen(false); }} 
            />
          </nav>

          <div className="mt-auto pt-6 border-t border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <User size={20} />
              </div>
              <div>
                <p className="text-sm font-medium">Học sinh lớp 6</p>
                <p className="text-xs text-white/60">Cấp độ {stats.level}</p>
              </div>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div 
                className="h-full bg-octopus transition-all duration-500" 
                style={{ width: `${(stats.xp % 500) / 5}%` }}
              />
            </div>
            <p className="text-[10px] mt-1 text-right text-white/40">{stats.xp % 500} / 500 XP</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative">
        {/* Header */}
        <header className="h-16 border-b border-slate-200 bg-white/50 backdrop-blur-sm flex items-center justify-between px-6 lg:px-10">
          <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 -ml-2">
            <Menu size={24} />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-octopus font-bold">
              {activeTab === 'chat' && "Hỏi đáp cùng AD"}
              {activeTab === 'dashboard' && "Bảng thành tích"}
              {activeTab === 'map' && "Bản đồ kiến thức"}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 bg-octopus/10 text-octopus px-3 py-1 rounded-full text-sm font-bold">
              <Star size={16} fill="currentColor" />
              {stats.xp}
            </div>
          </div>
        </header>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-3xl mx-auto h-full flex flex-col"
              >
                <div className="flex-1 space-y-6 pb-24">
                  {messages.map((msg) => (
                    <div key={msg.id} className={cn(
                      "flex gap-4",
                      msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                    )}>
                      <div className={cn(
                        "w-10 h-10 rounded-2xl flex-shrink-0 flex items-center justify-center text-xl shadow-sm",
                        msg.role === 'model' ? "octopus-gradient text-white" : "bg-white text-slate-400"
                      )}>
                        {msg.role === 'model' ? "🐙" : <User size={20} />}
                      </div>
                      <div className={cn(
                        "max-w-[80%] space-y-2",
                        msg.role === 'user' ? "items-end" : "items-start"
                      )}>
                        <div className={cn(
                          "p-4 rounded-3xl shadow-sm",
                          msg.role === 'model' ? "bg-white text-slate-800 rounded-tl-none" : "bg-octopus text-white rounded-tr-none"
                        )}>
                          {msg.image && (
                            <img src={msg.image} alt="Uploaded" className="max-w-full rounded-xl mb-3 border border-white/20" />
                          )}
                          <div className="markdown-body">
                            <Markdown>{msg.content}</Markdown>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-400 px-2">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-4">
                      <div className="w-10 h-10 rounded-2xl octopus-gradient flex items-center justify-center text-xl animate-bounce">
                        🐙
                      </div>
                      <div className="bg-white p-4 rounded-3xl rounded-tl-none shadow-sm flex gap-1">
                        <div className="w-2 h-2 bg-octopus/40 rounded-full animate-pulse" />
                        <div className="w-2 h-2 bg-octopus/60 rounded-full animate-pulse delay-75" />
                        <div className="w-2 h-2 bg-octopus/80 rounded-full animate-pulse delay-150" />
                      </div>
                    </div>
                  )}
                  {isQuizMode && quizQuestions.length > 0 && !isGeneratingQuiz && (
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-octopus/20 mb-6 mx-4 lg:mx-0">
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-sm font-bold text-octopus">Câu hỏi {currentQuizIndex + 1} / {quizQuestions.length}</span>
                        <div className="w-8 h-8 rounded-full octopus-gradient flex items-center justify-center text-white text-sm shadow-md animate-bounce">
                          🎯
                        </div>
                      </div>
                      <h3 className="font-medium text-lg mb-6 leading-relaxed">
                        {quizQuestions[currentQuizIndex].question}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {quizQuestions[currentQuizIndex].options.map((opt, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleAnswerSubmit(idx)}
                            className="p-4 rounded-xl border-2 border-slate-100 hover:border-octopus hover:bg-octopus/5 text-left transition-all duration-200"
                          >
                            <span className="font-bold mr-2 text-slate-400">{String.fromCharCode(65 + idx)}.</span>
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input Area */}
                <div className="fixed bottom-6 left-4 right-4 lg:left-auto lg:right-auto lg:w-[calc(100%-16rem-5rem)] max-w-3xl mx-auto">
                  <div className="glass-card p-2 flex flex-col gap-2">
                    {selectedImage && (
                      <div className="px-4 pt-2 relative">
                        <img src={selectedImage} alt="Preview" className="h-20 w-20 object-cover rounded-lg border border-slate-200" />
                        <button 
                          onClick={() => setSelectedImage(null)}
                          className="absolute top-1 left-18 bg-red-500 text-white rounded-full p-1 shadow-lg"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )}
                    <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                      <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-3 text-slate-400 hover:text-octopus transition-colors"
                      >
                        <Camera size={24} />
                      </button>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        ref={fileInputRef}
                        onChange={handleImageUpload}
                      />
                      <input 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Nhập bài toán hoặc câu hỏi của em..."
                        className="flex-1 bg-transparent py-3 px-2 focus:outline-none text-sm"
                      />
                      <button 
                        disabled={isLoading || isQuizMode || (!inputText.trim() && !selectedImage)}
                        className="w-12 h-12 rounded-2xl octopus-gradient text-white flex items-center justify-center shadow-lg disabled:opacity-50 disabled:grayscale transition-all hover:scale-105 active:scale-95"
                      >
                        <Send size={20} />
                      </button>
                    </form>
                  </div>
                  <p className="text-center text-[10px] text-slate-400 mt-2 font-medium tracking-wide">AD có thể nhầm lẫn. Hãy luôn kiểm tra lại kết quả em nhé!</p>
                </div>
              </motion.div>
            )}

            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <StatCard 
                    icon={<Zap className="text-yellow-500" />} 
                    label="Cấp độ" 
                    value={stats.level} 
                    subValue={`${stats.xp % 500}/500 XP`}
                  />
                  <StatCard 
                    icon={<Trophy className="text-octopus" />} 
                    label="Huy hiệu" 
                    value={stats.badges.length} 
                    subValue="Đã mở khóa"
                  />
                  <StatCard 
                    icon={<BookOpen className="text-blue-500" />} 
                    label="Bài đã hỏi" 
                    value={Math.floor(messages.length / 2)} 
                    subValue="Tổng số"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Daily Tasks */}
                  <div className="glass-card p-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Star className="text-octopus" size={20} fill="currentColor" />
                      Nhiệm vụ hàng ngày
                    </h3>
                    <div className="space-y-3">
                      {stats.dailyTasks.map(task => (
                        <div key={task.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-6 h-6 rounded-full border-2 flex items-center justify-center",
                              task.completed ? "bg-green-500 border-green-500 text-white" : "border-slate-300"
                            )}>
                              {task.completed && <ChevronRight size={14} />}
                            </div>
                            <span className={cn("text-sm", task.completed && "line-through text-slate-400")}>
                              {task.title}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-octopus">+{task.reward} XP</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="glass-card p-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Trophy className="text-octopus" size={20} />
                      Huy hiệu của em
                    </h3>
                    <div className="grid grid-cols-3 gap-4">
                      {stats.badges.map(badge => (
                        <div key={badge.id} className="flex flex-col items-center text-center gap-2">
                          <div className="w-16 h-16 rounded-full bg-octopus/10 flex items-center justify-center text-3xl shadow-inner">
                            {badge.icon}
                          </div>
                          <p className="text-[10px] font-bold leading-tight">{badge.name}</p>
                        </div>
                      ))}
                      <div className="flex flex-col items-center text-center gap-2 opacity-30 grayscale">
                        <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center text-3xl">
                          🔒
                        </div>
                        <p className="text-[10px] font-bold leading-tight">Chuyên gia</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'map' && (
              <motion.div 
                key="map"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="max-w-4xl mx-auto"
              >
                <div className="glass-card p-8">
                  <div className="mb-8">
                    <h2 className="text-2xl font-serif font-bold mb-2">Bản đồ kiến thức lớp 6</h2>
                    <p className="text-slate-500 text-sm">Xem sự tiến bộ của em qua biểu đồ Radar nhé!</p>
                  </div>

                  <div className="h-[300px] w-full mb-8">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={
                        Object.entries(stats.knowledgeMap).map(([topic, value]) => ({
                          subject: topic,
                          A: value,
                          fullMark: 100,
                        }))
                      }>
                        <PolarGrid stroke="#e2e8f0" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar name="Độ hiểu biết (%)" dataKey="A" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.6} />
                        <RechartsTooltip wrapperStyle={{ pointerEvents: 'auto' }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-10 p-6 bg-octopus/5 rounded-3xl border border-octopus/10 flex items-start gap-4">
                    <div className="text-3xl">💡</div>
                    <div className="flex-1">
                      <h4 className="font-bold text-octopus mb-1">Lời khuyên từ AD</h4>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        Em đang làm rất tốt phần <b>Số tự nhiên</b>! Tuy nhiên, phần <b>Phân số</b> và <b>Số nguyên</b> vẫn còn hơi mới mẻ. Hãy thử làm một bài luyện tập nhỏ để nâng cao trình độ nhé!
                      </p>
                      <button 
                        onClick={() => handleGenerateQuiz("Phân số và Số Nguyên")}
                        disabled={isGeneratingQuiz}
                        className="px-4 py-2 bg-octopus text-white rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90 transition-all disabled:opacity-50"
                      >
                        {isGeneratingQuiz ? 'Đang tạo bài tập...' : 'Tạo bài luyện tập ngay'}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}

function SidebarLink({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-200 text-sm font-medium",
        active 
          ? "bg-white text-sea-dark shadow-lg" 
          : "text-white/60 hover:bg-white/5 hover:text-white"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function StatCard({ icon, label, value, subValue }: { icon: React.ReactNode, label: string, value: string | number, subValue: string }) {
  return (
    <div className="glass-card p-6 flex items-center gap-4">
      <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-xl">
        {icon}
      </div>
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
        <p className="text-[10px] text-slate-400">{subValue}</p>
      </div>
    </div>
  );
}
