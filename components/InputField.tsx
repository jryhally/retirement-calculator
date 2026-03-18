"use client";

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
};

export default function InputField({ label, value, onChange }: Props) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium">{label}</label>

      <input
        type="text"
        value={value.toLocaleString("zh-CN")}
        onChange={(e) => {
          const raw = e.target.value.replace(/,/g, "");
          const number = Number(raw);
          onChange(Number.isNaN(number) ? 0 : number);
        }}
        className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-gray-500"
      />
    </div>
  );
}