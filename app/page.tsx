import { Calculator } from 'lucide-react';

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16 text-teal-950">
      <Calculator className="mb-4" aria-hidden="true" />
      <h1 className="text-3xl font-semibold">Website Cost Estimator</h1>
      <p className="mt-3 text-slate-600">Independent Cynbit technical assessment prototype</p>
    </main>
  );
}
