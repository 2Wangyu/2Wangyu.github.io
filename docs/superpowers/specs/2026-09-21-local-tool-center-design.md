# 本地工具中心设计

## 目标

将公共博客中的工具功能迁移为独立本地应用 `D:\deskToop\日系\我\tool`。本地应用沿用现有工具中心的视觉和交互方式，只保留三个 Excel 转换工具，并新增 B站/抖音公开视频下载与视频内容总结。公共博客的工具模块保留编号和标题，但不再展示工具内容或入口。

## 范围

本地工具中心包含五个工具：

1. PDF 表格转 Excel
2. 图片表格转 Excel
3. Word 表格转 Excel
4. B站 / 抖音公开视频下载
5. 视频内容总结（支持平台链接和本地上传）

不包含文本统计、JSON 格式化、时间戳转换和密码生成器。不处理登录后、会员、私密或 DRM 内容，不绕过平台访问控制。

## 架构

应用使用单一 Node.js 服务在 `127.0.0.1:8787` 运行。Express 提供前端静态文件与本地 API；`yt-dlp` 负责公开链接的元数据解析和媒体下载；FFmpeg 负责将视频转为 16 kHz 单声道 WAV；浏览器中的 Transformers.js Whisper 模型负责本地语音转写；确定性的抽取式摘要模块负责输出概述、重点和转写文本。

所有上传、临时音频和下载文件仅保存在本机。临时文件在任务完成后可由应用清理，下载文件保存在 `downloads`。Whisper 模型首次使用时从 Hugging Face 下载，之后使用浏览器缓存。

## 模块边界

- `server/validation.js`：只负责识别并规范化 B站、b23.tv、抖音和 v.douyin.com 链接。
- `server/video-service.js`：封装 yt-dlp 与 FFmpeg 命令，输出稳定的元数据和本地媒体结果。
- `server/app.js`：HTTP 路由、上传限制、静态文件和统一错误格式。
- `public/assets/js/tools/registry.js`：五个工具的导航注册表。
- `public/assets/js/tools/video-download.js`：链接解析、质量选择、下载与转入总结。
- `public/assets/js/tools/video-summary.js`：链接/上传入口、音频准备、转写进度和结果显示。
- `public/assets/js/tools/transcription-worker.js`：加载 Whisper 并执行转写，避免阻塞界面。
- `public/assets/js/tools/summary.js`：纯函数生成概述与重点，便于单元测试。
- `public/assets/js/tools/conversion/*`：复用博客中已经验证的 Excel 转换逻辑。

## 数据流

### 视频下载

用户输入链接 → 前端校验 → `POST /api/video/inspect` → 展示标题、封面、时长和可用质量 → `POST /api/video/download` → yt-dlp 下载并按需要调用 FFmpeg 合并 → 返回本地下载链接。

“下载并总结”复用同一链接，切换到总结工具并自动开始准备音频。

### 视频总结

链接模式：链接 → `POST /api/video/audio` → yt-dlp/FFmpeg 生成 WAV → 浏览器 Whisper 转写 → 本地摘要模块输出结果。

上传模式：视频文件 → `POST /api/video/upload-audio` → FFmpeg 生成 WAV → 浏览器 Whisper 转写 → 本地摘要模块输出结果。

结果包含内容概述、重点列表、完整转写和复制按钮。

## 失败处理

- 非 B站/抖音链接在前端和服务端同时拒绝。
- 链接失效、平台规则变化、内容需要登录或下载失败时，返回中文可操作错误。
- 上传限制为 1 GB，拒绝空文件和非视频文件。
- FFmpeg 或 yt-dlp 缺失时，启动检查给出明确修复提示。
- 浏览器不支持 WebGPU 时回退 WASM；模型加载和转写失败时保留已准备的音频并允许重试。

## 界面

沿用当前深色档案式设计、左侧分类导航和右侧工作区。视频下载工具使用“链接 → 解析结果 → 下载操作”的三段式流程；视频总结工具使用“链接 / 上传”双入口、阶段进度条和分栏结果。手机宽度下导航变为抽屉，结果纵向排列。

## 验证

- Node 单元测试覆盖 URL 白名单、摘要稳定性、文件名清理和工具注册表。
- API 集成测试使用注入式执行器，不访问真实平台，验证输入、错误格式和下载结果。
- 现有 Excel 测试迁移后继续通过。
- 浏览器手工验证五个工具可切换、上传流程可用、控制台无错误。
- 博客完整测试继续通过，并验证工具模块没有卡片或外链。

