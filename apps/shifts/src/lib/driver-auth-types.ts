export type OtpPurpose = 'register' | 'reset';

export interface DriverAccount {
  id: string;
  phone: string;
  driverName: string;
  passwordHash: string | null;
  /** Admin-only recoverable password (set on create/reset). */
  passwordPlain: string | null;
  passwordRequestedAt: string | null;
  isActive: boolean;
  passwordSetAt: string | null;
  /** Public URL of profile photo */
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DriverPasswordRequest {
  id: string;
  phone: string;
  driverName: string | null;
  status: 'open' | 'resolved';
  createdAt: string;
  resolvedAt: string | null;
}

export interface DriverSessionPayload {
  accountId: string;
  phone: string;
  driverName: string;
  exp: number;
}

export interface CreateDriverAccountInput {
  phone: string;
  driverName: string;
  /** Plain password; hashed on the server before storage. */
  password: string;
}
