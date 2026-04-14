interface Intent {
  type: 'URL' | 'PRODUCT_INFO' | 'GENERATE' | 'EXTRA_REQUIREMENTS' | 'GENERAL';
  confidence: number;
  url?: string;
  extractedData?: any;
}

export async function detectIntent(message: string): Promise<Intent> {
  const lowerMessage = message.toLowerCase();
  
  // Check for URLs (Instagram or Xiaohongshu)
  const urlRegex = /(https?:\/\/(?:www\.)?(?:instagram\.com\/p\/|xiaohongshu\.com\/explore\/|xhslink\.com\/)[^\s]+)/g;
  const urlMatch = message.match(urlRegex);
  if (urlMatch) {
    return {
      type: 'URL',
      confidence: 0.9,
      url: urlMatch[0],
    };
  }
  
  // Check for generation intent
  const generateKeywords = ['开始生成', '生成', '合成', '创建', '开始', '生成 blueprint', '生成配置'];
  if (generateKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return {
      type: 'GENERATE',
      confidence: 0.8,
    };
  }
  
  // Check for product description (contains product-related keywords)
  const productKeywords = ['产品', '商品', '卖点', '特点', '功能', '成分', '材质', '规格'];
  if (productKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return {
      type: 'PRODUCT_INFO',
      confidence: 0.7,
    };
  }
  
  // Check for extra requirements
  const requirementKeywords = ['要求', '注意', '避免', '必须', '特定', '风格', '受众', '人群'];
  if (requirementKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return {
      type: 'EXTRA_REQUIREMENTS',
      confidence: 0.6,
    };
  }
  
  // Default to general
  return {
    type: 'GENERAL',
    confidence: 0.5,
  };
}
