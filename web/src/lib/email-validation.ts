/**
 * Strict e-mail checks for the order form: the certificate is sent to this
 * address, so a typo means a lost order. Syntax check + common-typo hints.
 */

// local@domain.tld — no spaces, no consecutive/edge dots, TLD of 2+ letters
const EMAIL_RE =
  /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+'-]{1,64}(?<!\.)@(?=.{3,253}$)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

export function validateEmail(raw: string): string | null {
  const v = raw.trim();
  if (!v) return "L'adresse e-mail est obligatoire";
  if (!v.includes("@")) return "Il manque le « @ » dans l'adresse e-mail";
  if ((v.match(/@/g) ?? []).length > 1) return "L'adresse e-mail ne doit contenir qu'un seul « @ »";
  const [, domain = ""] = v.split("@");
  if (!domain.includes(".")) return "Il manque l'extension du domaine (ex : .com, .tn)";
  if (!EMAIL_RE.test(v)) return "Adresse e-mail invalide — vérifiez l'orthographe";
  return null;
}

export const isValidEmail = (v: string) => validateEmail(v) === null;

const KNOWN_DOMAINS = [
  "gmail.com", "hotmail.com", "hotmail.fr", "outlook.com", "outlook.fr", "yahoo.com", "yahoo.fr",
  "icloud.com", "live.com", "live.fr", "msn.com", "gnet.tn", "topnet.tn", "planet.tn",
];

const TYPOS: Record<string, string> = {
  "gmail.co": "gmail.com", "gmail.cm": "gmail.com", "gmail.fr": "gmail.com", "gmial.com": "gmail.com",
  "gmal.com": "gmail.com", "gamil.com": "gmail.com", "gmaill.com": "gmail.com", "gnail.com": "gmail.com",
  "gmail.con": "gmail.com", "gmail.om": "gmail.com", "hotmial.com": "hotmail.com", "hotmal.com": "hotmail.com",
  "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com", "hotmai.com": "hotmail.com", "yahou.fr": "yahoo.fr",
  "yaho.fr": "yahoo.fr", "yahoo.co": "yahoo.com", "outlok.com": "outlook.com", "outllok.com": "outlook.com",
  "iclod.com": "icloud.com", "icloud.co": "icloud.com",
};

function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** "amine@gmial.com" → "amine@gmail.com"; null when nothing to suggest */
export function suggestEmail(raw: string): string | null {
  const v = raw.trim().toLowerCase();
  const at = v.lastIndexOf("@");
  if (at < 1) return null;
  const local = v.slice(0, at);
  const domain = v.slice(at + 1);
  if (!domain || KNOWN_DOMAINS.includes(domain)) return null;
  if (TYPOS[domain]) return `${local}@${TYPOS[domain]}`;
  let best: string | null = null;
  let bestD = 3;
  for (const k of KNOWN_DOMAINS) {
    const dd = distance(domain, k);
    if (dd < bestD) { bestD = dd; best = k; }
  }
  // short domains need a closer match to avoid flagging legit ones (live.tn ≠ live.fr)
  const max = domain.length >= 9 ? 2 : 1;
  return best && bestD <= max ? `${local}@${best}` : null;
}
