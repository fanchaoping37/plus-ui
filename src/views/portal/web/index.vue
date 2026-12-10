<template>
  <main class="portal-page">
    <section class="portal-card">
      <div class="portal-brand">网络认证</div>
      <div v-if="loadingBootstrap" class="portal-state" role="status">正在查询上网状态…</div>
      <div v-else-if="bootstrapError" class="portal-error" role="alert">
        {{ bootstrapError }} <button type="button" @click="loadBootstrap">重新查询</button>
      </div>
      <div v-else-if="!bootstrap" class="portal-error" role="alert">
        {{ formError || '无法获取当前上网状态' }}
        <button type="button" @click="loadBootstrap">重新查询</button>
      </div>
      <section v-else-if="bootstrap?.state === 'REVIEW_REQUIRED'">
        <h1>上网状态需要核实</h1>
        <p class="portal-warning">当前终端存在未决的认证或会话状态，系统不会重复发起认证，也不会自动选择或下线会话，请联系网络管理员核实。</p>
        <p>终端 IP：{{ bootstrap.terminalIp }}</p>
        <dl v-if="bootstrap.account" class="portal-account">
          <div><dt>当前账号</dt><dd>{{ bootstrap.account.username }}</dd></div>
          <div><dt>认证时间</dt><dd>{{ formatDate(bootstrap.account.authenticatedAt) }}</dd></div>
        </dl>
        <button v-if="bootstrap.logoutTicket" type="button" class="logout-button"
          :disabled="loggingOut" @click="submitLogout">
          {{ loggingOut ? '正在结束 Portal 会话…' : '结束 Portal 会话' }}
        </button>
      </section>
      <section v-else-if="bootstrap?.state === 'ONLINE' || bootstrap?.state === 'AUTHENTICATED_PENDING'">
        <div v-if="bootstrap.state === 'ONLINE'" class="portal-status"><span class="online-dot"></span> 当前在线</div>
        <h1>{{ bootstrap.state === 'ONLINE' ? '欢迎回来' : 'Portal 认证已确认' }}</h1>
        <p v-if="bootstrap.state === 'ONLINE'" class="portal-description">已确认对应的 RADIUS 会话处于在线状态</p>
        <p v-else class="portal-warning">NAS 已确认 Portal 认证，但尚未确认对应的 RADIUS Accounting 在线会话。当前不显示为网络在线，也不会重新发起认证。</p>
        <dl class="portal-account">
          <div><dt>当前账号</dt><dd>{{ bootstrap.account?.username || '—' }}</dd></div>
          <div><dt>终端 IP 地址</dt><dd>{{ bootstrap.terminalIp || '—' }}</dd></div>
          <div><dt>认证时间</dt><dd>{{ formatDate(bootstrap.account?.authenticatedAt) }}</dd></div>
        </dl>
        <p v-if="logoutError" class="portal-error" role="alert">{{ logoutError }}</p>
        <p v-if="logoutUnknown" class="portal-warning" role="alert">下线结果尚未确认，请勿重复操作。请刷新页面查询当前状态。</p>
        <button type="button" class="logout-button" :disabled="loggingOut || !bootstrap.logoutTicket" @click="submitLogout">
          {{ loggingOut ? '正在下线…' : logoutUnknown ? '查询下线结果' : bootstrap.state === 'ONLINE' ? '下线' : '结束 Portal 会话' }}
        </button>
      </section>
      <section v-else-if="bootstrap?.state === 'OFFLINE'">
        <h1>欢迎使用网络服务</h1>
        <p class="portal-description">请输入您的上网账号和密码</p>
        <p class="portal-terminal">终端 IP：{{ bootstrap.terminalIp }}</p>
        <form @submit.prevent="submitLogin">
          <label for="portal-username">上网账号</label>
          <input id="portal-username" v-model="username" autocomplete="username" maxlength="253" required
            :disabled="submitting || loginUnknown || loginSessionCommitFailed || !bootstrap.visitTicket" />
          <label for="portal-password">登录密码</label>
          <input id="portal-password" v-model="password" type="password" autocomplete="current-password" maxlength="256"
            :disabled="submitting || loginUnknown || loginSessionCommitFailed || !bootstrap.visitTicket" />
          <p v-if="formError" class="portal-error" role="alert">{{ formError }}</p>
          <p v-if="loginUnknown" class="portal-warning" role="alert">NAS 处理结果尚未确认，请勿重复提交。请联系网络管理员核实。</p>
          <p v-if="loginSessionCommitFailed" class="portal-warning" role="alert">NAS 已确认认证成功，但本地会话保存失败；系统不会自动恢复。请先联系网络管理员核对 NAS 在线状态，不要直接重复登录。</p>
          <button type="submit" :disabled="submitting || loginUnknown || loginSessionCommitFailed || !bootstrap.visitTicket || !username">
            {{ submitting ? '正在认证…' : '登录上网' }}
          </button>
        </form>
      </section>
      <p class="portal-footnote">本页面通过 HTTPS 与认证服务通信，不会保存您的密码。</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  bootstrapPortalWeb,
  loginPortalWeb,
  logoutPortalWeb,
  PortalWebOutcomeUnknownError,
  type PortalWebBootstrapData,
  type PortalWebCredentialEnvelope
} from '@/api/portal/web';

