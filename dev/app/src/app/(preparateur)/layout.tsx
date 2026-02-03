export default function PreparateurLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>
) {
    return <div className="preparateur-layout">{children}</div>
}