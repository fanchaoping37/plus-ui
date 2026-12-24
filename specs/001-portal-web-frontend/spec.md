## 2026-12-24 Portal NAS 管理独立化与最终管理架构

**最终原则：管理分离、设备统一、配置按协议归属。**

- Portal 管理菜单、Controller/API、前端页面和权限独立于 AAA/RADIUS NAS 管理。
- Portal NAS 页面只从现有统一 NAS 设备清单中选择设备，不创建第二套 NAS 设备实体。
- Portal 专属配置包括 Portal Index、Portal Client 目标 IP、Portal Client Secret、Portal wire version、Index 认证模式/超时、MAC-Trigger Wire/Message Profile 绑定和系统级 Portal 服务公网基址。
- RADIUS NAS 页面只管理 RADIUS 配置；不得显示/修改 Portal Secret、Portal wire version 或 `portal-*` 地址。RADIUS 地址替换 API 必须保留 Portal endpoint 地址。
- 一台 NAS 可以绑定多个 Index；Index 全局唯一且只映射一个 NAS 和一个启用的 `portal-client` IP。
- 新 Index 由后端自动分配 `indexvN`；删除后编号释放，后续创建复用最小空缺编号。前端不得填写或编辑 Index 名称。
- Portal 公网基址为系统级配置，完整 URL 由 `baseUrl/indexvN` 动态生成，未指定端口默认 80。
- 删除 Index 时明确提示编号可复用、旧 URL 可能指向后续分配的新 NAS；若存在有效 Logout Ticket，后端拒绝删除。
- 页面展示 Secret 是否已配置，不读取或保存 Secret 明文；仅生成时一次性展示，轮换前要求 NAS 停用。

---

# 规格：终端 Portal Web 与 Portal 管理前端

> Feature ID：001-portal-web-frontend  
> 对应后端业务规格：`fanchaoping37/Radius-Vue-Plus/specs/001-portal-radius-closure/spec.md`  
> 当前状态：In Progress；终端登录首阶段按后端真实 Bootstrap/Login API 实现，结果查询、Logout 和管理端 Portal 页面仍以后端 API 为前置条件。

## 1. 业务目标

为校园/企业网络终端用户提供可用的 HTTPS Portal 登录入口，并为租户管理员提供 Portal Profile、Portal Session 与关联关系的管理视图。前端不承担 NAS 协议处理、RADIUS 认证或设备管理职责。

## 2. 用户故事与验收场景

### US-01 终端打开门户

作为终端用户，我希望通过 NAS 重定向打开正确的门户页面。

- 页面根据后端签发/验证的短时 Ticket 获取受限门户上下文。
- Ticket 无效、过期、重复使用或上下文不匹配时，页面显示安全错误，不泄露租户、NAS 或其他终端信息。
- 页面不得从 query 参数直接信任 tenantId、NAS ID 或用户身份。

### US-02 用户提交凭据

作为终端用户，我希望提交凭据并知道当前认证状态。

- 表单只向后端 HTTPS API 提交，不向 NAS UDP 端口或 RADIUS 端口发包。
- 页面区分处理中、认证拒绝、认证成功、结果未知/待核验、Ticket 失效。
- 只有后端返回已确认的业务结果才显示成功；UNKNOWN 不得显示成功。
- 密码字段提交后清空，不写入浏览器持久化存储、日志或 URL。
- 按 CMCC QB-D-026-2008 §6.2.3，PAP/CHAP 均允许空口令；页面不得仅因密码为空而阻止提交，UTF-8 密码字节长度仍受页面/后端安全上限约束。

### US-03 用户退出

作为终端用户，我希望主动退出当前 Portal 会话。

- 退出操作绑定当前 Portal Ticket/Portal Session。
- 前端按后端状态显示已确认、拒绝或结果未知。
- UNKNOWN 不提供自动反复提交，不把本地按钮点击显示为 NAS 已下线。

### US-04 管理员维护 Portal Profile

作为租户管理员，我希望维护厂商/型号/固件版本对应的 Portal Profile。

- 页面展示 Vendor、Model、Firmware/Protocol Version、Profile 版本、验证状态和规范证据来源。
- 未验证 Profile 不显示为可用于生产设备。
- 消息 Type、方向、字段和 Authenticator 配置来自后端真实 DTO，不在前端硬编码成“通用标准”。


### US-06 管理员核验 Portal Client 登录操作

作为租户管理员，我希望按指定 NAS 查询 Portal PAP/CHAP 登录操作及 Challenge、Authenticate、AFF_ACK_AUTH 阶段事实，并追加运维证据。

- 查询必须由后端管理端登录态、独立权限和当前租户范围保护，并且每次查询必须限定 NAS。
- 页面展示操作状态、用户名、终端 IPv4、身份映射结果、Portal Session 引用及各阶段的 Profile 版本、请求关联键、handoff 和已持久化结果。
- 不展示 Ticket 摘要、请求指纹、密码、Portal Secret 明文、Authenticator 或可重放报文。
- 人工证据只追加类型、说明、证据引用和观察时间；不得改写 Login Operation/Stage、补造 NAS ACK/NAK、触发重发或直接创建/关闭 Portal Session。

### US-05 管理员查看 Portal 与 RADIUS 会话关系

作为管理员，我希望区分 Portal Session 与 RADIUS Session，并查看二者 Link。

- 页面分开呈现 Portal Session、RADIUS Session、Grant、Accounting 状态。
- PENDING Link、ACTIVE Link、冲突和待核验状态明确区分。
- Portal Session 关闭不代表 RADIUS Accounting Stop 已发生。
- Usage Fact 只显示计量事实，不冒充账单。

