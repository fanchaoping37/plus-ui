# 技术方案：Portal Web 与 Portal 管理前端

> 对应规格：`specs/001-portal-web-frontend/spec.md`

## 1. 工程约束

- 继续使用 Vue 3、TypeScript、Element Plus、Pinia、Vue Router、Axios 和现有权限/布局。
- 终端 Portal 使用独立轻量布局，不复用管理端登录态作为终端认证依据。
- 管理页面复用现有 AAA 路由、租户上下文、权限指令、API 请求封装和分页组件。

## 2. 页面与状态

### 终端 Portal

- Portal Landing：展示门户品牌、服务说明及受限上下文。
- Ticket Verify：进入页面先验证一次性 Ticket，不信任浏览器参数。
- Login：提交凭据，状态包含 SUBMITTING、AUTHENTICATED、REJECTED、UNKNOWN、TICKET_EXPIRED。
- Result：只展示后端确认的 Portal 与 AAA 状态；分别显示 Portal Outcome 与 RADIUS Link/Session 关联状态。
- Logout：请求后端退出 API，显示 ACK-confirmed/NAK/UNKNOWN 等后端业务状态，不自行推断 NAS 结果。

### 管理端

- Portal Profile：厂商、型号、固件/协议版本、消息能力、验证状态、证据来源、版本。
- Portal Session：Portal Session 列表与详情。
- Portal/RADIUS Link：显示 PENDING/ACTIVE/CLOSED/REVIEW 等关联状态及 RADIUS Session UUID + generation。
- 不复用当前 RADIUS Session 表格来表示 Portal Session；不把 Usage Fact 作为账单。

## 3. API 集成

- 所有接口以后端已提交的 Controller/DTO/OpenAPI/权限为准。
- Portal Web 的匿名/一次性 Ticket API 与管理 API 分开定义请求封装。
- 登录、退出等副作用请求必须传递后端定义的幂等标识；前端不得自行创建并复用不符合契约的操作标识。
- 所有错误按后端稳定错误码映射；未知错误显示安全的通用提示。
- 禁止把 Ticket、密码、Secret 放入 localStorage/sessionStorage 或 URL 日志。

## 4. 路由和权限

- 终端 Portal 使用独立路由组和布局，不依赖管理后台动态菜单。
- 管理 Portal 页面按后端权限 code 控制可见性，并由后端再次校验。
- Tenant 范围从后端当前登录上下文读取，前端不提交可伪造 tenantId。

## 5. 交付顺序

1. 等待后端 Ticket/Visit/Portal Web API 和状态机。
2. 等待后端 Profile 管理 API、权限和版本 DTO。
3. 等待后端 Portal Session/Link 查询 API。
4. 逐项接入终端页面和管理页面。
5. 更新前端架构基线与开发决策；不运行测试、lint、类型检查、构建或联调。


## 6. 后端 Portal Web 直接 URL API 初始契约（2026-12-07）

后端 Radius-Vue-Plus/develop 已提交以下真实 Controller 路由，并增加了默认关闭的 Portal Client 专用 UDP transport 条件装配；但尚未完成部署启用、KMS/Secret/Vendor Profile 配置和运行验收。缺少这些部署依赖时 Login 返回 HTTP 503 或 fail closed。因此本节仅作为接口契约记录，不授权开始页面调用或把任务标记完成。

### Bootstrap

- Method/Path：POST /portal/web/{index}/bootstrap（index 在路径，body 可省略）或 POST /portal/web/bootstrap（index 在 JSON body）。
- Body-index request：{ "index": "indexv1" }；path 与 body 同时提供时必须一致。
- Response data 字段：index、visitUuid、visitTicket、ticketExpiresAt、keyId、publicKeyX509Base64、encryptionAlgorithm、credentialPayloadFormat。
- Ticket 有效期 120 秒，绑定服务端 index/NAS/tenant、Visit UUID 和服务端观察到的客户端 IPv4；Ticket 仅使用内存态，不得写 localStorage/sessionStorage、URL 或日志。
- 当前服务端只信任 socket remote address；可信代理链尚未实现。

### Login

- Method/Path：POST /portal/web/{index}/login（路径 index）或 POST /portal/web/login（JSON body 提供 index）。
- JSON body：visitTicket、credentials；credentials 字段为 keyId、encryptedKey、nonce、ciphertext，Base64 编码。后端约束 index ≤64 字符、Ticket ≤256 字符、keyId ≤64、encryptedKey ≤1400、nonce ≤32、ciphertext ≤5500；前端应按此限制输入并避免生成超长 envelope。
- Bootstrap 限流为每 socket remoteAddr/路由 30 次/60 秒；Login 为 10 次/60 秒。path-index 与 body-index 两种路由各自计数，不能通过自动重试绕过限流。
- 统一响应包装为 R：成功 HTTP 200 且 body 含 code=200、msg、data；错误 HTTP status 与 body.code 一致，data=null。
- 不提交 MAC、tenantUuid、nasDeviceId、NAS Secret、NAS endpoint 或浏览器自报终端 IP。
- 路径和 body 同时出现 index 时必须一致。

### Browser credential envelope

- RSA-OAEP 使用 SHA-256，MGF1-SHA256；AES key 为 256 bit；AES-GCM nonce 12 bytes，tag 128 bit。
- AAD UTF-8：PORTAL_WEB_CREDENTIALS|v1|<keyId>|<visitTicket>。
- AES-GCM 明文为二进制长度前缀：2-byte unsigned big-endian username UTF-8 length + username bytes + 2-byte unsigned big-endian password UTF-8 length + password bytes；username 1..253 字符，password 1..256 字符。
- 前端实现时必须使用 Web Crypto API 在内存中完成封装；不把明文密码、AES key 或 Ticket 写入持久化存储，不将密文拼入 URL。

### 尚未具备的契约

- Login 的真实可用运行结果尚未验证；管理平台已具备 opt-in 的 Portal Client 专用 UDP transport 与 PortalClientWorkflowService 条件装配，但部署配置、KMS/Secret 和 Vendor Profile allowlist 未经运行验收。
- Bootstrap 按 socket remoteAddr 每路径 30 次/60 秒、Login 每路径 10 次/60 秒执行 Redis 分布式限流；客户端地址不从 Forwarded/X-Forwarded-For 读取。
- Portal Web 跨域默认关闭；如终端页面与 API 不同源，部署必须将前端 Origin 精确加入 radius.portal.web.cors.allowed-origins。仅允许 POST/OPTIONS 和 Content-Type，不允许跨域 Cookie/credentials。
- 登录结果查询、Web Logout、独立 Portal Visit 验证/恢复 API 尚未交付。
- 未实现终端页面，不调用尚未完成的 API；待后端端到端 API 和状态机完成后再实施。
