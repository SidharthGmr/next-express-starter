import { redirect } from 'next/navigation';

// The starter has no public homepage: the root route sends visitors straight to the login page.
export default function Home() {
  redirect('/login');
}
