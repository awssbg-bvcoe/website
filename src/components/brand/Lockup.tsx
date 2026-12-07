import Image from "next/image";
import { AwsLogo } from "@/components/builder/AwsLogo";
import { Weave } from "@/components/builder/Weave";

/**
 * The group's lockup in the AWS Builder system: AWS logo, the weave, then the community label
 * ("Student Builder Group") and our place, as the Builder templates sign off. The Bharati Vidyapeeth
 * crest follows after a hairline (user request 2026-11-24).
 */
export function Lockup({
  compact = false,
  className = "",
  aws = true,
  awsClassName = "",
  college = true,
  collegeClassName = "",
  textClassName = "",
}: {
  compact?: boolean;
  className?: string;
  /** Kept for older callers; the weave replaces the program icon. */
  iconClassName?: string;
  /** Show the AWS logo. */
  aws?: boolean;
  /** Extra classes for the AWS logo (e.g. to hide it on small screens). */
  awsClassName?: string;
  /** Show the Bharati Vidyapeeth crest after a hairline. */
  college?: boolean;
  /** Extra classes for the crest + hairline group. */
  collegeClassName?: string;
  /** Extra classes for the label text (e.g. `max-sm:sr-only` in the nav). */
  textClassName?: string;
}) {
  const crestH = compact ? 36 : 40;
  return (
    <span className={`inline-flex items-center ${compact ? "gap-2.5" : "gap-3"} ${className}`}>
      {aws && <AwsLogo className={`${compact ? "h-[22px]" : "h-7"} w-auto text-current ${awsClassName}`} />}
      <Weave className={compact ? "h-7" : "h-9"} />
      <span className={`font-mono leading-[1.2] ${textClassName}`}>
        <span className={`block ${compact ? "text-[0.8rem]" : "text-[0.95rem]"}`}>Student Builder Group</span>
        <span className={`block text-current/65 ${compact ? "text-[0.7rem]" : "text-[0.78rem]"}`}>BVCOE, New Delhi</span>
      </span>
      {college && (
        <span className={`inline-flex shrink-0 items-center ${compact ? "gap-2.5" : "gap-3"} ${collegeClassName}`}>
          <span aria-hidden="true" className={`block w-px self-stretch bg-current/30 ${compact ? "my-1" : "my-0.5"}`} />
          {/* Official crest in its own colours: never recoloured or redrawn */}
          <Image
            src="/brand/mark/bvp.png"
            alt="Bharati Vidyapeeth"
            width={Math.round(crestH * CREST_RATIO)}
            height={crestH}
            className={`block w-auto shrink-0 object-contain ${compact ? "h-7 lg:h-9" : "h-10"}`}
            draggable={false}
          />
        </span>
      )}
    </span>
  );
}

const CREST_RATIO = 375 / 180;
