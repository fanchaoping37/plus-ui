<template>
  <div class="p-2 app-container">
    <el-alert
      title="Portal NAS 管理与 RADIUS NAS 管理分离；设备、地址和密钥仍使用同一套 NAS 底层记录。这里仅管理 Portal 专属配置。"
      type="info" :closable="false" class="mb-3"
    />

    <el-card shadow="never" class="mb-3">
      <template #header>
        <div class="flex items-center justify-between">
          <strong>Portal 服务公网基址</strong>
          <el-button v-hasPermi="['portal:nas:config:edit']" type="primary" :loading="saving" @click="saveBaseUrl">
            保存公网地址
          </el-button>
        </div>
      </template>
      <el-form label-width="145px">
        <el-form-item label="Portal 服务地址">
          <el-input v-model="baseUrl" maxlength="500" placeholder="http://portal-server-ip:80" />
          <div class="text-xs text-gray-500 mt-1">
            只填写协议、服务器 IP/域名和端口，不填写路径。未指定端口时默认 80；系统会自动拼接 /indexvN。
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <div>
            <strong>Portal NAS 设备</strong>
            <div class="text-xs text-gray-500 mt-1">从统一 NAS 设备清单中选择；此处不会创建第二套 NAS 设备。</div>
          </div>
          <el-button :icon="Refresh" :loading="loading" @click="loadData">刷新</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="rows" row-key="nasDeviceId">
        <el-table-column type="expand">
          <template #default="{ row }">
            <div class="px-4 py-2">
              <div class="flex items-center justify-between mb-2">
                <strong>Portal Index</strong>
                <el-button
                  v-hasPermi="['portal:nas:index:add']" size="small" type="primary"
                  :disabled="!row.portalDestinationIp" @click="openIndexDialog(row)"
                >新增 Index</el-button>
              </div>
              <el-table :data="row.indexes" size="small" border>
                <el-table-column label="Index" prop="publicIndex" width="130" />
                <el-table-column label="完整 Portal URL" min-width="300">
                  <template #default="{ row: index }">
                    <span v-if="index.portalUrl">{{ index.portalUrl }}</span>
                    <el-text v-else type="warning">请先配置 Portal 服务公网基址</el-text>
                    <el-button v-if="index.portalUrl" link type="primary" @click="copyUrl(index.portalUrl)">复制</el-button>
                  </template>
                </el-table-column>
                <el-table-column label="认证模式" prop="authMode" width="100" />
                <el-table-column label="超时(ms)" prop="timeoutMillis" width="110" />
                <el-table-column label="状态" width="90">
                  <template #default="{ row: index }">
                    <el-tag :type="index.enabled ? 'success' : 'info'">{{ index.enabled ? '启用' : '停用' }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="190" fixed="right">
                  <template #default="{ row: index }">
                    <el-button v-hasPermi="['portal:nas:index:edit']" link type="primary" @click="openIndexDialog(row, index)">编辑</el-button>
                    <el-button v-hasPermi="['portal:nas:index:delete']" link type="danger" @click="removeIndex(row, index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-empty v-if="!row.indexes?.length" description="尚未创建 Portal Index" :image-size="60" />
            </div>
          </template>
        </el-table-column>

        <el-table-column label="NAS 名称" prop="displayName" min-width="150" />
        <el-table-column label="NAS Identity" prop="identity" min-width="180" />
        <el-table-column label="Portal 目标 IP" min-width="160">
          <template #default="{ row }">
            <span v-if="row.portalDestinationIp">{{ row.portalDestinationIp }}</span>
            <el-tag v-else type="warning">未配置或不唯一</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Portal Secret" width="130">
          <template #default="{ row }">
            <el-tag :type="row.portalSecretConfigured ? 'success' : 'warning'">
              {{ row.portalSecretConfigured ? '已配置' : '未配置' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="MAC-Trigger" width="130">
          <template #default="{ row }">
            <el-tag :type="row.macTriggerProfileBinding ? 'success' : 'info'">
              {{ row.macTriggerProfileBinding ? '已绑定' : '未绑定' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Portal 协议" width="110">
          <template #default="{ row }">V{{ row.portalVer }}</template>
        </el-table-column>
        <el-table-column label="NAS 状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ENABLED' ? 'success' : 'info'">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="300">
          <template #default="{ row }">
            <el-button v-hasPermi="['portal:nas:device:edit']" link type="primary" :disabled="row.status !== 'DISABLED'" @click="openAddressDialog(row)">目标 IP</el-button>
            <el-button v-hasPermi="['portal:nas:device:edit']" link type="primary" :disabled="row.status !== 'DISABLED'" @click="openMacTriggerDialog(row)">MAC-Trigger</el-button>
            <el-button v-hasPermi="['portal:nas:device:edit']" link type="primary" :disabled="row.status !== 'DISABLED'" @click="openVersionDialog(row)">协议版本</el-button>
            <el-button v-hasPermi="['portal:nas:secret:rotate']" link type="primary" :disabled="row.status !== 'DISABLED'" @click="generateSecret(row)">生成 Secret</el-button>
            <el-button v-hasPermi="['portal:nas:secret:rotate']" link type="primary" :disabled="row.status !== 'DISABLED' || !row.portalSecretConfigured" @click="openRotateDialog(row)">轮换</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="indexVisible" :title="editingIndex ? '编辑 Portal Index' : '新增 Portal Index'" width="480px" destroy-on-close>
      <el-alert v-if="!editingIndex" title="Index 由后端自动分配；删除后编号会释放，之后可能分配给另一台 NAS。" type="info" :closable="false" class="mb-3" />
      <el-form label-width="110px">
        <el-form-item label="认证模式">
          <el-select v-model="indexForm.authMode" class="w-full">
            <el-option label="PAP" value="PAP" />
            <el-option label="CHAP" value="CHAP" />
          </el-select>
        </el-form-item>
        <el-form-item label="超时(ms)">
          <el-input-number v-model="indexForm.timeoutMillis" :min="1000" :max="60000" :step="500" class="w-full" />
        </el-form-item>
        <el-form-item v-if="editingIndex" label="启用">
          <el-switch v-model="indexForm.enabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="indexVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveIndex">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="addressVisible" title="Portal NAS 目标 IP" width="480px" destroy-on-close>
      <el-alert title="该 IP 是 Portal 服务发送 Portal Client UDP 报文时使用的 NAS 目标地址；NAS 回包来源也必须与此地址配置一致。修改前必须先停用 NAS，避免影响正在进行的 Portal 交互。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="100px">
        <el-form-item label="NAS 目标 IP">
          <el-input v-model="addressForm" placeholder="IPv4 或 IPv6 字面地址" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addressVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveAddress">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="macTriggerVisible" title="Portal MAC-Trigger Profile 绑定" width="620px" destroy-on-close>
      <el-alert title="MAC-Trigger 使用已发布的 Wire Profile 和 Message Profile；修改前必须停用 NAS。" type="info" :closable="false" class="mb-3" />
      <el-form label-width="190px">
        <el-form-item label="启用 MAC-Trigger">
          <el-switch v-model="macTriggerForm.enabled" />
        </el-form-item>
        <template v-if="macTriggerForm.enabled">
          <el-form-item label="Wire Profile ID"><el-input v-model="macTriggerForm.vendorProfileId" maxlength="64" /></el-form-item>
          <el-form-item label="Wire Profile 版本"><el-input v-model="macTriggerForm.vendorProfileVersion" maxlength="64" /></el-form-item>
          <el-form-item label="Message Profile ID"><el-input v-model="macTriggerForm.macTriggerProfileId" maxlength="64" /></el-form-item>
          <el-form-item label="Message Profile 版本"><el-input v-model="macTriggerForm.macTriggerProfileVersion" maxlength="64" /></el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="macTriggerVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveMacTrigger">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="versionVisible" title="Portal 协议版本" width="460px" destroy-on-close>
      <el-alert title="仅允许停用状态修改。V2 必须先配置 Portal Client Secret。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="110px">
        <el-form-item label="Portal 版本">
          <el-select v-model="versionForm" class="w-full">
            <el-option label="V1" :value="1" />
            <el-option label="V2" :value="2" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="versionVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveVersion">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="secretVisible" title="Portal Client Secret（仅显示一次）" width="600px" :close-on-click-modal="false">
      <el-alert title="请立即复制并安全配置到 NAS。关闭窗口后不会再次展示明文。" type="warning" :closable="false" class="mb-3" />
      <el-input v-model="oneTimeSecret" readonly type="textarea" :rows="3" />
      <template #footer>
        <el-button type="primary" @click="copySecret">复制 Secret</el-button>
        <el-button @click="closeSecret">我已安全保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="rotateVisible" title="轮换 Portal Client Secret" width="520px" destroy-on-close>
      <el-alert title="请确保已准备好同步更新 NAS 侧配置。NAS 必须处于停用状态。" type="warning" :closable="false" class="mb-3" />
      <el-input v-model="rotateSecretValue" type="password" show-password autocomplete="new-password" placeholder="输入新的 Portal Client Secret" />
      <template #footer>
        <el-button @click="rotateVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="rotateSecret">确认轮换</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Refresh } from '@element-plus/icons-vue';
import {
  createPortalNasIndex, deletePortalNasIndex, generatePortalNasSecret, getPortalBaseUrl, listPortalNas,
  updatePortalNasMacTriggerProfile,
  rotatePortalNasSecret, updatePortalBaseUrl, updatePortalNasDestinationIp,
  updatePortalNasIndex, updatePortalNasProtocolVersion,
  type PortalNasDevice, type PortalNasIndex, type PortalNasIndexForm, type PortalMacTriggerProfileForm
} from '@/api/portal/nas';

const loading = ref(false);
const saving = ref(false);
const rows = ref<PortalNasDevice[]>([]);
const baseUrl = ref('');
const indexVisible = ref(false);
const addressVisible = ref(false);
const versionVisible = ref(false);
const macTriggerVisible = ref(false);
const secretVisible = ref(false);
const rotateVisible = ref(false);
const activeNas = ref<PortalNasDevice>();
const editingIndex = ref<PortalNasIndex>();
const addressForm = ref('');
const versionForm = ref<1 | 2>(1);
const oneTimeSecret = ref('');
const rotateSecretValue = ref('');
const indexForm = ref<PortalNasIndexForm>({ authMode: 'PAP', timeoutMillis: 5000, enabled: true });
const macTriggerForm = ref<PortalMacTriggerProfileForm>({
  enabled: false, vendorProfileId: '', vendorProfileVersion: '',
  macTriggerProfileId: '', macTriggerProfileVersion: ''
});

async function loadData() {
  loading.value = true;
  try {
    const [nasResult, baseUrlResult] = await Promise.all([listPortalNas(), getPortalBaseUrl()]);
    rows.value = nasResult.data ?? [];
    baseUrl.value = baseUrlResult.data ?? '';
  } finally {
    loading.value = false;
  }
}
async function saveBaseUrl() {
  saving.value = true;
  try {
    await updatePortalBaseUrl(baseUrl.value.trim());
    ElMessage.success('Portal 服务公网基址已保存');
    await loadData();
  } finally { saving.value = false; }
}
function openIndexDialog(device: PortalNasDevice, index?: PortalNasIndex) {
  activeNas.value = device;
  editingIndex.value = index;
  indexForm.value = index
    ? { authMode: index.authMode, timeoutMillis: index.timeoutMillis, enabled: index.enabled }
    : { authMode: 'PAP', timeoutMillis: 5000, enabled: true };
  indexVisible.value = true;
}
async function saveIndex() {
  if (!activeNas.value) return;
  saving.value = true;
  try {
    if (editingIndex.value) {
      await updatePortalNasIndex(activeNas.value.nasDeviceId, editingIndex.value.publicIndex, indexForm.value);
    } else {
      await createPortalNasIndex(activeNas.value.nasDeviceId, {
        authMode: indexForm.value.authMode,
        timeoutMillis: indexForm.value.timeoutMillis
      });
    }
    indexVisible.value = false;
    ElMessage.success('Portal Index 配置已保存');
    await loadData();
  } finally { saving.value = false; }
}
async function removeIndex(device: PortalNasDevice, index: PortalNasIndex) {
  await ElMessageBox.confirm(
    `确认删除 ${index.publicIndex}？删除后编号会释放，后续可能分配给其他 NAS；旧 Portal URL 将可能指向新的设备。`,
    '删除 Portal Index',
    { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
  );
  await deletePortalNasIndex(device.nasDeviceId, index.publicIndex);
  ElMessage.success('Portal Index 已删除并释放编号');
  await loadData();
}
function openAddressDialog(device: PortalNasDevice) {
  activeNas.value = device;
  addressForm.value = device.portalDestinationIp ?? '';
  addressVisible.value = true;
}
async function saveAddress() {
  if (!activeNas.value || !addressForm.value.trim()) return ElMessage.warning('请输入 NAS 目标 IP');
  saving.value = true;
  try {
    await updatePortalNasDestinationIp(activeNas.value.nasDeviceId, activeNas.value.configVersion, addressForm.value.trim());
    addressVisible.value = false;
    ElMessage.success('Portal NAS 目标 IP 已更新');
    await loadData();
  } finally { saving.value = false; }
}
function openMacTriggerDialog(device: PortalNasDevice) {
  activeNas.value = device;
  const binding = device.macTriggerProfileBinding;
  macTriggerForm.value = binding
    ? { enabled: true, ...binding }
    : { enabled: false, vendorProfileId: '', vendorProfileVersion: '', macTriggerProfileId: '', macTriggerProfileVersion: '' };
  macTriggerVisible.value = true;
}
async function saveMacTrigger() {
  if (!activeNas.value) return;
  if (macTriggerForm.value.enabled && Object.entries(macTriggerForm.value)
    .filter(([key]) => key !== 'enabled').some(([, value]) => !String(value).trim())) {
    return ElMessage.warning('启用 MAC-Trigger 时必须填写全部 Profile ID 和版本');
  }
  saving.value = true;
  try {
    await updatePortalNasMacTriggerProfile(activeNas.value.nasDeviceId, activeNas.value.configVersion, macTriggerForm.value);
    macTriggerVisible.value = false;
    ElMessage.success('MAC-Trigger Profile 绑定已更新');
    await loadData();
  } finally { saving.value = false; }
}
function openVersionDialog(device: PortalNasDevice) {
  activeNas.value = device;
  versionForm.value = device.portalVer;
  versionVisible.value = true;
}
async function saveVersion() {
  if (!activeNas.value) return;
  saving.value = true;
  try {
    await updatePortalNasProtocolVersion(activeNas.value.nasDeviceId, activeNas.value.configVersion, versionForm.value);
    versionVisible.value = false;
    ElMessage.success('Portal 协议版本已更新');
    await loadData();
  } finally { saving.value = false; }
}
async function generateSecret(device: PortalNasDevice) {
  await ElMessageBox.confirm(`将为 NAS ${device.identity} 生成并启用新的 Portal Client Secret，是否继续？`, '生成 Portal Secret');
  const result = await generatePortalNasSecret(device.nasDeviceId);
  oneTimeSecret.value = result.data?.secret ?? '';
  secretVisible.value = true;
  await loadData();
}
function openRotateDialog(device: PortalNasDevice) {
  activeNas.value = device;
  rotateSecretValue.value = '';
  rotateVisible.value = true;
}
async function rotateSecret() {
  if (!activeNas.value || !rotateSecretValue.value) return ElMessage.warning('请输入新的 Portal Client Secret');
  saving.value = true;
  try {
    await rotatePortalNasSecret(activeNas.value.nasDeviceId, rotateSecretValue.value);
    rotateSecretValue.value = '';
    rotateVisible.value = false;
    ElMessage.success('Portal Client Secret 已轮换');
    await loadData();
  } finally {
    rotateSecretValue.value = '';
    saving.value = false;
  }
}
async function copyUrl(value: string) {
  await navigator.clipboard.writeText(value);
  ElMessage.success('Portal URL 已复制');
}
async function copySecret() {
  if (oneTimeSecret.value) await navigator.clipboard.writeText(oneTimeSecret.value);
  ElMessage.success('Secret 已复制，请安全保存');
}
function closeSecret() {
  oneTimeSecret.value = '';
  secretVisible.value = false;
}
onMounted(loadData);
</script>
