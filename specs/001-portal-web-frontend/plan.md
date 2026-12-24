## 2026-12-24 Portal NAS 管理页面实施方案

- 新增独立动态路由组 `/portal` 和 `/portal/nas`，菜单权限为 `portal:nas:list`；Portal Index、设备配置、Secret、基址分别使用 Portal 专属权限。
- API 统一走现有 `@/utils/request`，类型集中在 `src/api/portal/nas/types.ts`，请求函数位于 `src/api/portal/nas.ts`。
- Portal NAS 页面从后端 `GET /portal/nas` 读取统一 NAS 设备和 Portal Index；新增 Index 时只提交 authMode/timeout，publicIndex 由后端分配。
- Portal 服务公网基址通过 `GET/PUT /portal/nas/settings/base-url` 管理；每个 Index 显示后端返回的完整 Portal URL，可复制。
- Portal IP、Portal wire version、Portal Client Secret、MAC-Trigger Wire/Message Profile 绑定分别调用 Portal NAS 管理 API；MAC-Trigger Profile 仅允许停用 NAS 修改，并显示当前绑定状态。Secret 仅在生成成功响应中一次性显示。
- AAA NAS 页面移除 Portal wire version 和 Portal Secret 管理，列表/地址编辑过滤 `portal-*` endpoint；后端 RADIUS 地址替换保留既有 Portal 地址。
- 删除 Index 前弹出可复用编号与旧 URL 可能重新指向其他 NAS 的警告；有效 Logout Ticket 由后端拒绝删除。
- 不新增第二套 HTTP client、权限、CRUD、表格或弹窗基础设施；不运行 pnpm、lint、类型检查、测试、构建或 API 联调。

---

# 技术方案：Portal Web 与 Portal 管理前端

> 对应规格：`specs/001-portal-web-frontend/spec.md`

## 1. 工程约束

- 继续使用 Vue 3、TypeScript、Element Plus、Pinia、Vue Router、Axios 和现有权限/布局。
- 终端 Portal 使用独立轻量布局，不复用管理端登录态作为终端认证依据。
- 管理页面复用现有 AAA 路由、租户上下文、权限指令、API 请求封装和分页组件。

## 2. 页面与状态

### 终端 Portal

- Portal Landing：展示门户品牌、服务说明及受限上下文。
- Bootstrap：进入页面后获取短时 Ticket 和公钥；Ticket 由后端在 Login 请求中原子验证/消费，不存在独立前端 Ticket 验证 API。
- Login：提交凭据，状态包含 SUBMITTING、AUTHENTICATED、FOLLOW_UP_FAILED、REJECTED、INDETERMINATE、AUTHENTICATION_INDETERMINATE、SESSION_COMMIT_FAILED、UNKNOWN、TICKET_EXPIRED。密码可为空（CMCC §6.2.3 明确允许 PAP/CHAP 空口令），但用户名仍必填；PAP 的 16 字节 Portal 属性上限由后端凭据编码器执行。HTTP 202 仍解析 R 包装体；UNKNOWN/INDETERMINATE/SESSION_COMMIT_FAILED 锁定重复提交。响应 DTO 独立携带 affAckAuthStatus、radiusAccessStatus、accountingStatus、linkStatus、radiusSessionUuid、radiusSessionGeneration。SESSION_COMMIT_FAILED 表示 NAS ACK_AUTH 已确认但本地 Portal Session/Link 最终事务未保存，本次不会自动恢复；不显示在线成功、锁定当前页面重复提交，并提示核对 NAS 在线状态。
- Result：当前登录页只展示同步 Portal Login Outcome；独立结果查询及 Portal/RADIUS Link/Session 状态页等待后端查询 API。
- Logout：待后端 Web Logout API 与既有 Logout Journal 状态机交付后实现；当前不提供伪造退出按钮。

### 管理端

- Portal Profile：厂商、型号、固件/协议版本、消息能力、验证状态、证据来源、版本。
- Portal Session：Portal Session 列表与详情。
- Portal/RADIUS Link：显示 PENDING/ACTIVE/CLOSED/REVIEW 等关联状态及 RADIUS Session UUID + generation。
- Portal Client Login Operation Review：按 NAS 查询 Login Operation、阶段快照和追加证据；不得提供状态裁决、重发或 Session 变更。
- 不复用当前 RADIUS Session 表格来表示 Portal Session；不把 Usage Fact 作为账单。

## 3. API 集成

