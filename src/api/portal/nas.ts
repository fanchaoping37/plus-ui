import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';

export interface PortalNasIndex {
  publicIndex: string;
  authMode: 'PAP' | 'CHAP';
  timeoutMillis: number;
  enabled: boolean;
  portalUrl?: string;
}

export interface PortalNasDevice {
  nasDeviceId: number;
  businessId: string;
  identity: string;
  displayName: string;
  status: 'ENABLED' | 'DISABLED';
  configVersion: number;
  portalVer: 1 | 2;
  portalDestinationIp?: string;
  portalSecretConfigured: boolean;
  indexes: PortalNasIndex[];
}

export interface PortalNasIndexForm {
  authMode: 'PAP' | 'CHAP';
  timeoutMillis: number;
  enabled?: boolean;
}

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

export const generatePortalNasSecret = (nasDeviceId: number) =>
  request({ url: `${root}/${nasDeviceId}/secret/generate`, method: 'post' });

export const rotatePortalNasSecret = (nasDeviceId: number, secret: string) =>
  request({
    url: `${root}/${nasDeviceId}/secret`,
    method: 'put',
    data: { secret },
    headers: { repeatSubmit: false }
  });
