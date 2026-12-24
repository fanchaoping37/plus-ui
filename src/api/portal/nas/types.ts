export interface PortalNasIndex {
  publicIndex: string;
  authMode: 'PAP' | 'CHAP';
  timeoutMillis: number;
  enabled: boolean;
  portalUrl?: string | null;
}

export interface PortalMacTriggerProfile {
  vendorProfileId: string;
  vendorProfileVersion: string;
  macTriggerProfileId: string;
  macTriggerProfileVersion: string;
}

export interface PortalMacTriggerProfileForm extends PortalMacTriggerProfile {
  enabled: boolean;
}

export interface PortalNasDevice {
  nasDeviceId: number;
  businessId: string;
  identity: string;
  displayName: string;
  status: 'ENABLED' | 'DISABLED';
  configVersion: number;
  portalVer: 1 | 2;
  portalDestinationIp?: string | null;
  portalSecretConfigured: boolean;
  macTriggerProfileBinding?: PortalMacTriggerProfile | null;
  indexes: PortalNasIndex[];
}

export interface PortalNasIndexForm {
  authMode: 'PAP' | 'CHAP';
  timeoutMillis: number;
  enabled?: boolean;
}

export interface PortalNasSecretGenerated {
  binding: {
    protocol: string;
    secretReference: string;
    secretVersion: string;
    lifecycleStatus: 'CURRENT';
  };
  secret: string;
}
