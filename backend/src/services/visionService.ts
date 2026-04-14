interface ImageAnalysis {
  camera_angle: string;
  lighting_type: string;
  background_environment: string;
  subject_features: string;
  composition: string;
  color_scheme: string;
  mood: string;
  style_description: string;
}

// Vision service - integrate with KIE Gemini 3.1 Pro API
export async function analyzeImage(imageUrl: string): Promise<ImageAnalysis> {
  console.log('=== Vision API Call ===');
  console.log('Image URL:', imageUrl);
  console.log('Using KIE Gemini 3.1 Pro API');

  const KIE_API_KEY = process.env.KIE_API_KEY;
  
  if (!KIE_API_KEY) {
    const error = new Error('KIE API key not configured');
    console.error(error.message);
    throw error;
  }

  const prompt = `请详细分析此图片，提取以下信息并以JSON格式返回：
  1. camera_angle: 摄影机位角度描述
  2. lighting_type: 光线类型和氛围描述
  3. background_environment: 背景环境描述
  4. subject_features: 主体特征描述
  5. composition: 构图方式描述
  6. color_scheme: 色彩方案描述
  7. mood: 整体氛围和情绪
  8. style_description: 整体风格描述
  
  请用中文描述，保持专业和准确。注意：如果是不同的图片，请给出不同的分析结果。`;

  try {
    console.log('Calling KIE API...');
    const response = await fetch('https://api.kie.ai/gemini-3.1-pro/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${KIE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: prompt,
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl,
                },
              },
            ],
          },
        ],
        stream: false,
        include_thoughts: false,
        reasoning_effort: 'low',
      }),
    });

    console.log('Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('KIE API error response:', errorText);
      throw new Error(`KIE API error: ${response.status} ${errorText}`);
    }

    const data: any = await response.json();
    console.log('Response data keys:', Object.keys(data));
    console.log('Choices count:', data.choices?.length);
    
    const content = data?.choices?.[0]?.message?.content;
    console.log('Raw response content:', content);
    
    if (!content || typeof content !== 'string') {
      throw new Error('Empty vision response');
    }
    
    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      console.log('Parsed analysis:', JSON.stringify(parsed, null, 2));
      return parsed;
    }
    
    console.error('Failed to parse JSON from response');
    throw new Error('Failed to parse vision analysis');
  } catch (error: any) {
    console.error('Vision API error:', error.message);
    console.error('Error stack:', error.stack);
    throw error;
  }
}

function getMockAnalysis(): ImageAnalysis {
  return {
    camera_angle: "平视角度，略微俯视，突出产品主体",
    lighting_type: "自然光为主，辅以柔和的补光，营造明亮通透的氛围",
    background_environment: "简约纯色背景，浅灰色调，突出产品质感",
    subject_features: "产品居中放置，展示完整外形，细节清晰可见",
    composition: "中心构图法，产品占据画面70%空间，留有适当留白",
    color_scheme: "暖色调为主，搭配中性色，整体和谐统一",
    mood: "温馨、专业、可信赖",
    style_description: "现代简约风格，注重产品质感展示，色彩自然真实",
  };
}

// Real implementation with OpenRouter (Note: Limited vision support)
export async function analyzeImageWithOpenRouter(imageUrl: string): Promise<ImageAnalysis> {
  const { openRouterService } = await import('./openrouterService');
  
  try {
    const analysis = await openRouterService.analyzeImage(imageUrl);
    return analysis;
  } catch (error) {
    console.error('OpenRouter Vision API error:', error);
    // Fallback to mock analysis
    return analyzeImage(imageUrl);
  }
}

// Alternative: Use OpenAI Vision API if OpenRouter doesn't support vision
export async function analyzeImageWithOpenAI(imageUrl: string): Promise<ImageAnalysis> {
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  
  if (!OPENAI_API_KEY) {
    console.warn('OpenAI API key not configured, falling back to mock analysis');
    return analyzeImage(imageUrl);
  }
  
  const prompt = `请详细分析此图片，提取以下信息并以JSON格式返回：
  1. camera_angle: 摄影机位角度描述
  2. lighting_type: 光线类型和氛围描述
  3. background_environment: 背景环境描述
  4. subject_features: 主体特征描述
  5. composition: 构图方式描述
  6. color_scheme: 色彩方案描述
  7. mood: 整体氛围和情绪
  8. style_description: 整体风格描述
  
  请用中文描述，保持专业和准确。`;
  
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: prompt,
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl,
                },
              },
            ],
          },
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    });
    
    const data = (await response.json()) as any;
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error('Empty vision response');
    }
    
    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse vision analysis');
  } catch (error) {
    console.error('OpenAI Vision API error:', error);
    // Fallback to mock analysis
    return analyzeImage(imageUrl);
  }
}
