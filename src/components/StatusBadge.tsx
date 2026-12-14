import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { AppointmentStatus, EmergencyPriority } from '../types.ts';

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  if (status === 'Confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E8F5E9] text-[#2E7D32] border border-[#2E7D32]/20 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Confirmed
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E3F2FD] text-[#1976D2] border border-[#1976D2]/20 whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#FFEBEE] text-[#D32F2F] border border-[#D32F2F]/20 whitespace-nowrap shrink-0">
      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
      Cancelled
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: EmergencyPriority }) {
  if (priority === 'Critical') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#D32F2F] text-white whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        P1 · Critical
      </span>
    );
  }
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#FFF3E0] text-[#E65100] border border-[#E65100]/25 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        P2 · High
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#FFF8E1] text-[#B7791F] border border-[#F9A825]/40 whitespace-nowrap shrink-0">
        P3 · Medium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E0F2F1] text-[#00796B] border border-[#009688]/25 whitespace-nowrap shrink-0">
      P4 · Low
    </span>
  );
}
