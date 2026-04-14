import React from 'react';
import { Bot, User, Link2, Image, FileText, RefreshCw, Copy, Download } from 'lucide-react';

// Define types inline to avoid import issues
interface Attachment {
  type: 'image' | 'url';
  url: string;
  preview?: string;
  metadata?: {
    title?: string;
    description?: string;
    parsedData?: any;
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

interface MessageBubbleProps {
  message: Message;
  onRetry?: (originalUrl: string) => void;
  onRetryAnalysis?: () => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onRetry, onRetryAnalysis }) => {
  const isUser = message.role === 'user';
  const iconClass = isUser ? 'bg-blue-600' : 'bg-gradient-to-br from-accent to-accent-hover';
  const Icon = isUser ? User : Bot;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
  };

  const handleDownload = () => {
    const blob = new Blob([message.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `message_${message.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderAttachment = (attachment: Attachment) => {
    switch (attachment.type) {
      case 'image':
        return (
          <div className="mt-3 rounded-lg overflow-hidden bg-gray-800">
            <img
              src={attachment.preview || attachment.url}
              alt="Uploaded image"
              className="max-w-full h-auto"
              style={{ maxHeight: '400px' }}
            />
          </div>
        );
      case 'url':
        return (
          <div className="mt-3 p-4 bg-gray-800 rounded-lg border border-border-color">
            <div className="flex items-start gap-3">
              <Link2 size={20} className="text-accent mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-text-primary mb-1">
                  {attachment.metadata?.title || '链接解析'}
                </h4>
                <p className="text-sm text-text-secondary mb-2">
                  {attachment.metadata?.description || attachment.url}
                </p>
                {attachment.metadata?.parsedData && (
                  <div className="mt-3 p-3 bg-input-bg rounded text-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText size={16} className="text-text-secondary" />
                      <span className="text-text-secondary">解析内容</span>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <span className="text-xs text-text-secondary">标题:</span>
                        <p className="text-text-primary">{attachment.metadata.parsedData.title}</p>
                      </div>
                      <div>
                        <span className="text-xs text-text-secondary">文案:</span>
                        <p className="text-text-primary text-sm">{attachment.metadata.parsedData.content}</p>
                      </div>
                      {attachment.metadata.parsedData.images && attachment.metadata.parsedData.images.length > 0 && (
                        <div>
                          <span className="text-xs text-text-secondary">图片:</span>
                          <div className="flex gap-2 mt-1">
                            {attachment.metadata.parsedData.images.slice(0, 3).map((img: string, idx: number) => (
                              <img
                                key={idx}
                                src={img}
                                alt={`Preview ${idx + 1}`}
                                className="w-16 h-16 object-cover rounded border border-border-color"
                              />
                            ))}
                            {attachment.metadata.parsedData.images.length > 3 && (
                              <div className="w-16 h-16 rounded border border-border-color bg-input-bg flex items-center justify-center text-xs text-text-secondary">
                                +{attachment.metadata.parsedData.images.length - 3}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const formatContent = (content: string) => {
    // Convert URLs to clickable links with truncation
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = content.split(urlRegex);
    
    return parts.map((part, index) => {
      if (part.match(urlRegex)) {
        const truncatedUrl = part.length > 50 ? part.substring(0, 50) + '...' : part;
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:text-accent-hover underline break-all"
            title={part}
          >
            {truncatedUrl}
          </a>
        );
      }
      return part;
    });
  };

  return (
    <div className={`flex items-start gap-3 mb-6 ${isUser ? 'flex-row-reverse' : ''} animate-fade-in`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${iconClass}`}>
        <Icon size={20} className="text-white" />
      </div>

      <div className={`flex-1 ${isUser ? 'text-right' : ''}`}>
        <div className="relative">
          <div className={`inline-block max-w-[80%] ${isUser ? 'bg-blue-600' : 'bg-input-bg'} rounded-lg px-4 py-3`}>
            <p className="text-text-primary whitespace-pre-wrap">{formatContent(message.content)}</p>
          </div>

          {!isUser && (
            <div className="absolute bottom-2 right-2 flex gap-1">
              <button
                onClick={handleCopy}
                className="p-1.5 bg-hover-bg hover:bg-accent hover:text-white rounded text-text-secondary transition-colors"
                title="复制"
              >
                <Copy size={14} />
              </button>
              <button
                onClick={handleDownload}
                className="p-1.5 bg-hover-bg hover:bg-accent hover:text-white rounded text-text-secondary transition-colors"
                title="下载"
              >
                <Download size={14} />
              </button>
            </div>
          )}
        </div>

        {message.attachments && message.attachments.length > 0 && (
          <div className={`mt-2 ${isUser ? 'flex flex-col items-end' : ''}`}>
            {message.attachments.map((attachment, index) => (
              <div key={index} className={`${isUser ? 'max-w-[80%]' : ''}`}>
                {renderAttachment(attachment)}
              </div>
            ))}
          </div>
        )}

        {message.metadata?.showRetry && onRetry && (
          <button
            onClick={() => onRetry(message.metadata?.originalUrl || '')}
            className="mt-2 flex items-center gap-2 px-3 py-1.5 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm transition-colors"
          >
            <RefreshCw size={14} />
            重试解析
          </button>
        )}

        {message.metadata?.showRetryAnalysis && onRetryAnalysis && (
          <button
            onClick={onRetryAnalysis}
            className="mt-2 flex items-center gap-2 px-3 py-1.5 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm transition-colors"
          >
            <RefreshCw size={14} />
            重试分析
          </button>
        )}

        <div className={`text-xs text-text-secondary mt-1 ${isUser ? 'mr-0' : 'ml-0'}`}>
          {message.timestamp.toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
