export function bookingDateForOption(option: string, now = new Date()): string {
  const date = new Date(now);
  const days = option === 'Today' ? 0 : option === 'Tomorrow' ? 1 : option === 'In 2 Days' ? 2 : option === 'This Weekend' ? (6 - date.getDay() + 7) % 7 : null;
  if (days === null) throw new Error('Choose a valid booking date.');
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
