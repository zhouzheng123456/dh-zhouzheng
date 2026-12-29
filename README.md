# @dh-zhouzheng

- [证书设计器](packages/cert-designer/README.md)
- [Vue 3 文件预览](packages/file-view/README.md)
- [通用工具](packages/utils/README.md)
- [行为验证码](packages/captcha/README.md)
- [Vue 3 三维地图](packages/map3d/README.md) · `@dh-zhouzheng/map3d`，基于 Three.js，支持区域热力、光柱、飞线和主题。
- [Vue 交互示例](example/)

## 运行示例

示例独立安装 npm 已发布的两个包。在仓库根目录执行

```sh
cd example
npm ci
npm run dev
```

打开 http://127.0.0.1:18321/，默认预览本地 SVG。Markdown、水印和图片集需配置 kkFileView 服务及其信任的文件地址。
可在页面填写，也可在 `example/.env.local` 设置 `VITE_KK_HOST`、`VITE_MD_URL` 和 `VITE_PDF_URL` 后重启。Vite 会把这些值写进前端构建产物，请勿填写密钥。

## 开发组件和工具

使用 Node.js 22，在仓库根目录执行 `npm ci` 安装依赖。运行 `npm run build` 构建基础包，或进入任意包目录执行其构建脚本。
运行 `npm run build:demo -w packages/cert-designer` 生成可离线打开的证书设计器示例。
地图组件可通过 `npm install @dh-zhouzheng/map3d three` 安装，宿主项目需使用 Vue 3.3+。组件导出、GeoJSON 数据和主题用法见[地图组件文档](packages/map3d/README.md)。

地图包可在根目录运行 `npm run type-check -w packages/map3d` 和 `npm run build -w packages/map3d`。发布时先发布 utils，再发布依赖它的 file-view。其余包按各自版本发布。