const route = useRoute();
const index = computed(() => String(route.params.index ?? ''));
const loadingBootstrap = ref(true);
const submitting = ref(false);
const loggingOut = ref(false);
const username = ref('');
const password = ref('');
const bootstrap = ref<PortalWebBootstrapData>();
const bootstrapError = ref('');
const formError = ref('');
const logoutError = ref('');
const loginUnknown = ref(false);
const loginSessionCommitFailed = ref(false);
const logoutUnknown = ref(false);

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}
function decodeBase64(value: string): ArrayBuffer {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer as ArrayBuffer;
}
function encodeBase64(value: ArrayBuffer): string {
  const bytes = new Uint8Array(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
function asArrayBuffer(value: Uint8Array): ArrayBuffer {
  return value.slice().buffer as ArrayBuffer;
}
async function encryptCredentials(
  material: PortalWebBootstrapData,
  ticket: string,
  clearUsername: string,
  clearPassword: string
): Promise<PortalWebCredentialEnvelope> {
  if (!globalThis.crypto?.subtle) throw new Error('当前浏览器不支持安全加密，请使用 HTTPS 和现代浏览器');
  const encoder = new TextEncoder();
  const usernameBytes = encoder.encode(clearUsername);
  const passwordBytes = encoder.encode(clearPassword);
  if (usernameBytes.length < 1 || usernameBytes.length > 253) throw new Error('账号长度超出限制');
  if (passwordBytes.length > 256) throw new Error('密码长度超出限制');
  const payload = new Uint8Array(2 + usernameBytes.length + 2 + passwordBytes.length);
  const view = new DataView(payload.buffer);
  view.setUint16(0, usernameBytes.length, false);
  payload.set(usernameBytes, 2);
  const passwordOffset = 2 + usernameBytes.length;
  view.setUint16(passwordOffset, passwordBytes.length, false);
  payload.set(passwordBytes, passwordOffset + 2);
  const rawAesKey = crypto.getRandomValues(new Uint8Array(32));
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  let additionalData: Uint8Array | undefined;
  try {
    const publicKey = await crypto.subtle.importKey('spki', decodeBase64(material.publicKeyX509Base64!),
      { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const aesKey = await crypto.subtle.importKey('raw', asArrayBuffer(rawAesKey), { name: 'AES-GCM' }, false, ['encrypt']);
    const encryptedKey = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, asArrayBuffer(rawAesKey));
    additionalData = encoder.encode(`PORTAL_WEB_CREDENTIALS|v1|${material.keyId}|${ticket}`);
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: asArrayBuffer(nonce), additionalData: asArrayBuffer(additionalData), tagLength: 128 },
      aesKey, asArrayBuffer(payload)
    );
    return {
      keyId: material.keyId!,
      encryptedKey: encodeBase64(encryptedKey),
      nonce: encodeBase64(asArrayBuffer(nonce)),
      ciphertext: encodeBase64(ciphertext)
    };
  } finally {
    rawAesKey.fill(0); usernameBytes.fill(0); passwordBytes.fill(0); payload.fill(0);
    nonce.fill(0); additionalData?.fill(0);
  }
}
async function loadBootstrap() {
  loadingBootstrap.value = true;
  bootstrapError.value = '';
  formError.value = '';
  logoutError.value = '';
  try {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(index.value)) throw new Error('门户入口编号无效');
    bootstrap.value = await bootstrapPortalWeb(index.value, window.location.search);
    loginUnknown.value = false;
    loginSessionCommitFailed.value = false;
    logoutUnknown.value = false;
  } catch (error) {
    bootstrap.value = undefined;
    bootstrapError.value = error instanceof Error ? error.message : '暂时无法连接门户服务';
  } finally {
    loadingBootstrap.value = false;
  }
}
async function submitLogin() {
  const material = bootstrap.value;
  if (!material || material.state !== 'OFFLINE' || !material.visitTicket || submitting.value || loginUnknown.value) return;
  if (!material.ticketExpiresAt || Date.parse(material.ticketExpiresAt) <= Date.now()) {
    formError.value = '登录凭据已过期，请刷新页面重新获取';
    return;
  }
  submitting.value = true;
  formError.value = '';
  try {
    const envelope = await encryptCredentials(material, material.visitTicket, username.value, password.value);
    password.value = '';
    const response = await loginPortalWeb(index.value, window.location.search, material.visitTicket, envelope);
    if (response.authenticated) {
      username.value = '';
      await loadBootstrap();
    } else if (response.sessionCommitFailed) {
      loginSessionCommitFailed.value = true;
    } else if (response.outcomeIndeterminate) {
      loginUnknown.value = true;
    } else {
      bootstrap.value = undefined;
      formError.value = response.message + '，请刷新页面重新获取登录票据';
    }
  } catch (error) {
    password.value = '';
    if (error instanceof PortalWebOutcomeUnknownError) loginUnknown.value = true;
    else {
      bootstrap.value = undefined;
      formError.value = error instanceof Error ? error.message + '，请刷新页面重新获取登录票据' : '登录请求失败';
    }
  } finally {
    submitting.value = false;
  }
}
async function submitLogout() {
  const ticket = bootstrap.value?.logoutTicket;
  if (!ticket || loggingOut.value) return;
  loggingOut.value = true;
  logoutError.value = '';
  logoutUnknown.value = false;
  try {
    const response = await logoutPortalWeb(index.value, window.location.search, ticket);
    if (response.loggedOut || response.status === 'SESSION_NOT_FOUND') await loadBootstrap();
    else if (response.outcomeIndeterminate) logoutUnknown.value = true;
    else logoutError.value = response.message;
  } catch (error) {
    if (error instanceof PortalWebOutcomeUnknownError) logoutUnknown.value = true;
    else logoutError.value = error instanceof Error ? error.message : '下线请求失败';
  } finally {
    loggingOut.value = false;
  }
}
onMounted(loadBootstrap);
</script>

