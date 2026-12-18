<script setup>
import { ref, computed } from "vue";
import {
  Boxes,
  FileText,
  Braces,
  RefreshCw,
  Copy,
  Palette,
  Hash,
  Network,
  ImageDown,
} from "lucide-vue-next";
import PreviewLab from "./PreviewLab.vue";
import {
  getUUID,
  hexToRgb,
  rgbToHex,
  listToTree,
  findNodeById,
  isNumericString,
  compressImage,
  downloadFile,
} from "@dh-zhouzheng/utils";
const host = import.meta.env.VITE_KK_HOST || "";
const files = [
  {
    name: "开发指南.md",
    url:
      import.meta.env.VITE_MD_URL ||
      "https://raw.githubusercontent.com/zhouzheng123456/dh-zhouzheng/main/README.md",
  },
  {
    name: "示例文档.pdf",
    url:
      import.meta.env.VITE_PDF_URL ||
      "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  },
];
const id = ref(getUUID()),
  hex = ref("#5654dc"),
  num = ref("12.5"),
  query = ref(2),
  notice = ref("");
const rgb = computed(() => hexToRgb(hex.value));
const tree = listToTree([
  { id: 1, name: "研发部" },
  { id: 2, parentId: 1, name: "前端组" },
  { id: 3, parentId: 1, name: "后端组" },
]);
let timer;
function tell(s) {
  notice.value = s;
  clearTimeout(timer);
  timer = setTimeout(() => (notice.value = ""), 3500);
}
async function copy() {
  try {
    await navigator.clipboard.writeText(id.value);
    tell("UUID 已复制");
  } catch {
    tell("请选中 UUID 手动复制");
  }
}
async function compress(e) {
  const img = e.target.files[0];
  if (!img) return;
  try {
    const result = await compressImage(img);
    await downloadFile(result, "compressed.jpg");
    tell(
      [img, result].map((i) => (i.size / 1024).toFixed(1) + " KB").join(" → "),
    );
  } catch {
    tell("无法处理图片，请换一张 JPG 或 PNG");
  } finally {
    e.target.value = "";
  }
}
</script>
<template>
  <header>
    <nav>
      <Boxes class="logo" />dh-zhouzheng <span>/</span> 组件实验室
      <small>Vue 3 · Playground</small>
    </nav>
  </header>
  <main>
    <section>
      <h2><FileText />文件预览</h2>
      <code>@dh-zhouzheng/file-view</code>
      <PreviewLab :files="files" :host="host" />
    </section>
    <section>
      <h2><Braces />工具函数</h2>
      <code>@dh-zhouzheng/utils</code>
      <article>
        <h3><Palette />颜色转换</h3>
        <div class="swatch" :style="{ background: hex }">
          <input aria-label="选择颜色" type="color" v-model="hex" /><b>{{
            rgbToHex(rgb).toUpperCase()
          }}</b
          ><b>{{ rgb }}</b>
        </div>
        <div class="colors">
          <button
            v-for="c in [
              '#5654dc',
              '#3485ec',
              '#009987',
              '#ed9433',
              '#ea5167',
              '#933ad3',
            ]"
            :aria-label="c"
            :style="{ background: c }"
            @click="hex = c"
            :key="c"
          ></button>
        </div>
      </article>
      <article>
        <h3>
          <Hash />UUID 生成<button @click="id = getUUID()">
            <RefreshCw />重新生成
          </button>
        </h3>
        <button class="value" @click="copy">{{ id }}<Copy /></button>
      </article>
      <article>
        <h3><Network />树节点查找</h3>
        <div class="row">
          <select aria-label="节点 ID" v-model="query">
            <option v-for="i in 4" :key="i" :value="i">
              ID = {{ i }}
            </option></select
          >{{ findNodeById(tree, query)?.name ?? "未找到节点" }}
        </div>
      </article>
      <article>
        <h3>数字字符串判断</h3>
        <div class="row">
          <input aria-label="输入字符串" v-model="num" /><strong>{{
            isNumericString(num) ? "是数字" : "非数字"
          }}</strong>
        </div>
      </article>
      <article>
        <h3><ImageDown />图片压缩</h3>
        <label
          >选择图片并下载 JPEG<input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            @change="compress"
        /></label>
      </article>
    </section>
  </main>
  <output v-if="notice">{{ notice }}</output>
</template>
<style>
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  background: #f4f6fa;
  color: #192543;
  font:
    14px "Segoe UI",
    "Microsoft YaHei",
    sans-serif;
}
header,
article,
.frame {
  background: white;
  border: 1px solid #e0e5ef;
}
nav,
main {
  width: min(94%, 1440px);
  margin: auto;
}
nav,
h2,
h3,
.bar,
button,
.row,
.colors,
.swatch,
label {
  display: flex;
  align-items: center;
  gap: 10px;
}
nav {
  height: 70px;
  font-size: 17px;
  font-weight: 650;
}
nav span {
  color: #c2cad9;
  margin: 0 6px;
}
svg {
  width: 17px;
  height: 17px;
}
.logo {
  width: 36px;
  height: 36px;
  padding: 6px;
  background: #5654dc;
  color: white;
  border-radius: 10px;
}
small,
h3 button,
.bar button:nth-child(3) {
  margin-left: auto;
}
small,
code {
  color: #66748f;
  font:
    13px Consolas,
    monospace;
}
main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 395px;
  gap: 28px;
  padding: 30px 0;
}
section {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
h2 {
  margin: 0 0 5px;
  font-size: 23px;
}
h2 svg {
  width: 24px;
  height: 24px;
}
h2 svg,
h3 svg,
strong {
  color: #5654dc;
}
code {
  margin-bottom: 18px;
}
article,
.frame {
  border-radius: 14px;
  overflow: hidden;
}
article {
  padding: 17px;
  margin-bottom: 12px;
}
article:last-child {
  margin: 0;
}
h3 {
  font-size: 15px;
  margin: 0 0 13px;
}
button,
label,
input,
select {
  font: inherit;
  border: 0;
  border-radius: 8px;
  background: #edf0f7;
  color: inherit;
  padding: 9px 12px;
  min-width: 0;
}
button,
label,
select {
  cursor: pointer;
  justify-content: center;
}
button:hover,
label:hover {
  filter: brightness(0.94);
}
.bar {
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 6px;
}
.active,
label,
h3 button {
  color: #4945ce;
  background: #e6e6ff;
}
.primary {
  background: #5654dc;
  color: white;
}
.frame {
  flex: 1;
  min-height: 580px;
}
.frame > div {
  height: 100% !important;
}
.swatch {
  position: relative;
  justify-content: space-between;
  height: 82px;
  padding: 14px;
  font:
    15px Consolas,
    monospace;
}
b {
  background: #10172fc9;
  color: white;
  padding: 5px;
  border-radius: 5px;
  pointer-events: none;
}
.swatch input,
label input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}
label {
  position: relative;
}
.colors {
  margin-top: 12px;
}
.colors button {
  flex: 1;
  height: 24px;
}
.value {
  font:
    13px Consolas,
    monospace;
  width: 100%;
  overflow-wrap: anywhere;
  justify-content: space-between;
}
h3 button {
  font-size: 12px;
  padding: 6px;
}
.row input,
.row select {
  width: 60%;
}
output {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: #192543;
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
}
@media (max-width: 940px) {
  main {
    grid-template-columns: 100%;
  }
  .frame {
    height: 65vh;
    min-height: 0;
    flex: auto;
  }
  small {
    display: none;
  }
  .bar button {
    font-size: 12px;
    padding: 8px;
  }
}
</style>
