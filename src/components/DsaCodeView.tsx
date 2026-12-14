import { useEffect, useState } from 'react';
import { Check, Code2, Copy, Database, FolderTree } from 'lucide-react';
import type { SourceFileEntry } from '../types.ts';

export function DsaCodeView() {
  const [files, setFiles] = useState<SourceFileEntry[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/source-files')
      .then((res) => res.json())
      .then((data: SourceFileEntry[]) => {
        setFiles(data);
        if (data.length > 0) setSelectedPath(data[0].path);
      })
      .catch(() => {});
  }, []);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0] ?? null;

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const dsaCatalog = [
    {
      name: 'ArrayList',
      usage: 'Stores dynamic collections of patients and doctors with fast index traversal',
      files: 'PatientManager.java, DoctorManager.java, HospitalManager.java',
    },
    {
      name: 'HashMap',
      usage: 'O(1) average lookup of registered patients by Patient ID and hospitals by ID',
      files: 'PatientManager.java, HospitalManager.java, structures.ts',
    },
    {
      name: 'Priority Queue + Binary Min-Heap',
      usage: 'Maintains Critical (1) > High (2) > Medium (3) > Low (4) emergency order via heapifyUp & heapifyDown',
      files: 'EmergencyQueue.java, structures.ts',
    },
    {
      name: 'Queue (FIFO)',
      usage: 'Processes non-emergency outpatient waiting lines strictly First-In, First-Out',
      files: 'NormalQueue.java, structures.ts',
    },
    {
      name: 'Sorting (MergeSort / Comparator)',
      usage: 'Deterministic O(n log n) sorting of patients by ID/Name/Age and appointments by Date/Time',
      files: 'PatientManager.java, AppointmentManager.java, structures.ts',
    },
    {
      name: 'Searching (Binary Search & Hash)',
      usage: 'Fast lookup of Patient IDs, hospital-filtered doctors, and date-slot conflicts',
      files: 'PatientManager.java, DoctorManager.java, structures.ts',
    },
  ];

  return (
    <div className="space-y-6">
      {/* DSA Architecture Summary */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#102A43] via-[#1976D2] to-[#009688] text-white">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Code2 className="w-5 h-5" />
            DSA Architecture, Java Backend & MySQL Source Explorer
          </h2>
          <p className="text-xs text-blue-100 mt-0.5">
            Inspect the modular Java + JDBC classes and MySQL HospitalDB.sql included in this project
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dsaCatalog.map((item) => (
            <div key={item.name} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
              <div className="text-sm font-bold text-[#1976D2]">{item.name}</div>
              <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{item.usage}</p>
              <div className="font-mono text-[11px] text-slate-500 mt-2">{item.files}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive File Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 text-sm font-bold text-slate-900">
            <FolderTree className="w-4 h-4 text-[#1976D2]" />
            Java & MySQL Project Files
          </div>
          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {files.map((file) => {
              const isSelected = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-2.5 text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected ? 'bg-[#E3F2FD] text-[#1976D2] font-bold' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-mono truncate">{file.path.split('/').pop()}</span>
                  <span className="text-[11px] text-slate-400 shrink-0">{file.category}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#102A43] text-slate-100 rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-xs text-blue-200 truncate">
              <Database className="w-4 h-4 shrink-0" />
              <span className="truncate">{activeFile?.path || 'Loading...'}</span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Code'}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto max-h-[520px] text-slate-100">
            <code>{activeFile?.content || ''}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
