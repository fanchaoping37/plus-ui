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
