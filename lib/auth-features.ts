/** Which optional sign-in features are actually set up. The login and signup pages hide the rest. */
export function authFeatures() {
  return {
    // Always shown; if the keys are missing the button explains that Google sign-in isn't set up.
    google: true,
    // Resend's test sender only delivers to the account owner, so a verified EMAIL_FROM is needed for real users.
    passwordReset: !!((process.env.RESEND_KEY ?? process.env.RESEND_API_KEY) && process.env.EMAIL_FROM),
  }
}
