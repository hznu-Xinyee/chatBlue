import express from 'express';
import { SessionManager } from '../config/redis';
import { parseSocialUrl } from '../services/urlParser';
import { analyzeImage, analyzeImageWithOpenRouter } from '../services/visionService';
import { generateBlueprintWithGemini } from '../services/blueprintGenerator';
import { detectIntent } from '../services/intentDetector';

const router = express.Router();

// Blueprint generation endpoint
router.post('/generate-blueprint', async (req: express.Request, res: express.Response) => {
  try {
    const { sessionId } = req.body;
    
    if (!sessionId) {
      res.status(400).json({ error: 'sessionId is required' });
      return;
    }

    const currentSession = await SessionManager.getSession(sessionId);
    if (!currentSession) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    if (!currentSession.hasUrl || !currentSession.hasProduct) {
      res.status(400).json({ error: 'Missing required data for blueprint generation' });
      return;
    }

    const sessionData = {
      urlData: currentSession.urlData,
      productData: {
        images: currentSession.productImages || [],
        description: currentSession.productDescription || '',
      },
      extraRequirements: currentSession.extraRequirements,
    };

    const blueprint = await generateBlueprintWithGemini(sessionData);

    res.json({ blueprint });
  } catch (error: any) {
    console.error('Blueprint generation error:', error);
    res.status(500).json({ error: error.message || 'Blueprint generation failed' });
  }
});

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  attachments?: any[];
}

interface AnalyzeImagesRequest {
  sessionId: string;
  images: string[];
  originalImages: string[];
}

interface AnalyzeImagesResponse {
  imageAnalysis: any[];
  error?: string;
}

interface ChatRequest {
  message: string;
  sessionId: string;
  sessionState: any;
  attachments?: any[];
}

interface ChatResponse {
  response: string;
  sessionState: any;
  attachments?: any[];
  blueprint?: any;
}

// Helper function to create slot filling responses
function createSlotFillingResponse(sessionState: any): string {
  const { hasUrl, hasProduct, hasExtraRequirements } = sessionState;
  
  if (!hasUrl && !hasProduct) {
    return `我需要更多信息才能帮你生成 Blueprint。请发送：
    
1️⃣ 参考对标链接（小红书或 Instagram 图文链接）
2️⃣ 产品信息（产品描述文本和产品图片）

请先发送参考链接，链接解析完成后我会引导你填写产品信息。`;
  }
  
  if (hasUrl && !hasProduct) {
    return `✅ 已成功解析参考链接！
    
我提取到了原贴的标题、文案，并已对图片的光影、构图和场景进行了深度理解。

⏳ 还需要：
现在，请填写产品信息表单，提供产品描述文本和产品图片。`;
  }
  
  if (!hasUrl && hasProduct) {
    return `✅ 已收到产品信息。

⏳ 还需要：
请发送参考链接（小红书或 Instagram 图文链接）。`;
  }
  
  if (hasUrl && hasProduct) {
    return `✅ 所有核心物料已集齐！当前准备就绪的上下文有：[对标风格与分镜]、[产品信息]。

我们可以开始合成了吗？请回复『开始生成』，我将立即为你输出 Blueprint 参数文件。

如果你有特殊要求（如特定受众、必须保留的元素等），也可以现在告诉我。`;
  }
  
  if (hasExtraRequirements) {
    return `✅ 已收到你的额外要求。

🎯 所有核心物料已集齐！当前准备就绪的上下文有：[对标风格与分镜]、[产品信息]、[特殊要求]。

我们可以开始合成了吗？请回复『开始生成』，我将立即为你输出 Blueprint 参数文件。`;
  }
  
  return '请继续发送相关信息。';
}

// Analyze images endpoint
router.post('/analyze-images', async (req: express.Request<{}, {}, AnalyzeImagesRequest>, res: express.Response<AnalyzeImagesResponse>) => {
  try {
    const { sessionId, images, originalImages } = req.body;
    
    console.log('=== Image Analysis Request ===');
    console.log('Session ID:', sessionId);
    console.log('Proxy images count:', images?.length || 0);
    console.log('Original images count:', originalImages?.length || 0);
    console.log('First original image URL:', originalImages?.[0]);
    
    if (!originalImages || originalImages.length === 0) {
      console.error('No original images provided');
      res.status(400).json({ imageAnalysis: [] });
      return;
    }

    console.log(`Analyzing ${originalImages.length} images for session ${sessionId}`);

    // Analyze each image using original URLs
    const imageAnalyses = await Promise.all(
      originalImages.map(async (imgUrl, index) => {
        console.log(`Analyzing image ${index + 1}/${originalImages.length}:`, imgUrl);
        try {
          const analysis = await analyzeImage(imgUrl);
          console.log(`Image ${index + 1} analysis completed:`, JSON.stringify(analysis, null, 2));
          return analysis;
        } catch (error) {
          console.error(`Failed to analyze image ${index + 1}:`, error);
          return {
            camera_angle: '分析失败',
            lighting_type: '分析失败',
            background_environment: '分析失败',
            subject_features: '分析失败',
            composition: '分析失败',
            color_scheme: '分析失败',
            mood: '分析失败',
            style_description: '分析失败',
          };
        }
      })
    );

    console.log('Image analysis completed:', imageAnalyses.length);
    console.log('First analysis result:', JSON.stringify(imageAnalyses[0], null, 2));

    // Check if all analyses failed
    const allFailed = imageAnalyses.every(analysis => analysis.camera_angle === '分析失败');
    if (allFailed) {
      console.error('All image analyses failed');
      res.status(500).json({ 
        error: 'All image analyses failed',
        imageAnalysis: imageAnalyses 
      });
      return;
    }

    res.json({ imageAnalysis: imageAnalyses });
  } catch (error: any) {
    console.error('Image analysis error:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: error.message,
      imageAnalysis: [] 
    });
  }
});

