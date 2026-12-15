'use client';

import { useState } from 'react';
import EmailSent from './EmailSent';
import { type Registration } from './registration';
import SignupForm from './SignupForm';

// L'écran d'inscription : le formulaire, puis, une fois le compte créé, l'annonce de
// l'e-mail envoyé.
export default function Signup() {
  const [registration, setRegistration] = useState<Registration | null>(null);

  if (registration === null) {
    return <SignupForm onRegistered={setRegistration} />;
  }
  return <EmailSent registration={registration} />;
}
