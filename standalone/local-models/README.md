# AIGZT 浏览器本地模型验收

检查日期：2026-12-09（北京时间）。基线：5.256 / 2c8ee6c。基线中这里仅有本地验收代码；正式接入范围见末尾。现有自动、自由、个人及工作模式不受影响。

## 本机复验
从仓库根目录先选择要准备的模型（Node.js 20+、curl），例如：

```sh
node standalone/local-models/provision.mjs whisper bge swin2sr
node standalone/local-models/serve.mjs
node --test standalone/tests/local-model-*.test.mjs
```

打开终端显示的本机地址；不需要账户、API 密钥或云端推理。准备命令只下载明确选择的模型，按提交版本、文件大小及 SHA-256 或 Git blob 哈希校验；模型权重和第三方运行库不放进 Git 或 Worker 构建。需要单独评估内存时才准备 `florence` 或 `kokoro`，不建议在手机直接加载这两款。准备阶段下载静态公开文件，验收页面只连本机回环地址，不上传输入或访问正式站。公开模型及运行库使用各自原许可，不声称替换上游许可。

页面首次打开不启动 Worker、不读模型；点击运行后，单模型使用独立线程和固定输入协议；模型缓存使用浏览器 Cache Storage。切换模型、停止、超时及离开页面清理线程；空闲 30 秒自动释放。支持有适配器时试 WebGPU，加载失败时至多尝试一次已声明的 WASM；推理失败不重试其他线路。现阶段仅真实验证了 WASM，未在实体 GPU 验收。重新启动浏览器/独立 PWA 的完全离线运行未验收；不能把缓存权重等同于运行库离线可用。

## 已获取证据

下载大小为十进制，统一 runtime 另需约 22.53 MB；Kokoro 使用独立必要兼容组件，大小另计。测试为真实 Linux 桌面 Chromium 143，WASM 单线程，小样本；除场景说明外不是 iPhone、Android、PWA 或正式账号验收。耗时不是 SLA，冷/缓存值不可外推到正式手机弱网。

