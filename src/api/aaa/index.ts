import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';

export type PageResult<T> = { rows: T[]; total: number };
export type RadiusUserStatus = 'ACTIVE' | 'DISABLED' | 'LOCKED' | 'EXPIRED' | 'PENDING_DELETE' | 'DELETED' | 'ANONYMIZED';
export type NasStatus = 'ENABLED' | 'DISABLED';
export type IdentityType = 'USERNAME' | 'MAC';
export type IdentityScope = 'GLOBAL' | 'NAS';
export type ProviderType = 'LOCAL_CREDENTIAL' | 'LDAP' | 'ACTIVE_DIRECTORY' | 'UPSTREAM_RADIUS' | 'EAP';
export type LifecycleStatus = 'DRAFT' | 'PUBLISHED' | 'RETIRED';
export type NasCoaFilterIdSemantics = 'UNSUPPORTED' | 'REPLACE_COMPLETE_SET';

export interface NasCoaCapabilityProfile {
  profileVersion: number;
  firmwareVersion?: string;
  enabled: boolean;
  sessionTimeoutSupported: boolean;
  maxSessionTimeoutSeconds: number;
  idleTimeoutSupported: boolean;
  maxIdleTimeoutSeconds: number;
  filterIdSemantics: NasCoaFilterIdSemantics;
  maxFilterIds: number;
  multiSessionDynamicAuthorizationSupported: boolean;
}

export interface RadiusUser {
  id: number;
  userUuid: string;
  tenantUuid: string;
  userNo: string;
  displayName?: string;
  userType: string;
  status: RadiusUserStatus;
  validFrom?: string;
  validUntil?: string;
  deletedAt?: string;
  version: number;
}

export interface RadiusUserCreate {
  userNo: string;
  displayName?: string;
  userType: string;
  validFrom?: string;
  validUntil?: string;
  reason: string;
}

export interface RadiusUserIdentityBind {
  identityType: IdentityType;
  scope: IdentityScope;
  identity: string;
  nasIdentity?: string;
}

export interface NasAddress {
  endpointName: string;
  ipAddress: string;
  enabled: boolean;
}

export interface NasDevice {
  nasDeviceId: number;
  businessId: string;
  tenantUuid: string;
  identity: string;
  displayName: string;
  vendorId: string;
  modelId?: string;
  status: NasStatus;
  accountingInterimIntervalMinutes?: number;
  configVersion: number;
  portalVer: 1 | 2;
  addresses: Array<{ endpointName: string; address: number[] | string; enabled: boolean }>;
  secrets?: Array<{ protocol: string; version: number; lifecycleStatus: string }>;
  requireAccessMessageAuthenticator: boolean;
  coaCapabilityProfile?: NasCoaCapabilityProfile;
  macTriggerProfileBinding?: NasMacTriggerProfile;
}

export interface NasMacTriggerProfile {
  vendorProfileId: string;
  vendorProfileVersion: string;
  macTriggerProfileId: string;
  macTriggerProfileVersion: string;
}
export interface NasDeviceCreate {
  identity: string;
  displayName: string;
  vendorId: string;
  modelId?: string;
  accountingInterimIntervalMinutes?: number;
  portalVer?: 1 | 2;
  addresses: NasAddress[];
  macTriggerProfile?: NasMacTriggerProfile;
  requireAccessMessageAuthenticator: boolean;
}

export interface RadiusGroup {
  id: number;
  groupCode: string;
  groupName: string;
  status: string;
  [key: string]: unknown;
}
export interface RadiusTag {
  id: number;
  tagCode: string;
  tagName: string;
  [key: string]: unknown;
}
export interface RadiusDevice {
  id: number;
  userId: number;
  deviceKey: string;
  macAddress?: string;
  deviceType?: string;
  status: string;
  [key: string]: unknown;
}
export interface AuthProvider {
  tenantUuid: string;
  providerId: string;
  providerVersion: string;
  providerType: ProviderType;
  displayName: string;
  contentSha256: string;
  lifecycleStatus: LifecycleStatus;
}
export interface AuthProviderDraftConfiguration {
  providerId: string;
  providerVersion: string;
  providerType: ProviderType;
  displayName: string;
  contentSha256: string;
  configuration: Record<string, unknown>;
}
export interface AuthPolicyCondition {
  conditionGroup: number;
  type: string;
  operator: string;
  value: string;
}
export interface AuthPolicy {
  tenantUuid: string;
  policyId: string;
  policyVersion: string;
  policyName: string;
  priority: number;
  providerId: string;
  providerVersion: string;
  providerType: ProviderType;
  decision: 'AUTHENTICATE' | 'REJECT';
  lifecycleStatus: LifecycleStatus;
  enabled: boolean;
  contentSha256: string;
  conditions: AuthPolicyCondition[];
}
export interface TenantSummary {
  tenantUuid: string;
  tenantCode: string;
  tenantName: string;
}


