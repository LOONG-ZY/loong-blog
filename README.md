# LOONG 的小站

慢慢收集，认真生活。一个关于 AI Agent、音乐、印尼语学习和实用工具的个人博客。

线上地址：https://loong-zy.github.io/loong-blog/

## 技术栈

- [Astro](https://astro.build/) 静态站点框架（文章用 Markdown，交互部分按需加载 JS）
- 原生 CSS 主题变量（5 张动漫主题壁纸 + 深色模式）
- Astro View Transitions：页面切换时底部音乐播放器不中断
- GitHub Actions 自动构建并部署到 GitHub Pages

结构参考了 Shirone 主题的思路（侧边栏、壁纸设置、分类/标签/归档、站内搜索、播放器常驻），代码与视觉为原创，保留芙莉莲魔导书风格。

## 本地运行

需要 Node.js 20+。

```bash
npm install
npm run dev      # 本地预览，默认 http://localhost:4321/loong-blog/
npm run build    # 构建到 dist/
npm run preview  # 预览构建结果
```

## 写新文章

在 `src/content/posts/` 新建一个 Markdown 文件，如 `my-new-post.md`：

```markdown
---
title: "文章标题"
description: "一句话简介，会显示在列表和 RSS 里"
date: 2026-12-15
category: "日常随笔"
tags: ["随笔"]
spell: "No.009"
glyph: "✦"
note: "文章末尾芙莉莲的小注（可选）"
pinned: false
---

正文从这里开始，支持 Markdown 标题、列表、引用等。
```

文件名就是文章链接：`my-new-post.md` → `/posts/my-new-post/`。
分类和标签页会自动生成，不用改代码。

## 项目结构

```
src/
  content/posts/   文章 Markdown（一篇一个文件）
  components/      侧边栏、文章卡片、播放器
  layouts/         页面布局（导航、壁纸选择器、搜索）
  pages/           首页、文章、归档、分类、标签、音乐、工具、关于、RSS
  data/            印尼语内置词库等数据
  scripts/         全站脚本（主题、搜索、天气、播放器）
  styles/          全局样式与壁纸主题变量
public/
  wallpapers/      5 张主题壁纸
  images/          其它图片
```

## 功能

- 5 张动漫主题壁纸可切换，选择保存在浏览器本地；深色模式可叠加
- 音乐页：iTunes 官方 30 秒试听、Audius 开放曲目、本地音频文件
- 工具页：GitHub 数据、印尼语查词（159 词内置词库兜底）、番茄钟、Markdown 预览、JSON 格式化等
- 侧边栏天气（Open-Meteo）、今日印尼语、分类与标签云
- 站内搜索（Ctrl+K）、RSS、归档页

## 部署

推送到 `main` 分支后，`.github/workflows/deploy.yml` 会自动构建并部署到 GitHub Pages。
仓库 Settings → Pages 的 Source 需选择 **GitHub Actions**。

站点配置在 `astro.config.mjs`：`site: https://loong-zy.github.io`，`base: /loong-blog`。
