export interface PortalWebAccountInfo { username: string; authenticatedAt: string; }
export interface PortalWebBootstrapData {
  state: 'ONLINE' | 'AUTHENTICATED_PENDING' | 'OFFLINE' | 'REVIEW_REQUIRED';
  terminalIp: string;
  account: PortalWebAccountInfo | null;
  visitUuid: string | null;
  visitTicket: string | null;
  ticketExpiresAt: string | null;
  keyId: string | null;
  publicKeyX509Base64: string | null;
  encryptionAlgorithm: string | null;
  credentialPayloadFormat: string | null;
  logoutTicket: string | null;
  logoutTicketExpiresAt: string | null;
}
export interface PortalWebCredentialEnvelope { keyId: string; encryptedKey: string; nonce: string; ciphertext: string; }
export interface PortalWebLoginResponse {
  status: 'AUTHENTICATED' | 'FOLLOW_UP_FAILED' | 'REJECTED' | 'INDETERMINATE' | 'AUTHENTICATION_INDETERMINATE' | 'SESSION_COMMIT_PENDING' | 'UNKNOWN';
  authenticated: boolean; outcomeIndeterminate: boolean; nasAuthenticated: boolean; sessionCommitPending: boolean; message: string;
  terminalIp: string | null; username: string | null; authenticatedAt: string | null;
  affAckAuthStatus: 'NOT_REQUIRED' | 'HANDED_OFF' | 'PRE_HANDOFF_FAILED' | 'UNKNOWN';
  radiusAccessStatus: 'NOT_OBSERVED'; accountingStatus: 'NOT_OBSERVED';
  linkStatus: 'NOT_CREATED' | 'NOT_OBSERVED' | 'UNLINKED' | 'PENDING' | 'ACTIVE' | 'REVIEW_REQUIRED' | 'CLOSED';
  radiusSessionUuid: string | null; radiusSessionGeneration: number | null;
}
export interface PortalWebLogoutResponse { status: string; loggedOut: boolean; outcomeIndeterminate: boolean; message: string; }
export class PortalWebOutcomeUnknownError extends Error {
  constructor(message: string) { super(message); this.name = 'PortalWebOutcomeUnknownError'; }
}
interface PortalWebApiResponse<T> { code: number; msg: string; data: T | null; }
async function postPortalWeb<T>(path: string, body?: unknown, indeterminateOnFailure = false): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL(path, window.location.origin), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit', cache: 'no-store', redirect: 'error'
    });
  } catch {
    if (indeterminateOnFailure) throw new PortalWebOutcomeUnknownError('请求连接中断，NAS 处理结果尚未确认，请勿重复提交');
    throw new Error('暂时无法连接门户服务');
  }
  let payload: PortalWebApiResponse<T>;
  try { payload = (await response.json()) as PortalWebApiResponse<T>; }
  catch {
    if (indeterminateOnFailure) throw new PortalWebOutcomeUnknownError('响应无法读取，NAS 处理结果尚未确认，请勿重复提交');
    throw new Error('门户服务返回了无法识别的响应');
  }
  if (!response.ok || payload.code !== 200 || payload.data == null) {
    if (indeterminateOnFailure && response.status >= 500 && response.status !== 503) throw new PortalWebOutcomeUnknownError('NAS 处理结果尚未确认，请勿重复提交');
    throw new Error(payload.msg || ('门户请求失败（HTTP ' + response.status + '）'));
  }
  return payload.data;
}
export function bootstrapPortalWeb(index: string, originalSearch: string): Promise<PortalWebBootstrapData> {
  return postPortalWeb('/portal/web/' + encodeURIComponent(index) + '/bootstrap' + originalSearch, { index });
}
export function loginPortalWeb(index: string, originalSearch: string, visitTicket: string,
  credentials: PortalWebCredentialEnvelope): Promise<PortalWebLoginResponse> {
  return postPortalWeb('/portal/web/' + encodeURIComponent(index) + originalSearch,
    { index, visitTicket, credentials }, true);
}
export function logoutPortalWeb(index: string, originalSearch: string, logoutTicket: string): Promise<PortalWebLogoutResponse> {
  return postPortalWeb('/portal/web/' + encodeURIComponent(index) + '/logout' + originalSearch, { logoutTicket }, true);
}