export interface RadiusSessionAdmin {
  id: number;
  sessionUuid: string;
  nasIdentity: string;
  acctSessionId: string;
  userName?: string;
  callingStationId?: string;
  calledStationId?: string;
  nasPortId?: string;
  nasPort?: number;
  sessionGeneration: number;
  sessionState: 'OPEN' | 'CLOSED';
  lifecycleStatus: string;
  startedAt: string;
  lastAccountingAt: string;
  stoppedAt?: string;
  inputOctets?: string;
  outputOctets?: string;
  sessionTimeSeconds?: number;
  terminateCause?: number;
}
export interface RadiusAccountingEventAdmin {
  id: number;
  eventUuid: string;
  nasIdentity: string;
  eventType: 'START' | 'INTERIM' | 'STOP' | 'NAS_ON' | 'NAS_OFF' | 'OTHER';
  projectionStatus: string;
  acctStatusType: number;
  acctSessionId?: string;
  userName?: string;
  callingStationId?: string;
  calledStationId?: string;
  nasPortId?: string;
  sessionId?: number;
  sessionGeneration?: number;
  inputOctets?: string;
  outputOctets?: string;
  sessionTimeSeconds?: number;
  nasPort?: number;
  terminateCause?: number;
  occurredAt: string;
  receivedAt: string;
}
export interface RadiusUsageFactAdmin {
  id: number;
  eventUuid: string;
  sessionId: number;
  sessionGeneration: number;
  eventType: 'INTERIM' | 'STOP';
  inputOctetsDelta: string;
  outputOctetsDelta: string;
  sessionTimeSecondsDelta: number;
  counterAnomalyMask: number;
  qualityStatus: 'READY' | 'BASELINE_ONLY' | 'REVIEW_REQUIRED';
  occurredAt: string;
  receivedAt: string;
  nasIdentity: string;
  acctSessionId: string;
  userName?: string;
}
export interface RadiusSessionAccountingQuery {
  nasIdentity?: string;
  userName?: string;
  acctSessionId?: string;
  page?: number;
  size?: number;
  startedFrom?: string;
  startedTo?: string;
  occurredFrom?: string;
  occurredTo?: string;
}

const aaa = '/aaa';

export const listRadiusUsers = (params: { userNo?: string; status?: RadiusUserStatus; page?: number; size?: number }): AxiosPromise<PageResult<RadiusUser>> =>
  request({ url: `${aaa}/users`, method: 'get', params });
export const getRadiusUser = (userId: number): AxiosPromise<RadiusUser> =>
  request({ url: `${aaa}/users/${userId}`, method: 'get' });
export const createRadiusUser = (data: RadiusUserCreate): AxiosPromise<RadiusUser> =>
  request({ url: `${aaa}/users`, method: 'post', data });
export const changeRadiusUserStatus = (userId: number, data: { expectedVersion: number; status: RadiusUserStatus; reason: string }) =>
  request({ url: `${aaa}/users/${userId}/status`, method: 'put', data });
export const bindRadiusIdentity = (userId: number, data: RadiusUserIdentityBind) =>
  request({ url: `${aaa}/users/${userId}/identities`, method: 'post', data });
export const disableRadiusIdentity = (identityId: number) =>
  request({ url: `${aaa}/users/identities/${identityId}`, method: 'delete' });
export const replaceRadiusUserPassword = (userId: number, password: string) =>
  request({ url: `${aaa}/users/${userId}/credential`, method: 'put', data: { password }, headers: { repeatSubmit: false } });
