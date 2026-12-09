import { HeartPulse, Cpu, Trees, CheckCircle2, Layers } from 'lucide-react';

export function AboutSDGView() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <p className="text-xs font-medium text-[#1B5E3F] dark:text-emerald-400">
          Platform Architecture & Global Impact
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 text-balance">
          About PawTrack · AnimalCare & UN SDG Alignment
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2 max-w-3xl leading-relaxed">
          Many animal shelters still rely on paper intake registers, fragmented spreadsheets, and
          informal messaging groups—resulting in lost medical histories, delayed vaccinations,
          adoption bottlenecks, and poor visibility into kennel capacity or food stock. PawTrack
          unifies every rescue, clinical chart, adoption workflow, volunteer shift, supply audit,
          and donation ledger in one accessible digital workspace.
        </p>
      </div>

      {/* UN SDG Alignment Cards */}
      <div className="grid md:grid-cols-3 gap-5">
        <article className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-3">
          <div className="h-10 w-10 rounded-lg bg-[#1B5E3F]/10 text-[#1B5E3F] dark:text-emerald-400 flex items-center justify-center">
            <HeartPulse className="h-5 w-5" />
          </div>
          <p className="font-mono text-xs font-semibold text-[#1B5E3F] dark:text-emerald-400">
            UN SDG 3
          </p>
          <h2 className="font-display text-lg font-bold">Good Health and Well-being</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Automated overdue vaccination alerts, structured veterinary treatment logs, and early
            symptom triage protect both animal welfare and public community health by preventing
            zoonotic disease transmission such as rabies and parasites.
          </p>
        </article>

        <article className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-3">
          <div className="h-10 w-10 rounded-lg bg-[#D96B27]/12 text-[#D96B27] flex items-center justify-center">
            <Cpu className="h-5 w-5" />
          </div>
          <p className="font-mono text-xs font-semibold text-[#D96B27]">UN SDG 9</p>
          <h2 className="font-display text-lg font-bold">
            Industry, Innovation and Infrastructure
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Brings resilient SaaS digital infrastructure, scannable QR animal ID cards, interactive
            rescue sector mapping, and server-side Gemini AI analytics to resource-constrained
            non-profit shelters and municipal clinics.
          </p>
        </article>

        <article className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-3">
          <div className="h-10 w-10 rounded-lg bg-[#1B5E3F]/10 text-[#1B5E3F] dark:text-emerald-400 flex items-center justify-center">
            <Trees className="h-5 w-5" />
          </div>
          <p className="font-mono text-xs font-semibold text-[#1B5E3F] dark:text-emerald-400">
            UN SDG 15
          </p>
          <h2 className="font-display text-lg font-bold">Life on Land</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Strengthens humane field rescue response, ethical sterilization tracking, wildlife and
            companion animal rehabilitation, and responsible forever-home matching across dogs,
            cats, small mammals, birds, and large sanctuary animals.
          </p>
        </article>
      </div>

      {/* Prototype Architecture Transparency */}
      <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#1B5E3F] dark:text-emerald-400" />
          <h2 className="font-display text-lg font-bold">
            Prototype Scope vs. Production Integrations
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-2.5">
            <h3 className="font-semibold text-[#1B5E3F] dark:text-emerald-400">
              Fully Functional in This Prototype
            </h3>
            <ul className="space-y-2 text-xs text-neutral-600 dark:text-neutral-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1B5E3F] shrink-0 mt-0.5" />
                End-to-end CRUD across Animals, Rescues, Medical Records, Adoptions, Volunteers,
                Tasks, Inventory, Donations, and Expenses persisted automatically in localStorage.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1B5E3F] shrink-0 mt-0.5" />
                Live server-side Google Gemini API proxy (/api/ai/*) powering AnimalCare AI chat,
                auto-generated adoption bios, veterinary symptom risk notes, rescue triage, and
                adopter matching.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1B5E3F] shrink-0 mt-0.5" />
                Role-based workspace views across all 6 roles, real CSV exports, scannable QR code
                animal ID cards, and printable adoption certificates & monthly reports.
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-semibold text-neutral-800 dark:text-neutral-200">
              Simulated for Academic Exhibition / Ready for Cloud Scale
            </h3>
            <ul className="space-y-2 text-xs text-neutral-600 dark:text-neutral-400">
              <li>
                • <strong>Authentication & Persistence:</strong> Demo role accounts and browser
                localStorage allow instant zero-friction exhibition switching without cloud logins;
                production deployment connects to Firebase Auth & Firestore or PostgreSQL.
              </li>
              <li>
                • <strong>Financial Transactions:</strong> Donation payment entries generate
                simulated prototype receipts rather than charging live payment cards.
              </li>
              <li>
                • <strong>Rescue Dispatch Map:</strong> Uses an interactive municipal sector map
                with pre-loaded sample district coordinates.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
