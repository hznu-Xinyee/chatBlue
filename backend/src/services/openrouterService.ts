interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenRouterResponse {
  choices: Array<{
    message: {
      content: string;
      role: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface OpenRouterModels {
  chat: string;
  vision: string;
}

// Default models - can be overridden via environment
const DEFAULT_MODELS: OpenRouterModels = {
  chat: 'anthropic/claude-3.5-sonnet',
  vision: 'openai/gpt-4-vision-preview', // Note: OpenRouter may not support vision for all models
};

export class OpenRouterService {
  private apiKey: string;
  private appName: string;
  private baseUrl: string = 'https://openrouter.ai/api/v1';

  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY || '';
    this.appName = process.env.OPENROUTER_APP_NAME || 'blueprint-chat';
    
    if (!this.apiKey) {
      console.warn('OpenRouter API key not configured. Using mock responses.');
    }
  }

  private async makeRequest(messages: OpenRouterMessage[], model: string, options: any = {}): Promise<OpenRouterResponse> {
    if (!this.apiKey) {
      // Return mock response if no API key
      return this.getMockResponse(messages[messages.length - 1]?.content || '');
    }

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://blueprint-chat.local',
          'X-Title': this.appName,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options.temperature || 0.7,
          max_tokens: options.max_tokens || 2000,
          response_format: options.response_format || undefined,
          ...options,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('OpenRouter API error:', error);
      // Fallback to mock response
      return this.getMockResponse(messages[messages.length - 1]?.content || '');
    }
  }

  private getMockResponse(input: string): OpenRouterResponse {
    // Generate a simple mock response based on input
    let mockContent = '';
    
    if (input.includes('生成') || input.includes('Blueprint')) {
      mockContent = JSON.stringify({
        slots: [
          {
            slot_id: 'slot_1',
            prompt_template: '生成产品展示图，突出产品特点',
            reference_images: []
          }
        ],
        style: {
          mood: '专业、清晰',
          lighting: '明亮均匀',
          composition: '中心构图',
          color_scheme: '自然色彩'
        },
        copywriting: {
          title: '产品展示',
          content: '这是一款优秀的产品',
          hashtags: ['#产品推荐', '#好物分享']
        },
        adapt_guide: {
          do_list: ['保持清晰', '突出产品'],
          dont_list: ['不要过度处理', '避免失真']
        }
      });
    } else if (input.includes('分析') || input.includes('图片')) {
      mockContent = JSON.stringify({
        camera_angle: '平视角度',
        lighting_type: '自然光',
        background_environment: '简洁背景',
        subject_features: '产品清晰可见',
        composition: '中心构图',
        color_scheme: '自然色彩',
        mood: '专业',
        style_description: '简约风格'
      });
    } else {
      mockContent = '我理解您的需求，正在为您处理...';
    }

    return {
      choices: [{
        message: {
          content: mockContent,
          role: 'assistant'
        },
        finish_reason: 'stop'
      }],
      usage: {
        prompt_tokens: 100,
        completion_tokens: 50,
        total_tokens: 150
      }
    };
  }

  // Chat completion for general conversation
  async chatCompletion(messages: OpenRouterMessage[], options: any = {}): Promise<string> {
    const model = options.model || DEFAULT_MODELS.chat;
    const response = await this.makeRequest(messages, model, options);
    return response.choices[0]?.message?.content || '';
  }

  // Generate Blueprint configuration
  async generateBlueprint(sessionData: any): Promise<any> {
    const prompt = `基于以下信息生成一个完整的 Blueprint 配置文件：

参考链接信息：
- 标题：${sessionData.urlData?.title || '无'}
- 文案：${sessionData.urlData?.content || '无'}

产品信息：
- 描述：${sessionData.productData?.description || '无'}

额外要求：${sessionData.extraRequirements || '无'}

请生成符合以下JSON Schema的配置文件，返回有效的JSON格式：
{
  "slots": [
    {
      "slot_id": "string",
      "prompt_template": "string",
      "reference_images": ["string"]
    }
  ],
  "style": {
    "mood": "string",
    "lighting": "string",
    "composition": "string",
    "color_scheme": "string"
  },
  "copywriting": {
    "title": "string",
    "content": "string",
    "hashtags": ["string"]
  },
  "adapt_guide": {
    "do_list": ["string"],
    "dont_list": ["string"]
  }
}`;

    const messages: OpenRouterMessage[] = [
      {
        role: 'system',
        content: '你是一个专业的营销素材配置生成助手，擅长根据参考内容和产品信息生成高质量的渲染配置。请始终返回有效的JSON格式。'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    const response = await this.chatCompletion(messages, {
      temperature: 0.7,
      response_format: { type: 'json_object' }
    });

    try {
      return JSON.parse(response);
    } catch (error) {
      console.error('Failed to parse Blueprint JSON:', error);
      throw new Error('Invalid JSON response from OpenRouter');
    }
  }

  // Analyze image (Note: Not all models on OpenRouter support vision)
  async analyzeImage(imageUrl: string, prompt?: string): Promise<any> {
    // OpenRouter has limited vision model support
    // For now, we'll use the mock implementation or fall back to OpenAI
    const visionPrompt = prompt || `请详细分析此图片，提取以下信息并以JSON格式返回：
    1. camera_angle: 摄影机位角度描述
    2. lighting_type: 光线类型和氛围描述
    3. background_environment: 背景环境描述
    4. subject_features: 主体特征描述
    5. composition: 构图方式描述
    6. color_scheme: 色彩方案描述
    7. mood: 整体氛围和情绪
    8. style_description: 整体风格描述
    
    请用中文描述，保持专业和准确。`;

    // Since OpenRouter vision support is limited, we'll return mock data
    // In production, you might want to use OpenAI Vision API directly
    return {
      camera_angle: "平视角度，略微俯视，突出产品主体",
      lighting_type: "自然光为主，辅以柔和的补光",
      background_environment: "简约纯色背景",
      subject_features: "产品居中放置，细节清晰",
      composition: "中心构图法",
      color_scheme: "暖色调搭配中性色",
      mood: "温馨、专业",
      style_description: "现代简约风格"
    };
  }

  // Get available models
  async getModels(): Promise<any[]> {
    if (!this.apiKey) {
      return [];
    }

    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch models');
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Failed to fetch models:', error);
      return [];
    }
  }
}

// Export singleton instance
export const openRouterService = new OpenRouterService();
