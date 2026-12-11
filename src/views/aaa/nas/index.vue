<template>
  <div class="p-2 app-container">
    <el-alert title="NAS 是 RADIUS 报文来源的可信配置对象。Shared Secret 仅在生成或轮换成功时一次性显示，普通列表不会返回明文。" type="info" :closable="false" class="mb-3" />
    <el-alert title="管理操作使用后端显式返回的数值型 nasDeviceId；businessId UUID 继续作为跨业务关联的稳定标识。Secret 明文仅在生成或轮换成功时一次性展示。" type="info" :closable="false" class="mb-3" />
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between"><div><strong>NAS 设备</strong><div class="text-xs text-gray-500 mt-1">按租户管理 NAS Identity、IPv4/IPv6 来源地址、认证安全策略</div></div>
          <el-button v-hasPermi="['aaa:nas:add']" type="primary" icon="Plus" @click="openCreate">新增 NAS</el-button>
        </div>
      </template>
      <el-table v-loading="loading" :data="rows" row-key="businessId">
        <el-table-column label="NAS Identity" prop="identity" min-width="180" />
        <el-table-column label="名称" prop="displayName" min-width="160" />
        <el-table-column label="Vendor ID (PEN)" prop="vendorId" width="150" />
        <el-table-column label="型号" prop="modelId" width="130" />
        <el-table-column label="来源地址" min-width="220">
          <template #default="{ row }">
            <el-tag v-for="addr in row.addresses" :key="addr.endpointName + ':' + addressKey(addr.address)" class="mr-1 mb-1" size="small">{{ addr.endpointName }} · {{ formatAddress(addr.address) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100"><template #default="{ row }"><el-tag :type="row.status === 'ENABLED' ? 'success' : 'info'">{{ row.status }}</el-tag></template></el-table-column>
        <el-table-column label="Message-Authenticator" width="170"><template #default="{ row }"><el-tag :type="row.requireAccessMessageAuthenticator ? 'success' : 'warning'">{{ row.requireAccessMessageAuthenticator ? '强制校验' : '未强制' }}</el-tag></template></el-table-column>
        <el-table-column label="CoA 能力" width="120"><template #default="{ row }"><el-tag :type="row.coaCapabilityProfile?.enabled ? 'success' : 'info'">{{ row.coaCapabilityProfile?.enabled ? '已启用' : '关闭' }}</el-tag></template></el-table-column>
        <el-table-column label="Portal版本" width="100"><template #default="{ row }">V{{ row.portalVer }}</template></el-table-column>
        <el-table-column label="配置版本" prop="configVersion" width="100" />
        <el-table-column label="操作" fixed="right" width="390">
          <template #default="{ row }">
            <el-button v-hasPermi="['aaa:nas:secret:rotate']" link type="primary" :disabled="!canManageNas(row)" @click="generateSecret(row)">生成 RADIUS Secret</el-button>
            <el-button v-hasPermi="['aaa:nas:secret:rotate']" link type="primary" :disabled="!canManageNas(row) || row.status !== 'DISABLED'" @click="generatePortalClientSecret(row)">生成 Portal Secret</el-button>
            <el-button v-hasPermi="['aaa:nas:secret:rotate']" link type="primary"  :disabled="!canManageNas(row)" @click="openRotate(row)">轮换 Secret</el-button>
            <el-button v-hasPermi="['aaa:nas:edit']" link type="primary" :disabled="!canManageNas(row) || row.status !== 'DISABLED'" @click="openPortalVersion(row)">Portal版本</el-button>
            <el-button v-hasPermi="['aaa:nas:coa-profile:edit']" link type="primary" :disabled="!canManageNas(row)" @click="openCoaProfile(row)">CoA 能力</el-button>
            <el-button v-hasPermi="['aaa:nas:edit']" link type="warning"  :disabled="!canManageNas(row)" @click="toggleStatus(row)">{{ row.status === 'ENABLED' ? '停用' : '启用' }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="createVisible" title="新增 NAS 设备" width="680px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="145px">
        <el-form-item label="NAS Identity" prop="identity"><el-input v-model="form.identity" maxlength="128" /></el-form-item>
        <el-form-item label="显示名称" prop="displayName"><el-input v-model="form.displayName" maxlength="128" /></el-form-item>
        <el-form-item label="Vendor ID (PEN)" prop="vendorId"><el-input v-model="form.vendorId" placeholder="IANA Private Enterprise Number" /></el-form-item>
        <el-form-item label="型号"><el-input v-model="form.modelId" maxlength="64" /></el-form-item>
        <el-form-item label="Accounting 间隔(分钟)"><el-input-number v-model="form.accountingInterimIntervalMinutes" :min="1" :max="71582788" /></el-form-item>
        <el-form-item label="强制 Message-Authenticator"><el-switch v-model="form.requireAccessMessageAuthenticator" /></el-form-item>
        <el-divider content-position="left">独立 MAC-Trigger 配置档案引用</el-divider>
        <el-form-item label="绑定 MAC-Trigger 档案"><el-switch v-model="macTriggerProfileEnabled" /></el-form-item>
        <template v-if="macTriggerProfileEnabled">
          <el-form-item label="MAC-Trigger Wire Profile ID"><el-input v-model="macTriggerProfile.vendorProfileId" maxlength="64" /></el-form-item>
          <el-form-item label="MAC-Trigger Wire Profile 版本"><el-input v-model="macTriggerProfile.vendorProfileVersion" maxlength="64" /></el-form-item>
                            <el-form-item label="MAC Trigger ID"><el-input v-model="macTriggerProfile.macTriggerProfileId" maxlength="64" /></el-form-item>
          <el-form-item label="MAC Trigger 版本"><el-input v-model="macTriggerProfile.macTriggerProfileVersion" maxlength="64" /></el-form-item>
        </template>
        <el-divider content-position="left">RADIUS 来源地址</el-divider>
        <div v-for="(addr, index) in form.addresses" :key="index" class="flex gap-2 w-full mb-2">
          <el-input v-model="addr.endpointName" placeholder="Endpoint，例如 access" />
          <el-input v-model="addr.ipAddress" placeholder="NAS IPv4 / IPv6 地址" />
          <el-switch v-model="addr.enabled" />
          <el-button link type="danger" icon="Delete" @click="removeAddress(index)" />
        </div>
        <el-button plain type="primary" icon="Plus" @click="addAddress">添加地址</el-button>
      </el-form>
      <template #footer><el-button @click="createVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="submitCreate">创建 NAS</el-button></template>
    </el-dialog>

    <el-dialog v-model="portalVersionVisible" title="NAS Portal Client 协议版本" width="480px" destroy-on-close>
      <el-alert title="仅允许停用状态修改。V1 不使用 Portal Client Secret；V2 必须先配置当前 Portal Client Secret。保存后配置版本递增并刷新 NAS 三级缓存。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="130px">
        <el-form-item label="Portal wire版本">
          <el-select v-model="portalVersionForm" style="width: 100%">
            <el-option label="V1.0（无 Authenticator）" :value="1" />
            <el-option label="V2.0（MD5 Authenticator）" :value="2" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="portalVersionVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="submitPortalVersion">保存版本</el-button></template>
    </el-dialog>

    <el-dialog v-model="coaProfileVisible" title="NAS RFC 5176 CoA 能力配置" width="680px" destroy-on-close>
      <el-alert title="能力声明按 NAS 固件版本绑定。未核验能力必须保持关闭；保存使用 NAS configVersion 与 Profile version 双重乐观锁。" type="warning" :closable="false" class="mb-3" />
      <el-form label-width="190px">
        <el-form-item label="Profile 版本"><el-input-number v-model="coaProfileForm.profileVersion" :min="2" :max="2147483647" disabled /></el-form-item>
        <el-form-item label="已核验固件版本"><el-input v-model="coaProfileForm.firmwareVersion" maxlength="128" placeholder="填写设备实际运行的固件版本" /></el-form-item>
        <el-form-item label="启用 CoA 能力"><el-switch v-model="coaProfileForm.enabled" /></el-form-item>
        <el-form-item label="支持多 Session 原子 CoA/Disconnect">
          <el-switch v-model="coaProfileForm.multiSessionDynamicAuthorizationSupported" />
          <div class="text-xs text-gray-500 mt-1">仅在已核验该固件对多会话选择具备全有或全无原子语义后启用；默认关闭</div>
        </el-form-item>
        <el-divider content-position="left">标准 CoA 属性能力</el-divider>
        <el-form-item label="支持 Session-Timeout"><el-switch v-model="coaProfileForm.sessionTimeoutSupported" /></el-form-item>
        <el-form-item v-if="coaProfileForm.sessionTimeoutSupported" label="最大 Session-Timeout（秒）"><el-input-number v-model="coaProfileForm.maxSessionTimeoutSeconds" :min="1" :max="4294967295" /></el-form-item>
        <el-form-item label="支持 Idle-Timeout"><el-switch v-model="coaProfileForm.idleTimeoutSupported" /></el-form-item>
        <el-form-item v-if="coaProfileForm.idleTimeoutSupported" label="最大 Idle-Timeout（秒）"><el-input-number v-model="coaProfileForm.maxIdleTimeoutSeconds" :min="1" :max="4294967295" /></el-form-item>
        <el-form-item label="Filter-Id 语义"><el-select v-model="coaProfileForm.filterIdSemantics" style="width: 100%"><el-option label="不支持" value="UNSUPPORTED" /><el-option label="完整集合替换" value="REPLACE_COMPLETE_SET" /></el-select></el-form-item>
        <el-form-item v-if="coaProfileForm.filterIdSemantics === 'REPLACE_COMPLETE_SET'" label="最大 Filter-Id 数量"><el-input-number v-model="coaProfileForm.maxFilterIds" :min="1" :max="16" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="coaProfileVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="submitCoaProfile">保存能力配置</el-button></template>
    </el-dialog>

    <el-dialog v-model="secretVisible" title="Shared Secret（仅显示一次）" width="600px" :close-on-click-modal="false">
      <el-alert title="请立即复制并安全配置到 NAS。关闭此窗口后，系统不会再次展示该明文。" type="warning" :closable="false" class="mb-3" />
      <el-input v-model="oneTimeSecret" readonly type="textarea" :rows="3" />
      <template #footer><el-button type="primary" @click="copySecret">复制 Secret</el-button><el-button @click="closeSecret">我已安全保存</el-button></template>
    </el-dialog>

    <el-dialog v-model="addressVisible" title="替换 NAS 来源地址" width="680px" destroy-on-close>
      <el-alert title="采用完整集合替换和 configVersion 乐观锁；只接受明确的 IPv4 / IPv6 字面地址。" type="info" :closable="false" class="mb-3" />
      <div v-for="(addr, index) in addressForm" :key="index" class="flex gap-2 w-full mb-2">
        <el-input v-model="addr.endpointName" placeholder="Endpoint 名称" />
        <el-input v-model="addr.ipAddress" placeholder="IPv4 / IPv6" />
        <el-switch v-model="addr.enabled" />
        <el-button link type="danger" icon="Delete" @click="removeExistingAddress(index)" />
      </div>
      <el-button plain type="primary" icon="Plus" @click="addExistingAddress">添加地址</el-button>
      <template #footer><el-button @click="addressVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="submitAddresses">保存地址</el-button></template>
    </el-dialog>

    <el-dialog v-model="rotateVisible" title="轮换 RADIUS Shared Secret" width="520px" destroy-on-close>
      <el-alert title="轮换会立即改变 NAS 当前生效的 Shared Secret。请确保已准备好同步更新 NAS 侧配置。" type="warning" :closable="false" class="mb-3" />
      <el-input v-model="rotateSecret" type="password" show-password autocomplete="new-password" placeholder="输入新的 Shared Secret" />
      <template #footer><el-button @click="rotateVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="submitRotate">确认轮换</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { changeNasCoaCapabilityProfile, changeNasMessageAuthenticator, changeNasPortalVersion, changeNasStatus, createNasDevice, generateNasPortalClientSecret, generateNasRadiusSecret, listNasDevices, replaceNasAddresses, rotateNasRadiusSecret, type NasAddress, type NasCoaCapabilityProfile, type NasDevice, type NasDeviceCreate } from '@/api/aaa';

const loading = ref(false);
const saving = ref(false);
const rows = ref<NasDevice[]>([]);
function numericNasId(row?: NasDevice) { return Number(row?.nasDeviceId ?? 0); }
function canManageNas(row: NasDevice) { return numericNasId(row) > 0; }
const createVisible = ref(false);
const secretVisible = ref(false);
const rotateVisible = ref(false);
const addressVisible = ref(false);
const coaProfileVisible = ref(false);
const portalVersionVisible = ref(false);
const portalVersionForm = ref<1 | 2>(1);
const activeNas = ref<NasDevice>();
const coaProfileForm = reactive<NasCoaCapabilityProfile>({
  profileVersion: 2,
  firmwareVersion: '',
  enabled: false,
  sessionTimeoutSupported: false,
  maxSessionTimeoutSeconds: 0,
  idleTimeoutSupported: false,
  maxIdleTimeoutSeconds: 0,
  filterIdSemantics: 'UNSUPPORTED',
  maxFilterIds: 0,
  multiSessionDynamicAuthorizationSupported: false
});
const oneTimeSecret = ref('');
const rotateSecret = ref('');
const addressForm = ref<NasAddress[]>([]);
const formRef = ref();
const initialForm = (): NasDeviceCreate => ({ identity: '', displayName: '', vendorId: '', modelId: '', accountingInterimIntervalMinutes: 5, requireAccessMessageAuthenticator: true, addresses: [{ endpointName: 'access', ipAddress: '', enabled: true }] });
const form = reactive<NasDeviceCreate>(initialForm());
const macTriggerProfileEnabled = ref(false);
const macTriggerProfile = reactive({ vendorProfileId: '', vendorProfileVersion: '', macTriggerProfileId: '', macTriggerProfileVersion: '' });
const rules = { identity: [{ required: true, message: '请输入 NAS Identity', trigger: 'blur' }], displayName: [{ required: true, message: '请输入名称', trigger: 'blur' }], vendorId: [{ required: true, message: '请输入 IANA Vendor ID', trigger: 'blur' }] };
function addressKey(value: number[] | string) { return typeof value === 'string' ? value : value.join('.'); }
function formatAddress(value: number[] | string) {
  const bytes = typeof value === 'string'
    ? Array.from(atob(value), character => character.charCodeAt(0))
    : value;
  if (bytes.length === 4) return bytes.join('.');
  if (bytes.length !== 16) return bytes.join('.');
  const parts: string[] = [];
  for (let i = 0; i < 16; i += 2) parts.push(((bytes[i] << 8) | bytes[i + 1]).toString(16));
  return parts.join(':');
}
async function getList() {
  loading.value = true;
  try { const res = await listNasDevices(); rows.value = res.data ?? []; }
  finally { loading.value = false; }
}
function openCreate() { Object.assign(form, initialForm()); macTriggerProfileEnabled.value = false; Object.assign(macTriggerProfile, { vendorProfileId: '', vendorProfileVersion: '', macTriggerProfileId: '', macTriggerProfileVersion: '' }); createVisible.value = true; }
function addAddress() { form.addresses.push({ endpointName: 'access', ipAddress: '', enabled: true }); }
function removeAddress(index: number) { if (form.addresses.length > 1) form.addresses.splice(index, 1); }
async function submitCreate() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid || form.addresses.some(item => !/^[a-z0-9][a-z0-9-]{0,63}$/.test(item.endpointName) || !item.ipAddress.trim())) { ElMessage.warning('Endpoint 必须使用小写字母、数字或连字符，并填写来源 IP'); return; }
  if (!/^[0-9]{1,10}$/.test(form.vendorId)) { ElMessage.warning('Vendor ID 必须是 1..10 位十进制数字'); return; }
  saving.value = true;
  try {
    const profileValues = Object.values(macTriggerProfile);
    if (macTriggerProfileEnabled.value && profileValues.some(value => !value.trim())) { ElMessage.warning('MAC-Trigger wire/message profile ID 和版本均为必填'); return; }
    await createNasDevice({ ...form, addresses: form.addresses.map(item => ({ ...item })), macTriggerProfile: macTriggerProfileEnabled.value ? { ...macTriggerProfile } : undefined }); ElMessage.success('NAS 已创建'); createVisible.value = false; await getList(); }
  finally { saving.value = false; }
}
function openPortalVersion(row: NasDevice) {
  activeNas.value = row;
  portalVersionForm.value = row.portalVer;
  portalVersionVisible.value = true;
}
async function submitPortalVersion() {
  if (!activeNas.value) return;
  const id = numericNasId(activeNas.value);
  if (!id || activeNas.value.status !== 'DISABLED') return ElMessage.warning('只有停用状态的 NAS 可以修改 Portal 版本');
  saving.value = true;
  try {
    await changeNasPortalVersion(id, activeNas.value.configVersion, portalVersionForm.value);
    portalVersionVisible.value = false;
    await getList();
    ElMessage.success('NAS Portal 协议版本已更新');
  } finally { saving.value = false; }
}
function openCoaProfile(row: NasDevice) {
  activeNas.value = row;
  const profile = row.coaCapabilityProfile;
  Object.assign(coaProfileForm, {
    profileVersion: (profile?.profileVersion ?? 1) + 1,
    firmwareVersion: profile?.firmwareVersion ?? '',
    enabled: profile?.enabled ?? false,
    sessionTimeoutSupported: profile?.sessionTimeoutSupported ?? false,
    maxSessionTimeoutSeconds: profile?.maxSessionTimeoutSeconds ?? 0,
    idleTimeoutSupported: profile?.idleTimeoutSupported ?? false,
    maxIdleTimeoutSeconds: profile?.maxIdleTimeoutSeconds ?? 0,
    filterIdSemantics: profile?.filterIdSemantics ?? 'UNSUPPORTED',
    maxFilterIds: profile?.maxFilterIds ?? 0,
    multiSessionDynamicAuthorizationSupported: profile?.multiSessionDynamicAuthorizationSupported ?? false
  });
  coaProfileVisible.value = true;
}
async function submitCoaProfile() {
  if (!activeNas.value) return;
  if (coaProfileForm.enabled && (!coaProfileForm.firmwareVersion.trim()
    || (!coaProfileForm.sessionTimeoutSupported && !coaProfileForm.idleTimeoutSupported
      && coaProfileForm.filterIdSemantics === 'UNSUPPORTED'
      && !coaProfileForm.multiSessionDynamicAuthorizationSupported))) {
    ElMessage.warning('启用 CoA 前必须填写已核验固件版本，并至少声明一项已核验的标准属性或多 Session 原子能力');
    return;
  }
  const id = numericNasId(activeNas.value);
  if (!id) return ElMessage.warning('NAS 管理响应未提供有效的 nasDeviceId，已阻止能力配置');
  const payload: NasCoaCapabilityProfile = {
    ...coaProfileForm,
    firmwareVersion: coaProfileForm.firmwareVersion.trim() || undefined,
    maxSessionTimeoutSeconds: coaProfileForm.sessionTimeoutSupported ? coaProfileForm.maxSessionTimeoutSeconds : 0,
    maxIdleTimeoutSeconds: coaProfileForm.idleTimeoutSupported ? coaProfileForm.maxIdleTimeoutSeconds : 0,
    maxFilterIds: coaProfileForm.filterIdSemantics === 'REPLACE_COMPLETE_SET' ? coaProfileForm.maxFilterIds : 0
  };
  saving.value = true;
  try {
    await changeNasCoaCapabilityProfile(id, activeNas.value.configVersion, payload);
    coaProfileVisible.value = false;
    await getList();
    ElMessage.success('NAS CoA 能力配置已更新');
  } finally { saving.value = false; }
}
async function toggleStatus(row: NasDevice) {
  const next = row.status === 'ENABLED' ? 'DISABLED' : 'ENABLED';
  await ElMessageBox.confirm(`确认将 NAS ${row.identity} 状态改为 ${next}？`, '状态变更');
  const id = numericNasId(row);
  if (!id) { ElMessage.warning('NAS 管理响应未提供有效的 nasDeviceId，已阻止状态变更'); return; }
  await changeNasStatus(id, row.configVersion, next);
  await getList();
}
async function generatePortalClientSecret(row: NasDevice) {
  await ElMessageBox.confirm(`将为 NAS ${row.identity} 生成并立即启用 Portal Client V2 Secret，是否继续？`, '生成 Portal Secret');
  const id = numericNasId(row);
  if (!id || row.status !== 'DISABLED') { ElMessage.warning('请先停用 NAS，再配置 Portal Client Secret'); return; }
  const res = await generateNasPortalClientSecret(id);
  oneTimeSecret.value = res.data?.secret ?? '';
  secretVisible.value = true;
  await getList();
}
async function generateSecret(row: NasDevice) {
  await ElMessageBox.confirm(`将为 NAS ${row.identity} 生成并立即启用新的 Shared Secret，是否继续？`, '生成密钥');
  const id = numericNasId(row);
  if (!id) { ElMessage.warning('NAS 管理响应未提供有效的 nasDeviceId，已阻止密钥生成'); return; }
  const res = await generateNasRadiusSecret(id);
  oneTimeSecret.value = res.data?.secret ?? '';
  secretVisible.value = true;
  await getList();
}
function openAddresses(row: NasDevice) {
  activeNas.value = row;
  addressForm.value = row.addresses.map(item => ({ endpointName: item.endpointName, ipAddress: formatAddress(item.address), enabled: item.enabled }));
  addressVisible.value = true;
}
function addExistingAddress() { addressForm.value.push({ endpointName: 'access', ipAddress: '', enabled: true }); }
function removeExistingAddress(index: number) { if (addressForm.value.length > 1) addressForm.value.splice(index, 1); }
async function submitAddresses() {
  if (!activeNas.value || addressForm.value.length === 0 || addressForm.value.some(item => !/^[a-z0-9][a-z0-9-]{0,63}$/.test(item.endpointName) || !item.ipAddress.trim())) return ElMessage.warning('请填写至少一个完整来源地址');
  const id = numericNasId(activeNas.value);
  if (!id) return ElMessage.warning('NAS 管理响应未提供有效的 nasDeviceId，已阻止地址变更');
  saving.value = true;
  try {
    await replaceNasAddresses(id, activeNas.value.configVersion, addressForm.value.map(item => ({ ...item })));
    addressVisible.value = false; await getList(); ElMessage.success('NAS 来源地址已替换');
  } finally { saving.value = false; }
}
async function toggleMessageAuthenticator(row: NasDevice) {
  const id = numericNasId(row);
  if (!id) return ElMessage.warning('NAS 管理响应未提供有效的 nasDeviceId，已阻止安全策略变更');
  await ElMessageBox.confirm(`确认将 NAS ${row.identity} 的 Message-Authenticator 策略切换为 ${row.requireAccessMessageAuthenticator ? '非强制' : '强制'}？`);
  await changeNasMessageAuthenticator(id, row.configVersion, !row.requireAccessMessageAuthenticator);
  await getList();
}
function openRotate(row: NasDevice) { activeNas.value = row; rotateSecret.value = ''; rotateVisible.value = true; }
async function submitRotate() {
  if (!activeNas.value || !rotateSecret.value) { ElMessage.warning('请输入新的 Shared Secret'); return; }
  saving.value = true;
  try { const secret = rotateSecret.value; rotateSecret.value = '';
    const id = numericNasId(activeNas.value);
    if (!id) { ElMessage.warning('NAS 管理响应未提供有效的 nasDeviceId，已阻止密钥轮换'); return; }
    await rotateNasRadiusSecret(id, secret); ElMessage.success('Shared Secret 已轮换'); rotateVisible.value = false; await getList(); }
  finally { rotateSecret.value = ''; saving.value = false; }
}
async function copySecret() { if (oneTimeSecret.value) await navigator.clipboard.writeText(oneTimeSecret.value); ElMessage.success('已复制，请安全保存'); }
function closeSecret() { oneTimeSecret.value = ''; secretVisible.value = false; }
onMounted(getList);
</script>
