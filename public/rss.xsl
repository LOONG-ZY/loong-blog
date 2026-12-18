<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="zh-CN">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title><xsl:value-of select="/rss/channel/title"/> · RSS 订阅源</title>
        <style>
          body{margin:0;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#f4f7f5;color:#1d2b24;line-height:1.7}
          main{max-width:760px;margin:0 auto;padding:40px 20px 64px}
          .card{background:#fff;border:1px solid #dce6df;border-radius:22px;padding:26px 28px;margin-bottom:16px;box-shadow:0 8px 30px rgba(31,80,55,.07)}
          h1{font-size:30px;margin:0 0 6px} h2{font-size:20px;margin:0 0 4px}
          a{color:#1f7a4d;text-decoration:none} a:hover{text-decoration:underline}
          .muted{color:#61736a} .date{color:#8a9a91;font-size:13px}
          .btn{display:inline-block;background:#1f7a4d;color:#fff!important;padding:10px 20px;border-radius:999px;font-weight:700;margin-top:10px}
          code{background:#eef4f0;padding:2px 8px;border-radius:8px;word-break:break-all}
          @media(prefers-color-scheme:dark){body{background:#101714;color:#e6efe9}.card{background:#18211c;border-color:#2a3830}.muted{color:#a7b8ae}code{background:#223029}}
        </style>
      </head>
      <body>
        <main>
          <section class="card">
            <p class="muted" style="margin:0">✉ RSS 订阅源</p>
            <h1><xsl:value-of select="/rss/channel/title"/></h1>
            <p class="muted"><xsl:value-of select="/rss/channel/description"/></p>
            <p>这页不是代码出错了，它是给阅读器 App 读的文章清单。把本页地址复制到阅读器（Feedly、Inoreader、NetNewsWire 之类）的「添加订阅」里，以后新文章会自动送到你那儿，不用注册、不用留邮箱。</p>
            <p>订阅地址：<code id="feed"></code></p>
            <a class="btn" href="subscribe/">不知道怎么订？看说明页</a>
            <script>document.getElementById('feed').textContent = location.href;</script>
          </section>
          <xsl:for-each select="/rss/channel/item">
            <article class="card">
              <p class="date"><xsl:value-of select="pubDate"/></p>
              <h2><a href="{link}"><xsl:value-of select="title"/></a></h2>
              <p class="muted"><xsl:value-of select="description"/></p>
            </article>
          </xsl:for-each>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
