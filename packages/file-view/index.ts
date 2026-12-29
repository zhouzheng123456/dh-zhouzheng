import {
  defineComponent,
  h,
  ref,
  computed,
  createApp,
  onMounted,
  type PropType,
} from "vue";
import { downloadFile, fileName } from "@dh-zhouzheng/utils";
function encode(value: string) {
  return btoa(
    Array.from(new TextEncoder().encode(value), (v) =>
      String.fromCharCode(v),
    ).join(""),
  );
}
function valid(url: string) {
  try {
    return (
      !!url.trim() &&
      ["https:", "http:", "blob:"].includes(
        new URL(url, "https://localhost").protocol,
      )
    );
  } catch {
    return false;
  }
}
export const FileView = defineComponent({
  name: "FileView",
  props: {
    url: { type: String, required: true },
    dialog: { type: Boolean, default: true },
    downloadHas: { type: Boolean, default: true },
    title: String,
    width: { type: String, default: "70%" },
    height: { type: String, default: "80vh" },
    kkHost: { type: String, default: "" },
    watermarkTxt: String,
    imgs: Array as PropType<string[]>,
  },
  emits: ["closed", "error", "finish"],
  setup(p, { emit, expose }) {
    const modal = ref<HTMLDialogElement>();
    const full = ref(false),
      visible = ref(true),
      loaded = ref(""),
      failed = ref(false);
    const src = computed(() => {
      if (!valid(p.url)) return "";
      const host = p.kkHost.trim().replace(/\/+$/, "");
      if (!host) return p.url;
      if (!valid(host) || p.imgs?.some((u) => !valid(u))) return "";
      const gallery = p.imgs?.length;
      const params = new URLSearchParams({
        forceUpdatedCache: "true",
        compress: "true",
      });
      if (gallery) {
        params.set("urls", encode(p.imgs!.join("|")));
        params.set("currentUrl", encode(p.url));
      } else params.set("url", encode(p.url));
      if (p.watermarkTxt) params.set("watermarkTxt", p.watermarkTxt);
      return (
        host +
        "/" +
        (gallery ? "picturesPreview" : "onlinePreview") +
        "?" +
        params
      );
    });
    function close() {
      if (!visible.value) return;
      visible.value = false;
      modal.value?.close();
      emit("closed");
    }
    expose({ close });
    onMounted(() => modal.value?.showModal());
    async function save() {
      failed.value = false;
      try {
        await downloadFile(p.url, p.title);
        emit("finish");
      } catch (e) {
        failed.value = true;
        emit("error", e);
      }
    }
    return () => {
      if (!visible.value) return null;
      const url = src.value,
        title = p.title || fileName(p.url);
      const body = h(
        "div",
        {
          style: {
            position: "relative",
            height: p.dialog && full.value ? "calc(100dvh - 52px)" : p.height,
          },
        },
        url
          ? [
              loaded.value !== url
                ? h(
                    "span",
                    {
                      role: "status",
                      style:
                        "position:absolute;inset:45% 0 auto;text-align:center;pointer-events:none",
                    },
                    "加载中…",
                  )
                : null,
              h("iframe", {
                key: url,
                title,
                src: url,
                style: "border:0;width:100%;height:100%;display:block",
                onLoad: () => (loaded.value = url),
              }),
            ]
          : "文件地址无效",
      );
      if (!p.dialog) return body;
      const button = (label: string, action: () => void) =>
        h(
          "button",
          {
            type: "button",
            onClick: action,
            style:
              "cursor:pointer;padding:6px 10px;border:0;border-radius:5px;color:#254164;background:#edf3fa",
          },
          label,
        );
      return h(
        "dialog",
        {
          ref: modal,
          onCancel: (e: Event) => {
            e.preventDefault();
            close();
          },
          style: {
            padding: 0,
            border: 0,
            borderRadius: full.value ? "0" : "10px",
            maxWidth: "100vw",
            maxHeight: "100dvh",
            width: full.value ? "100vw" : p.width,
            boxShadow: "0 12px 48px #11223340",
          },
        },
        [
          h(
            "header",
            {
              style:
                "display:flex;align-items:center;gap:8px;height:52px;padding:0 14px",
            },
            [
              h(
                "strong",
                {
                  title,
                  style:
                    "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap",
                },
                title,
              ),
              failed.value ? h("span", { role: "alert" }, "下载失败") : null,
              p.downloadHas && url ? button("下载", save) : null,
              button(
                full.value ? "还原" : "全屏",
                () => (full.value = !full.value),
              ),
              button("关闭", close),
            ],
          ),
          body,
        ],
      );
    };
  },
});
export { FileView as DhFileView };
export default FileView;
export { FileView as FilePreview };
export type PreviewOptions = Pick<
  InstanceType<typeof FileView>["$props"],
  | "title"
  | "height"
  | "width"
  | "kkHost"
  | "imgs"
  | "watermarkTxt"
  | "downloadHas"
> & {
  downloadOnly?: boolean;
  onClose?: () => void;
  onFinish?: () => void;
  onError?: (error: unknown) => void;
};
let active: (() => void) | undefined;
export function closeFilePreview() {
  active?.();
}
export function openFilePreview(url: string, options: PreviewOptions = {}) {
  const { downloadOnly, onClose, onFinish, onError, ...props } = options;
  if (downloadOnly) {
    const finished = downloadFile(url, props.title).then(() => onFinish?.());
    finished.catch(onError ?? console.error);
    return { close: () => {}, finished };
  }
  closeFilePreview();
  const container = document.createElement("div");
  const app = createApp(FileView, {
    ...props,
    url,
    onClosed: close,
    onFinish,
    onError,
  });
  function close() {
    if (active !== close) return;
    active = undefined;
    app.unmount();
    container.remove();
    onClose?.();
  }
  active = close;
  document.body.append(container);
  try {
    app.mount(container);
  } catch (error) {
    close();
    throw error;
  }
  return { close };
}
export { openFilePreview as DhOpenFilePreview };
