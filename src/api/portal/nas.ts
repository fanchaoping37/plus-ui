import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';

import type { PortalNasDevice, PortalNasIndex, PortalNasIndexForm, PortalNasSecretGenerated, PortalMacTriggerProfileForm } from './types';
export type { PortalNasDevice, PortalNasIndex, PortalNasIndexForm, PortalNasSecretGenerated, PortalMacTriggerProfile, PortalMacTriggerProfileForm } from './types';

const root = '/portal/nas';

export const listPortalNas = (): AxiosPromise<PortalNasDevice[]> =>
  request({ url: root, method: 'get' });

export const getPortalBaseUrl = (): AxiosPromise<string> =>
  request({ url: `${root}/settings/base-url`, method: 'get' });

export const updatePortalBaseUrl = (baseUrl: string) =>
  request({ url: `${root}/settings/base-url`, method: 'put', data: { baseUrl } });

export const createPortalNasIndex = (nasDeviceId: number, data: Pick<PortalNasIndexForm, 'authMode' | 'timeoutMillis'>) =>
  request({ url: `${root}/${nasDeviceId}/indexes`, method: 'post', data });

export const updatePortalNasIndex = (nasDeviceId: number, publicIndex: string, data: PortalNasIndexForm) =>
  request({ url: `${root}/${nasDeviceId}/indexes/${encodeURIComponent(publicIndex)}`, method: 'put', data });

export const deletePortalNasIndex = (nasDeviceId: number, publicIndex: string) =>
  request({ url: `${root}/${nasDeviceId}/indexes/${encodeURIComponent(publicIndex)}`, method: 'delete' });

export const updatePortalNasDestinationIp = (
  nasDeviceId: number, expectedConfigVersion: number, ipAddress: string
) => request({
  url: `${root}/${nasDeviceId}/destination-address`,
  method: 'put',
  data: { expectedConfigVersion, ipAddress }
});

export const updatePortalNasProtocolVersion = (
  nasDeviceId: number, expectedConfigVersion: number, portalVer: 1 | 2
) => request({
  url: `${root}/${nasDeviceId}/protocol-version`,
  method: 'put',
  data: { expectedConfigVersion, portalVer }
});

export const updatePortalNasMacTriggerProfile = (
  nasDeviceId: number, expectedConfigVersion: number, data: PortalMacTriggerProfileForm
) => request({
  url: `${root}/${nasDeviceId}/mac-trigger-profile`,
  method: 'put',
  data: { expectedConfigVersion, ...data }
});

export const generatePortalNasSecret = (nasDeviceId: number): AxiosPromise<PortalNasSecretGenerated> =>
  request({ url: `${root}/${nasDeviceId}/secret/generate`, method: 'post' });

export const rotatePortalNasSecret = (nasDeviceId: number, secret: string) =>
  request({
    url: `${root}/${nasDeviceId}/secret`,
    method: 'put',
    data: { secret },
    headers: { repeatSubmit: false }
  });
