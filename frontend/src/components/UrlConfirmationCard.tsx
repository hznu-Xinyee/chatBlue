import React, { useState } from 'react';
import { Check, X, Edit2, Image as ImageIcon, Link2, ChevronLeft, ChevronRight } from 'lucide-react';

// Define types inline to avoid import issues
interface ParsedContent {
  title: string;
  content: string;
  images: string[];
  platform: 'instagram' | 'xiaohongshu';
  url: string;
}

interface UrlConfirmationCardProps {
  parsedContent: ParsedContent;
  onConfirm: (content: ParsedContent) => void;
  onReject: () => void;
  isLoading?: boolean;
}

const UrlConfirmationCard: React.FC<UrlConfirmationCardProps> = ({
  parsedContent,
  onConfirm,
  onReject,
  isLoading = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(parsedContent);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const handleConfirm = () => {
    onConfirm(editedContent);
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => 
      prev < editedContent.images.length - 1 ? prev + 1 : 0
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => 
      prev > 0 ? prev - 1 : editedContent.images.length - 1
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center">
          <Link2 size={20} className="text-white animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-text-secondary rounded-full animate-pulse"></div>
          <div className="w-2 h-2 bg-text-secondary rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-2 h-2 bg-text-secondary rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
        </div>
        <span className="text-text-secondary text-sm">正在解析链接...</span>
      </div>
    );
  }

  return (
    <div className="mb-4">
      <div className="bg-sidebar-bg rounded-xl p-4 border border-border-color">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Link2 size={16} className="text-accent" />
            <span className="text-sm font-medium text-text-primary">
              {parsedContent.platform === 'xiaohongshu' ? '小红书' : 'Instagram'} 链接解析
            </span>
          </div>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="p-1 text-text-secondary hover:text-text-primary transition-colors"
              title="编辑"
            >
              <Edit2 size={14} />
            </button>
          )}
        </div>

        {/* Title */}
        <div className="mb-3">
          {isEditing ? (
            <input
              type="text"
              value={editedContent.title}
              onChange={(e) => setEditedContent({ ...editedContent, title: e.target.value })}
              className="w-full px-3 py-2 bg-input-bg rounded-lg text-text-primary border border-border-color focus:border-accent focus:outline-none"
              placeholder="标题"
            />
          ) : (
            <h3 className="text-lg font-semibold text-text-primary">{editedContent.title}</h3>
          )}
        </div>

        {/* Content */}
        <div className="mb-3">
          {isEditing ? (
            <textarea
              value={editedContent.content}
              onChange={(e) => setEditedContent({ ...editedContent, content: e.target.value })}
              className="w-full px-3 py-2 bg-input-bg rounded-lg text-text-primary border border-border-color focus:border-accent focus:outline-none resize-none"
              rows={3}
              placeholder="文案内容"
            />
          ) : (
            <p className="text-text-secondary text-sm leading-relaxed">{editedContent.content}</p>
          )}
        </div>

        {/* Images */}
        {editedContent.images.length > 0 && (
          <div className="mb-4">
            <div className="relative">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin pb-2">
                {editedContent.images.map((img, index) => (
                  <img
                    key={index}
                    src={img}
                    alt={`图片 ${index + 1}`}
                    className={`flex-shrink-0 w-24 h-24 object-cover rounded-lg cursor-pointer transition-all ${
                      index === currentImageIndex ? 'ring-2 ring-accent' : 'opacity-70 hover:opacity-100'
                    }`}
                    onClick={() => setCurrentImageIndex(index)}
                  />
                ))}
              </div>
              
              {/* Main image preview */}
              <div className="mt-3 relative bg-gray-800 rounded-lg overflow-hidden">
                <img
                  src={editedContent.images[currentImageIndex]}
                  alt="预览图"
                  className="w-full max-h-64 object-contain"
                />
                {editedContent.images.length > 1 && (
                  <>
                    <button
                      onClick={prevImage}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-70 transition-colors"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      onClick={nextImage}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-70 transition-colors"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
              </div>
              
              {/* Image counter */}
              {editedContent.images.length > 1 && (
                <div className="text-center mt-2">
                  <span className="text-xs text-text-secondary">
                    {currentImageIndex + 1} / {editedContent.images.length}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Original URL */}
        <div className="mb-4">
          <a
            href={parsedContent.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-text-secondary hover:text-accent transition-colors flex items-center gap-1"
          >
            <Link2 size={12} />
            查看原文链接
          </a>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          {isEditing ? (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setEditedContent(parsedContent);
                  setIsEditing(false);
                }}
                className="px-3 py-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 text-sm bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors"
              >
                保存
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={onReject}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors"
              >
                <X size={14} />
                重新解析
              </button>
              <button
                onClick={handleConfirm}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors"
              >
                <Check size={14} />
                确认使用
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UrlConfirmationCard;
