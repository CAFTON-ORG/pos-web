"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

/** The 6-digit code from an email, in two groups of three (resetting a password, signing up). */
export function OtpCodeField({
  value,
  onChange,
  onBlur,
  onComplete,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onComplete?: () => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <InputOTP
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      autoComplete="one-time-code"
      autoFocus
      aria-label="6-digit code"
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      onComplete={onComplete}
      disabled={disabled}
      containerClassName="justify-center gap-2"
    >
      {[0, 3].map((start, group) => (
        <div key={start} className="contents">
          {group > 0 && <InputOTPSeparator />}
          <InputOTPGroup>
            {[start, start + 1, start + 2].map((index) => (
              <InputOTPSlot key={index} index={index} aria-invalid={invalid} className="size-12 text-lg" />
            ))}
          </InputOTPGroup>
        </div>
      ))}
    </InputOTP>
  );
}
