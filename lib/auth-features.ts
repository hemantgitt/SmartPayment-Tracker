/** Which optional sign-in features are actually set up. The login and signup pages hide the rest. */
export function authFeatures() {
  return {
    // Always shown; if the keys are missing the button explains that Google sign-in isn't set up.
    google: true,
    passwordReset: true,
  }
}
