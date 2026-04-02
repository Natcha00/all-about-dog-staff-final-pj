// src/app/walkin/page.tsx

import WalkInWizard from "@/src/components/ui/walkin/WalkInWizard";

export default function StaffWalkInPage() {
  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full">
        <WalkInWizard />
      </div>
    </main>
  );
}
