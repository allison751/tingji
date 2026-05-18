interface LoadingProps {
  text?: string;
}

export default function Loading({ text = "正在处理中..." }: LoadingProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-black" />
      <p className="text-sm text-gray-500">{text}</p>
    </div>
  );
}
