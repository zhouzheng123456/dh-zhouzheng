<script setup>
import { ref, computed } from "vue";
import FileView, { openFilePreview } from "@dh-zhouzheng/file-view";
const { files, host } = defineProps(["files", "host"]);
const defaults = {
  url: files[0].url,
  kkHost: host,
  title: "",
  width: "70%",
  height: "60vh",
  downloadHas: true,
  watermarkTxt: "",
  imgs: "",
  mode: "内嵌",
};
const cases = {
  Markdown: {},
  PDF: { url: files[1].url },
  原生预览: { url: "/example.svg", kkHost: "" },
  自定义弹窗: {
    url: host ? defaults.url : "/example.svg",
    mode: "组件弹窗",
    title: host ? "开发指南.md" : "示例.svg",
    width: "88%",
    height: "72vh",
  },
  隐藏下载: {
    url: host ? defaults.url : "/example.svg",
    mode: "命令弹窗",
    downloadHas: false,
  },
  文字水印: { watermarkTxt: "dh-zhouzheng · 内部预览" },
  图片集: { url: "" },
  仅下载: {
    mode: "仅下载",
    url: "/example.svg",
    title: "示例.svg",
    kkHost: "",
  },
};
const draft = ref({ ...defaults }),
  current = ref(null),
  event = ref(""),
  error = ref(""),
  active = ref(host ? "Markdown" : "原生预览");
function choose(name) {
  active.value = name;
  draft.value = { ...defaults, ...cases[name] };
  current.value = null;
  event.value = error.value = "";
  if (
    draft.value.mode === "内嵌" &&
    draft.value.url &&
    (host || !["Markdown", "文字水印"].includes(name))
  )
    run();
}
const options = computed(() => {
  const { mode, url, title, imgs, ...other } = draft.value;
  const list = imgs
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  return {
    ...(title ? { title } : {}),
    ...(mode === "仅下载"
      ? { downloadOnly: true }
      : {
          kkHost: other.kkHost,
          height: other.height,
          ...(mode === "内嵌"
            ? {}
            : { width: other.width, downloadHas: other.downloadHas }),
          ...(other.kkHost
            ? { watermarkTxt: other.watermarkTxt, imgs: list }
            : {}),
        }),
  };
});
function closed() {
  current.value = null;
  event.value = "弹窗已关闭";
}
function finish() {
  event.value = "已触发下载";
}
function failed(e) {
  event.value = "下载失败，请检查地址和跨域权限 · " + e.message;
}
function run() {
  const { url, mode } = draft.value;
  error.value = event.value = "";
  if (!url.trim()) return (error.value = "请输入文件地址");
  if (options.value.imgs?.length && !options.value.imgs.includes(url))
    return (error.value = "请把当前文件地址加入图片集");
  current.value = null;
  if (mode === "内嵌" || mode === "组件弹窗")
    current.value = { url, dialog: mode === "组件弹窗", ...options.value };
  else
    openFilePreview(url, {
      ...options.value,
      onClose: closed,
      onFinish: finish,
      onError: failed,
    });
}
const code = computed(() => {
  const { mode, url } = draft.value;
  const json = (v) => JSON.stringify(v, null, 2);
  if (mode === "内嵌" || mode === "组件弹窗")
    return (
      '<script setup>\nimport FileView from "@dh-zhouzheng/file-view"\nconst props = ' +
      json({ url, dialog: mode === "组件弹窗", ...options.value }) +
      '\n<\/script>\n<template>\n  <FileView v-bind="props" @closed="console.log(\'关闭\')" @finish="console.log(\'下载\')" @error="console.error" />\n</template>'
    );
  return (
    'import { openFilePreview } from "@dh-zhouzheng/file-view"\nconst preview = openFilePreview(' +
    json(url) +
    ", {\n  ..." +
    json(options.value) +
    ",\n" +
    (mode === "仅下载" ? "" : '  onClose: () => console.log("关闭"),\n') +
    '  onFinish: () => console.log("下载"),\n  onError: console.error\n})\n' +
    (mode === "仅下载" ? "// await preview.finished" : "// preview.close()")
  );
});
choose(active.value);
</script>
<template>
  <div class="lab">
    <div class="presets">
      <button
        v-for="(_, name) in cases"
        :key="name"
        :class="{ active: active === name }"
        @click="choose(name)"
      >
        {{ name }}
      </button>
    </div>
    <form @submit.prevent="run">
      <p
        v-if="
          !draft.kkHost && ['Markdown', '文字水印', '图片集'].includes(active)
        "
      >
        请先填写 kkHost 和该服务可访问的文件地址，再应用参数。
      </p>
      <p v-if="active === '图片集' && draft.kkHost && draft.mode !== '仅下载'">
        请在图片集里每行填一个服务信任的图片地址（例如你的 MinIO
        图片），将首张图片地址也填入文件地址，再应用参数。
      </p>
      <div class="actions">
        <select
          aria-label="调用方式"
          v-model="draft.mode"
          @change="
            current = null;
            event = error = '';
          "
        >
          <option
            v-for="m in ['内嵌', '组件弹窗', '命令弹窗', '仅下载']"
            :key="m"
          >
            {{ m }}
          </option>
        </select>
        <button type="button" @click="choose(active || 'Markdown')">
          重置
        </button>
        <button class="primary">
          {{
            draft.mode === "仅下载"
              ? "下载文件"
              : draft.mode === "内嵌"
                ? "应用参数"
                : "打开弹窗"
          }}
        </button>
      </div>
      <details open>
        <summary>参数设置</summary>
        <div class="fields">
          <div class="wide">
            文件地址 · url<input
              aria-label="url"
              v-model.trim="draft.url"
              required
            />
          </div>
          <div>
            标题 / 文件名 · title<input
              aria-label="title"
              v-model="draft.title"
              placeholder="默认取文件名"
            />
          </div>
          <template v-if="draft.mode !== '仅下载'">
            <div>
              预览服务 · kkHost<input
                aria-label="kkHost"
                v-model.trim="draft.kkHost"
                placeholder="留空使用浏览器预览"
              />
            </div>
            <div>
              高度 · height<input aria-label="height" v-model="draft.height" />
            </div>
            <template v-if="draft.mode !== '内嵌'">
              <div>
                宽度 · width<input aria-label="width" v-model="draft.width" />
              </div>
              <div>
                <input
                  type="checkbox"
                  aria-label="downloadHas"
                  v-model="draft.downloadHas"
                />
                显示下载按钮 · downloadHas
              </div>
            </template>
            <template v-if="draft.kkHost">
              <div>
                水印 · watermarkTxt<input
                  aria-label="watermarkTxt"
                  v-model="draft.watermarkTxt"
                  placeholder="留空关闭"
                />
              </div>
              <div class="wide">
                图片集 · imgs<textarea
                  aria-label="imgs"
                  v-model="draft.imgs"
                  rows="2"
                  placeholder="每行一个公开图片地址，需包含当前文件地址"
                />
              </div> </template
          ></template>
        </div>
        <p v-if="draft.mode !== '仅下载' && draft.kkHost">
          文件地址会发送给
          kkFileView，请仅填写服务可访问的可信地址。图片集和水印效果取决于服务支持。
        </p>
        <p v-else-if="draft.mode === '仅下载'">
          downloadOnly = true，直接下载文件。跨域下载需文件服务器允许 CORS。
        </p>
      </details>
      <details>
        <summary>查看调用代码</summary>
        <pre>{{ code }}</pre>
      </details>
    </form>
    <p role="status" v-if="event || error">{{ error || event }}</p>
    <FileView
      v-if="current"
      :key="JSON.stringify(current)"
      v-bind="current"
      @closed="closed"
      @finish="finish"
      @error="failed"
    />
  </div>
