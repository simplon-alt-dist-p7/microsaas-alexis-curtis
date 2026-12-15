import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

// Des liens qui gardent la langue de la page : <Link href="/signup"> mène à /fr/signup
// ou à /en/signup.
export const { Link } = createNavigation(routing);
