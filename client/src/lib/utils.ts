import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '-';
  
  if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(1)}M`;
  } else if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(0)}K`;
  } else {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '-';
  
  return format(new Date(date), 'MMM d, yyyy');
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return '-';
  
  return format(new Date(date), 'MMM d, yyyy h:mm a');
}

export function formatTimeAgo(date: Date | string | null | undefined): string {
  if (!date) return '-';
  
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export const dealStages = [
  { value: 'Lead', label: 'Lead' },
  { value: 'Contacted', label: 'Contacted' },
  { value: 'Demo Scheduled', label: 'Demo Scheduled' },
  { value: 'Proposal', label: 'Proposal' },
  { value: 'Negotiation', label: 'Negotiation' },
  { value: 'Won', label: 'Won' },
  { value: 'Lost', label: 'Lost' }
];

export const leadStatuses = [
  { value: 'New', label: 'New' },
  { value: 'Contacted', label: 'Contacted' },
  { value: 'Qualified', label: 'Qualified' },
  { value: 'Disqualified', label: 'Disqualified' }
];

export const businessTypes = [
  { value: 'Agriculture', label: 'Agriculture' },
  { value: 'Equipment', label: 'Equipment' }
];

export function getStageBackgroundColor(stage: string): string {
  switch (stage) {
    case 'Won':
      return 'bg-green-100 text-secondary';
    case 'Lost':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-primary/10 text-primary';
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'New':
      return 'bg-blue-100 text-blue-800';
    case 'Contacted':
      return 'bg-yellow-100 text-yellow-800';
    case 'Qualified':
      return 'bg-green-100 text-green-800';
    case 'Disqualified':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export function getTypeColor(type: string): string {
  switch (type) {
    case 'Agriculture':
      return 'bg-green-100 text-secondary';
    case 'Equipment':
      return 'bg-blue-100 text-primary';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}