<style scoped>
.portal-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  background: linear-gradient(145deg, #eef4fb 0%, #f7f9fc 55%, #e9f0f8 100%);
}
.portal-card {
  width: min(100%, 420px);
  padding: 36px 32px 28px;
  border: 1px solid #e5eaf0;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 18px 48px rgb(31 54 78 / 9%);
}
.portal-brand {
  color: #2563a6;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.12em;
}
h1 {
  margin: 14px 0 8px;
  color: #1f2937;
  font-size: 25px;
}
.portal-description {
  margin: 0 0 28px;
  color: #687586;
  font-size: 14px;
}
label {
  display: block;
  margin: 16px 0 8px;
  color: #374151;
  font-size: 14px;
  font-weight: 600;
}
input {
  box-sizing: border-box;
  width: 100%;
  height: 44px;
  padding: 0 12px;
  border: 1px solid #d7dee8;
  border-radius: 8px;
  outline: none;
  font-size: 15px;
}
input:focus {
  border-color: #3978b8;
  box-shadow: 0 0 0 3px rgb(57 120 184 / 12%);
}
button {
  width: 100%;
  height: 46px;
  margin-top: 24px;
  border: 0;
  border-radius: 8px;
  background: #2563a6;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.portal-state {
  padding: 20px 0;
  color: #526274;
  text-align: center;
}
.portal-error {
  margin: 12px 0;
  color: #b42318;
  font-size: 13px;
}
.portal-result {
  margin-top: 24px;
  padding: 20px;
  border-radius: 10px;
  background: #f6f8fb;
  color: #344054;
}
.portal-result h2 {
  margin: 0 0 10px;
  font-size: 20px;
}
.portal-warning {
  color: #9a6700;
  font-size: 13px;
}
.portal-footnote {
  margin: 24px 0 0;
  color: #8a94a3;
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}
.portal-status { display: flex; align-items: center; gap: 8px; color: #16804a; font-weight: 700; font-size: 14px; }
.online-dot { width: 9px; height: 9px; border-radius: 50%; background: #16a34a; }
.portal-account { margin: 24px 0; border: 1px solid #e5eaf0; border-radius: 10px; }
.portal-account div { display: flex; justify-content: space-between; gap: 16px; padding: 14px 16px; border-bottom: 1px solid #edf0f4; }
.portal-account div:last-child { border-bottom: 0; }
.portal-account dt { color: #687586; font-size: 13px; }
.portal-account dd { margin: 0; color: #263445; font-size: 14px; font-weight: 600; text-align: right; }
.portal-terminal { color: #687586; font-size: 13px; }
.logout-button { background: #b42318; }
</style>
