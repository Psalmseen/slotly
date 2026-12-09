type Props = {
  action: (formData: FormData) => Promise<void>;
  name: string;
  value: string;
  label: string;
  /** Says what is removed, for screen readers. */
  description: string;
};

export function RemoveButton({ action, name, value, label, description }: Props) {
  return (
    <form action={action}>
      <input type="hidden" name={name} value={value} />
      <button
        type="submit"
        aria-label={description}
        className="text-sm text-red-700 underline dark:text-red-400"
      >
        {label}
      </button>
    </form>
  );
}
