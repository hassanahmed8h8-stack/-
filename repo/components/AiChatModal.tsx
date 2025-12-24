
import React, { useState, useEffect, useRef } from 'react';
import type { Order } from '../types';
import { GoogleGenAI, Chat } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CloseIcon, SparklesIcon, UserIcon } from './icons';
import { useAccessibility } from '../contexts/AccessibilityContext';

// Define message structure
interface Message {
    role: 'user' | 'model';
    text: string;
}

// Function to simplify order data for the AI to save tokens and improve focus
const simplifyOrdersForAI = (orders: Order[]): string => {
    if (orders.length === 0) {
        return "لا توجد بيانات طلبات لعرضها حالياً.";
    }
    const simplified = orders.map(o => ({
        id: o.id,
        product: o.product,
        price: o.price,
        status: o.status,
        date: o.date.split('T')[0],
        province: o.province,
        platform: o.salesPlatform,
        payment: o.paymentMethod
    }));
    return JSON.stringify(simplified, null, 2);
};

const AiChatModal: React.FC<{ orders: Order[]; onClose: () => void }> = ({ orders, onClose }) => {
    const { speak } = useAccessibility();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [chat, setChat] = useState<Chat | null>(null);

    const chatContainerRef = useRef<HTMLDivElement>(null);

    // Initialize chat session
    useEffect(() => {
        const initializeChat = () => {
            try {
                // Ensure API Key exists
                if (!process.env.API_KEY) {
                    const msg = "لم يتم العثور على مفتاح API. يرجى التأكد من إعداد process.env.API_KEY";
                    setError(msg);
                    setMessages([{ role: 'model', text: '⚠️ عذراً، الخدمة غير متاحة لعدم توفر مفتاح API.' }]);
                    return;
                }

                const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
                const orderData = simplifyOrdersForAI(orders);
                
                // System instruction to give the AI a persona and data access
                const systemInstruction = `
                    أنت مساعد ذكي لمدير متجر إلكتروني يسمى "لايت ستور".
                    تتحدث اللغة العربية بطلاقة وودية.
                    لديك صلاحية الوصول إلى بيانات الطلبات التالية بصيغة JSON:
                    ${orderData}

                    مهامك:
                    1. الإجابة عن أسئلة المستخدم بخصوص المبيعات، الأرباح، عدد الطلبات، والمحافظات.
                    2. تحليل البيانات واستخراج إحصائيات مفيدة.
                    3. كن دقيقاً في الحسابات الرقمية.
                    4. عند عرض قوائم، استخدم تنسيق Markdown.
                    5. إذا سُئلت عن شيء خارج نطاق الطلبات، أجب بأدب وحاول المساعدة في سياق إدارة المتجر.
                `;

                const newChat = ai.chats.create({
                    model: 'gemini-2.5-flash',
                    config: { 
                        systemInstruction: systemInstruction,
                        temperature: 0.7, // Creative but focused
                    },
                });
                
                setChat(newChat);
                setMessages([{ role: 'model', text: 'مرحباً بك! 🤖\nأنا مساعدك الذكي. لقد اطلعت على جميع طلباتك. يمكنك سؤالي عن الأرباح، حالة الطلبات، أو أي تحليل تريده.' }]);

            } catch (e: any) {
                console.error("AI Init Error:", e);
                setError("حدث خطأ في الاتصال بالذكاء الاصطناعي.");
            }
        };

        initializeChat();
    }, [orders]);

    // Auto-scroll to bottom
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    const handleClose = () => {
        speak('تم إغلاق المساعد الذكي');
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading || !chat) return;

        const userText = input;
        setInput('');
        setMessages(prev => [...prev, { role: 'user', text: userText }]);
        setIsLoading(true);

        try {
            // Fix: Send message as a direct string property
            const result = await chat.sendMessage({ 
                message: userText
            });
            const responseText = result.text;
            
            if (responseText) {
                setMessages(prev => [...prev, { role: 'model', text: responseText }]);
                speak('تم استلام الرد');
            } else {
                setMessages(prev => [...prev, { role: 'model', text: 'عذراً، لم يصل رد من الخادم.' }]);
            }
        } catch (e: any) {
            console.error("Chat Error:", e);
            let errorMessage = 'عذراً، حدث خطأ أثناء معالجة طلبك. حاول مرة أخرى.';
            if (e.message) {
                 errorMessage += ` (${e.message})`;
            }
            setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
        } finally {
            setIsLoading(false);
        }
    };
    
    const inputClasses = "w-full pl-4 pr-12 py-3 rounded-xl shadow-inner-sm text-gray-900 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none bg-white/40 dark:bg-black/40 border border-white/30 dark:border-white/10 focus:ring-2 focus:ring-primary-400/80";

    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
            <div className="glass rounded-3xl shadow-2xl w-full max-w-2xl transform transition-all h-[85vh] flex flex-col border border-white/20">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b border-white/10 flex-shrink-0 bg-white/5">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-full bg-gradient-to-br from-primary-400 to-purple-600 shadow-lg">
                            <SparklesIcon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white">المساعد الذكي (Gemini)</h2>
                            <p className="text-xs text-primary-600 dark:text-primary-300 font-medium">متصل بقاعدة البيانات</p>
                        </div>
                    </div>
                    <button onClick={handleClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-red-500/20 hover:text-red-500 transition text-gray-600 dark:text-gray-300">
                       <CloseIcon className="w-6 h-6" />
                    </button>
                </div>

                {/* Chat Area */}
                <div ref={chatContainerRef} className="flex-grow p-5 overflow-y-auto custom-scrollbar space-y-5">
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex items-end gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-md ${msg.role === 'user' ? 'bg-gray-200 dark:bg-gray-700' : 'bg-gradient-to-br from-primary-500 to-purple-600'}`}>
                                {msg.role === 'user' ? <UserIcon className="w-5 h-5 text-gray-600 dark:text-gray-300"/> : <SparklesIcon className="w-5 h-5 text-white"/>}
                            </div>
                            
                            <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
                                msg.role === 'user' 
                                ? 'bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 rounded-br-none' 
                                : 'glass border border-white/10 text-gray-900 dark:text-gray-100 rounded-bl-none'
                            }`}>
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    {isLoading && (
                        <div className="flex items-end gap-3">
                             <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-md">
                                <SparklesIcon className="w-5 h-5 text-white"/>
                            </div>
                            <div className="glass px-4 py-3 rounded-2xl rounded-bl-none flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce"></div>
                            </div>
                        </div>
                    )}
                    {error && (
                        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-center text-sm">
                            {error}
                        </div>
                    )}
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-white/10 bg-white/5 flex-shrink-0">
                    <form onSubmit={handleSubmit} className="relative">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="اسأل عن إجمالي الأرباح، أو عدد الطلبات..."
                            className={inputClasses}
                            disabled={isLoading}
                            autoFocus
                        />
                        <button 
                            type="submit" 
                            disabled={isLoading || !input.trim()} 
                            className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:hover:bg-primary-600 transition-colors shadow-md"
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 transform rotate-90">
                                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                                </svg>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AiChatModal;
