## 2026-12-24 Portal NAS 管理独立化交付

- [x] 新增 Portal NAS API types：`src/api/portal/nas/types.ts`，包含 MAC-Trigger Profile binding DTO。
- [x] 新增 Portal NAS API helper：列表、系统公网基址、Index 增删改、目标 IP、协议版本、MAC-Trigger Profile 绑定、Secret 生成/轮换。
- [x] 新增独立 `/portal/nas` 页面与 Portal 管理动态路由；展示统一 NAS 设备、Portal IP、Secret 配置状态、协议版本、Index 和完整 URL。
- [x] Index 名称不由前端填写；新增只提交认证模式和超时；删除前明确告知编号可回收及旧 URL 可能指向其他 NAS。
- [x] AAA NAS 页面移除 Portal wire version、Portal Secret、MAC-Trigger Profile 控件；地址列表与编辑表单过滤 `portal-*` endpoint。
- [ ] 静态核对页面字段与后端 DTO、权限菜单、异常响应和重复提交行为；确认所有 NAS 地址编辑流程不会覆盖 Portal 地址。
- [ ] 不运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。

---

# 任务清单：Portal Web 与 Portal 管理前端

> 对应 `specs/001-portal-web-frontend/spec.md` 和 `plan.md`。所有前端任务必须以后端真实 API 完成为前置条件。

## P1-A：API 契约确认

- [x] A00 按后端最新 Controller/DTO 同步 Nginx 页面 GET、同资源 URL Login POST、Bootstrap、可信 ingress 和 WebCrypto envelope 契约。
- [ ] A01 获取后端 Portal Visit/Ticket API 的真实 Controller、DTO、权限/匿名访问边界和错误码。
- [ ] A02 获取后端 Portal Web 登录/结果/退出 API 的真实状态机和幂等契约。
- [ ] A03 获取后端 Vendor/Portal Message/Attribute Profile API、DTO、权限和版本发布规则。
- [ ] A04 获取后端 Portal Session/Link 查询 API、租户隔离和分页契约。
- [ ] A05 确认 API 不返回任何 Secret 明文，不把 Portal Outcome 映射为 RADIUS Session/Accounting 事实。
- [ ] A06 清理已退出活动 Portal Login 链路的 Login Review 列表/详情/证据 API 契约；后端历史数据保留策略确认后同步移除对应前端契约。

## P1-B：终端 Portal Web

- [x] B01 建立独立 Portal 路由组和轻量布局；/portal/web/:index 不加载管理端 Layout，并加入免管理端 Token 白名单。
- [x] B02 页面启动时调用真实 Bootstrap API 获取短时 Ticket/公钥；Ticket 只保存在组件内存，由后端 Login 原子消费。
- [x] B03 实现登录表单、WebCrypto 加密、提交、处理中、拒绝、成功和结果未知状态；区分 NAS ACK_AUTH 与本地 Session commit pending；按 CMCC 规范允许空密码输入并加密传输。
- [ ] B04 实现独立结果查询页并分开展示 Portal Outcome 与 RADIUS Link/Session 状态（当前页面只展示同步 Portal Login Outcome，不伪造 RADIUS Link/Session）。
- [x] B05 实现退出流程，按后端确认状态展示结果；UNKNOWN 不显示成功。
- [x] B06 Ticket/密码不进入浏览器持久化、URL、日志和错误上报；匿名 fetch credentials=omit、cache=no-store。
- [x] B07 SESSION_COMMIT_FAILED 表示 NAS 已确认但本地 Session/Link 最终事务未保存且本次不会自动恢复；不展示在线成功并锁定当前页面重复登录。

## P1-C：管理端 Portal 页面

- [ ] C01 实现 Portal Profile 列表、详情、创建/编辑草稿和版本发布（仅按真实 API）。
- [ ] C02 展示 Vendor/Model/Firmware/Protocol Version、verified 状态和规范证据。
- [ ] C03 实现 Portal Session 查询。
- [ ] C04 实现 Portal/RADIUS Link 查询和状态分层。
- [ ] C05 将 PENDING/UNKNOWN/REVIEW 状态作为事实展示，不提供伪造 ACK/NAK 的操作。
- [ ] C06 实现 Portal Client Login Operation Review 列表/阶段详情/追加证据页面；只展示后端事实，证据只追加不裁决，不触发 NAS UDP。

## P1-D：基线同步

- [x] D01 更新前端架构基线的页面、API、权限与状态机。
- [x] D02 更新前端开发决策和路由/API 清单。
- [x] D03 对照后端 Portal Web Login API/DTO 状态字段静态核验；Portal Link 管理 API/权限仍待后端交付。
- [ ] D04 用户未授权前不运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。



### 后端当前限制（2026-12-07）

- Bootstrap：POST /portal/web/{index}/bootstrap，不需要 JSON body，返回 Visit UUID、120 秒 Ticket、active keyId 和公钥。
- Login：POST /portal/web/{index}，与 Nginx 页面 GET 使用相同资源路径；JSON 只携带 visitTicket 与 credentials envelope，index 只从 URL path 获取。
- 后端已增加默认关闭的 Portal Client 专用 UDP transport 条件装配及 Redis per-client 限流（Bootstrap 30/60s、Login 10/60s，按可信 ingress 解析地址和 URI）；部署配置、KMS/Secret 和已验证 Vendor Profile allowlist 尚未配置/验收；未就绪时 Login 返回 HTTP 503 或 fail closed。
- 登录结果查询、Web Logout 和完整状态机未交付；A01/A02 继续保持未完成，P1-B 页面任务不启动。


