
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { ChatMessage } from './types';
import { generateColoringPageIdeas, generateImage, createChat } from './services/geminiService';
import type { Chat } from "@google/genai";

declare global {
  interface Window {
    jspdf: any;
  }
}

// --- Icon Components ---
const DownloadIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const ChatIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
);

const CloseIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const SendIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
);

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6.343 6.343l1.414 1.414m10.286-2.828l-1.414 1.414M12 21v-4M21 12h-4m-2.828 10.286l-1.414-1.414M6.343 17.657l-1.414-1.414M12 2v4" />
  </svg>
);


// --- UI Components ---

const Spinner: React.FC<{ message: string }> = ({ message }) => (
  <div className="text-center p-4">
    <svg className="animate-spin h-12 w-12 text-pink-500 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    <p className="mt-4 text-lg text-purple-700 font-medium">{message}</p>
  </div>
);

interface ColoringBookFormProps {
    isLoading: boolean;
    onSubmit: (theme: string, childName: string) => void;
}

const ColoringBookForm: React.FC<ColoringBookFormProps> = ({ isLoading, onSubmit }) => {
    const [theme, setTheme] = useState('Space Dinosaurs');
    const [childName, setChildName] = useState('Alex');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(theme, childName);
    };

    return (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-lg w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                <div>
                    <label htmlFor="theme" className="block text-sm font-bold text-purple-700 mb-2">Coloring Book Theme</label>
                    <input
                        type="text"
                        id="theme"
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        className="w-full px-4 py-3 bg-purple-50 rounded-lg border-2 border-purple-200 focus:ring-2 focus:ring-pink-400 focus:border-pink-400 outline-none transition-colors"
                        placeholder="e.g., Magical Forest Animals"
                        required
                    />
                </div>
                <div>
                    <label htmlFor="childName" className="block text-sm font-bold text-purple-700 mb-2">Child's Name</label>
                    <input
                        type="text"
                        id="childName"
                        value={childName}
                        onChange={(e) => setChildName(e.target.value)}
                        className="w-full px-4 py-3 bg-purple-50 rounded-lg border-2 border-purple-200 focus:ring-2 focus:ring-pink-400 focus:border-pink-400 outline-none transition-colors"
                        placeholder="e.g., Lily"
                        required
                    />
                </div>
                <div className="md:col-span-2">
                     <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex items-center justify-center gap-3 bg-pink-500 text-white font-bold py-4 px-6 rounded-xl hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 disabled:bg-pink-300 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                    >
                        {isLoading ? (
                            <>
                                <Spinner message="Generating..." />
                            </>
                        ) : (
                            <>
                                <SparklesIcon className="h-6 w-6"/>
                                Generate My Coloring Book
                            </>
                        )}
                    </button>
                </div>
            </div>
        </form>
    );
};

interface ImageGridProps {
    images: string[];
    childName: string;
    theme: string;
}

const ImageGrid: React.FC<ImageGridProps> = ({ images, childName, theme }) => {
    const [isDownloading, setIsDownloading] = useState(false);

    const handleDownloadPdf = useCallback(async () => {
        setIsDownloading(true);
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'pt', 'a4');
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 40;
        const contentWidth = pageWidth - margin * 2;
        
        // Cover Page
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(36);
        doc.setTextColor('#8b5cf6');
        doc.text('My Coloring Adventure!', pageWidth / 2, 100, { align: 'center' });
        doc.setFontSize(24);
        doc.setTextColor('#ec4899');
        doc.text(`for ${childName}`, pageWidth / 2, 150, { align: 'center' });
        
        const coverImage = `data:image/png;base64,${images[0]}`;
        const img = new Image();
        img.src = coverImage;
        await new Promise(resolve => img.onload = resolve);
        
        const aspectRatio = img.width / img.height;
        let imgWidth = contentWidth * 0.8;
        let imgHeight = imgWidth / aspectRatio;
        doc.addImage(coverImage, 'PNG', (pageWidth - imgWidth) / 2, 220, imgWidth, imgHeight);

        // Coloring Pages
        for (let i = 1; i < images.length; i++) {
            doc.addPage();
            const pageImage = `data:image/png;base64,${images[i]}`;
            const pageImg = new Image();
            pageImg.src = pageImage;
            await new Promise(resolve => pageImg.onload = resolve);

            const pageAspectRatio = pageImg.width / pageImg.height;
            let pageImgWidth = contentWidth;
            let pageImgHeight = pageImgWidth / pageAspectRatio;
            if (pageImgHeight > pageHeight - margin * 2) {
                pageImgHeight = pageHeight - margin * 2;
                pageImgWidth = pageImgHeight * pageAspectRatio;
            }
            const x = (pageWidth - pageImgWidth) / 2;
            const y = (pageHeight - pageImgHeight) / 2;

            doc.addImage(pageImage, 'PNG', x, y, pageImgWidth, pageImgHeight);
        }

        doc.save(`${childName}'s ${theme} Coloring Book.pdf`);
        setIsDownloading(false);
    }, [images, childName, theme]);

    if (!images.length) return null;

    return (
        <div className="mt-12">
            <h2 className="text-3xl font-bold text-center text-purple-800 mb-6">Your Coloring Book is Ready!</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {images.map((img, index) => (
                    <div key={index} className="bg-white p-2 rounded-xl shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
                        <img src={`data:image/png;base64,${img}`} alt={`Coloring page ${index + 1}`} className="w-full h-auto aspect-square object-contain rounded-lg" />
                        <p className="text-center text-sm font-semibold text-gray-600 mt-2">{index === 0 ? 'Cover Page' : `Page ${index}`}</p>
                    </div>
                ))}
            </div>
            <div className="mt-8 text-center">
                <button
                    onClick={handleDownloadPdf}
                    disabled={isDownloading}
                    className="inline-flex items-center justify-center gap-3 bg-purple-600 text-white font-bold py-4 px-8 rounded-xl hover:bg-purple-700 focus:outline-none focus:ring-4 focus:ring-purple-300 disabled:bg-purple-400 transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                    <DownloadIcon className="h-6 w-6"/>
                    {isDownloading ? 'Preparing PDF...' : 'Download as PDF'}
                </button>
            </div>
        </div>
    );
};

