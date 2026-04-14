# Blueprint Chat Platform

一个基于大模型的 AI 营销素材规划助手，通过解析社媒链接和产品信息，自动生成 AI 绘图引擎的渲染参数配置文件。

## 功能特性

- 🤖 ChatGPT 风格的对话界面
- 📝 智能槽位填充机制，引导用户完成信息收集
- 🔗 支持 Instagram 和小红书链接解析
- 📷 图片上传与 AI 理解分析
- 💾 Redis 会话状态管理
- 📄 Blueprint JSON 配置文件生成
- 🎨 可配置的系统提示词

## 技术栈

### Frontend
- React 18 + TypeScript
- Vite
- Tailwind CSS
- Lucide Icons

### Backend
- Node.js + Express + TypeScript
- Redis (会话存储)
- Multer (文件上传)
- OpenAI API (可选，用于图像理解和蓝图生成)

## 快速开始

### 前置要求

- Node.js >= 16
- Redis 服务器
- npm 或 yarn

### 安装步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd blueprint-chat
```

2. **安装前端依赖**
```bash
cd frontend
npm install
```

3. **安装后端依赖**
```bash
cd ../backend
npm install
```

4. **配置环境变量**
```bash
# 在 backend 目录下创建 .env 文件
cp .env.example .env
```

编辑 `.env` 文件：
```env
# Server Configuration
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# OpenAI Configuration (可选)
OPENAI_API_KEY=your_openai_api_key_here

# RapidAPI Configuration (可选，用于社媒链接解析)
RAPID_API_KEY=your_rapid_api_key_here
```

5. **启动 Redis 服务器**
```bash
# macOS (使用 Homebrew)
brew services start redis

# Ubuntu
sudo systemctl start redis-server

# Docker
docker run -d -p 6379:6379 redis:alpine
```

6. **启动后端服务**
```bash
cd backend
npm run dev
```

7. **启动前端服务**
```bash
cd frontend
npm run dev
```

8. **访问应用**
打开浏览器访问 `http://localhost:5173`

## API 集成说明

### 1. 图像理解服务

当前使用模拟数据，要集成真实的图像理解服务，请编辑 `backend/src/services/visionService.ts`：

#### OpenAI Vision API 集成
```typescript
// 取消注释并配置 OPENAI_API_KEY
export async function analyzeImage(imageUrl: string): Promise<ImageAnalysis> {
  // 将 analyzeImage 替换为 analyzeImageWithOpenAI
  return await analyzeImageWithOpenAI(imageUrl);
}
```

#### Google Cloud Vision API 集成
```typescript
import { ImageAnnotatorClient } from '@google-cloud/vision';

// 创建新的分析函数
export async function analyzeImageWithGoogle(imageUrl: string): Promise<ImageAnalysis> {
  const client = new ImageAnnotatorClient();
  // 实现分析逻辑
}
```

### 2. 社媒链接解析服务

当前使用模拟数据，要集成真实的解析服务，请编辑 `backend/src/services/urlParser.ts`：

#### RapidAPI 集成
```typescript
// 在 parseSocialUrl 函数中
export async function parseSocialUrl(url: string): Promise<ParsedSocialData> {
  // 将模拟实现替换为
  return await parseWithRapidAPI(url);
}
```

#### 自建爬虫服务
```typescript
// 使用 Puppeteer 或 Playwright
import puppeteer from 'puppeteer';

export async function parseWithPuppeteer(url: string): Promise<ParsedSocialData> {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  // 实现爬虫逻辑
}
```

### 3. Blueprint 生成服务

要使用 LLM 生成更高质量的 Blueprint，请编辑 `backend/src/services/blueprintGenerator.ts`：

```typescript
// 在 generateBlueprint 函数中
export async function generateBlueprint(sessionData: SessionData): Promise<BlueprintConfig> {
  // 将规则生成替换为 LLM 生成
  return await generateBlueprintWithLLM(sessionData);
}
```

## 项目结构

```
blueprint-chat/
├── frontend/                 # React 前端
│   ├── src/
│   │   ├── components/      # UI 组件
│   │   │   ├── ChatInterface.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   └── AttachmentPreview.tsx
│   │   ├── types/          # TypeScript 类型定义
│   │   └── ...
│   ├── public/
│   └── package.json
├── backend/                 # Node.js 后端
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   │   └── redis.ts
│   │   ├── middleware/     # 中间件
│   │   │   └── errorHandler.ts
│   │   ├── routes/         # API 路由
│   │   │   ├── chat.ts
│   │   │   └── upload.ts
│   │   ├── services/       # 业务逻辑
│   │   │   ├── blueprintGenerator.ts
│   │   │   ├── intentDetector.ts
│   │   │   ├── urlParser.ts
│   │   │   └── visionService.ts
│   │   └── index.ts
│   ├── uploads/            # 上传文件目录
│   └── package.json
└── README.md
```

## API 端点

### Chat API
- `POST /api/chat` - 发送消息
- `GET /api/chat/session/:sessionId` - 获取会话状态
- `DELETE /api/chat/session/:sessionId` - 清除会话

### Upload API
- `POST /api/upload` - 上传图片
- `GET /api/upload/:filename` - 获取上传的图片

## 开发指南

### 添加新的消息类型

1. 在 `frontend/src/types/chat.ts` 中更新 `Message` 接口
2. 在 `frontend/src/components/MessageBubble.tsx` 中添加渲染逻辑
3. 在 `backend/src/services/intentDetector.ts` 中添加意图检测

### 自定义槽位逻辑

编辑 `backend/src/routes/chat.ts` 中的 `createSlotFillingResponse` 函数：

```typescript
function createSlotFillingResponse(sessionState: any): string {
  // 自定义槽位填充逻辑
}
```

### 配置系统提示词

创建管理面板或直接在代码中修改系统提示词模板。

## 部署指南

### Docker 部署

1. 创建 `docker-compose.yml`：
```yaml
version: '3.8'
services:
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
  
  backend:
    build: ./backend
    ports:
      - "3001:3001"
    environment:
      - REDIS_HOST=redis
    depends_on:
      - redis
  
  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
```

2. 运行：
```bash
docker-compose up -d
```

### 生产环境配置

1. 设置 `NODE_ENV=production`
2. 配置 HTTPS
3. 设置适当的 CORS 策略
4. 配置日志系统
5. 设置监控和告警

## 常见问题

### Q: Redis 连接失败
A: 检查 Redis 服务是否运行，确认 `.env` 中的 Redis 配置正确。

### Q: 图片上传失败
A: 检查 `uploads` 目录权限，确认文件大小不超过 10MB。

### Q: 社媒链接解析失败
A: 当前使用模拟数据，需要配置真实的解析 API（见 API 集成说明）。

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 联系方式

如有问题或建议，请创建 Issue 或联系项目维护者。
