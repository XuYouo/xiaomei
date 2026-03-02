# 小美对话截图质量评测平台（MVP）

## 1. 环境准备
```bash
nvm install 18
nvm use 18
npm install
```

## 2. 配置后端环境变量
复制示例文件并填写 Supabase 与模型配置：
```bash
cp server/.env.example server/.env
```

关键变量：
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `CONFIG_ENCRYPTION_KEY`

## 3. 初始化数据库
在 Supabase SQL Editor 执行：
- [server/src/db/schema.sql](/Users/ocean/Downloads/nocode/server/src/db/schema.sql)

## 4. 启动开发环境
```bash
npm run dev:all
```

包含：
- 前端（Vite）：`http://localhost:8080`
- 后端 API（Express）：`http://localhost:3001`
- Worker（任务轮询+清理任务）

## 5. 核心流程
1. 在“项目管理”创建项目。
2. 为项目上传 ZIP 截图（最多 500 张）。
3. 在“API配置中心”保存 OpenAI 兼容模型配置并测试连接。
4. 回到项目发起分析任务。
5. 在“质量报告”查看结果并导出 JSON/CSV。
