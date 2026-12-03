<template>
  <div class="p-2 app-container">
    <el-card shadow="never">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-lg font-semibold">RADIUS 会话与计费运营</div>
          <div class="mt-1 text-xs text-gray-500">仅展示当前租户已持久化的 RADIUS Session、Accounting Event 和 Usage Fact；不根据 Portal 状态或缺失话单推断在线/下线。</div>
        </div>
        <el-button :loading="loading" @click="load">刷新</el-button>
      </div>

      <el-form :inline="true" :model="filters" class="mb-2">
        <el-form-item label="NAS Identity">
          <el-input v-model="filters.nasIdentity" clearable placeholder="精确匹配 NAS" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="用户名">
          <el-input v-model="filters.userName" clearable placeholder="精确匹配 User-Name" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="Acct-Session-Id">
          <el-input v-model="filters.acctSessionId" clearable placeholder="精确匹配会话 ID" @keyup.enter="search" />
        </el-form-item>
        <el-form-item v-if="activeTab !== 'sessions'" label="Accounting 时间范围">
          <el-date-picker v-model="timeRange" type="datetimerange" value-format="YYYY-MM-DDTHH:mm:ssZ" range-separator="至" start-placeholder="开始时间" end-placeholder="结束时间" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-tabs v-model="activeTab" @tab-change="onTabChange">
        <el-tab-pane v-if="checkPermi(['aaa:session:list'])" label="在线 / 历史会话" name="sessions">
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <el-select v-model="sessionState" clearable placeholder="全部会话状态" style="width: 160px" @change="search">
              <el-option label="在线 OPEN" value="OPEN" />
              <el-option label="已关闭 CLOSED" value="CLOSED" />
            </el-select>
            <el-tag type="info">记录数：{{ total }}</el-tag>
          </div>
          <el-table v-loading="loading" :data="sessions" row-key="id" stripe>
            <el-table-column label="用户" min-width="150">
              <template #default="{ row }">{{ row.userName || '-' }}</template>
            </el-table-column>
            <el-table-column label="NAS" prop="nasIdentity" min-width="150" />
            <el-table-column label="Acct-Session-Id" prop="acctSessionId" min-width="180" show-overflow-tooltip />
            <el-table-column label="Generation" prop="sessionGeneration" width="105" />
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <el-tag :type="row.sessionState === 'OPEN' ? 'success' : 'info'">{{ row.sessionState }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="生命周期" prop="lifecycleStatus" width="130" />
            <el-table-column label="Calling-Station-Id" prop="callingStationId" min-width="150" />
            <el-table-column label="NAS-Port" prop="nasPort" width="100" />
            <el-table-column label="开始时间" min-width="180"><template #default="{ row }">{{ formatTime(row.startedAt) }}</template></el-table-column>
            <el-table-column label="最近话单" min-width="180"><template #default="{ row }">{{ formatTime(row.lastAccountingAt) }}</template></el-table-column>
            <el-table-column label="结束时间" min-width="180"><template #default="{ row }">{{ formatTime(row.stoppedAt) }}</template></el-table-column>
            <el-table-column label="上行" min-width="120"><template #default="{ row }">{{ formatBytes(row.inputOctets) }}</template></el-table-column>
            <el-table-column label="下行" min-width="120"><template #default="{ row }">{{ formatBytes(row.outputOctets) }}</template></el-table-column>
            <el-table-column label="在线秒数" prop="sessionTimeSeconds" width="110" />
            <el-table-column label="Terminate-Cause" prop="terminateCause" width="145" />
          </el-table>
        </el-tab-pane>

        <el-tab-pane v-if="checkPermi(['aaa:accounting:event:list'])" label="Accounting 事件记录" name="events">
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <el-select v-model="eventType" clearable placeholder="全部事件类型" style="width: 160px" @change="search">
              <el-option v-for="item in eventTypes" :key="item" :label="item" :value="item" />
            </el-select>
            <el-input v-model="projectionStatus" clearable placeholder="投影状态精确筛选" style="width: 190px" @keyup.enter="search" />
            <el-tag type="info">记录数：{{ total }}</el-tag>
          </div>
          <el-table v-loading="loading" :data="events" row-key="id" stripe>
            <el-table-column label="事件时间" min-width="180"><template #default="{ row }">{{ formatTime(row.occurredAt) }}</template></el-table-column>
            <el-table-column label="接收时间" min-width="180"><template #default="{ row }">{{ formatTime(row.receivedAt) }}</template></el-table-column>
            <el-table-column label="NAS" prop="nasIdentity" min-width="150" />
            <el-table-column label="事件" prop="eventType" width="110" />
            <el-table-column label="投影状态" prop="projectionStatus" min-width="150" />
            <el-table-column label="用户" prop="userName" min-width="130" />
            <el-table-column label="Acct-Session-Id" prop="acctSessionId" min-width="170" show-overflow-tooltip />
            <el-table-column label="Session ID" prop="sessionId" width="105" />
            <el-table-column label="Generation" prop="sessionGeneration" width="110" />
            <el-table-column label="Status-Type" prop="acctStatusType" width="110" />
            <el-table-column label="上行累计" min-width="125"><template #default="{ row }">{{ formatBytes(row.inputOctets) }}</template></el-table-column>
            <el-table-column label="下行累计" min-width="125"><template #default="{ row }">{{ formatBytes(row.outputOctets) }}</template></el-table-column>
            <el-table-column label="Session-Time" prop="sessionTimeSeconds" width="120" />
            <el-table-column label="Terminate-Cause" prop="terminateCause" width="145" />
          </el-table>
        </el-tab-pane>

        <el-tab-pane v-if="checkPermi(['aaa:accounting:usage:list'])" label="Usage Fact 计量" name="usage">
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <el-select v-model="qualityStatus" clearable placeholder="全部质量状态" style="width: 180px" @change="search">
              <el-option label="READY 可计费" value="READY" />
              <el-option label="BASELINE_ONLY 仅基线" value="BASELINE_ONLY" />
              <el-option label="REVIEW_REQUIRED 待复核" value="REVIEW_REQUIRED" />
            </el-select>
            <el-tag type="info">记录数：{{ total }}</el-tag>
          </div>
          <el-alert title="只有 READY Usage Fact 可进入 Rating。BASELINE_ONLY 和 REVIEW_REQUIRED 不会被页面转换为零流量或可计费事实。" type="warning" :closable="false" class="mb-3" />
          <el-table v-loading="loading" :data="usageFacts" row-key="id" stripe>
            <el-table-column label="事件时间" min-width="180"><template #default="{ row }">{{ formatTime(row.occurredAt) }}</template></el-table-column>
            <el-table-column label="NAS" prop="nasIdentity" min-width="145" />
            <el-table-column label="用户" prop="userName" min-width="130" />
            <el-table-column label="Acct-Session-Id" prop="acctSessionId" min-width="160" show-overflow-tooltip />
            <el-table-column label="事件" prop="eventType" width="100" />
            <el-table-column label="质量状态" width="160">
              <template #default="{ row }">
                <el-tag :type="row.qualityStatus === 'READY' ? 'success' : row.qualityStatus === 'REVIEW_REQUIRED' ? 'danger' : 'info'">{{ row.qualityStatus }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="上行增量" min-width="125"><template #default="{ row }">{{ formatBytes(row.inputOctetsDelta) }}</template></el-table-column>
            <el-table-column label="下行增量" min-width="125"><template #default="{ row }">{{ formatBytes(row.outputOctetsDelta) }}</template></el-table-column>
            <el-table-column label="在线时长增量" prop="sessionTimeSecondsDelta" width="130" />
            <el-table-column label="异常掩码" width="110">
              <template #default="{ row }"><el-tooltip :content="anomalyLabel(row.counterAnomalyMask)"><span>{{ row.counterAnomalyMask }} / 0x{{ row.counterAnomalyMask.toString(16).padStart(2, '0') }}</span></el-tooltip></template>
            </el-table-column>
            <el-table-column label="Session ID" prop="sessionId" width="105" />
            <el-table-column label="Generation" prop="sessionGeneration" width="110" />
          </el-table>
        </el-tab-pane>
      </el-tabs>

      <div class="mt-3 flex justify-end">
        <el-pagination v-model:current-page="page" v-model:page-size="size" :page-sizes="[20, 50, 100]" :total="total" layout="total, sizes, prev, pager, next, jumper" @current-change="load" @size-change="onSizeChange" />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { checkPermi } from '@/utils/permission';
import {
  listRadiusAccountingEvents, listRadiusSessions, listRadiusUsageFacts,
  type RadiusAccountingEventAdmin, type RadiusSessionAdmin, type RadiusUsageFactAdmin
} from '@/api/aaa';

const loading = ref(false);
const activeTab = ref<'sessions' | 'events' | 'usage'>(checkPermi(['aaa:session:list']) ? 'sessions' : checkPermi(['aaa:accounting:event:list']) ? 'events' : 'usage');
const filters = reactive({ nasIdentity: '', userName: '', acctSessionId: '' });
function defaultTimeRange() {
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
  return [start.toISOString().replace(/\.\d{3}Z$/, 'Z'), end.toISOString().replace(/\.\d{3}Z$/, 'Z')];
}
const timeRange = ref<string[]>(defaultTimeRange());
const sessionState = ref<'OPEN' | 'CLOSED' | ''>('OPEN');
const eventType = ref('');
const projectionStatus = ref('');
const qualityStatus = ref('');
const eventTypes = ['START', 'INTERIM', 'STOP', 'NAS_ON', 'NAS_OFF', 'OTHER'];
const sessions = ref<RadiusSessionAdmin[]>([]);
const events = ref<RadiusAccountingEventAdmin[]>([]);
const usageFacts = ref<RadiusUsageFactAdmin[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);

function baseParams() {
  return {
    nasIdentity: filters.nasIdentity.trim() || undefined,
    userName: filters.userName.trim() || undefined,
    acctSessionId: filters.acctSessionId.trim() || undefined,
    page: page.value,
    size: size.value
  };
}
async function load() {
  loading.value = true;
  try {
    const params = baseParams();
    if (activeTab.value === 'sessions') {
      const res = await listRadiusSessions({ ...params, sessionState: sessionState.value || undefined });
      sessions.value = res.data?.rows ?? [];
      total.value = res.data?.total ?? 0;
    } else if (activeTab.value === 'events') {
      if (!params.nasIdentity && !timeRange.value?.[0]) { ElMessage.warning('查询 Accounting 事件时，请指定 NAS Identity 或开始时间'); return; }
      const res = await listRadiusAccountingEvents({ ...params, occurredFrom: timeRange.value?.[0], occurredTo: timeRange.value?.[1], eventType: eventType.value || undefined, projectionStatus: projectionStatus.value.trim() || undefined });
      events.value = res.data?.rows ?? [];
      total.value = res.data?.total ?? 0;
    } else {
      if (!params.nasIdentity && !timeRange.value?.[0]) { ElMessage.warning('查询 Usage Fact 时，请指定 NAS Identity 或开始时间'); return; }
      const res = await listRadiusUsageFacts({ ...params, occurredFrom: timeRange.value?.[0], occurredTo: timeRange.value?.[1], qualityStatus: qualityStatus.value || undefined });
      usageFacts.value = res.data?.rows ?? [];
      total.value = res.data?.total ?? 0;
    }
  } finally {
    loading.value = false;
  }
}
function search() { page.value = 1; load(); }
function reset() {
  Object.assign(filters, { nasIdentity: '', userName: '', acctSessionId: '' });
  timeRange.value = defaultTimeRange();
  sessionState.value = 'OPEN';
  eventType.value = '';
  projectionStatus.value = '';
  qualityStatus.value = '';
  search();
}
function onTabChange() { page.value = 1; load(); }
function onSizeChange() { page.value = 1; load(); }
function formatTime(value?: string) { return value ? new Date(value).toLocaleString() : '-'; }
function formatBytes(value?: string | number) {
  if (value === undefined || value === null || value === '') return '-';
  try {
    const bytes = BigInt(value);
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    let index = 0;
    let divisor = 1n;
    while (bytes >= divisor * 1024n && index < units.length - 1) { divisor *= 1024n; index++; }
    if (index === 0) return bytes.toString() + ' B';
    const whole = bytes / divisor;
    const fraction = ((bytes % divisor) * 100n / divisor).toString().padStart(2, '0');
    return whole.toString() + '.' + fraction + ' ' + units[index];
  } catch { return String(value); }
}
function anomalyLabel(mask: number) {
  const labels = [
    '输入计数器下降', '输出计数器下降', 'Session-Time 下降',
    '输入缺少基线', '输出缺少基线', 'Session-Time 缺少基线',
    '输入 Octets/Gigawords 不完整', '输出 Octets/Gigawords 不完整'
  ];
  const active = labels.filter((_, bit) => (mask & (1 << bit)) !== 0);
  return active.length ? active.join('；') : '未发现计数器异常标志';
}
onMounted(load);
</script>
