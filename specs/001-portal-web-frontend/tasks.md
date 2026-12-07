# 任务清单：Portal Web 与 Portal 管理前端

> 对应 `specs/001-portal-web-frontend/spec.md` 和 `plan.md`。所有前端任务必须以后端真实 API 完成为前置条件。

## P1-A：API 契约确认

- [x] A00 记录后端初始直接 URL API 契约：Bootstrap、Login 路由、Visit/Ticket 绑定和 WebCrypto envelope 格式已同步至 plan.md；此项仅为契约记录，不代表端到端 API 可用。
- [ ] A01 获取后端 Portal Visit/Ticket API 的真实 Controller、DTO、权限/匿名访问边界和错误码。
- [ ] A02 获取后端 Portal Web 登录/结果/退出 API 的真实状态机和幂等契约。
- [ ] A03 获取后端 Vendor/Portal Message/Attribute Profile API、DTO、权限和版本发布规则。
- [ ] A04 获取后端 Portal Session/Link 查询 API、租户隔离和分页契约。
- [ ] A05 确认 API 不返回任何 Secret 明文，不把 Portal Outcome 映射为 RADIUS Session/Accounting 事实。

## P1-B：终端 Portal Web

- [ ] B01 建立独立 Portal 路由组和轻量布局。
- [ ] B02 实现一次性 Ticket 校验和安全上下文装载。
- [ ] B03 实现登录表单、提交、处理中、拒绝、成功、UNKNOWN 状态。
- [ ] B04 实现结果页，分开展示 Portal Outcome 与 RADIUS Link/Session 状态。
- [ ] B05 实现退出流程，按后端确认状态展示结果；禁止 UNKNOWN 自动重发。
- [ ] B06 检查 Ticket/密码不进入浏览器持久化、URL、日志和错误上报。

## P1-C：管理端 Portal 页面

- [ ] C01 实现 Portal Profile 列表、详情、创建/编辑草稿和版本发布（仅按真实 API）。
- [ ] C02 展示 Vendor/Model/Firmware/Protocol Version、verified 状态和规范证据。
- [ ] C03 实现 Portal Session 查询。
- [ ] C04 实现 Portal/RADIUS Link 查询和状态分层。
- [ ] C05 将 PENDING/UNKNOWN/REVIEW 状态作为事实展示，不提供伪造 ACK/NAK 的操作。

## P1-D：基线同步

- [ ] D01 更新前端架构基线的页面、API、权限与状态机。
- [ ] D02 更新前端开发决策和路由/API 清单。
- [ ] D03 对照后端 API/DTO/权限逐项静态核验。
- [ ] D04 用户未授权前不运行 pnpm、lint、类型检查、测试、构建、浏览器或 API 联调。



### 后端当前限制（2026-12-07）

- Bootstrap：POST /portal/web/{index}/bootstrap（路径 index）或 POST /portal/web/bootstrap（body index），返回 Visit UUID、120 秒 Ticket、active keyId 和公钥。
- Login：POST /portal/web/{index}/login 或 POST /portal/web/login；请求携带 visitTicket 与 credentials envelope。
- 后端已增加默认关闭的 Portal Client 专用 UDP transport 条件装配及 Redis per-client 限流（Bootstrap 30/60s、Login 10/60s，按 socket remoteAddr）；部署配置、KMS/Secret 和已验证 Vendor Profile allowlist 尚未配置/验收；未就绪时 Login 返回 HTTP 503 或 fail closed。不得接入终端页面。
- 登录结果查询、Web Logout 和完整状态机未交付；A01/A02 继续保持未完成，P1-B 页面任务不启动。
