// Deterministic routing: customer text never becomes SQL, a table name or a filter.
export type QuickIntent = "rooms" | "menu" | "location" | "contact" | "booking" | "payment" | "private" | "policy" | "amenities" | "availability" | "greeting";
export function classifyQuestion(message: string): QuickIntent | null {
  const text = message.toLowerCase().replace(/[’']/g, "").trim();
  if (/\b(my|our|someone|another|customer|guest)\b/.test(text) && /\b(booking|reservation|payment|receipt|wallet|password|passport|balance|records|details)\b/.test(text) && !/\b(how|can i|do i|where do)\b/.test(text)) return "private";
  if (/\b(available|availability|vacan(?:t|cy)|free rooms?)\b/.test(text) || (text.match(/\b\d{4}-\d{2}-\d{2}\b/g)?.length === 2)) return "availability";
  if (/\b(check[ -]?in|check[ -]?out|cancel(?:lation)?|refund|early arrival|late departure)\b/.test(text)) return "policy";
  if (/\b(pay(?:ment|ments)?|evc|edahab|receipt|crypto|blockchain)\b/.test(text)) return "payment";
  if (/\b(book(?:ing)?|reserve|reservation)\b/.test(text)) return "booking";
  if (/\b(phone|call|contact|email|telephone|reception number)\b/.test(text)) return "contact";
  if (/\b(where|location|address|located|directions)\b/.test(text) && /\b(hotel|nafiis|you|location|address)\b/.test(text)) return "location";
  if (/\b(wi[ -]?fi|internet|amenities|air conditioning|housekeeping|room service|airport pickup)\b/.test(text)) return "amenities";
  if (/\b(menu|food|restaurant|breakfast|lunch|dinner|coffee|tea|shaah|canjeero|bariis|suqaar|baasto|juice|fish)\b/.test(text)) return "menu";
  if (/\b(rooms?|suites?|nightly|rates?|prices?|cost|capacity|guests?|ocean|garden|family)\b/.test(text)) return "rooms";
  // Recognize common Somali questions without inventing hotel facts or confirming a booking.
  if (/\b(bannaan|banaan|diyaar)\b/.test(text) && /\b(qol|qolal|qolka)\b/.test(text)) return "availability";
  if (/\b(halkee|xaggee|xagee|cinwaan|goobta)\b/.test(text) && /\b(hoteelka|hotel|nafiis|cinwaan|goobta)\b/.test(text)) return "location";
  if (/\b(taleefan|telefoon|taleefanka|telefoonka)\b/.test(text) || /\blambarka (reception|soo dhoweynta)\b/.test(text)) return "contact";
  if (/\b(sidee|ma)\b/.test(text) && /\b(qabsan|qabsadaa|qabsado|qabsanayaa)\b/.test(text)) return "booking";
  if (/\b(qol|qolal|qolka|qiimaha qolalka)\b/.test(text)) return "rooms";
  if (/\b(menu-ga|cuntada|maqaayadda|maqaayada|quraac|qado|casho)\b/.test(text)) return "menu";
  if (/^(hi|hello|hey|good morning|good evening|thanks|thank you|salaan|asc|waad mahadsan tahay)[!.\s]*$/.test(text)) return "greeting";
  return null;
}

export type RoomRow = { name: string; booking_code: string | null; base_price: number | string; capacity: number };
export type MenuRow = { name: string; category: string; price: number | string };
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
function price(value: number | string): string | null {
  if (typeof value !== "number" && (typeof value !== "string" || !/^\d+(?:\.\d+)?$/.test(value.trim()))) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? dollars.format(amount) : null;
}

const terms = (value: string) => value.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(" ") || "";
function mentions(text: string, label: string) {
  const value = terms(label);
  return value !== "" && ` ${text} `.includes(` ${value} `);
}

export function roomAnswer(rows: RoomRow[], question: string) {
  const text = terms(question);
  const specific = rows.filter(row => (row.booking_code && mentions(text, row.booking_code)) || mentions(text, row.name));
  const selected = specific.length ? specific : rows;
  if (!selected.length) return "There are no active room types listed right now. Please contact reception.";
  return `Current listed base rates:\n${selected.map(row => {
    const rate = price(row.base_price);
    const occupancy = Number.isSafeInteger(row.capacity) && row.capacity > 0
      ? `, up to ${row.capacity} guests` : "";
    return `${row.name}: ${rate === null ? "rate not listed" : `${rate} per night`}${occupancy}.`;
  }).join("\n")}\n\nUse Book a room to check dates and the final booking total. These rates do not confirm availability.`;
}

export function menuAnswer(rows: MenuRow[], question: string) {
  if (!rows.length) return "There are no available menu items listed right now. Please contact reception.";
  const text = terms(question);
  const specific = rows.filter(row => mentions(text, row.name));
  const category = rows.filter(row => mentions(text, row.category));
  const selected = (specific.length ? specific : category.length ? category : rows).slice(0, 20);
  return `Currently listed menu items:\n${selected.map(row => `${row.name}: ${price(row.price) ?? "price not listed"}`).join("\n")}\n\nSee Dining for the full menu. Please confirm allergens and dietary requirements with restaurant staff.`;
}