</template>
<style scoped>
.lab {
  background: white;
  border: 1px solid #dee3ee;
  border-radius: 14px;
  padding: 16px;
  overflow: hidden;
}
.presets,
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}
.presets button {
  font-size: 13px;
  padding: 8px 10px;
}
.presets .active {
  box-shadow: inset 0 0 0 1px #817aea;
}
.actions select {
  margin-right: auto;
}
details {
  border-top: 1px solid #e5e9f2;
}
summary {
  cursor: pointer;
  padding: 12px 0;
  font-weight: 600;
}
.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  color: #465573;
  font-size: 13px;
}
.wide {
  grid-column: 1/-1;
}
input:not([type="checkbox"]),
textarea {
  display: block;
  width: 100%;
  margin-top: 5px;
  background: #f5f7fb;
  border: 1px solid #dee4ee;
  border-radius: 6px;
  padding: 8px;
  font:
    13px Consolas,
    monospace;
  color: #263451;
}
textarea {
  resize: vertical;
}
p {
  font-size: 13px;
  line-height: 1.6;
  color: #54627a;
}
pre {
  background: #17213b;
  color: #dae6ff;
  padding: 16px;
  overflow: auto;
  line-height: 1.65;
  border-radius: 8px;
}
@media (max-width: 650px) {
  .fields {
    grid-template-columns: 1fr;
  }
  .lab {
    padding: 10px;
  }
}
</style>
