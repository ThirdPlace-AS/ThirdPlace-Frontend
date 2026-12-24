/**
 * A phone number shown with only its country code and last three digits
 * («+47 ••• •• 567»), as a code is said to go to it (controls review
 * 2026-12-24, items 6/7). "" when there is no number.
 */
export function maskPhone(phone: string): string {
  const t = phone.trim();
  if (!t) return "";
  const m = /^(\+\d{1,3})\s+(.*)$/.exec(t);
  const head = m ? `${m[1]} ` : "";
  const rest = m?.[2] ?? t;
  const total = rest.replace(/\D/g, "").length;
  let seen = 0;
  return (
    head +
    rest.replace(/\d/g, (d) => {
      seen += 1;
      return seen > total - 3 ? d : "•";
    })
  );
}