const Chatbot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatRef = useRef<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (isOpen && !chatRef.current) {
            chatRef.current = createChat();
             setMessages([{ role: 'model', content: "Hi! How can I help you today?" }]);
        }
    }, [isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userInput.trim() || isLoading || !chatRef.current) return;
        
        const newUserMessage: ChatMessage = { role: 'user', content: userInput };
        setMessages(prev => [...prev, newUserMessage]);
        setUserInput('');
        setIsLoading(true);

        try {
            const response = await chatRef.current.sendMessage({ message: userInput });
            const modelMessage: ChatMessage = { role: 'model', content: response.text };
            setMessages(prev => [...prev, modelMessage]);
        } catch (error) {
            console.error("Chat error:", error);
            const errorMessage: ChatMessage = { role: 'model', content: "Oops! Something went wrong. Please try again." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 bg-purple-600 text-white p-4 rounded-full shadow-lg hover:bg-purple-700 focus:outline-none focus:ring-4 focus:ring-purple-300 transition-transform duration-300 hover:scale-110"
                aria-label="Toggle chatbot"
            >
                <ChatIcon className="h-8 w-8" />
            </button>
            {isOpen && (
                <div className="fixed bottom-24 right-6 w-full max-w-sm h-[32rem] bg-white rounded-2xl shadow-2xl flex flex-col z-50 animate-fade-in-up">
                    <header className="bg-purple-600 text-white p-4 flex justify-between items-center rounded-t-2xl">
                        <h3 className="font-bold text-lg">Helpful Assistant</h3>
                        <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-purple-500 rounded-full">
                            <CloseIcon className="h-6 w-6" />
                        </button>
                    </header>
                    <div className="flex-grow p-4 overflow-y-auto bg-gray-50">
                        <div className="flex flex-col gap-4">
                            {messages.map((msg, index) => (
                                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-xs px-4 py-2 rounded-2xl ${msg.role === 'user' ? 'bg-pink-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                                        <p>{msg.content}</p>
                                    </div>
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="bg-gray-200 text-gray-800 rounded-2xl p-4 rounded-bl-none">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-.3s]"></div>
                                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-.5s]"></div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </div>
                    <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 bg-white rounded-b-2xl">
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                className="w-full px-4 py-2 bg-gray-100 rounded-full border-2 border-transparent focus:ring-2 focus:ring-purple-400 focus:border-purple-400 outline-none transition-colors"
                                placeholder="Ask a question..."
                                disabled={isLoading}
                            />
                            <button type="submit" disabled={isLoading || !userInput.trim()} className="bg-purple-600 text-white p-3 rounded-full hover:bg-purple-700 disabled:bg-purple-300 transition-colors">
                                <SendIcon className="h-5 w-5" />
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
};

// --- Main App Component ---

function App() {
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [currentTheme, setCurrentTheme] = useState('');
  const [currentName, setCurrentName] = useState('');

  const handleGenerate = useCallback(async (theme: string, childName: string) => {
    setIsLoading(true);
    setError(null);
    setGeneratedImages([]);
    setCurrentTheme(theme);
    setCurrentName(childName);

    try {
        setLoadingMessage('Brainstorming fun ideas...');
        const ideas = await generateColoringPageIdeas(theme);
        if (ideas.length === 0) throw new Error('Could not generate ideas.');
        
        const prompts = [
            `Coloring book cover page, featuring '${theme}', black and white thick line art, simple, no shading, fun and inviting for a child`,
            ...ideas.map(idea => `${idea}, coloring book page, black and white, thick line art, simple, no shading, for a child to color`)
        ];

        setLoadingMessage('Drawing the pictures...');
        const imagePromises = prompts.map(prompt => generateImage(prompt));
        const images = await Promise.all(imagePromises);

        setGeneratedImages(images);

    } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
        setIsLoading(false);
        setLoadingMessage('');
    }
  }, []);

  return (
    <>
      <div className="min-h-screen text-gray-800 font-sans p-4 sm:p-8">
        <main className="max-w-5xl mx-auto">
          <header className="text-center mb-8">
            <h1 className="text-4xl sm:text-6xl font-extrabold text-purple-800 drop-shadow-md">AI Coloring Book Factory</h1>
            <p className="mt-4 text-lg text-pink-600">Turn any idea into a magical coloring adventure!</p>
          </header>

          <ColoringBookForm isLoading={isLoading} onSubmit={handleGenerate} />

          {isLoading && (
            <div className="mt-12">
              <Spinner message={loadingMessage} />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white/50 p-2 rounded-xl shadow-lg animate-pulse">
                    <div className="w-full aspect-square bg-gray-300 rounded-lg"></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && <div className="mt-8 text-center bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>}

          {!isLoading && generatedImages.length > 0 && (
            <ImageGrid images={generatedImages} childName={currentName} theme={currentTheme} />
          )}

        </main>
      </div>
      <Chatbot />
    </>
  );
}

export default App;
