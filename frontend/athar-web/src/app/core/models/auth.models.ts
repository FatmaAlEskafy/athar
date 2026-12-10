export type UserRole = 'Reporter' | 'Authority' | 'Admin';

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  phoneNumber?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  expiresAtUtc: string;
  user: UserDto;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
}

/** An account as the admin list shows it. */
export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  phoneNumber?: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string | null;
}

/** A new staff account an admin creates. */
export interface CreateAccountRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  phoneNumber?: string | null;
}
