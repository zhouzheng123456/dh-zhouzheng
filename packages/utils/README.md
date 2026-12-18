# @dh-zhouzheng/utils

`npm i @dh-zhouzheng/utils`，ESM，内置 TypeScript 类型。

```js
import { getUUID, hexToRgb, rgbToHex, listToTree, findNodeById, isNumericString, unique, sleep } from '@dh-zhouzheng/utils'
getUUID() // 使用 crypto.randomUUID，需要安全上下文
hexToRgb('#abc') // rgb(170, 187, 204)
rgbToHex(170,187,204) // #aabbcc，也接受 rgb(...) 字符串
const tree = listToTree([{id:1},{id:2,parentId:1}])
findNodeById(tree,2) // 未找到返回 undefined
isNumericString('-1.2e3') // true
unique([1,1,2])
await sleep(100)
```

树转换保留输入顺序，缺失父节点时作为根节点，重复 ID 或循环引用会抛错。ID 区分数字和字符串。

浏览器方法

```js
import { compressImage, downloadFile, fileName } from '@dh-zhouzheng/utils'
async function save(file) {
  const blob = await compressImage(file, {maxWidth:1920,maxHeight:1920,quality:0.82,type:'image/jpeg'})
  await downloadFile(blob,'photo.jpg')
}
await downloadFile('/manual.pdf',fileName('/manual.pdf'))
```

压缩使用 createImageBitmap 和 Canvas，按比例缩小，返回 Blob，支持 JPEG、WebP、PNG，输出大小取决于内容。下载支持 Blob、File 或 URL，第三个参数为 fetch 选项。跨域需允许 CORS，文件会读入内存。
