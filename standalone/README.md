# IMAI 独立工作台
正式站：https://aigzt.youxuansi.online
Cloudflare Worker：aigzt-standalone；独立 D1 与 R2，禁止复用 IM、YOUXI 或餐饮数据库。
## 当前架构
- Worker 内嵌 index.html、style.css、client.js，静态资源与 API 同源；使用原有 DB、MEDIA、RATE 及加密密钥绑定。
- 聊天分自动（共享免费线路）、自由（个人免费线路）、个人（本人授权模型）。免费供应商可用性和额度由实际服务决定，不承诺永久无限。
- 普通文生图、识图、语音听写、朗读、连续语音对话保留；原工作执行模式、原生视频、GIF、贴纸、图生图生成已移除。
- 作图支持提示词识别和独立任务；图片字节保存在设备 IndexedDB。服务器仅保留任务状态和可再次读取的上游交付地址，地址过期不能保证恢复；不新增生成图片 R2 长期存储。
- 模型、免费工具各40个收藏，按账户隔离，服务器同步及本机缓存；近期使用独立。
- 新版提交以稳定请求 ID 预留去重记录，已完成请求复用结果；不确定请求不重复执行。历史会话切换按请求版本和账户校验。
## 部署与验收
只更新 standalone 四个运行文件的内嵌构建；保留现有 Worker 绑定和独立数据库。新增表见 migrations/20261128-workbench-stability.sql，Worker 有幂等初始化保护。禁止提交密钥。正式手机端真实登录、生成、录音和网络切换必须单独验证；源码测试不等于端到端通过。

## 发布观察
- `GET /health` 只验证 Worker 存活，不访问 D1、R2 或上游。旧 `database` / `storage` 布尔值只表示是否绑定，判断就绪请读 `GET /health/readiness`。
- 就绪检查只做 D1 `SELECT 1` 与 R2 对公开资源的 `HEAD`，不读取对象正文、不写入、不调用模型；并发合并，结果按边缘节点缓存 5 分钟。成功是读可达，不证明业务数据正确或具备写权限；失败用 503 并按依赖报告。不要高频轮询。
- 访客统计继续使用本站既有 D1 口径及 DNT/GPC 规则。Cloudflare 自动 RUM 注入仅对 `aigzt.youxuansi.online` 禁用，原有记录、其他域名和 CSP 均不改变。

## 安全与缓存
- 自动聊天只使用已配置合法密钥的 Groq / OpenRouter，不向未授权公共聊天中转发送消息。未配置时不能承诺自动聊天可用。
- 个人 API Key 按账户 AES-GCM 加密存储，Worker 持有服务端主密钥，调用时可以解密；不是仅用户可解密。不得将密钥写入代码或日志。
- 图片下载限制固定来源主机，不跟随重定向；图片提交复用 RATE 绑定，未新增每日收费或每日次数限制。
- HTML 保持 no-store；JS/CSS 使用版本化 URL 缓存。每次静态内容变化必须同步更新 ASSET_VERSION 与 HTML 引用。
- 本地构建：`node standalone/build.mjs`。部署仍使用现有独立 Worker 和原绑定。

## 5.133 统一聊天连接器
原聊天输入框增加仓库与连接器入口。GitHub 仓库代码按真实提交和选定行段读取；Manus 使用个人 Key、真实已授权 connector.list，任务状态保存在原聊天中。普通模型不执行数据库、部署或仓库写入；Manus 具体能力受官方连接器授权与任务结果约束。独立 /work 页面继续下线。未确认的任务禁止自动重试。


## 个人模式自定义文字模型
在模型大厅的个人模式列表底部点击「＋ 添加模型」。支持已登记官方 HTTPS 端点的 OpenAI Chat Completions 兼容协议，以及 Anthropic Messages（Anthropic、You.com）。You.com 选 OpenAI 兼容，API 地址填 `https://api.you.com/v1`；模型以账号实际目录为准。未登记域名、私网地址、不受信任跳转不可用。测试会发实际请求并可能消耗用户上游额度；测试及后续请求记入个人用量，未返回的 Token 或费用显示为未知。密钥沿用 Worker 的 AES-GCM 保管绑定，列表和响应不返回密钥。新模型不进入自由或自动模式，不接收图片或原生 PDF。

### 本机隔离构建与回归

在支持非特权用户命名空间的 Linux、Node.js 24 环境，用 `bash standalone/scripts/verify-isolated-linux.sh targeted` 检查原生整图输入、会话回执、断点与后台权限；改用 `full` 可运行完整测试套件。脚本使用只读源码、独立网络命名空间、临时工作目录和清空后的环境变量，不会提交、部署或发送模型请求。失败时退出，不降级为非隔离执行。它是本机构建检查，不是正式站的多用户任务执行服务。
