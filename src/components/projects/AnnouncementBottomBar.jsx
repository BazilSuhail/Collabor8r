import Button from "../ui/Button.jsx";

// Phone-only strip. BottomNav is fixed at bottom 10px + safe-area, ~64px tall, z-40, so this sits above it.
export default function AnnouncementBottomBar({ onOpen, onNew, canPost = false }) {
  return (
    <nav
      aria-label="Announcements"
      className="md:hidden fixed inset-x-[10px] bottom-[calc(82px_+_env(safe-area-inset-bottom))] z-30 flex items-center gap-[8px] rounded-[18px] border border-line bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] p-[6px] shadow-[0_18px_40px_-16px_#140e0a8c] [-webkit-backdrop-filter:blur(16px)_saturate(1.3)] [backdrop-filter:blur(16px)_saturate(1.3)]"
    >
      <Button variant="soft" icon="bell" className="min-h-[44px] flex-1 justify-center" onClick={onOpen}>
        Announcements
      </Button>
      {canPost ? (
        <Button variant="ember" icon="plus" className="min-h-[44px] justify-center" onClick={onNew}>
          New
        </Button>
      ) : null}
    </nav>
  );
}