export const replaceEapMschapv2Password = (userId: number, password: string) =>
  request({ url: `${aaa}/users/${userId}/eap-mschapv2-credential`, method: 'put', data: { password }, headers: { repeatSubmit: false } });
export const replaceUpstreamCredential = (userId: number, data: { credentialAlias: string; operatorUsername: string; password: string }) =>
  request({ url: `${aaa}/users/${userId}/upstream-credential`, method: 'put', data, headers: { repeatSubmit: false } });
export const revokeUpstreamCredential = (userId: number, credentialAlias = 'default') =>
  request({ url: `${aaa}/users/${userId}/upstream-credential`, method: 'delete', params: { credentialAlias } });

export const listNasDevices = (): AxiosPromise<NasDevice[]> =>
  request({ url: `${aaa}/nas`, method: 'get' });
export const getNasDevice = (nasDeviceId: number): AxiosPromise<NasDevice> =>
  request({ url: `${aaa}/nas/${nasDeviceId}`, method: 'get' });
export const createNasDevice = (data: NasDeviceCreate): AxiosPromise<NasDevice> =>
  request({ url: `${aaa}/nas`, method: 'post', data });
export const changeNasPortalVersion = (id: number, expectedConfigVersion: number, portalVer: 1 | 2) =>
  request({ url: `${aaa}/nas/${id}/portal-version`, method: 'put', data: { expectedConfigVersion, portalVer } });
export const changeNasStatus = (id: number, expectedConfigVersion: number, status: NasStatus) =>
  request({ url: `${aaa}/nas/${id}/status`, method: 'put', data: { expectedConfigVersion, status } });
export const replaceNasAddresses = (id: number, expectedConfigVersion: number, addresses: NasAddress[]) =>
  request({ url: `${aaa}/nas/${id}/addresses`, method: 'put', data: { expectedConfigVersion, addresses } });
export const changeNasMessageAuthenticator = (id: number, expectedConfigVersion: number, required: boolean) =>
  request({ url: `${aaa}/nas/${id}/security/message-authenticator`, method: 'put', data: { expectedConfigVersion, required } });
export const changeNasCoaCapabilityProfile = (
  id: number,
  expectedConfigVersion: number,
  data: NasCoaCapabilityProfile
) => request({
  url: `${aaa}/nas/${id}/coa-capability`,
  method: 'put',
  params: { expectedConfigVersion },
  data
});
export const generateNasRadiusSecret = (id: number) =>
  request({ url: `${aaa}/nas/${id}/secrets/radius/generate`, method: 'post' });
export const generateNasPortalClientSecret = (id: number) =>
  request({ url: `${aaa}/nas/${id}/secrets/portal-client/generate`, method: 'post' });
export const rotateNasPortalClientSecret = (id: number, secret: string) =>
  request({ url: `${aaa}/nas/${id}/secrets/portal-client`, method: 'put', data: { secret }, headers: { repeatSubmit: false } });
export const rotateNasRadiusSecret = (id: number, secret: string) =>
  request({ url: `${aaa}/nas/${id}/secrets/radius`, method: 'put', data: { secret }, headers: { repeatSubmit: false } });

export const listGroups = (): AxiosPromise<RadiusGroup[]> => request({ url: `${aaa}/groups`, method: 'get' });
export const createGroup = (data: { groupCode: string; groupName: string }) => request({ url: `${aaa}/groups`, method: 'post', data });
export const changeGroupStatus = (id: number, status: string) => request({ url: `${aaa}/groups/${id}/status`, method: 'put', data: { status } });
export const setGroupMember = (groupId: number, userId: number, data: { enabled: boolean; effectiveAt?: string; reason: string }) =>
  request({ url: `${aaa}/groups/${groupId}/members/${userId}`, method: 'put', data });
export const listTags = (): AxiosPromise<RadiusTag[]> => request({ url: `${aaa}/tags`, method: 'get' });
export const createTag = (data: { tagCode: string; tagName: string }) => request({ url: `${aaa}/tags`, method: 'post', data });
export const setUserTag = (userId: number, tagId: number, assigned = true) =>
  request({ url: `${aaa}/users/${userId}/tags/${tagId}`, method: 'put', params: { assigned } });
