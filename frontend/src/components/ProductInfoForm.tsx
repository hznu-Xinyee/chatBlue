import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, FileText, Send, Link as LinkIcon } from 'lucide-react';

interface ProductInfoFormProps {
  onSubmit: (productInfo: { description: string; images: File[]; imageUrls: string[] }) => void;
  onCancel: () => void;
}

const ProductInfoForm: React.FC<ProductInfoFormProps> = ({ onSubmit, onCancel }) => {
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    setImages(prev => [...prev, ...imageFiles]);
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
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    setImages(prev => [...prev, ...files]);
  };

  const handleAddImageUrl = () => {
    if (imageUrlInput.trim()) {
      setImageUrls(prev => [...prev, imageUrlInput.trim()]);
      setImageUrlInput('');
    }
  };

  const handleSubmit = () => {
    if (!description.trim() || (images.length === 0 && imageUrls.length === 0)) {
      alert('请填写产品描述并上传至少一张产品图片（本地或链接）');
      return;
    }
    onSubmit({ description, images, imageUrls });
  };

  return (
    <div className="bg-input-bg rounded-xl p-6 border border-border-color">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-text-primary">产品信息</h3>
        <button
          onClick={onCancel}
          className="p-2 text-text-secondary hover:text-text-primary hover:bg-hover-bg rounded-lg transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* Product Description */}
      <div className="mb-4">
        <label className="flex items-center gap-2 text-sm font-medium text-text-primary mb-2">
          <FileText size={16} />
          产品描述
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="请输入产品描述，包括产品特点、卖点等信息..."
          className="w-full px-4 py-3 bg-sidebar-bg text-text-primary placeholder-text-secondary rounded-lg resize-none scrollbar-thin focus:outline-none focus:ring-2 focus:ring-accent"
          rows={4}
        />
      </div>

      {/* Product Images */}
      <div className="mb-4">
        <label className="flex items-center gap-2 text-sm font-medium text-text-primary mb-2">
          <ImageIcon size={16} />
          产品图片
        </label>
        
        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            dragActive ? 'border-accent bg-accent bg-opacity-10' : 'border-border-color hover:border-accent'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={32} className="mx-auto mb-2 text-text-secondary" />
          <p className="text-sm text-text-secondary mb-1">点击或拖拽上传产品图片</p>
          <p className="text-xs text-text-secondary">支持 JPG、PNG、HEIF 格式</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
        />

        {/* Image URL Input */}
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddImageUrl()}
            placeholder="输入图片链接..."
            className="flex-1 px-3 py-2 bg-sidebar-bg text-text-primary placeholder-text-secondary rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          />
          <button
            onClick={handleAddImageUrl}
            className="px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors flex items-center gap-2"
          >
            <LinkIcon size={16} />
            添加链接
          </button>
        </div>

        {/* Image Preview */}
        {(images.length > 0 || imageUrls.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {images.map((file, index) => (
              <div key={`file-${index}`} className="relative group">
                <img
                  src={URL.createObjectURL(file)}
                  alt={`Product ${index}`}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setImages(prev => prev.filter((_, i) => i !== index));
                  }}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}
            {imageUrls.map((url, index) => (
              <div key={`url-${index}`} className="relative group">
                <img
                  src={url}
                  alt={`Product URL ${index}`}
                  className="w-20 h-20 object-cover rounded-lg"
                  onError={(e) => {
                    e.currentTarget.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#ccc" width="80" height="80"/><text x="40" y="40" text-anchor="middle" dy=".3em" fill="#666" font-size="12">加载失败</text></svg>');
                  }}
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setImageUrls(prev => prev.filter((_, i) => i !== index));
                  }}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        onClick={handleSubmit}
        disabled={!description.trim() || (images.length === 0 && imageUrls.length === 0)}
        className="w-full px-4 py-3 bg-accent text-white rounded-lg hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        <Send size={18} />
        提交产品信息
      </button>
    </div>
  );
};

export default ProductInfoForm;
