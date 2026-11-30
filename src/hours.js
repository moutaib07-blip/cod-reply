// Business hours evaluated in the page's own timezone, not the server's.
export function hourIn(timezone, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: 'numeric',
    hour12: false,
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === 'hour');
  return Number(hour?.value ?? 0);
}

export function isOpen({ timezone, openHour, closeHour }, date = new Date()) {
  const h = hourIn(timezone, date);
  if (openHour === closeHour) return true;            // always open
  if (openHour < closeHour) return h >= openHour && h < closeHour;
  return h >= openHour || h < closeHour;              // window crosses midnight
}
