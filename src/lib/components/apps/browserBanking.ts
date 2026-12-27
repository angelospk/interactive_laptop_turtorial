export type PasswordStrength = 'weak' | 'strong';

export function getPasswordStrength(password: string): PasswordStrength {
	if (password.length < 4) return 'weak';
	if (password.length >= 8 && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) {
		return 'strong';
	}
	return 'weak';
}
