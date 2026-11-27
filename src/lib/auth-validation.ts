export interface RegistrationDetails {
  firstName: string;
  lastName: string;
  accountType: string;
  phone?: string;
  businessName?: string;
  serviceArea?: string;
  description?: string;
}

/** Shared by registration and missing-profile recovery. Never accepts an admin role. */
export function registrationMetadata(details: RegistrationDetails) {
  if (!details.firstName.trim() || !details.lastName.trim() ||
      !['Customer', 'Service Provider'].includes(details.accountType)) {
    throw new Error('Enter your name and choose Customer or Service Provider.');
  }
  return {
    first_name: details.firstName.trim(),
    last_name: details.lastName.trim(),
    phone: details.phone?.trim() || null,
    account_type: details.accountType,
    business_name: details.businessName?.trim() || null,
    service_area: details.serviceArea?.trim() || null,
    description: details.description?.trim() || null,
  };
}

export function recoveryPasswordError(password: string, confirmation: string): string | null {
  if (password.length < 8) return 'Use a password with at least 8 characters.';
  if (password !== confirmation) return 'Both passwords must match.';
  return null;
}
