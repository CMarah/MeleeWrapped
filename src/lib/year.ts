// The wrapped year: during December it's the current year, otherwise the previous one.
export const current_year = (() => {
  const now = new Date();
  if (now.getMonth() === 11) return now.getFullYear();
  return now.getFullYear() - 1;
})();
