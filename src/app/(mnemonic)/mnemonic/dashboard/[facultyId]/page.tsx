import { redirect } from 'next/navigation';
// School/faculty dashboards were removed: everything lives on the memory workspace home.
export default function OldFacultyDashboard() { redirect('/mnemonic'); }
