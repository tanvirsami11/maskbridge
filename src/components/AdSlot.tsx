interface AdSlotProps {
  id: string;
}

export function AdSlot({ id }: AdSlotProps) {
  const adsEnabled = import.meta.env.VITE_ENABLE_ADS === 'true';
  if (!adsEnabled) {
    return null;
  }

  return (
    <aside
      id={`ad-slot-${id}`}
      aria-label="Sponsored placement"
      className="my-8 rounded-[14px] border border-dashed border-line-strong bg-surface p-5 text-center"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
        Sponsored Placement ({id})
      </p>
      <p className="mt-1 text-xs text-ink-secondary">
        Ad network container enabled via VITE_ENABLE_ADS. Configure your AdSense or Carbon tag here.
      </p>
    </aside>
  );
}