- 所有接口以后端已提交的 Controller/DTO/OpenAPI/权限为准。
- Portal Web 的匿名/一次性 Ticket API 与管理 API 分开定义请求封装。
- Login 使用后端一次性 Ticket 作为单次提交保护；HTTP 202/UNKNOWN/网络结果不确定时前端锁定页面，不自动重发。Portal Authenticate、AFF_ACK_AUTH、RADIUS Access、Accounting 和 Link 分层显示；Bootstrap 只有 Link ACTIVE 且对应 RADIUS Session 为 OPEN 才返回 ONLINE，否则返回 AUTHENTICATED_PENDING/REVIEW_REQUIRED；NOT_OBSERVED 不推断在线。HTTP 503 是外部副作用前依赖不可用，可安全刷新/重试；其他可能已 handoff 的 5xx 仍锁定为未知。Logout 继续使用后端幂等契约。
- 所有错误按后端稳定错误码映射；未知错误显示安全的通用提示。
### Portal Client Login Operation Review API（后端已交付，前端页面待开发）

- List：`GET /aaa/portal-client/login-reviews?nasDeviceId={nasDeviceId}&afterId=0&limit=50&state=PENDING`。nasDeviceId 必填；afterId 默认 0；limit 默认 50 且上限 100；state 为 PENDING、RESOLVED、ALL。
- Detail：`GET /aaa/portal-client/login-reviews/{nasDeviceId}/{operationUuid}`。
- Evidence history：`GET /aaa/portal-client/login-reviews/{nasDeviceId}/{operationUuid}/evidence?limit=100`。
- Append evidence：`POST /aaa/portal-client/login-reviews/{nasDeviceId}/{operationUuid}/evidence`，body 为 reviewUuid、evidenceKind、可选 note、evidenceReference、可选 observedAt；evidenceKind 为 NAS_AUDIT_LOG、NAS_STATE_SNAPSHOT、NETWORK_TRACE、OPERATOR_NOTE、OTHER。
- 权限：列表/详情/历史 `aaa:portal-client-login-review:list`；追加证据 `aaa:portal-client-login-review:evidence`。tenantUuid 由后端管理会话确定，前端不得提交 tenantUuid。
- 响应使用 R 包装。LoginReview 返回 operationUuid、nasDeviceId、username、userId、identityResolutionStatus/source、terminalIpv4、authMode、state、portalSessionUuid/portalSessionId、nasAuthenticatedAt、failureCode、intentAt、updatedAt。StageReview 返回 stageCode/state、endpointName、nasIdentity/address/port、serialNo/requestId、Vendor/Message Profile ID/version、dispatchIntentAt、transportHandoffAt、resolvedAt、failureCode。
- Evidence 仅是追加式审计资料，不代表已验证的远端事实；页面必须明确提示“人工证据不等于 NAS ACK/NAK”。此 API 不提供任何状态裁决、Session 变更或 UDP 重发动作。
- 管理端页面仅在本契约后端交付后接入；本轮只登记真实 API 契约，不提前添加前端 API helper 或 UI。
- 禁止把 Ticket、密码、Secret 放入 localStorage/sessionStorage 或 URL 日志。

## 4. 路由和权限

- 终端 Portal 使用独立路由组和布局，不依赖管理后台动态菜单。
- 管理 Portal 页面按后端权限 code 控制可见性，并由后端再次校验。
- Tenant 范围从后端当前登录上下文读取，前端不提交可伪造 tenantId。

## 5. 交付顺序

1. 已完成 Bootstrap/Login API 与终端登录页首阶段；后续等待 Web Logout API；Portal Login 不提供跨重启结果查询/恢复。
2. 等待后端 Profile 管理 API、权限和版本 DTO。
3. 等待后端 Portal Session/Link 查询 API。
4. 逐项接入终端页面和管理页面。
5. 更新前端架构基线与开发决策；不运行测试、lint、类型检查、构建或联调。


## 6. 后端 Portal Web API 与终端页面实现

### 页面与 Nginx 路由

