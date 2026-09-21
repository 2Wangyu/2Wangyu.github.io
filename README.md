# 余旺个人作品集

一个纯静态的个人作品与在线简历网站，包含动态开场、作品主页、项目详情，以及可直接使用的本地工具中心。
https://2wangyu.github.io/

## 修改内容

- 个人介绍和示例项目：`assets/js/data.js`
- 经历与首页工具入口：`assets/js/app.js`
- 工具中心与四个本地工具：`tools.html`、`assets/js/tools/`
- Excel 处理：PDF 表格、图片表格、DOCX 表格转 Excel；文件仅在浏览器内存中处理，单文件最大 20 MB
- 页面视觉：`assets/css/styles.css`
- 联系方式：`index.html` 中的 `contact` 区域
- 学习日志：`assets/js/blog-data.js`，新增一条记录后会自动出现在 `blog.html` 和首页最新记录区

## 本地预览

在此目录运行任意静态文件服务器，并访问 `index.html`。ES Modules 不能通过双击文件方式完整运行。

## 发布到 GitHub Pages

1. 在 GitHub 创建公开仓库。如果希望网址为 `用户名.github.io`，仓库名称需与该网址一致。
2. 将本目录中的文件推送到仓库默认分支的根目录。
3. 在仓库 Settings → Pages 中选择从默认分支根目录发布。
4. 等待部署完成后访问 GitHub 提供的网址。

发布前请在 `assets/js/data.js` 和 `index.html` 中替换示例项目、经历与联系方式。工具中心的文本、JSON、时间戳和密码处理均在访问者的浏览器本地完成。

## 每日学习记录

在 `assets/js/blog-data.js` 的 `BLOG_POSTS` 数组顶部新增一条记录，填写 `slug`、`date`、`title`、`category`、`summary`、`tags` 和 `content`。日期使用 `YYYY-MM-DD` 格式，网页会按数组顺序展示，建议始终把最新记录放在最前面。

也可以直接打开 `blog-editor.html` 在线编辑。编辑器使用浏览器 `localStorage` 保存记录，BLOG 页面支持按标题、分类、标签和正文模糊搜索。浏览器本地记录不会自动同步到 GitHub Pages。

## Excel 处理说明

- PDF 表格转 Excel：适合可以复制文字的 PDF；扫描版 PDF 请使用图片表格转 Excel。
- 图片表格转 Excel：支持 PNG、JPG、JPEG、WebP；识别结果可以编辑，下载前请核对。
- Word 表格转 Excel：仅支持 DOCX，文档中的每张表格会生成一个 Excel 工作表。
- 文件不会上传或保存，刷新、切换工具或重新选择文件后会从浏览器内存清除。
