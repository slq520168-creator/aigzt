# Work provider evidence, 2026-12-03

Only capability proof, account authorization, and measured quotas can make a provider eligible for a task. The presence of a website, an MCP tool description, a marketing announcement, or a free plan is not execution proof. User-directed manual actions only; no browser scraping, credential forwarding or automatic credit claims.

| Provider | Official evidence | Status in AIGZT |
| --- | --- | --- |
| Manus | [Tasks](https://open.manus.im/docs/v2/introduction), [authorization](https://open.manus.im/docs/v2/authentication), [per-task credits](https://open.manus.im/docs/v2/task.detail) | Existing integration; only a user-authorized account can create a task. Per-task usage is not API credit balance. |
| WorkBuddy | [Tencent enterprise agent API](https://cloud.tencent.com/document/api/1831/138581), [guide](https://cloud.tencent.com/document/product/1831/140759) | Enterprise integration contract exists; not connected and no verified no-cost budget. Never expose the local CodeBuddy permission-bypassing gateway. |
| You.com | [Research](https://you.com/docs/api-reference/research/v1-research), [public MCP](https://you.com/docs/quickstart), [actual balance](https://you.com/docs/api-reference/billing/get-account-balance) | Research and web retrieval only. Optional on-demand billing GET with the user's key, not a repo or terminal executor. |
| GPT Dots | [Getting Started](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) | No public task submission contract confirmed. Native app capabilities do not create a third-party API. |
| Qwen Go | [Official local product](https://b.qianwen.com/apps/qkhomepage_twofoufeb/routes/l5Utxkrh6) | No public hosted task submission contract confirmed. |
| Qwen Work | [Enterprise developer overview](https://help.aliyun.com/zh/qwenwork/developer-overview) | Tenant admin scopes are not a demonstrated task submission contract. Separate Alibaba Model Studio Agents have [billing](https://help.aliyun.com/zh/model-studio/managed-agents-billing), not a free substitute. |
| Dola | [Official product](https://www.dola.com/download/) | No public task submission contract confirmed. |

## Quota boundaries

- Keep AIGZT measured usage snapshots, provider account API balance, documented free plan caps, and website/client credits separate.
- Manus has a [daily login/refresh policy](https://help.manus.im/en/articles/11711121-will-my-daily-refresh-credits-accumulate-or-reset). WorkBuddy publishes [points rules](https://www.codebuddy.cn/docs/workbuddy/Credits). No official programmatic claim or account balance route was confirmed for these points. AIGZT does not automate claims.
- A You.com account balance may include paid credits or be shared by an organization. The API does not supply an allowance reset time. No missing value is converted to zero.
- Use the existing scoped quota and receipt stores, existing AIGZT chat entry, and existing pinned GGUF evidence. Do not treat the local model runtime as hosted. The [official MCP SDK](https://ts.sdk.modelcontextprotocol.io/v2/clients/connect) describes discovery and invocation separately. The current release does not schedule tools or treat a successful MCP handshake as execution evidence. Manually confirmed calls are limited to You.com public search and DeepWiki public documentation structure. No protected or arbitrary tool is executable. [Linear’s official MCP](https://linear.app/docs/mcp) is eligible for read-only OAuth with the published AIGZT client metadata document; an authorized workspace user must complete consent before a connection is verified.


## 2026-12-03 production You.com finding

An authenticated 0%-traffic candidate on the real production hostname reproduced the failure:
MCP handshake and catalog completed; `tools/call` returned upstream HTTP **402**.
The previous Worker translated this into a generic 502. The Worker now returns a specific payment-required outcome,
never retries through a paid route, and does not promise a quota reset time that the provider did not report.
The free profile is documented for evaluation, not a guaranteed production entitlement:
[You.com authentication](https://you.com/docs/using-the-api/authentication).

## 5.203 scheduling and quota boundaries

- [DeepSeek account balance](https://api-docs.deepseek.com/zh-cn/api/get-user-balance/) reports API grants and topped-up funds separately; it does not promise a restore time. [Pricing](https://api-docs.deepseek.com/quick_start/pricing/) says grants are consumed first, not that a call can be forced to consume grants only. A snapshot is evidence, not a spending cap or authorization to send another request.
- [Manus user identity](https://open.manus.im/docs/v2/user.me) and [task credit usage](https://open.manus.im/docs/v2/task.detail) do not establish unspent free API credits. Web credits and API availability are not interchangeable. Keep its existing user-directed workflow; do not enroll it in automatic handoff.
- [Google's Jules announcement](https://jules.google/docs/changelog/2026-10-29) states that Jules becomes read-only after 2026-11-11 and winds down on 2026-12-31. Do not add it as a scheduling candidate.
- Qwen Go remains manual. The existing self-host adapter does not demonstrate a production binding or guaranteed no-cost capacity. No automatic claims, provider switch, or transfer of private checkpoints is enabled by these findings.
- A public, tokenless GitHub read-only checkpoint may resume under another verified model of the **same DeepSeek authorization**. The original user, chat, message, exact repository authorization revision and pinned HEAD must match. No other provider, connector data, private repository, attached repo token, or write/deploy step participates.
