export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-purple-100 text-purple-700 border-purple-200',
  conference: 'bg-sky-100 text-sky-700 border-sky-200',
  sports: 'bg-amber-100 text-amber-800 border-amber-200',
  theatre: 'bg-rose-100 text-rose-700 border-rose-200',
};

export function getCategoryBadgeClass(category: string): string {
  return (
    CATEGORY_COLORS[category.toLowerCase()] ??
    'bg-slate-100 text-slate-700 border-slate-200'
  );
}
