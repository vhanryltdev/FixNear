import { providerOnboardingPayload } from './provider-onboarding.ts';
import type { ProviderOnboarding } from './provider-onboarding';

export interface RegistrationDetails {
  firstName: string;
  lastName: string;
  accountType: string;
  phone?: string;
  businessName?: string;
  serviceArea?: string;
  description?: string;
  providerSetup?: ProviderOnboarding;
}

/** Shared by registration and missing-profile recovery. Never accepts an admin role. */
export function registrationMetadata(details: RegistrationDetails) {
  if (!details.firstName.trim() || !details.lastName.trim() || details.firstName.trim().length > 160 || details.lastName.trim().length > 160 ||
      !['Customer', 'Service Provider'].includes(details.accountType)) {
    throw new Error('Enter your name and choose Customer or Service Provider.');
  }
  return {
    first_name: details.firstName.trim(),
    last_name: details.lastName.trim(),
    phone: details.phone?.trim() || null,
    account_type: details.accountType,
    business_name: details.providerSetup?.businessName.trim() || details.businessName?.trim() || null,
    service_area: details.serviceArea?.trim() || null,
    description: details.providerSetup?.description.trim() || details.description?.trim() || null,
    ...(details.accountType === 'Service Provider' && details.providerSetup
      ? { provider_onboarding: providerOnboardingPayload(details.providerSetup) } : {}),
  };
}

export function phoneNumberError(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  return /^[+\d\s().-]+$/.test(phone) && digits.length >= 7 && digits.length <= 15
    ? null : 'Enter a valid phone number with 7 to 15 digits.';
}

export function recoveryPasswordError(password: string, confirmation: string): string | null {
  if (password.length < 8) return 'Use a password with at least 8 characters.';
  if (password !== confirmation) return 'Both passwords must match.';
  return null;
}

export function registrationCredentialsError(email: string, password: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
  if (password.length < 8) return 'Use a password with at least 8 characters.';
  return null;
}

export function isDuplicateSignup(user: { identities?: unknown[] } | null): boolean {
  // Supabase may return an obfuscated success for an existing confirmed email.
  return !!user && Array.isArray(user.identities) && user.identities.length === 0;
}
