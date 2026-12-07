"use client";

import { deleteLinkAction } from "@/app/admin/actions";

export function DeleteButton({ id, slug }: { id: number; slug: string }) {
  return (
    <form
      action={deleteLinkAction}
      onSubmit={(e) => {
        if (!confirm(`Delete /${slug} and all of its click history? This cannot be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="pressable inline-flex h-11 items-center border border-pink px-4 font-mono text-sm text-pink hover:bg-pink hover:text-black">
        Delete link
      </button>
    </form>
  );
}
