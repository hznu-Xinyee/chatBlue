import React from 'react';
import { X, Image, Link2 } from 'lucide-react';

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

interface AttachmentPreviewProps {
  attachments: Attachment[];
  onRemove?: (index: number) => void;
}

const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({ attachments, onRemove }) => {
  if (attachments.length === 0) return null;

  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {attachments.map((attachment, index) => (
        <div
          key={index}
          className="flex items-center gap-2 px-3 py-2 bg-input-bg rounded-lg group"
        >
          {attachment.type === 'image' ? (
            <>
              <Image size={16} className="text-text-secondary" />
              <img
                src={attachment.preview || attachment.url}
                alt="Preview"
                className="w-6 h-6 object-cover rounded"
              />
            </>
          ) : (
            <Link2 size={16} className="text-text-secondary" />
          )}
          <span className="text-sm text-text-secondary truncate max-w-[200px]">
            {attachment.type === 'image' ? '图片' : '链接'}
          </span>
          {onRemove && (
            <button
              onClick={() => onRemove(index)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-text-secondary hover:text-text-primary"
            >
              <X size={16} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default AttachmentPreview;
