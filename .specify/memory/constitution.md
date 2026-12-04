# plus-ui 商业版前端宪法

> 本文件继承并执行后端产品宪法：`fanchaoping37/Radius-Vue-Plus/.specify/memory/constitution.md`。如前端规则与后端产品宪法冲突，以后端产品宪法为准。

## 1. 产品与分支

1. 商业版是唯一最终产品；前端业务只在 `develop` 分支开发。
2. 基于 plus-ui 6.X-Vue 既有工程，不另建第二套框架、登录、Token、菜单或权限体系。
3. 前端页面必须服务于真实业务闭环，不以页面数量作为完成标准。

## 2. 后端契约优先

1. API、DTO、分页、错误码、状态机、权限和租户范围以后端 `Radius-Vue-Plus/develop` 实际代码为唯一依据。
2. 后端未提供的 API、权限、状态或能力不得在前端虚构。
3. 后端接口尚未具备时，只允许准备业务规格和交互设计，不提交调用不存在 API 的页面。
4. 前端不得自行指定/伪造 tenantId；租户身份由后端登录上下文决定。

## 3. 协议与事实边界

1. 前端不处理 RADIUS/Portal/MAC-Trigger UDP 报文，不计算协议 Authenticator，不直接访问 NAS 或上游 RADIUS。
2. 终端 Portal Web 只通过 HTTPS 后端 API 工作，不将浏览器变成 Portal Client 或 RADIUS Client。
3. Portal Session、RADIUS Session、Grant、Accounting Event、Usage Fact 分开呈现；不得合并为单一“在线/认证成功”事实。
4. UNKNOWN/REVIEW_REQUIRED 必须准确呈现；人工证据不显示为 NAS ACK/NAK 或成功下线。
5. 不把 Usage Fact 当作账单，不在 Billing API 缺失时制作虚构财务页面。

## 4. 安全与隐私

1. 前端不持久化 NAS Shared Secret、上游 RADIUS Secret、Portal Client Secret、MAC-Trigger Secret 或用户密码明文。
2. Ticket 仅按短时、一次性流程使用，不写入 localStorage、长期缓存、日志或可分享 URL。
3. 所有页面服从后端权限校验；前端权限指令仅控制可见性，不是安全边界。
4. 敏感操作关闭不恰当的重复提交缓存，避免凭据和一次性票据被缓存。

## 5. Spec Kit 与验证门禁

1. 新业务按 constitution → spec → plan → tasks → implementation 执行。
2. Spec 用业务语言描述用户故事和验收场景；Plan 才定义组件、路由、API 和状态管理；Tasks 定义实现顺序。
3. 先后端后前端。后端 API、DTO、权限和状态机未完成前，不开发依赖这些契约的正式页面。
4. 用户要求不测试期间，不运行 pnpm install、类型检查、lint、单元测试、构建、浏览器启动或 API 联调。
5. 静态代码提交不得描述为构建或运行验收通过。