export const listRadiusDevices = (userId?: number): AxiosPromise<RadiusDevice[]> =>
  request({ url: `${aaa}/devices`, method: 'get', params: { userId } });
export const registerRadiusDevice = (data: { userId: number; deviceKey: string; macAddress?: string; deviceType?: string }) =>
  request({ url: `${aaa}/devices`, method: 'post', data });
export const changeRadiusDeviceStatus = (id: number, status: string) =>
  request({ url: `${aaa}/devices/${id}/status`, method: 'put', data: { status } });

export const listAuthProviders = (): AxiosPromise<AuthProvider[]> => request({ url: `${aaa}/auth-providers`, method: 'get' });
export const getAuthProviderDraftConfiguration = (providerId: string, version: string): AxiosPromise<AuthProviderDraftConfiguration> =>
  request({ url: `${aaa}/auth-providers/${providerId}/versions/${version}/draft`, method: 'get' });
export const createAuthProvider = (data: { providerId: string; providerVersion: string; providerType: ProviderType; displayName: string; configuration: Record<string, unknown> }) =>
  request({ url: `${aaa}/auth-providers`, method: 'post', data });
export const updateAuthProvider = (providerId: string, version: string, data: { expectedContentSha256: string; displayName: string; configuration: Record<string, unknown> }) =>
  request({ url: `${aaa}/auth-providers/${providerId}/versions/${version}`, method: 'put', data });
export const discardAuthProvider = (providerId: string, version: string) =>
  request({ url: `${aaa}/auth-providers/${providerId}/versions/${version}`, method: 'delete' });
export const publishAuthProvider = (providerId: string, version: string) =>
  request({ url: `${aaa}/auth-providers/${providerId}/versions/${version}/publish`, method: 'put' });
export const listAuthPolicies = (): AxiosPromise<AuthPolicy[]> => request({ url: `${aaa}/auth-policies`, method: 'get' });
export const createAuthPolicy = (data: Omit<AuthPolicy, 'tenantUuid' | 'lifecycleStatus' | 'contentSha256'>) =>
  request({ url: `${aaa}/auth-policies`, method: 'post', data });
export const updateAuthPolicy = (policyId: string, version: string, data: Omit<AuthPolicy, 'tenantUuid' | 'policyId' | 'policyVersion' | 'lifecycleStatus' | 'contentSha256'> & { expectedContentSha256: string }) =>
  request({ url: `${aaa}/auth-policies/${policyId}/versions/${version}`, method: 'put', data });
export const discardAuthPolicy = (policyId: string, version: string) =>
  request({ url: `${aaa}/auth-policies/${policyId}/versions/${version}`, method: 'delete' });
export const publishAuthPolicy = (policyId: string, version: string) =>
  request({ url: `${aaa}/auth-policies/${policyId}/versions/${version}/publish`, method: 'put' });
export const rollbackAuthPolicy = (policyId: string, sourceVersion: string, targetVersion: string) =>
  request({ url: `${aaa}/auth-policies/${policyId}/versions/${sourceVersion}/rollback`, method: 'post', params: { targetVersion } });

export const listAuthConfigurationAudit = (limit = 100) => request({ url: `${aaa}/audit/auth-configuration`, method: 'get', params: { limit } });
export const listNasSecurityAudit = (limit = 100) => request({ url: `${aaa}/audit/nas-security`, method: 'get', params: { limit } });
export const listUserCredentialAudit = (limit = 100) => request({ url: `${aaa}/audit/user-credentials`, method: 'get', params: { limit } });
export const listCoaTasks = (afterId = 0, limit = 50) => request({ url: `${aaa}/coa-task/reviews`, method: 'get', params: { afterId, limit } });
export const getCoaTaskReviewHistory = (taskId: number, limit = 100) => request({ url: `${aaa}/coa-task/reviews/${taskId}/history`, method: 'get', params: { limit } });
export const recordCoaTaskReview = (taskId: number, data: { reviewUuid: string; disposition: string; note?: string; evidenceReference?: string }) =>
  request({ url: `${aaa}/coa-task/reviews/${taskId}`, method: 'post', data });
