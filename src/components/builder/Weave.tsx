/**
 * The Builder weave: a 5x5 mark of the five brights alternating with their deep tones (official artwork
 * from the Builder design tool, public/brand/builder/weave.svg). It sits beside the AWS logo.
 */
export function Weave({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/builder/weave.svg" alt="" aria-hidden="true" className={`block aspect-square [image-rendering:pixelated] ${className}`} draggable={false} />;
}
