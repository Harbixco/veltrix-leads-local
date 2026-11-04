/**
 * Utilities for formatting and validating Nigerian phone numbers
 * for seamless WhatsApp Web (wa.me) integration.
 */

export const formatNigerianWhatsAppNumber = (phone?: string): string | null => {
  if (!phone) return null;
  // Strip out spaces, dashes, parentheses, plus signs
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (!cleaned) return null;

  // Case 1: Standard local 11-digit format starting with '0' (e.g. 08031234567, 090..., 070...)
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    return '234' + cleaned.slice(1);
  }

  // Case 2: Already has Nigerian country code 234 (e.g. 2348031234567)
  if (cleaned.startsWith('234') && cleaned.length >= 13) {
    return cleaned;
  }

  // Case 3: 10-digit number without leading 0 or country code (e.g. 8031234567)
  if (cleaned.length === 10 && (cleaned.startsWith('7') || cleaned.startsWith('8') || cleaned.startsWith('9'))) {
    return '234' + cleaned;
  }

  // Case 4: International or other valid length
  if (cleaned.length >= 10) {
    if (!cleaned.startsWith('234') && !cleaned.startsWith('0')) {
      return '234' + cleaned;
    }
  }

  return cleaned;
};

export const getDisplayPhoneNumber = (phone?: string): string => {
  if (!phone) return 'No Phone Provided';
  const wa = formatNigerianWhatsAppNumber(phone);
  if (wa && wa.startsWith('234') && wa.length === 13) {
    // Format: +234 803 123 4567
    return `+234 ${wa.slice(3, 6)} ${wa.slice(6, 9)} ${wa.slice(9)}`;
  }
  return phone;
};

