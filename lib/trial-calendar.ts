export const trialMap = "https://maps.app.goo.gl/nrrP1TPuxxkjaiPz5";
export type TrialCard = { uid: string; starts: string; teacher: string; duration: number };

const utc = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escapeText = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/([,;])/g, "\\$1");

// Fold at 75 UTF-8 octets, never in the middle of a multibyte character.
function fold(line: string) {
  const encoder = new TextEncoder();
  let row = "";
  let size = 0;
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    if (size + n > 75) { row += "\r\n "; size = 1; }
    row += ch;
    size += n;
  }
  return row;
}

export function trialCalendar(pass: TrialCard, title: string, now = new Date()) {
  // UTC instants preserve the actual appointment even on phones set to a different zone.
  const start = new Date(pass.starts);
  const end = new Date(start.getTime() + pass.duration * 60_000);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Averna//Trial lesson//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", "UID:" + pass.uid + "@averna.uz", "DTSTAMP:" + utc(now),
    "DTSTART:" + utc(start), "DTEND:" + utc(end), "STATUS:CONFIRMED",
    "SUMMARY:" + escapeText("Averna · " + title),
    "DESCRIPTION:" + escapeText(pass.teacher + "\n" + trialMap),
    "LOCATION:Averna Learning Centre\\, Fergana",
    "URL:" + trialMap, "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}
