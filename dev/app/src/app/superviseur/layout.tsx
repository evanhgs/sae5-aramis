import {SuperviseurRoutes} from "@/lib/superviseur-routes";

export default function SuperviseurLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>
) {
    return (
        <SuperviseurRoutes>
            <div className="superviseur-layout">
                {children}
            </div>
        </SuperviseurRoutes>
    )
}