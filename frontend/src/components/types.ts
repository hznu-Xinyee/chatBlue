export interface Attachment {
  type: 'image' | 'url';
  url: string;
  preview?: string;
  metadata?: {
    title?: string;
    description?: string;
    parsedData?: any;
  };
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  attachments?: Attachment[];
}

export interface SessionState {
  sessionId: string;
  hasUrl: boolean;
  hasProduct: boolean;
  hasExtraRequirements: boolean;
  urlData?: {
    title: string;
    content: string;
    images: string[];
    analysis?: string;
  };
  productData?: {
    images: string[];
    description: string;
    analysis?: string;
  };
  extraRequirements?: string;
}

export interface BlueprintConfig {
  slots: Array<{
    slot_id: string;
    prompt_template: string;
    reference_images: string[];
  }>;
  style: {
    mood: string;
    lighting: string;
    composition: string;
    color_scheme: string;
  };
  copywriting: {
    title: string;
    content: string;
    hashtags: string[];
  };
  adapt_guide: {
    do_list: string[];
    dont_list: string[];
  };
}
