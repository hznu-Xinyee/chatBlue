import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, Paperclip, Upload, RefreshCw, Trash2, X, User } from 'lucide-react';
import MessageBubble from './MessageBubble';
import AttachmentPreview from './AttachmentPreview';
import UrlConfirmationCard from './UrlConfirmationCard';
import BlueprintConfirmModal from './BlueprintConfirmModal';
import ProductInfoForm from './ProductInfoForm';

// Define types inline to avoid import issues
interface Attachment {
  type: 'image' | 'url';
  url: string;
  preview?: string;
  metadata?: {
    title?: string;
    description?: string;
    parsedData?: any;
    imageAnalysis?: any;
  };
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  attachments?: Attachment[];
  metadata?: {
    showRetry?: boolean;
    originalUrl?: string;
    showRetryAnalysis?: boolean;
  };
}

interface SessionState {
  sessionId: string;
  hasUrl: boolean;
  hasProduct: boolean;
  hasExtraRequirements: boolean;
  urlData?: {
    title: string;
    content: string;
    images: string[];
    imageAnalysis?: any[];
  };
  productImages?: string[];
  productDescription?: string;
  extraRequirements?: string;
}

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isParsingUrl, setIsParsingUrl] = useState(false);
  const [pendingUrlContent, setPendingUrlContent] = useState<any>(null);
  const [sessionState, setSessionState] = useState<SessionState>({
    sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    hasUrl: false,
    hasProduct: false,
    hasExtraRequirements: false,
  });
  const [dragActive, setDragActive] = useState(false);
  const [isAnalyzingImages, setIsAnalyzingImages] = useState(false);
  const [failedAnalysisContent, setFailedAnalysisContent] = useState<any>(null);
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [showBlueprintConfirm, setShowBlueprintConfirm] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Try to restore session from localStorage
    const savedSessionId = localStorage.getItem('sessionId');
    const savedMessages = localStorage.getItem('chatMessages');
    const savedSessionState = localStorage.getItem('sessionState');

    if (savedSessionId && savedMessages && savedSessionState) {
      try {
        const parsedMessages = JSON.parse(savedMessages);
        // Convert timestamp strings back to Date objects
        const restoredMessages = parsedMessages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }));
        
        setSessionState(JSON.parse(savedSessionState));
        setMessages(restoredMessages);
        console.log('Session restored from localStorage');
        return;
      } catch (error) {
        console.error('Failed to restore session:', error);
        localStorage.clear();
      }
    }

    // Initialize new session
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setSessionState(prev => ({ ...prev, sessionId }));
    
    // Send welcome message
    const welcomeMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content: `你好！我是你的 AI 营销素材规划助手。为了帮你生成最精准的 Blueprint 渲染配置，我需要收集以下材料，你可以分批发送给我：

1️⃣ 参考对标链接（小红书或 Instagram 图文链接）
2️⃣ 咱们的产品信息（产品图片及核心卖点介绍）
3️⃣ 你的额外要求（如特定受众、必须保留的元素等，无则跳过）

请问你想先发送哪一部分给我？`,
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  }, []);

  // Save to localStorage whenever state changes
  useEffect(() => {
    if (sessionState.sessionId) {
      localStorage.setItem('sessionId', sessionState.sessionId);
      localStorage.setItem('sessionState', JSON.stringify(sessionState));
    }
  }, [sessionState]);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('chatMessages', JSON.stringify(messages));
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() && !isLoading) return;

    const messageContent = inputValue.trim();
    const isUrl = messageContent.includes('xiaohongshu.com') || messageContent.includes('instagram.com');

    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: messageContent,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');

    if (isUrl) {
      // Show loading animation for URL parsing
      setIsParsingUrl(true);
      
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: messageContent,
            sessionId: sessionState.sessionId,
            sessionState,
          }),
        });

        const data = await response.json();

        if (data.attachments && data.attachments.length > 0 && data.attachments[0].metadata?.parsedData) {
          // Store parsed content for confirmation
          setPendingUrlContent({
            ...data.attachments[0].metadata.parsedData,
            url: messageContent,
          });
        } else {
          // Show error if parsing failed
          const errorMessage: Message = {
            id: `msg_${Date.now() + 1}`,
            role: 'assistant',
            content: `抱歉，无法解析该链接：${data.response || '未知错误'}\n\n请检查链接是否正确，或点击下方按钮重试。`,
            timestamp: new Date(),
            metadata: {
              showRetry: true,
              originalUrl: messageContent,
            },
          };
          setMessages(prev => [...prev, errorMessage]);
        }
        setIsParsingUrl(false);
      } catch (error) {
        console.error('Error sending message:', error);
        const errorMessage: Message = {
          id: `msg_${Date.now() + 1}`,
          role: 'assistant',
          content: '抱歉，发送消息时出现错误。请稍后重试。',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
        setIsParsingUrl(false);
      }
    } else {
      // Normal message handling
      setIsLoading(true);
      
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: messageContent,
            sessionId: sessionState.sessionId,
            sessionState,
          }),
        });

        const data = await response.json();

        const assistantMessage: Message = {
          id: `msg_${Date.now() + 1}`,
          role: 'assistant',
          content: data.response,
          timestamp: new Date(),
          attachments: data.attachments,
        };
        setMessages(prev => [...prev, assistantMessage]);

        if (data.sessionState) {
          setSessionState(data.sessionState);
          
          // Check if both product info and images are received
          if (data.sessionState.hasUrl && 
            data.sessionState.hasProductInfo && 
            data.sessionState.hasProductImages) {
            setShowBlueprintConfirm(true);
          }
        }
      } catch (error) {
        console.error('Error sending message:', error);
        const errorMessage: Message = {
          id: `msg_${Date.now() + 1}`,
          role: 'assistant',
          content: '抱歉，发送消息时出现错误。请稍后重试。',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleFileUpload = (files: FileList | null) => {
    if (!files) return;

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const attachment: Attachment = {
            type: 'image',
            url: e.target?.result as string,
            preview: e.target?.result as string,
          };
          
          const message: Message = {
            id: `msg_${Date.now()}`,
            role: 'user',
            content: `上传了图片: ${file.name}`,
            timestamp: new Date(),
            attachments: [attachment],
          };
          
          setMessages(prev => [...prev, message]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleUrlConfirm = async (content: any) => {
    setIsAnalyzingImages(true);
    const loadingMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content: '正在分析图片风格和内容...',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, loadingMessage]);

    try {
      // Call backend to analyze images
      const response = await fetch('/api/chat/analyze-images', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: sessionState.sessionId,
          images: content.images,
          originalImages: content.originalImages,
        }),
      });

      const data = await response.json();
      setIsAnalyzingImages(false);

      if (!response.ok || data.error) {
        throw new Error(data.error || '图片分析失败');
      }

      // Create a message with confirmed content and image analysis
      const confirmedMessage: Message = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        content: `已确认使用以下${content.platform === 'xiaohongshu' ? '小红书' : 'Instagram'}内容：\n\n标题：${content.title}\n\n文案：${content.content}`,
        timestamp: new Date(),
        attachments: [{
          type: 'url',
          url: content.url,
          metadata: {
            title: content.title,
            description: content.content,
            parsedData: content,
            imageAnalysis: data.imageAnalysis,
          }
        }],
      };

      setMessages(prev => [...prev.filter(m => m.id !== loadingMessage.id), confirmedMessage]);
      setPendingUrlContent(null);

      // Update session state with image analysis
      setSessionState(prev => ({
        ...prev,
        hasUrl: true,
        urlData: {
          title: content.title,
          content: content.content,
          images: content.images,
          imageAnalysis: data.imageAnalysis,
        },
      }));

      // Show product info form
      setShowProductForm(true);
    } catch (error: any) {
      console.error('Error analyzing images:', error);
      setIsAnalyzingImages(false);
      setFailedAnalysisContent(content);
      const errorMessage: Message = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        content: `图片分析失败：${error.message || '未知错误'}\n\n请检查后端配置或稍后重试。`,
        timestamp: new Date(),
        metadata: {
          showRetryAnalysis: true,
        },
      };
      setMessages(prev => [...prev.filter(m => m.id !== loadingMessage.id), errorMessage]);
    }
  };

  const handleUrlReject = () => {
    setPendingUrlContent(null);
    
    const rejectMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content: '好的，请重新发送链接或提供其他信息。',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, rejectMessage]);
  };

  const handleRetryUrl = async (originalUrl: string) => {
    // Remove the error message
    setMessages(prev => prev.filter(m => !m.metadata?.showRetry));
    
    // Resend the URL
    setInputValue(originalUrl);
    await handleSendMessage();
  };

  const handleRetryAnalysis = async () => {
    if (!failedAnalysisContent) return;
    
    // Remove the error message
    setMessages(prev => prev.filter(m => !m.metadata?.showRetryAnalysis));
    
    // Retry image analysis
    await handleUrlConfirm(failedAnalysisContent);
  };

  const handleClearSession = () => {
    // Clear localStorage
    localStorage.removeItem('sessionId');
    localStorage.removeItem('chatMessages');
    localStorage.removeItem('sessionState');

    // Generate new session ID
    const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Reset session state
    setSessionState({
      sessionId: newSessionId,
      hasUrl: false,
      hasProduct: false,
      hasExtraRequirements: false,
    });

    // Clear pending URL content
    setPendingUrlContent(null);
    setFailedAnalysisContent(null);

    // Reset messages with welcome message
    const welcomeMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content: `你好！我是你的 AI 营销素材规划助手。为了帮你生成最精准的 Blueprint 渲染配置，我需要收集以下材料：

1️⃣ 参考对标链接（小红书或 Instagram 图文链接）
2️⃣ 产品信息（产品描述文本和产品图片）

请先发送参考链接，链接解析完成后我会引导你填写产品信息。`,
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  };

  const getStatusIndicator = () => {
    const completed = [sessionState.hasUrl, sessionState.hasProduct].filter(Boolean).length;
    const total = 2;
    
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-input-bg rounded-lg text-sm">
        <span className="text-text-secondary">材料收集进度:</span>
        <span className="text-text-primary">{completed}/{total}</span>
        {sessionState.hasUrl && <span className="text-accent">✓ 链接</span>}
        {sessionState.hasProduct && <span className="text-accent">✓ 产品信息</span>}
        {sessionState.hasExtraRequirements && <span className="text-accent">✓ 要求</span>}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-chat-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-color bg-sidebar-bg">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Blueprint Chat</h1>
        </div>
        <div className="flex items-center gap-3">
          {getStatusIndicator()}
          <button
            onClick={handleClearSession}
            className="p-2 text-text-secondary hover:text-text-primary hover:bg-input-bg rounded-lg transition-colors"
            title="清空会话"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        className={`flex-1 overflow-y-auto scrollbar-thin ${dragActive ? 'bg-gray-800' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <div className="max-w-3xl mx-auto px-4 py-6">
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} onRetry={handleRetryUrl} onRetryAnalysis={handleRetryAnalysis} />
          ))}
          {isParsingUrl && (
            <UrlConfirmationCard
              parsedContent={{} as any}
              onConfirm={() => {}}
              onReject={() => {}}
              isLoading={true}
            />
          )}
          {pendingUrlContent && (
            <UrlConfirmationCard
              parsedContent={pendingUrlContent}
              onConfirm={handleUrlConfirm}
              onReject={handleUrlReject}
              isLoading={false}
            />
          )}
          {isLoading && (
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center">
                <Bot size={20} className="text-white" />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-text-secondary rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-text-secondary rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-text-secondary rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          )}

          {isAnalyzingImages && (
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center">
                <Bot size={20} className="text-white animate-spin" />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-accent rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <span className="text-text-primary text-sm ml-2">正在分析图片... (Gemini 3.1 Pro)</span>
              </div>
            </div>
          )}
          
          {/* Product Info Form */}
          {showProductForm && (
            <div className="mb-4">
              <ProductInfoForm
                onSubmit={async (productInfo) => {
                  // Convert local images to base64
                  const imageAttachments: Attachment[] = [];
                  for (const file of productInfo.images) {
                    const base64 = await new Promise<string>((resolve) => {
                      const reader = new FileReader();
                      reader.onload = (e) => resolve(e.target?.result as string);
                      reader.readAsDataURL(file);
                    });
                    imageAttachments.push({
                      type: 'image',
                      url: base64,
                      preview: base64,
                    });
                  }

                  // Add image URLs as attachments
                  for (const url of productInfo.imageUrls) {
                    imageAttachments.push({
                      type: 'image',
                      url: url,
                      preview: url,
                    });
                  }

                  // Send product info to backend
                  const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                      message: productInfo.description,
                      sessionId: sessionState.sessionId,
                      sessionState: sessionState,
                      attachments: imageAttachments,
                    }),
                  });

                  const data = await response.json();

                  // Update session state
                  setSessionState(data.sessionState);
                  setShowProductForm(false);

                  // Add confirmation message
                  const confirmMessage: Message = {
                    id: `msg_${Date.now()}`,
                    role: 'assistant',
                    content: '✅ 已收到产品信息！\n\n现在可以开始构建 Blueprint 了。',
                    timestamp: new Date(),
                  };
                  setMessages(prev => [...prev, confirmMessage]);

                  // Show Blueprint confirmation modal if all items are collected
                  if (data.sessionState.hasUrl && data.sessionState.hasProduct) {
                    setShowBlueprintConfirm(true);
                  }
                }}
                onCancel={() => setShowProductForm(false)}
              />
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Drag Overlay */}
        {dragActive && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-sidebar-bg rounded-xl p-8 text-center">
              <Upload size={48} className="mx-auto mb-4 text-accent" />
              <p className="text-text-primary text-lg">拖放图片到这里</p>
              <p className="text-text-secondary text-sm mt-2">支持 JPG、PNG、GIF 格式</p>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-border-color bg-sidebar-bg">
        <div className="max-w-3xl mx-auto px-4 py-4">
          {messages[messages.length - 1]?.attachments && (
            <AttachmentPreview attachments={messages[messages.length - 1].attachments} />
          )}
          
          {/* Pending Images Preview */}
          {pendingImages.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {pendingImages.map((file, index) => (
                <div key={index} className="relative group">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Preview ${index}`}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <button
                    onClick={() => setPendingImages(prev => prev.filter((_, i) => i !== index))}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          
          <div 
            className={`flex items-end gap-3 ${dragActive ? 'bg-hover-bg rounded-lg p-2' : ''}`}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragActive(false);
            }}
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
              setPendingImages(prev => [...prev, ...files]);
            }}
          >
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-text-secondary hover:text-text-primary hover:bg-hover-bg rounded-lg transition-colors"
              title="上传图片"
            >
              <Paperclip size={20} />
            </button>
            <div className="flex-1 relative">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="输入消息... (Enter 发送，Shift+Enter 换行)"
                className="w-full px-4 py-3 bg-input-bg text-text-primary placeholder-text-secondary rounded-lg resize-none scrollbar-thin focus:outline-none focus:ring-2 focus:ring-accent"
                rows={1}
                style={{ minHeight: '48px', maxHeight: '200px' }}
              />
            </div>
            <button
              onClick={handleSendMessage}
              disabled={(!inputValue.trim() && pendingImages.length === 0) || isLoading}
              className="p-3 bg-accent text-white rounded-lg hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send size={20} />
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              setPendingImages(prev => [...prev, ...files]);
            }}
            className="hidden"
          />
        </div>
      </div>

      {/* Blueprint Confirm Modal */}
      <BlueprintConfirmModal
        isOpen={showBlueprintConfirm}
        onClose={() => setShowBlueprintConfirm(false)}
        onConfirm={async () => {
          setIsLoading(true);
          try {
            const response = await fetch('/api/chat/generate-blueprint', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                sessionId: sessionState.sessionId,
              }),
            });

            const data = await response.json();

            if (!response.ok) {
              throw new Error(data.error || 'Blueprint generation failed');
            }

            setShowBlueprintConfirm(false);

            // Add success message
            const successMessage: Message = {
              id: `msg_${Date.now()}`,
              role: 'assistant',
              content: `🎉 Blueprint 生成完成！\n\n以下是渲染参数配置文件：\n\n\`\`\`json\n${JSON.stringify(data.blueprint, null, 2)}\n\`\`\``,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, successMessage]);

            // Store blueprint in session state
            setSessionState(prev => ({
              ...prev,
              blueprint: data.blueprint,
            }));
          } catch (error: any) {
            console.error('Blueprint generation error:', error);
            const errorMessage: Message = {
              id: `msg_${Date.now()}`,
              role: 'assistant',
              content: `Blueprint 生成失败：${error.message}\n\n请稍后重试。`,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMessage]);
          } finally {
            setIsLoading(false);
          }
        }}
        isLoading={isLoading}
        urlData={sessionState.urlData}
        productImages={sessionState.productImages}
        productDescription={sessionState.productDescription}
      />
    </div>
  );
};

export default ChatInterface;
