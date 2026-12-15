/**
 * Time-tracking & duration helpers for Lead Management (Section 4.6 of PDF).
 */
function diffInMinutes(startDate, endDate = new Date()) {
  if (!startDate) return 0;
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  return Math.max(0, Math.round((end - start) / 60000));
}

function diffInHours(startDate, endDate = new Date()) {
  return Number((diffInMinutes(startDate, endDate) / 60).toFixed(2));
}

function formatDurationMinutes(totalMinutes) {
  if (!totalMinutes || totalMinutes <= 0) return '0 mins';
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const mins = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins || !parts.length) parts.push(`${mins}m`);
  return parts.join(' ');
}

module.exports = {
  diffInMinutes,
  diffInHours,
  formatDurationMinutes,
};
