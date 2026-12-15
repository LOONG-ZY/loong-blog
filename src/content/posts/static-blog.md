---
title: "静态博客为什么够用：快、稳、好维护"
description: "不需要数据库，不需要服务器运维，Markdown 写完一键部署。Astro 这类静态站点生成器，把个人博客的门槛降到了地板。"
date: 2026-12-01
category: "建站笔记"
tags: ["Astro", "静态站点", "建站"]
spell: "No.008"
glyph: "</>"
note: "先跑起来，再慢慢装修。博客的灵魂是内容，主题只是衣服——但好看的衣服，确实让人更愿意出门。"
pinned: false
---

个人博客的流量和功能需求都很朴素：展示文章、分类、标签、搜索。为此养一台服务器加数据库，多少有点杀鸡用牛刀。

## 静态站点的三板斧

- 快：构建时就生成好 HTML，打开即达，没有数据库查询
- 稳：没有后台可被攻击，托管在 GitHub Pages 等平台几乎零维护
- 好迁移：文章就是一堆 Markdown 文件，换个生成器也能带走

## Astro 为什么顺手

Astro 的内容集合（Content Collections）让文章的 frontmatter 有类型校验，标题、日期、标签写错了构建时就会报错。配合 Tailwind 做样式，再加一个本地搜索索引，一个麻雀虽小五脏俱全的博客就齐了。

文章头部的 frontmatter 大概长这样：

> title: 我的第一篇文章
date: 2026-12-14
tags: [随笔, 开站]

先跑起来，再慢慢装修。博客的灵魂是内容，主题只是衣服——但好看的衣服，确实让人更愿意出门。


> [!TIP]
> 写文章时用提示块把重点标出来，读者扫一眼就知道哪里重要。支持 NOTE / TIP / WARNING / IMPORTANT / CAUTION 五种。

```ts
// 代码块带语言标签和复制按钮，长代码会自动折叠
const grimoire = { name: 'LOONG 的小站', spells: 8 };
console.log(`魔导书已收集 ${grimoire.spells} 页魔法`);
```
