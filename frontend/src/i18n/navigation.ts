import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

// Des liens et un routeur qui gardent la langue de la page : <Link href="/signup">
// mène à /fr/signup ou à /en/signup.
export const { Link, usePathname, useRouter } = createNavigation(routing);
