/**
 * 将 vite build 产物内联为单文件 dist/index.html，
 * 使主入口通过相对路径 iframe 承载时无需额外静态服务，file:// 下亦可运行。
 */
import { readFileSync, writeFileSync, rmSync, existsSync } from "node:fs"
import { join, extname } from "node:path"

const dist = join(import.meta.dirname, "..", "dist")
const htmlPath = join(dist, "index.html")
let html = readFileSync(htmlPath, "utf8")

// 1) 内联 JS（转义可能的 </script> 字面量）
const jsMatch = html.match(/<script[^>]*type="module"[^>]*src="(\.\/assets\/[^"]+\.js)"[^>]*><\/script>/)
if (!jsMatch) throw new Error("未找到构建后的 JS 入口")
const jsPath = join(dist, jsMatch[1].replace(/^\.\//, ""))
const js = readFileSync(jsPath, "utf8").replace(/<\/script/gi, "<\\/script")
// 必须用函数式替换：Vite 产物中含 $' / $& 等字面量，字符串替换会触发 RegExp 特殊语义
html = html.replace(jsMatch[0], () => `<script type="module">${js}</script>`)

// 2) 内联 CSS，并把字体 woff2 转为 data URI（file:// 下也可正常显示 Inter）
const cssMatch = html.match(/<link[^>]*rel="stylesheet"[^>]*href="(\.\/assets\/[^"]+\.css)"[^>]*>/)
if (!cssMatch) throw new Error("未找到构建后的 CSS 入口")
let css = readFileSync(join(dist, cssMatch[1].replace(/^\.\//, "")), "utf8")
css = css.replace(/url\((["']?)\.\/([^)"']+\.woff2)\1\)/g, (_, quote, rel) => {
  const fontPath = join(dist, "assets", rel)
  if (!existsSync(fontPath)) return `url(${quote}./assets/${rel}${quote})`
  const data = readFileSync(fontPath).toString("base64")
  return `url(data:font/woff2;base64,${data})`
})
html = html.replace(cssMatch[0], () => `<style>${css}</style>`)

// 3) 移除图标外链（内联单文件无需额外静态文件）
html = html.replace(/<link[^>]*rel="icon"[^>]*>/g, "")

writeFileSync(htmlPath, html, "utf8")
rmSync(join(dist, "assets"), { recursive: true, force: true })
rmSync(join(dist, "vite.svg"), { force: true })
console.log(`inline-dist: dist/index.html ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`)