export const listDynamicAuthorizationOperations = (afterId = 0, limit = 50) =>
  request({ url: `${aaa}/dynamic-authorization/reviews`, method: 'get', params: { afterId, limit } });
export const getDynamicAuthorizationReviewHistory = (id: number, limit = 100) =>
  request({ url: `${aaa}/dynamic-authorization/reviews/${id}/history`, method: 'get', params: { limit } });
export const recordDynamicAuthorizationReview = (id: number, data: { reviewUuid: string; disposition: string; note?: string; evidenceReference?: string }) =>
  request({ url: `${aaa}/dynamic-authorization/reviews/${id}`, method: 'post', data });

export interface DynamicAuthorizationCoaOperation {
  id: number;
  operationUuid: string;
  sessionUuid: string;
  sessionId: number;
  sessionGeneration: number;
  nasDeviceId: number;
  nasAddress: string;
  nasPort: number;
  nasProfileVersion: number;
  nasConfigVersion: number;
  providerId: string;
  providerVersion: string;
  operationState: string;
  nasErrorCause?: number;
  changeSetJson: string;
  previousAuthorizationSnapshotJson: string;
  targetAuthorizationSnapshotJson: string;
  dispatchIntentAt: string;
  transportHandoffAt?: string;
  nextReconcileAt?: string;
  resolvedAt?: string;
}

export interface DynamicAuthorizationCoaReview {
  id: number;
  reviewUuid: string;
  operationId: number;
  actorId: number;
  assessment: string;
  note?: string;
  evidenceReference?: string;
  observedAt?: string;
  reviewedAt: string;
}

export type DynamicAuthorizationCoaAssessment =
  | 'NAS_CHANGE_CONFIRMED'
  | 'NAS_CHANGE_NOT_CONFIRMED'
  | 'EVIDENCE_RECORDED'
  | 'ESCALATED';

export const listDynamicAuthorizationCoaOperations = (
  afterId = 0,
  limit = 50
): AxiosPromise<DynamicAuthorizationCoaOperation[]> =>
  request({ url: `${aaa}/coa-operations/reviews`, method: 'get', params: { afterId, limit } });

export const getDynamicAuthorizationCoaReviewHistory = (
  operationId: number,
  limit = 100
): AxiosPromise<DynamicAuthorizationCoaReview[]> =>
  request({ url: `${aaa}/coa-operations/reviews/${operationId}/history`, method: 'get', params: { limit } });

export const recordDynamicAuthorizationCoaReview = (
  operationId: number,
  data: {
    reviewUuid: string;
    assessment: DynamicAuthorizationCoaAssessment;
    note?: string;
    evidenceReference?: string;
  }
): AxiosPromise<DynamicAuthorizationCoaReview> =>
  request({ url: `${aaa}/coa-operations/reviews/${operationId}`, method: 'post', data });

export const reconcileAcknowledgedCoaSnapshot = (
  operationId: number,
  data: { reviewUuid: string; note?: string; evidenceReference?: string }
): AxiosPromise<DynamicAuthorizationCoaReview> =>
  request({ url: `${aaa}/coa-operations/reviews/${operationId}/reconcile-acknowledged-snapshot`, method: 'post', data });

export interface DynamicAuthorizationBatchOperation {
  id: number;
  operationUuid: string;
  inboundRequestUuid: string;
  nasDeviceId: number;
  nasIdentity: string;
  operationType: 'COA' | 'DISCONNECT';
  operationState: string;
  responseCode?: number;
  nasErrorCause?: number;
  providerId: string;
  providerVersion: string;
  nasProfileVersion: number;
  nasConfigVersion: number;
  nasAddressHex: string;
  nasPort: number;
  upstreamRequestIdentifier: number;
  requestFingerprint: string;
  selectorsJson: string;
  targetSessionsJson: string;
  changeSetJson?: string;
  dispatchIntentAt: string;
  transportHandoffAt?: string;
  nasAckConfirmedAt?: string;
  localAckReconciled: boolean;
  resolvedAt?: string;
}
export interface DynamicAuthorizationBatchEvent {
  eventUuid: string;
  eventType: string;
  payloadJson: string;
  occurredAt: string;
}
export interface DynamicAuthorizationBatchReview {
  id: number;
  reviewUuid: string;
  operationId: number;
  actorId: number;
  assessment: string;
  note?: string;
  evidenceReference?: string;
  observedAt: string;
  reviewedAt: string;
}
export type DynamicAuthorizationBatchAssessment =
  | 'NAS_ACK_EVIDENCE_CONFIRMED'
  | 'NAS_NAK_EVIDENCE_CONFIRMED'
  | 'OUTCOME_UNKNOWN'
  | 'EVIDENCE_RECORDED'
  | 'ESCALATED'
  | 'LOCAL_ACK_COMMIT_REQUIRES_RECONCILIATION';

