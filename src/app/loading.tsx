import React from 'react';

export default function Loading() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-border border-t-scarlet animate-spin" />
        <p className="text-xs font-medium text-muted-foreground">Loading seqoy…</p>
      </div>
    </div>
  );
}
