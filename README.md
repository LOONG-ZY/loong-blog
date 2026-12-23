# ILY 的小站

慢慢收集，认真生活。一个关于 AI Agent、音乐和实用工具的个人博客。

线上地址：https://lo-ong.us.ci/

## 技术栈

- [Astro](https://astro.build/) 静态站点框架（文章用 Markdown，交互部分按需加载 JS）
- 原生 CSS 主题变量（72 个主题：风景/动漫/卡通/动漫动态 + 深色模式）
- Astro View Transitions：页面切换时底部音乐播放器不中断
- GitHub Actions 自动构建并部署到 GitHub Pages，自定义域名经 Cloudflare 托管

质感参考了松坂日记 / Shirone 主题的思路（Material 3 Expressive 动态配色、侧边栏、壁纸设置、分类/标签/归档/友链/相册/项目/时间线、站内搜索、播放器跨页不中断），代码与视觉为原创，保留芙莉莲魔导书风格。

## 本地运行

需要 Node.js 20+。

```bash
npm install
npm run dev      # 本地预览，默认 http://localhost:4321/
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

也可以直接用站内的隐藏写作台「写一笔」（/write/），写完点发布即可。

## 项目结构

```
src/
  content/posts/   文章 Markdown（一篇一个文件）
  components/      侧边栏、文章卡片、播放器
  layouts/         页面布局（导航、壁纸选择器、搜索）
  pages/           首页、文章、归档、分类、标签、音乐、相册、项目、工具、友链、时间线、关于、404、RSS、sitemap
  data/            site.ts（导航/壁纸/项目/友链/时间线/相册数据）
  lib/             文章统计、封面、相关文章等工具函数
  scripts/         全站脚本（主题、搜索、天气、播放器）
  styles/          全局样式与壁纸主题变量
public/
  wallpapers/      主题壁纸
  images/          其它图片
```

## 功能

- 设计系统：Material 3 Expressive 质感，72 个主题壁纸切换时整站动态配色随之变化；明暗（跟随系统/浅/深）、文章列表/网格布局、减少动效均可在外观设置里调整并持久化
- 文章：封面卡片、字数/阅读时长、目录高亮、上一篇/下一篇、相关文章、喜欢（本地保存）、分享复制链接、阅读进度条
- 页面：首页（星图导航、置顶/最新/分类入口）、归档、分类、标签、相册（60 张，灯箱放大/设为壁纸）、项目、友链、时间线、关于、404
- 音乐页：六种合法音源（电台/开放全曲/Audius/典藏全曲/本地/主流 30 秒试听，全曲在前、试听最后），歌词自动显示；底部播放器跨页不中断，带封面唱片、进度与音量
- 放映页：AI 生成短片，画刊版式、章节跳转与剧照
- 工具页：12 个浏览器本地运行的小工具（GitHub 卡片、番茄钟、字数统计、Markdown 预览、JSON 格式化、Base64、时间戳、密码生成器、颜色配色、正则测试、文本整理、随机抽取）
- 留言板：Giscus，访客须登录 GitHub 才能留言
- 侧边栏：个人卡、每日一言、天气（Open-Meteo，默认宁波，未来 5 天预报）、标签云、运行天数
- 站内搜索（Ctrl+K，正文匹配+高亮+分组+键盘选择）、RSS（订阅说明页 /subscribe/）、sitemap、SEO/OG meta

## 部署

推送到 `main` 分支后，`.github/workflows/deploy.yml` 会自动构建并部署到 GitHub Pages。
仓库 Settings → Pages 的 Source 需选择 **GitHub Actions**，自定义域名填 `lo-ong.us.ci`。

站点配置在 `astro.config.mjs`：`site: https://lo-ong.us.ci`，`base: /`；自定义域名同时写在 `public/CNAME` 里。DNS 由 Cloudflare 托管，`lo-ong.us.ci` CNAME 到 `loong-zy.github.io` 并开启代理。
