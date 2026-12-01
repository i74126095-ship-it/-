type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  inputMode?: "text" | "numeric";
  hint?: string;
  error?: string;
  autoFocus?: boolean;
};

/** 大輸入框：高 64px 以上、字 28px；錯誤用文字說明，不只靠顏色 */
export function BigInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  inputMode = "text",
  hint,
  error,
  autoFocus,
}: Props) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[28px] font-bold">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        autoFocus={autoFocus}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`min-h-[64px] w-full rounded-2xl border-[3px] bg-card px-5 text-[28px] ${
          error ? "border-danger" : "border-line"
        }`}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[24px] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[24px] font-bold text-danger">
          ⚠ {error}
        </p>
      )}
    </div>
  );
}