|项目|原许可、尺寸|本地实际结果|限制/启用状态|
|---|---|---|---|
|语音识别 [Whisper Tiny](https://huggingface.co/openai/whisper-tiny)|官方 [Whisper 仓库](https://github.com/openai/whisper/blob/main/LICENSE) 为 MIT；[HF 原始模型卡](https://huggingface.co/openai/whisper-tiny) 标 Apache-2.0，固定 ONNX 转换卡未单列许可；q8 模型+配置 43.61 MB|11 秒英文样本完整识别，首次约 5.2 秒；新 Worker 复用缓存、阻断模型请求后，中文 5.6 秒样本约 4.3 秒。|中文公开样本 25 字有 6 字编辑差异（约 24% CER；小样本），另一中文合成样本 12 字错 1 字。3.8.1 必须明确语言，不默认自动检测。未实测真机麦克风、准确率门槛未过，不启用。内存未测。|
|中文 TTS [Kokoro v1.1 zh](https://huggingface.co/onnx-community/Kokoro-82M-v1.1-zh-ONNX)|Apache-2.0；q8 权重 127.36 MB；fp32 权重 339.37 MB，含静态依赖约 366 MB|q8 两条音频包含 NaN，失败。fp32 两段各约 4 秒，首轮生成约 15.25 秒、第二轮约 8.97 秒，波形有限且非静音，Web Audio 到达结束事件。|浏览器进程树总 RSS 峰值约 1.66 GiB（可能重复计入共享页），缓存权重观测到、WASM 缓存报错。没有听验或实际手机播放，保持关闭。|
|描述图片和英文 OCR [Florence-2-base-ft](https://huggingface.co/microsoft/Florence-2-base-ft)|MIT，固定精度组合 ONNX 215.08 MB，含配置 217.58 MB|首次加载约 55 秒；英文 OCR 读出 HELLO 2026，但把方块描述成圆形。断外网新 Worker 缓存初始化 2.49 秒；描述和 OCR 各约 21–24 秒。|不是通用多图问答，中文 OCR 未验证，内存未测。准确性、速度均未通过普适启用门禁。|
|图片放大 [Swin2SR](https://huggingface.co/caidas/swin2SR-lightweight-x2-64)|Apache-2.0，q8 权重 7.08 MB|16×16 彩色图实际生成非空 32×32；统一入口冷 7.87 秒、热 0.10 秒、阻断模型文件请求后新 Worker 可从缓存完成。|桌面独立试验渲染进程 PSS 增约 315 MiB（非峰值、非模型独占、非真机）。只验证小图 2× 放大，不是生图。|
|中文文档检索 [BGE-small-zh-v1.5](https://huggingface.co/BAAI/bge-small-zh-v1.5)|MIT，q8 模型+配置 24.45 MB|中文相关段落排名高于无关段落（0.699 与 0.196）；小样本热推理 67–73 ms；终止 Worker 后一次 PSS 回落约 228 MiB。|渲染进程样本 PSS 增约 289 MiB；只做已提取短段落检索，不等同 PDF/Word 全文分析、摘要或 OCR。|

统一验收页另实跑了英文/中文文件转录、中文段落排序、Kokoro fp32 WAV 播放至结束及 Swin2SR 2×输出。没有站外请求；英文切到中文重建 Worker 但保留权重缓存，中文识别质量仍受限。公开语音样本来自 [Whisper.cpp](https://github.com/ggml-org/whisper.cpp/blob/master/samples/jfk.wav) 及 Sherpa-ONNX 示例，未上传用户音频。

## 其余能力筛选

[Transformers.js 官方流水线](https://huggingface.co/docs/transformers.js/en/pipelines)还覆盖文本生成、分类、问答、摘要、翻译、嵌入、图像检测、分割、深度、增强、物体及音频分类、读图和文档问答等。框架支持的任务不等于某款模型已对当前浏览器、中文输入或真实数据验收。

- 中文聊天和编程：[Qwen2.5 0.5B](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct) 和 [Qwen2.5-Coder 0.5B](https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct) 均 Apache-2.0。对应 ONNX q8 源文件约 512 MB、639 MB；转换版 q4 更大，不能凭量化名称推断小。没有跑测速或内存，暂不作为手机默认；LFM 自定义许可及英语为主的 SmolLM2 不当作通用中文开源替代。
- 中英翻译：[OPUS-MT 英→中](https://huggingface.co/Helsinki-NLP/opus-mt-en-zh) Apache-2.0，[中→英](https://huggingface.co/Helsinki-NLP/opus-mt-zh-en) CC BY 4.0（需署名）。各方向 q8 权重约 113.11 MB，另需约 6.38 MB 的 tokenizer；中文双向实测、速度和内存待验。
- 中文 OCR：[PaddleOCR.js 浏览器 SDK](https://www.paddleocr.ai/latest/en/version3.x/inference_deployment/cross_platform/browser.html) PP-OCRv5 mobile，Apache-2.0，支持 Web Worker。未实测端到端、字数、模型/运行时体积或内存，不启用。优先于把 Florence 当中文 OCR。
- 文档分析先用现有文档解析；OCR 与段落检索可作为本地适配器。分类、分割、深度、音频分类只登记为框架能力，尚无达到本项目设备门禁的模型，不加占位入口。

## 正式门禁

现有 5.256 正式站桌面访客实测可打开「语音对话」，提示「请先登录」。Cloud Chromium 没有可用系统发音音色；未动线上语音线路、未调用正式模型或扣除额度。现有播报/语音对话是否在真实账号和真机恢复仍待验。

正式接入仍需逐模型从现有入口验证桌面、手机浏览器和已安装 PWA：首次下载只在明确操作后开始、取消/重开、弱网和缓存回放、麦克风及扬声器出声、内存压力、真实输入质量、切换或退出后释放。若设备不支持或未通过，保持现有入口并不启用该本地选项。不得把失败时用户的语音/图片自动上传到其他线路。

Kokoro 所用 ONNX Runtime 需要在验收 Worker 内导入其生成的 blob 编译模块；这个权限只放在回环测试 Worker 的响应，网页脚本和现有生产 CSP 都没有修改。不得为了部署而放宽整站 CSP，或将大权重写入 D1/R2。许多权重文件超出 [Workers 单静态文件限制](https://developers.cloudflare.com/workers/static-assets/limits/)；后续应独立评估已授权、固定版本的静态文件交付，同源隔离并核实来源及缓存，不增加付费服务。不要将验收工具本身部署到正式站。

## 5.257 正式工具范围

现有「免费工具」新增「本机图片放大」与「本机中文段落检索」。同一套 Runner/Worker 按点击启动，图像与段落只跨本机线程，不发到 AIGZT 或模型供应商。首次仅下载固定版本公开权重及运行库；后二者由浏览器校验并缓存。不需要登录、密钥、付费 API、数据库或新的存储资源。正式 Worker 的资源清单只有 Swin2SR 与 BGE；Kokoro、Whisper、Florence 仍限本地验收。当前正式工具只允许受支持的桌面 Chrome / Edge 环境，支持情况不代表已完成 Windows Edge 真机验证。手机及 PWA 真机待验。

继续排查的公开小样本（均为隔离桌面 Chromium，无云端推理）：

- 中文识别：Sherpa-ONNX Zipformer zh-14M INT8（Apache-2.0）在两个公开实录样本合计有 3/38 个字符编辑差异，计算约半秒，权重与试验运行库约 37 MB。较 Whisper Tiny 更适合继续验证普通话；仍需使用可复现、可分发的浏览器运行库，并通过登录后麦克风及双向对话。
- 中文播报：Sherpa-ONNX AISHELL3 VITS（Apache-2.0）在桌面产出了有限值且非静音的音频，并走完 Web Audio 播放。约 47 MB 资源，同 Worker 后续约 0.73 秒；首次约 2.31 秒是本机静态材料测量。与识别合测时一句 12 字合成音出现 6 字差异，不能定位是播报还是识别单独所致；没有真机与听验，不替换正式播报。
- 中文 OCR：PaddleOCR.js PP-OCRv6 tiny 识别字典缺少「邊」，改用 small 识别模型和 tiny 检测器后，简体、繁体、英文及金额的 6 行样本均正确。桌面单图约 0.83 秒，新 Worker 在断网时仍可用缓存启动；原始资源约 59.5 MB。OCR 不等同通用看图问答；生产端资源与手机待验。
- 翻译：OPUS-MT 英→中 q8 三个短句测试可用，热推理约 0.14 秒，模型与配置约 119.5 MB。渲染进程 PSS 样本增加约 834 MiB，暂不放进手机路线。
- 聊天/代码：WebLLM 的 Qwen2.5 0.5B Instruct/Coder 权重各约 278 MB；环境没有可用 WebGPU 适配器，未完成真实生成，不启用。


## 5.258：普通话转写和中文图片取字

正式页面复用 5.257 的 Runner、缓存和后台任务管理，保留原来的图片放大、段落检索和云端线路。新增两个「免费工具」入口：本机普通话转文字（单段 0.1–30 秒音频）与本机中文图片取字（简体、繁体、英文、数字）。在原语音对话的「识别」里选「普通话（本机）」，也可走原麦克风输入框。该选项没有录音上行；如果继续用语音对话，识别后的文字仍和键盘输入一样交给当前模式的聊天模型。播报设置没有替换。ASR 生成来源及许可见 [ASR-NOTICES.txt](ASR-NOTICES.txt)。

- Chrome 143：同一份普通话录音正确识别正文，多一个语气词「呢」；原输入框用 MediaRecorder 回放已知录音样本，文字真实进入输入框，未访问语音转写 API。这里是浏览器录音流程测试，不是实体麦克风或真实账号的双向通话验收。
- 中文取字样本读出简体、繁体「收貨地址：金邊市」、订单号和 128.50 金额，首次按需准备，关掉外部模型请求重开页面仍能识别。未把 OCR 标成通用识图。
- 图片放大与中文段落检索实跑过回归。共享引擎与最大权重在明确点击后并行准备；权重与运行库继续使用固定指纹以及已缓存的内容。首页不请求模型。没有实测可以泛化到所有网络的首下载时间。
- OCR 上游包的 OpenCV 部件必须使用 JavaScript 动态函数。只有 OCR 专用后台线程的响应开启相应脚本权限、并只允许固定资源来源；首页、常规后台线程、其他工具页面及站点 CSP 不放宽。
- 仍未获得 iPhone／Android 真机和已安装 PWA 结果，不把触屏窗口模拟当成通过。新版能力探测不依赖 Chrome 品牌；没有通过验证的平台不能标记为已验收。
- 播报继续筛选：Pizza 中文浏览器版本播放快，但其实际前端把「银行」「行长」「汇率」的多音字读错，金额小数也有问题，权重来源需另核，不启用。轻量通用识图复测 SmolVLM 明确要求中文仍输出英文；不以 OCR 或固定类别物体检测冒充通用识图。


## 本地模式（浏览器/PWA）
第四个模式复用主聊天输入框、模型大厅及本机记录。ONNX 和 GGUF 权重分别下载、校验、取消、删除；GGUF 使用 Wllama 4.1.0 的 OPFS 缓存及 Safari 兼容 WASM，不调用云端推理。Kokoro 使用独立校验缓存，语音按本机 WAV 附件保存。仅经桌面推理验证的条目加入初始目录；iOS Safari/PWA、Android 实机仍须验收。

测试证据（Linux Chromium 143，非手机真机）：
- Josiefied Qwen3 1.7B Q4_0：1,054,423,072 bytes SHA256 校验、OPFS、本地两轮中文问答正确、模型缓存删除；禁用 JSPI 且无跨域隔离时兼容 WASM 仍正确。
- Josiefied Qwen3 4B Q4_K_M：2,497,280,640 bytes，实际生成保序去重 Python 函数，执行得到 [3,1,2]；下一轮英文翻译“该设备完全离线运行。”。纯 CPU 速度较慢，不能作为手机 SLA。
- Qwen3-VL 2B：主权重与视觉投影合计 1,552,463,168 bytes，实际识图返回“蓝色”。
- Kokoro 中文配音：原聊天输入框实际生成 3.575 秒 WAV；断网刷新恢复记录，复用缓存再次生成 3.9 秒 WAV，未产生外部请求。
- Dolphin Llama 3.2 1B Q4_K_M：955,452,704 bytes，实际本机翻译“早上好”。使用条件见 LLAMA-3.2-LICENSE.txt 与 LOCAL-MODEL-NOTICES.txt。
- 桌面、390px iPhone 布局模拟、412px Android 布局模拟四模式菜单可切换。布局模拟不是手机真机或 Safari 引擎测试。
- 不能在当前设备运行的大模型不得自动改用云端；实际兼容由本机加载、存储容量和内存决定。
- Dolphin Llama 3.2 3B Q4_K_M（2,241,014,240 bytes）通过 SHA256 和真实浏览器本机翻译，返回“早上好”。SmolVLM 256M 经原聊天界面实际识图返回 Blue，无外部请求。
