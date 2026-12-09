export function Icon({
  name,
  className = 'ic',
  size,
}: {
  name: string;
  className?: string;
  size?: number;
}) {
  return (
    <svg className={className} width={size} height={size} aria-hidden="true">
      <use href={`#${name}`} />
    </svg>
  );
}
