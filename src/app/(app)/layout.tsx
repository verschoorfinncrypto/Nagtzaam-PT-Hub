import { Shell } from "@/components/Shell";
import { requireUser, viewingTrainer } from "@/lib/auth";
import { canSeeFunctionTests } from "@/lib/function-tests-server";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, viewer] = await Promise.all([requireUser(), viewingTrainer()]);
  const showTests = user.role === "client" && (await canSeeFunctionTests());
  return (
    <Shell user={user} viewer={viewer} showTests={showTests}>
      {children}
    </Shell>
  );
}