export const listDynamicAuthorizationBatchOperations = (
  afterId = 0, limit = 50
): AxiosPromise<DynamicAuthorizationBatchOperation[]> =>
  request({ url: `${aaa}/coa-batch-operations/reviews`, method: 'get', params: { afterId, limit } });
export const getDynamicAuthorizationBatchHistory = (
  operationId: number, limit = 100
): AxiosPromise<DynamicAuthorizationBatchEvent[]> =>
  request({ url: `${aaa}/coa-batch-operations/reviews/${operationId}/history`, method: 'get', params: { limit } });
export const getDynamicAuthorizationBatchReviews = (
  operationId: number, limit = 100
): AxiosPromise<DynamicAuthorizationBatchReview[]> =>
  request({ url: `${aaa}/coa-batch-operations/reviews/${operationId}/reviews`, method: 'get', params: { limit } });
export const reconcileDynamicAuthorizationBatchAckLocally = (
  operationId: number, data: { reviewUuid: string; note: string; evidenceReference: string }
): AxiosPromise<DynamicAuthorizationBatchReview> =>
  request({ url: `${aaa}/coa-batch-operations/reviews/${operationId}/reconcile-acknowledged-sessions`, method: 'post', data });

export const recordDynamicAuthorizationBatchReview = (
  operationId: number,
  data: { reviewUuid: string; assessment: DynamicAuthorizationBatchAssessment; note?: string; evidenceReference?: string }
): AxiosPromise<DynamicAuthorizationBatchReview> =>
  request({ url: `${aaa}/coa-batch-operations/reviews/${operationId}`, method: 'post', data });

export interface AccountingDeliveryUnknownReview {
  id: number;
  deliveryUuid: string;
  sessionUuid: string;
  sessionId: number;
  sessionGeneration: number;
  nasDeviceId: number;
  eventType: string;
  deliveryMode: string;
  destinationType?: string;
  destinationConfigVersion: number;
  endpointHost?: string;
  endpointPort?: number;
  transport?: string;
  deliveryState: string;
  attemptCount: number;
  lastErrorCode?: string;
  blockedEventId?: number;
  createdAt: string;
  updatedAt: string;
}
export interface AccountingDeliveryAttempt {
  id: number;
  deliveryId: number;
  attemptNumber: number;
  attemptState: string;
  startedAt: string;
  completedAt?: string;
  responseCode?: string;
  errorCode?: string;
  remoteIdentifier?: number;
  responseAuthenticatorValid?: boolean;
}
export type AccountingDeliveryReviewAssessment =
  | 'OUTCOME_STILL_UNKNOWN'
  | 'REMOTE_RECEIPT_EVIDENCE_RECORDED'
  | 'ESCALATED';
export interface AccountingDeliveryReview {
  id: number;
  reviewUuid: string;
  deliveryId: number;
  actorId: number;
  assessment: AccountingDeliveryReviewAssessment;
  note?: string;
  evidenceReference?: string;
  reviewedAt: string;
}
export const listUnknownAccountingDeliveries = (
  afterId = 0, limit = 50
): AxiosPromise<AccountingDeliveryUnknownReview[]> =>
  request({ url: `${aaa}/accounting-delivery/reviews`, method: 'get', params: { afterId, limit } });
export const getUnknownAccountingDeliveryAttempts = (
  deliveryId: number, limit = 100
): AxiosPromise<AccountingDeliveryAttempt[]> =>
  request({ url: `${aaa}/accounting-delivery/reviews/${deliveryId}/attempts`, method: 'get', params: { limit } });
