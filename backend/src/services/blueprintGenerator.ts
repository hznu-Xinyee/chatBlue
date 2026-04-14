interface BlueprintSlot {
  slot_id: string;
  provider: string;
  slot_type: string;
  description: string;
  source_type: string;
  aspect_ratio: string;
  negative_prompt: string;
  prompt_template: string;
  reference_images: Record<string, string>;
  requires_product_image: boolean;
}

interface BlueprintStyle {
  style: string;
  lighting: string;
  background: string;
  color_tone: string;
  composition: string;
}

interface BlueprintCopywriting {
  title: string;
  content: string;
}

interface Blueprint {
  id: string;
  name: string;
  tags: string[];
  slots: BlueprintSlot[];
  style: BlueprintStyle;
  status: string;
  version: string;
  category: string;
  platform: string;
  media_type: string;
  updated_at: string;
  adapt_guide: string;
  copywriting: BlueprintCopywriting;
  description: string;
  seeding_purpose: string;
  visual_template_type: string;
}

interface SessionData {
  urlData?: {
    title: string;
    content: string;
    images: string[];
    imageAnalysis?: any[];
  };
  productData?: {
    images: string[];
    description: string;
  };
  extraRequirements?: string;
}

// Blueprint validation schema
const requiredFields = [
  'id', 'name', 'tags', 'slots', 'style', 'status', 'version',
  'category', 'platform', 'media_type', 'updated_at', 'adapt_guide',
  'copywriting', 'description', 'seeding_purpose', 'visual_template_type'
];