// Main chat endpoint
router.post('/', async (req: express.Request<{}, {}, ChatRequest>, res: express.Response<ChatResponse>) => {
  try {
    const { message, sessionId, sessionState, attachments } = req.body;
    
    // Get or create session
    let currentSession = await SessionManager.getSession(sessionId);
    if (!currentSession) {
      currentSession = {
        sessionId,
        hasUrl: false,
        hasProduct: false,
        hasExtraRequirements: false,
        messages: [],
      };
    }
    
    // Detect intent
    const intent = await detectIntent(message);
    let response = '';
    let responseAttachments: any[] = attachments || [];
    let updatedSession = { ...currentSession };
    
    // Handle product info from form submission (attachments + text)
    if (attachments && attachments.length > 0 && updatedSession.hasUrl && !updatedSession.hasProduct) {
      const hasImages = attachments.some((a: any) => a.type === 'image');
      const hasText = message && message.trim().length > 0;
      
      if (hasImages && hasText) {
        // Store product info
        const imageUrls = attachments.filter((a: any) => a.type === 'image').map((a: any) => a.url);
        updatedSession.productImages = imageUrls;
        updatedSession.productDescription = message;
        updatedSession.hasProduct = true;
        
        // Save session to Redis
        await SessionManager.setSession(sessionId, updatedSession);
        
        response = '✅ 已收到产品信息！\n\n现在可以开始构建 Blueprint 了。';
        res.json({
          response,
          sessionState: updatedSession,
        });
        return;
      }
    }
    
    // Handle different intents
    switch (intent.type) {
      case 'URL':
        if (!intent.url) {
          response = createSlotFillingResponse(updatedSession);
          const userMessage: Message = {
            id: `msg_${Date.now()}`,
            role: 'user',
            content: message,
            timestamp: new Date(),
          };
          updatedSession.messages.push(userMessage);
          await SessionManager.addMessage(sessionId, userMessage);
          res.json({
            response,
            sessionState: updatedSession,
            attachments: responseAttachments && responseAttachments.length > 0 ? responseAttachments : undefined,
          });
          return;
        }
        try {
          const parsedData = await parseSocialUrl(intent.url);

          response = `✅ 成功解析${parsedData.platform === 'xiaohongshu' ? '小红书' : 'Instagram'}链接！\n\n`;
          response += `标题：${parsedData.title}\n\n`;
          response += `文案：${parsedData.content}\n\n`;
          response += `请确认是否使用此内容。`;

          updatedSession.hasUrl = true;
          updatedSession.urlData = parsedData;

          responseAttachments.push({
            type: 'url',
            url: intent.url,
            metadata: {
              title: parsedData.title,
              description: parsedData.content,
              parsedData,
            },
          });

          console.log('Sending to frontend - title:', parsedData.title);
          console.log('Sending to frontend - images count:', parsedData.images.length);
          console.log('Sending to frontend - first image:', parsedData.images[0]);

          response = createSlotFillingResponse(updatedSession);
          res.json({
            response,
            sessionState: updatedSession,
            attachments: responseAttachments && responseAttachments.length > 0 ? responseAttachments : undefined,
          });
        } catch (error) {
          response = '抱歉，无法解析该链接。请确保这是一个有效的小红书或 Instagram 图文链接。';
          res.json({
            response,
            sessionState: updatedSession,
          });
        }
        break;
        
      case 'GENERATE':
        if (currentSession.hasUrl && currentSession.hasProduct) {
          try {
            const blueprint = await generateBlueprintWithGemini(currentSession);
            
            response = '🎉 Blueprint 生成完成！以下是渲染参数配置文件：';
            
            res.json({
              response,
              sessionState: updatedSession,
              blueprint,
            });
            return;
          } catch (error) {
            response = '生成 Blueprint 时出现错误，请稍后重试。';
          }
        } else {
          response = createSlotFillingResponse(currentSession);
        }
        break;
        
      case 'EXTRA_REQUIREMENTS':
        updatedSession.hasExtraRequirements = true;
        updatedSession.extraRequirements = message;
        response = createSlotFillingResponse(updatedSession);
        break;
        
      case 'PRODUCT_INFO':
        // Handle product info (text description)
        updatedSession.productData = {
          ...updatedSession.productData,
          description: message,
        };
        updatedSession.hasProduct = true;
        response = createSlotFillingResponse(updatedSession);
        break;
        
      default:
        response = createSlotFillingResponse(currentSession);
    }
    
    // Save session
    await SessionManager.setSession(sessionId, updatedSession);
    
    res.json({
      response,
      sessionState: updatedSession,
      attachments: responseAttachments.length > 0 ? responseAttachments : undefined,
    });
    return;
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      response: '服务器内部错误，请稍后重试。',
      sessionState: req.body.sessionState,
    });
    return;
  }
});

// Get session state
router.get('/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await SessionManager.getSession(sessionId);
    
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    
    res.json(session);
    return;
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Internal server error' });
    return;
  }
});

// Clear session
router.delete('/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    await SessionManager.deleteSession(sessionId);
    res.json({ message: 'Session cleared' });
    return;
  } catch (error) {
    console.error('Clear session error:', error);
    res.status(500).json({ error: 'Internal server error' });
    return;
  }
});

export default router;