export const getUnknownAccountingDeliveryReviews = (
  deliveryId: number, limit = 100
): AxiosPromise<AccountingDeliveryReview[]> =>
  request({ url: `${aaa}/accounting-delivery/reviews/${deliveryId}/history`, method: 'get', params: { limit } });
export const recordUnknownAccountingDeliveryReview = (
  deliveryId: number,
  data: {
    reviewUuid: string;
    assessment: AccountingDeliveryReviewAssessment;
    note?: string;
    evidenceReference?: string;
  }
): AxiosPromise<AccountingDeliveryReview> =>
  request({ url: `${aaa}/accounting-delivery/reviews/${deliveryId}`, method: 'post', data });

export const listTenants = (): AxiosPromise<TenantSummary[]> => request({ url: '/system/tenant/list', method: 'get' });
export const getTenantContext = (): AxiosPromise<TenantSummary> => request({ url: '/system/tenant/context', method: 'get' });
export const switchTenantContext = (tenantUuid: string): AxiosPromise<TenantSummary> =>
  request({ url: `/system/tenant/context/${tenantUuid}`, method: 'put' });

export interface UpstreamDynamicAuthorizationClient {
  id: number;
  providerId: string;
  providerVersion: string;
  secretReferenceId: string;
  sourceAddress: string;
  sourcePort: number;
  enabled: boolean;
  effectiveFrom?: string;
  effectiveUntil?: string;
  version: number;
  createdAt?: string;
  updatedAt?: string;
}
export const createUpstreamServerSecretReference = (providerId: string, providerVersion: string, data: { referenceId: string; sharedSecret: string }) =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/server-secret-references`, method: 'post', data, headers: { repeatSubmit: false } });
export const rotateUpstreamServerSecretReference = (providerId: string, providerVersion: string, referenceId: string, sharedSecret: string) =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/server-secret-references/${referenceId}`, method: 'put', data: { sharedSecret }, headers: { repeatSubmit: false } });
export const disableUpstreamServerSecretReference = (providerId: string, providerVersion: string, referenceId: string) =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/server-secret-references/${referenceId}`, method: 'delete' });
export const listUpstreamDynamicAuthorizationClients = (providerId: string, providerVersion: string): AxiosPromise<UpstreamDynamicAuthorizationClient[]> =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/dynamic-authorization-clients`, method: 'get' });
export const createUpstreamDynamicAuthorizationClient = (providerId: string, providerVersion: string, data: Omit<UpstreamDynamicAuthorizationClient, 'id' | 'providerId' | 'providerVersion' | 'enabled' | 'version' | 'createdAt' | 'updatedAt'>) =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/dynamic-authorization-clients`, method: 'post', data });
export const updateUpstreamDynamicAuthorizationClient = (providerId: string, providerVersion: string, clientId: number, data: Omit<UpstreamDynamicAuthorizationClient, 'id' | 'providerId' | 'providerVersion' | 'enabled' | 'version' | 'createdAt' | 'updatedAt'> & { expectedVersion: number }) =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/dynamic-authorization-clients/${clientId}`, method: 'put', data });
export const setUpstreamDynamicAuthorizationClientEnabled = (providerId: string, providerVersion: string, clientId: number, expectedVersion: number, enabled: boolean) =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/dynamic-authorization-clients/${clientId}/${enabled ? 'enable' : 'disable'}`, method: 'post', params: { expectedVersion } });
export const validateUpstreamDynamicAuthorizationClient = (providerId: string, providerVersion: string, clientId: number) =>
  request({ url: `${aaa}/providers/${providerId}/versions/${providerVersion}/dynamic-authorization-clients/${clientId}/validate`, method: 'post' });
export const listUpstreamDynamicAuthorizationClientAudit = (clientId: number, limit = 100) =>
  request({ url: `${aaa}/audit/upstream-dynamic-authorization-clients/${clientId}`, method: 'get', params: { limit } });

export interface RadiusUserPersonalDataPresence {
  userId: number;
  phonePresent: boolean;
  emailPresent: boolean;
  idNumberPresent: boolean;
  fullNamePresent: boolean;
  addressPresent: boolean;
}
export interface RadiusUserPersonalDataSensitive {
  userId: number;
  phone?: string;
  email?: string;
  idNumber?: string;
  fullName?: string;
  address?: string;
}
export const getRadiusUserPersonalData = (userId: number): AxiosPromise<RadiusUserPersonalDataPresence> =>
  request({ url: `${aaa}/users/${userId}/personal-data`, method: 'get' });
export const replaceRadiusUserPersonalData = (userId: number, data: { phone?: string; email?: string; idNumber?: string; fullName?: string; address?: string; reason: string }) =>
  request({ url: `${aaa}/users/${userId}/personal-data`, method: 'put', data, headers: { repeatSubmit: false } });
export const decryptRadiusUserPersonalData = (userId: number, data: { phone: boolean; email: boolean; idNumber: boolean; fullName: boolean; address: boolean; reason: string }): AxiosPromise<RadiusUserPersonalDataSensitive> =>
  request({ url: `${aaa}/users/${userId}/personal-data/decrypt`, method: 'post', data, headers: { repeatSubmit: false } });

export const createTenant = (data: { tenantCode: string; tenantName: string }): AxiosPromise<TenantSummary> =>
  request({ url: '/system/tenant', method: 'post', data });
export const grantTenantAdministrator = (tenantUuid: string, adminUserId: number) =>
  request({ url: `/system/tenant/${tenantUuid}/administrators/${adminUserId}`, method: 'post' });


export interface QuotaRenewalUnknownOperation {
  id: number;
  operationUuid: string;
  sessionUuid: string;
  sessionId: number;
  sessionGeneration: number;
  leaseUuid: string;
  quotaDimension: 'ONLINE_SECONDS' | 'TRAFFIC_BYTES';
  grantAmount: number;
  nasDeviceId: number;
  operationState: 'UNKNOWN' | 'REVIEW_REQUIRED';
  nasErrorCause?: number;
  dispatchIntentAt: string;
  transportHandoffAt?: string;
  nextReconcileAt?: string;
  resolvedAt?: string;
}
export type QuotaRenewalReviewAssessment = 'OUTCOME_STILL_UNKNOWN' | 'EVIDENCE_RECORDED' | 'ESCALATED';
export interface QuotaRenewalReview {
  id: number;
  reviewUuid: string;
  operationId: number;
  actorId: number;
  assessment: QuotaRenewalReviewAssessment;
  note?: string;
  evidenceReference?: string;
  reviewedAt: string;
}
export const listQuotaRenewalUnknownOperations = (
  afterId = 0, limit = 50
): AxiosPromise<QuotaRenewalUnknownOperation[]> =>
  request({ url: `${aaa}/quota-renewal/reviews`, method: 'get', params: { afterId, limit } });
export const getQuotaRenewalReviewHistory = (
  operationId: number, limit = 100
): AxiosPromise<QuotaRenewalReview[]> =>
  request({ url: `${aaa}/quota-renewal/reviews/${operationId}/history`, method: 'get', params: { limit } });
export const recordQuotaRenewalReview = (
  operationId: number,
  data: { reviewUuid: string; assessment: QuotaRenewalReviewAssessment; note?: string; evidenceReference?: string }
): AxiosPromise<QuotaRenewalReview> =>
  request({ url: `${aaa}/quota-renewal/reviews/${operationId}`, method: 'post', data });


export const listRadiusSessions = (params: RadiusSessionAccountingQuery & { sessionState?: 'OPEN' | 'CLOSED' }): AxiosPromise<PageResult<RadiusSessionAdmin>> =>
  request({ url: `${aaa}/sessions`, method: 'get', params });
export const listRadiusAccountingEvents = (params: RadiusSessionAccountingQuery & { eventType?: string; projectionStatus?: string }): AxiosPromise<PageResult<RadiusAccountingEventAdmin>> =>
  request({ url: `${aaa}/accounting/events`, method: 'get', params });
export const listRadiusUsageFacts = (params: RadiusSessionAccountingQuery & { qualityStatus?: string }): AxiosPromise<PageResult<RadiusUsageFactAdmin>> =>
  request({ url: `${aaa}/accounting/usage-facts`, method: 'get', params });