## 3. 范围与非目标

纳入：终端 Portal Web、登录/退出状态展示、Portal Profile 管理、Portal Session/Link 只读运营页面、Portal Client Login Operation Review 只读核验与追加式证据登记。

不纳入：RADIUS/Portal UDP 客户端、Authenticator 计算、NAS CLI/SSH/NETCONF/SNMP 管理、EAP/PEAP、没有后端 API 的账单/钱包/支付页面。

## 4. 前置依赖

- 后端完成 Ticket、Visit、Portal Web 登录/结果/退出 API。
- 后端完成 Vendor/Message/Attribute Profile 版本化 API、权限和审计。
- 后端完成 Portal Session/Link 查询 API，并定义租户隔离、分页和 DTO。
- 后端确认各状态的业务含义与错误码。

## 5. 完成定义

页面使用真实 API/DTO/权限/状态机；Ticket 与凭据安全处理；UNKNOWN 语义准确；Portal/RADIUS 事实分层展示；静态代码审查完成。用户未授权时不运行前端测试、类型检查、构建或联调。


### 后端契约进度补充（2026-12-07）

后端已初步提供直接 URL Bootstrap/Login 路由及加密 envelope 结构，并新增默认关闭的 Portal Client 专用 UDP transport 条件装配；四个公开入口已增加 Redis 分布式 per-client 限流（Bootstrap 30 次/60 秒、Login 10 次/60 秒，按 socket remoteAddr）。仍需部署启用、KMS/Secret/Vendor Profile 配置和运行验收，缺依赖时返回 HTTP 503 或 fail closed。结果查询、退出和完整状态机尚未完成。因此仅完成契约登记，不满足本 Feature 的页面开发前置条件。


## 6. 终端页面访问与请求契约补充

- 用户访问 GET /portal/web/{index}，Nginx 返回前端 SPA 页面；前端根据 path index 加载终端登录视图。
- 直接访问模式无 NAS query 参数；NAS 重定向模式保留 wlanuserip/wlanacip/wlanusermac 等原始 query string。前端不得把这些字段复制成 JSON 身份字段。
- 页面加载后 POST /portal/web/{index}/bootstrap 获取 Ticket 和公钥；提交时 POST /portal/web/{index}，与页面 GET 使用相同资源路径。
- Bootstrap 不需要 JSON body；Login body 只包含 visitTicket 和加密 credentials envelope。index 只从 URL path 提供，不在 JSON 中重复传递；不提交明文密码、MAC、AC IP、NAS IP、tenantUuid 或 nasDeviceId。
- 页面使用 Web Crypto API 在内存中完成 RSA-OAEP/AES-GCM 加密，Ticket 仅保存在组件内存；不使用 localStorage/sessionStorage，不自动重发 UNKNOWN。
- 页面显示 AUTHENTICATED、FOLLOW_UP_FAILED、REJECTED、INDETERMINATE、AUTHENTICATION_INDETERMINATE、SESSION_COMMIT_FAILED；只有 authenticated=true 才显示 Portal Session 登录成功。nasAuthenticated=true 但 sessionCommitFailed=true 时提示 NAS 已确认、但本地会话保存失败且不会自动恢复；不显示在线成功、不允许当前页面重复提交，并提示先核对 NAS 在线状态。登录状态不冒充 RADIUS Grant/Accounting Session。
- Login 响应区分 authenticated（Portal Session 已提交）、nasAuthenticated（NAS ACK_AUTH 已确认）、sessionCommitFailed（NAS 已确认但本地 Portal Session/Link 最终事务未保存，本次不会自动恢复）和 outcomeIndeterminate（NAS 结果未知）。SESSION_COMMIT_FAILED 不显示为在线成功，也不得在当前页面重复提交；需要先核对 NAS 状态，用户明确刷新页面后才会重新获取新的 Ticket。


## 7. 在线用户状态页与统一页面入口（2026-12-07）

- `GET /portal/web/{index}` 与 `GET /portal/web/{index}/logout` 均返回同一个 SPA；页面加载后自动调用 Bootstrap。
- ONLINE 显示当前 username、终端 IP、认证时间和下线按钮；OFFLINE 显示登录表单；REVIEW_REQUIRED 显示需要管理员核查，不提供登录/下线操作。
- 登录成功后重新 Bootstrap，获取绑定当前 Portal Session 的 Logout Ticket，再切换 ONLINE 视图。
- 下线点击调用 `POST /portal/web/{index}/logout`；只有后端确认的 Logout 结果才显示成功，UNKNOWN 不自动重发。
- 个人资料只展示后端明确返回的字段；当前不展示未建立可信映射的姓名、手机号、套餐或 RADIUS 计费状态。


## 2026-12-11 NAS Portal wire version 管理契约

- Portal NAS 管理列表/详情必须显示 portalVer（1 或 2）；该配置已从 AAA/RADIUS NAS 页面移至独立 Portal NAS 页面。
- 仅 NAS 状态为 DISABLED 时允许管理员修改 portalVer；修改请求携带 expectedConfigVersion，冲突时提示刷新后重试。
- V1 不要求 Portal Client Secret；V2 必须先存在当前 Portal Client Secret，后端是最终校验边界。前端不接触 Secret 明文。
- portalVer 是 NAS Portal Client 报文 Ver，不是 portalVendor，也不是 CMCC 规范文档的 V2.0.0 版本名。