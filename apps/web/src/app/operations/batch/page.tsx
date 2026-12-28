import { redirect } from 'next/navigation';

export default function LegacyBatchControlPage() {
  redirect('/operations/batches');
}
