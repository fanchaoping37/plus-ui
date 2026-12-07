export interface PortalWebBootstrapData {
  index: string;
  visitUuid: string;
  visitTicket: string;
  ticketExpiresAt: string;
  keyId: string;
  publicKeyX509Base64: string;
  encryptionAlgorithm: string;
  credentialPayloadFormat: string;
}

export interface PortalWebCredentialEnvelope {
  keyId: string;
  encryptedKey: string;
  nonce: string;
  ciphertext: string;
}

export interface PortalWebLoginResponse {
  status: 'AUTHENTICATED' | 'AUTHENTICATED_WITH_WARNING' | 'REJECTED' | 'INDETERMINATE' | 'AUTHENTICATION_INDETERMINATE';
  authenticated: boolean;
  outcomeIndeterminate: boolean;
  message: string;
}

export class PortalWebOutcomeUnknownError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PortalWebOutcomeUnknownError';
  }
}

interface PortalWebApiResponse<T> {
  code: number;
  msg: string;
  data: T | null;
}

async function postPortalWeb<T>(path: string, body?: unknown, indeterminateOnFailure = false): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL(path, window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error'
    });
  } catch {
    if (indeterminateOnFailure) {
      throw new PortalWebOutcomeUnknownError('登录请求连接中断，NAS 处理结果尚未确认，请勿重复提交');
    }
    throw new Error('暂时无法连接门户服务');
  }

  let payload: PortalWebApiResponse<T>;
  try {
    payload = (await response.json()) as PortalWebApiResponse<T>;
  } catch {
    if (indeterminateOnFailure) {
      throw new PortalWebOutcomeUnknownError('登录响应无法读取，NAS 处理结果尚未确认，请勿重复提交');
    }
    throw new Error('门户服务返回了无法识别的响应');
  }

  if (!response.ok || payload.code !== 200 || payload.data == null) {
    if (indeterminateOnFailure && response.status >= 500) {
      throw new PortalWebOutcomeUnknownError('门户服务暂未能确认 NAS 认证结果，请勿重复提交');
    }
    throw new Error(payload.msg || ('门户请求失败（HTTP ' + response.status + '）'));
  }
  return payload.data;
}

/** Keep the NAS redirect query string on both requests; it is never copied into JSON. */
export function bootstrapPortalWeb(index: string, originalSearch: string): Promise<PortalWebBootstrapData> {
  const path = '/portal/web/' + encodeURIComponent(index) + '/bootstrap' + originalSearch;
  return postPortalWeb<PortalWebBootstrapData>(path, { index });
}

/** Login is POSTed to the same resource URL that Nginx serves for the page GET. */
export function loginPortalWeb(
  index: string,
  originalSearch: string,
  visitTicket: string,
  credentials: PortalWebCredentialEnvelope
): Promise<PortalWebLoginResponse> {
  const path = '/portal/web/' + encodeURIComponent(index) + originalSearch;
  return postPortalWeb<PortalWebLoginResponse>(path, { index, visitTicket, credentials }, true);
}