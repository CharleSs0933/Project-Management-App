import { useId } from "react";
import { cn } from "@/lib/utils";

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

type Props = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: (control: ControlProps) => React.ReactNode;
};

/** Một trường form: nhãn luôn hiện, gợi ý và lỗi nằm dưới, nối với ô nhập cho trình đọc màn hình. */
const FormField = ({ label, required, hint, error, children }: Props) => {
  const id = useId();
  const note = error || hint;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">
        {label}
        {required && (
          <span className="text-destructive" aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>
          {note}
        </p>
      )}
    </div>
  );
};

export default FormField;
