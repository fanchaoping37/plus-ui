<template>
  <main class="portal-page">
    <section class="portal-card">
      <div class="portal-brand">网络认证</div>
      <h1>欢迎使用网络服务</h1>
      <p class="portal-description">请输入您的上网账号和密码</p>

      <div v-if="loadingBootstrap" class="portal-state" role="status">正在准备安全登录…</div>
      <div v-else-if="bootstrapError" class="portal-error" role="alert">
        {{ bootstrapError }}
      </div>

      <form v-if="!loadingBootstrap && !bootstrapError && !result" @submit.prevent="submitLogin">
        <label for="portal-username">上网账号</label>
        <input
          id="portal-username"
          v-model="username"
          autocomplete="username"
          maxlength="253"
          required
          :disabled="submitting || !bootstrap"
        />

        <label for="portal-password">登录密码</label>
        <input
          id="portal-password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          maxlength="256"
          required
          :disabled="submitting || !bootstrap"
        />

        <p v-if="formError" class="portal-error" role="alert">{{ formError }}</p>
        <button type="submit" :disabled="submitting || !bootstrap || !username || !password">
          {{ submitting ? '正在认证…' : '登录上网' }}
        </button>
      </form>

      <section v-if="result" class="portal-result" aria-live="polite">
        <h2>{{ resultTitle }}</h2>
        <p>{{ result.message }}</p>
        <p v-if="result.outcomeIndeterminate || result.status === 'INDETERMINATE'" class="portal-warning">
          认证结果尚未确认。请勿重复提交，请联系网络管理员核实。
        </p>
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
  PortalWebOutcomeUnknownError,
  type PortalWebBootstrapData,
  type PortalWebCredentialEnvelope,
  type PortalWebLoginResponse
} from '@/api/portal/web';

const route = useRoute();
const index = computed(() => String(route.params.index ?? ''));
const loadingBootstrap = ref(true);
const submitting = ref(false);
const username = ref('');
const password = ref('');
const bootstrap = ref<PortalWebBootstrapData>();
const bootstrapError = ref('');
const formError = ref('');
const result = ref<PortalWebLoginResponse>();

const resultTitle = computed(() => {
  if (result.value?.authenticated) return '认证成功';
  if (result.value?.outcomeIndeterminate || result.value?.status === 'INDETERMINATE') return '认证结果待确认';
  return '认证未通过';
});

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
  if (passwordBytes.length < 1 || passwordBytes.length > 256) throw new Error('密码长度超出限制');

  const payload = new Uint8Array(2 + usernameBytes.length + 2 + passwordBytes.length);
  const view = new DataView(payload.buffer);
  view.setUint16(0, usernameBytes.length, false);
  payload.set(usernameBytes, 2);
  const passwordLengthOffset = 2 + usernameBytes.length;
  view.setUint16(passwordLengthOffset, passwordBytes.length, false);
  payload.set(passwordBytes, passwordLengthOffset + 2);

  const rawAesKey = crypto.getRandomValues(new Uint8Array(32));
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  let additionalData: Uint8Array | undefined;
  try {
    const publicKey = await crypto.subtle.importKey(
      'spki',
      decodeBase64(material.publicKeyX509Base64),
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      false,
      ['encrypt']
    );
    const aesKey = await crypto.subtle.importKey('raw', asArrayBuffer(rawAesKey), { name: 'AES-GCM' }, false, ['encrypt']);
    const encryptedKey = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, asArrayBuffer(rawAesKey));
    additionalData = encoder.encode(`PORTAL_WEB_CREDENTIALS|v1|${material.keyId}|${ticket}`);
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: asArrayBuffer(nonce), additionalData: asArrayBuffer(additionalData), tagLength: 128 },
      aesKey,
      asArrayBuffer(payload)
    );

    return {
      keyId: material.keyId,
      encryptedKey: encodeBase64(encryptedKey),
      nonce: encodeBase64(asArrayBuffer(nonce)),
      ciphertext: encodeBase64(ciphertext)
    };
  } finally {
    rawAesKey.fill(0);
    usernameBytes.fill(0);
    passwordBytes.fill(0);
    payload.fill(0);
    nonce.fill(0);
    additionalData?.fill(0);
  }
}

async function loadBootstrap() {
  loadingBootstrap.value = true;
  bootstrapError.value = '';
  try {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(index.value)) throw new Error('门户入口编号无效');
    bootstrap.value = await bootstrapPortalWeb(index.value, window.location.search);
  } catch (error) {
    bootstrapError.value = error instanceof Error ? error.message : '暂时无法连接门户服务';
  } finally {
    loadingBootstrap.value = false;
  }
}

async function submitLogin() {
  if (!bootstrap.value || submitting.value || result.value) return;
  if (Date.parse(bootstrap.value.ticketExpiresAt) <= Date.now()) {
    formError.value = '登录凭据已过期，请刷新页面重新获取';
    return;
  }

  submitting.value = true;
  formError.value = '';
  try {
    const envelope = await encryptCredentials(bootstrap.value, bootstrap.value.visitTicket, username.value, password.value);
    password.value = '';
    result.value = await loginPortalWeb(
      index.value,
      window.location.search,
      bootstrap.value.visitTicket,
      envelope
    );
  } catch (error) {
    password.value = '';
    if (error instanceof PortalWebOutcomeUnknownError) {
      result.value = {
        status: 'AUTHENTICATION_INDETERMINATE',
        authenticated: false,
        outcomeIndeterminate: true,
        message: error.message
      };
    } else {
      bootstrap.value = undefined;
      formError.value = error instanceof Error ? error.message + '，请刷新页面重新获取登录票据' : '登录请求失败，请刷新页面重新获取登录票据';
    }
  } finally {
    submitting.value = false;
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
</style>
