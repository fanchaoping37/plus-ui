<template>
  <div class="p-2 app-container">
    <el-card shadow="never">
      <el-tabs v-model="activeTab" @tab-change="refresh">
        <el-tab-pane label="NAS 安全审计" name="nas"><div class="flex justify-end mb-3"><el-button @click="refresh">刷新</el-button></div><el-table v-loading="loading" :data="nasAudits"><el-table-column label="时间" prop="occurredAt" min-width="180" /><el-table-column label="NAS ID" prop="nasDeviceId" width="100" /><el-table-column label="事件" prop="eventType" /><el-table-column label="协议" prop="protocol" width="110" /><el-table-column label="Secret 引用" prop="secretReference" min-width="160" /><el-table-column label="版本" prop="secretVersion" width="90" /><el-table-column label="管理员" prop="actorAdminUserId" width="110" /><el-table-column label="地址数" prop="addressCount" width="90" /></el-table></el-tab-pane>
        <el-tab-pane label="用户凭据审计" name="credentials"><el-table v-loading="loading" :data="credentialAudits"><el-table-column label="时间" prop="occurredAt" min-width="180" /><el-table-column label="AAA 用户 ID" prop="userId" width="120" /><el-table-column label="凭据类型" prop="credentialType" min-width="170" /><el-table-column label="版本" prop="credentialVersion" width="100" /><el-table-column label="管理员" prop="actorAdminUserId" width="120" /></el-table></el-tab-pane>
        <el-tab-pane label="认证配置审计" name="auth"><el-table v-loading="loading" :data="authAudits"><el-table-column label="时间" prop="occurredAt" min-width="180" /><el-table-column label="对象类型" prop="entityType" /><el-table-column label="对象 ID" prop="entityId" /><el-table-column label="版本" prop="entityVersion" /><el-table-column label="事件" prop="eventType" /><el-table-column label="管理员" prop="actorAdminUserId" width="120" /><el-table-column label="配置摘要" prop="contentSha256" min-width="220" /></el-table></el-tab-pane>
        <el-tab-pane label="CoA 任务复核" name="coa"><div class="flex justify-end mb-3"><el-button @click="refresh">刷新任务</el-button></div><el-table v-loading="loading" :data="coaTasks"><el-table-column label="任务 ID" prop="id" width="100" /><el-table-column label="NAS ID" prop="nasDeviceId" /><el-table-column label="会话 UUID" prop="sessionUuid" min-width="240" /><el-table-column label="操作" prop="requestType" /><el-table-column label="状态" prop="taskStatus" /><el-table-column label="创建时间" prop="createdAt" min-width="180" /><el-table-column label="复核" width="110"><template #default="{ row }"><el-button v-hasPermi="['aaa:coa-task-review:list']" link @click="showCoaHistory(row)">历史</el-button><el-button v-hasPermi="['aaa:coa-task-review:record']" link type="primary" @click="reviewCoa(row)">记录复核</el-button></template></el-table-column></el-table></el-tab-pane>
        <el-tab-pane label="动态授权复核" name="dynamic"><div class="flex justify-end mb-3"><el-button @click="refresh">刷新操作</el-button></div><el-table v-loading="loading" :data="dynamicOperations"><el-table-column label="操作 ID" prop="id" width="110" /><el-table-column label="Provider" prop="providerId" /><el-table-column label="NAS ID" prop="nasDeviceId" /><el-table-column label="会话 UUID" prop="sessionUuid" min-width="240" /><el-table-column label="操作状态" prop="operationState" /><el-table-column label="复核" width="110"><template #default="{ row }"><el-button v-hasPermi="['aaa:dynamic-auth-review:list']" link @click="showDynamicHistory(row)">历史</el-button><el-button v-hasPermi="['aaa:dynamic-auth-review:record']" link type="primary" @click="reviewDynamic(row)">记录复核</el-button></template></el-table-column></el-table></el-tab-pane>
        <el-tab-pane label="CoA 操作复核" name="coaOperations">
          <div class="flex justify-end mb-3"><el-button @click="refresh">刷新待复核操作</el-button></div>
          <el-alert title="该列表仅包含待人工复核的上游 CoA 出站操作。记录证据不会重发 NAS 命令，也不会把人工判断伪装成 NAS ACK/NAK。" type="warning" :closable="false" class="mb-3" />
          <el-table v-loading="loading" :data="coaOperations">
            <el-table-column label="操作 ID" prop="id" width="100" />
            <el-table-column label="操作状态" prop="operationState" width="150" />
            <el-table-column label="Provider" prop="providerId" min-width="140" />
            <el-table-column label="NAS ID" prop="nasDeviceId" width="90" />
            <el-table-column label="NAS 目的地址" min-width="170"><template #default="{ row }">{{ row.nasAddress }}:{{ row.nasPort }}</template></el-table-column>
            <el-table-column label="Session UUID" prop="sessionUuid" min-width="230" />
            <el-table-column label="发起时间" prop="dispatchIntentAt" min-width="180" />
            <el-table-column label="NAS Error-Cause" prop="nasErrorCause" width="130" />
            <el-table-column label="操作" fixed="right" width="270">
              <template #default="{ row }">
                <el-button v-hasPermi="['aaa:dynamic-auth-review:list']" link @click="showCoaOperationHistory(row)">历史</el-button>
                <el-button v-hasPermi="['aaa:dynamic-auth-review:record']" link type="primary" @click="openCoaOperationReview(row, 'record')">记录证据</el-button>
                <el-dropdown v-hasPermi="['aaa:dynamic-auth-review:record']" @command="command => handleCoaReviewCommand(row, command)">
                  <el-button link type="warning">结果对账</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="reconcile">核对已确认 ACK 的快照</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="批量 CoA 操作复核" name="coaBatchOperations">
          <div class="flex justify-end mb-3"><el-button @click="refresh">刷新待复核批次</el-button></div>
          <el-alert title="批次按 RFC 5176 单条 NAS 请求处理。这里仅查询 REVIEW_REQUIRED 批次并追加人工证据；不会重发 NAS 命令、伪造 ACK/NAK 或补发上游响应。" type="warning" :closable="false" class="mb-3" />
          <el-table v-loading="loading" :data="coaBatchOperations">
            <el-table-column label="批次 ID" prop="id" width="100" />
            <el-table-column label="操作类型" prop="operationType" width="120" />
            <el-table-column label="状态" prop="operationState" width="150" />
            <el-table-column label="Provider" prop="providerId" min-width="140" />
            <el-table-column label="NAS" min-width="180"><template #default="{ row }">{{ row.nasIdentity }} (#{{ row.nasDeviceId }})</template></el-table-column>
            <el-table-column label="目标数" min-width="90"><template #default="{ row }">{{ batchTargetCount(row) }}</template></el-table-column>
            <el-table-column label="发起时间" prop="dispatchIntentAt" min-width="180" />
            <el-table-column label="NAS ACK 证据时间" prop="nasAckConfirmedAt" min-width="180" />
            <el-table-column label="操作" fixed="right" width="180">
              <template #default="{ row }">
                <el-button v-hasPermi="['aaa:dynamic-auth-batch-review:list']" link @click="showBatchHistory(row)">历史/复核</el-button>
                <el-button v-hasPermi="['aaa:dynamic-auth-batch-review:record']" link type="primary" @click="openBatchReview(row)">记录证据</el-button>
                <el-button v-if="row.nasAckConfirmedAt && !row.localAckReconciled" v-hasPermi="['aaa:dynamic-auth-batch-review:record']" link type="warning" @click="openBatchReconciliation(row)">修复本地 Session</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="Accounting UNKNOWN 投递" name="accountingDelivery">
          <div class="flex justify-end gap-2 mb-3"><el-button @click="refresh">刷新 UNKNOWN 投递</el-button><el-button v-if="accountingDeliveryHasMore" :loading="accountingDeliveryLoadingMore" @click="loadMoreAccountingDeliveries">加载更多</el-button></div>
          <el-alert title="UNKNOWN 表示无法证明远端是否已处理。此工作台只查询 Attempt、追加人工证据，不会解除 Cursor 阻断、改写投递状态或重发 UDP 请求。" type="warning" :closable="false" class="mb-3" />
          <el-table v-loading="loading" :data="accountingUnknownDeliveries">
            <el-table-column label="投递 ID" prop="id" width="100" />
            <el-table-column label="Session UUID" prop="sessionUuid" min-width="230" />
            <el-table-column label="事件" prop="eventType" width="100" />
            <el-table-column label="目的类型" prop="destinationType" width="110" />
            <el-table-column label="投递状态" prop="deliveryState" width="130" />
            <el-table-column label="尝试次数" prop="attemptCount" width="100" />
            <el-table-column label="错误码" prop="lastErrorCode" min-width="220" />
            <el-table-column label="阻断事件 ID" prop="blockedEventId" width="120" />
            <el-table-column label="操作" fixed="right" width="180">
              <template #default="{ row }">
                <el-button v-hasPermi="['aaa:accounting-delivery-review:list']" link @click="showAccountingDeliveryHistory(row)">Attempt / 复核历史</el-button>
                <el-button v-hasPermi="['aaa:accounting-delivery-review:record']" link type="primary" @click="openAccountingDeliveryReview(row)">记录证据</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="额度续租 UNKNOWN" name="quotaRenewal">
          <div class="flex justify-end mb-3"><el-button @click="refresh">刷新待复核续租</el-button></div>
          <el-alert title="这里只记录人工调查证据，不代表 NAS 状态查询结果；不会确认 ACK/NAK、释放额度预留、解除 Session-generation claim 或重发 CoA。" type="warning" :closable="false" class="mb-3" />
          <el-table v-loading="loading" :data="quotaRenewalOperations">
            <el-table-column label="操作 ID" prop="id" width="100" />
            <el-table-column label="状态" prop="operationState" width="140" />
            <el-table-column label="Session ID" prop="sessionId" width="110" />
            <el-table-column label="Session UUID" prop="sessionUuid" min-width="230" />
            <el-table-column label="Generation" prop="sessionGeneration" width="110" />
            <el-table-column label="额度维度" prop="quotaDimension" width="140" />
            <el-table-column label="续租额度" prop="grantAmount" width="110" />
            <el-table-column label="NAS ID" prop="nasDeviceId" width="90" />
            <el-table-column label="发起时间" prop="dispatchIntentAt" min-width="180" />
            <el-table-column label="操作" fixed="right" width="160">
              <template #default="{ row }">
                <el-button v-hasPermi="['aaa:dynamic-auth-review:list']" link @click="showQuotaRenewalHistory(row)">历史</el-button>
                <el-button v-hasPermi="['aaa:dynamic-auth-review:record']" link type="primary" @click="openQuotaRenewalReview(row)">记录证据</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div class="flex justify-end mt-3"><el-button v-if="quotaRenewalHasMore" :loading="quotaRenewalLoadingMore" @click="loadMoreQuotaRenewals">加载更多</el-button></div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="batchHistoryVisible" title="批量 CoA 操作历史与复核" width="900px">
      <el-descriptions v-if="batchHistoryTarget" :column="2" border class="mb-3">
        <el-descriptions-item label="批次 ID">{{ batchHistoryTarget.id }}</el-descriptions-item>
        <el-descriptions-item label="操作">{{ batchHistoryTarget.operationType }}</el-descriptions-item>
        <el-descriptions-item label="NAS">{{ batchHistoryTarget.nasIdentity }} (#{{ batchHistoryTarget.nasDeviceId }})</el-descriptions-item>
        <el-descriptions-item label="状态">{{ batchHistoryTarget.operationState }}</el-descriptions-item>
        <el-descriptions-item label="NAS ACK 已确认">{{ batchHistoryTarget.nasAckConfirmedAt || '无' }}</el-descriptions-item>
        <el-descriptions-item label="传输交接">{{ batchHistoryTarget.transportHandoffAt || '无' }}</el-descriptions-item>
      </el-descriptions>
      <el-tabs>
        <el-tab-pane label="操作事件">
          <el-table :data="batchEvents">
            <el-table-column label="时间" prop="occurredAt" min-width="180" />
            <el-table-column label="事件" prop="eventType" min-width="220" />
            <el-table-column label="证据载荷" prop="payloadJson" min-width="300" show-overflow-tooltip />
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="目标 Session">
          <el-table :data="batchTargetSessions">
            <el-table-column label="Session ID" prop="sessionId" width="110" />
            <el-table-column label="Session UUID" prop="sessionUuid" min-width="250" />
            <el-table-column label="Generation" prop="sessionGeneration" width="110" />
            <el-table-column label="变更前快照" prop="previousSnapshotJson" min-width="220" show-overflow-tooltip />
            <el-table-column label="目标快照" prop="targetSnapshotJson" min-width="220" show-overflow-tooltip />
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="人工复核">
          <el-table :data="batchReviews">
            <el-table-column label="时间" prop="reviewedAt" min-width="180" />
            <el-table-column label="结论" prop="assessment" min-width="240" />
            <el-table-column label="管理员" prop="actorId" width="100" />
            <el-table-column label="说明" prop="note" min-width="180" />
            <el-table-column label="证据引用" prop="evidenceReference" min-width="180" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>
    <el-dialog v-model="batchReconcileVisible" title="基于 NAS ACK 证据修复本地批次" width="620px">
      <el-alert title="仅当后端已持久化验证过的 NAS ACK 时间戳时可执行。此操作只按原始 before/target 快照修复本地 Session 并释放批次占用；不会把批次状态改为 NAS_ACK，不会完成上游 Request Journal，也不会重发 NAS 命令。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="130px">
        <el-form-item label="复核说明"><el-input v-model="batchReconcileForm.note" type="textarea" maxlength="2000" show-word-limit /></el-form-item>
        <el-form-item label="独立证据引用"><el-input v-model="batchReconcileForm.evidenceReference" maxlength="512" show-word-limit /></el-form-item>
      </el-form>
      <template #footer><el-button @click="batchReconcileVisible = false">取消</el-button><el-button type="warning" :loading="batchReconcileSaving" @click="submitBatchReconciliation">确认修复本地状态</el-button></template>
    </el-dialog>
    <el-dialog v-model="batchReviewVisible" title="批量 CoA 人工复核" width="620px">
      <el-alert title="仅追加操作者证据。即使记录“确认 ACK”，也不会将批次状态改写为 NAS_ACK，不会修改 Session、不完成上游请求，也不会重发 NAS 命令。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="130px">
        <el-form-item label="证据结论">
          <el-select v-model="batchReviewForm.assessment" style="width:100%">
            <el-option label="确认存在 NAS ACK 证据" value="NAS_ACK_EVIDENCE_CONFIRMED" />
            <el-option label="确认存在 NAS NAK 证据" value="NAS_NAK_EVIDENCE_CONFIRMED" />
            <el-option label="结果仍未知" value="OUTCOME_UNKNOWN" />
            <el-option label="仅记录证据" value="EVIDENCE_RECORDED" />
            <el-option label="升级处理" value="ESCALATED" />
            <el-option label="ACK 已确认但本地提交待处理" value="LOCAL_ACK_COMMIT_REQUIRES_RECONCILIATION" />
          </el-select>
        </el-form-item>
        <el-form-item label="复核说明"><el-input v-model="batchReviewForm.note" type="textarea" maxlength="2000" show-word-limit /></el-form-item>
        <el-form-item label="证据引用"><el-input v-model="batchReviewForm.evidenceReference" maxlength="512" show-word-limit /></el-form-item>
      </el-form>
      <template #footer><el-button @click="batchReviewVisible = false">取消</el-button><el-button type="primary" :loading="batchReviewSaving" @click="submitBatchReview">保存证据</el-button></template>
    </el-dialog>
    <el-dialog v-model="accountingDeliveryHistoryVisible" title="Accounting UNKNOWN 投递历史" width="900px">
      <el-descriptions v-if="accountingDeliveryHistoryTarget" :column="2" border class="mb-3">
        <el-descriptions-item label="投递 ID">{{ accountingDeliveryHistoryTarget.id }}</el-descriptions-item>
        <el-descriptions-item label="Delivery UUID">{{ accountingDeliveryHistoryTarget.deliveryUuid }}</el-descriptions-item>
        <el-descriptions-item label="Session UUID">{{ accountingDeliveryHistoryTarget.sessionUuid }}</el-descriptions-item>
        <el-descriptions-item label="Session Generation">{{ accountingDeliveryHistoryTarget.sessionGeneration }}</el-descriptions-item>
        <el-descriptions-item label="目标端点">{{ accountingDeliveryHistoryTarget.endpointHost || '—' }}:{{ accountingDeliveryHistoryTarget.endpointPort || '—' }}</el-descriptions-item>
        <el-descriptions-item label="最近错误">{{ accountingDeliveryHistoryTarget.lastErrorCode || '—' }}</el-descriptions-item>
      </el-descriptions>
      <el-tabs>
        <el-tab-pane label="投递 Attempt">
          <el-table :data="accountingDeliveryAttempts">
            <el-table-column label="次数" prop="attemptNumber" width="80" />
            <el-table-column label="状态" prop="attemptState" width="150" />
            <el-table-column label="开始时间" prop="startedAt" min-width="180" />
            <el-table-column label="完成时间" prop="completedAt" min-width="180" />
            <el-table-column label="响应码" prop="responseCode" width="120" />
            <el-table-column label="错误码" prop="errorCode" min-width="200" />
            <el-table-column label="响应认证器有效" prop="responseAuthenticatorValid" width="150" />
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="人工复核证据">
          <el-table :data="accountingDeliveryReviews">
            <el-table-column label="时间" prop="reviewedAt" min-width="180" />
            <el-table-column label="结论" prop="assessment" min-width="240" />
            <el-table-column label="管理员" prop="actorId" width="100" />
            <el-table-column label="说明" prop="note" min-width="180" show-overflow-tooltip />
            <el-table-column label="证据引用" prop="evidenceReference" min-width="180" show-overflow-tooltip />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>
    <el-dialog v-model="accountingDeliveryReviewVisible" title="Accounting UNKNOWN 人工复核" width="620px">
      <el-alert title="本操作只追加证据记录。即使选择“已记录远端回执证据”，也不会将 UNKNOWN 改写为成功，不会解除 Session-Destination Cursor 阻断，也不会重发 Accounting 请求。后续恢复必须由独立可验证证据和专门恢复流程完成。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="140px">
        <el-form-item label="证据结论">
          <el-select v-model="accountingDeliveryReviewForm.assessment" style="width:100%">
            <el-option label="结果仍未知" value="OUTCOME_STILL_UNKNOWN" />
            <el-option label="已记录远端回执证据" value="REMOTE_RECEIPT_EVIDENCE_RECORDED" />
            <el-option label="升级处理" value="ESCALATED" />
          </el-select>
        </el-form-item>
        <el-form-item label="复核说明"><el-input v-model="accountingDeliveryReviewForm.note" type="textarea" maxlength="2000" show-word-limit /></el-form-item>
        <el-form-item label="独立证据引用"><el-input v-model="accountingDeliveryReviewForm.evidenceReference" maxlength="512" show-word-limit /></el-form-item>
      </el-form>
      <template #footer><el-button @click="accountingDeliveryReviewVisible = false">取消</el-button><el-button type="primary" :loading="accountingDeliveryReviewSaving" @click="submitAccountingDeliveryReview">追加复核证据</el-button></template>
    </el-dialog>
    <el-dialog v-model="coaHistoryVisible" title="CoA 操作复核历史" width="820px">
      <el-table :data="coaReviewHistory">
        <el-table-column label="复核时间" prop="reviewedAt" min-width="180" />
        <el-table-column label="复核结论" prop="assessment" width="210" />
        <el-table-column label="观察时间" prop="observedAt" min-width="180" />
        <el-table-column label="管理员" prop="actorId" width="100" />
        <el-table-column label="说明" prop="note" min-width="180" show-overflow-tooltip />
        <el-table-column label="证据引用" prop="evidenceReference" min-width="160" show-overflow-tooltip />
      </el-table>
    </el-dialog>
    <el-dialog v-model="coaReviewVisible" title="CoA 操作审查与对账" width="600px">
      <el-alert v-if="coaReviewMode === 'record'" title="仅追加人工审查证据，不改变操作状态、不发出 NAS 报文。" type="info" :closable="false" class="mb-3" />
      <el-alert v-else-if="coaReviewMode === 'reconcile'" title="仅在 NAS ACK 已被可靠记录、但本地快照提交失败时使用。服务端会校验 ACK 事件并执行精确快照 CAS。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="120px">
        <el-form-item v-if="coaReviewMode === 'record'" label="审查结论">
          <el-select v-model="coaReviewForm.assessment" style="width: 100%">
            <el-option label="人工报告：确认 NAS 已变更（仅记录）" value="NAS_CHANGE_CONFIRMED" />
            <el-option label="人工报告：未确认变更（仅记录）" value="NAS_CHANGE_NOT_CONFIRMED" />
            <el-option label="仅记录证据" value="EVIDENCE_RECORDED" />
            <el-option label="升级处理" value="ESCALATED" />
          </el-select>
        </el-form-item>
        <el-form-item label="复核说明"><el-input v-model="coaReviewForm.note" type="textarea" maxlength="2000" show-word-limit /></el-form-item>
        <el-form-item label="证据引用"><el-input v-model="coaReviewForm.evidenceReference" maxlength="512" show-word-limit /></el-form-item>
      </el-form>
      <template #footer><el-button @click="coaReviewVisible = false">取消</el-button><el-button type="primary" :loading="coaReviewSaving" @click="submitCoaOperationReview">提交审查</el-button></template>
    </el-dialog>
    <el-dialog v-model="historyVisible" title="人工复核历史" width="760px">
      <el-table :data="reviewHistory">
        <el-table-column label="复核时间" prop="reviewedAt" min-width="180" />
        <el-table-column label="复核结论" prop="disposition" width="170" />
        <el-table-column label="管理员" prop="actorId" width="100" />
        <el-table-column label="说明" prop="note" min-width="180" show-overflow-tooltip />
        <el-table-column label="证据引用" prop="evidenceReference" min-width="160" show-overflow-tooltip />
      </el-table>
    </el-dialog>
    <el-dialog v-model="reviewVisible" title="记录人工复核" width="560px">
      <el-alert title="复核仅记录审查结论与证据，不会重试 CoA、改变 NAS 状态或改写 RADIUS 会话。" type="info" :closable="false" class="mb-3" />
      <el-form label-width="110px"><el-form-item label="复核结论"><el-select v-model="reviewForm.disposition" style="width: 100%"><el-option label="已确认 ACK" value="ACKNOWLEDGED" /><el-option label="升级处理" value="ESCALATED" /><el-option label="已记录证据" value="EVIDENCE_RECORDED" /></el-select></el-form-item><el-form-item label="复核说明"><el-input v-model="reviewForm.note" type="textarea" maxlength="2000" /></el-form-item><el-form-item label="证据引用"><el-input v-model="reviewForm.evidenceReference" maxlength="512" /></el-form-item></el-form>
      <template #footer><el-button @click="reviewVisible = false">取消</el-button><el-button type="primary" @click="submitReview">保存复核</el-button></template>
    </el-dialog>
    <el-dialog v-model="quotaRenewalHistoryVisible" title="额度续租 UNKNOWN 复核历史" width="820px">
      <el-descriptions v-if="quotaRenewalHistoryTarget" :column="2" border class="mb-3">
        <el-descriptions-item label="操作 ID">{{ quotaRenewalHistoryTarget.id }}</el-descriptions-item>
        <el-descriptions-item label="操作状态">{{ quotaRenewalHistoryTarget.operationState }}</el-descriptions-item>
        <el-descriptions-item label="Session UUID">{{ quotaRenewalHistoryTarget.sessionUuid }}</el-descriptions-item>
        <el-descriptions-item label="Session Generation">{{ quotaRenewalHistoryTarget.sessionGeneration }}</el-descriptions-item>
        <el-descriptions-item label="NAS 交接时间">{{ quotaRenewalHistoryTarget.transportHandoffAt || '未知' }}</el-descriptions-item>
        <el-descriptions-item label="下次复核时间">{{ quotaRenewalHistoryTarget.nextReconcileAt || '—' }}</el-descriptions-item>
      </el-descriptions>
      <el-alert title="管理员记录是审计线索，不是可信 NAS 事实；此页面没有终态裁决能力。" type="warning" :closable="false" class="mb-3" />
      <el-table :data="quotaRenewalReviews">
        <el-table-column label="时间" prop="reviewedAt" min-width="180" />
        <el-table-column label="记录类型" prop="assessment" width="190" />
        <el-table-column label="管理员" prop="actorId" width="100" />
        <el-table-column label="说明" prop="note" min-width="180" show-overflow-tooltip />
        <el-table-column label="证据引用" prop="evidenceReference" min-width="180" show-overflow-tooltip />
      </el-table>
    </el-dialog>
    <el-dialog v-model="quotaRenewalReviewVisible" title="追加额度续租调查证据" width="620px">
      <el-alert title="本操作只追加审计证据。不能据此把 UNKNOWN 改成 ACK/NAK，不能释放额度，也不能再次发送原 CoA。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="130px">
        <el-form-item label="记录类型">
          <el-select v-model="quotaRenewalReviewForm.assessment" style="width:100%">
            <el-option label="结果仍未知" value="OUTCOME_STILL_UNKNOWN" />
            <el-option label="追加调查证据" value="EVIDENCE_RECORDED" />
            <el-option label="升级处理" value="ESCALATED" />
          </el-select>
        </el-form-item>
        <el-form-item label="调查说明"><el-input v-model="quotaRenewalReviewForm.note" type="textarea" maxlength="2000" show-word-limit /></el-form-item>
        <el-form-item label="证据引用"><el-input v-model="quotaRenewalReviewForm.evidenceReference" maxlength="512" show-word-limit /></el-form-item>
      </el-form>
      <template #footer><el-button @click="quotaRenewalReviewVisible = false">取消</el-button><el-button type="primary" :loading="quotaRenewalReviewSaving" @click="submitQuotaRenewalReview">追加证据</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { listUnknownAccountingDeliveries, getUnknownAccountingDeliveryAttempts, getUnknownAccountingDeliveryReviews, recordUnknownAccountingDeliveryReview, type AccountingDeliveryReviewAssessment, listAuthConfigurationAudit, listDynamicAuthorizationOperations, listNasSecurityAudit, listUserCredentialAudit, listCoaTasks, recordCoaTaskReview, recordDynamicAuthorizationReview, getCoaTaskReviewHistory, getDynamicAuthorizationReviewHistory, listDynamicAuthorizationCoaOperations, getDynamicAuthorizationCoaReviewHistory, recordDynamicAuthorizationCoaReview, reconcileAcknowledgedCoaSnapshot, listDynamicAuthorizationBatchOperations, getDynamicAuthorizationBatchHistory, getDynamicAuthorizationBatchReviews, recordDynamicAuthorizationBatchReview, reconcileDynamicAuthorizationBatchAckLocally, type DynamicAuthorizationCoaAssessment, type DynamicAuthorizationBatchAssessment, listQuotaRenewalUnknownOperations, getQuotaRenewalReviewHistory, recordQuotaRenewalReview, type QuotaRenewalReviewAssessment } from '@/api/aaa';

const activeTab = ref('nas');
const loading = ref(false);
const nasAudits = ref<any[]>([]), credentialAudits = ref<any[]>([]), authAudits = ref<any[]>([]), coaTasks = ref<any[]>([]), dynamicOperations = ref<any[]>([]), coaOperations = ref<any[]>([]);

const quotaRenewalOperations = ref<any[]>([]);
const quotaRenewalHasMore = ref(false);
const quotaRenewalLoadingMore = ref(false);
const quotaRenewalHistoryVisible = ref(false);
const quotaRenewalHistoryTarget = ref<any>();
const quotaRenewalReviews = ref<any[]>([]);
const quotaRenewalReviewVisible = ref(false);
const quotaRenewalReviewSaving = ref(false);
const quotaRenewalReviewTarget = ref<any>();
const quotaRenewalReviewForm = reactive({
  reviewUuid: '',
  assessment: 'OUTCOME_STILL_UNKNOWN' as QuotaRenewalReviewAssessment,
  note: '',
  evidenceReference: ''
});

const accountingUnknownDeliveries = ref<any[]>([]);
const accountingDeliveryHasMore = ref(false);
const accountingDeliveryLoadingMore = ref(false);
const accountingDeliveryHistoryVisible = ref(false);
const accountingDeliveryHistoryTarget = ref<any>();
const accountingDeliveryAttempts = ref<any[]>([]);
const accountingDeliveryReviews = ref<any[]>([]);
const accountingDeliveryReviewVisible = ref(false);
const accountingDeliveryReviewSaving = ref(false);
const accountingDeliveryReviewTarget = ref<any>();
const accountingDeliveryReviewForm = reactive({
  reviewUuid: '',
  assessment: 'OUTCOME_STILL_UNKNOWN' as AccountingDeliveryReviewAssessment,
  note: '',
  evidenceReference: ''
});

const coaBatchOperations = ref<any[]>([]);
const batchHistoryVisible = ref(false);
const batchHistoryTarget = ref<any>();
const batchEvents = ref<any[]>([]);
const batchTargetSessions = ref<any[]>([]);
const batchReviews = ref<any[]>([]);
const batchReviewVisible = ref(false);
const batchReconcileVisible = ref(false);
const batchReconcileSaving = ref(false);
const batchReconcileTarget = ref<any>();
const batchReconcileForm = reactive({ reviewUuid: '', note: '', evidenceReference: '' });

const batchReviewSaving = ref(false);
const batchReviewTarget = ref<any>();
const batchReviewForm = reactive({
  reviewUuid: '',
  assessment: 'EVIDENCE_RECORDED' as DynamicAuthorizationBatchAssessment,
  note: '',
  evidenceReference: ''
});
const coaHistoryVisible = ref(false);
const coaReviewVisible = ref(false);
const coaReviewSaving = ref(false);
const coaReviewHistory = ref<any[]>([]);
const coaReviewTarget = ref<any>();
const coaReviewMode = ref<'record' | 'reconcile'>('record');
const coaReviewForm = reactive({
  reviewUuid: '',
  assessment: 'EVIDENCE_RECORDED' as DynamicAuthorizationCoaAssessment,
  note: '',
  evidenceReference: ''
});
const reviewVisible = ref(false);
const historyVisible = ref(false);
const reviewHistory = ref<any[]>([]);
const reviewTarget = ref<{ kind: 'coa' | 'dynamic'; id: number }>();
const reviewForm = reactive({ reviewUuid: '', disposition: 'ACKNOWLEDGED', note: '', evidenceReference: '' });
async function refresh() {
  loading.value = true;
  try {
    const res = activeTab.value === 'nas' ? await listNasSecurityAudit() :
      activeTab.value === 'credentials' ? await listUserCredentialAudit() :
      activeTab.value === 'auth' ? await listAuthConfigurationAudit() :
      activeTab.value === 'coa' ? await listCoaTasks() :
      activeTab.value === 'coaOperations' ? await listDynamicAuthorizationCoaOperations() :
      activeTab.value === 'accountingDelivery' ? await listUnknownAccountingDeliveries() :
      activeTab.value === 'quotaRenewal' ? await listQuotaRenewalUnknownOperations() :
      activeTab.value === 'coaBatchOperations' ? await listDynamicAuthorizationBatchOperations() :
      activeTab.value === 'dynamic' ? await listDynamicAuthorizationOperations() : await listNasSecurityAudit();
    if (activeTab.value === 'nas') nasAudits.value = res.data ?? [];
    if (activeTab.value === 'credentials') credentialAudits.value = res.data ?? [];
    if (activeTab.value === 'auth') authAudits.value = res.data ?? [];
    if (activeTab.value === 'coa') coaTasks.value = res.data ?? [];
    if (activeTab.value === 'dynamic') dynamicOperations.value = res.data ?? [];
    if (activeTab.value === 'coaOperations') coaOperations.value = res.data ?? [];
    if (activeTab.value === 'coaBatchOperations') coaBatchOperations.value = res.data ?? [];
    if (activeTab.value === 'accountingDelivery') accountingUnknownDeliveries.value = res.data ?? [];
    if (activeTab.value === 'quotaRenewal') quotaRenewalOperations.value = res.data ?? [];
    if (activeTab.value === 'quotaRenewal') quotaRenewalHasMore.value = quotaRenewalOperations.value.length === 50;
    if (activeTab.value === 'accountingDelivery') accountingDeliveryHasMore.value = accountingUnknownDeliveries.value.length === 50;
  } finally { loading.value = false; }
}
async function loadMoreAccountingDeliveries() {
  const rows = accountingUnknownDeliveries.value;
  if (!rows.length || !accountingDeliveryHasMore.value) return;
  accountingDeliveryLoadingMore.value = true;
  try {
    const lastId = rows[rows.length - 1].id;
    const res = await listUnknownAccountingDeliveries(lastId, 50);
    const nextRows = res.data ?? [];
    accountingUnknownDeliveries.value = [...rows, ...nextRows];
    accountingDeliveryHasMore.value = nextRows.length === 50;
  } finally {
    accountingDeliveryLoadingMore.value = false;
  }
}
async function showAccountingDeliveryHistory(row: any) {
  accountingDeliveryHistoryTarget.value = row;
  const [attempts, reviews] = await Promise.all([
    getUnknownAccountingDeliveryAttempts(row.id),
    getUnknownAccountingDeliveryReviews(row.id)
  ]);
  accountingDeliveryAttempts.value = attempts.data ?? [];
  accountingDeliveryReviews.value = reviews.data ?? [];
  accountingDeliveryHistoryVisible.value = true;
}
function openAccountingDeliveryReview(row: any) {
  accountingDeliveryReviewTarget.value = row;
  Object.assign(accountingDeliveryReviewForm, {
    reviewUuid: crypto.randomUUID(),
    assessment: 'OUTCOME_STILL_UNKNOWN',
    note: '',
    evidenceReference: ''
  });
  accountingDeliveryReviewVisible.value = true;
}
async function submitAccountingDeliveryReview() {
  const target = accountingDeliveryReviewTarget.value;
  if (!target) return;
  if (accountingDeliveryReviewForm.assessment === 'REMOTE_RECEIPT_EVIDENCE_RECORDED'
    && (!accountingDeliveryReviewForm.note.trim() || !accountingDeliveryReviewForm.evidenceReference.trim())) {
    ElMessage.warning('记录远端回执证据时必须填写说明和独立证据引用');
    return;
  }
  accountingDeliveryReviewSaving.value = true;
  try {
    await recordUnknownAccountingDeliveryReview(target.id, {
      reviewUuid: accountingDeliveryReviewForm.reviewUuid,
      assessment: accountingDeliveryReviewForm.assessment,
      note: accountingDeliveryReviewForm.note || undefined,
      evidenceReference: accountingDeliveryReviewForm.evidenceReference || undefined
    });
    ElMessage.success('Accounting UNKNOWN 复核证据已追加；投递状态和 Cursor 保持不变');
    accountingDeliveryReviewVisible.value = false;
    await refresh();
  } finally {
    accountingDeliveryReviewSaving.value = false;
  }
}
async function showCoaHistory(row: any) { const res = await getCoaTaskReviewHistory(row.id); reviewHistory.value = res.data ?? []; historyVisible.value = true; }
async function showDynamicHistory(row: any) { const res = await getDynamicAuthorizationReviewHistory(row.id); reviewHistory.value = res.data ?? []; historyVisible.value = true; }
function openReview(kind: 'coa' | 'dynamic', id: number) { reviewTarget.value = { kind, id }; Object.assign(reviewForm, { reviewUuid: crypto.randomUUID(), disposition: 'ACKNOWLEDGED', note: '', evidenceReference: '' }); reviewVisible.value = true; }
function reviewCoa(row: any) { openReview('coa', row.id); }
function reviewDynamic(row: any) { openReview('dynamic', row.id); }
async function showCoaOperationHistory(row: any) {
  const res = await getDynamicAuthorizationCoaReviewHistory(row.id);
  coaReviewHistory.value = res.data ?? [];
  coaHistoryVisible.value = true;
}
function handleCoaReviewCommand(row: any, command: string) {
  if (command === 'reconcile') openCoaOperationReview(row, 'reconcile');
}
function openCoaOperationReview(row: any, mode: 'record' | 'reconcile') {
  coaReviewTarget.value = row;
  coaReviewMode.value = mode;
  Object.assign(coaReviewForm, {
    reviewUuid: crypto.randomUUID(),
    assessment: 'EVIDENCE_RECORDED',
    note: '',
    evidenceReference: ''
  });
  coaReviewVisible.value = true;
}
async function submitCoaOperationReview() {
  const target = coaReviewTarget.value;
  if (!target) return;
  if (coaReviewMode.value !== 'record' && (!coaReviewForm.note.trim() || !coaReviewForm.evidenceReference.trim())) {
    ElMessage.warning('结果对账必须填写审查说明和证据引用');
    return;
  }
  coaReviewSaving.value = true;
  try {
    if (coaReviewMode.value === 'record') {
      await recordDynamicAuthorizationCoaReview(target.id, {
        reviewUuid: coaReviewForm.reviewUuid,
        assessment: coaReviewForm.assessment,
        note: coaReviewForm.note || undefined,
        evidenceReference: coaReviewForm.evidenceReference || undefined
      });
    } else if (coaReviewMode.value === 'reconcile') {
      await reconcileAcknowledgedCoaSnapshot(target.id, {
        reviewUuid: coaReviewForm.reviewUuid,
        note: coaReviewForm.note || undefined,
        evidenceReference: coaReviewForm.evidenceReference || undefined
      });
    }
    ElMessage.success('CoA 审查记录已保存');
    coaReviewVisible.value = false;
    await refresh();
  } finally { coaReviewSaving.value = false; }
}

function batchTargetCount(row: any) {
  try { return JSON.parse(row.targetSessionsJson || '[]').length; } catch { return '—'; }
}
async function showBatchHistory(row: any) {
  batchHistoryTarget.value = row;
  const [events, reviews] = await Promise.all([
    getDynamicAuthorizationBatchHistory(row.id),
    getDynamicAuthorizationBatchReviews(row.id)
  ]);
  batchEvents.value = events.data ?? [];
  try { batchTargetSessions.value = JSON.parse(row.targetSessionsJson || '[]'); } catch { batchTargetSessions.value = []; }
  batchReviews.value = reviews.data ?? [];
  batchHistoryVisible.value = true;
}
function openBatchReconciliation(row: any) {
  batchReconcileTarget.value = row;
  Object.assign(batchReconcileForm, { reviewUuid: crypto.randomUUID(), note: '', evidenceReference: '' });
  batchReconcileVisible.value = true;
}
async function submitBatchReconciliation() {
  if (!batchReconcileTarget.value) return;
  if (!batchReconcileForm.note.trim() || !batchReconcileForm.evidenceReference.trim()) {
    ElMessage.warning('本地状态修复必须填写说明和独立证据引用');
    return;
  }
  batchReconcileSaving.value = true;
  try {
    await reconcileDynamicAuthorizationBatchAckLocally(batchReconcileTarget.value.id, {
      reviewUuid: batchReconcileForm.reviewUuid,
      note: batchReconcileForm.note,
      evidenceReference: batchReconcileForm.evidenceReference
    });
    ElMessage.success('本地 Session 状态已按已验证的 NAS ACK 证据修复；上游请求仍保持待复核');
    batchReconcileVisible.value = false;
    await refresh();
  } finally { batchReconcileSaving.value = false; }
}
function openBatchReview(row: any) {
  batchReviewTarget.value = row;
  Object.assign(batchReviewForm, {
    reviewUuid: crypto.randomUUID(),
    assessment: 'EVIDENCE_RECORDED',
    note: '',
    evidenceReference: ''
  });
  batchReviewVisible.value = true;
}
async function submitBatchReview() {
  if (!batchReviewTarget.value) return;
  batchReviewSaving.value = true;
  try {
    await recordDynamicAuthorizationBatchReview(batchReviewTarget.value.id, {
      reviewUuid: batchReviewForm.reviewUuid,
      assessment: batchReviewForm.assessment,
      note: batchReviewForm.note || undefined,
      evidenceReference: batchReviewForm.evidenceReference || undefined
    });
    ElMessage.success('批量 CoA 人工证据已追加');
    batchReviewVisible.value = false;
    await refresh();
  } finally { batchReviewSaving.value = false; }
}
async function submitReview() {
  if (!reviewTarget.value) return;
  const payload = { ...reviewForm };
  if (reviewTarget.value.kind === 'coa') await recordCoaTaskReview(reviewTarget.value.id, payload);
  else await recordDynamicAuthorizationReview(reviewTarget.value.id, payload);
  ElMessage.success('人工复核记录已保存'); reviewVisible.value = false; await refresh();
}
async function loadMoreQuotaRenewals() {
  const rows = quotaRenewalOperations.value;
  if (!rows.length || !quotaRenewalHasMore.value) return;
  quotaRenewalLoadingMore.value = true;
  try {
    const res = await listQuotaRenewalUnknownOperations(rows[rows.length - 1].id, 50);
    const nextRows = res.data ?? [];
    quotaRenewalOperations.value = [...rows, ...nextRows];
    quotaRenewalHasMore.value = nextRows.length === 50;
  } finally { quotaRenewalLoadingMore.value = false; }
}
async function showQuotaRenewalHistory(row: any) {
  quotaRenewalHistoryTarget.value = row;
  const res = await getQuotaRenewalReviewHistory(row.id);
  quotaRenewalReviews.value = res.data ?? [];
  quotaRenewalHistoryVisible.value = true;
}
function openQuotaRenewalReview(row: any) {
  quotaRenewalReviewTarget.value = row;
  Object.assign(quotaRenewalReviewForm, {
    reviewUuid: crypto.randomUUID(),
    assessment: 'OUTCOME_STILL_UNKNOWN',
    note: '',
    evidenceReference: ''
  });
  quotaRenewalReviewVisible.value = true;
}
async function submitQuotaRenewalReview() {
  const target = quotaRenewalReviewTarget.value;
  if (!target) return;
  if (quotaRenewalReviewForm.assessment === 'EVIDENCE_RECORDED'
    && (!quotaRenewalReviewForm.note.trim() || !quotaRenewalReviewForm.evidenceReference.trim())) {
    ElMessage.warning('追加调查证据必须填写说明和证据引用');
    return;
  }
  if (quotaRenewalReviewForm.assessment === 'ESCALATED' && !quotaRenewalReviewForm.note.trim()) {
    ElMessage.warning('升级处理必须填写说明');
    return;
  }
  quotaRenewalReviewSaving.value = true;
  try {
    await recordQuotaRenewalReview(target.id, {
      reviewUuid: quotaRenewalReviewForm.reviewUuid,
      assessment: quotaRenewalReviewForm.assessment,
      note: quotaRenewalReviewForm.note || undefined,
      evidenceReference: quotaRenewalReviewForm.evidenceReference || undefined
    });
    ElMessage.success('额度续租调查证据已追加；UNKNOWN 状态与额度预留保持不变');
    quotaRenewalReviewVisible.value = false;
    await refresh();
  } finally { quotaRenewalReviewSaving.value = false; }
}

onMounted(refresh);
</script>
