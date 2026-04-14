import React from 'react';
import { X, Check, Image as ImageIcon, FileText, Sparkles, Loader2 } from 'lucide-react';

interface BlueprintConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
  urlData?: {
    title: string;
    content: string;
    images: string[];
  };
  productImages?: string[];
  productDescription?: string;
}

const BlueprintConfirmModal: React.FC<BlueprintConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  urlData,
  productImages,
  productDescription,
}) => {
  if (!isOpen) return null;

  const truncateText = (text: string, maxLength: number = 100) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-sidebar-bg to-gray-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-border-color">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border-color bg-gradient-to-r from-accent to-accent-hover rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <Sparkles size={20} className="text-accent" />
            </div>
            <h2 className="text-xl font-bold text-white">确认 Blueprint 构建</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white hover:text-gray-200 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Reference URL Section */}
          {urlData && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
                <div className="w-8 h-8 bg-accent bg-opacity-20 rounded-lg flex items-center justify-center">
                  <ImageIcon size={18} className="text-accent" />
                </div>
                参考链接内容
              </h3>
              <div className="bg-input-bg rounded-xl p-5 space-y-4 border border-border-color">
                <div>
                  <p className="text-xs text-text-secondary mb-1 uppercase tracking-wide">标题</p>
                  <p className="text-text-primary font-medium break-all">{truncateText(urlData.title, 80)}</p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary mb-1 uppercase tracking-wide">文案</p>
                  <p className="text-text-primary text-sm break-all whitespace-pre-wrap">{truncateText(urlData.content, 200)}</p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary mb-2 uppercase tracking-wide">图片 ({urlData.images.length} 张)</p>
                  <div className="flex gap-2 flex-wrap">
                    {urlData.images.slice(0, 6).map((img, index) => (
                      <img
                        key={index}
                        src={img}
                        alt={`Reference ${index}`}
                        className="w-20 h-20 object-cover rounded-lg border border-border-color hover:border-accent transition-colors"
                      />
                    ))}
                    {urlData.images.length > 6 && (
                      <div className="w-20 h-20 bg-hover-bg rounded-lg flex items-center justify-center text-text-secondary text-sm border border-border-color">
                        +{urlData.images.length - 6}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Product Info Section */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
              <div className="w-8 h-8 bg-accent bg-opacity-20 rounded-lg flex items-center justify-center">
                <FileText size={18} className="text-accent" />
              </div>
              产品信息
            </h3>
            <div className="bg-input-bg rounded-xl p-5 space-y-4 border border-border-color">
              <div>
                <p className="text-xs text-text-secondary mb-1 uppercase tracking-wide">产品描述</p>
                <p className="text-text-primary text-sm break-all whitespace-pre-wrap">{truncateText(productDescription || '未提供', 300)}</p>
              </div>
              <div>
                <p className="text-xs text-text-secondary mb-2 uppercase tracking-wide">产品图片 ({productImages?.length || 0} 张)</p>
                <div className="flex gap-2 flex-wrap">
                  {productImages && productImages.length > 0 ? (
                    productImages.slice(0, 6).map((img, index) => (
                      <img
                        key={index}
                        src={img}
                        alt={`Product ${index}`}
                        className="w-20 h-20 object-cover rounded-lg border border-border-color hover:border-accent transition-colors"
                      />
                    ))
                  ) : (
                    <p className="text-text-secondary text-sm">未上传图片</p>
                  )}
                  {productImages && productImages.length > 6 && (
                    <div className="w-20 h-20 bg-hover-bg rounded-lg flex items-center justify-center text-text-secondary text-sm border border-border-color">
                      +{productImages.length - 6}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-border-color bg-gradient-to-r from-gray-800 to-gray-900 rounded-b-2xl">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 bg-hover-bg text-text-primary rounded-xl hover:bg-border-color transition-colors font-medium"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-accent to-accent-hover text-white rounded-xl hover:from-accent-hover hover:to-accent transition-all flex items-center justify-center gap-2 font-medium shadow-lg shadow-accent shadow-opacity-30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                生成中...
              </>
            ) : (
              <>
                <Check size={18} />
                确认构建
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BlueprintConfirmModal;
