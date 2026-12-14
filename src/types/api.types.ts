export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface TeacherPermissions {
  canCollectFee: boolean;
  canTakeAttendance: boolean;
  canManageResults: boolean;
  canSendSms: boolean;
}

export interface AuthUser {
  id: string;
  userId: string;
  phone: string;
  role: UserRole;
  nameEn?: string | null;
  nameBn?: string | null;
  permissions?: TeacherPermissions | null;
}

export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface RefreshResponseData {
  accessToken: string;
  refreshToken?: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: Record<string, string[]>;
}