### 本轮前端实现（2026-12-07）

- [x] 新增匿名 Portal Web API helper：直接使用 fetch、credentials=omit、cache=no-store，不携带管理端登录态。
- [x] 新增 /portal/web/:index 公共路由和独立终端登录页面；支持 Nginx 页面 GET、Bootstrap POST、同资源 URL Login POST。
- [x] 使用 Web Crypto API 完成 RSA-OAEP-SHA256 + AES-256-GCM 凭据封装；Ticket 和明文凭据只保存在组件内存，不写 localStorage/sessionStorage。
- [x] 保留 NAS 原始 query string；不将 wlanuserip/wlanacip/wlanusermac 写入 JSON；UNKNOWN 不自动重发。
- [x] Web Logout 已接入真实后端 API；Portal Login 不提供独立结果查询/跨重启恢复；Portal Profile/Session/Link 管理页面仍待后端 API。
- 未运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。


## P1-E：框架复用审查

- [x] E01 检查 plus-ui 6.X-Vue 本地 generator、request、hooks、组件、权限和 Portal Web 特殊匿名调用边界。
- [x] E02 将管理端能力复用清单和 Portal Web 匿名安全例外写入前端架构基线、开发决策与 Feature plan。
- 本轮仅静态检查与文档同步；未运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。


### 本轮前端实现：Portal 在线/离线状态与 Logout（2026-12-07）

- [x] Bootstrap ONLINE/OFFLINE/REVIEW_REQUIRED 状态视图；在线展示 username、终端 IP、认证时间和下线按钮。
- [x] Login 成功后重新 Bootstrap，获得绑定当前 Portal Session 的 Logout Ticket 并切换在线视图。
- [x] 注册 `/portal/web/:index/logout` 路由，与 `/portal/web/:index` 共用页面组件；GET 不执行下线。
- [x] 新增 POST Logout API，UNKNOWN 显示待确认并不显示成功。
- [ ] 跨页面/设备未决 Logout Journal 查询恢复；可信账户资料映射完成前不展示姓名/套餐。
- 未运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。


### 后端 Portal Login DTO 契约同步（2026-12-09）

- [x] `src/api/portal/web.ts` 同步新增状态 `UNKNOWN` 和字段 `affAckAuthStatus`、`radiusAccessStatus`、`accountingStatus`、`linkStatus`、`radiusSessionUuid`、`radiusSessionGeneration`。
- HTTP 202 是可读取的业务结果（统一 R 包装体 code=200），不是请求失败；`UNKNOWN`、`INDETERMINATE`、`SESSION_COMMIT_FAILED` 均保持锁定，禁止自动重新认证。
- 当前后端没有精确 Portal/RADIUS Link 时，RADIUS Access 与 Accounting 明确为 `NOT_OBSERVED`，Link 为 `UNLINKED`；前端不显示 RADIUS 在线成功。
- 未运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。


### Bootstrap 在线状态防误报（2026-12-09）

- [x] Bootstrap 增加 `AUTHENTICATED_PENDING`；Portal Session 存在不再自动等于 ONLINE。
- [x] `ONLINE` 必须同时满足 Link=`ACTIVE`、RADIUS Session UUID + generation 精确匹配且 `session_state=OPEN`。
- [x] `UNLINKED`/`PENDING` 返回 `AUTHENTICATED_PENDING`；`REVIEW_REQUIRED`/冲突保留核验状态。可提供精确 Portal Logout Ticket，但不宣称 RADIUS 在线。
- [x] HTTP 503 明确为外部副作用前依赖不可用，前端按普通可恢复错误处理；其他可能已 handoff 的 5xx 仍视为 UNKNOWN 并锁定。
- 未运行 lint、类型检查、测试、构建、浏览器或 API 联调。

### 2026-12-10 Portal Web index URL-only 契约同步

- [x] Bootstrap/Login 的 index 统一只从 URL path 读取；Bootstrap 不发送 JSON body，Login JSON 仅包含 visitTicket 与 credentials envelope。
- [x] src/api/portal/web.ts 已删除 Bootstrap/Login 请求体中的 index；后端 Gateway/Application 登录方法统一只接收一个 index。
- 本轮仅静态源码与契约同步；未运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。


### 2026-12-11 NAS Portal wire version 管理契约同步

- [x] PortalNasDevice API 类型包含 portalVer；AAA NasDevice/NasDeviceCreate 类型不再暴露 Portal 专属配置。
- [x] 增加 updatePortalNasProtocolVersion API helper，对接后端 PUT /portal/nas/{id}/protocol-version。
- [x] NAS 管理列表显示 Portal V1/V2；仅停用 NAS 显示版本修改入口，保存携带 expectedConfigVersion 并刷新列表。
- 未运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。
- [x] Portal NAS 管理页面提供 Portal Client Secret 一次性生成/轮换入口；只对停用 NAS 开放，明文仅在生成响应中一次性显示，使用 Portal 专属权限和现有 request 客户端。

### 2026-12-11 Portal Client wire-version runtime contract confirmation

- [x] 前端继续使用既有 portalVer: 1 | 2 和停用 NAS 修改接口；V1 无需 Portal Client Secret，V2 必须在启用前配置 Secret。后端现已按 portalVer 选择 wire codec，前端不参与协议编解码或 Authenticator。
- [x] 本轮后端未改变 NAS portalVer/Secret 管理 API、DTO、权限或请求响应字段；前端 API helper 无需新增接口，仅同步契约语义文档。
