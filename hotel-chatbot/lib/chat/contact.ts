// Integration-template examples must not appear as usable reception details.
export function publicPhone(value?: string | null) {
  const label = value?.trim() || "";
  if (!/^\+?[\d ().-]+$/.test(label)) return null;
  const digits = label.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15 || /^(?:1)?\d{3}55501\d{2}$/.test(digits)) return null;
  return { label, href: `tel:${label.startsWith("+") ? "+" : ""}${digits}` };
}

export function publicEmail(value?: string | null) {
  const email = value?.trim() || "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (/(?:@|\.)example\.(?:com|net|org|invalid)$/i.test(email)) return null;
  return email;
}

export function publicAddress(value?: string | null) {
  const address = value?.trim() || "";
  return address && !/\byour (?:street|address|district|country|city)\b/i.test(address) ? address : null;
}
