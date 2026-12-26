import type { ButtonHTMLAttributes, ReactNode } from "react";

const BUTTON_STYLE = {
  primary: "bg-teal-800 text-white hover:bg-teal-900",
  secondary: "border border-stone-400 bg-white text-stone-900 hover:bg-stone-100",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON_STYLE }) {
  return (
    <button
      type="button"
      className={`min-h-12 cursor-pointer rounded-xl px-5 py-1 font-bold disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_STYLE[variant]} ${className}`}
      {...props}
    />
  );
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-red-900">
      {children}
    </div>
  );
}

export function Loading({ children, onCancel }: { children: ReactNode; onCancel?: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-8 text-center"
    >
      <span className="size-9 animate-spin rounded-full border-4 border-teal-800 border-t-transparent motion-reduce:animate-none" />
      <div>{children}</div>
      {onCancel && (
        <Button variant="secondary" onClick={onCancel}>
          منسوخ کریں
        </Button>
      )}
    </div>
  );
}