- GET /portal/web/{index} 由 Nginx 返回 SPA index.html；Vue Router 的 /portal/web/:index 渲染独立终端登录页，不加载管理端 Layout/登录态；src/permission.ts 将 /portal/web/* 加入免管理端 Token 白名单。
- POST /portal/web/{index}/bootstrap 由 Nginx 代理到后端 Bootstrap Controller。
- POST /portal/web/{index} 由 Nginx 代理到后端 Login Controller；它与 GET 页面使用同一资源 URL，不使用 /login 后缀。
- NAS 原始 query string 在 Bootstrap 与 Login 请求中原样保留。前端只读取 path index，不把 wlanuserip/wlanacip/wlanusermac 写入 JSON。

Nginx 位置示例（按部署 upstream/root 调整）：

```nginx
location ^~ /portal/web/ {
    if ($request_method = GET) {
        rewrite ^ /index.html last;
    }

    proxy_pass http://radius_platform;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

- 后端必须配置 radius.portal.web.ingress.trusted-proxies，只填写 Nginx 到后端的真实 socket peer CIDR；不能信任任意客户端的 X-Forwarded-For。
- 若 TLS 在 Nginx 终止且后端看到 HTTP，Portal Web CORS 配置必须显式允许浏览器的 HTTPS Origin；同源前端使用相同公开域名。

### Bootstrap

- Method/Path：POST /portal/web/{index}/bootstrap。
- 不需要 JSON body；index 只从 URL path 获取。
- Response data：index、visitUuid、visitTicket、ticketExpiresAt、keyId、publicKeyX509Base64、encryptionAlgorithm、credentialPayloadFormat。
- Ticket 120 秒，一次性，绑定服务端 index/NAS/tenant/Visit UUID 和可信 ingress 客户端 IPv4；Ticket 仅保存在组件内存，不写浏览器持久化或 URL。

### Login

- Method/Path：POST /portal/web/{index}，与页面 GET 相同资源路径。
- JSON body：只包含 visitTicket、credentials；index 只从 URL path 获取。
- credentials：keyId、encryptedKey、nonce、ciphertext。禁止明文 username/password。
- 不提交 wlanuserip、wlanacip、wlanusermac、nasip、tenantUuid、nasDeviceId、NAS Secret 或 endpoint。
- NAS 重定向 query string 保留在请求 URL。wlanuserip 若存在由后端校验其与可信 ingress 客户端 IPv4 一致；wlanacip/wlanusermac 不作为认证条件。直接 URL 无 query 参数且无 MAC 合法。
- Bootstrap 限流 30/60s，Login 10/60s，后端按可信 ingress 客户端地址和 URI 分桶；前端不自动重试。
- 响应包装为 R：成功 HTTP 200 且 code=200、data 非空；错误 HTTP status 与 code 一致。
- 登录响应状态：AUTHENTICATED、FOLLOW_UP_FAILED、REJECTED、INDETERMINATE、AUTHENTICATION_INDETERMINATE、SESSION_COMMIT_FAILED。authenticated 表示 Portal Session 已提交；nasAuthenticated 表示 NAS ACK_AUTH 已确认；sessionCommitFailed 表示本地 Session/Link 最终事务未保存且本次不会自动恢复；outcomeIndeterminate 表示 NAS 结果未知。只有 authenticated=true 显示在线成功；SESSION_COMMIT_FAILED 和 UNKNOWN 均不得重复提交。

### Web Crypto 凭据封装

- RSA-OAEP 使用 SHA-256；AES key 为 256 bit；AES-GCM nonce 12 bytes，tag 128 bit。
- AAD UTF-8：PORTAL_WEB_CREDENTIALS|v1|<keyId>|<visitTicket>。
- AES-GCM 明文：2-byte unsigned big-endian username UTF-8 length + username bytes + 2-byte unsigned big-endian password UTF-8 length + password bytes。
- 前端只在内存中持有 username/password/Ticket/AES key；密码提交后清空，临时 AES key 和明文字节缓冲区尽力清零。
- fetch 使用 credentials=omit、cache=no-store；不走管理端登录态和管理 API 请求拦截器。

### 当前页面实现范围

- 已新增独立 /portal/web/:index 路由、匿名 API helper 和终端登录页面；实现 Bootstrap、WebCrypto envelope、同资源 URL Login 和状态展示。
- 尚未实现 Web Logout、结果查询/恢复页面和管理端 Portal Profile/Session/Link 页面；未完成后端契约的部分不得虚构。
- 用户明确不测试；不运行 pnpm、lint、类型检查、构建、浏览器或 API 联调。


## 7. 框架复用约束

- 管理端 Portal Profile/Session/Link 页面必须使用 plus-ui 已有 `@/utils/request`、类型文件约定、Vue Router/Pinia/权限守卫、Element Plus、分页、字典、hooks 和本地 `gen/*.ftl` 生成骨架；不得创建第二套 HTTP、Token、权限、CRUD、表格、弹窗或分页基础设施。
- 终端 Portal Web 是匿名公开入口，继续使用独立 fetch（credentials=omit、cache=no-store）与独立匿名路由，不得改为携带管理端 Token 的 request 客户端。
- WebCrypto、Ticket 和 UNKNOWN 防重提交属于 Portal 领域逻辑；通用框架不替代后端 Ticket 原子消费、Portal Logout Journal 或 NAS ACK 事实。


## 2026-12-11 NAS Portal wire version 管理页面

- Portal NAS 管理 API 的 PortalNasDevice 类型包含 portalVer: 1 | 2；AAA NAS 创建默认 V1，Portal wire version 由独立 Portal NAS 页面维护。
- PUT /portal/nas/{nasDeviceId}/protocol-version body: { expectedConfigVersion, portalVer }；页面通过既有 request 客户端调用，不创建新 HTTP client。
- NAS 列表显示 V1/V2；仅 DISABLED 行显示可操作版本按钮；保存后重新加载列表以获取递增后的 configVersion。
- 当前管理页面已静态同步；未运行 pnpm、lint、类型检查、测试、构建或 API 联调。
- Portal Client V2 Secret 管理通过既有 NAS Secret 管理权限和 /aaa/nas/{id}/secrets/portal-client/generate API；前端仅显示一次生成结果，不读取或缓存 Secret 明文。