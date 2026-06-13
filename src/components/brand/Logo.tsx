import { cn } from "@/lib/utils";

export function Logo({
  className,
  size = 28,
}: {
  className?: string;
  showText?: boolean;
  size?: number;
}) {
  const height = size;
  const width = Math.round((358 / 127) * height);

  return (
    <div className={cn("flex items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="TapTv"
        width={width}
        height={height}
        className="shrink-0 brightness-0 invert"
      />
    </div>
  );
}