function validateBlueprint(blueprint: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check required fields
  for (const field of requiredFields) {
    if (!(field in blueprint)) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Validate slots
  if (!Array.isArray(blueprint.slots) || blueprint.slots.length === 0) {
    errors.push('slots must be a non-empty array');
  } else {
    blueprint.slots.forEach((slot: any, index: number) => {
      const requiredSlotFields = ['slot_id', 'provider', 'slot_type', 'description', 'source_type', 'aspect_ratio', 'negative_prompt', 'prompt_template', 'reference_images', 'requires_product_image'];
      for (const field of requiredSlotFields) {
        if (!(field in slot)) {
          errors.push(`Slot ${index} missing required field: ${field}`);
        }
      }
    });
  }

  // Validate style
  if (!blueprint.style || typeof blueprint.style !== 'object') {
    errors.push('style must be an object');
  } else {
    const requiredStyleFields = ['style', 'lighting', 'background', 'color_tone', 'composition'];
    for (const field of requiredStyleFields) {
      if (!(field in blueprint.style)) {
        errors.push(`style missing required field: ${field}`);
      }
    }
  }

  // Validate copywriting
  if (!blueprint.copywriting || typeof blueprint.copywriting !== 'object') {
    errors.push('copywriting must be an object');
  } else {
    if (!('title' in blueprint.copywriting) || !('content' in blueprint.copywriting)) {
      errors.push('copywriting missing required fields: title, content');
    }
  }

  return { valid: errors.length === 0, errors };
}

function normalizeBlueprint(blueprint: any): any {
  if (!blueprint || !Array.isArray(blueprint.slots)) {
    return blueprint;
  }

  return {
    ...blueprint,
    slots: blueprint.slots.map((slot: any) => ({
      ...slot,
      source_type: slot.source_type || 'i2i',
      aspect_ratio: slot.aspect_ratio || slot.ratio || '3:4',
      negative_prompt: typeof slot.negative_prompt === 'string' ? slot.negative_prompt : '',
      reference_images: slot.reference_images && typeof slot.reference_images === 'object' ? slot.reference_images : {},
      requires_product_image: typeof slot.requires_product_image === 'boolean' ? slot.requires_product_image : false,
    })),
  };
}

// Generate Blueprint using Gemini with retry mechanism
export async function generateBlueprintWithGemini(sessionData: SessionData, maxRetries: number = 3): Promise<Blueprint> {
  const KIE_API_KEY = process.env.KIE_API_KEY;
  
  if (!KIE_API_KEY) {
    throw new Error('KIE_API_KEY not configured');
  }

  const { urlData, productData, extraRequirements } = sessionData;
  
  if (!urlData || !productData) {
    throw new Error('Missing required data for blueprint generation');
  }

  // Extract style information from URL image analysis
  const imageAnalysis = urlData.imageAnalysis?.[0] || {};
  const lighting = imageAnalysis.lighting || '自然光为主，柔和补光';
  const composition = imageAnalysis.composition || '中心构图，突出主体';
  const colorScheme = imageAnalysis.color_scheme || '暖色调搭配中性色';
  const mood = imageAnalysis.mood || '温馨、专业';
  const slotAnalysisText = (urlData.imageAnalysis || [])
    .map((analysis: any, index: number) => {
      const slotLighting = analysis?.lighting_type || analysis?.lighting || lighting;
      const slotComposition = analysis?.composition || composition;
      const slotColorScheme = analysis?.color_scheme || colorScheme;
      const slotMood = analysis?.mood || mood;
      const slotCamera = analysis?.camera_angle || '生活化近景';
      return `- slot_${index + 1}（对应第${index + 1}张参考图）：机位[${slotCamera}]，构图[${slotComposition}]，光线[${slotLighting}]，色彩[${slotColorScheme}]，氛围[${slotMood}]`;
    })
    .join('\n');

  // Product images - use user-provided URLs directly
  const externalProductImages = productData.images || [];

  let productImageKey = '产品图';
  try {
    const parsedDescription = JSON.parse(productData.description || '{}');
    const firstProduct = Array.isArray(parsedDescription?.products) ? parsedDescription.products[0] : null;
    const parsedName = firstProduct?.name || firstProduct?.product_name || firstProduct?.title;
    if (typeof parsedName === 'string' && parsedName.trim()) {
      productImageKey = parsedName.trim();
    }
  } catch {
    const firstLine = (productData.description || '').split('\n').find((line) => line.trim());
    if (firstLine && firstLine.trim()) {
      productImageKey = firstLine.trim().slice(0, 40);
    }
  }

  // Build the prompt
  const prompt = `你是一个专业的营销素材配置生成助手。请根据以下信息生成一个完整的 Blueprint JSON 配置文件。

参考链接图片分析：
- 光影风格：${lighting}
- 构图方式：${composition}
- 色彩方案：${colorScheme}
- 整体氛围：${mood}
- 参考图片数量：${urlData.images.length}张

每张参考图对应的逐槽分析（必须一一对应使用）：
${slotAnalysisText || '- 暂无逐槽分析，请按参考图序号一一对应生成'}

产品信息：
- 产品描述：${productData.description}

额外要求：${extraRequirements || '无'}

请生成一个包含${urlData.images.length}个片段（slots）的组图Blueprint。

**核心概念**：每个 slot 对应参考链接中的一张图片。你需要使用该参考图片的 AI 分析内容（光影风格、构图方式、色彩方案等）来指导 prompt 的生成，同时结合产品图片和产品信息，让产品去学习参考图片的风格。

**具体要求**：
1. 首图（第1个slot）：对应第1张参考图片，通常包含人物/场景，生成模特手持产品的首图
2. 辅图（其余slot）：对应其余参考图片，生成产品细节展示图，每张辅图学习对应参考图片的场景/构图风格
3. 每个slot的prompt_template必须显式体现对应参考图的机位、构图、光线、色彩、氛围，不允许只写通用模板

请严格按照以下JSON格式返回，不要添加任何其他文字：

{
  "id": "bp-xxx-v1",
  "name": "产品组图蓝图",
  "tags": ["人像场景", "组图", "种草"],
  "slots": [
${urlData.images.map((img, index) => {
  const isFirst = index === 0;
  return `    {
      "slot_id": "slot_${index + 1}",
      "provider": "seedream-v5-lite-i2i",
      "slot_type": "aigc_generate",
      "description": "${isFirst ? '首图：模特手持产品 + 花字标题' : `辅图${index}：产品细节展示 + 场景图引用`}",
      "source_type": "i2i",
      "aspect_ratio": "3:4",
      "negative_prompt": "${isFirst ? '变形、不自然姿态、低质量、模糊、影棚感、过度磨皮' : '模糊、变形、低质量、影棚感'}",
      "prompt_template": "${isFirst ? '竖版小红书种草首图，手机随拍质感。参考参考图片中的人物形象，她右手自然握持产品图片中的产品，面朝镜头自然微笑。背景为简约干净的浅色墙面，带一点柔和的窗光投影。光线明亮通透，暖色调，人物半身入镜，产品在画面中心偏右清晰可见。画面左上角叠加花字标题，字体为白色手写体带浅阴影。风格：真实感UGC博主自拍分享图，不要过度修图痕迹。' : '竖版产品细节展示图，俯拍手机随拍质感。俯视45度角，一只手自然展示产品图片中的产品细节，展示产品外观特征。背景参考参考图片中的环境，保持温馨柔和的生活氛围。光线柔和温暖，侧光打出产品通透感。风格：小红书产品平铺图，生活化不刻意。'}",
      "reference_images": {
        "${productImageKey}": "${productData.images[0] || ''}",
        "参考场景图${index + 1}": "${img}"
      },
      "requires_product_image": false
    }`;
}).join(',\n')}
  ],
  "style": {
    "style": "UGC真实博主分享",
    "lighting": "${lighting}",
    "background": "简约浅色系家居",
    "color_tone": "${colorScheme}",
    "composition": "${composition}"
  },
  "status": "draft",
  "version": "4.0.0",
  "category": "美妆护肤",
  "platform": "xiaohongshu",
  "media_type": "image_text",
  "updated_at": "${new Date().toISOString()}",
  "adapt_guide": "## 固定不动的内容\\n- 参考图片中的人物形象/场景环境，不可更改\\n- 构图方式（半身入镜、俯视角度等）\\n- 光线风格（柔和暖调自然光）\\n- 整体风格调性（小红书真实博主分享）\\n\\n## 根据产品信息改写的内容\\n- prompt 中的产品外观描述（使用产品图片中的实际产品特征）\\n- prompt 中嵌入的花字标题文字（需结合产品卖点重写）\\n- @[产品图] 类引用需要用新产品的图片替换\\n- 辅图的产品细节描述（产品外观、质感等）\\n- 辅图2的场景文字描述需与产品调性匹配\\n\\n## 文案要求\\n- 标题：20字以内，口语化，包含产品名或核心卖点\\n- 正文：150-300字，真实体验分享，不硬广\\n- 标签：3-5个相关话题标签",
  "copywriting": {
    "title": "基于产品描述生成吸引人的标题",
    "content": "基于产品描述和参考文案生成种草文案"
  },
  "description": "三图组：首图模特手持产品+花字，辅图1为产品细节展示+场景图引用，辅图2为纯文字描述的生活场景产品展示。",
  "seeding_purpose": "场景种草",
  "visual_template_type": "人像场景组图"
}`;

  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Blueprint generation attempt ${attempt}/${maxRetries}`);
      const requestPayload = {
        messages: [
          {
            role: 'developer',
            content: '你是一个专业的营销素材配置生成助手。你必须只返回有效的JSON格式，不要添加任何其他文字、解释或markdown标记。',
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: prompt,
              },
              ...(externalProductImages || []).map((url: string) => ({
                type: 'image_url',
                image_url: { url },
              })),
            ],
          },
        ],
        stream: false,
        include_thoughts: false,
        reasoning_effort: 'low',
      };

      const requestPayloadForLog = {
        ...requestPayload,
        messages: requestPayload.messages.map((message) => {
          if (message.role !== 'user' || !Array.isArray(message.content)) {
            return message;
          }

          const [firstContent, ...restContent] = message.content;
          return {
            ...message,
            content: [
              {
                ...(firstContent as any),
                text: typeof (firstContent as any)?.text === 'string'
                  ? `${((firstContent as any).text as string).substring(0, 200)}...`
                  : (firstContent as any)?.text,
              },
              ...restContent,
            ],
          };
        }),
      };

      console.log(`Sending ${externalProductImages.length} product image(s) to Gemini`);
      console.log('Request payload:', JSON.stringify(requestPayloadForLog, null, 2));

      const response = await fetch('https://api.kie.ai/gemini-3.1-pro/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${KIE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Gemini API error response:', errorText);
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json() as any;
      console.log('Response data:', JSON.stringify(data, null, 2));
      let content = data?.choices?.[0]?.message?.content;

      if (!content || typeof content !== 'string') {
        throw new Error('Empty or invalid response from Gemini');
      }

      // Clean up the response - remove markdown code blocks if present
      content = content.trim();
      if (content.startsWith('```json')) {
        content = content.slice(7);
      }
      if (content.startsWith('```')) {
        content = content.slice(3);
      }
      if (content.endsWith('```')) {
        content = content.slice(0, -3);
      }
      content = content.trim();

      // Parse JSON
      let blueprint: Blueprint;
      try {
        blueprint = normalizeBlueprint(JSON.parse(content));
      } catch (parseError) {
        throw new Error(`Failed to parse JSON: ${parseError}`);
      }

      // Validate blueprint
      const validation = validateBlueprint(blueprint);
      if (!validation.valid) {
        throw new Error(`Blueprint validation failed: ${validation.errors.join(', ')}`);
      }

      // Enforce slot-level reference mapping and analysis usage
      blueprint.slots = blueprint.slots.map((slot: BlueprintSlot, index: number) => {
        const slotAnalysis = urlData.imageAnalysis?.[index] || urlData.imageAnalysis?.[0] || {};
        const slotLighting = slotAnalysis?.lighting_type || slotAnalysis?.lighting || lighting;
        const slotComposition = slotAnalysis?.composition || composition;
        const slotColorScheme = slotAnalysis?.color_scheme || colorScheme;
        const slotMood = slotAnalysis?.mood || mood;
        const slotCamera = slotAnalysis?.camera_angle || '生活化近景';

        const updatedReferenceImages: Record<string, string> = {};
        Object.entries(slot.reference_images || {}).forEach(([key, value]) => {
          if (typeof value === 'string' && value.includes('@')) {
            updatedReferenceImages[key] = productData.images[0] || '';
          } else {
            updatedReferenceImages[key] = value;
          }
        });

        if (productData.images[0]) {
          updatedReferenceImages[productImageKey] = productData.images[0];
        }
        if (urlData.images[index]) {
          updatedReferenceImages[`参考场景图${index + 1}`] = urlData.images[index];
        }

        const analysisHint = `参考机位：${slotCamera}。参考构图：${slotComposition}。参考光线：${slotLighting}。参考色彩：${slotColorScheme}。参考氛围：${slotMood}。`;
        const hasAnalysisHint = (slot.prompt_template || '').includes('参考构图：');

        return {
          ...slot,
          prompt_template: hasAnalysisHint
            ? slot.prompt_template
            : `${slot.prompt_template || ''} ${analysisHint}`.trim(),
          reference_images: updatedReferenceImages,
        };
      });

      console.log('Blueprint generated successfully');
      return blueprint;

    } catch (error: any) {
      lastError = error;
      console.error(`Attempt ${attempt} failed:`, error.message);
      
      if (attempt < maxRetries) {
        // Exponential backoff
        const delay = Math.pow(2, attempt - 1) * 1000;
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw new Error(`Blueprint generation failed after ${maxRetries} attempts. Last error: ${lastError?.message}`);
}
