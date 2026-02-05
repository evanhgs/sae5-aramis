import {PreparateurRoutes} from "@/lib/preparateur-routes";

export default function PreparateurLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>
) {
    return (
        <PreparateurRoutes>
            <div className="preparateur-layout">
                {children}
            </div>
        </PreparateurRoutes>
    )
}